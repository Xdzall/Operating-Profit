using System.Security.Claims;
using System.Security.Cryptography;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using OperatingProfit.Web.Data;

namespace OperatingProfit.Web.Services;

public static class AppClaims
{
    public const string UserId = "op:uid";
    public const string Stamp = "op:stamp";
    public const string MustChange = "op:must-change";
    public const string UserName = "op:username";
}

public static class UserExtensions
{
    public static int? UserId(this ClaimsPrincipal u) => int.TryParse(u.FindFirstValue(AppClaims.UserId), out var id) ? id : null;
    public static string DisplayName(this ClaimsPrincipal u) => u.Identity?.IsAuthenticated == true ? u.Identity.Name ?? "" : "";
    public static string LoginName(this ClaimsPrincipal u) => u.FindFirstValue(AppClaims.UserName) ?? "";
    public static bool IsAdmin(this ClaimsPrincipal u) => u.IsInRole(AppUser.RoleAdmin);
    public static string RoleName(this ClaimsPrincipal u) => u.IsAdmin() ? AppUser.RoleAdmin : AppUser.RoleFinance;
    /// <summary>Admin boleh menghapus log siapa pun; Finance hanya log buatannya.</summary>
    public static bool CanDelete(this ClaimsPrincipal u, SimulationRun run) => u.IsAdmin() || (run.CreatedById is int id && id == u.UserId());
}

public enum LoginOutcome { Ok, Invalid, Locked, Inactive }

public sealed record LoginResult(LoginOutcome Outcome, AppUser? User = null, DateTime? LockedUntil = null);

/// <summary>Snapshot kecil yang dicek setiap request untuk memastikan sesi masih sah.</summary>
public sealed record SessionCheck(bool IsActive, string Stamp, string Role);

public sealed class UserService(AppDbContext db, IMemoryCache cache)
{
    public const int MinPasswordLength = 8;
    private const int MaxFailed = 5;
    private static readonly TimeSpan Lockout = TimeSpan.FromMinutes(5);
    private static readonly PasswordHasher<AppUser> Hasher = new();

    private static string CacheKey(int id) => "user-session-" + id;

    public Task<bool> AnyAsync(CancellationToken ct = default) => db.Users.AnyAsync(ct);

    public Task<List<AppUser>> ListAsync(CancellationToken ct = default) =>
        db.Users.AsNoTracking().OrderBy(u => u.Role).ThenBy(u => u.UserName).ToListAsync(ct);

    public Task<AppUser?> FindAsync(int id, CancellationToken ct = default) => db.Users.FirstOrDefaultAsync(u => u.Id == id, ct);

    public async Task<SessionCheck?> SessionAsync(int id, CancellationToken ct = default)
    {
        if (cache.TryGetValue(CacheKey(id), out SessionCheck? s)) return s;
        var u = await db.Users.AsNoTracking().Where(x => x.Id == id)
            .Select(x => new SessionCheck(x.IsActive, x.SecurityStamp, x.Role)).FirstOrDefaultAsync(ct);
        cache.Set(CacheKey(id), u, TimeSpan.FromSeconds(30));
        return u;
    }

    public static string NormalizeUserName(string? s) => (s ?? "").Trim().ToLowerInvariant();

    public static string? ValidateUserName(string userName) =>
        userName.Length is < 3 or > 60 ? "Username must be 3–60 characters."
        : !userName.All(c => char.IsAsciiLetterOrDigit(c) || c is '.' or '_' or '-') ? "Username may only contain letters, digits, dot, underscore and hyphen."
        : null;

    public static string? ValidatePassword(string? password) =>
        string.IsNullOrEmpty(password) || password.Length < MinPasswordLength ? $"Password must be at least {MinPasswordLength} characters."
        : password.Length > 128 ? "Password must be at most 128 characters."
        : null;

    /// <summary>Password sementara 12 karakter tanpa huruf yang mirip (0/O, 1/l/I).</summary>
    public static string GeneratePassword()
    {
        const string chars = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        return string.Concat(Enumerable.Range(0, 12).Select(_ => chars[RandomNumberGenerator.GetInt32(chars.Length)]));
    }

    public async Task<AppUser> CreateAsync(string userName, string displayName, string role, string password, bool mustChange, string createdBy, CancellationToken ct = default)
    {
        userName = NormalizeUserName(userName);
        if (ValidateUserName(userName) is { } e1) throw new InvalidOperationException(e1);
        if (ValidatePassword(password) is { } e2) throw new InvalidOperationException(e2);
        if (role is not (AppUser.RoleAdmin or AppUser.RoleFinance)) throw new InvalidOperationException("Unknown role.");
        if (await db.Users.AnyAsync(u => u.UserName == userName, ct)) throw new InvalidOperationException($"Username \"{userName}\" is already taken.");

        var user = new AppUser
        {
            UserName = userName,
            DisplayName = string.IsNullOrWhiteSpace(displayName) ? userName : displayName.Trim(),
            Role = role,
            MustChangePassword = mustChange,
            CreatedAt = DateTime.Now,
            CreatedBy = createdBy
        };
        user.PasswordHash = Hasher.HashPassword(user, password);
        db.Users.Add(user);
        await db.SaveChangesAsync(ct);
        return user;
    }

    public async Task<LoginResult> LoginAsync(string userName, string password, CancellationToken ct = default)
    {
        userName = NormalizeUserName(userName);
        var user = await db.Users.FirstOrDefaultAsync(u => u.UserName == userName, ct);
        if (user is null)
        {
            Hasher.HashPassword(new AppUser(), password ?? ""); // waktu respons mirip, supaya username tidak bisa ditebak
            return new LoginResult(LoginOutcome.Invalid);
        }
        if (user.LockoutEnd is { } until && until > DateTime.Now) return new LoginResult(LoginOutcome.Locked, LockedUntil: until);

        var check = Hasher.VerifyHashedPassword(user, user.PasswordHash, password ?? "");
        if (check == PasswordVerificationResult.Failed)
        {
            user.FailedLogins++;
            if (user.FailedLogins >= MaxFailed)
            {
                user.FailedLogins = 0;
                user.LockoutEnd = DateTime.Now.Add(Lockout);
            }
            await db.SaveChangesAsync(ct);
            return user.LockoutEnd is { } l && l > DateTime.Now ? new LoginResult(LoginOutcome.Locked, LockedUntil: l) : new LoginResult(LoginOutcome.Invalid);
        }
        if (!user.IsActive) return new LoginResult(LoginOutcome.Inactive);

        if (check == PasswordVerificationResult.SuccessRehashNeeded) user.PasswordHash = Hasher.HashPassword(user, password!);
        user.FailedLogins = 0;
        user.LockoutEnd = null;
        user.LastLoginAt = DateTime.Now;
        await db.SaveChangesAsync(ct);
        return new LoginResult(LoginOutcome.Ok, user);
    }

    public async Task ChangePasswordAsync(int id, string current, string next, CancellationToken ct = default)
    {
        var user = await FindAsync(id, ct) ?? throw new KeyNotFoundException("Account not found.");
        if (Hasher.VerifyHashedPassword(user, user.PasswordHash, current ?? "") == PasswordVerificationResult.Failed)
            throw new InvalidOperationException("The current password is incorrect.");
        if (ValidatePassword(next) is { } e) throw new InvalidOperationException(e);
        if (next == current) throw new InvalidOperationException("The new password must differ from the current password.");
        user.PasswordHash = Hasher.HashPassword(user, next);
        user.MustChangePassword = false;
        Touch(user);
        await db.SaveChangesAsync(ct);
    }

    /// <summary>Admin mengganti password akun lain dengan password sementara baru; mengembalikan password itu.</summary>
    public async Task<string> ResetPasswordAsync(int id, CancellationToken ct = default)
    {
        var user = await FindAsync(id, ct) ?? throw new KeyNotFoundException("Account not found.");
        var password = GeneratePassword();
        user.PasswordHash = Hasher.HashPassword(user, password);
        user.MustChangePassword = true;
        user.FailedLogins = 0;
        user.LockoutEnd = null;
        Touch(user);
        await db.SaveChangesAsync(ct);
        return password;
    }

    public async Task SetActiveAsync(int id, bool active, int actingUserId, CancellationToken ct = default)
    {
        var user = await FindAsync(id, ct) ?? throw new KeyNotFoundException("Account not found.");
        if (user.Id == actingUserId && !active) throw new InvalidOperationException("You cannot deactivate your own account.");
        if (!active && user.Role == AppUser.RoleAdmin) await EnsureAnotherAdminAsync(user.Id, ct);
        user.IsActive = active;
        Touch(user);
        await db.SaveChangesAsync(ct);
    }

    public async Task SetRoleAsync(int id, string role, int actingUserId, CancellationToken ct = default)
    {
        if (role is not (AppUser.RoleAdmin or AppUser.RoleFinance)) throw new InvalidOperationException("Unknown role.");
        var user = await FindAsync(id, ct) ?? throw new KeyNotFoundException("Account not found.");
        if (user.Role == role) return;
        if (user.Id == actingUserId) throw new InvalidOperationException("You cannot change the role of your own account.");
        if (user.Role == AppUser.RoleAdmin) await EnsureAnotherAdminAsync(user.Id, ct);
        user.Role = role;
        Touch(user);
        await db.SaveChangesAsync(ct);
    }

    public async Task DeleteAsync(int id, int actingUserId, CancellationToken ct = default)
    {
        var user = await FindAsync(id, ct) ?? throw new KeyNotFoundException("Account not found.");
        if (user.Id == actingUserId) throw new InvalidOperationException("You cannot delete your own account.");
        if (user.Role == AppUser.RoleAdmin) await EnsureAnotherAdminAsync(user.Id, ct);
        db.Users.Remove(user);
        await db.SaveChangesAsync(ct);
        cache.Remove(CacheKey(id));
    }

    private async Task EnsureAnotherAdminAsync(int exceptId, CancellationToken ct)
    {
        if (!await db.Users.AnyAsync(u => u.Id != exceptId && u.Role == AppUser.RoleAdmin && u.IsActive, ct))
            throw new InvalidOperationException("There must be at least one other active admin.");
    }

    private void Touch(AppUser user)
    {
        user.SecurityStamp = Guid.NewGuid().ToString("N");
        cache.Remove(CacheKey(user.Id));
    }

    public static ClaimsPrincipal Principal(AppUser user, string scheme)
    {
        var claims = new List<Claim>
        {
            new(ClaimTypes.Name, user.DisplayName),
            new(ClaimTypes.Role, user.Role),
            new(AppClaims.UserId, user.Id.ToString()),
            new(AppClaims.UserName, user.UserName),
            new(AppClaims.Stamp, user.SecurityStamp)
        };
        if (user.MustChangePassword) claims.Add(new Claim(AppClaims.MustChange, "1"));
        return new ClaimsPrincipal(new ClaimsIdentity(claims, scheme));
    }
}
