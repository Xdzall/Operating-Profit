using ClosedXML.Excel;
using OperatingProfit.Web.Data;

namespace OperatingProfit.Web.Services;

/// <summary>
/// Menulis data (dasar atau hasil simulasi) ke workbook bersusunan data dasar: 12 sheet Apr–Mar dan Master Model.
/// Header di baris 6–8, model mulai baris 9, kolom per unit B–BI dan Total Amount BL–DK seperti file aslinya.
/// Nilai ditulis sebagai angka (tanpa rumus/link eksternal), sehingga file bisa langsung di-upload ulang sebagai data dasar.
/// </summary>
public static class BaseDataExporter
{
    private const double M = 1_000_000d;
    private const int HeaderRow = 6, FirstRow = 9;
    private const int TotalShift = 54;             // kolom per unit J..BI → Total Amount BL..DK
    private const int FirstTotalSource = 10, LastCol = 61;
    private const int MpPct = 28, OpPct = 60;      // AB, BH

    // Kolom 1-based (A = 1).
    private const int B = 2, C = 3, D = 4, E = 5, F = 6, G = 7, H = 8, I = 9, J = 10, K = 11, L = 12, Mc = 13, N = 14, O = 15, P = 16,
        R = 18, S = 19, T = 20, U = 21, V = 22, W = 23, X = 24, Y = 25, Z = 26, AA = 27, AB = 28, AI = 35, AL = 38, AQ = 43,
        AV = 48, BA = 53, BD = 56, BE = 57, BF = 58, BG = 59, BH = 60, BI = 61, BK = 63;

    /// <summary>Kolom rincian fixed cost, urutan sama dengan <see cref="BaseFormat.FixedDetail"/>.</summary>
    private static readonly int[] DetailCols = [29, 30, 31, 32, 33, 34, 36, 37, 39, 40, 41, 42, 44, 45, 46, 47, 49, 50, 51, 52, 54, 55];

    private const string Idr = "#,##0;[Red]-#,##0";
    private const string Dec = "#,##0.00;[Red]-#,##0.00";
    private const string Pct = "0.0%;[Red]-0.0%";

    public static byte[] Write(SimulatedData data, string title, IReadOnlyList<(string Label, string Value)> info)
    {
        using var wb = new XLWorkbook();

        // Posisi baris: file pertama berurutan sesuai baris aslinya; file kedua (upload 2 line) disambung di bawahnya.
        for (var mi = 0; mi < 12; mi++)
        {
            var monthNo = mi + 1;
            var ws = wb.Worksheets.Add(BaseFormat.Months[mi]);
            var month = data.Months.FirstOrDefault(m => m.MonthNo == monthNo) ?? new DatasetMonth { MonthNo = monthNo };
            var rows = data.Rows.Where(r => r.MonthNo == monthNo).OrderBy(r => r.SourcePart).ThenBy(r => r.SourceRow).ToList();
            var fx = month.FxBase;

            ws.Cell(2, B).Value = $"{title} - {BaseFormat.Months[mi]}";
            ws.Cell(2, B).Style.Font.SetBold().Font.SetFontSize(13);
            ws.Cell(3, H).Value = "exchange rate : ";
            ws.Cell(3, I).Value = "USD";
            ws.Cell(3, J).Value = fx;
            ws.Cell(4, I).Value = "YEN";
            ws.Cell(4, J).Value = month.FxYen;
            ws.Range(3, J, 4, J).Style.NumberFormat.Format = Idr;
            ws.Cell(3, AB).Value = "Rate :";
            for (var i = 0; i < DetailCols.Length; i++)
                ws.Cell(3, DetailCols[i]).Value = month.FixedRates.ElementAtOrDefault(i);
            ws.Range(3, DetailCols[0], 3, DetailCols[^1]).Style.NumberFormat.Format = Dec;
            ws.Cell(5, B).Value = "Per Unit";
            ws.Cell(5, S).Value = "Ratio :";
            ws.Cell(5, N).Value = month.ImportRatio;
            ws.Cell(5, N).Style.NumberFormat.Format = "0.0%";
            ws.Cell(4, BK).Value = "Total Amount";
            CostLabels(ws);
            Header(ws);

            var totals = new double[LastCol + TotalShift + 1];
            var line = FirstRow;
            foreach (var r in rows)
            {
                var v = Values(r, fx);
                ws.Cell(line, B).Value = r.ModelCode;
                ws.Cell(line, C).Value = BaseFormat.Destination(r.Region);
                ws.Cell(line, D).Value = r.Customer;
                ws.Cell(line, E).Value = r.Series;
                ws.Cell(line, F).Value = r.RoyaltyType;
                for (var c = G; c <= LastCol; c++) ws.Cell(line, c).Value = v[c];

                for (var c = FirstTotalSource; c <= LastCol; c++)
                {
                    if (c is MpPct or OpPct) continue;
                    var amount = c == K ? r.Qty * r.MatUsd : r.Qty * v[c];
                    ws.Cell(line, c + TotalShift).Value = amount;
                    totals[c + TotalShift] += amount;
                }
                var sales = r.Qty * v[J];
                ws.Cell(line, MpPct + TotalShift).Value = sales != 0 ? r.Qty * v[AA] / sales : 0;
                ws.Cell(line, OpPct + TotalShift).Value = sales != 0 ? r.Qty * v[BG] / sales : 0;
                line++;
            }

            for (var c = FirstTotalSource + TotalShift; c <= LastCol + TotalShift; c++) ws.Cell(4, c).Value = totals[c];
            var tSales = totals[J + TotalShift];
            ws.Cell(4, MpPct + TotalShift).Value = tSales != 0 ? totals[AA + TotalShift] / tSales : 0;
            ws.Cell(4, OpPct + TotalShift).Value = tSales != 0 ? totals[BG + TotalShift] / tSales : 0;
            ws.Range(4, J + TotalShift, 4, LastCol + TotalShift).Style.Font.SetBold();

            var last = Math.Max(FirstRow, line - 1);
            ws.Range(FirstRow, G, last, LastCol).Style.NumberFormat.Format = Idr;
            ws.Range(FirstRow, H, last, H).Style.NumberFormat.Format = Dec;
            ws.Range(FirstRow, K, last, K).Style.NumberFormat.Format = Dec;
            ws.Range(FirstRow, BI, last, BI).Style.NumberFormat.Format = Dec;
            ws.Range(4, J + TotalShift, last, LastCol + TotalShift).Style.NumberFormat.Format = Idr;
            foreach (var c in new[] { MpPct, OpPct, MpPct + TotalShift, OpPct + TotalShift })
                ws.Range(c > LastCol ? 4 : FirstRow, c, last, c).Style.NumberFormat.Format = Pct;
            ws.Column(B).Width = 22;
            ws.Columns(C, LastCol + TotalShift).Width = 13;
            ws.SheetView.FreezeRows(8);
            ws.SheetView.FreezeColumns(B);
        }

        MasterSheet(wb, data.Rows);
        InfoSheet(wb, data, title, info);

        using var ms = new MemoryStream();
        wb.SaveAs(ms);
        return ms.ToArray();
    }

    /// <summary>Nilai per unit kolom G..BI satu baris (indeks = nomor kolom).</summary>
    private static double[] Values(CostRow r, double fx)
    {
        var v = new double[LastCol + 1];
        var importCharge = r.ImportCharge != 0 ? r.ImportCharge : r.ImportRatio * r.Price;
        // Data lama tanpa rincian: sisa material masuk Others (PL), sisa DSE masuk Logistic (keduanya ikut qty).
        var matRest = r.Material - (r.MatUsd + r.MatLocal + importCharge + r.DomTrans + r.Spoilage + r.MatOthers);
        var dseRest = r.Dse - (r.SalesPromo + r.Royalty + r.Logistic + r.ExportCharge + r.Warranty + r.DseOthers);
        var mp = r.Price - r.Material - r.Dse;

        v[G] = r.Qty;
        v[H] = fx != 0 ? r.PriceUsd / fx : 0;
        v[I] = r.Price - r.PriceUsd;
        v[J] = r.Price;
        v[K] = fx != 0 ? r.MatUsd / fx : 0;
        v[L] = r.MatLocal;
        v[Mc] = r.MatUsd + r.MatLocal;
        v[N] = importCharge;
        v[O] = r.DomTrans;
        v[P] = r.Spoilage;
        v[R] = r.MatOthers + matRest;
        v[S] = r.Material;
        v[T] = r.SalesPromo;
        v[U] = r.Royalty;
        v[V] = r.Logistic + dseRest;
        v[W] = r.ExportCharge;
        v[X] = r.Warranty;
        v[Y] = r.DseOthers;
        v[Z] = r.Dse;
        v[AA] = mp;
        v[AB] = r.Price != 0 ? mp / r.Price : 0;
        for (var i = 0; i < DetailCols.Length; i++) v[DetailCols[i]] = r.FixedDetail.ElementAtOrDefault(i);
        v[AI] = r.Labor;
        v[AL] = r.IndirectLabor;
        v[AQ] = r.Moh;
        v[AV] = r.Depreciation;
        v[BA] = r.Moulding;
        v[BD] = r.HeadOffice;
        v[BE] = r.Labor + r.FixedOther - r.IncDecFixed;   // total fixed cost tanpa inc/dec
        v[BF] = r.IncDecFixed;
        v[BG] = mp - r.Labor - r.FixedOther;
        v[BH] = r.Price != 0 ? v[BG] / r.Price : 0;
        v[BI] = r.Sut;
        return v;
    }

    /// <summary>Header baris 6–8 (dan blok Total Amount yang sama bentuknya), termasuk sel gabungan.</summary>
    private static void Header(IXLWorksheet ws)
    {
        var cells = new List<(int R1, int C1, int R2, int C2, string Text)>
        {
            (6, B, 8, B, "Model"), (6, C, 8, C, "Destination\nDom/Exp"), (6, D, 8, D, "Customer"), (6, E, 8, E, "Series"),
            (7, F, 7, F, "Royalty"), (8, F, 8, F, "Type"), (6, G, 8, G, "Sales\nQty"),
            (6, H, 6, J, "Sales Price"), (7, H, 8, H, "USD"), (7, I, 8, I, "IDR"), (7, J, 8, J, "Total"),
            (6, K, 6, S, "Material Cost"), (7, K, 7, Mc, "Material Purchase"), (8, K, 8, K, "USD\n (import)"), (8, L, 8, L, "IDR\n (local)"),
            (8, Mc, 8, Mc, "total"), (7, N, 7, N, "Import"), (8, N, 8, N, "Charge"), (7, O, 7, O, "Dom"), (8, O, 8, O, "trans"),
            (7, P, 8, P, "Spoilage"), (7, R, 7, R, "Others"), (8, R, 8, R, "(PL)"), (7, S, 8, S, "Total"),
            (6, T, 6, Z, "Direct selling Expense"), (7, T, 8, T, "Sales Promotion"), (7, U, 8, U, "Royalty"), (7, V, 7, V, "Logistic"),
            (8, V, 8, V, "Cost"), (7, W, 8, W, "Export\nCharge"), (7, X, 8, X, "Warranty"), (7, Y, 8, Y, "Others"), (7, Z, 8, Z, "Total"),
            (6, AA, 7, AB, "Marginal Profit"), (8, AA, 8, AA, "Amt"), (8, AB, 8, AB, "%"),
            (6, DetailCols[0], 6, BE, "Fixed Cost"),
            (7, AQ, 7, AQ, "MOH"), (8, AQ, 8, AQ, "Total"), (7, BE, 8, BE, "Total"),
            (6, BF, 8, BF, "Inc.Dec\nFixed Cost"), (6, BG, 7, BH, "Operationg Profit"), (8, BG, 8, BG, "Amt"), (8, BH, 8, BH, "%"),
            (6, BI, 8, BI, "SUT")
        };
        // Grup fixed cost: judul di baris 7 di atas rinciannya dan kolom Total grup.
        var totalOf = new Dictionary<string, int>
        {
            [BaseFormat.DirectLabor] = AI, [BaseFormat.IndirectLabor] = AL, [BaseFormat.ManufacturingExp] = 0,
            [BaseFormat.ProductionGroupExp] = 0, [BaseFormat.Depreciation] = AV, [BaseFormat.Moulding] = BA, [BaseFormat.HeadOffice] = BD
        };
        foreach (var g in BaseFormat.FixedDetail.Select((d, i) => (d, Col: DetailCols[i])).GroupBy(x => x.d.Category))
        {
            var first = g.First().Col;
            var end = totalOf[g.Key] > 0 ? totalOf[g.Key] : g.Last().Col;
            cells.Add((7, first, 7, end, g.Key));
            cells.AddRange(g.Select(x => (8, x.Col, 8, x.Col, x.d.Item)));
            if (totalOf[g.Key] > 0) cells.Add((8, totalOf[g.Key], 8, totalOf[g.Key], "Total"));
        }

        // Blok Total Amount: bentuk yang sama mulai kolom material; harga hanya satu kolom.
        var all = new List<(int R1, int C1, int R2, int C2, string Text)>(cells) { (6, J + TotalShift, 8, J + TotalShift, "Sales Price") };
        all.AddRange(cells.Where(x => x.C1 >= K).Select(x => (x.R1, x.C1 + TotalShift, x.R2, x.C2 + TotalShift, x.Text)));

        foreach (var (r1, c1, r2, c2, text) in all)
        {
            ws.Cell(r1, c1).Value = text;
            if (r1 != r2 || c1 != c2) ws.Range(r1, c1, r2, c2).Merge();
        }
        foreach (var (from, to) in new[] { (B, LastCol), (J + TotalShift, LastCol + TotalShift) })
        {
            var head = ws.Range(HeaderRow, from, 8, to);
            head.Style.Font.SetBold();
            head.Style.Alignment.SetWrapText();
            head.Style.Alignment.SetHorizontal(XLAlignmentHorizontalValues.Center);
            head.Style.Alignment.SetVertical(XLAlignmentVerticalValues.Center);
            head.Style.Fill.SetBackgroundColor(XLColor.FromHtml("#F3F5F9"));
            ws.Range(8, from, 8, to).Style.Border.SetBottomBorder(XLBorderStyleValues.Thin);
        }
    }

    /// <summary>Baris 2 di atas Total Amount: pos yang ikut qty (Variable) dan yang tetap (fixed).</summary>
    private static void CostLabels(IXLWorksheet ws)
    {
        foreach (var c in new[] { L, N, O, P, R, T, U, V, W }) ws.Cell(2, c + TotalShift).Value = "Variable";
        ws.Cell(2, K + TotalShift).Value = "Variable";
        foreach (var c in new[] { X, Y }) ws.Cell(2, c + TotalShift).Value = "fixed";
        for (var i = 0; i < DetailCols.Length; i++)
            ws.Cell(2, DetailCols[i] + TotalShift).Value = BaseFormat.FixedDetail[i].Variable ? "variable" : "fixed";
    }

    private static void MasterSheet(XLWorkbook wb, List<CostRow> rows)
    {
        var ws = wb.Worksheets.Add(BaseFormat.MasterSheet);
        string[] head = ["Model", "Destination", "Customer", "Series 1", "Series 2", "Series 3", "Royalty"];
        for (var i = 0; i < head.Length; i++) ws.Cell(4, D + i).Value = head[i];
        ws.Range(4, D, 4, D + head.Length - 1).Style.Font.SetBold().Fill.SetBackgroundColor(XLColor.FromHtml("#F3F5F9"));
        var line = 5;
        foreach (var r in rows.GroupBy(r => r.ModelCode, StringComparer.OrdinalIgnoreCase).Select(g => g.First()))
        {
            string[] v = [r.ModelCode, BaseFormat.Destination(r.Region), r.Customer, r.Category, r.Series, r.ProductLine, r.RoyaltyType];
            for (var i = 0; i < v.Length; i++) ws.Cell(line, D + i).Value = v[i];
            line++;
        }
        ws.Column(D).Width = 22;
        ws.Columns(E, J).Width = 16;
        ws.SheetView.FreezeRows(4);
    }

    private static void InfoSheet(XLWorkbook wb, SimulatedData data, string title, IReadOnlyList<(string Label, string Value)> info)
    {
        var ws = wb.Worksheets.Add("Simulation Info");
        ws.Cell(1, 1).Value = title;
        ws.Cell(1, 1).Style.Font.SetBold().Font.SetFontSize(13);
        var line = 3;
        foreach (var (label, value) in info)
        {
            ws.Cell(line, 1).Value = label;
            ws.Cell(line, 1).Style.Font.SetBold();
            ws.Cell(line, 2).Value = value;
            line++;
        }
        var zero = data.ZeroQtyWithFixed;
        if (zero.Count > 0)
        {
            line++;
            ws.Cell(line++, 1).Value = "Note: models with a simulated qty of 0 that still carry fixed cost (non-labour fixed cost and fixed DSE). " +
                "This cost cannot be written per unit on the month sheets, so it is not counted in OP if this file is uploaded again.";
            ws.Cell(line, 1).Value = "Month"; ws.Cell(line, 2).Value = "Model"; ws.Cell(line, 3).Value = "Fixed cost (million IDR)";
            ws.Range(line, 1, line, 3).Style.Font.SetBold();
            line++;
            foreach (var r in zero.OrderBy(r => r.MonthNo).ThenBy(r => r.ModelCode))
            {
                ws.Cell(line, 1).Value = Fmt.Month(r.MonthNo);
                ws.Cell(line, 2).Value = r.ModelCode;
                ws.Cell(line, 3).Value = (r.FixedTotal + r.DseFixedTotal) / M;
                ws.Cell(line, 3).Style.NumberFormat.Format = "#,##0.0;[Red]-#,##0.0";
                line++;
            }
        }
        ws.Column(1).Width = 30;
        ws.Column(2).Width = 60;
        ws.Column(3).Width = 24;
    }
}
