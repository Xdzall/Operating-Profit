using System.Globalization;
using System.Security.Cryptography;
using ExcelDataReader;
using OperatingProfit.Web.Data;

namespace OperatingProfit.Web.Services;

public sealed record ImportResult(string FileHash, List<DatasetMonth> Months, List<CostRow> Rows, List<DatasetIssue> Issues)
{
    public bool HasErrors => Issues.Any(i => i.Severity == "Error");
}

/// <summary>
/// Membaca file data dasar (12 sheet Apr–Mar + Master Model) dari nilai tersimpan di sel, jadi link ke file I-Cast tidak perlu dibuka.
/// <list type="bullet">
/// <item>Kolom dicari lewat teks header, baris model dibaca sampai baris terakhir: baris boleh bertambah.</item>
/// <item>Destination, customer, series, dan tipe royalty diambil dari Master Model, bukan dari isian di sheet bulan.</item>
/// <item>Model yang muncul lebih dari sekali di satu bulan hanya diambil baris pertamanya.</item>
/// </list>
/// </summary>
public static class BaseDataImporter
{
    // Kolom per unit yang dibaca: kunci → path header (grup | sub | item), dicocokkan dari belakang.
    private static readonly Dictionary<string, string[]> Spec = new()
    {
        ["model"] = ["model"],
        ["dest"] = ["destinationdomexp"],
        ["customer"] = ["customer"],
        ["series"] = ["series"],
        ["royaltyType"] = ["royalty", "type"],
        ["qty"] = ["salesqty"],
        ["priceUsd"] = ["salesprice", "usd"],
        ["price"] = ["salesprice", "total"],
        ["matLocal"] = ["materialcost", "materialpurchase", "idrlocal"],
        ["matPurchase"] = ["materialcost", "materialpurchase", "total"],
        ["importCharge"] = ["materialcost", "import", "charge"],
        ["domTrans"] = ["materialcost", "dom", "trans"],
        ["spoilage"] = ["materialcost", "spoilage"],
        ["material"] = ["materialcost", "total"],
        ["salesPromo"] = ["directsellingexpense", "salespromotion"],
        ["royalty"] = ["directsellingexpense", "royalty"],
        ["logistic"] = ["directsellingexpense", "logistic", "cost"],
        ["exportCharge"] = ["directsellingexpense", "exportcharge"],
        ["warranty"] = ["directsellingexpense", "warranty"],
        ["dse"] = ["directsellingexpense", "total"],
        ["labor"] = ["fixedcost", "directlaborcost", "total"],
        ["indirectLabor"] = ["fixedcost", "indirectlaborcost", "total"],
        ["moh"] = ["fixedcost", "moh", "total"],
        ["depreciation"] = ["fixedcost", "depreciationfa", "total"],
        ["moulding"] = ["fixedcost", "mouldingexp", "total"],
        ["headOffice"] = ["fixedcost", "headofficeexp", "total"],
        ["fixed"] = ["fixedcost", "total"],
        ["incDec"] = ["incdecfixedcost"],
        ["op"] = ["operatingprofit", "amt"],
        ["sut"] = ["sut"]
    };

    private static readonly string[] Required = ["model", "qty", "price", "material", "dse", "labor", "fixed", "incDec", "op"];

    static BaseDataImporter() => System.Text.Encoding.RegisterProvider(System.Text.CodePagesEncodingProvider.Instance);

    private sealed record MasterInfo(string Destination, string Customer, string Category, string Series, string Line, string Royalty);

    public static ImportResult Read(Stream xlsx)
    {
        using var buffer = new MemoryStream();
        xlsx.CopyTo(buffer);
        var hash = Convert.ToHexString(SHA256.HashData(buffer.ToArray()));
        buffer.Position = 0;

        var sheets = new Dictionary<string, Sheet>(StringComparer.OrdinalIgnoreCase);
        var issues = new List<DatasetIssue>();
        try
        {
            using var reader = ExcelReaderFactory.CreateReader(buffer);
            do
            {
                var name = reader.Name.Trim();
                if (!BaseFormat.Months.Contains(name, StringComparer.OrdinalIgnoreCase) && !string.Equals(name, BaseFormat.MasterSheet, StringComparison.OrdinalIgnoreCase)) continue;
                var sheet = new Sheet(reader.MergeCells ?? []);
                while (reader.Read())
                {
                    var values = new object?[reader.FieldCount];
                    for (var i = 0; i < reader.FieldCount; i++) values[i] = reader.GetValue(i);
                    sheet.Rows[reader.Depth + 1] = values; // nomor baris Excel
                }
                sheets[name] = sheet;
            } while (reader.NextResult());
        }
        catch (Exception ex) when (ex is ExcelDataReader.Exceptions.HeaderException or InvalidDataException or NotSupportedException)
        {
            issues.Add(Issue("Error", "FILE_INVALID", "The file cannot be read as Excel (.xlsx/.xls).", null));
            return new ImportResult(hash, [], [], issues);
        }

        var months = new List<DatasetMonth>();
        var lines = new List<CostRow>();
        foreach (var missing in BaseFormat.Months.Where(m => !sheets.ContainsKey(m)))
            issues.Add(Issue("Error", "SHEET_MISSING", $"Sheet {missing} not found.", null));
        if (issues.Count > 0) return new ImportResult(hash, months, lines, issues);

        var master = ReadMaster(sheets.GetValueOrDefault(BaseFormat.MasterSheet), issues);
        var notInMaster = new SortedSet<string>(StringComparer.OrdinalIgnoreCase);
        var differs = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
        var duplicates = new Dictionary<string, (int Row, SortedSet<int> Months)>(StringComparer.OrdinalIgnoreCase);

        for (var mi = 0; mi < 12; mi++)
        {
            var monthNo = mi + 1;
            var mName = BaseFormat.Months[mi];
            var sh = sheets[mName];

            var head = sh.FindHeader();
            if (head is null)
            {
                issues.Add(Issue("Error", "HEADER_MISMATCH", $"{mName}: the 'Model' header was not found. The sheet does not follow the base data format.", monthNo));
                continue;
            }
            var (hr, dataStart) = head.Value;
            var paths = sh.Paths(hr, dataStart - 1);
            // Kolom per unit dicari hanya sebelum blok Total Amount (dimulai kolom "Sales Price" satu kolom), yang header-nya sama.
            var totalStart = Find(paths, ["salesprice"]);
            var unitPaths = totalStart > 0 ? paths.Take(totalStart - 1).ToList() : paths;
            var col = Spec.ToDictionary(kv => kv.Key, kv => Find(unitPaths, kv.Value));
            var missingCols = Required.Where(k => col[k] < 0).ToList();
            if (missingCols.Count > 0)
            {
                issues.Add(Issue("Error", "HEADER_MISMATCH", $"{mName}: column(s) not found in the header: {string.Join(", ", missingCols)}.", monthNo));
                continue;
            }
            var detailCols = BaseFormat.FixedDetail.Select(d => Find(unitPaths, ["fixedcost", BaseFormat.Norm(d.Category), BaseFormat.Norm(d.Item)])).ToArray();

            // Parameter di atas header: kurs (label USD / YEN), rasio (baris tepat di atas header), rate fixed cost (baris "Rate :").
            var fx = sh.ValueRightOf("usd", hr);
            var yen = sh.ValueRightOf("yen", hr);
            var rateRow = sh.LabelRow("rate", hr);
            var month = new DatasetMonth
            {
                MonthNo = monthNo,
                FxBase = fx,
                FxYen = yen,
                ImportRatio = col["importCharge"] > 0 ? Num(sh.Cell(hr - 1, col["importCharge"])) : 0,
                FixedRates = detailCols.Select(c => rateRow > 0 && c > 0 ? Num(sh.Cell(rateRow, c)) : 0).ToArray()
            };
            months.Add(month);
            if (fx <= 0)
            {
                issues.Add(Issue("Error", "FX_MISSING", $"{mName}: the USD exchange rate above the header is empty.", monthNo));
                continue;
            }

            double V(object?[] row, string key) => col[key] > 0 && col[key] <= row.Length ? Num(row[col[key] - 1]) : 0;
            string T(object?[] row, string key) => col[key] > 0 && col[key] <= row.Length ? Text(row[col[key] - 1])?.Trim() ?? "" : "";

            var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            double allSales = 0, allOp = 0;
            foreach (var (rowNo, v) in sh.Rows.Where(r => r.Key >= dataStart).OrderBy(r => r.Key))
            {
                var name = T(v, "model");
                if (name is "" or "0") continue;
                var price = V(v, "price");
                var material = V(v, "material");
                var opUnit = V(v, "op");
                if (price == 0 && material == 0 && opUnit == 0) continue; // baris kosong
                var qty = V(v, "qty");
                allSales += qty * price;
                allOp += qty * opUnit;
                if (!seen.Add(name))
                {
                    if (!duplicates.TryGetValue(name, out var d)) duplicates[name] = d = (rowNo, []);
                    d.Months.Add(monthNo);
                    continue;
                }

                // Klasifikasi: Master Model; isian di sheet bulan hanya cadangan bila model belum ada di Master Model.
                var sheetInfo = new MasterInfo(T(v, "dest"), T(v, "customer"), "", T(v, "series"), "", T(v, "royaltyType"));
                MasterInfo info;
                if (master.TryGetValue(name, out var mInfo))
                {
                    info = mInfo;
                    var diff = Diff(sheetInfo, mInfo);
                    if (diff is not null) differs.TryAdd(name, diff);
                }
                else
                {
                    info = sheetInfo;
                    notInMaster.Add(name);
                }

                var (unitType, productKey) = BaseFormat.Unit(name);
                var matUsd = V(v, "matPurchase") - V(v, "matLocal");   // USD × kurs (M − L)
                var dse = V(v, "dse");
                var labor = V(v, "labor");
                var warranty = V(v, "warranty");
                var dseOthers = dse - V(v, "salesPromo") - V(v, "royalty") - V(v, "logistic") - V(v, "exportCharge") - warranty;
                var fixedOther = V(v, "fixed") - labor + V(v, "incDec");
                var row = new CostRow
                {
                    MonthNo = monthNo, SourceRow = rowNo, ModelCode = name, UnitType = unitType, ProductKey = productKey,
                    Series = Clean(info.Series), Category = Clean(info.Category), ProductLine = Clean(info.Line),
                    RoyaltyType = Clean(info.Royalty).ToUpperInvariant(), Customer = Clean(info.Customer, "Lainnya"),
                    Region = BaseFormat.Region(info.Destination),
                    Qty = qty, Price = price, PriceUsd = V(v, "priceUsd") * fx,
                    MatUsd = matUsd, MatLocal = V(v, "matLocal"), ImportCharge = V(v, "importCharge"),
                    DomTrans = V(v, "domTrans"), Spoilage = V(v, "spoilage"),
                    MatOthers = material - V(v, "matPurchase") - V(v, "importCharge") - V(v, "domTrans") - V(v, "spoilage"),
                    ImportRatio = price != 0 ? V(v, "importCharge") / price : 0, Material = material,
                    SalesPromo = V(v, "salesPromo"), Royalty = V(v, "royalty"), Logistic = V(v, "logistic"),
                    ExportCharge = V(v, "exportCharge"), Warranty = warranty, DseOthers = Zero(dseOthers), Dse = dse,
                    Labor = labor, IndirectLabor = V(v, "indirectLabor"), Moh = V(v, "moh"), Depreciation = V(v, "depreciation"),
                    Moulding = V(v, "moulding"), HeadOffice = V(v, "headOffice"), IncDecFixed = V(v, "incDec"),
                    FixedDetail = detailCols.Select(c => c > 0 && c <= v.Length ? Num(v[c - 1]) : 0).ToArray(),
                    Sut = V(v, "sut"), FixedOther = fixedOther, OpUnit = opUnit
                };
                row.FixedTotal = qty * fixedOther;
                row.DseFixedTotal = qty * (warranty + row.DseOthers);
                if (row.Region.Length == 0) row.Region = "Domestik";
                lines.Add(row);
            }

            var kept = lines.Where(l => l.MonthNo == monthNo).ToList();
            month.TotalQty = kept.Sum(l => l.Qty);
            month.TotalSales = kept.Sum(l => l.Qty * l.Price) / 1e6;
            month.TotalOp = kept.Sum(l => l.Qty * l.OpUnit) / 1e6;

            CheckTotals(sh, paths, hr, mName, monthNo, allSales, allOp, issues);
        }

        if (duplicates.Count > 0)
            issues.Add(Issue("Warning", "DUPLICATE",
                $"{duplicates.Count} model(s) appear more than once in a month sheet; only the first row is used and the repeat is removed: " +
                $"{List(duplicates.Select(d => $"{d.Key} (row {d.Value.Row}, {MonthsText(d.Value.Months)})"))}", null));
        if (notInMaster.Count > 0)
            issues.Add(Issue("Warning", "MASTER_MISSING",
                $"{notInMaster.Count} model(s) are not in the Master Model sheet; destination, customer and series were taken from the month sheet: {List(notInMaster)}", null));
        if (differs.Count > 0)
            issues.Add(Issue("Info", "MASTER_USED",
                $"{differs.Count} model(s) are typed differently in the month sheet than in Master Model; Master Model is used: {List(differs.Select(d => $"{d.Key} ({d.Value})"))}", null));

        return new ImportResult(hash, months, lines, issues);
    }

    /// <summary>Baris 4 (Total Amount) dibandingkan dengan jumlah semua baris model, untuk mendeteksi rumus SUM yang belum mencakup baris baru.</summary>
    private static void CheckTotals(Sheet sh, List<string[]> paths, int hr, string mName, int monthNo, double allSales, double allOp, List<DatasetIssue> issues)
    {
        var totSales = Find(paths, ["salesprice"]);
        if (totSales < 0) return;
        var totOp = Find(paths, Spec["op"], totSales + 1);
        var totalRow = sh.LabelRow("totalamount", hr);
        if (totalRow > 0)
        {
            var s = Num(sh.Cell(totalRow, totSales));
            var o = totOp > 0 ? Num(sh.Cell(totalRow, totOp)) : allOp;
            if (Math.Abs(s - allSales) > 1 + Math.Abs(s) * 1e-9 || Math.Abs(o - allOp) > 1 + Math.Abs(o) * 1e-9)
                issues.Add(Issue("Warning", "TOTAL_MISMATCH",
                    $"{mName}: the Total Amount row (sales {Fmt.Mn(s / 1e6)}, OP {Fmt.Mn(o / 1e6)}) does not equal the sum of all model rows (sales {Fmt.Mn(allSales / 1e6)}, OP {Fmt.Mn(allOp / 1e6)}). Check that the SUM formulas cover every model row.", monthNo));
        }

        var gapRow = sh.LabelRow("gap", hr);
        if (gapRow <= 0) return;
        var gaps = new List<string>();
        for (var c = totSales; c <= paths.Count; c++)
        {
            var g = Num(sh.Cell(gapRow, c));
            if (Math.Abs(g) > 1) gaps.Add($"{Header(paths[c - 1])} {Fmt.Mn(g / 1e6)}");
        }
        if (gaps.Count > 0)
            issues.Add(Issue("Warning", "PL_GAP", $"{mName}: Total Amount differs from Amount PL (million IDR): {List(gaps)}", monthNo));
    }

    private static Dictionary<string, MasterInfo> ReadMaster(Sheet? sh, List<DatasetIssue> issues)
    {
        var map = new Dictionary<string, MasterInfo>(StringComparer.OrdinalIgnoreCase);
        if (sh is null)
        {
            issues.Add(Issue("Warning", "MASTER_SHEET_MISSING", $"Sheet {BaseFormat.MasterSheet} not found; classification was taken from the month sheets.", null));
            return map;
        }

        // Header: baris pertama yang berisi "Model"; kolom lain dicari dari teks header di baris itu.
        var hr = sh.Rows.Where(r => r.Key <= 30).OrderBy(r => r.Key).FirstOrDefault(r => r.Value.Any(v => BaseFormat.Norm(v) == "model")).Key;
        if (hr == 0)
        {
            issues.Add(Issue("Warning", "MASTER_HEADER", $"Sheet {BaseFormat.MasterSheet}: the 'Model' header was not found; classification was taken from the month sheets.", null));
            return map;
        }
        var header = sh.Rows[hr].Select(BaseFormat.Norm).ToArray();
        int C(Func<string, bool> match) => Array.FindIndex(header, h => h.Length > 0 && match(h));
        int cModel = C(h => h == "model"), cDest = C(h => h.StartsWith("destination")), cCust = C(h => h.StartsWith("cust")),
            cS1 = C(h => h == "series1"), cS2 = C(h => h == "series2" || h == "series"), cS3 = C(h => h == "series3"), cRoy = C(h => h.StartsWith("royalty"));

        string Get(object?[] row, int c) => c >= 0 && c < row.Length ? Text(row[c])?.Trim() ?? "" : "";
        var dup = new List<string>();
        foreach (var (_, v) in sh.Rows.Where(r => r.Key > hr).OrderBy(r => r.Key))
        {
            var model = Get(v, cModel);
            if (model is "" or "0") continue;
            var info = new MasterInfo(Get(v, cDest), Get(v, cCust), Get(v, cS1), Get(v, cS2), Get(v, cS3), Get(v, cRoy));
            if (!map.TryAdd(model, info)) dup.Add(model);
        }
        if (dup.Count > 0)
            issues.Add(Issue("Warning", "MASTER_DUPLICATE", $"{dup.Count} model(s) appear more than once in {BaseFormat.MasterSheet}; the first row is used: {List(dup)}", null));
        return map;
    }

    private static string? Diff(MasterInfo sheet, MasterInfo master)
    {
        var parts = new List<string>();
        void Cmp(string label, string s, string m)
        {
            if (s is "" or "0" || string.Equals(s.Trim(), m.Trim(), StringComparison.OrdinalIgnoreCase)) return;
            parts.Add($"{label} {s} → {m}");
        }
        Cmp("destination", sheet.Destination, master.Destination);
        Cmp("customer", sheet.Customer, master.Customer);
        Cmp("series", sheet.Series, master.Series);
        Cmp("royalty", sheet.Royalty, master.Royalty);
        return parts.Count > 0 ? string.Join(", ", parts) : null;
    }

    /// <summary>Kolom pertama (1-based, mulai <paramref name="from"/>) yang path header-nya diakhiri <paramref name="spec"/>; −1 bila tidak ada.</summary>
    private static int Find(List<string[]> paths, string[] spec, int from = 1)
    {
        for (var c = Math.Max(1, from); c <= paths.Count; c++)
        {
            var p = paths[c - 1];
            if (p.Length >= spec.Length && p.AsSpan(p.Length - spec.Length).SequenceEqual(spec)) return c;
        }
        return -1;
    }

    private static string Header(string[] path) => string.Join(" / ", path);

    private static string MonthsText(SortedSet<int> months) => months.Count == 12 ? "all months" : string.Join(", ", months.Select(Fmt.Month));

    private static string List(IEnumerable<string> items)
    {
        var list = items.ToList();
        return string.Join(", ", list.Take(6)) + (list.Count > 6 ? ", …" : "");
    }

    private static string Clean(string s, string fallback = "") => s is "" or "0" or "#N/A" ? fallback : s;

    private static double Zero(double v) => Math.Abs(v) < 1e-6 ? 0 : v;

    private static double Num(object? v) => v switch
    {
        double d => d,
        int i => i,
        long l => l,
        decimal m => (double)m,
        string s when double.TryParse(s, NumberStyles.Any, CultureInfo.InvariantCulture, out var d) => d,
        _ => 0
    };

    private static string? Text(object? v) => v switch
    {
        null => null,
        string s => s,
        double d => d.ToString(CultureInfo.InvariantCulture),
        _ => v.ToString()
    };

    private static DatasetIssue Issue(string severity, string code, string msg, int? month) =>
        new() { Severity = severity, Code = code, Message = msg, MonthNo = month };

    /// <summary>Isi satu sheet: nilai per baris Excel (indeks 0 = kolom A) dan sel gabungan.</summary>
    private sealed class Sheet(CellRange[] merges)
    {
        public Dictionary<int, object?[]> Rows { get; } = [];

        /// <summary>Nilai sel (baris dan kolom 1-based).</summary>
        public object? Cell(int row, int col) =>
            row > 0 && col > 0 && Rows.TryGetValue(row, out var v) && col <= v.Length ? v[col - 1] : null;

        private CellRange? MergeAt(int row, int col) =>
            merges.FirstOrDefault(m => row - 1 >= m.FromRow && row - 1 <= m.ToRow && col - 1 >= m.FromColumn && col - 1 <= m.ToColumn);

        /// <summary>Nilai sel dengan memperhitungkan sel gabungan (nilai ada di sel kiri atas).</summary>
        private object? Value(int row, int col)
        {
            var m = MergeAt(row, col);
            return m is null ? Cell(row, col) : Cell(m.FromRow + 1, m.FromColumn + 1);
        }

        /// <summary>Baris header "Model" dan baris data pertama (sesudah sel Model yang digabung ke bawah).</summary>
        public (int HeaderRow, int DataStart)? FindHeader()
        {
            foreach (var (row, v) in Rows.Where(r => r.Key <= 30).OrderBy(r => r.Key))
                for (var c = 0; c < Math.Min(v.Length, 10); c++)
                {
                    if (BaseFormat.Norm(v[c]) != "model") continue;
                    var m = MergeAt(row, c + 1);
                    return (row, (m is null ? row : m.ToRow + 1) + 1);
                }
            return null;
        }

        /// <summary>
        /// Path header tiap kolom: grup (baris header pertama, diteruskan ke kanan bila kosong) lalu sub-header di bawahnya,
        /// tanpa bagian kosong dan tanpa pengulangan berurutan dari sel gabungan.
        /// </summary>
        public List<string[]> Paths(int fromRow, int toRow)
        {
            var maxCol = Rows.Where(r => r.Key >= fromRow && r.Key <= toRow).Select(r => r.Value.Length).DefaultIfEmpty(0).Max();
            var list = new List<string[]>(maxCol);
            var group = "";
            for (var c = 1; c <= maxCol; c++)
            {
                var top = BaseFormat.Norm(Value(fromRow, c));
                if (top.Length > 0 || MergeAt(fromRow, c) is not null) group = top;
                var parts = new List<string> { group };
                for (var r = fromRow + 1; r <= toRow; r++) parts.Add(BaseFormat.Norm(Value(r, c)));
                var clean = new List<string>();
                foreach (var p in parts.Where(p => p.Length > 0))
                    if (clean.Count == 0 || clean[^1] != p) clean.Add(p);
                list.Add([.. clean]);
            }
            return list;
        }

        /// <summary>Baris di atas header yang berisi label diawali <paramref name="label"/> (huruf kecil tanpa spasi); 0 bila tidak ada.</summary>
        public int LabelRow(string label, int headerRow) =>
            Rows.Where(r => r.Key < headerRow).OrderBy(r => r.Key)
                .FirstOrDefault(r => r.Value.Any(v => v is string && BaseFormat.Norm(v).StartsWith(label))).Key;

        /// <summary>Angka pertama di kanan label (mis. "USD" → kurs) pada baris di atas header.</summary>
        public double ValueRightOf(string label, int headerRow)
        {
            foreach (var (_, v) in Rows.Where(r => r.Key < headerRow).OrderBy(r => r.Key))
                for (var c = 0; c < v.Length; c++)
                {
                    if (BaseFormat.Norm(v[c]) != label) continue;
                    for (var k = c + 1; k < Math.Min(v.Length, c + 4); k++)
                        if (v[k] is double or int or long or decimal) return Num(v[k]);
                }
            return 0;
        }
    }
}
