using System.Text.Json.Serialization;
using OperatingProfit.Web.Data;

namespace OperatingProfit.Web.Services;

/// <summary>
/// Change for one product (CU+CS set or single model): ΔQty units per month for every unit, ΔPrice as a fraction (0.02 = +2%).
/// DQtyMonth (12 values, index 0 = Apr) overrides DQty with a different qty change per month.
/// </summary>
public sealed record ProductChange(double DQty, double DPrice)
{
    public double[]? DQtyMonth { get; init; }

    [JsonIgnore] public bool HasMonthly => DQtyMonth is { Length: 12 };
    [JsonIgnore] public bool IsZero => DPrice == 0 && (HasMonthly ? DQtyMonth!.All(v => v == 0) : DQty == 0);

    /// <summary>Qty change applied to the given month (1 = Apr … 12 = Mar).</summary>
    public double QtyFor(int monthNo) => HasMonthly ? DQtyMonth![Math.Clamp(monthNo, 1, 12) - 1] : DQty;

    /// <summary>Sum of the qty change over the months of a period.</summary>
    public double QtyTotal(int monthStart, int monthEnd)
    {
        double t = 0;
        for (var m = monthStart; m <= monthEnd; m++) t += QtyFor(m);
        return t;
    }
}

public sealed class SimulationInput
{
    public const string ModeCombined = "gabung";
    public const string ModeSplit = "pisah";

    public int MonthStart { get; set; } = 1;
    public int MonthEnd { get; set; } = 12;
    /// <summary>Kurs simulasi IDR/USD untuk semua bulan di periode. Kosong = kurs dasar.</summary>
    public double? FxGlobal { get; set; }
    /// <summary>Kurs per bulan (indeks 0 = Apr); mengalahkan FxGlobal.</summary>
    public double?[] FxMonth { get; set; } = new double?[12];
    /// <summary>
    /// Kunci = kode set (tanpa prefix CU-/CS-, berlaku untuk CU dan CS) atau kode model (CU-…, CS-…, model tunggal).
    /// Perubahan per model mengalahkan perubahan set.
    /// </summary>
    public Dictionary<string, ProductChange> Products { get; set; } = new(StringComparer.OrdinalIgnoreCase);
    /// <summary>Tampilan editor: gabung (set CU+CS) atau pisah (per unit). Tidak mengubah rumus.</summary>
    public string Mode { get; set; } = ModeCombined;

    public int ChangedCount => Products.Count(p => !p.Value.IsZero);
}

public sealed record Pl(double Qty, double Sales, double Material, double Dse, double Labor, double FixedOther)
{
    public double MarginalProfit => Sales - Material - Dse;
    public double Op => Sales - Material - Dse - Labor - FixedOther;
    public double OpPct => Sales != 0 ? Op / Sales : 0;
}

public sealed record Bridge(double Volume, double Price, double ImportCharge, double Fx)
{
    public double Total => Volume + Price + ImportCharge + Fx;
}

public sealed record MonthLine(int MonthNo, bool InPeriod, double FxBase, double FxSim,
    double QtyBase, double QtySim, double SalesBase, double SalesSim, double OpBase, double OpSim);

/// <summary>Satu model dalam periode: angka sebelum (B) dan sesudah (S), Juta IDR kecuali qty.</summary>
public sealed record ModelLine(string Model, string Product, string Type, string Series, string Customer, string Region, bool Changed,
    double QtyB, double QtyS, double SalesB, double SalesS, double MatB, double MatS, double DseB, double DseS,
    double LaborFixB, double LaborFixS, double OpB, double OpS)
{
    /// <summary>Harga per unit di data dasar dan sesudah simulasi (rata-rata bulan periode), tetap ada walau qty 0.</summary>
    public double ListPriceB { get; init; }
    public double ListPriceS { get; init; }
    public double PriceB => QtyB != 0 ? SalesB * 1e6 / QtyB : ListPriceB;
    public double PriceS => QtyS != 0 ? SalesS * 1e6 / QtyS : ListPriceS;
    [JsonIgnore] public double MpB => SalesB - MatB - DseB;
    [JsonIgnore] public double MpS => SalesS - MatS - DseS;
}

public sealed record SimulationResult(Pl Base, Pl Sim, Bridge Bridge, List<MonthLine> Months, List<ModelLine> Models);

/// <summary>Nilai per unit (IDR) satu baris setelah simulasi. DseVar = DSE per unit yang ikut qty.</summary>
public readonly record struct RowSim(double Qty, double Price, double PriceUsd, double MatUsd, double Material, double DseVar)
{
    /// <summary>OP total baris (IDR): fixed non-labor dan DSE fixed tetap sebesar nilai dasarnya.</summary>
    public double Op(CostRow r) => Qty * (Price - Material - DseVar - r.Labor) - r.FixedTotal - r.DseFixedTotal;
}

/// <summary>Satu kandidat rekomendasi: dampak bila skenario diterapkan ke produk ini saja (Juta IDR).</summary>
public sealed record Recommendation(string Key, string Type, string Series, string Customer, string Region,
    double DeltaOp, double DeltaSales, double DeltaQty, double OpNow, double OpAfter, bool HasChange)
{
    /// <summary>Sales amount of the product without the scenario (million IDR), for its current OP %.</summary>
    public double SalesNow { get; init; }
}

/// <summary>
/// Rumus mengikuti format data dasar (Variable / fixed di baris 2 sheet bulan):
/// <list type="bullet">
/// <item>qty sim = MAX(0, qty + ΔQty).</item>
/// <item>harga sim = (harga USD × kurs sim ÷ kurs dasar + harga IDR) × (1 + ΔHarga): harga ekspor (USD) ikut kurs.</item>
/// <item>material sim = material + (MatUSD sim − MatUSD) + (harga sim − harga) × rasio import charge.</item>
/// <item>DSE variable sim = DSE variable + (harga sim − harga) × rasio DSE harga (sales promotion, royalty tipe A/B, export charge).</item>
/// <item>Direct labor ikut qty; warranty, DSE others, indirect labor, MOH, depresiasi, moulding, head office, dan inc/dec tetap.</item>
/// </list>
/// </summary>
public static class SimulationEngine
{
    private const double M = 1_000_000d;

    public static double FxUsed(SimulationInput p, int monthNo, double fxBase)
    {
        if (monthNo < p.MonthStart || monthNo > p.MonthEnd) return fxBase;
        var o = p.FxMonth.ElementAtOrDefault(monthNo - 1);
        if (o is > 0) return o.Value;
        return p.FxGlobal is > 0 ? p.FxGlobal.Value : fxBase;
    }

    public static bool InPeriod(SimulationInput p, int monthNo) => monthNo >= p.MonthStart && monthNo <= p.MonthEnd;

    /// <summary>Perubahan yang berlaku untuk baris: per model dulu, lalu per set. Sales service tidak pernah diubah.</summary>
    public static ProductChange? ChangeFor(SimulationInput p, CostRow r)
    {
        if (r.IsService) return null;
        if (p.Products.TryGetValue(r.ModelCode, out var c)) return c;
        return p.Products.TryGetValue(r.ProductKey, out c) ? c : null;
    }

    /// <summary>Kunci kandidat produk sesuai mode: gabung = set CU+CS (atau model tunggal), pisah = kode model.</summary>
    public static string CandidateKey(CostRow r, string? mode) =>
        string.Equals(mode, SimulationInput.ModeSplit, StringComparison.OrdinalIgnoreCase) ? r.ModelCode : r.ProductKey;

    /// <summary>Harga per unit pada kurs simulasi sebelum perubahan harga.</summary>
    public static double PriceAtFx(CostRow r, double fxBase, double fxSim) =>
        r.Price + (fxBase != 0 ? r.PriceUsd * (fxSim / fxBase - 1) : 0);

    public static RowSim SimulateRow(CostRow r, ProductChange? ch, double fxBase, double fxSim)
    {
        var fxFactor = fxBase != 0 ? fxSim / fxBase : 1;
        var dPrice = 1 + (ch?.DPrice ?? 0);
        var qty = Math.Max(0, r.Qty + (ch?.QtyFor(r.MonthNo) ?? 0));
        var priceUsd = r.PriceUsd * fxFactor * dPrice;
        var price = PriceAtFx(r, fxBase, fxSim) * dPrice;
        var matUsd = r.MatUsd * fxFactor;
        var material = r.Material + (matUsd - r.MatUsd) + (price - r.Price) * r.ImportRatio;
        var dseVar = r.DseVariable + (price - r.Price) * r.DsePriceRatio;
        return new RowSim(qty, price, priceUsd, matUsd, material, dseVar);
    }

    private static (double[] FxB, double[] FxS, bool[] InPeriod) Months(IReadOnlyDictionary<int, double> fxBase, SimulationInput p)
    {
        var fxB = new double[12];
        var fxS = new double[12];
        var inPeriod = new bool[12];
        for (var k = 0; k < 12; k++)
        {
            fxB[k] = fxBase.TryGetValue(k + 1, out var f) ? f : 0;
            fxS[k] = FxUsed(p, k + 1, fxB[k]);
            inPeriod[k] = InPeriod(p, k + 1);
        }
        return (fxB, fxS, inPeriod);
    }

    public static SimulationResult Run(IReadOnlyList<CostRow> rows, IReadOnlyDictionary<int, double> fxBase, SimulationInput p)
    {
        var (fxB, fxS, inPeriod) = Months(fxBase, p);

        double q0 = 0, q1 = 0, s0 = 0, s1 = 0, m0 = 0, m1 = 0, d0 = 0, d1 = 0, l0 = 0, l1 = 0, f0 = 0;
        double eVol = 0, ePrice = 0, eImp = 0, eFx = 0;
        var months = new double[12, 6];
        var models = new Dictionary<string, (CostRow First, double[] V)>(StringComparer.OrdinalIgnoreCase);

        foreach (var r in rows)
        {
            var k = r.MonthNo - 1;
            if (k is < 0 or > 11) continue;
            var ch = inPeriod[k] ? ChangeFor(p, r) : null;

            var qty = r.Qty;
            var sim = SimulateRow(r, ch, fxB[k], fxS[k]);

            var sales0 = qty * r.Price / M;
            var sales1 = sim.Qty * sim.Price / M;
            var mat0 = qty * r.Material / M;
            var mat1 = sim.Qty * sim.Material / M;
            var dse0 = (qty * r.DseVariable + r.DseFixedTotal) / M;
            var dse1 = (sim.Qty * sim.DseVar + r.DseFixedTotal) / M;
            var lab0 = qty * r.Labor / M;
            var lab1 = sim.Qty * r.Labor / M;
            var fix = r.FixedTotal / M;                  // fixed non-labor tetap (DSE fixed ada di dse0/dse1)
            var op0 = sales0 - mat0 - dse0 - lab0 - fix;
            var op1 = sales1 - mat1 - dse1 - lab1 - fix;

            months[k, 0] += qty; months[k, 1] += sim.Qty; months[k, 2] += sales0; months[k, 3] += sales1; months[k, 4] += op0; months[k, 5] += op1;
            if (!inPeriod[k]) continue;

            q0 += qty; q1 += sim.Qty; s0 += sales0; s1 += sales1; m0 += mat0; m1 += mat1; d0 += dse0; d1 += dse1; l0 += lab0; l1 += lab1; f0 += fix;
            // Jembatan: DSE yang ikut harga dihitung di efek penyebabnya (harga atau kurs), import charge terpisah.
            var keep = 1 - r.DsePriceRatio;
            var priceFx = PriceAtFx(r, fxB[k], fxS[k]);
            eVol += (sim.Qty - qty) * (r.Price - r.Material - r.DseVariable - r.Labor) / M;
            ePrice += sim.Qty * (sim.Price - priceFx) * keep / M;
            eImp += -sim.Qty * (sim.Price - r.Price) * r.ImportRatio / M;
            eFx += (sim.Qty * (priceFx - r.Price) * keep - sim.Qty * (sim.MatUsd - r.MatUsd)) / M;

            if (!models.TryGetValue(r.ModelCode, out var mv)) models[r.ModelCode] = mv = (r, new double[16]);
            var v = mv.V;
            v[0] += qty; v[1] += sim.Qty; v[2] += sales0; v[3] += sales1; v[4] += mat0; v[5] += mat1; v[6] += dse0; v[7] += dse1;
            v[8] += lab0 + fix; v[9] += lab1 + fix; v[10] += op0; v[11] += op1;
            if (ch is { IsZero: false }) v[12] = 1;
            if (r.Price != 0) { v[13] += r.Price; v[14] += sim.Price; v[15]++; }
        }

        var monthLines = Enumerable.Range(0, 12).Select(k => new MonthLine(k + 1, inPeriod[k], fxB[k], fxS[k],
            months[k, 0], months[k, 1], months[k, 2], months[k, 3], months[k, 4], months[k, 5])).ToList();

        var modelLines = models.Values
            .Where(x => x.V[0] != 0 || x.V[1] != 0 || x.First.IsService)
            .Select(x => new ModelLine(x.First.ModelCode, x.First.ProductKey, x.First.UnitType, x.First.Series, x.First.Customer, x.First.Region,
                x.V[12] > 0, x.V[0], x.V[1], x.V[2], x.V[3], x.V[4], x.V[5], x.V[6], x.V[7], x.V[8], x.V[9], x.V[10], x.V[11])
            {
                ListPriceB = x.V[15] > 0 ? x.V[13] / x.V[15] : 0,
                ListPriceS = x.V[15] > 0 ? x.V[14] / x.V[15] : 0
            })
            .ToList();

        return new SimulationResult(new Pl(q0, s0, m0, d0, l0, f0), new Pl(q1, s1, m1, d1, l1, f0),
            new Bridge(eVol, ePrice, eImp, eFx), monthLines, modelLines);
    }

    /// <summary>
    /// Uji satu skenario (ΔQty, ΔHarga) ke setiap produk satu per satu, di atas simulasi yang sedang diisi.
    /// OP adalah jumlah per baris, jadi dampak tiap produk bisa dihitung terpisah dalam satu kali lewat data.
    /// Skenario menggantikan perubahan yang sudah diisi pada produk itu (termasuk perubahan per unit di dalam set).
    /// </summary>
    public static List<Recommendation> Recommend(IReadOnlyList<CostRow> rows, IReadOnlyDictionary<int, double> fxBase,
        SimulationInput p, ProductChange scenario, ISet<string>? onlyKeys = null)
    {
        var (fxB, fxS, inPeriod) = Months(fxBase, p);
        var acc = new Dictionary<string, (CostRow First, double[] V, bool Changed)>(StringComparer.OrdinalIgnoreCase);

        foreach (var r in rows)
        {
            var k = r.MonthNo - 1;
            if (k is < 0 or > 11 || !inPeriod[k] || r.IsService) continue;
            var key = CandidateKey(r, p.Mode);
            if (onlyKeys is not null && !onlyKeys.Contains(key)) continue;

            var cur = ChangeFor(p, r);
            var now = SimulateRow(r, cur, fxB[k], fxS[k]);
            var next = SimulateRow(r, scenario, fxB[k], fxS[k]);

            if (!acc.TryGetValue(key, out var a)) acc[key] = a = (r, new double[6], false);
            var v = a.V;
            v[0] += (next.Op(r) - now.Op(r)) / M;
            v[1] += (next.Qty * next.Price - now.Qty * now.Price) / M;
            v[2] += next.Qty - now.Qty;
            v[3] += now.Op(r) / M;
            v[4] += next.Op(r) / M;
            v[5] += now.Qty * now.Price / M;
            if (cur is { IsZero: false } && !a.Changed) acc[key] = a with { Changed = true };
        }

        return acc
            .Select(x =>
            {
                var f = x.Value.First;
                var type = string.Equals(p.Mode, SimulationInput.ModeSplit, StringComparison.OrdinalIgnoreCase)
                    ? f.UnitType : f.UnitType is "CU" or "CS" ? "Set" : "Model";
                var v = x.Value.V;
                return new Recommendation(x.Key, type, f.Series, f.Customer, f.Region, v[0], v[1], v[2], v[3], v[4], x.Value.Changed) { SalesNow = v[5] };
            })
            .OrderByDescending(x => x.DeltaOp)
            .ThenBy(x => x.Key, StringComparer.OrdinalIgnoreCase)
            .ToList();
    }
}
