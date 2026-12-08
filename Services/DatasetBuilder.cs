using System.Security.Cryptography;
using System.Text;
using OperatingProfit.Web.Data;

namespace OperatingProfit.Web.Services;

/// <summary>Baris dan header bulan hasil simulasi, dalam bentuk data dasar (nilai per unit IDR).</summary>
public sealed record SimulatedData(List<CostRow> Rows, List<DatasetMonth> Months)
{
    /// <summary>Model yang qty simulasinya 0 tetapi masih menanggung fixed non-labor (tidak bisa dinyatakan per unit di Excel).</summary>
    public List<CostRow> ZeroQtyWithFixed => Rows.Where(r => r.Qty == 0 && Math.Abs(r.FixedTotal) > 0.5).ToList();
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
        var outRows = new List<CostRow>(rows.Count);
        foreach (var r in rows)
        {
            var fxB = fxBase.GetValueOrDefault(r.MonthNo);
            var fxS = SimulationEngine.FxUsed(p, r.MonthNo, fxB);
            var ch = SimulationEngine.InPeriod(p, r.MonthNo) ? SimulationEngine.ChangeFor(p, r) : null;
            var s = SimulationEngine.SimulateRow(r, ch, fxB, fxS);
            var fixedUnit = s.Qty > 0 ? r.FixedTotal / s.Qty : 0;
            outRows.Add(new CostRow
            {
                MonthNo = r.MonthNo, SourceRow = r.SourceRow, SourcePart = r.SourcePart,
                ModelCode = r.ModelCode, UnitType = r.UnitType, ProductKey = r.ProductKey, GroupCode = r.GroupCode,
                Series = r.Series, Customer = r.Customer, Region = r.Region, IsService = r.IsService,
                Qty = s.Qty, Price = s.Price, MatUsd = s.MatUsd, ImportRatio = r.ImportRatio, Material = s.Material,
                Dse = r.Dse, Labor = r.Labor, FixedOther = fixedUnit, FixedTotal = r.FixedTotal,
                OpUnit = s.Price - s.Material - r.Dse - r.Labor - fixedUnit
            });
        }

        var outMonths = months.OrderBy(m => m.MonthNo).Select(m =>
        {
            var mr = outRows.Where(r => r.MonthNo == m.MonthNo).ToList();
            return new DatasetMonth
            {
                MonthNo = m.MonthNo,
                FxBase = SimulationEngine.FxUsed(p, m.MonthNo, m.FxBase),
                ImportRatio = m.ImportRatio,
                TotalQty = mr.Where(r => !r.IsService).Sum(r => r.Qty),
                TotalSales = mr.Sum(r => r.Qty * r.Price) / M,
                TotalOp = mr.Sum(r => r.Qty * (r.Price - r.Material - r.Dse - r.Labor) - r.FixedTotal) / M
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
    /// Menggabungkan 1–2 file MP Maps (mis. line CU dan line CS) menjadi satu data dasar.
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
                        MonthNo = m.MonthNo, FxBase = m.FxBase, ImportRatio = m.ImportRatio,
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
