using Microsoft.AspNetCore.Mvc;
using OperatingProfit.Web.Models;
using OperatingProfit.Web.Services;

namespace OperatingProfit.Web.Controllers;

/// <summary>Halaman 1 — Editor simulasi.</summary>
public class SimulasiController(DatasetService datasets, SimulationService sims) : Controller
{
    [HttpGet("/")]
    [HttpGet("/simulasi")]
    public async Task<IActionResult> Index(int? dari, CancellationToken ct)
    {
        var data = await datasets.GetActiveAsync(ct);
        var vm = new EditorViewModel { Data = data };
        if (dari is int runId && await sims.GetAsync(runId, ct) is { } run)
        {
            if (data?.Dataset.Id != run.DatasetId)
            {
                TempData["Error"] = "The active base data differs from this simulation. Activate the original base data on the Base data page before editing again.";
                return RedirectToAction("Index", "Perbandingan", new { id = run.Id });
            }
            vm.FromRun = run;
            vm.Initial = SimulationService.ReadParameters(run);
        }
        else if (dari is not null) return NotFound();
        return View(vm);
    }

    [HttpPost("/simulasi/preview")]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Preview([FromBody] SimulationInput input, CancellationToken ct)
    {
        var r = await sims.RunAsync(input, ct);
        if (r is null) return BadRequest(new { error = "There is no active base data yet." });
        return Json(new
        {
            @base = Summary(r.Base),
            sim = Summary(r.Sim),
            bridge = new { r.Bridge.Volume, r.Bridge.Price, r.Bridge.ImportCharge, r.Bridge.Fx, r.Bridge.Total },
            changed = input.ChangedCount,
            months = r.Months.Select(m => new { m.MonthNo, m.InPeriod, m.OpBase, m.OpSim }),
            // Δ OP per model line ([model, set key, unit type, Δ OP]) for the grid; unchanged lines are left out.
            models = r.Models.Where(m => Math.Abs(m.OpS - m.OpB) >= 0.0005).Select(m => new object[] { m.Model, m.Product, m.Type, m.OpS - m.OpB })
        });
    }

    /// <summary>Uji satu skenario qty/harga ke setiap produk dan urutkan dari kenaikan OP terbesar.</summary>
    [HttpPost("/simulasi/rekomendasi")]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Rekomendasi([FromBody] RecommendRequest req, CancellationToken ct)
    {
        var dQty = Math.Round(req.DQty);
        var dPrice = req.DPrice;
        if (!double.IsFinite(dQty) || !double.IsFinite(dPrice) || dPrice <= -1)
            return BadRequest(new { error = "Invalid scenario: the price change must be greater than -100%." });
        // Tanpa kunci produk, skenario 0/0 tidak berarti apa-apa. Untuk satu baris yang disesuaikan user,
        // 0/0 boleh: artinya dampak menghapus perubahan produk itu.
        if (dQty == 0 && dPrice == 0 && req.Keys is not { Count: > 0 } && !req.Split)
            return BadRequest(new { error = "Enter a qty or price change for the scenario." });

        // Split: the qty test and the price test are ranked separately, so each column shows one effect.
        if (req.Split)
        {
            var input = req.Input ?? new SimulationInput();
            var byQty = dQty != 0 ? await sims.RecommendAsync(input, new ProductChange(dQty, 0), req.Keys, ct) : null;
            var byPrice = dPrice != 0 ? await sims.RecommendAsync(input, new ProductChange(0, dPrice), req.Keys, ct) : null;
            // No test yet: still list every model with its current OP (sorted by OP now on the client).
            var primary = byQty ?? byPrice ?? await sims.RecommendAsync(input, new ProductChange(0, 0), req.Keys, ct);
            if (primary is null) return BadRequest(new { error = "There is no active base data yet." });
            var priceOf = byPrice?.ToDictionary(x => x.Key, x => x.DeltaOp, StringComparer.OrdinalIgnoreCase);
            return Json(new
            {
                total = primary.Count,
                positive = primary.Count(x => x.DeltaOp > 0.05),
                items = primary.Take(Math.Clamp(req.Top, 1, 100_000)).Select(x => new
                {
                    key = x.Key, type = x.Type, series = x.Series,
                    dOpQty = byQty is null ? (double?)null : x.DeltaOp,
                    dOpPrice = priceOf is null ? (double?)null : priceOf.GetValueOrDefault(x.Key),
                    opNow = x.OpNow, salesNow = x.SalesNow
                })
            });
        }

        var list = await sims.RecommendAsync(req.Input ?? new SimulationInput(), new ProductChange(dQty, dPrice), req.Keys, ct);
        if (list is null) return BadRequest(new { error = "There is no active base data yet." });
        var positive = list.Count(x => x.DeltaOp > 0.05);
        return Json(new
        {
            total = list.Count,
            positive,
            items = list.Take(Math.Clamp(req.Top, 1, 100_000)).Select(x => new
            {
                key = x.Key, type = x.Type, series = x.Series, customer = x.Customer,
                dOp = x.DeltaOp, dSales = x.DeltaSales, dQty = x.DeltaQty, opNow = x.OpNow, opAfter = x.OpAfter, hasChange = x.HasChange
            })
        });
    }

    [HttpPost("/simulasi/generate")]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Generate([FromBody] GenerateRequest req, CancellationToken ct)
    {
        try
        {
            var run = await sims.GenerateAsync(req.Input ?? new SimulationInput(), req.Name, req.Notes, User.DisplayName(), User.UserId(), ct);
            return Json(new { id = run.Id, url = Url.Action("Index", "Perbandingan", new { id = run.Id }) });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    private static object Summary(Pl p) => new { p.Qty, p.Sales, p.Material, p.Dse, p.MarginalProfit, p.Op, p.OpPct };
}

public sealed class GenerateRequest
{
    public SimulationInput? Input { get; set; }
    public string? Name { get; set; }
    public string? Notes { get; set; }
}

public sealed class RecommendRequest
{
    public SimulationInput? Input { get; set; }
    public double DQty { get; set; }
    public double DPrice { get; set; }
    public List<string>? Keys { get; set; }
    public int Top { get; set; } = 10;
    public bool Split { get; set; }
}
