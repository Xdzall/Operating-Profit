const fs=require('fs');
const path='Views/Data/Index.cshtml';
let s=fs.readFileSync(path,'utf8').replace(/\r\n/g,'\n');
const replace=(a,b)=>{if(!s.includes(a))throw new Error('Missing: '+a);s=s.replace(a,b)};
replace('<div class="data-grid">', `<nav class="workflow" aria-label="Alur simulasi">
    <ol>
        <li class="current"><a href="~/data" aria-current="step"><span class="step-number">1</span> Data dasar</a></li>
        <li><a href="~/simulasi"><span class="step-number">2</span> Simulasi</a></li>
        <li><a href="~/perbandingan"><span class="step-number">3</span> Perbandingan</a></li>
    </ol>
    <span class="workflow-note">Mulai dari file sumber yang valid</span>
</nav>
<div class="data-page stack">
<div class="data-grid">
`);
replace('<section class="card">','<section class="card upload-card">');
replace('<h2>Upload Excel</h2><p>MP Maps Source · 12 sheet Apr–Mar</p>', '<h2>Upload data dasar</h2><p>MP Maps Source · 12 sheet Apr–Mar</p>');
replace('id="uploadForm" style="display:grid;gap:14px"','id="uploadForm"');
replace('<small>.xlsx / .xlsm / .xls · maksimal 60 MB</small>', '<small id="fileHint">.xlsx / .xlsm / .xls · maksimal 60 MB</small>');
replace('accept=".xlsx,.xlsm,.xls" required', 'accept=".xlsx,.xlsm,.xls" aria-label="Pilih file Excel data dasar" aria-describedby="fileHint fileName fileError" required');
replace('<div class="file-name" id="fileName"></div>', '<div class="file-name" id="fileName" role="status">Belum ada file dipilih</div>');
replace('            </label>\n            <label class="field">', '            </label>\n            <p class="upload-error tone-down small" id="fileError" role="alert"></p>\n            <label class="field">');
replace('id="uploadBtn">@Icons.Get("upload", 16) Upload & validasi</button>', 'id="uploadBtn">@Icons.Get("upload", 16) <span data-upload-label>Upload & validasi</span></button>\n            <p class="small muted" id="uploadStatus" role="status">File yang valid langsung menjadi data aktif.</p>');
replace('<section class="card">\n        <div class="card-head">', '<section class="card active-data-card">\n        <div class="card-head">');
replace('<div><h2>Data aktif</h2><p>@(a is null ? "Belum ada file." : a.Name)</p></div>', '<div class="context-title"><div class="eyebrow">Sumber perhitungan</div><h2>Data aktif</h2><p>@(a is null ? "Belum ada file." : a.Name)</p></div>');
replace('<div class="kpis" style="margin-top:12px;border-top:1px solid var(--border)">', '<div class="data-active-meta">Di-upload @Fmt.Date(a.UploadedAt) oleh @a.UploadedBy</div>\n            <div class="kpis data-kpis">');
replace('class="kpi-value v-blue"','class="kpi-value"');
replace('<div class="kpi-value @(months.Sum(m => m.TotalOp) < 0 ? "tone-down" : "tone-up")">','<div class="kpi-value">');
replace('            <div class="table-wrap">\n                <table class="tbl">', `            <div class="monthly-data-head"><h3>Rincian per bulan</h3><span class="small muted">Apr–Mar · nilai dalam Juta IDR</span></div>
            <div class="table-wrap" tabindex="0" role="region" aria-label="Data aktif per bulan, geser untuk kolom lainnya">
                <table class="tbl identity-table">`);
replace('            </div>\n        }\n    </section>', '            </div>\n            <div class="data-next"><span class="small muted">Data aktif dipakai untuk simulasi berikutnya.</span><a class="btn btn-outline" href="~/simulasi">@Icons.Get("sliders", 16) Buka simulasi</a></div>\n        }\n    </section>');
replace('<section class="card">\n        <div class="card-head">', '<section class="card validation-card" id="validation">\n        <div class="card-head">');
replace('<div><h2>Hasil validasi · @focus.Name</h2><p>@focus.FileName · @Fmt.Date(focus.UploadedAt)</p></div>', '<div class="context-title"><h2>Hasil validasi</h2><p>@focus.Name</p><p class="small">@focus.FileName · @Fmt.Date(focus.UploadedAt)</p></div>');
replace('<div class="card-body" style="display:grid;gap:8px">', '<div class="card-body validation-issues">');
replace('Total setiap bulan cocok dengan baris Total MP Maps. Data siap dipakai.', 'Total setiap bulan cocok dengan baris Total MP Maps. Data lolos validasi.');
replace('            @foreach (var i in focus.Issues', `            @if (errs > 0) { <p class="small muted">Perbaiki error pada file sumber, lalu upload ulang. File ini belum bisa dipakai untuk simulasi.</p> }
            @foreach (var i in focus.Issues`);
replace('<section class="card">\n    <div class="card-head"><div><h2>Riwayat upload</h2></div></div>', `<section class="card dataset-history">
    <div class="card-head"><div><h2>Riwayat upload</h2><p>Pilih nama file untuk melihat hasil validasinya.</p></div><div class="actions"><span class="pill pill-gray">@Model.Datasets.Count file</span></div></div>
    <div class="editor-filters history-filters" data-filter-for="datasetTable">
        <div class="search-row"><div class="input-wrap">@Icons.Get("search", 15)<input class="input" data-f="q" aria-label="Cari file pada riwayat upload" placeholder="Cari nama file atau catatan…" /></div><button class="btn btn-outline clear-filters" type="button" data-filter-reset>Reset filter</button></div>
        <p class="small muted history-count"><b data-count-for="datasetTable" aria-live="polite">@Model.Datasets.Count</b> file ditampilkan</p>
    </div>`);
replace('<div class="table-wrap" style="margin-top:14px">','<div class="table-wrap" tabindex="0" role="region" aria-label="Riwayat upload, geser untuk kolom lainnya">');
replace('<table class="tbl">','<table class="tbl identity-table" id="datasetTable">');
replace('<th></th></tr>','<th><span class="sr-only">Tindakan</span></th></tr>');
replace('<tr class="@(focus?.Id == ds.Id ? "is-changed" : "")">','<tr data-row data-search="@((ds.Name + " " + ds.FileName + " " + ds.Notes).ToLowerInvariant())" class="@(focus?.Id == ds.Id ? "is-changed" : "")">');
replace('href="~/data?id=@ds.Id"','href="~/data?id=@ds.Id#validation"');
replace('            </tbody>\n        </table>', '            @if (Model.Datasets.Count > 0) { <tr class="empty-row hidden"><td colspan="6">Tidak ada file yang cocok. Ubah pencarian atau reset filter.</td></tr> }\n            </tbody>\n        </table>');
s=s.slice(0,s.indexOf('@section Scripts'))+`</div>\n\n@section Scripts {\n    <script src="~/js/data.js" asp-append-version="true"></script>\n}\n`;
fs.writeFileSync(path,s);
