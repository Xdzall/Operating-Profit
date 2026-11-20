using System.Globalization;

namespace OperatingProfit.Web.Services;

/// <summary>Format angka gaya Indonesia (titik ribuan, koma desimal) dan nama bulan FY (Apr–Mar).</summary>
public static class Fmt
{
    private static readonly CultureInfo Id = new("id-ID");
    public static readonly string[] Months = ["Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des", "Jan", "Feb", "Mar"];

    public static string Month(int no) => no is >= 1 and <= 12 ? Months[no - 1] : "-";
    public static string Period(int start, int end) => start == end ? Month(start) : $"{Month(start)}–{Month(end)}";

    /// <summary>Juta IDR, 1 desimal.</summary>
    public static string Mn(double v) => Math.Abs(v) < 0.05 ? "0,0" : v.ToString("N1", Id);
    public static string Delta(double v) => Math.Abs(v) < 0.05 ? "0,0" : (v > 0 ? "+" : "") + v.ToString("N1", Id);
    public static string Int(double v) => v.ToString("N0", Id);
    public static string DeltaInt(double v) => Math.Abs(v) < 0.5 ? "0" : (v > 0 ? "+" : "") + v.ToString("N0", Id);
    public static string Pct(double v, int dec = 2) => (v * 100).ToString("N" + dec, Id) + "%";
    public static string DeltaPct(double v, int dec = 2) => Math.Abs(v) < 0.00005 ? "0%" : (v > 0 ? "+" : "") + (v * 100).ToString("N" + dec, Id) + "%";
    public static string Date(DateTime d) => d.ToString("d MMM yyyy, HH:mm", Id);

    /// <summary>Kelas warna untuk selisih: naik = baik (hijau), turun = merah. invert untuk biaya.</summary>
    public static string Tone(double v, bool invert = false) =>
        Math.Abs(v) < 0.05 ? "tone-flat" : (v > 0) ^ invert ? "tone-up" : "tone-down";
}
