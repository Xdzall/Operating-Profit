using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using OperatingProfit.Web.Data;
using OperatingProfit.Web.Models;
using OperatingProfit.Web.Services;

namespace OperatingProfit.Web.Controllers;

/// <summary>Kelola akun (khusus admin): admin membuat akun Finance dan memberi password sementara.</summary>
[Authorize(Policy = "Admin")]
public class UsersController(UserService users) : Controller
{
    [HttpGet("/pengguna")]
    public async Task<IActionResult> Index(CancellationToken ct) =>
        View(new UsersViewModel { Users = await users.ListAsync(ct), CurrentUserId = User.UserId() ?? 0 });

    [HttpPost("/pengguna")]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Create(string? userName, string? displayName, string? role, string? password, CancellationToken ct)
    {
        try
        {
            var generated = string.IsNullOrWhiteSpace(password);
            var pwd = generated ? UserService.GeneratePassword() : password!;
            var user = await users.CreateAsync(userName ?? "", displayName ?? "", role ?? AppUser.RoleFinance, pwd, mustChange: true, User.DisplayName(), ct);
            TempData["Credential"] = $"{user.UserName}\n{pwd}\n{user.DisplayName}\n{user.Role}";
            TempData["Flash"] = $"Akun {user.Role} \"{user.UserName}\" dibuat. Berikan password sementara ke pengguna; password wajib diganti saat login pertama.";
        }
        catch (InvalidOperationException ex)
        {
            TempData["Error"] = ex.Message;
            TempData["FormUserName"] = userName;
            TempData["FormDisplayName"] = displayName;
            TempData["FormRole"] = role;
        }
        return RedirectToAction(nameof(Index));
    }

    [HttpPost("/pengguna/{id:int}/reset")]
    [ValidateAntiForgeryToken]
    public Task<IActionResult> Reset(int id, CancellationToken ct) => Do(async () =>
    {
        var pwd = await users.ResetPasswordAsync(id, ct);
        var u = await users.FindAsync(id, ct);
        TempData["Credential"] = $"{u!.UserName}\n{pwd}\n{u.DisplayName}\n{u.Role}";
        return $"Password \"{u.UserName}\" direset. Sesi aktif akun itu otomatis keluar.";
    });

    [HttpPost("/pengguna/{id:int}/status")]
    [ValidateAntiForgeryToken]
    public Task<IActionResult> Status(int id, bool active, CancellationToken ct) => Do(async () =>
    {
        await users.SetActiveAsync(id, active, User.UserId() ?? 0, ct);
        return active ? "Akun diaktifkan." : "Akun dinonaktifkan dan tidak bisa login.";
    });

    [HttpPost("/pengguna/{id:int}/peran")]
    [ValidateAntiForgeryToken]
    public Task<IActionResult> Role(int id, string role, CancellationToken ct) => Do(async () =>
    {
        await users.SetRoleAsync(id, role, User.UserId() ?? 0, ct);
        return $"Peran diubah menjadi {role}.";
    });

    [HttpPost("/pengguna/{id:int}/hapus")]
    [ValidateAntiForgeryToken]
    public Task<IActionResult> Delete(int id, CancellationToken ct) => Do(async () =>
    {
        await users.DeleteAsync(id, User.UserId() ?? 0, ct);
        return "Akun dihapus.";
    });

    private async Task<IActionResult> Do(Func<Task<string>> action)
    {
        try
        {
            TempData["Flash"] = await action();
        }
        catch (Exception ex) when (ex is InvalidOperationException or KeyNotFoundException)
        {
            TempData["Error"] = ex.Message;
        }
        return RedirectToAction(nameof(Index));
    }
}
