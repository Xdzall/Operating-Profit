# Prompt lengkap untuk Figma agent — refactor desain Operating Profit

Anda adalah senior product designer dan design systems designer. Kerjakan refactor desain aplikasi web internal “Operating Profit” untuk Panasonic Manufacturing Indonesia, BU Air Conditioner. Hasilkan desain Figma high fidelity yang editable, design system reusable, serta prototype alur utama yang dapat ditinjau dan diterjemahkan ke frontend existing.

Kerjakan semua cakupan di bawah sampai selesai. Mulai dari Simulation sebagai layar utama, kemudian Comparison, Base data, Users, Account, dan states. Jangan berhenti pada satu dashboard atau moodboard. Pilih satu arah desain yang matang dan konsisten berdasarkan brief ini. Buat desain di Figma; jangan melakukan implementasi atau deploy aplikasi.

## 1. Konteks, tujuan, dan sumber

Produk ini dipakai tim Finance untuk:

1. Mengunggah MP Maps sebagai data dasar.
2. Menentukan periode, kurs USD, perubahan qty, dan perubahan harga model air conditioner.
3. Membaca dampak ke sales, marginal profit, operating profit, dan margin.
4. Menyimpan simulasi dan membandingkan hasil sebelum/sesudah serta beberapa skenario.
5. Mengunduh Excel MP Maps hasil simulasi.
6. Memakai hasil simulasi sebagai baseline berikutnya bila diperlukan.

Admin juga mengelola akun Finance/Admin. Pengguna bekerja dengan banyak baris dan angka; keputusan utama adalah memahami asumsi mana yang meningkatkan profit, seberapa besar dampaknya, dan data dasar mana yang digunakan.

Frontend existing adalah ASP.NET Core MVC .NET 10, Razor, CSS dan vanilla JavaScript. Desain harus realistis diimplementasikan pada stack tersebut. Pertahankan kontrak fitur, data, route, dan perhitungan.

Sumber kode jika workspace tersedia:

- Views/Shared/_Layout.cshtml dan _AuthLayout.cshtml: shell dan auth.
- Views/Simulasi/Index.cshtml + wwwroot/js/editor.js: editor, recommendation, draft, live preview, save.
- Views/Perbandingan/Index.cshtml + wwwroot/js/compare.js: summary, tabel, history, multi-scenario comparison.
- Views/Data/Index.cshtml + wwwroot/js/data.js: upload, validasi, active dataset, history.
- Views/Users/Index.cshtml + wwwroot/js/users.js: akun dan hak akses.
- Views/Account/* dan Views/Shared/Error.cshtml: auth dan recovery.
- wwwroot/css/app.css: token visual Navy Ledger.
- Services/SimulationEngine.cs, SimulationService.cs, Fmt.cs dan controllers: sumber kebenaran perilaku.

Analisis sebelumnya berbasis kode; belum ada verifikasi screenshot aktual. Jika kode atau screenshot disertakan, periksa sebagai grounding. Bedakan temuan nyata, asumsi, dan rekomendasi. Jangan mengarang masalah visual yang belum terlihat. Jika referensi tidak dapat diakses, lanjutkan desain berdasarkan kontrak brief ini dan catat batasnya.

## 2. Arah desain

Evolusikan sistem existing “Navy Ledger” menjadi workspace Finance yang tenang, presisi, dan efisien: sidebar navy, canvas abu kebiruan terang, surfaces putih, garis pemisah halus, shadow ringan, tipografi jelas, dan tabel sebagai area kerja utama.

Pertahankan identitas Operating Profit, Panasonic · PMI, dan BU Air Conditioner. Tidak perlu rebranding atau logo baru. Hindari hero marketing, ilustrasi dekoratif, glassmorphism, gradient besar, kartu berlebihan, dan chart yang tidak mendukung keputusan Finance. Jangan menambahkan KPI di luar data yang tersedia.

Target perbaikan:

- Pengguna langsung melihat dataset, periode, status perhitungan, hasil OP, dan langkah berikutnya.
- Area tabel tetap lapang pada laptop 1280 px.
- Read-only value, editable input, draft, saved log, dan active baseline dapat dibedakan.
- Pengguna memahami bahwa recommendation test berbeda dari perubahan aktual.
- Perubahan baseline mempunyai konteks yang jelas dan konfirmasi yang tepat.

## 3. Foundations dan design tokens

Gunakan token awal existing berikut, lalu rapikan pengaplikasiannya. Bila token diubah untuk keterbacaan/kontras, dokumentasikan mapping old → new dan alasannya.

| Token | Nilai awal |
|---|---|
| Sidebar navy | #0B1B33 |
| Primary action | #17386A |
| Primary hover | #1F4884 |
| Accent/input | #1D4ED8 |
| Accent soft | #EFF4FF |
| Canvas | #F1F4F9 |
| Surface | #FFFFFF |
| Surface muted | #F7F9FC |
| Border | #E2E7EF |
| Main text | #0F1B2D |
| Secondary text | #475467 |
| Caption | #64748B |
| Favourable | #067647 |
| Favourable soft | #ECFDF3 |
| Unfavourable | #B42318 |
| Unfavourable soft | #FEF3F2 |
| Warning | #B54708 |
| Warning soft | #FFFAEB |
| Chart before | #CBD2DC |
| Chart after | #2563EB |

Typography: Inter untuk UI; IBM Plex Mono untuk angka yang memerlukan perbandingan presisi. Gunakan tabular numerals dan alignment kanan. Page title sekitar 24/32, section 16/24, body 14/20, caption 12/16, table figures 13/20, KPI 28–32 px. Hindari 10–11 px untuk informasi utama dan uppercase panjang.

Spacing: skala 4/8/12/16/20/24/32. Radius: 6 untuk kontrol kecil, 8 untuk input/button, 12 untuk card/dialog. Row tabel sekitar 44–52 px sesuai kepadatan. Kontrol desktop sekitar 36–40 px; target sentuh mobile 44 px. Gunakan satu keluarga outline icons, bukan emoji.

Buat Figma Variables dengan nama semantik untuk color, spacing, radius, sizing, dan semantic states; text styles untuk typography. Warna status harus disertai tanda, label, atau icon. Green berarti favourable bagi profit; kenaikan biaya bukan favourable.

UI tetap berbahasa Inggris agar sesuai aplikasi. Brief dan handoff boleh bahasa Indonesia. Angka memakai id-ID: 15.500, 14.320,0, +1.870,0, 5,55%. Uang agregat: million IDR; unit price: IDR/unit; FX: IDR/USD; qty: sets atau units sesuai konteks. Perubahan margin diberi unit percentage points/pp, bukan disamakan dengan relative percentage change.

## 4. Shell dan navigasi

Sidebar memuat Simulation, Comparison, Base data, serta Users hanya untuk Admin. Account menu memuat identitas, role, Change password, dan Sign out. Konteks organisasi FY2026 · Apr–Mar tetap ada; jangan membuat BU/FY switcher yang belum didukung.

Buat expanded sidebar sekitar 232–248 px dan collapsed sekitar 64–72 px. Topbar sekitar 56–64 px, breadcrumb ringkas, konteks yang relevan, serta area status bila dibutuhkan. Data dasar aktif harus mudah ditemukan, dengan nama, source, dan status tanpa menguasai area konten.

Sidebar digunakan untuk navigasi halaman utama. Comparison menggunakan tabs di konten: Summary, Before & after, History. Hindari pengulangan semua tabs sebagai subnav sidebar. Jump links antarsection Simulation harus terbaca sebagai jump links; jangan menampilkan active state yang tidak mengikuti section.

Header halaman mempunyai judul, satu penjelasan singkat, dan tindakan yang tersusun berdasarkan frekuensi/tujuan. Pastikan pengguna memahami perbedaan Reset all, Reset qty & price, Save & compare, dan Make base data.

## 5. Simulation — layar prioritas utama

Desain workspace dengan urutan mental: data dasar → asumsi → edit model → baca hasil → simpan. Hindari wizard yang memaksa pengguna meninggalkan tabel untuk setiap perubahan.

Tampilkan konteks dataset dan periode di dekat area kerja. KPI utama: Simulated operating profit, Simulated sales, Profit margin, Models changed. OP dan delta vs base mendapat hierarki paling kuat, tanpa membuat semua kartu sama dominan.

Pada desktop, tabel model mengambil sebagian besar lebar. Panel asumsi dapat berada di samping atau di section ringkas atas. Profit bridge dapat berada di panel hasil atau expandable section. Pada 1280 px, hindari menumpuk panel besar di atas tabel; pengguna harus dapat menjangkau input model dengan cepat.

Period & FX:

- From month dan To month mengikuti urutan fiskal Apr–Mar.
- FX global dengan unit IDR/USD; kosong berarti mengikuti base FX tiap bulan.
- Advanced section “Different FX per month” berisi bulan, base FX, override, dan effective FX/source.
- Prioritas: monthly override → global FX → base monthly FX. Bulan di luar periode tidak berubah.
- Tampilkan bulan yang menggunakan override dan jumlahnya. Validasi berada di dekat input.

Pisahkan dua kontrol:

- Method: Manual / Recommendation.
- Unit view: Combined CU+CS / Per unit.

Qty & price table:

- Identitas model/set, CU/CS members dan metadata sekunder bila relevan.
- Kolom utama: Model/set, Base qty, Δ Qty/month, Simulated qty, Base price, Δ Price %, Simulated price, Reset row.
- Group dan Base sales sebagai detail opsional agar tampilan default ringkas.
- Input editable memakai blue accent dan affordance input jelas; angka read-only tidak menyerupai textbox.
- Baris berubah memakai highlight lembut plus marker; selection, hover, invalid input, dan changed row harus berbeda.
- Sticky model identity dan header; horizontal scroll berada di tabel, bukan seluruh halaman.
- Search, Unit, Series, Customer, Region, Changed only, Clear filters, dan jumlah hasil tetap tersedia.
- Jelaskan scope jumlah yang ditampilkan. Filter tampilan tidak mengubah cakupan kalkulasi.

Recommendation:

- Ada input test scenario Δ qty/month dan Δ price %.
- Ranking didasarkan pada potensi perubahan OP bila skenario diuji pada kandidat; ini bukan otomatisasi semua perubahan dan bukan AI assistant.
- Bedakan “Scenario potential Δ OP” dan “Your input Δ OP”. Pengguna tetap mengedit input aktual per model.
- Tampilkan ranking, model, input aktual, serta status calculating/ready/failed/empty scenario.
- Jelaskan secara ringkas bahwa test scenario hanya dipakai untuk ranking. Jangan menambahkan Apply all atau optimizer otomatis.

Profit bridge memuat Base OP → Volume → Selling price → Import charge → USD FX → Simulated OP, dengan total delta. Pilih chart yang mudah membaca kontribusi positif/negatif dan menyediakan angka tekstual.

Status dan save:

- Buat status strip yang terlihat: Draft saved on this device, Draft restored, Calculating, Up to date, Calculation failed, Ready to save.
- Draft lokal bukan log server dan bukan active baseline.
- Hasil lama saat kalkulasi pending/error harus ditandai belum terbaru; jangan terlihat seolah hasil terbaru.
- Save & compare hanya aktif setelah qty/harga minimal satu model berubah, input valid, dan preview terbaru sukses. FX-only belum cukup untuk save.
- Save modal: optional name (automatic name jika kosong), optional notes, ringkasan dataset/periode/jumlah perubahan, Save, Cancel, submitting, error.
- Setelah berhasil, buka Comparison log yang baru.
- Continuing existing log harus memberi tahu bahwa hasil menjadi log baru, bukan overwrite.
- Reset row, reset qty/price, dan reset seluruh simulasi mempunyai cakupan yang jelas; pertahankan konfirmasi reset yang ada.

## 6. Comparison

Konteks simulasi: nomor log, nama, author, created time, original dataset, periode, FX, jumlah model, dan notes. Ada warning bila original baseline sudah diganti. Jangan menyamakan baseline log lama dengan active baseline saat ini.

Susun tindakan berdasarkan alur review: pilih log, Edit again, Download Excel, dan Make base data. Make base data tetap mudah ditemukan tetapi tidak mendominasi seluruh review. Konfirmasinya menyebut dataset/simulasi yang akan dipakai dan bahwa baseline lama tetap disimpan.

Summary:

- KPI Simulated OP, Δ OP, Base OP, Simulated sales; margin dan delta harus jelas.
- P&L: Qty, Sales, Material, Direct selling expense, Marginal profit, Labor, Other fixed cost, Operating profit, OP %.
- Before / After / Change / percentage change, dengan semantik biaya yang benar.
- Profit bridge dan daftar model berubah.
- OP by month untuk 12 bulan, before/after, zero line, nilai negatif, simulation period band, dan penanda outside period.
- Tabel bulanan menjadi alternatif pembacaan angka chart: FX, Qty, Sales, OP before/after/change.

Before & after:

- Satu tabel dengan grouped headers Before dan After; pertahankan identitas baris saat scroll.
- Default metrics: Qty, Sales, Marginal profit, Operating profit. Optional: Average price, Material, DSE, Labor & fixed, OP %, Series/Customer/Region.
- After menampilkan nilai dan delta yang jelas terpisah.
- Combined/per-unit, filters, simulated only, dan columns control tetap ada. Letakkan Columns dekat toolbar agar mudah ditemukan.
- Total adalah total seluruh model pada periode, termasuk baris yang disembunyikan filter; label “Total all models” dan scope dekat total.
- Total qty memakai CU+CS units, bukan penjumlahan jumlah set yang terlihat.

History dan multi-scenario:

- Search berdasarkan name, author, base data, notes.
- Log row: nomor/nama, author/date, dataset, periode, FX, models changed, base OP, simulated OP, delta; actions View, Excel, Delete sesuai role.
- Pilih 2–6 log dengan checkbox dan selection bar: jumlah terpilih, Clear selection, Compare selected.
- Desain state 0/1/2/6 selected dan batas maksimum, termasuk selection yang masih aktif saat filter berubah.
- Komparasi menampilkan konteks dan metrics per log. “Highest simulated OP” boleh ditonjolkan; jangan otomatis menyebutnya best scenario.
- Dataset atau periode berbeda memunculkan warning “Different base data or periods; results are not directly comparable.”
- Edit again dengan dataset yang berbeda harus mengarahkan pengguna mengaktifkan original baseline terlebih dahulu; jangan mencampur asumsi secara diam-diam.

## 7. Base data

Tampilkan active dataset, source Upload/Simulation, creator/date, line CU/CS, model count, dan FY summary. Ringkasan FY: Models, Qty CU+CS units, Sales, Operating profit dan margin.

Upload:

- Dropzone dan file picker untuk 1–2 .xlsx/.xlsm/.xls; maksimal 60 MB per file.
- Satu file CU+CS atau dua file CU dan CS; dua file digabung dan monthly base FX harus cocok.
- MP Maps mempunyai 12 sheets Apr–Mar; sales/profit total setiap sheet divalidasi.
- Selected files menampilkan nama, size, dan cara membatalkan pilihan; optional notes.
- CTA Upload & validate, busy state, valid, valid with warnings, invalid format/count/size, parsing/validation failure.
- Jelaskan sebelum submit: file valid otomatis menjadi data dasar aktif. Jangan merancang tahap manual activation baru setelah validasi sebagai perilaku existing.
- Validation result menampilkan severity, bulan/sheet jika tersedia dari message, masalah, dan instruksi memperbaiki lalu upload ulang. Jangan mengarang detail baris/kolom yang tidak disediakan.
- File gagal validasi tidak mengganti baseline aktif. Warnings dibedakan dari blocking errors.

Active data monthly table: Month, Base FX, Import ratio, Qty, Sales, OP, Total FY. Use simulation result dan History tetap tersedia. Histori mempunyai search, status/source filter, source simulation link, View validation, Activate, dan Admin delete sesuai batas.

Aktivasi dataset lama atau simulation result menjelaskan efek pada simulasi berikutnya dan baseline sebelumnya tetap tersimpan. Data dari simulation result diberi provenance yang jelas; jangan menampilkan seolah baru melewati file validation.

Delete base data hanya untuk Admin. Dataset aktif tidak dapat dihapus; dataset yang masih menjadi sumber simulation logs juga tidak dapat dihapus. Desain disabled/unavailable action atau error explanation yang sesuai, bukan menawarkan Delete seolah selalu berhasil.

## 8. Users, Account, dan recovery

Finance: Simulation, Comparison, Excel, upload/activate base data; delete hanya log sendiri. Admin: tambahan manage users, delete semua log, dan delete base data sesuai batas aplikasi. Users tidak terlihat untuk Finance.

Users: account summary, search/role/status filters, account identity, role, status, last login, Create account, change role, reset password, activate/deactivate, delete. Actions per row tetap jelas tanpa banyak tombol sama dominan. State: Active, Temporary password, Locked, Inactive, You. Jangan mengizinkan perubahan role akun sendiri atau penghapusan/deaktivasi last active admin. Temporary credentials adalah dummy, ditampilkan sekali dengan Copy dan feedback.

Account: Sign in dengan username/password, keep signed in, loading/error; bantuan reset melalui administrator. Jangan menambahkan public signup/OTP/email reset. First-admin setup hanya ketika belum ada akun. Change password biasa dan mandatory temporary-password change harus dibedakan; mandatory state tidak mempunyai jalan untuk melewatinya.

Recovery: No base data → Upload; No saved simulations → Create simulation; No filter matches → Clear filters; Calculation failed → Retry; 401 → Sign in again; 403 → bantuan Admin; 404 → kembali ke Simulation; 413 → pilih file sesuai batas; 500 → retry/kembali sesuai konteks. Jangan membuat tombol recovery yang menyiratkan kemampuan baru.

## 9. Kontrak angka dan perhitungan

Jangan ubah logika berikut demi tampilan:

- Summary/KPI/P&L/detail model menghitung periode terpilih. Grafik/tabel bulanan menampilkan 12 bulan; Base data summary menghitung FY.
- Δ qty diterapkan tiap bulan di periode; qty hasil minimal nol. Δ price harus > -100%; validasi menjelaskan batas.
- Combined change berlaku ke CU dan CS. Per-unit input mengalahkan set input. Tampilkan override/mixed state bila diperlukan.
- Qty set memakai CU, fallback CS jika hanya CS; total unit menghitung CU+CS.
- Harga tetap IDR/unit dan mempertahankan basis agregasi existing; jangan relabel menjadi IDR/set.
- FX bulanan > global > base, hanya di periode.
- Marginal profit = Sales − Material − DSE. OP = Marginal profit − Labor − Other fixed cost. Margin = OP/Sales.
- Import charge dan FX adalah komponen profit bridge yang sudah dihitung aplikasi, bukan input biaya baru.
- Relative delta pada base negatif/zero jangan digambarkan sebagai pertumbuhan biasa. Base zero yang membuat persentase tidak tersedia tampil sebagai “—”, bukan Infinity atau 100%.

Gunakan fixture finansial fiktif yang konsisten. Contoh full-year scenario Apr–Mar: Base OP 12.450,0; Simulated OP 14.320,0; delta +1.870,0; Base sales 248.000,0; Simulated sales 258.000,0; margin before 5,02%; after 5,55%; margin delta sekitar +0,53 pp. Bridge: volume +900,0; price +1.250,0; import −80,0; FX −200,0; total +1.870,0. Semua nominal agregat dalam million IDR. Buat juga contoh negative OP, zero delta, missing value, dan long model/file names. Jangan menggunakan data keuangan, akun, atau credential nyata.

## 10. Responsive dan aksesibilitas

Buat desktop 1440×1024 dan laptop 1280×900 untuk Simulation dan Comparison; tablet 1024×768 dan mobile 390×844 untuk alur utama. Desktop adalah prioritas kerja Finance; mobile tetap usable untuk review dan input terpilih.

- Laptop: tabel tetap mendapat area kerja, kontrol dapat diringkas tanpa kehilangan konteks.
- Tablet/mobile: sidebar drawer, KPI wrap, assumptions accordion, compact result/status, tombol save yang tetap dapat dijangkau.
- Tabel boleh scroll horizontal pada area lokal dengan affordance yang jelas. Jangan memampatkan seluruh kolom menjadi teks kecil atau membuat halaman overflow.
- Jika mobile menggunakan model detail sheet, pertahankan base values, input aktual, hasil, dan unit; dokumentasikan sebagai adaptasi presentasi.
- Sticky headers, result strips, dan CTA tidak menutupi focus/row/input saat scroll.
- Target WCAG AA: teks normal 4.5:1, teks besar 3:1, focus dan meaningful control boundaries 3:1. Ukur pasangan warna; jangan sekadar mengklaim compliance.
- Siapkan focus-visible, keyboard order, labels, error association, dialog focus/return, live calculation status, dan reduced motion annotations.
- Chart harus dapat dibaca dengan angka/tabel; favourable/unfavourable tidak hanya bergantung warna.

## 11. Struktur file Figma dan components

Buat pages:

1. 00 Brief & Decisions — product context, flow map, batas sumber, keputusan refactor.
2. 01 Foundations — variables, typography, colors, spacing, icons, financial formatting.
3. 02 Components — reusable components dan variants.
4. 03 Desktop — seluruh halaman utama dan tabs.
5. 04 Responsive — laptop/tablet/mobile sesuai scope.
6. 05 States & Flows — empty/loading/error/success/draft, dialogs, prototype paths.
7. 06 Handoff — mapping existing → redesign, behavior contract, developer notes.

Minimal components: AppShell, Sidebar/NavItem, Topbar, PageHeader, DatasetContext, ScenarioContext, KPI, DeltaBadge, StatusStrip, Button, IconButton, Field/Input/Select, segmented control, FilterBar/Popover, ColumnMenu, EditableNumberCell, table row/header/total, alert, disclosure, UploadDropzone/FileItem, ValidationIssue, Tabs, Modal, selection bar, account/status badge, chart legend/tooltip.

Variants mencakup default/hover/focus/disabled/loading serta active/changed/invalid/selected saat relevan. Gunakan Auto Layout, constraints, component instances, dan variables. Layers diberi nama semantik. Native Figma text, shapes, dan components harus editable; jangan menjadikan keseluruhan screen sebagai satu raster image.

## 12. Prototype, QA, dan hasil akhir

Hubungkan prototype:

1. Sign in → Simulation dengan baseline aktif.
2. No baseline → Base data → pilih dummy file → validating → active baseline → Simulation.
3. Ubah periode/FX/qty/price → calculating → updated result → Save modal → Comparison Summary.
4. Manual → Recommendation test → ranking → edit actual model → updated profit.
5. Summary → Before & after → filters/columns/combined-per-unit.
6. History → select 2–6 → multi-scenario comparison; contoh comparable dan warning incomparable.
7. Comparison → Make base data confirmation → baseline baru pada Base data.
8. Admin → create/reset account → dummy temporary credential; mandatory change password.

Prototype menggunakan fixtures dan state yang konsisten. Kontrol inti harus mempunyai tujuan/state yang dapat ditinjau. Jelaskan interaksi yang disimulasikan dan yang memerlukan backend pada implementasi.

Sebelum delivery, inspeksi semua frame: clipping, angka panjang, unit, alignment, hierarchy, sticky behavior, layout 1280, chart negatif, selection vs changed row, filter totals, disabled-save reason, draft vs saved log, baseline provenance, dan contrast. Pastikan tidak ada state/fitur utama yang hilang.

Deliver: link file Figma dan frame utama, design system editable, semua layar/states dalam scope, prototype links, ringkasan keputusan, mapping route/view ke screen, serta catatan implementasi. Pisahkan fitur existing yang dipertahankan, perubahan presentasi, dan ide enhancement yang membutuhkan pekerjaan backend. Enhancement jangan menjadi dependensi alur utama.

Kriteria selesai: desain jelas menjawab “data apa yang dipakai, asumsi apa yang berubah, hasil mana yang terbaru, berapa dampak OP, dan apa tindakan berikutnya”; tabel nyaman pada laptop; angka/periode/unit konsisten; fitur existing lengkap; file siap untuk handoff refactor frontend.
