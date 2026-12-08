using ClosedXML.Excel;
using OperatingProfit.Web.Data;

namespace OperatingProfit.Web.Services;

/// <summary>
/// Menulis data (dasar atau hasil simulasi) ke workbook bersusunan MP Maps Source: 12 sheet Apr–Mar, header di baris 2–7,
/// model mulai baris 8 di posisi baris aslinya, kolom sama (B model, C qty, F harga, G material USD, J import charge,
/// O total material, V total DSE, Y labor, AG total fixed, AI OP, AP kode grup, AQ–AY total Juta IDR).
/// Nilai ditulis sebagai angka (tanpa rumus/link eksternal), sehingga file bisa langsung di-upload ulang sebagai data dasar.
/// </summary>
public static class MpMapsExporter
{
    private const double M = 1_000_000d;

    // Kolom 1-based (A = 1).
    private const int A = 1, B = 2, C = 3, D = 4, E = 5, F = 6, G = 7, H = 8, I = 9, J = 10, L = 12, N = 14, O = 15,
        U = 21, V = 22, W = 23, X = 24, Y = 25, AB = 28, AG = 33, AH = 34, AI = 35, AJ = 36,
        AP = 42, AQ = 43, AR = 44, AS = 45, AT = 46, AU = 47, AV = 48, AW = 49, AX = 50, AY = 51;

    private const string Idr = "#,##0;[Red]-#,##0";
    private const string Mn = "#,##0.0;[Red]-#,##0.0";
    private const string Pct = "0.0%;[Red]-0.0%";

    public static byte[] Write(SimulatedData data, string title, IReadOnlyList<(string Label, string Value)> info)
    {
        using var wb = new XLWorkbook();
        var monthNames = MpMapsImporter.Months;

        // Posisi baris: file pertama di baris aslinya; file kedua (upload 2 line) disambung di bawahnya.
        var part1Max = data.Rows.Where(r => r.SourcePart <= 1).Select(r => r.SourceRow).DefaultIfEmpty(7).Max();
        int RowOf(CostRow r) => r.SourcePart <= 1 ? r.SourceRow : r.SourceRow + Math.Max(0, part1Max - 8 + 3);

        for (var mi = 0; mi < 12; mi++)
        {
            var monthNo = mi + 1;
            var ws = wb.Worksheets.Add(monthNames[mi]);
            var month = data.Months.FirstOrDefault(m => m.MonthNo == monthNo) ?? new DatasetMonth { MonthNo = monthNo };
            var rows = data.Rows.Where(r => r.MonthNo == monthNo).OrderBy(RowOf).ToList();

            ws.Cell(2, B).Value = $"{title} - {monthNames[mi]}";
            ws.Cell(2, B).Style.Font.SetBold().Font.SetFontSize(13);
            ws.Cell(4, B).Value = "Per Unit";
            ws.Cell(4, E).Value = "exchange rate : ";
            ws.Cell(4, G).Value = month.FxBase;
            ws.Cell(4, G).Style.NumberFormat.Format = Idr;
            ws.Cell(4, J).Value = month.ImportRatio;
            ws.Cell(4, J).Style.NumberFormat.Format = "0.000%";
            ws.Cell(4, AP).Value = "Total";

            Header(ws);

            double tQty = 0, tSales = 0, tMat = 0, tDse = 0, tMp = 0, tFix = 0, tOp = 0;
            var no = 0;
            foreach (var r in rows)
            {
                var row = RowOf(r);
                var import = r.ImportRatio * r.Price;
                var mp = r.Price - r.Material - r.Dse;
                var fixedUnit = r.Labor + r.FixedOther;           // AG = labor + fixed non-labor
                var opUnit = mp - fixedUnit;

                ws.Cell(row, A).Value = ++no;
                ws.Cell(row, B).Value = r.ModelCode;
                ws.Cell(row, C).Value = r.Qty;
                ws.Cell(row, D).Value = month.FxBase != 0 ? r.Price / month.FxBase : 0;
                ws.Cell(row, E).Value = r.Price;
                ws.Cell(row, F).Value = r.Price;
                ws.Cell(row, G).Value = r.MatUsd;
                ws.Cell(row, H).Value = r.Material - r.MatUsd - import;
                ws.Cell(row, I).Value = r.Material - import;
                ws.Cell(row, J).Value = import;
                ws.Cell(row, O).Value = r.Material;
                ws.Cell(row, U).Value = r.Dse;
                ws.Cell(row, V).Value = r.Dse;
                ws.Cell(row, W).Value = mp;
                ws.Cell(row, X).Value = r.Price != 0 ? mp / r.Price : 0;
                ws.Cell(row, Y).Value = r.Labor;
                ws.Cell(row, AB).Value = r.FixedOther;
                ws.Cell(row, AG).Value = fixedUnit;
                ws.Cell(row, AH).Value = 0;
                ws.Cell(row, AI).Value = opUnit;
                ws.Cell(row, AJ).Value = r.Price != 0 ? opUnit / r.Price : 0;
                if (!string.IsNullOrEmpty(r.GroupCode)) ws.Cell(row, AP).Value = r.GroupCode;

                var qty = r.Qty;
                var sales = qty * r.Price / M;
                var mat = qty * r.Material / M;
                var dse = qty * r.Dse / M;
                var fix = qty * fixedUnit / M;
                var op = qty * opUnit / M;
                ws.Cell(row, AQ).Value = r.IsService ? 0 : qty;
                ws.Cell(row, AR).Value = sales;
                ws.Cell(row, AS).Value = mat;
                ws.Cell(row, AT).Value = dse;
                ws.Cell(row, AU).Value = sales - mat - dse;
                ws.Cell(row, AV).Value = sales != 0 ? (sales - mat - dse) / sales : 0;
                ws.Cell(row, AW).Value = fix;
                ws.Cell(row, AX).Value = op;
                ws.Cell(row, AY).Value = sales != 0 ? op / sales : 0;

                if (!r.IsService) tQty += qty;
                tSales += sales; tMat += mat; tDse += dse; tMp += sales - mat - dse; tFix += fix; tOp += op;
            }

            ws.Cell(4, AQ).Value = tQty;
            ws.Cell(4, AR).Value = tSales;
            ws.Cell(4, AS).Value = tMat;
            ws.Cell(4, AT).Value = tDse;
            ws.Cell(4, AU).Value = tMp;
            ws.Cell(4, AW).Value = tFix;
            ws.Cell(4, AX).Value = tOp;
            ws.Range(4, AP, 4, AY).Style.Font.SetBold();

            var last = Math.Max(8, rows.Count > 0 ? RowOf(rows[^1]) : 8);
            ws.Range(8, C, last, C).Style.NumberFormat.Format = Idr;
            ws.Range(8, D, last, D).Style.NumberFormat.Format = "#,##0.00";
            ws.Range(8, E, last, AI).Style.NumberFormat.Format = Idr;
            ws.Range(8, X, last, X).Style.NumberFormat.Format = Pct;
            ws.Range(8, AJ, last, AJ).Style.NumberFormat.Format = Pct;
            ws.Range(8, AQ, last, AQ).Style.NumberFormat.Format = Idr;
            ws.Range(4, AQ, 4, AQ).Style.NumberFormat.Format = Idr;
            ws.Range(4, AR, last, AY).Style.NumberFormat.Format = Mn;
            ws.Range(8, AV, last, AV).Style.NumberFormat.Format = Pct;
            ws.Range(8, AY, last, AY).Style.NumberFormat.Format = Pct;
            ws.Column(A).Width = 5;
            ws.Column(B).Width = 24;
            ws.Columns(C, AY).Width = 13;
            ws.SheetView.FreezeRows(7);
            ws.SheetView.FreezeColumns(B);
        }

        var infoWs = wb.Worksheets.Add("Simulation Info");
        infoWs.Cell(1, 1).Value = title;
        infoWs.Cell(1, 1).Style.Font.SetBold().Font.SetFontSize(13);
        var line = 3;
        foreach (var (label, value) in info)
        {
            infoWs.Cell(line, 1).Value = label;
            infoWs.Cell(line, 1).Style.Font.SetBold();
            infoWs.Cell(line, 2).Value = value;
            line++;
        }
        var zero = data.ZeroQtyWithFixed;
        if (zero.Count > 0)
        {
            line++;
            infoWs.Cell(line++, 1).Value = "Note: models with a simulated qty of 0 that still carry non-labor fixed cost. " +
                "This fixed cost cannot be written per unit on the month sheets, so it is not counted in OP if this file is uploaded again.";
            infoWs.Cell(line, 1).Value = "Month"; infoWs.Cell(line, 2).Value = "Model"; infoWs.Cell(line, 3).Value = "Non-labor fixed (million IDR)";
            infoWs.Range(line, 1, line, 3).Style.Font.SetBold();
            line++;
            foreach (var r in zero.OrderBy(r => r.MonthNo).ThenBy(r => r.ModelCode))
            {
                infoWs.Cell(line, 1).Value = Fmt.Month(r.MonthNo);
                infoWs.Cell(line, 2).Value = r.ModelCode;
                infoWs.Cell(line, 3).Value = r.FixedTotal / M;
                infoWs.Cell(line, 3).Style.NumberFormat.Format = Mn;
                line++;
            }
        }
        infoWs.Column(1).Width = 30;
        infoWs.Column(2).Width = 60;
        infoWs.Column(3).Width = 24;

        using var ms = new MemoryStream();
        wb.SaveAs(ms);
        return ms.ToArray();
    }

    private static void Header(IXLWorksheet ws)
    {
        (int Col, string Text)[] r5 = [(D, "Sales Price"), (G, "Material Cost"), (16, "Direct selling Expense"), (W, "Marginal Profit"), (Y, "Fixed Cost"), (AI, "Operationg Profit")];
        (int Col, string Text)[] r6 =
        [
            (B, "Model"), (C, "Sales\nQty"), (D, "USD"), (E, "IDR"), (F, "Total"), (G, "Material Purchase"), (J, "Import"), (L, "Spoilage"),
            (N, "Others"), (O, "Total"), (U, "Others"), (V, "Total"), (Y, "Permanent Labor Cost"), (AB, "Manufacturing "), (AG, "Total"), (AH, "Inc.Dec\nFixed Cost")
        ];
        (int Col, string Text)[] r7 =
        [
            (A, "no"), (G, "USD"), (H, "IDR"), (I, "total"), (J, "Charge"), (N, "(PL)"), (W, "Amt"), (X, "%"), (Y, "Direct"), (AB, "Expense"),
            (AI, "Amt"), (AJ, "%"), (AP, "#"), (AQ, "Qty"), (AR, "Sales\nAmount"), (AS, "Material\nCost"), (AT, "Direct\nSelling "),
            (AU, "Marginal\nProfit"), (AV, "MP %"), (AW, "Fixed\nCost"), (AX, "Operating\nProfit"), (AY, "OP %")
        ];
        foreach (var (col, text) in r5) ws.Cell(5, col).Value = text;
        foreach (var (col, text) in r6) ws.Cell(6, col).Value = text;
        foreach (var (col, text) in r7) ws.Cell(7, col).Value = text;
        var head = ws.Range(5, A, 7, AY);
        head.Style.Font.SetBold();
        head.Style.Alignment.SetWrapText();
        head.Style.Fill.SetBackgroundColor(XLColor.FromHtml("#F3F5F9"));
        ws.Range(7, A, 7, AY).Style.Border.SetBottomBorder(XLBorderStyleValues.Thin);
    }
}
