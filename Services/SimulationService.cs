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
        for (var i = 0; i < 12; i++) fx[i] = (p.FxMonth ?? []).ElementAtOrDefault(i) is > 0 and var v ? v : null;
        p.FxMonth = fx;
        p.Mode = string.Equals(p.Mode, SimulationInput.ModeSplit, StringComparison.OrdinalIgnoreCase) ? SimulationInput.ModeSplit : SimulationInput.ModeCombined;
        p.Products = (p.Products ?? [])
            .Where(x => !string.IsNullOrWhiteSpace(x.Key) && x.Value is not null && x.Value.DPrice > -1
                        && double.IsFinite(x.Value.DQty) && double.IsFinite(x.Value.DPrice))
            .Select(x => KeyValuePair.Create(x.Key.Trim(), x.Value with
            {
                DQty = Math.Round(x.Value.DQty),
                // Per-month qty: 12 whole numbers, otherwise ignored.
                DQtyMonth = x.Value.DQtyMonth is { Length: 12 } m && m.All(double.IsFinite) ? m.Select(v => Math.Round(v)).ToArray() : null
            }))
            .Where(x => !x.Value.IsZero)
            .ToDictionary(x => x.Key, x => x.Value, StringComparer.OrdinalIgnoreCase);
        return p;
    }

    public async Task<SimulationResult?> RunAsync(SimulationInput p, CancellationToken ct = default)
    {
        var data = await datasets.GetActiveAsync(ct);
        return data is null ? null : SimulationEngine.Run(data.Rows, data.FxBase, Normalize(p));
    }

    /// <summary>Uji skenario ke setiap produk data dasar aktif; null bila belum ada data aktif.</summary>
    public async Task<List<Recommendation>?> RecommendAsync(SimulationInput p, ProductChange scenario, IEnumerable<string>? keys, CancellationToken ct = default)
    {
        var data = await datasets.GetActiveAsync(ct);
        if (data is null) return null;
        var only = keys?.Where(k => !string.IsNullOrWhiteSpace(k)).ToHashSet(StringComparer.OrdinalIgnoreCase);
        return SimulationEngine.Recommend(data.Rows, data.FxBase, Normalize(p), scenario, only is { Count: > 0 } ? only : null);
    }

    public async Task<SimulationRun> GenerateAsync(SimulationInput p, string? name, string? notes, string user, int? userId, CancellationToken ct = default)
    {
        var data = await datasets.GetActiveAsync(ct) ?? throw new InvalidOperationException("There is no active base data yet. Upload base data first.");
        Normalize(p);
        if (p.ChangedCount == 0)
            throw new InvalidOperationException("At least one model must be simulated (change qty or price) before creating a comparison.");

        var result = SimulationEngine.Run(data.Rows, data.FxBase, p);
        var number = (await db.SimulationRuns.MaxAsync(r => (int?)r.Number, ct) ?? 0) + 1;
        var run = new SimulationRun
        {
            DatasetId = data.Dataset.Id,
            Number = number,
            Name = string.IsNullOrWhiteSpace(name) ? $"Simulation #{number}" : name.Trim(),
            Notes = string.IsNullOrWhiteSpace(notes) ? null : notes.Trim(),
            CreatedBy = user,
            CreatedById = userId,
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

    /// <summary>Workbook bersusunan data dasar berisi data sesudah simulasi untuk satu log.</summary>
    public async Task<(byte[] Content, string FileName)?> ExportAsync(int runId, CancellationToken ct = default)
    {
        var run = await GetAsync(runId, ct);
        if (run is null) return null;
        var source = await datasets.GetAsync(run.DatasetId, ct) ?? throw new InvalidOperationException("The original base data of the simulation no longer exists.");
        var p = Normalize(ReadParameters(run));
        var sim = DatasetBuilder.FromSimulation(source.Rows, source.Months, p);

        var fx = p.FxGlobal is > 0 ? Fmt.Int(p.FxGlobal.Value) : "Base exchange rate (J3 of each sheet)";
        var fxMonths = string.Join(", ", p.FxMonth.Select((v, i) => v is > 0 ? $"{Fmt.Month(i + 1)} {Fmt.Int(v.Value)}" : null).Where(x => x is not null));
        var info = new List<(string, string)>
        {
            ("Simulation", $"#{run.Number} · {run.Name}"),
            ("Notes", run.Notes ?? "-"),
            ("Created", $"{Fmt.Date(run.CreatedAt)} by {run.CreatedBy}"),
            ("Original base data", source.Dataset.Name),
            ("Simulation period", Fmt.Period(p.MonthStart, p.MonthEnd)),
            ("Exchange rate", fx + (fxMonths.Length > 0 ? $" · per month: {fxMonths}" : "")),
            ("OP before (million IDR)", Fmt.Mn(run.OpBase)),
            ("OP after (million IDR)", Fmt.Mn(run.OpSim)),
            ("Downloaded", Fmt.Date(DateTime.Now)),
            ("", ""),
            ("Model/set changes", "Δ sales qty per month · Δ sales price")
        };
        info.AddRange(p.Products.OrderBy(x => x.Key).Select(x => (x.Key, x.Value.HasMonthly
            ? $"Δ qty per month: {string.Join(", ", Enumerable.Range(p.MonthStart, p.MonthEnd - p.MonthStart + 1).Select(m => $"{Fmt.Month(m)} {Fmt.DeltaInt(x.Value.QtyFor(m))}"))} (total {Fmt.DeltaInt(x.Value.QtyTotal(p.MonthStart, p.MonthEnd))}) · {Fmt.DeltaPct(x.Value.DPrice, 1)}"
            : $"{Fmt.DeltaInt(x.Value.DQty)} units/month · {Fmt.DeltaPct(x.Value.DPrice, 1)}")));

        var bytes = BaseDataExporter.Write(sim, $"Simulation #{run.Number} {run.Name}", info);
        var safe = string.Concat(run.Name.Select(c => Path.GetInvalidFileNameChars().Contains(c) ? '_' : c)).Trim();
        if (safe.Length > 80) safe = safe[..80];
        return (bytes, $"Base Data Simulation #{run.Number} - {safe}.xlsx");
    }

    public Task<List<SimulationRun>> ListAsync(CancellationToken ct = default) =>
        db.SimulationRuns.AsNoTracking().Include(r => r.Dataset)
            .OrderByDescending(r => r.CreatedAt)
            .Select(r => new SimulationRun
            {
                Id = r.Id, Number = r.Number, Name = r.Name, Notes = r.Notes, CreatedAt = r.CreatedAt, CreatedBy = r.CreatedBy, CreatedById = r.CreatedById,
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
        p.FxMonth ??= new double?[12];
        p.Mode ??= SimulationInput.ModeCombined;
        return p;
    }

    public static SimulationResult ReadResult(SimulationRun run) =>
        JsonSerializer.Deserialize<SimulationResult>(run.ResultJson, Json) ?? throw new InvalidDataException("The simulation result is corrupted.");
}
