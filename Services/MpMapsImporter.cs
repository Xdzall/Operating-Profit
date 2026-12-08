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
/// Membaca file "MP Maps Source" (12 sheet Apr–Mar) dari nilai tersimpan di sel, jadi tidak perlu akses ke link drive M:.
/// Kolom per unit: B model, C qty, F harga, G material USD, J import charge, O total material, V total DSE,
/// Y/Z/AA labor, AG total fixed, AH inc/dec fixed, AI OP, AL adjust FA (Jul), AP kode grup.
/// </summary>
public static class MpMapsImporter
{
    public static readonly string[] Months = ["Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec", "Jan", "Feb", "Mar"];

    private const int B = 1, C = 2, F = 5, G = 6, J = 9, O = 14, V = 21, Y = 24, Z = 25, AA = 26, AG = 32, AH = 33, AI = 34,
        AL = 37, AP = 41, AQ = 42, AR = 43, AX = 49, Last = 60;

    // Seri per kode grup (Model summary 'Jangan Delete' kolom D).
    private static readonly Dictionary<string, string> SeriesByGroup = new(StringComparer.OrdinalIgnoreCase)
    {
        ["AC1"] = "PU Inverter", ["AC2"] = "XPU Inverter", ["AC3"] = "RU Inverter", ["AC4"] = "QU Inverter", ["AC5"] = "PN",
        ["AC6"] = "LN", ["AC7"] = "KN", ["AC8"] = "XN", ["AC9"] = "YN", ["AC10"] = "QN", ["AC11"] = "CAC 4-Way Cassette",
        ["AC12"] = "SN (CAWANG)", ["AC13"] = "KIOS (Ariston)", ["AC14"] = "N-8 9/12", ["AC15"] = "N-8 18/24",
        ["AC16"] = "PN AKH 9/12", ["AC17"] = "PN AKH 18/24", ["AC18"] = "YU Inverter", ["AC19"] = "UN", ["AC20"] = "HU",
        ["AC21"] = "Floor Standing", ["AC22"] = "DN", ["ACE"] = "Model -E", ["ACP"] = "Model -P",
        ["ACSP"] = "Sales service", ["ACSA"] = "Sales service", ["ACSE"] = "Sales service"
    };

    // Cadangan bila kode grup kosong: blok baris di sheet MP Maps.
    private static readonly (int From, int To, string Customer, string Series)[] Blocks =
    [
        (11, 221, "PGI", "Split RAC"), (223, 236, "PGI", "CAC 4-Way Cassette"), (238, 251, "PGI", "Floor Standing"),
        (253, 265, "PGI", "DN"), (272, 290, "CAWANG (OEM)", "SN (CAWANG)"), (292, 310, "Ariston", "KIOS (Ariston)"),
        (314, 337, "Vietnam", "N-8"), (339, 346, "Cambodia (S.E.A)", "PN AKH"), (377, 460, "Koperasi", "Model -E/-P")
    ];

    static MpMapsImporter() => System.Text.Encoding.RegisterProvider(System.Text.CodePagesEncodingProvider.Instance);

    public static ImportResult Read(Stream xlsx)
    {
        using var buffer = new MemoryStream();
        xlsx.CopyTo(buffer);
        var hash = Convert.ToHexString(SHA256.HashData(buffer.ToArray()));
        buffer.Position = 0;

        var sheets = new Dictionary<string, Dictionary<int, object?[]>>(StringComparer.OrdinalIgnoreCase);
        var issues = new List<DatasetIssue>();
        try
        {
            using var reader = ExcelReaderFactory.CreateReader(buffer);
            do
            {
                if (!Months.Contains(reader.Name, StringComparer.OrdinalIgnoreCase)) continue;
                var rows = new Dictionary<int, object?[]>();
                while (reader.Read())
                {
                    var values = new object?[Math.Max(reader.FieldCount, Last + 1)];
                    for (var i = 0; i < reader.FieldCount; i++) values[i] = reader.GetValue(i);
                    rows[reader.Depth + 1] = values; // nomor baris Excel
                }
                sheets[reader.Name] = rows;
            } while (reader.NextResult());
        }
        catch (Exception ex) when (ex is ExcelDataReader.Exceptions.HeaderException or InvalidDataException or NotSupportedException)
        {
            issues.Add(Issue("Error", "FILE_INVALID", "The file cannot be read as Excel (.xlsx/.xls).", null));
            return new ImportResult(hash, [], [], issues);
        }

        var months = new List<DatasetMonth>();
        var lines = new List<CostRow>();
        foreach (var missing in Months.Where(m => !sheets.ContainsKey(m)))
            issues.Add(Issue("Error", "SHEET_MISSING", $"Sheet {missing} not found.", null));
        if (issues.Count > 0) return new ImportResult(hash, months, lines, issues);

        for (var mi = 0; mi < 12; mi++)
        {
            var monthNo = mi + 1;
            var mName = Months[mi];
            var rows = sheets[mName];
            if (!string.Equals(Text(Cell(rows, 6, B))?.Trim(), "Model", StringComparison.OrdinalIgnoreCase))
                issues.Add(Issue("Error", "HEADER_MISMATCH", $"{mName}: cell B6 is not 'Model'. The column layout differs from MP Maps.", monthNo));

            var month = new DatasetMonth
            {
                MonthNo = monthNo,
                FxBase = Num(Cell(rows, 4, G)),
                ImportRatio = Num(Cell(rows, 4, J)),
                TotalQty = Num(Cell(rows, 4, AQ)),
                TotalSales = Num(Cell(rows, 4, AR)),
                TotalOp = Num(Cell(rows, 4, AX))
            };
            months.Add(month);
            if (month.FxBase <= 0)
                issues.Add(Issue("Error", "FX_MISSING", $"{mName}: base FX (G4) is empty.", monthNo));

            var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            double sales = 0, op = 0;
            foreach (var (rowNo, v) in rows.Where(r => r.Key >= 8).OrderBy(r => r.Key))
            {
                var rawName = Text(v[B]);
                if (string.IsNullOrWhiteSpace(rawName) || rawName == "0") continue;
                var group = Text(v[AP])?.Trim();
                if (string.Equals(group, "total", StringComparison.OrdinalIgnoreCase)) continue;
                if (group is "" or "#N/A" or "0") group = null;
                var name = rawName.Trim();

                var isService = name.StartsWith("Sales svc", StringComparison.OrdinalIgnoreCase);
                var qty = isService ? 1 : Num(v[C]);
                var price = Num(v[F]);
                var material = Num(v[O]);
                var opUnit = Num(v[AI]);
                if (!isService && price == 0 && material == 0 && opUnit == 0) continue; // baris kosong / qty sisa tanpa harga
                if (!seen.Add(name))
                {
                    issues.Add(Issue("Warning", "DUPLICATE", $"{mName}: model {name} appears more than once (row {rowNo} ignored).", monthNo));
                    continue;
                }

                var labor = Num(v[Y]) + Num(v[Z]) + Num(v[AA]);
                var adjustFa = monthNo == 4 ? Num(v[AL]) : 0; // Jul: OP = W − AG − AH + AL
                var unitType = name.StartsWith("CU-", StringComparison.OrdinalIgnoreCase) ? "CU"
                    : name.StartsWith("CS-", StringComparison.OrdinalIgnoreCase) ? "CS" : "Lain";
                var (customer, region, series) = Classify(name, group, rowNo, isService);

                var row = new CostRow
                {
                    MonthNo = monthNo, SourceRow = rowNo, ModelCode = name, UnitType = unitType,
                    ProductKey = unitType == "Lain" ? name : name[3..], GroupCode = group,
                    Series = series, Customer = customer, Region = region, IsService = isService,
                    Qty = qty, Price = price, MatUsd = Num(v[G]), ImportRatio = price != 0 ? Num(v[J]) / price : 0,
                    Material = material, Dse = Num(v[V]), Labor = labor,
                    FixedOther = Num(v[AG]) + Num(v[AH]) - adjustFa - labor, OpUnit = opUnit
                };
                row.FixedTotal = row.Qty * row.FixedOther;
                lines.Add(row);
                sales += qty * price / 1e6;
                op += qty * opUnit / 1e6;
            }

            if (Math.Abs(sales - month.TotalSales) > 0.01 || Math.Abs(op - month.TotalOp) > 0.01)
                issues.Add(Issue("Error", "TOTAL_MISMATCH",
                    $"{mName}: the sum of model rows (sales {sales:N1}, OP {op:N1}) does not match the Total row (sales {month.TotalSales:N1}, OP {month.TotalOp:N1}).", monthNo));
        }

        var noGroup = lines.Where(l => l.GroupCode is null && l.Qty != 0 && !l.IsService).Select(l => l.ModelCode).Distinct().ToList();
        if (noGroup.Count > 0)
            issues.Add(Issue("Warning", "GROUP_MISSING", $"{noGroup.Count} models without a group code; series & customer were taken from the row position: {string.Join(", ", noGroup.Take(6))}{(noGroup.Count > 6 ? ", …" : "")}", null));

        return new ImportResult(hash, months, lines, issues);
    }

    private static (string Customer, string Region, string Series) Classify(string name, string? group, int row, bool isService)
    {
        if (isService)
        {
            if (name.Contains("Ariston", StringComparison.OrdinalIgnoreCase)) return ("Ariston", "Domestik", "Sales service");
            if (name.Contains("Export", StringComparison.OrdinalIgnoreCase)) return ("Export PLAP", "Ekspor", "Sales service");
            return ("PGI", "Domestik", "Sales service");
        }

        string? customer = group?.ToUpperInvariant() switch
        {
            "AC12" => "CAWANG (OEM)",
            "AC13" => "Ariston",
            "AC14" or "AC15" => "Vietnam",
            "AC16" or "AC17" => "Cambodia (S.E.A)",
            "ACE" or "ACP" => "Koperasi",
            null => null,
            _ => "PGI"
        };
        var block = Blocks.FirstOrDefault(b => row >= b.From && row <= b.To);
        customer ??= block.Customer ?? "Lainnya";
        var series = group is not null && SeriesByGroup.TryGetValue(group, out var s) ? s : block.Series ?? "Lainnya";
        var region = customer is "Vietnam" or "Cambodia (S.E.A)" or "Export PLAP" ? "Ekspor" : "Domestik";
        return (customer, region, series);
    }

    private static object? Cell(Dictionary<int, object?[]> rows, int row, int col) =>
        rows.TryGetValue(row, out var v) && col < v.Length ? v[col] : null;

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
}
