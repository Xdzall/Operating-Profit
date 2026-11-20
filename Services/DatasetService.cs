using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using OperatingProfit.Web.Data;

namespace OperatingProfit.Web.Services;

/// <summary>Produk di editor: set CU+CS (kunci = nama tanpa prefix) atau model tunggal. Qty & sales dasar per bulan (indeks 0 = Apr).</summary>
public sealed record ProductInfo(string Key, string Type, string Series, string Customer, string Region, string Models,
    double[] QtyMonth, double[] UnitsMonth, double[] SalesMonth);

/// <summary>Dataset aktif yang sudah dimuat ke memori untuk simulasi.</summary>
public sealed record ActiveData(Dataset Dataset, List<CostRow> Rows, Dictionary<int, double> FxBase, List<ProductInfo> Products);

public sealed record SidebarInfo(string? DatasetName, DateTime? UploadedAt, int RunCount);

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

    public async Task<Dataset> ImportAsync(Stream file, string fileName, string user, string? notes, CancellationToken ct = default)
    {
        var result = MpMapsImporter.Read(file);
        var ds = new Dataset
        {
            Name = Path.GetFileNameWithoutExtension(fileName),
            FileName = fileName,
            FileHash = result.FileHash,
            Notes = string.IsNullOrWhiteSpace(notes) ? null : notes.Trim(),
            UploadedBy = user,
            UploadedAt = DateTime.Now,
            HasErrors = result.HasErrors,
            Months = result.Months,
            Rows = result.HasErrors ? [] : result.Rows,
            Issues = result.Issues,
            ModelCount = result.Rows.Select(r => r.ModelCode).Distinct(StringComparer.OrdinalIgnoreCase).Count(),
            RowCount = result.Rows.Count
        };

        if (await db.Datasets.AnyAsync(d => d.FileHash == ds.FileHash && !d.HasErrors, ct))
            ds.Issues.Add(new DatasetIssue { Severity = "Info", Code = "SAME_FILE", Message = "File yang sama persis sudah pernah di-upload." });

        // Data valid langsung jadi data dasar aktif.
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        if (!ds.HasErrors)
        {
            await db.Datasets.Where(d => d.IsActive).ExecuteUpdateAsync(s => s.SetProperty(d => d.IsActive, false), ct);
            ds.IsActive = true;
        }
        db.Datasets.Add(ds);
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        Invalidate(cache);
        return ds;
    }

    public async Task ActivateAsync(int id, CancellationToken ct = default)
    {
        var ds = await db.Datasets.FirstOrDefaultAsync(d => d.Id == id, ct) ?? throw new KeyNotFoundException("Data tidak ditemukan.");
        if (ds.HasErrors) throw new InvalidOperationException("Data dengan error validasi tidak bisa diaktifkan.");
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        await db.Datasets.Where(d => d.IsActive).ExecuteUpdateAsync(s => s.SetProperty(d => d.IsActive, false), ct);
        ds.IsActive = true;
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        Invalidate(cache);
    }

    public async Task DeleteAsync(int id, CancellationToken ct = default)
    {
        var ds = await db.Datasets.FirstOrDefaultAsync(d => d.Id == id, ct) ?? throw new KeyNotFoundException("Data tidak ditemukan.");
        if (ds.IsActive) throw new InvalidOperationException("Data yang sedang aktif tidak bisa dihapus.");
        if (await db.SimulationRuns.AnyAsync(r => r.DatasetId == id, ct))
            throw new InvalidOperationException("Data ini dipakai oleh log simulasi; hapus log terkait lebih dulu.");
        db.Datasets.Remove(ds);
        await db.SaveChangesAsync(ct);
        Invalidate(cache);
    }

    public Task<List<Dataset>> ListAsync(CancellationToken ct = default) =>
        db.Datasets.AsNoTracking().Include(d => d.Issues).OrderByDescending(d => d.UploadedAt).ToListAsync(ct);

    public Task<List<DatasetMonth>> MonthsAsync(int datasetId, CancellationToken ct = default) =>
        db.DatasetMonths.AsNoTracking().Where(m => m.DatasetId == datasetId).OrderBy(m => m.MonthNo).ToListAsync(ct);

    public async Task<SidebarInfo> SidebarAsync(CancellationToken ct = default)
    {
        if (cache.TryGetValue(SidebarKey, out SidebarInfo? info) && info is not null) return info;
        var active = await db.Datasets.AsNoTracking().Where(d => d.IsActive).Select(d => new { d.Name, d.UploadedAt }).FirstOrDefaultAsync(ct);
        var runs = await db.SimulationRuns.CountAsync(ct);
        info = new SidebarInfo(active?.Name, active?.UploadedAt, runs);
        cache.Set(SidebarKey, info, TimeSpan.FromMinutes(5));
        return info;
    }

    public Task<ActiveData?> GetActiveAsync(CancellationToken ct = default) => GetAsync(null, ct);

    /// <summary>Memuat dataset (aktif bila id kosong) beserta katalog produk. Dataset aktif di-cache.</summary>
    public async Task<ActiveData?> GetAsync(int? id, CancellationToken ct = default)
    {
        if (id is null && cache.TryGetValue(ActiveKey, out ActiveData? cached) && cached is not null) return cached;

        var ds = id is null
            ? await db.Datasets.AsNoTracking().FirstOrDefaultAsync(d => d.IsActive, ct)
            : await db.Datasets.AsNoTracking().FirstOrDefaultAsync(d => d.Id == id, ct);
        if (ds is null) return null;

        var rows = await db.CostRows.AsNoTracking().Where(r => r.DatasetId == ds.Id).OrderBy(r => r.MonthNo).ThenBy(r => r.SourceRow).ToListAsync(ct);
        var fx = await db.DatasetMonths.AsNoTracking().Where(m => m.DatasetId == ds.Id).ToDictionaryAsync(m => m.MonthNo, m => m.FxBase, ct);
        var data = new ActiveData(ds, rows, fx, BuildProducts(rows));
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
            foreach (var r in g)
            {
                var k = r.MonthNo - 1;
                units[k] += r.Qty;
                sales[k] += r.Qty * r.Price / 1e6;
                // Qty set dihitung dari unit CU (atau CS bila set hanya punya CS).
                if (!isSet || r.UnitType == "CU" || (!hasCu && r.UnitType == "CS")) qty[k] += r.Qty;
            }
            var models = isSet ? string.Join(" + ", g.Select(r => r.UnitType).Where(t => t is "CU" or "CS").Distinct().OrderByDescending(x => x)) : "Model tunggal";
            list.Add(new ProductInfo(g.Key, isSet ? "Set" : "Model", first.Series, first.Customer, first.Region, models, qty, units, sales));
        }
        return list;
    }
}
