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
            vm.FromRun = run;
            vm.Initial = SimulationService.ReadParameters(run);
        }
        return View(vm);
    }

    [HttpPost("/simulasi/preview")]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Preview([FromBody] SimulationInput input, CancellationToken ct)
    {
        var r = await sims.RunAsync(input, ct);
        if (r is null) return BadRequest(new { error = "Belum ada data dasar aktif." });
        return Json(new
        {
            @base = Summary(r.Base),
            sim = Summary(r.Sim),
            bridge = new { r.Bridge.Volume, r.Bridge.Price, r.Bridge.ImportCharge, r.Bridge.Fx, r.Bridge.Total },
            changed = input.ChangedCount,
            months = r.Months.Select(m => new { m.MonthNo, m.InPeriod, m.OpBase, m.OpSim })
        });
    }

    [HttpPost("/simulasi/generate")]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Generate([FromBody] GenerateRequest req, CancellationToken ct)
    {
        try
        {
            var run = await sims.GenerateAsync(req.Input ?? new SimulationInput(), req.Name, req.Notes, UserName(), ct);
            return Json(new { id = run.Id, url = Url.Action("Index", "Perbandingan", new { id = run.Id }) });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    private static object Summary(Pl p) => new { p.Qty, p.Sales, p.Material, p.Dse, p.MarginalProfit, p.Op, p.OpPct };

    private string UserName() => User.Identity?.IsAuthenticated == true ? User.Identity.Name! : Environment.UserName;
}

public sealed class GenerateRequest
{
    public SimulationInput? Input { get; set; }
    public string? Name { get; set; }
    public string? Notes { get; set; }
}
