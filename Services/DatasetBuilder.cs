using System.Security.Cryptography;
using System.Text;
using OperatingProfit.Web.Data;

namespace OperatingProfit.Web.Services;

/// <summary>Baris dan header bulan hasil simulasi, dalam bentuk data dasar (nilai per unit IDR).</summary>
public sealed record SimulatedData(List<CostRow> Rows, List<DatasetMonth> Months)
{
    /// <summary>
    /// Model yang qty simulasinya 0 tetapi masih menanggung fixed cost / DSE fixed karena tidak ada model ber-qty lain di bulan itu
    /// yang memakai komponen tersebut (tidak bisa dinyatakan per unit di Excel).
    /// </summary>
    public List<CostRow> ZeroQtyWithFixed => Rows.Where(r => r.Qty == 0 && Math.Abs(r.FixedTotal + r.DseFixedTotal) > 0.5).ToList();
}

public static class DatasetBuilder
{
    private const double M = 1_000_000d;

    /// <summary>
    /// Menerapkan simulasi ke setiap baris data dasar. Bulan di luar periode tetap. Kurs dasar bulan = kurs simulasi,
    /// jadi menjalankan mesin tanpa perubahan di atas hasil ini memberi OP yang sama dengan OP sesudah simulasi.
    /// </summary>
    public static SimulatedData FromSimulation(IReadOnlyList<CostRow> rows, IReadOnlyList<DatasetMonth> months, SimulationInput p)
    {
        var fxBase = months.ToDictionary(m => m.MonthNo, m => m.FxBase);
        var detailSpec = BaseFormat.FixedDetail;
        // Fixed cost dibagi ulang menurut qty simulasi: nilai per unit = rate baru × SUT, juga untuk model qty 0.
        var share = SimulationEngine.ShareFixed(rows, fxBase, p);
        var outRows = new List<CostRow>(rows.Count);
        for (var i = 0; i < rows.Count; i++)
        {
            var r = rows[i];
            var fxB = fxBase.GetValueOrDefault(r.MonthNo);
            var fxS = SimulationEngine.FxUsed(p, r.MonthNo, fxB);
            var ch = SimulationEngine.InPeriod(p, r.MonthNo) ? SimulationEngine.ChangeFor(p, r) : null;
            var s = SimulationEngine.SimulateRow(r, ch, fxB, fxS);

            // Pos yang ikut harga dihitung ulang; pos fixed dari hasil pembagian ulang.
            var priceFactor = r.Price != 0 ? s.Price / r.Price : 1;
            var u = share.Unit[i];
            double fixedUnit = 0;
            for (var c = 0; c <= SimulationEngine.PartFixedRest; c++) fixedUnit += u[c];
            var warranty = u[SimulationEngine.PartWarranty];
            var dseOthers = u[SimulationEngine.PartDseOthers] + u[SimulationEngine.PartDseRest];
            var detail = r.FixedDetail.ToArray();
            var hasDetail = detail.Length == detailSpec.Length;
            if (hasDetail)
                for (var j = 0; j < SimulationEngine.FixedItems.Length; j++) detail[SimulationEngine.FixedItems[j]] = u[j];
            // Data lama tanpa rincian: pos fixed diskalakan seperti totalnya.
            var legacyScale = r.FixedOther != 0 ? fixedUnit / r.FixedOther : 0;
            double Cat(string category, double legacy) => hasDetail
                ? detailSpec.Select((d, j) => d.Category == category ? detail[j] : 0).Sum()
                : legacy * legacyScale;
            var royaltyFixed = string.Equals(r.RoyaltyType, "C", StringComparison.OrdinalIgnoreCase);
            var salesPromo = r.SalesPromo * priceFactor;
            var royalty = royaltyFixed ? r.Royalty : r.Royalty * priceFactor;
            var exportCharge = r.ExportCharge * priceFactor;
            // DSE variable lain (logistic, dan DSE lama tanpa rincian) tetap per unit.
            var dseOtherVar = s.DseVar - salesPromo - royalty - exportCharge;

            outRows.Add(new CostRow
            {
                MonthNo = r.MonthNo, SourceRow = r.SourceRow, SourcePart = r.SourcePart,
                ModelCode = r.ModelCode, UnitType = r.UnitType, ProductKey = r.ProductKey, GroupCode = r.GroupCode,
                Series = r.Series, Category = r.Category, ProductLine = r.ProductLine, RoyaltyType = r.RoyaltyType,
                Customer = r.Customer, Region = r.Region, IsService = r.IsService,
                Qty = s.Qty, Price = s.Price, PriceUsd = s.PriceUsd,
                MatUsd = s.MatUsd, MatLocal = r.MatLocal, ImportCharge = r.ImportCharge * priceFactor,
                DomTrans = r.DomTrans, Spoilage = r.Spoilage, MatOthers = r.MatOthers, ImportRatio = r.ImportRatio, Material = s.Material,
                SalesPromo = salesPromo, Royalty = royalty, Logistic = dseOtherVar, ExportCharge = exportCharge,
                Warranty = warranty, DseOthers = dseOthers, Dse = s.DseVar + warranty + dseOthers,
                Labor = r.Labor, IndirectLabor = Cat(BaseFormat.IndirectLabor, r.IndirectLabor),
                Moh = hasDetail ? Cat(BaseFormat.ManufacturingExp, 0) + Cat(BaseFormat.ProductionGroupExp, 0) : r.Moh * legacyScale,
                Depreciation = Cat(BaseFormat.Depreciation, r.Depreciation), Moulding = Cat(BaseFormat.Moulding, r.Moulding),
                HeadOffice = Cat(BaseFormat.HeadOffice, r.HeadOffice),
                IncDecFixed = u[SimulationEngine.PartIncDec],
                FixedDetail = detail,
                Sut = r.Sut, FixedOther = fixedUnit, FixedTotal = share.Fixed[i], DseFixedTotal = share.DseFixed[i],
                OpUnit = s.Price - s.Material - s.DseVar - warranty - dseOthers - r.Labor - fixedUnit
            });
        }

        var outMonths = months.OrderBy(m => m.MonthNo).Select(m =>
        {
            var mr = outRows.Where(r => r.MonthNo == m.MonthNo).ToList();
            return new DatasetMonth
            {
                MonthNo = m.MonthNo,
                FxBase = SimulationEngine.FxUsed(p, m.MonthNo, m.FxBase),
                FxYen = m.FxYen,
                ImportRatio = m.ImportRatio,
                // Rate fixed per SUT dihitung ulang dengan qty simulasi (rate direct labor tetap).
                FixedRates = m.FixedRates.Select((v, j) =>
                {
                    var c = Array.IndexOf(SimulationEngine.FixedItems, j);
                    return c >= 0 && m.MonthNo is >= 1 and <= 12 ? v * share.Ratio[m.MonthNo - 1][c] : v;
                }).ToArray(),
                TotalQty = mr.Where(r => !r.IsService).Sum(r => r.Qty),
                TotalSales = mr.Sum(r => r.Qty * r.Price) / M,
                TotalOp = mr.Sum(r => r.Qty * (r.Price - r.Material - r.DseVariable - r.Labor) - r.FixedTotal - r.DseFixedTotal) / M
            };
        }).ToList();

        return new SimulatedData(outRows, outMonths);
    }

    public static string LinesOf(IEnumerable<CostRow> rows)
    {
        var types = rows.Where(r => !r.IsService).Select(r => r.UnitType).ToHashSet();
        return (types.Contains("CU"), types.Contains("CS")) switch
        {
            (true, true) => "CU + CS",
            (true, false) => "CU",
            (false, true) => "CS",
            _ => types.Count > 0 ? "Model tunggal" : "-"
        };
    }

    /// <summary>
    /// Menggabungkan 1–2 file data dasar (mis. line CU dan line CS) menjadi satu data dasar.
    /// Kurs dasar tiap bulan harus sama di semua file; model yang sama di dua file hanya diambil dari file pertama.
    /// </summary>
    public static ImportResult Merge(IReadOnlyList<(string FileName, ImportResult Result)> files)
    {
        if (files.Count == 1) return files[0].Result;

        var issues = new List<DatasetIssue>();
        var rows = new List<CostRow>();
        var months = new Dictionary<int, DatasetMonth>();
        var seen = new HashSet<(int, string)>();

        for (var i = 0; i < files.Count; i++)
        {
            var (name, res) = files[i];
            foreach (var issue in res.Issues)
            {
                issue.Message = $"[{name}] {issue.Message}";
                issues.Add(issue);
            }
            foreach (var m in res.Months)
            {
                if (!months.TryGetValue(m.MonthNo, out var acc))
                {
                    months[m.MonthNo] = new DatasetMonth
                    {
                        MonthNo = m.MonthNo, FxBase = m.FxBase, FxYen = m.FxYen, ImportRatio = m.ImportRatio, FixedRates = m.FixedRates,
                        TotalQty = m.TotalQty, TotalSales = m.TotalSales, TotalOp = m.TotalOp
                    };
                    continue;
                }
                if (Math.Abs(acc.FxBase - m.FxBase) > 0.5)
                    issues.Add(new DatasetIssue
                    {
                        Severity = "Error", Code = "FX_DIFFERENT", MonthNo = m.MonthNo,
                        Message = $"{Fmt.Month(m.MonthNo)}: the base FX differs between files ({acc.FxBase:N0} vs {m.FxBase:N0} in {name}). Both lines must use the same FX."
                    });
                acc.TotalQty += m.TotalQty;
                acc.TotalSales += m.TotalSales;
                acc.TotalOp += m.TotalOp;
            }

            var dup = new List<string>();
            foreach (var r in res.Rows)
            {
                if (!seen.Add((r.MonthNo, r.ModelCode.ToUpperInvariant())))
                {
                    dup.Add(r.ModelCode);
                    // Total bulan ikut dikoreksi supaya angka tetap sama dengan jumlah baris yang dipakai.
                    var acc = months[r.MonthNo];
                    acc.TotalSales -= r.Qty * r.Price / M;
                    acc.TotalOp -= r.Qty * r.OpUnit / M;
                    continue;
                }
                r.SourcePart = i + 1;
                rows.Add(r);
            }
            if (dup.Count > 0)
            {
                var names = dup.Distinct(StringComparer.OrdinalIgnoreCase).ToList();
                issues.Add(new DatasetIssue
                {
                    Severity = "Warning", Code = "DUPLICATE_FILE",
                    Message = $"[{name}] {names.Count} models already exist in the previous file and were ignored: {string.Join(", ", names.Take(6))}{(names.Count > 6 ? ", …" : "")}"
                });
            }
        }

        var hash = Convert.ToHexString(SHA256.HashData(Encoding.ASCII.GetBytes(string.Join("|", files.Select(f => f.Result.FileHash)))));
        return new ImportResult(hash, months.Values.OrderBy(m => m.MonthNo).ToList(), rows, issues);
    }
}
