const fs = require('fs');
const path = 'Views/Perbandingan/Index.cshtml';
let s = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
const replace = (a,b) => { if (!s.includes(a)) throw new Error('Missing target: '+a.slice(0,80)); s=s.replace(a,b); };
replace('\n@if (Model.Logs.Count == 0)', `
<nav class="workflow" aria-label="Alur simulasi">
    <ol>
        <li><a href="~/data"><span class="step-number">1</span> Data dasar</a></li>
        <li><a href="~/simulasi"><span class="step-number">2</span> Simulasi</a></li>
        <li class="current"><a href="~/perbandingan" aria-current="step"><span class="step-number">3</span> Perbandingan</a></li>
    </ol>
    <span class="workflow-note">Tinjau hasil simulasi tersimpan</span>
</nav>
<div class="compare-page stack">
@if (Model.Logs.Count == 0)`);
// Keep the wrapper valid even when no logs exist.
replace('    return;\n}', '}\nelse\n{');
const start=s.indexOf('    <section class="card card-pad">');
const end=s.indexOf('    <section class="card kpis',start);
s=s.slice(0,start)+`    <section class="card run-context">
        <div class="card-head">
            <div class="context-title">
                <div class="eyebrow">Simulasi terpilih · Log #@run.Number</div>
                <h2>@run.Name</h2>
                <p>Dibuat @Fmt.Date(run.CreatedAt) oleh @run.CreatedBy</p>
            </div>
            <div class="actions run-actions">
                <label class="field">Pilih simulasi
                    <select class="input" data-run-select>
                    @foreach (var l in Model.Logs)
                    {
                        <option value="@Url.Content($"~/perbandingan/{l.Id}")" selected="@(l.Id == run.Id)">#@l.Number · @l.Name</option>
                    }
                    </select>
                </label>
                <a class="btn btn-outline" href="~/simulasi?dari=@run.Id">@Icons.Get("edit", 15) Edit ulang</a>
            </div>
        </div>
        <div class="card-body context-meta">
            <div class="dataset-source"><span class="muted">Data dasar</span><b>@(run.Dataset?.Name ?? "—")</b>
                @if (run.Dataset is { IsActive: false }) { <span class="pill pill-warn">Data dasar sudah diganti</span> }
            </div>
            <div class="row context-chips">
                <span class="chip">@Icons.Get("calendar", 14) @Fmt.Period(p.MonthStart, p.MonthEnd)</span>
                <span class="chip">@Icons.Get("coins", 14) Kurs @fxLabel@(fxCustom > 0 ? $" · {fxCustom} bulan khusus" : "")</span>
                <span class="chip">@Icons.Get("box", 14) @p.Products.Count model/set disimulasikan</span>
            </div>
            @if (!string.IsNullOrEmpty(run.Notes)) { <p class="small muted context-notes">@run.Notes</p> }
        </div>
    </section>

`+s.slice(end);
replace('<div class="kpi-value @(r.Sim.Op >= 0 ? "tone-up" : "tone-down")">','<div class="kpi-value">');
replace('<div class="segments" data-tabs>','<div class="segments compare-tabs" data-tabs>');
replace('<div class="grid-2" style="grid-template-columns:minmax(0,1.4fr) minmax(0,1fr)">','<div class="compare-summary-grid">');
s=s.replaceAll('<div class="table-wrap" style="margin-top:14px">','<div class="table-wrap" tabindex="0" role="region" aria-label="Tabel perbandingan">');
replace('<div class="table-wrap" style="max-height:220px;border:1px solid var(--border);border-radius:8px">','<div class="table-wrap changed-models" tabindex="0" role="region" aria-label="Model yang disimulasikan">');
replace('<div class="section-title" style="margin:18px 0 6px">','<div class="section-title changed-models-title">');
replace('<div class="bars">','<div class="chart-scroll" tabindex="0" role="region" aria-label="Grafik laba per bulan, angka lengkap tersedia pada tabel di bawah"><div class="bars" aria-hidden="true">');
replace('<div class="bar-labels">@foreach (var m in r.Months) { <span>@Fmt.Month(m.MonthNo)</span> }</div>','<div class="bar-labels" aria-hidden="true">@foreach (var m in r.Months) { <span>@Fmt.Month(m.MonthNo)</span> }</div></div>');
const fstart=s.indexOf('            <div class="filters" data-filter-for');
const fend=s.indexOf('                    <thead>',fstart);
s=s.slice(0,fstart)+`            <div class="editor-filters compare-filters" data-filter-for="@tableId">
                <div class="search-row">
                    <div class="input-wrap">@Icons.Get("search", 15)<input class="input" data-f="q" aria-label="Cari model atau set pada @(after ? "data simulasi" : "data dasar")" placeholder="Cari model atau set…" /></div>
                    <button class="btn btn-outline clear-filters" type="button" data-filter-reset>Reset filter</button>
                </div>
                <details class="disclosure filter-disclosure">
                    <summary>Filter lanjutan <span class="disclosure-meta" data-filter-active></span></summary>
                    <div class="filter-options">
                        <label class="field">Series<select class="input" data-f="series"><option value="">Semua series</option>@foreach (var s in seriesList) { <option>@s</option> }</select></label>
                        <label class="field">Customer<select class="input" data-f="customer"><option value="">Semua customer</option>@foreach (var s in custList) { <option>@s</option> }</select></label>
                        <label class="field">Region<select class="input" data-f="region"><option value="">Semua region</option>@foreach (var s in regList) { <option>@s</option> }</select></label>
                    </div>
                    <label class="check"><input type="checkbox" data-f="changed" /> Hanya model yang disimulasikan</label>
                </details>
            </div>
            <div class="table-toolbar">
                <span class="small muted"><b data-count-for="@tableId" aria-live="polite">@r.Models.Count</b> dari @r.Models.Count model</span>
                <label class="check"><input type="checkbox" data-table-detail="@tableId" /> Detail biaya & klasifikasi</label>
            </div>
            <div class="table-wrap tall" tabindex="0" role="region" aria-label="Tabel @(after ? "data simulasi" : "data dasar"), geser untuk kolom lainnya">
                <table class="tbl nowrap-cells model-comparison" id="@tableId">
`+s.slice(fend);
// There is now a counter in the toolbar; remove the duplicate header counter.
s=s.replace(/<span data-count-for="@tableId">@r.Models.Count<\/span>&nbsp;model/, '@r.Models.Count model total');
replace('<th>Model</th><th>Series</th><th>Customer</th><th>Region</th>', '<th>Model / set</th><th class="compare-detail">Series</th><th class="compare-detail">Customer</th><th class="compare-detail">Region</th>');
replace('<th class="num">Sales</th><th class="num">Material</th><th class="num">DSE</th>','<th class="num">Sales</th><th class="num compare-detail">Material</th><th class="num compare-detail">DSE</th>');
replace('<th class="num">Marginal profit</th><th class="num">Labor & fixed</th>', '<th class="num compare-detail">Marginal profit</th><th class="num compare-detail">Labor & fixed</th>');
replace('<td>@m.Series</td><td>@m.Customer</td><td>@m.Region</td>','<td class="compare-detail">@m.Series</td><td class="compare-detail">@m.Customer</td><td class="compare-detail">@m.Region</td>');
for(const expr of ['mat','dse','sales - mat - dse','lf']) replace('<td class="num">@Fmt.Mn('+expr+')</td>','<td class="num compare-detail">@Fmt.Mn('+expr+')</td>');
replace('<tr class="empty-row hidden"><td colspan="16">','<tr class="empty-row hidden"><td colspan="@(after ? 16 : 13)">');
replace('<td colspan="4">Total periode (semua model)</td>', '<td>Total semua model</td><td class="compare-detail" colspan="3"></td>');
for(const expr of ['t.Material','t.Dse','t.MarginalProfit','t.Labor + t.FixedOther']) replace('<td class="num">@Fmt.Mn('+expr+')</td>','<td class="num compare-detail">@Fmt.Mn('+expr+')</td>');
replace('            </div>\n        </section>\n    }\n}', '            </div>\n            <p class="table-note">Total mencakup semua model dalam periode, termasuk model yang tersembunyi oleh filter. Geser tabel untuk melihat kolom lainnya.</p>\n        </section>\n    }\n}');
replace('<div><h2>Riwayat simulasi</h2><p>Pilih 2–6 simulasi untuk dibandingkan.</p></div>', '<div><h2>Riwayat simulasi</h2><p id="logSelectionStatus" aria-live="polite">Pilih 2–6 simulasi untuk dibandingkan.</p></div>');
replace('id="btnCompareLogs" disabled>', 'id="btnCompareLogs" aria-describedby="logSelectionStatus" disabled>');
replace('Bandingkan terpilih</button>', '<span data-compare-label>Bandingkan terpilih</span></button>');
replace('<tr><th style="width:36px"></th>', '<tr><th class="selection-col"><span class="sr-only">Pilih</span></th>');
s=s.replaceAll('<th></th></tr>', '<th><span class="sr-only">Tindakan</span></th></tr>');
const scripts=s.indexOf('@section Scripts');
s=s.slice(0,scripts)+`}\n</div>\n\n@section Scripts {\n    <script src="~/js/compare.js" asp-append-version="true"></script>\n}\n`;
fs.writeFileSync(path,s);
