using Microsoft.AspNetCore.Mvc;
using OperatingProfit.Web.Models;
using OperatingProfit.Web.Services;

namespace OperatingProfit.Web.Controllers;

/// <summary>Halaman 2 — Perbandingan sebelum/sesudah dan log simulasi.</summary>
public class PerbandinganController(SimulationService sims) : Controller
{
    [HttpGet("/perbandingan/{id:int?}")]
    public async Task<IActionResult> Index(int? id, string? bandingkan, string? tab, CancellationToken ct)
    {
        var logs = await sims.ListAsync(ct);
        var vm = new CompareViewModel { Logs = logs, Tab = tab ?? "ringkasan" };

        var selectedId = id ?? logs.FirstOrDefault()?.Id;
        if (selectedId is int sid && await sims.GetAsync(sid, ct) is { } run)
        {
            vm.Run = run;
            vm.Parameters = SimulationService.ReadParameters(run);
            vm.Result = SimulationService.ReadResult(run);
        }

        var ids = (bandingkan ?? "").Split(',', StringSplitOptions.RemoveEmptyEntries)
            .Select(s => int.TryParse(s, out var n) ? n : 0).Where(n => n > 0).Take(6).ToList();
        if (ids.Count >= 2)
        {
            vm.Compared = (await sims.GetManyAsync(ids, ct)).Select(r => (r, SimulationService.ReadResult(r))).ToList();
            vm.Tab = "log";
        }
        return View(vm);
    }

    [HttpPost("/perbandingan/{id:int}/hapus")]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Hapus(int id, CancellationToken ct)
    {
        if (await sims.DeleteAsync(id, ct)) TempData["Flash"] = "Log simulasi dihapus.";
        else TempData["Error"] = "Log simulasi tidak ditemukan atau sudah dihapus.";
        return RedirectToAction(nameof(Index), new { tab = "log" });
    }
}
