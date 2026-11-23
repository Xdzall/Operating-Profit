using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using OperatingProfit.Web.Data;
using OperatingProfit.Web.Models;
using OperatingProfit.Web.Services;

namespace OperatingProfit.Web.Controllers;

/// <summary>Masuk, keluar, setup admin pertama, dan ganti password.</summary>
public class AccountController(UserService users) : Controller
{
    private const string Scheme = CookieAuthenticationDefaults.AuthenticationScheme;

    [AllowAnonymous]
    [HttpGet("/masuk")]
    public async Task<IActionResult> Login(string? returnUrl, CancellationToken ct)
    {
        if (!await users.AnyAsync(ct)) return RedirectToAction(nameof(Setup));
        if (User.Identity?.IsAuthenticated == true) return LocalRedirect(SafeReturn(returnUrl));
        return View(new LoginViewModel { ReturnUrl = returnUrl });
    }

    [AllowAnonymous]
    [HttpPost("/masuk")]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Login(LoginViewModel vm, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(vm.UserName) || string.IsNullOrEmpty(vm.Password))
        {
            vm.Error = "Enter your username and password.";
            return View(vm);
        }
        var r = await users.LoginAsync(vm.UserName, vm.Password, ct);
        switch (r.Outcome)
        {
            case LoginOutcome.Ok:
                await SignInAsync(r.User!, vm.Remember);
                return r.User!.MustChangePassword ? RedirectToAction(nameof(Password)) : LocalRedirect(SafeReturn(vm.ReturnUrl));
            case LoginOutcome.Locked:
                vm.Error = $"Too many failed attempts. Try again after {r.LockedUntil:HH:mm}.";
                break;
            case LoginOutcome.Inactive:
                vm.Error = "This account is deactivated. Contact an administrator.";
                break;
            default:
                vm.Error = "Incorrect username or password.";
                break;
        }
        vm.Password = "";
        return View(vm);
    }

    [HttpPost("/keluar")]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Logout()
    {
        await HttpContext.SignOutAsync(Scheme);
        return RedirectToAction(nameof(Login));
    }

    /// <summary>Hanya tersedia selama belum ada akun sama sekali: membuat admin pertama.</summary>
    [AllowAnonymous]
    [HttpGet("/setup")]
    public async Task<IActionResult> Setup(CancellationToken ct) =>
        await users.AnyAsync(ct) ? RedirectToAction(nameof(Login)) : View(new SetupViewModel());

    [AllowAnonymous]
    [HttpPost("/setup")]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Setup(SetupViewModel vm, CancellationToken ct)
    {
        if (await users.AnyAsync(ct)) return RedirectToAction(nameof(Login));
        if (vm.Password != vm.Confirm)
        {
            vm.Error = "The passwords do not match.";
            return View(vm);
        }
        try
        {
            var admin = await users.CreateAsync(vm.UserName ?? "", vm.DisplayName ?? "", AppUser.RoleAdmin, vm.Password ?? "", false, "setup", ct);
            await SignInAsync(admin, false);
            TempData["Flash"] = $"Admin account \"{admin.UserName}\" created. Create Finance accounts under Users.";
            return RedirectToAction("Index", "Users");
        }
        catch (InvalidOperationException ex)
        {
            vm.Error = ex.Message;
            vm.Password = vm.Confirm = "";
            return View(vm);
        }
    }

    [HttpGet("/akun/password")]
    public IActionResult Password() => View(new PasswordViewModel { Forced = User.FindFirst(AppClaims.MustChange) is not null });

    [HttpPost("/akun/password")]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Password(PasswordViewModel vm, CancellationToken ct)
    {
        vm.Forced = User.FindFirst(AppClaims.MustChange) is not null;
        if (vm.Next != vm.Confirm)
        {
            vm.Error = "The new passwords do not match.";
            return View(vm);
        }
        try
        {
            var id = User.UserId() ?? throw new KeyNotFoundException("Invalid session.");
            await users.ChangePasswordAsync(id, vm.Current ?? "", vm.Next ?? "", ct);
            // Security stamp berubah: masuk ulang dengan klaim baru (sesi lain otomatis keluar).
            var user = await users.FindAsync(id, ct);
            await SignInAsync(user!, false);
            TempData["Flash"] = "Password changed.";
            return Redirect(Url.Content("~/simulasi"));
        }
        catch (Exception ex) when (ex is InvalidOperationException or KeyNotFoundException)
        {
            vm.Error = ex.Message;
            return View(vm);
        }
    }

    private Task SignInAsync(AppUser user, bool remember) =>
        HttpContext.SignInAsync(Scheme, UserService.Principal(user, Scheme), new AuthenticationProperties
        {
            IsPersistent = remember,
            ExpiresUtc = remember ? DateTimeOffset.UtcNow.AddDays(7) : null
        });

    private string SafeReturn(string? returnUrl) =>
        !string.IsNullOrEmpty(returnUrl) && Url.IsLocalUrl(returnUrl) ? returnUrl : Url.Content("~/simulasi");
}
