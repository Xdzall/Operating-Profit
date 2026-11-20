using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using OperatingProfit.Web.Data;

namespace OperatingProfit.Web.Services;

public sealed class SimulationService(AppDbContext db, DatasetService datasets, IMemoryCache cache)
{
    public static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

    public static SimulationInput Normalize(SimulationInput p)
    {
        p.MonthStart = Math.Clamp(p.MonthStart, 1, 12);
        p.MonthEnd = Math.Clamp(p.MonthEnd, p.MonthStart, 12);
        if (p.FxGlobal is <= 0) p.FxGlobal = null;
        var fx = new double?[12];
        for (var i = 0; i < 12; i++) fx[i] = p.FxMonth.ElementAtOrDefault(i) is > 0 and var v ? v : null;
        p.FxMonth = fx;
        p.Products = (p.Products ?? [])
            .Where(x => x.Value is not null && (x.Value.DQty != 0 || x.Value.DPrice != 0) && x.Value.DPrice > -1)
            .ToDictionary(x => x.Key, x => x.Value, StringComparer.OrdinalIgnoreCase);
        return p;
    }

    public async Task<SimulationResult?> RunAsync(SimulationInput p, CancellationToken ct = default)
    {
        var data = await datasets.GetActiveAsync(ct);
        return data is null ? null : SimulationEngine.Run(data.Rows, data.FxBase, Normalize(p));
    }

    public async Task<SimulationRun> GenerateAsync(SimulationInput p, string? name, string? notes, string user, CancellationToken ct = default)
    {
        var data = await datasets.GetActiveAsync(ct) ?? throw new InvalidOperationException("Belum ada data dasar aktif. Upload data dasar terlebih dahulu.");
        Normalize(p);
        if (p.ChangedCount == 0)
            throw new InvalidOperationException("Minimal satu model harus disimulasikan (ubah qty atau harga) sebelum membuat perbandingan.");

        var result = SimulationEngine.Run(data.Rows, data.FxBase, p);
        var number = (await db.SimulationRuns.MaxAsync(r => (int?)r.Number, ct) ?? 0) + 1;
        var run = new SimulationRun
        {
            DatasetId = data.Dataset.Id,
            Number = number,
            Name = string.IsNullOrWhiteSpace(name) ? $"Simulasi #{number}" : name.Trim(),
            Notes = string.IsNullOrWhiteSpace(notes) ? null : notes.Trim(),
            CreatedBy = user,
            CreatedAt = DateTime.Now,
            MonthStart = p.MonthStart,
            MonthEnd = p.MonthEnd,
            FxGlobal = p.FxGlobal,
            ChangedProducts = p.ChangedCount,
            SalesBase = result.Base.Sales,
            SalesSim = result.Sim.Sales,
            OpBase = result.Base.Op,
            OpSim = result.Sim.Op,
            ParametersJson = JsonSerializer.Serialize(p, Json),
            ResultJson = JsonSerializer.Serialize(result, Json)
        };
        db.SimulationRuns.Add(run);
        await db.SaveChangesAsync(ct);
        DatasetService.InvalidateSidebar(cache);
        return run;
    }

    public Task<List<SimulationRun>> ListAsync(CancellationToken ct = default) =>
        db.SimulationRuns.AsNoTracking().Include(r => r.Dataset)
            .OrderByDescending(r => r.CreatedAt)
            .Select(r => new SimulationRun
            {
                Id = r.Id, Number = r.Number, Name = r.Name, Notes = r.Notes, CreatedAt = r.CreatedAt, CreatedBy = r.CreatedBy,
                DatasetId = r.DatasetId, Dataset = r.Dataset, MonthStart = r.MonthStart, MonthEnd = r.MonthEnd, FxGlobal = r.FxGlobal,
                ChangedProducts = r.ChangedProducts, SalesBase = r.SalesBase, SalesSim = r.SalesSim, OpBase = r.OpBase, OpSim = r.OpSim
            })
            .ToListAsync(ct);

    public Task<SimulationRun?> GetAsync(int id, CancellationToken ct = default) =>
        db.SimulationRuns.AsNoTracking().Include(r => r.Dataset).FirstOrDefaultAsync(r => r.Id == id, ct);

    public async Task<List<SimulationRun>> GetManyAsync(IEnumerable<int> ids, CancellationToken ct = default)
    {
        var set = ids.Distinct().ToList();
        var runs = await db.SimulationRuns.AsNoTracking().Include(r => r.Dataset).Where(r => set.Contains(r.Id)).ToListAsync(ct);
        return runs.OrderBy(r => set.IndexOf(r.Id)).ToList();
    }

    /// <returns>true bila log ditemukan dan dihapus.</returns>
    public async Task<bool> DeleteAsync(int id, CancellationToken ct = default)
    {
        var n = await db.SimulationRuns.Where(r => r.Id == id).ExecuteDeleteAsync(ct);
        DatasetService.InvalidateSidebar(cache);
        return n > 0;
    }

    public static SimulationInput ReadParameters(SimulationRun run)
    {
        var p = JsonSerializer.Deserialize<SimulationInput>(run.ParametersJson, Json) ?? new SimulationInput();
        p.Products = new Dictionary<string, ProductChange>(p.Products ?? [], StringComparer.OrdinalIgnoreCase);
        return p;
    }

    public static SimulationResult ReadResult(SimulationRun run) =>
        JsonSerializer.Deserialize<SimulationResult>(run.ResultJson, Json) ?? throw new InvalidDataException("Hasil simulasi rusak.");
}
