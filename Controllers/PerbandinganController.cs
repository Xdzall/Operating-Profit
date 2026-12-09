using Microsoft.AspNetCore.Mvc;
using OperatingProfit.Web.Models;
using OperatingProfit.Web.Services;

namespace OperatingProfit.Web.Controllers;

/// <summary>Halaman 2 — Perbandingan sebelum/sesudah dan riwayat simulasi.</summary>
public class PerbandinganController(SimulationService sims) : Controller
{
    [HttpGet("/perbandingan/{id:int?}")]
    public async Task<IActionResult> Index(int? id, string? bandingkan, string? tab, CancellationToken ct)
    {
        var logs = await sims.ListAsync(ct);
        // Tab lama "sebelum"/"sesudah" sekarang menjadi satu tabel berdampingan.
        var t = tab is "sebelum" or "sesudah" ? "tabel" : tab is "ringkasan" or "tabel" or "baris" or "bulan" or "log" ? tab : "ringkasan";
        var vm = new CompareViewModel { Logs = logs, Tab = t };

        var selectedId = id ?? logs.FirstOrDefault()?.Id;
        if (selectedId is int sid && await sims.GetAsync(sid, ct) is { } run)
        {
            vm.Run = run;
            vm.Parameters = SimulationService.ReadParameters(run);
            vm.Result = SimulationService.ReadResult(run);
        }
        else if (id is not null) return NotFound();

        var ids = (bandingkan ?? "").Split(',', StringSplitOptions.RemoveEmptyEntries)
            .Select(s => int.TryParse(s, out var n) ? n : 0).Where(n => n > 0).Distinct().Take(6).ToList();
        if (ids.Count >= 2)
        {
            vm.Compared = (await sims.GetManyAsync(ids, ct)).Select(r => (r, SimulationService.ReadResult(r))).ToList();
            vm.Tab = "log";
        }
        return View(vm);
    }

    /// <summary>Unduh file Excel bersusunan data dasar berisi data sesudah simulasi.</summary>
    [HttpGet("/perbandingan/{id:int}/unduh")]
    public async Task<IActionResult> Unduh(int id, CancellationToken ct)
    {
        try
        {
            var file = await sims.ExportAsync(id, ct);
            if (file is null) return NotFound();
            return File(file.Value.Content, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", file.Value.FileName);
        }
        catch (InvalidOperationException ex)
        {
            TempData["Error"] = ex.Message;
            return RedirectToAction(nameof(Index), new { id });
        }
    }

    [HttpPost("/perbandingan/{id:int}/hapus")]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Hapus(int id, CancellationToken ct)
    {
        var run = await sims.GetAsync(id, ct);
        if (run is null) TempData["Error"] = "The simulation log was not found or has been deleted.";
        else if (!User.CanDelete(run)) TempData["Error"] = "Only an admin or the author of the simulation can delete this log.";
        else if (await sims.DeleteAsync(id, ct)) TempData["Flash"] = "Simulation log deleted.";
        return RedirectToAction(nameof(Index), new { tab = "log" });
    }
}
