using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using OperatingProfit.Web.Models;
using OperatingProfit.Web.Services;

namespace OperatingProfit.Web.Controllers;

/// <summary>Halaman 3 — Data dasar: upload MP Maps (1 file CU+CS atau 2 file line CU & CS), atau pakai hasil simulasi.</summary>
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
            Runs = await sims.ListAsync(ct)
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
            TempData["Error"] = "Pilih file MP Maps Source (.xlsx) terlebih dahulu.";
            return RedirectToAction(nameof(Index));
        }
        if (picked.Count > 2)
        {
            TempData["Error"] = "Maksimal 2 file: satu untuk line CU dan satu untuk line CS.";
            return RedirectToAction(nameof(Index));
        }
        foreach (var f in picked)
        {
            var ext = Path.GetExtension(f.FileName).ToLowerInvariant();
            if (ext is not (".xlsx" or ".xlsm" or ".xls"))
            {
                TempData["Error"] = $"Format file \"{f.FileName}\" harus Excel (.xlsx, .xlsm, atau .xls).";
                return RedirectToAction(nameof(Index));
            }
            if (f.Length > MaxFile)
            {
                TempData["Error"] = $"Ukuran \"{f.FileName}\" melebihi 60 MB.";
                return RedirectToAction(nameof(Index));
            }
        }

        var streams = picked.Select(f => (Stream: f.OpenReadStream(), FileName: Path.GetFileName(f.FileName))).ToList();
        try
        {
            var ds = await datasets.ImportAsync(streams, User.DisplayName(), notes, ct);
            if (ds.HasErrors) TempData["Error"] = "File gagal divalidasi. Lihat daftar masalah di bawah; data tidak diaktifkan.";
            else TempData["Flash"] = $"Data \"{ds.Name}\" ({ds.Lines}) berhasil di-upload dan sekarang menjadi data dasar aktif.";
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
            TempData["Flash"] = $"\"{ds.Name}\" sekarang menjadi data dasar aktif. Simulasi baru akan dibandingkan terhadap data ini.";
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
            TempData["Flash"] = "Data dasar aktif diganti.";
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
            TempData["Flash"] = "Data dihapus.";
        }
        catch (Exception ex) when (ex is InvalidOperationException or KeyNotFoundException)
        {
            TempData["Error"] = ex.Message;
        }
        return RedirectToAction(nameof(Index));
    }
}
