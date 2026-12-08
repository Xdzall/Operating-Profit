using System.Globalization;

namespace OperatingProfit.Web.Services;

/// <summary>Indonesian-style numbers (dot thousands, comma decimals), English month names and dates for the FY (Apr–Mar).</summary>
public static class Fmt
{
    // Negative numbers use the typographic minus sign (U+2212), as in the client-side formatting.
    private static readonly CultureInfo Id = CreateId();
    private static CultureInfo CreateId()
    {
        var c = (CultureInfo)new CultureInfo("id-ID").Clone();
        c.NumberFormat.NegativeSign = "−";
        return CultureInfo.ReadOnly(c);
    }
    private static readonly CultureInfo En = new("en-GB");
    public static readonly string[] Months = ["Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec", "Jan", "Feb", "Mar"];

    public static string Month(int no) => no is >= 1 and <= 12 ? Months[no - 1] : "-";
    public static string Period(int start, int end) => start == end ? Month(start) : $"{Month(start)}–{Month(end)}";

    /// <summary>Million IDR, 1 decimal.</summary>
    public static string Mn(double v) => Math.Abs(v) < 0.05 ? "0,0" : v.ToString("N1", Id);
    public static string Delta(double v) => Math.Abs(v) < 0.05 ? "0,0" : (v > 0 ? "+" : "") + v.ToString("N1", Id);
    public static string Int(double v) => v.ToString("N0", Id);
    public static string DeltaInt(double v) => Math.Abs(v) < 0.5 ? "0" : (v > 0 ? "+" : "") + v.ToString("N0", Id);
    public static string Pct(double v, int dec = 2) => (v * 100).ToString("N" + dec, Id) + "%";
    public static string DeltaPct(double v, int dec = 2) => Math.Abs(v) < 0.00005 ? "0%" : (v > 0 ? "+" : "") + (v * 100).ToString("N" + dec, Id) + "%";
    public static string Date(DateTime d) => d.ToString("d MMM yyyy, HH:mm", En);

    /// <summary>Colour class for a change: up = favourable (green), down = red. invert for costs.</summary>
    public static string Tone(double v, bool invert = false) =>
        Math.Abs(v) < 0.05 ? "tone-flat" : (v > 0) ^ invert ? "tone-up" : "tone-down";
}
