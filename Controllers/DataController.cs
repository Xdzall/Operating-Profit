using Microsoft.AspNetCore.Mvc;
using OperatingProfit.Web.Models;
using OperatingProfit.Web.Services;

namespace OperatingProfit.Web.Controllers;

/// <summary>Halaman 3 — Upload data dasar (MP Maps Source).</summary>
public class DataController(DatasetService datasets) : Controller
{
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
            ActiveMonths = active is null ? [] : await datasets.MonthsAsync(active.Id, ct)
        };
        return View(vm);
    }

    [HttpPost("/data/upload")]
    [ValidateAntiForgeryToken]
    [RequestSizeLimit(60 * 1024 * 1024)]
    public async Task<IActionResult> Upload(IFormFile? file, string? notes, CancellationToken ct)
    {
        if (file is null || file.Length == 0)
        {
            TempData["Error"] = "Pilih file MP Maps Source (.xlsx) terlebih dahulu.";
            return RedirectToAction(nameof(Index));
        }
        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (ext is not (".xlsx" or ".xlsm" or ".xls"))
        {
            TempData["Error"] = "Format file harus Excel (.xlsx, .xlsm, atau .xls).";
            return RedirectToAction(nameof(Index));
        }

        await using var stream = file.OpenReadStream();
        var user = User.Identity?.IsAuthenticated == true ? User.Identity.Name! : Environment.UserName;
        var ds = await datasets.ImportAsync(stream, Path.GetFileName(file.FileName), user, notes, ct);
        if (ds.HasErrors) TempData["Error"] = "File gagal divalidasi. Lihat daftar masalah di bawah; data tidak diaktifkan.";
        else TempData["Flash"] = $"Data \"{ds.Name}\" berhasil di-upload dan sekarang menjadi data dasar aktif.";
        return RedirectToAction(nameof(Index), new { id = ds.Id });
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
