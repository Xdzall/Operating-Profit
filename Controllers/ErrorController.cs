using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace OperatingProfit.Web.Controllers;

[AllowAnonymous]
public class ErrorController : Controller
{
    [Route("/Error")]
    [ResponseCache(Duration = 0, Location = ResponseCacheLocation.None, NoStore = true)]
    public IActionResult Index(int? code)
    {
        ViewData["Code"] = code ?? 500;
        return View("~/Views/Shared/Error.cshtml");
    }

    /// <summary>Tujuan redirect cookie auth saat peran tidak cukup (mis. Finance membuka menu admin).</summary>
    [Route("/akses-ditolak")]
    [ResponseCache(Duration = 0, Location = ResponseCacheLocation.None, NoStore = true)]
    public IActionResult Forbidden()
    {
        ViewData["Code"] = 403;
        Response.StatusCode = StatusCodes.Status403Forbidden;
        return View("~/Views/Shared/Error.cshtml");
    }
}
