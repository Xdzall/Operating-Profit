# Analisis frontend Operating Profit

Tanggal: 23 November 2026. Sumber: kode working tree saat ini.

Analisis ini merupakan review struktur frontend dan kontrak perilaku aplikasi, bukan audit visual yang sudah terverifikasi. Browser access host tidak tersedia; jendela Chrome target dalam kondisi minimized dan akses UI tidak berhasil dipulihkan. Tidak ada screenshot baru yang berhasil diambil. Screenshot lama di artifacts tidak dipakai sebagai bukti. Tampilan, clipping, kontras aktual, keyboard navigation, dan pengalaman pada perangkat nyata masih perlu diperiksa.

## Produk dan implementasi saat ini

Operating Profit adalah aplikasi internal Panasonic Manufacturing Indonesia untuk BU Air Conditioner. Pengguna Finance mengunggah MP Maps, mengubah asumsi kurs/kuantitas/harga, membaca dampak operating profit, menyimpan simulasi, membandingkan hasil, dan mengunduh Excel. Admin mempunyai tambahan pengelolaan akun dan penghapusan data dasar.

Frontend menggunakan ASP.NET Core MVC .NET 10, Razor Views, satu stylesheet utama, dan JavaScript biasa. Tidak ditemukan framework frontend SPA pada sumber aplikasi utama. Halaman berbahasa Inggris; angka memakai format Indonesia dan nama bulan/tanggal memakai bahasa Inggris.

Fondasi desain di wwwroot/css/app.css disebut “Navy Ledger”: sidebar navy, canvas abu kebiruan, kartu putih, Inter untuk teks, IBM Plex Mono untuk angka. Token warna, spacing, radius, focus, dan reduced motion sudah tersedia. Komentar CSS menyebut referensi Figma sebelumnya, tetapi file Figma itu tidak diperiksa pada review ini.

## Peta halaman

| Permukaan | Fitur yang sudah ada | Penilaian dari kode |
|---|---|---|
| Simulation | Periode, FX global/bulanan, manual/recommendation, combined/per-unit, editable table, filters, live preview, profit bridge, local draft, save | Kontrak fitur kuat; hierarki kontrol dan status perlu dipertajam |
| Comparison / Summary | Konteks simulasi, KPI, P&L, profit bridge, model berubah, OP per bulan, Excel, edit again, make base data | Lengkap; hierarki tindakan perlu mengarahkan review hasil terlebih dahulu |
| Comparison / Before & after | Satu tabel dengan kelompok Before/After, delta pada nilai After, filter, optional columns, sticky identity/header/total | Cocok untuk analisis; kepadatan dan navigasi horizontal perlu diuji visual |
| Comparison / History | Pencarian log, memilih 2–6 simulasi, komparasi, peringatan beda dataset/periode | Alur tersedia; konteks komparabilitas harus sangat jelas |
| Base data | Upload 1–2 Excel, validasi, aktivasi otomatis bila valid, data aktif bulanan, source simulation, history | Siklus data lengkap; konsekuensi pergantian baseline perlu ditonjolkan |
| Users | Create, role, status, reset password, temporary credential, filters, access rights | Hak akses sudah eksplisit; tindakan per baris dapat disederhanakan secara visual |
| Account / Error | Login, first-admin setup, password biasa/wajib, 401/403/404/413/500 | State tersedia; perlu konsistensi komponen dan recovery CTA |

Semua penilaian di tabel merupakan review kode. Tidak ada klaim bahwa alur tersebut sudah diuji interaktif.

## Temuan dan prioritas refactor

| Prioritas | Bukti sumber | Implikasi | Arahan desain |
|---|---|---|---|
| P1 | editor-grid mempunyai panel kiri 340 px dan sidebar 264 px; layout editor menjadi satu kolom pada <=1280 px (app.css:433, 691) | Di laptop, susunan berubah sebelum sidebar menjadi drawer pada <=1023 px; ada risiko editor model terdorong ke bawah | Buat frame 1440 dan 1280; prioritaskan area tabel, ringkas asumsi, jaga hasil/CTA terlihat |
| P1 | Input, hasil, calculation status, draft status, dan Save tersebar antara page actions dan summary (Simulasi/Index.cshtml; editor.js:71, 451) | Pengguna harus memahami apakah hasil sudah terbaru dan apakah draft sudah menjadi log | Gunakan status strip konsisten: local draft, calculating, ready, failed, saved log |
| P1 | Method dan View berada dalam mode bar yang sama; recommendation punya test scenario dan input aktual berbeda | Dua konsep berbeda dapat dianggap sebagai satu mode kalkulasi atau auto-apply | Pisahkan Method dari Unit view; tegaskan ranking scenario berbeda dari actual simulation inputs |
| P1 | Make base data menggunakan btn-primary di header Comparison (Perbandingan/Index.cshtml:81) | Tindakan yang mengganti acuan simulasi berikutnya mendapat penekanan paling kuat | Jadikan review/continuation tindakan dominan; make base data tetap tersedia dengan konteks dan konfirmasi |
| P1 | Combined qty berasal dari CU, fallback CS; grand total tetap CU+CS units (Perbandingan/Index.cshtml) | Jumlah set di baris tidak dapat dibaca sebagai penjumlahan grand total unit | Label sets/units dan basis harga harus eksplisit; jangan mengubah angka atau rumus |
| P2 | Body 13 px; caption, KPI label, table headers dan banyak badges 11 px (app.css:64, 91, 203, 347) | Ada risiko keterbacaan pada tabel panjang dan layar laptop; belum diuji aktual | Body 14 px, angka tabel 13 px, metadata 12 px; hindari uppercase panjang |
| P2 | Subnavigation anchor Period & FX dan Upload & validation diberi active tetap (_Layout.cshtml:59, 81); Comparison juga mempunyai tabs | State navigasi dapat terbaca seperti halaman aktif meski merupakan posisi section; ada navigasi berulang | Sidebar untuk tujuan utama, tabs untuk Comparison; section navigation sebagai jump links yang jelas |
| P2 | Total comparison mencakup model tersembunyi oleh filter (Perbandingan/Index.cshtml:451) | Pengguna dapat menyangka total mengikuti hasil pencarian | Tampilkan “Total all models” dan penjelasan scope dekat total, bukan hanya footer |
| P2 | File valid langsung menjadi data aktif (Data/Index.cshtml:67) | Upload merupakan perubahan baseline, bukan sekadar penyimpanan file | Jelaskan konsekuensi sebelum submit dan tampilkan nama baseline baru setelah sukses |

## Hal yang sudah baik dan perlu dipertahankan

- Identitas visual dan token terpusat sudah jelas; refactor bisa melanjutkan fondasi ini.
- Angka menggunakan alignment kanan, tabular numerals, serta pemisahan semantik input dan dampak profit.
- Tabel mempunyai sticky headers, identity column, totals, filter, dan detail kolom opsional.
- Kode menyediakan skip link, focus-visible, semantic labels, live status, retry, dan reduced motion; ini fondasi, bukan bukti compliance.
- Draft lokal dipisahkan per user dan dataset; save menciptakan log tersimpan yang berbeda.
- Perbandingan log berbeda dataset/periode sudah memberi warning.
- Aktivasi data dasar mempertahankan data sebelumnya untuk diaktifkan kembali.

## Kontrak bisnis yang harus dijaga

1. KPI Simulation, P&L, profit bridge, dan detail model Comparison menghitung periode terpilih. SimulationEngine.cs:158 melewati bulan di luar periode sebelum agregasi ringkasan. Grafik dan tabel bulanan tetap berisi 12 bulan. Ringkasan Base data adalah FY. Tidak ada temuan bug agregasi periode pada review ini.
2. FY menggunakan Apr–Mar. Konteks FY2026 dan BU saat ini ditulis pada layout; jangan membuat year/BU switcher yang menyiratkan fitur yang belum ada.
3. FX bulanan mengalahkan FX global, lalu fallback ke FX dasar setiap bulan. Bulan di luar periode tidak berubah.
4. Delta qty adalah penambahan/pengurangan per bulan, bukan total periode. Qty hasil tidak kurang dari nol. Delta price harus lebih besar dari -100%.
5. Combined changes berlaku untuk anggota CU dan CS. Input per unit mengalahkan input set. Pergantian view tidak mengubah rumus.
6. Harga tetap IDR/unit dengan basis agregasi yang sudah ada. Jangan menggantinya dengan harga jual per set tanpa perubahan bisnis terpisah.
7. Recommendation menguji perubahan pada kandidat untuk ranking dampak OP; pengguna tetap mengisi perubahan aktual. Jangan menggambarkannya sebagai AI atau optimizer otomatis.
8. Save memerlukan perubahan qty/harga minimal satu model, input valid, dan kalkulasi terbaru berhasil. Perubahan FX saja belum memenuhi syarat save.
9. Edit again membutuhkan dataset asli yang masih aktif dan menyimpan hasil sebagai log baru.
10. Finance boleh upload/activate data dan menghapus log miliknya. Admin boleh mengelola akun, menghapus semua log, dan menghapus data dasar sesuai batas aplikasi. Data aktif dan data yang dipakai simulasi mempunyai batas penghapusan; jangan menawarkan hapus selalu tersedia.

## Arah yang disarankan

Pertahankan Navy Ledger dan refactor menjadi workspace analisis keuangan yang mengutamakan tabel. Fokus pada area kerja model yang lebih lapang, status hasil yang dapat dipercaya, unit/periode yang eksplisit, serta tindakan baseline yang tidak mudah salah dipilih. Jangan memperluasnya menjadi ERP, dashboard pemasaran, atau produk trading.

Prompt siap diberikan ke Figma agent ada di figma-agent-prompt.md. Belum ada source aplikasi yang diubah dan belum ada desain yang dibuat atau dikirim ke Figma.
