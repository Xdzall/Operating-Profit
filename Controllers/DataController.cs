using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using OperatingProfit.Web.Models;
using OperatingProfit.Web.Services;

namespace OperatingProfit.Web.Controllers;

/// <summary>Halaman 3 — Data dasar: upload file data dasar (1 file CU+CS atau 2 file line CU & CS), atau pakai hasil simulasi.</summary>
public class DataController(DatasetService datasets, SimulationService sims) : Controller
{
    private const long MaxFile = 60L * 1024 * 1024;

    [HttpGet("/data")]
    public async Task<IActionResult> Index(int? id, CancellationToken ct)
    {
        var list = await datasets.ListAsync(ct);
        var active = list.FirstOrDefault(d => d.IsActive);
        var focus = (id is int i ? list.FirstOrDefault(d => d.Id == i) : null) ?? list.FirstOrDefault();
        var vm = new DataViewModel
        {
            Datasets = list,
            Active = active,
            Focus = focus,
            ActiveMonths = active is null ? [] : await datasets.MonthsAsync(active.Id, ct),
            Runs = await sims.ListAsync(ct),
            AvgFx = await datasets.AverageFxAsync(ct)
        };
        return View(vm);
    }

    [HttpPost("/data/upload")]
    [ValidateAntiForgeryToken]
    [RequestSizeLimit(2 * MaxFile + 5 * 1024 * 1024)]
    public async Task<IActionResult> Upload(List<IFormFile>? files, string? notes, CancellationToken ct)
    {
        var picked = (files ?? []).Where(f => f is { Length: > 0 }).ToList();
        if (picked.Count == 0)
        {
            TempData["Error"] = "Choose a base data file (.xlsx) first.";
            return RedirectToAction(nameof(Index));
        }
        if (picked.Count > 2)
        {
            TempData["Error"] = "At most 2 files: one for the CU line and one for the CS line.";
            return RedirectToAction(nameof(Index));
        }
        foreach (var f in picked)
        {
            var ext = Path.GetExtension(f.FileName).ToLowerInvariant();
            if (ext is not (".xlsx" or ".xlsm" or ".xls"))
            {
                TempData["Error"] = $"\"{f.FileName}\" must be an Excel file (.xlsx, .xlsm or .xls).";
                return RedirectToAction(nameof(Index));
            }
            if (f.Length > MaxFile)
            {
                TempData["Error"] = $"\"{f.FileName}\" is larger than 60 MB.";
                return RedirectToAction(nameof(Index));
            }
        }

        var streams = picked.Select(f => (Stream: f.OpenReadStream(), FileName: Path.GetFileName(f.FileName))).ToList();
        try
        {
            var ds = await datasets.ImportAsync(streams, User.DisplayName(), notes, ct);
            if (ds.HasErrors) TempData["Error"] = "The file failed validation. See the issues below; the data was not activated.";
            else TempData["Flash"] = $"\"{ds.Name}\" ({ds.Lines}) was uploaded and is now the active base data.";
            return RedirectToAction(nameof(Index), new { id = ds.Id });
        }
        finally
        {
            foreach (var s in streams) await s.Stream.DisposeAsync();
        }
    }

    /// <summary>Simulasi tersimpan dijadikan data dasar aktif, supaya simulasi berikutnya dibandingkan terhadap hasil itu.</summary>
    [HttpPost("/data/dari-simulasi")]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> DariSimulasi(int runId, string? back, CancellationToken ct)
    {
        try
        {
            var ds = await datasets.CreateFromRunAsync(runId, User.DisplayName(), ct);
            TempData["Flash"] = $"\"{ds.Name}\" is now the active base data. New simulations will be compared against it.";
            return RedirectToAction(nameof(Index), new { id = ds.Id });
        }
        catch (Exception ex) when (ex is InvalidOperationException or KeyNotFoundException)
        {
            TempData["Error"] = ex.Message;
            return back == "perbandingan" ? Redirect(Url.Content($"~/perbandingan/{runId}")) : RedirectToAction(nameof(Index));
        }
    }

    [HttpPost("/data/{id:int}/aktifkan")]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Aktifkan(int id, CancellationToken ct)
    {
        try
        {
            await datasets.ActivateAsync(id, ct);
            TempData["Flash"] = "Active base data changed.";
        }
        catch (Exception ex) when (ex is InvalidOperationException or KeyNotFoundException)
        {
            TempData["Error"] = ex.Message;
        }
        return RedirectToAction(nameof(Index), new { id });
    }

    [HttpPost("/data/{id:int}/hapus")]
    [ValidateAntiForgeryToken]
    [Authorize(Policy = "Admin")]
    public async Task<IActionResult> Hapus(int id, CancellationToken ct)
    {
        try
        {
            await datasets.DeleteAsync(id, ct);
            TempData["Flash"] = "Data deleted.";
        }
        catch (Exception ex) when (ex is InvalidOperationException or KeyNotFoundException)
        {
            TempData["Error"] = ex.Message;
        }
        return RedirectToAction(nameof(Index));
    }
}
