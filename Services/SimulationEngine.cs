using OperatingProfit.Web.Data;

namespace OperatingProfit.Web.Services;

/// <summary>Perubahan satu produk (set CU+CS atau model tunggal): ΔQty unit per bulan untuk tiap unit, ΔHarga pecahan (0,02 = +2%).</summary>
public sealed record ProductChange(double DQty, double DPrice);

public sealed class SimulationInput
{
    public int MonthStart { get; set; } = 1;
    public int MonthEnd { get; set; } = 12;
    /// <summary>Kurs simulasi IDR/USD untuk semua bulan di periode. Kosong = kurs dasar.</summary>
    public double? FxGlobal { get; set; }
    /// <summary>Kurs per bulan (indeks 0 = Apr); mengalahkan FxGlobal.</summary>
    public double?[] FxMonth { get; set; } = new double?[12];
    public Dictionary<string, ProductChange> Products { get; set; } = new(StringComparer.OrdinalIgnoreCase);

    public int ChangedCount => Products.Count(p => p.Value.DQty != 0 || p.Value.DPrice != 0);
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
    public double PriceB => QtyB != 0 ? SalesB * 1e6 / QtyB : 0;
    public double PriceS => QtyS != 0 ? SalesS * 1e6 / QtyS : 0;
}

public sealed record SimulationResult(Pl Base, Pl Sim, Bridge Bridge, List<MonthLine> Months, List<ModelLine> Models);

/// <summary>
/// Rumus identik dengan kolom Q–AQ sheet Data workbook Simulasi_Operating_Profit_FY2026 (man rate tetap, fixed non-labor tetap):
/// qty sim = MAX(0, qty + ΔQty); harga sim = harga × (1 + ΔHarga); material USD sim = MatUSD × kurs sim ÷ kurs dasar;
/// material sim = material + (MatUSD sim − MatUSD) + (harga sim − harga) × rasio import charge.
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

    public static SimulationResult Run(IReadOnlyList<CostRow> rows, IReadOnlyDictionary<int, double> fxBase, SimulationInput p)
    {
        var fxB = new double[12];
        var fxS = new double[12];
        var inPeriod = new bool[12];
        for (var k = 0; k < 12; k++)
        {
            fxB[k] = fxBase.TryGetValue(k + 1, out var f) ? f : 0;
            fxS[k] = FxUsed(p, k + 1, fxB[k]);
            inPeriod[k] = k + 1 >= p.MonthStart && k + 1 <= p.MonthEnd;
        }

        double q0 = 0, q1 = 0, s0 = 0, s1 = 0, m0 = 0, m1 = 0, d0 = 0, d1 = 0, l0 = 0, l1 = 0, f0 = 0;
        double eVol = 0, ePrice = 0, eImp = 0, eFx = 0;
        var months = new double[12, 6];
        var models = new Dictionary<string, (CostRow First, double[] V)>(StringComparer.OrdinalIgnoreCase);

        foreach (var r in rows)
        {
            var k = r.MonthNo - 1;
            if (k is < 0 or > 11) continue;
            ProductChange? ch = null;
            if (inPeriod[k] && !r.IsService) p.Products.TryGetValue(r.ProductKey, out ch);

            var qty = r.Qty;
            var qtySim = Math.Max(0, qty + (ch?.DQty ?? 0));
            var priceSim = r.Price * (1 + (ch?.DPrice ?? 0));
            var matUsdSim = fxB[k] != 0 ? r.MatUsd * fxS[k] / fxB[k] : r.MatUsd;
            var materialSim = r.Material + (matUsdSim - r.MatUsd) + (priceSim - r.Price) * r.ImportRatio;

            var sales0 = qty * r.Price / M;
            var sales1 = qtySim * priceSim / M;
            var mat0 = qty * r.Material / M;
            var mat1 = qtySim * materialSim / M;
            var dse0 = qty * r.Dse / M;
            var dse1 = qtySim * r.Dse / M;
            var lab0 = qty * r.Labor / M;
            var lab1 = qtySim * r.Labor / M;
            var fix = qty * r.FixedOther / M;           // fixed non-labor tetap
            var op0 = sales0 - mat0 - dse0 - lab0 - fix;
            var op1 = sales1 - mat1 - dse1 - lab1 - fix;

            months[k, 0] += qty; months[k, 1] += qtySim; months[k, 2] += sales0; months[k, 3] += sales1; months[k, 4] += op0; months[k, 5] += op1;
            if (!inPeriod[k]) continue;

            q0 += qty; q1 += qtySim; s0 += sales0; s1 += sales1; m0 += mat0; m1 += mat1; d0 += dse0; d1 += dse1; l0 += lab0; l1 += lab1; f0 += fix;
            eVol += (qtySim - qty) * (r.Price - r.Material - r.Dse - r.Labor) / M;
            ePrice += qtySim * (priceSim - r.Price) / M;
            eImp += -qtySim * (priceSim - r.Price) * r.ImportRatio / M;
            eFx += -qtySim * (matUsdSim - r.MatUsd) / M;

            if (!models.TryGetValue(r.ModelCode, out var mv)) models[r.ModelCode] = mv = (r, new double[14]);
            var v = mv.V;
            v[0] += qty; v[1] += qtySim; v[2] += sales0; v[3] += sales1; v[4] += mat0; v[5] += mat1; v[6] += dse0; v[7] += dse1;
            v[8] += lab0 + fix; v[9] += lab1 + fix; v[10] += op0; v[11] += op1;
            if (ch is not null && (ch.DQty != 0 || ch.DPrice != 0)) v[12] = 1;
        }

        var monthLines = Enumerable.Range(0, 12).Select(k => new MonthLine(k + 1, inPeriod[k], fxB[k], fxS[k],
            months[k, 0], months[k, 1], months[k, 2], months[k, 3], months[k, 4], months[k, 5])).ToList();

        var modelLines = models.Values
            .Where(x => x.V[0] != 0 || x.V[1] != 0 || x.First.IsService)
            .Select(x => new ModelLine(x.First.ModelCode, x.First.ProductKey, x.First.UnitType, x.First.Series, x.First.Customer, x.First.Region,
                x.V[12] > 0, x.V[0], x.V[1], x.V[2], x.V[3], x.V[4], x.V[5], x.V[6], x.V[7], x.V[8], x.V[9], x.V[10], x.V[11]))
            .ToList();

        return new SimulationResult(new Pl(q0, s0, m0, d0, l0, f0), new Pl(q1, s1, m1, d1, l1, f0),
            new Bridge(eVol, ePrice, eImp, eFx), monthLines, modelLines);
    }
}
