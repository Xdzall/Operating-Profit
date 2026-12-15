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
    /// <summary>Sales dikurangi biaya yang ikut qty (IDR). Fixed cost dan DSE fixed dikurangkan terpisah.</summary>
    public double Contribution(CostRow r) => Qty * (Price - Material - DseVar - r.Labor);
}

/// <summary>
/// Fixed cost setelah simulasi, per baris (IDR). Total tiap komponen per bulan tetap, lalu dibagi ulang ke baris menurut
/// qty simulasi × nilai per unit dasar komponen itu (rate × SUT di format data dasar), jadi rate per SUT ikut dihitung ulang.
/// </summary>
/// <param name="Fixed">Fixed non-labor (termasuk inc/dec) yang ditanggung baris.</param>
/// <param name="DseFixed">DSE fixed (warranty + others) yang ditanggung baris.</param>
/// <param name="Unit">Nilai per unit tiap komponen sesudah pembagian (rate baru × SUT), tetap ada walau qty 0.</param>
/// <param name="Ratio">Rate baru ÷ rate dasar per bulan (indeks 0 = Apr) dan komponen; 1 bila tidak dibagi ulang.</param>
public sealed record FixedShare(double[] Fixed, double[] DseFixed, double[][] Unit, double[][] Ratio);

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
/// <item>Direct labor ikut qty.</item>
/// <item>Warranty, DSE others, indirect labor, MOH, depresiasi, moulding, head office, dan inc/dec: total per bulan tetap,
/// dibagi ulang ke model menurut qty simulasi × rate × SUT (lihat <see cref="ShareFixed"/>). Model qty 0 yang diberi qty ikut menanggung.</item>
/// </list>
/// </summary>
public static class SimulationEngine
{
    private const double M = 1_000_000d;

    // ---------- Komponen fixed cost yang dibagi ulang ----------

    /// <summary>Indeks rincian fixed (bukan direct labor) di <see cref="BaseFormat.FixedDetail"/>, urutan komponen 0..n-1.</summary>
    public static readonly int[] FixedItems = BaseFormat.FixedDetail.Select((d, i) => (d, i)).Where(x => !x.d.Variable).Select(x => x.i).ToArray();
    public static readonly int PartIncDec = FixedItems.Length;
    /// <summary>Sisa fixed non-labor tanpa rincian (data lama, atau selisih pembulatan).</summary>
    public static readonly int PartFixedRest = PartIncDec + 1;
    public static readonly int PartWarranty = PartIncDec + 2;
    public static readonly int PartDseOthers = PartIncDec + 3;
    /// <summary>Sisa DSE fixed tanpa rincian.</summary>
    public static readonly int PartDseRest = PartIncDec + 4;
    public static readonly int PartCount = PartIncDec + 5;

    /// <summary>Nilai per unit dasar tiap komponen. Untuk baris ber-qty, jumlahnya sama persis dengan FixedTotal ÷ qty dan DseFixedTotal ÷ qty.</summary>
    public static double[] UnitParts(CostRow r)
    {
        var c = new double[PartCount];
        double sum = 0;
        for (var j = 0; j < FixedItems.Length; j++) sum += c[j] = r.FixedDetail.ElementAtOrDefault(FixedItems[j]);
        sum += c[PartIncDec] = r.IncDecFixed;
        var fixedUnit = r.Qty > 0 ? r.FixedTotal / r.Qty : r.FixedOther;
        c[PartFixedRest] = Clean(fixedUnit - sum);
        c[PartWarranty] = r.Warranty;
        c[PartDseOthers] = r.DseOthers;
        var dseUnit = r.Qty > 0 ? r.DseFixedTotal / r.Qty : r.Warranty + r.DseOthers;
        c[PartDseRest] = Clean(dseUnit - r.Warranty - r.DseOthers);
        return c;

        static double Clean(double v) => Math.Abs(v) < 0.005 ? 0 : v;   // sisa pembulatan bukan komponen
    }

    /// <summary>
    /// Bagi ulang fixed cost per bulan dan per komponen: total komponen = Σ qty dasar × nilai per unit (tetap),
    /// bagian baris = total × (qty sim × nilai per unit) ÷ Σ (qty sim × nilai per unit). Tanpa perubahan qty hasilnya
    /// sama persis dengan data dasar. Bila tidak ada baris ber-qty yang memakai komponen itu, bagiannya tetap di baris
    /// asal (biaya tetap ada walau qty 0). Fixed yang sudah tercatat di baris qty 0 (hasil simulasi lama) tidak dipindah.
    /// </summary>
    public static FixedShare ShareFixed(IReadOnlyList<CostRow> rows, IReadOnlyList<double> qtySim, Func<int, bool> reallocate)
    {
        var n = rows.Count;
        var unit = new double[n][];
        var pool = new double[12, PartCount];
        var weight = new double[12, PartCount];
        for (var i = 0; i < n; i++)
        {
            var r = rows[i];
            unit[i] = UnitParts(r);
            var k = r.MonthNo - 1;
            if (k is < 0 or > 11) continue;
            for (var c = 0; c < PartCount; c++)
            {
                if (r.Qty > 0) pool[k, c] += r.Qty * unit[i][c];
                weight[k, c] += qtySim[i] * unit[i][c];
            }
        }

        var ratio = new double[12][];
        var shared = new bool[12, PartCount];
        for (var k = 0; k < 12; k++)
        {
            ratio[k] = new double[PartCount];
            var on = reallocate(k + 1);
            for (var c = 0; c < PartCount; c++)
            {
                shared[k, c] = on && Math.Abs(weight[k, c]) > 1e-6;
                ratio[k][c] = shared[k, c] ? pool[k, c] / weight[k, c] : 1;
            }
        }

        var fix = new double[n];
        var dse = new double[n];
        var unitOut = new double[n][];
        for (var i = 0; i < n; i++)
        {
            var r = rows[i];
            var k = r.MonthNo - 1;
            if (k is < 0 or > 11) { fix[i] = r.FixedTotal; dse[i] = r.DseFixedTotal; unitOut[i] = unit[i]; continue; }
            var u = unitOut[i] = new double[PartCount];
            for (var c = 0; c < PartCount; c++)
            {
                u[c] = unit[i][c] * ratio[k][c];
                var part = shared[k, c] ? qtySim[i] * u[c] : r.Qty > 0 ? r.Qty * unit[i][c] : 0;
                if (c >= PartWarranty) dse[i] += part; else fix[i] += part;
            }
            if (r.Qty <= 0) { fix[i] += r.FixedTotal; dse[i] += r.DseFixedTotal; }
        }
        return new FixedShare(fix, dse, unitOut, ratio);
    }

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

    /// <summary>Simulasi per baris untuk semua baris; bulan di luar periode tidak berubah.</summary>
    private static (RowSim[] Sims, ProductChange?[] Changes) SimulateAll(IReadOnlyList<CostRow> rows, SimulationInput p,
        double[] fxB, double[] fxS, bool[] inPeriod)
    {
        var sims = new RowSim[rows.Count];
        var changes = new ProductChange?[rows.Count];
        for (var i = 0; i < rows.Count; i++)
        {
            var r = rows[i];
            var k = r.MonthNo - 1;
            if (k is < 0 or > 11) { sims[i] = new RowSim(r.Qty, r.Price, r.PriceUsd, r.MatUsd, r.Material, r.DseVariable); continue; }
            changes[i] = inPeriod[k] ? ChangeFor(p, r) : null;
            sims[i] = SimulateRow(r, changes[i], fxB[k], fxS[k]);
        }
        return (sims, changes);
    }

    /// <summary>Fixed cost per baris sesudah simulasi <paramref name="p"/> (dibagi ulang di bulan periode).</summary>
    public static FixedShare ShareFixed(IReadOnlyList<CostRow> rows, IReadOnlyDictionary<int, double> fxBase, SimulationInput p)
    {
        var (fxB, fxS, inPeriod) = Months(fxBase, p);
        var (sims, _) = SimulateAll(rows, p, fxB, fxS, inPeriod);
        return ShareFixed(rows, sims.Select(s => s.Qty).ToArray(), m => inPeriod[m - 1]);
    }

    public static SimulationResult Run(IReadOnlyList<CostRow> rows, IReadOnlyDictionary<int, double> fxBase, SimulationInput p)
    {
        var (fxB, fxS, inPeriod) = Months(fxBase, p);

        double q0 = 0, q1 = 0, s0 = 0, s1 = 0, m0 = 0, m1 = 0, d0 = 0, d1 = 0, l0 = 0, l1 = 0, f0 = 0, f1 = 0;
        double eVol = 0, ePrice = 0, eImp = 0, eFx = 0;
        var months = new double[12, 6];
        var models = new Dictionary<string, (CostRow First, double[] V)>(StringComparer.OrdinalIgnoreCase);

        var (sims, changes) = SimulateAll(rows, p, fxB, fxS, inPeriod);
        var share = ShareFixed(rows, sims.Select(s => s.Qty).ToArray(), m => inPeriod[m - 1]);

        for (var i = 0; i < rows.Count; i++)
        {
            var r = rows[i];
            var k = r.MonthNo - 1;
            if (k is < 0 or > 11) continue;
            var ch = changes[i];

            var qty = r.Qty;
            var sim = sims[i];

            var sales0 = qty * r.Price / M;
            var sales1 = sim.Qty * sim.Price / M;
            var mat0 = qty * r.Material / M;
            var mat1 = sim.Qty * sim.Material / M;
            var dse0 = (qty * r.DseVariable + r.DseFixedTotal) / M;
            var dse1 = (sim.Qty * sim.DseVar + share.DseFixed[i]) / M;
            var lab0 = qty * r.Labor / M;
            var lab1 = sim.Qty * r.Labor / M;
            var fix0 = r.FixedTotal / M;                 // fixed non-labor (DSE fixed ada di dse0/dse1)
            var fix1 = share.Fixed[i] / M;               // total bulan sama, dibagi ulang menurut qty simulasi
            var op0 = sales0 - mat0 - dse0 - lab0 - fix0;
            var op1 = sales1 - mat1 - dse1 - lab1 - fix1;

            months[k, 0] += qty; months[k, 1] += sim.Qty; months[k, 2] += sales0; months[k, 3] += sales1; months[k, 4] += op0; months[k, 5] += op1;
            if (!inPeriod[k]) continue;

            q0 += qty; q1 += sim.Qty; s0 += sales0; s1 += sales1; m0 += mat0; m1 += mat1; d0 += dse0; d1 += dse1; l0 += lab0; l1 += lab1; f0 += fix0; f1 += fix1;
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
            v[8] += lab0 + fix0; v[9] += lab1 + fix1; v[10] += op0; v[11] += op1;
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

        return new SimulationResult(new Pl(q0, s0, m0, d0, l0, f0), new Pl(q1, s1, m1, d1, l1, f1),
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
        var (sims, changes) = SimulateAll(rows, p, fxB, fxS, inPeriod);
        // OP sekarang memakai fixed cost yang sudah dibagi ulang menurut simulasi yang sedang diisi.
        var share = ShareFixed(rows, sims.Select(s => s.Qty).ToArray(), m => inPeriod[m - 1]);

        for (var i = 0; i < rows.Count; i++)
        {
            var r = rows[i];
            var k = r.MonthNo - 1;
            if (k is < 0 or > 11 || !inPeriod[k] || r.IsService) continue;
            var key = CandidateKey(r, p.Mode);
            if (onlyKeys is not null && !onlyKeys.Contains(key)) continue;

            var cur = changes[i];
            var now = sims[i];
            var next = SimulateRow(r, scenario, fxB[k], fxS[k]);

            if (!acc.TryGetValue(key, out var a)) acc[key] = a = (r, new double[6], false);
            var v = a.V;
            // Total fixed cost perusahaan tidak berubah, jadi dampak ke OP = selisih kontribusi (sales − biaya yang ikut qty).
            v[0] += (next.Contribution(r) - now.Contribution(r)) / M;
            v[1] += (next.Qty * next.Price - now.Qty * now.Price) / M;
            v[2] += next.Qty - now.Qty;
            v[3] += (now.Contribution(r) - share.Fixed[i] - share.DseFixed[i]) / M;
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
                // OP sesudah = OP sekarang + dampak ke OP perusahaan (pergeseran fixed antar model tidak mengubah total).
                return new Recommendation(x.Key, type, f.Series, f.Customer, f.Region, v[0], v[1], v[2], v[3], v[3] + v[0], x.Value.Changed) { SalesNow = v[5] };
            })
            .OrderByDescending(x => x.DeltaOp)
            .ThenBy(x => x.Key, StringComparer.OrdinalIgnoreCase)
            .ToList();
    }
}
