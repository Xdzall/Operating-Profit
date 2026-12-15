using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using OperatingProfit.Web.Data;

namespace OperatingProfit.Web.Services;

/// <summary>
/// Produk di editor mode gabung: set CU+CS (kunci = nama tanpa prefix) atau model tunggal. Qty & sales dasar per bulan (indeks 0 = Apr).
/// PriceMonth = harga per unit di data dasar (rata-rata unit anggota set), tetap ada walau qty bulan itu 0.
/// </summary>
public sealed record ProductInfo(string Key, string Type, string Series, string Customer, string Region, string Models,
    double[] QtyMonth, double[] UnitsMonth, double[] SalesMonth, List<string> Members, double[] PriceMonth);

/// <summary>Model di editor mode pisah: satu unit CU, CS, atau model tunggal. PriceMonth = harga per unit di data dasar.</summary>
public sealed record ModelInfo(string Code, string UnitType, string SetKey, string Series, string Customer, string Region,
    double[] QtyMonth, double[] SalesMonth, double[] PriceMonth);

/// <summary>Dataset yang sudah dimuat ke memori untuk simulasi.</summary>
public sealed record ActiveData(Dataset Dataset, List<CostRow> Rows, Dictionary<int, double> FxBase, List<DatasetMonth> Months,
    List<ProductInfo> Products, List<ModelInfo> Models);

public sealed record SidebarInfo(string? DatasetName, DateTime? UploadedAt, int RunCount, string? Source);

public sealed class DatasetService(AppDbContext db, IMemoryCache cache)
{
    private const string ActiveKey = "active-dataset";
    private const string SidebarKey = "sidebar-info";

    public static void Invalidate(IMemoryCache cache)
    {
        cache.Remove(ActiveKey);
        cache.Remove(SidebarKey);
    }

    public static void InvalidateSidebar(IMemoryCache cache) => cache.Remove(SidebarKey);

    /// <summary>Upload 1 file data dasar (CU + CS) atau 2 file (line CU dan line CS) yang digabung menjadi satu data dasar.</summary>
    public async Task<Dataset> ImportAsync(IReadOnlyList<(Stream Stream, string FileName)> files, string user, string? notes, CancellationToken ct = default)
    {
        if (files.Count is < 1 or > 2) throw new InvalidOperationException("Upload 1 file (CU + CS) or 2 files (CU line and CS line).");
        var parts = files.Select(f => (f.FileName, BaseDataImporter.Read(f.Stream))).ToList();
        var result = DatasetBuilder.Merge(parts);

        var names = files.Select(f => Path.GetFileNameWithoutExtension(f.FileName)).ToList();
        var ds = new Dataset
        {
            Name = Trim(string.Join(" + ", names), 200),
            FileName = Trim(string.Join(" + ", files.Select(f => f.FileName)), 600),
            FileHash = result.FileHash,
            Notes = string.IsNullOrWhiteSpace(notes) ? null : notes.Trim(),
            UploadedBy = user,
            UploadedAt = DateTime.Now,
            HasErrors = result.HasErrors,
            Months = result.Months,
            Rows = result.HasErrors ? [] : result.Rows,
            Issues = result.Issues,
            ModelCount = result.Rows.Select(r => r.ModelCode).Distinct(StringComparer.OrdinalIgnoreCase).Count(),
            RowCount = result.Rows.Count,
            Source = Dataset.SourceUpload,
            FileCount = files.Count,
            Lines = DatasetBuilder.LinesOf(result.Rows)
        };

        if (await db.Datasets.AnyAsync(d => d.FileHash == ds.FileHash && !d.HasErrors, ct))
            ds.Issues.Add(new DatasetIssue { Severity = "Info", Code = "SAME_FILE", Message = "The exact same file has been uploaded before." });

        await SaveAsActiveAsync(ds, activate: !ds.HasErrors, ct);
        return ds;
    }

    /// <summary>Hasil simulasi tersimpan dijadikan data dasar baru (langsung aktif).</summary>
    public async Task<Dataset> CreateFromRunAsync(int runId, string user, CancellationToken ct = default)
    {
        var run = await db.SimulationRuns.AsNoTracking().FirstOrDefaultAsync(r => r.Id == runId, ct)
                  ?? throw new KeyNotFoundException("Simulation log not found.");
        var source = await GetAsync(run.DatasetId, ct) ?? throw new InvalidOperationException("The original base data of the simulation no longer exists.");
        var p = SimulationService.Normalize(SimulationService.ReadParameters(run));
        var sim = DatasetBuilder.FromSimulation(source.Rows, source.Months, p);

        var issues = new List<DatasetIssue>
        {
            new() { Severity = "Info", Code = "FROM_RUN", Message = $"Created from simulation #{run.Number} \"{run.Name}\" (original base data: {source.Dataset.Name}, period {Fmt.Period(p.MonthStart, p.MonthEnd)})." }
        };
        var zero = sim.ZeroQtyWithFixed.Select(r => r.ModelCode).Distinct(StringComparer.OrdinalIgnoreCase).ToList();
        if (zero.Count > 0)
            issues.Add(new DatasetIssue { Severity = "Info", Code = "ZERO_QTY", Message = $"{zero.Count} models now have qty 0 but still carry fixed cost that no other model in that month shares, so it stays counted: {string.Join(", ", zero.Take(6))}{(zero.Count > 6 ? ", …" : "")}" });

        var ds = new Dataset
        {
            Name = Trim($"Simulation #{run.Number} · {run.Name}", 200),
            FileName = $"From simulation #{run.Number}",
            FileHash = "",
            Notes = Trim($"Base: {source.Dataset.Name}", 500),
            UploadedBy = user,
            UploadedAt = DateTime.Now,
            Months = sim.Months,
            Rows = sim.Rows,
            Issues = issues,
            ModelCount = sim.Rows.Select(r => r.ModelCode).Distinct(StringComparer.OrdinalIgnoreCase).Count(),
            RowCount = sim.Rows.Count,
            Source = Dataset.SourceSimulation,
            SourceRunId = run.Id,
            FileCount = 0,
            Lines = source.Dataset.Lines is { Length: > 0 } l ? l : DatasetBuilder.LinesOf(sim.Rows)
        };
        await SaveAsActiveAsync(ds, activate: true, ct);
        return ds;
    }

    private async Task SaveAsActiveAsync(Dataset ds, bool activate, CancellationToken ct)
    {
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        if (activate)
        {
            await db.Datasets.Where(d => d.IsActive).ExecuteUpdateAsync(s => s.SetProperty(d => d.IsActive, false), ct);
            ds.IsActive = true;
        }
        db.Datasets.Add(ds);
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        Invalidate(cache);
    }

    public async Task ActivateAsync(int id, CancellationToken ct = default)
    {
        var ds = await db.Datasets.FirstOrDefaultAsync(d => d.Id == id, ct) ?? throw new KeyNotFoundException("Data not found.");
        if (ds.HasErrors) throw new InvalidOperationException("Data with validation errors cannot be activated.");
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        await db.Datasets.Where(d => d.IsActive).ExecuteUpdateAsync(s => s.SetProperty(d => d.IsActive, false), ct);
        ds.IsActive = true;
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        Invalidate(cache);
    }

    public async Task DeleteAsync(int id, CancellationToken ct = default)
    {
        var ds = await db.Datasets.FirstOrDefaultAsync(d => d.Id == id, ct) ?? throw new KeyNotFoundException("Data not found.");
        if (ds.IsActive) throw new InvalidOperationException("The active data cannot be deleted.");
        if (await db.SimulationRuns.AnyAsync(r => r.DatasetId == id, ct))
            throw new InvalidOperationException("This data is used by simulation logs; delete those logs first.");
        db.Datasets.Remove(ds);
        await db.SaveChangesAsync(ct);
        Invalidate(cache);
    }

    public Task<List<Dataset>> ListAsync(CancellationToken ct = default) =>
        db.Datasets.AsNoTracking().Include(d => d.Issues).OrderByDescending(d => d.UploadedAt).ToListAsync(ct);

    public Task<Dictionary<int, double>> AverageFxAsync(CancellationToken ct = default) =>
        db.DatasetMonths.AsNoTracking().GroupBy(m => m.DatasetId)
            .Select(g => new { g.Key, Avg = g.Average(m => m.FxBase) }).ToDictionaryAsync(x => x.Key, x => x.Avg, ct);

    public Task<List<DatasetMonth>> MonthsAsync(int datasetId, CancellationToken ct = default) =>
        db.DatasetMonths.AsNoTracking().Where(m => m.DatasetId == datasetId).OrderBy(m => m.MonthNo).ToListAsync(ct);

    public async Task<SidebarInfo> SidebarAsync(CancellationToken ct = default)
    {
        if (cache.TryGetValue(SidebarKey, out SidebarInfo? info) && info is not null) return info;
        var active = await db.Datasets.AsNoTracking().Where(d => d.IsActive).Select(d => new { d.Name, d.UploadedAt, d.Source }).FirstOrDefaultAsync(ct);
        var runs = await db.SimulationRuns.CountAsync(ct);
        info = new SidebarInfo(active?.Name, active?.UploadedAt, runs, active?.Source);
        cache.Set(SidebarKey, info, TimeSpan.FromMinutes(5));
        return info;
    }

    public Task<ActiveData?> GetActiveAsync(CancellationToken ct = default) => GetAsync(null, ct);

    /// <summary>Memuat dataset (aktif bila id kosong) beserta katalog produk. Dataset aktif di-cache.</summary>
    public async Task<ActiveData?> GetAsync(int? id, CancellationToken ct = default)
    {
        if (cache.TryGetValue(ActiveKey, out ActiveData? cached) && cached is not null && (id is null || cached.Dataset.Id == id)) return cached;

        var ds = id is null
            ? await db.Datasets.AsNoTracking().FirstOrDefaultAsync(d => d.IsActive, ct)
            : await db.Datasets.AsNoTracking().FirstOrDefaultAsync(d => d.Id == id, ct);
        if (ds is null) return null;

        var rows = await db.CostRows.AsNoTracking().Where(r => r.DatasetId == ds.Id)
            .OrderBy(r => r.MonthNo).ThenBy(r => r.SourcePart).ThenBy(r => r.SourceRow).ToListAsync(ct);
        var months = await MonthsAsync(ds.Id, ct);
        var data = new ActiveData(ds, rows, months.ToDictionary(m => m.MonthNo, m => m.FxBase), months, BuildProducts(rows), BuildModels(rows));
        if (ds.IsActive) cache.Set(ActiveKey, data, TimeSpan.FromHours(6));
        return data;
    }

    private static List<ProductInfo> BuildProducts(List<CostRow> rows)
    {
        var list = new List<ProductInfo>();
        foreach (var g in rows.Where(r => !r.IsService).GroupBy(r => r.ProductKey, StringComparer.OrdinalIgnoreCase))
        {
            var first = g.First();
            var isSet = g.Any(r => r.UnitType is "CU" or "CS");
            var hasCu = g.Any(r => r.UnitType == "CU");
            var qty = new double[12];
            var units = new double[12];
            var sales = new double[12];
            var price = new double[12];
            var priceN = new int[12];
            foreach (var r in g)
            {
                var k = r.MonthNo - 1;
                if (r.Price != 0) { price[k] += r.Price; priceN[k]++; }
                units[k] += r.Qty;
                sales[k] += r.Qty * r.Price / 1e6;
                // Qty set dihitung dari unit CU (atau CS bila set hanya punya CS).
                if (!isSet || r.UnitType == "CU" || (!hasCu && r.UnitType == "CS")) qty[k] += r.Qty;
            }
            var members = g.Select(r => r.ModelCode).Distinct(StringComparer.OrdinalIgnoreCase).OrderBy(x => x).ToList();
            var models = isSet ? string.Join(" + ", g.Select(r => r.UnitType).Where(t => t is "CU" or "CS").Distinct().OrderByDescending(x => x)) : "Single model";
            for (var k = 0; k < 12; k++) price[k] = priceN[k] > 0 ? price[k] / priceN[k] : 0;
            list.Add(new ProductInfo(g.Key, isSet ? "Set" : "Model", first.Series, first.Customer, first.Region, models, qty, units, sales, members, price));
        }
        return list;
    }

    private static List<ModelInfo> BuildModels(List<CostRow> rows)
    {
        var list = new List<ModelInfo>();
        foreach (var g in rows.Where(r => !r.IsService).GroupBy(r => r.ModelCode, StringComparer.OrdinalIgnoreCase))
        {
            var first = g.First();
            var qty = new double[12];
            var sales = new double[12];
            var price = new double[12];
            foreach (var r in g)
            {
                qty[r.MonthNo - 1] += r.Qty;
                sales[r.MonthNo - 1] += r.Qty * r.Price / 1e6;
                if (r.Price != 0) price[r.MonthNo - 1] = r.Price;
            }
            list.Add(new ModelInfo(g.Key, first.UnitType, first.UnitType is "CU" or "CS" ? first.ProductKey : "",
                first.Series, first.Customer, first.Region, qty, sales, price));
        }
        // Urut per set lalu CU sebelum CS, supaya pasangan unit berdekatan.
        return list.OrderBy(m => m.SetKey.Length > 0 ? m.SetKey : m.Code, StringComparer.OrdinalIgnoreCase)
            .ThenBy(m => m.UnitType == "CU" ? 0 : m.UnitType == "CS" ? 1 : 2).ToList();
    }

    private static string Trim(string s, int max) => s.Length <= max ? s : s[..(max - 1)] + "…";
}
