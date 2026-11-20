using System.Globalization;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.Localization;
using Microsoft.EntityFrameworkCore;
using OperatingProfit.Web.Data;
using OperatingProfit.Web.Services;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllersWithViews();
builder.Services.AddMemoryCache();
builder.Services.AddDbContext<AppDbContext>(o =>
    o.UseSqlServer(builder.Configuration.GetConnectionString("Default"), sql => sql.CommandTimeout(120)));
builder.Services.AddScoped<DatasetService>();
builder.Services.AddScoped<SimulationService>();
builder.Services.AddScoped<UserService>();
builder.Services.Configure<FormOptions>(o => o.MultipartBodyLengthLimit = 125 * 1024 * 1024);
builder.Services.AddAntiforgery(o => o.HeaderName = "RequestVerificationToken");

// Login dengan akun aplikasi (Admin / Finance). Semua halaman wajib login kecuali yang diberi [AllowAnonymous].
builder.Services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
    .AddCookie(o =>
    {
        o.LoginPath = "/masuk";
        o.LogoutPath = "/keluar";
        o.AccessDeniedPath = "/akses-ditolak";
        o.Cookie.Name = "op.auth";
        o.Cookie.HttpOnly = true;
        o.Cookie.SameSite = SameSiteMode.Lax;
        o.Cookie.SecurePolicy = CookieSecurePolicy.SameAsRequest;
        o.ExpireTimeSpan = TimeSpan.FromHours(10);
        o.SlidingExpiration = true;
        o.Events.OnValidatePrincipal = async ctx =>
        {
            // Sesi ditolak bila akun dihapus/nonaktif, atau password/peran berubah sejak login.
            var id = ctx.Principal?.UserId();
            var users = ctx.HttpContext.RequestServices.GetRequiredService<UserService>();
            var s = id is int uid ? await users.SessionAsync(uid) : null;
            if (s is null || !s.IsActive || s.Stamp != ctx.Principal!.FindFirst(AppClaims.Stamp)?.Value || !ctx.Principal.IsInRole(s.Role))
            {
                ctx.RejectPrincipal();
                await ctx.HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
            }
        };
        o.Events.OnRedirectToLogin = ctx =>
        {
            // Panggilan fetch (JSON) mendapat 401, bukan halaman login.
            if (ctx.Request.Headers.ContainsKey("RequestVerificationToken") || ctx.Request.ContentType?.Contains("json") == true)
                ctx.Response.StatusCode = StatusCodes.Status401Unauthorized;
            else ctx.Response.Redirect(ctx.RedirectUri);
            return Task.CompletedTask;
        };
    });
builder.Services.AddAuthorizationBuilder()
    .SetFallbackPolicy(new AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build())
    .AddPolicy("Admin", p => p.RequireRole(AppUser.RoleAdmin));

var app = builder.Build();

// Buat / perbarui skema database otomatis saat aplikasi start (cocok untuk publish langsung ke IIS).
using (var scope = app.Services.CreateScope())
{
    scope.ServiceProvider.GetRequiredService<AppDbContext>().Database.Migrate();
}

var id = new CultureInfo("id-ID");
app.UseRequestLocalization(new RequestLocalizationOptions
{
    DefaultRequestCulture = new RequestCulture(id),
    SupportedCultures = [id],
    SupportedUICultures = [id]
});

if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/Error");
}

app.UseStatusCodePagesWithReExecute("/Error", "?code={0}");
app.UseRouting();
app.UseAuthentication();
app.UseAuthorization();

// Password sementara dari admin wajib diganti sebelum memakai aplikasi.
app.Use(async (ctx, next) =>
{
    if (ctx.User.FindFirst(AppClaims.MustChange) is not null)
    {
        var path = ctx.Request.Path;
        var allowed = path.StartsWithSegments("/akun/password") || path.StartsWithSegments("/keluar") || path.StartsWithSegments("/Error")
                      || ctx.GetEndpoint()?.Metadata.GetMetadata<IAllowAnonymous>() is not null;
        if (!allowed)
        {
            ctx.Response.Redirect(ctx.Request.PathBase + "/akun/password");
            return;
        }
    }
    await next();
});

app.MapStaticAssets().AllowAnonymous();
app.MapControllerRoute("default", "{controller=Simulasi}/{action=Index}/{id?}").WithStaticAssets();

app.Run();
