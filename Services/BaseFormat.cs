using System.Globalization;
using System.Text;

namespace OperatingProfit.Web.Services;

/// <summary>
/// Susunan file data dasar ("Based Format"): 12 sheet Apr–Mar dan sheet Master Model.
/// Importer mencari kolom lewat teks header (baris Model s/d 2 baris di bawahnya), bukan posisi kolom tetap,
/// dan membaca baris model sampai baris terakhir, jadi model di Master Model maupun di sheet bulan boleh bertambah.
/// </summary>
public static class BaseFormat
{
    public static readonly string[] Months = ["Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec", "Jan", "Feb", "Mar"];
    public const string MasterSheet = "Master Model";

    /// <summary>Satu kolom rincian fixed cost (rate × SUT). Variable = ikut qty (direct labor), selain itu fixed.</summary>
    public sealed record Detail(string Category, string Item, bool Variable);

    public const string DirectLabor = "Direct Labor Cost";
    public const string IndirectLabor = "Indirect Labor Cost";
    public const string ManufacturingExp = "Manufacturing Exp";
    public const string ProductionGroupExp = "Production Group Exp";
    public const string Depreciation = "Depreciation  FA";
    public const string Moulding = "Moulding  Exp";
    public const string HeadOffice = "Head Office  Exp";

    public static readonly Detail[] FixedDetail =
    [
        new(DirectLabor, "Permanent - Full", true), new(DirectLabor, "Permanent CAC", true), new(DirectLabor, "Permanent SKD", true),
        new(DirectLabor, "KWT - Full", true), new(DirectLabor, "KWT CAC", true), new(DirectLabor, "KWT SKD", true),
        new(IndirectLabor, "Full manufacturing", false), new(IndirectLabor, "SKD", false),
        new(ManufacturingExp, "Full manufacturing", false), new(ManufacturingExp, "SKD", false),
        new(ProductionGroupExp, "Full manufacturing", false), new(ProductionGroupExp, "SKD", false),
        new(Depreciation, "common", false), new(Depreciation, "6.35", false), new(Depreciation, "24PF", false), new(Depreciation, "SKD", false),
        new(Moulding, "common", false), new(Moulding, "6.35", false), new(Moulding, "24PF", false), new(Moulding, "SKD", false),
        new(HeadOffice, "Full manufacturing", false), new(HeadOffice, "SKD", false)
    ];

    /// <summary>
    /// Teks header yang dibandingkan: huruf kecil, hanya huruf dan angka ("Inc.Dec\nFixed Cost" → "incdecfixedcost").
    /// Ejaan lain di file asli ("Operationg", "Labour") disamakan.
    /// </summary>
    public static string Norm(object? v)
    {
        var s = v switch
        {
            null => "",
            double d => d.ToString(CultureInfo.InvariantCulture),
            _ => v.ToString() ?? ""
        };
        var sb = new StringBuilder(s.Length);
        foreach (var ch in s.ToLowerInvariant())
            if (ch is >= 'a' and <= 'z' or >= '0' and <= '9') sb.Append(ch);
        return sb.ToString().Replace("operationg", "operating").Replace("labour", "labor");
    }

    /// <summary>Destination di Master Model (Domestic/Export) → wilayah yang dipakai aplikasi.</summary>
    public static string Region(string? destination)
    {
        var n = Norm(destination);
        if (n.StartsWith("exp")) return "Ekspor";
        if (n.StartsWith("dom")) return "Domestik";
        return destination?.Trim() ?? "";
    }

    public static string Destination(string region) => region switch
    {
        "Ekspor" => "Export",
        "Domestik" => "Domestic",
        _ => region
    };

    /// <summary>CU-/CS- satu set (kunci = kode tanpa prefix); model lain berdiri sendiri.</summary>
    public static (string UnitType, string ProductKey) Unit(string model)
    {
        if (model.StartsWith("CU-", StringComparison.OrdinalIgnoreCase)) return ("CU", model[3..]);
        if (model.StartsWith("CS-", StringComparison.OrdinalIgnoreCase)) return ("CS", model[3..]);
        return ("Lain", model);
    }
}
