using System.Globalization;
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
builder.Services.Configure<FormOptions>(o => o.MultipartBodyLengthLimit = 60 * 1024 * 1024);
builder.Services.AddAntiforgery(o => o.HeaderName = "RequestVerificationToken");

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
app.MapStaticAssets();
app.MapControllerRoute("default", "{controller=Simulasi}/{action=Index}/{id?}").WithStaticAssets();

app.Run();
