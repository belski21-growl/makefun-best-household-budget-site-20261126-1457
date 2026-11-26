# Build log — DompetKeluarga (best-household-budget-site-20261126-1457)

Situs anggaran rumah tangga orisinal, Bahasa Indonesia, angka Rupiah.
Klasifikasi: RINGAN (web app sekali jalan, 1 sesi builder). Strategi: build langsung
tanpa analisis top-10 dulu (kuota longgar). Checkpoint ⅓ jendela ~27 Nov 21:57 WIB.

## Yang dibangun

- **Beranda (#/)** — 4 kartu ringkasan (pemasukan Rp18.450.000, pengeluaran
  Rp8.912.000, sisa Rp9.538.000, tabungan Rp16.650.000), grafik donat pengeluaran
  per kategori, grafik batang 6 bulan, 6 transaksi terbaru, tagihan belum lunas,
  target terdekat, dan tips bulan ini.
- **Transaksi (#/transaksi)** — 24 transaksi November 2026; formulir tambah
  transaksi, tombol Ubah (jumlah) dan Hapus per baris.
- **Anggaran (#/anggaran)** — 10 kategori dengan bilah progres, sisa anggaran,
  status Aman / Hampir habis / Melebihi anggaran, tombol Ubah anggaran.
- **Tagihan (#/tagihan)** — 8 tagihan rutin dengan tanggal jatuh tempo dan status
  Lunas / Segera jatuh tempo / Menunggu; tombol Tandai lunas.
- **Target Tabungan (#/target)** — 4 target (dana darurat, liburan, laptop,
  renovasi dapur) dengan progres dan tombol + Tambah Rp500.000.
- **Laporan (#/laporan)** — rata-rata pengeluaran 5 bulan, kategori terbesar /
  terkecil, grafik batang pemasukan vs pengeluaran 6 bulan, tabel rincian per
  kategori vs anggaran, kesimpulan tertulis.
- Semua perubahan tersimpan di localStorage dan langsung mengubah angka di
  semua halaman. Tanpa network, tanpa cookie, tanpa service worker.

## File

- app/index.html, app/style.css, app/format.js, app/data.js, app/charts.js,
  app/views.js, app/app.js (total 41.995 byte)
- main.ts (program penyerahan, stdlib saja), vendor/makefun-frontend.ts (kit,
  tanpa diubah), LICENSE (MIT), README.md (3 badge live + link bounty)
- screenshots/: 1-dashboard.png (1280x800, 113.462 byte),
  2-anggaran.png (1280x800, 103.178 byte), 3-laporan.png (1280x900, 82.218 byte),
  4-dashboard-hp.png (390x844, 69.889 byte) — render asli headless Chrome dari
  kode sendiri, tanpa edit.

## Validasi (26 Nov 2026 ~15:27 WIB)

- `node --check` semua file JS: lolos.
- Uji interaksi via Chrome DevTools Protocol: 6 link nav; tambah transaksi
  24 → 25 baris + pesan konfirmasi; hapus kembali ke 24; tandai lunas tagihan
  2 → 1 belum lunas; tambah dana target Rp9.800.000 → Rp10.300.000; ubah
  anggaran Rp3.500.000 → Rp4.000.000 (63%); laporan 9 baris kategori.
  Nol exception JavaScript.
- grep `http(s)://` dan `//host` di app/: NOL. Dossier juga NOL URL absolut.
- main.ts dijalankan 2x (MAKEFUN_OUTPUT_DIR=out / out2): `diff -r` identik.
  Dossier terbentuk, 537.190 byte; first load 7 file, 12.905 byte gzip-9.
- Revisi saat validasi: data bulanan November diperbaiki (pengeluaran
  7.893.000 → 8.912.000) supaya cocok dengan jumlah transaksi; screenshot
  1 dan 3 diambil ulang setelah perbaikan.

## Revisi ronde 2 (26 Nov 2026 ~23:00 WIB, di atas commit c6bef105)

Perintah user 26 Nov 22:48 WIB; 4 item dari reference-analysis.md (studi live
YNAB, Goodbudget, PocketGuard, Monarch). Semua angka dihitung dari data yang
ADA di app/data.js — tidak ada angka baru yang dikarang. Yang DILEWATI sesuai
brief: rebuild amplop digital, multi-anggota/net worth, debt payoff.
main.ts, LICENSE, README, vendor/ TIDAK disentuh.

### 1. Kartu "Sisa aman dibelanjakan hari ini" + proyeksi akhir bulan (Beranda)
Fungsi baru `safeToSpend()` di views.js (PocketGuard Leftover + Pace):
sisa aman total = sisa uang − tagihan belum lunas − jatah tabungan bulan ini.
Angka saat render 26 Nov 2026 (hari ke-26, 5 hari tersisa 26–30 Nov):
sisa Rp9.538.000 − tagihan belum lunas Rp1.090.000 (SPP Budi Rp950.000 +
BPJS Rp140.000) − jatah tabungan Rp500.000 (dana darurat, catatan g01)
= **Rp7.948.000 total, Rp1.589.600/hari**.
Proyeksi: kecepatan belanja Rp8.912.000 / 26 hari = Rp342.769/hari;
× 30 hari = pengeluaran akhir bulan ~Rp10.283.070, sisa akhir bulan
~Rp8.166.930. Rata-rata 5 bulan terakhir (Jun–Okt) Rp13.320.000/bulan =
Rp444.000/hari — kecepatan belanja **23% di bawah** rata-rata.
CATATAN TANGGAL: hari berjalan pakai tanggal nyata (`new Date()`); di luar
November 2026 dipakai hari transaksi terakhir (26) sebagai fallback. Angka
per-hari dan proyeksi BERGANTUNG tanggal render — dirender ulang, angkanya
ikut berubah; rumus dan angka dasarnya tetap dari data.js.

### 2. Ekspor CSV (client-side, Blob, tanpa network)
Tombol "Unduh CSV transaksi" di halaman Transaksi dan "Unduh CSV anggaran"
di halaman Anggaran; fungsi `downloadCsv`/`exportTransactions`/`exportBudget`
baru di app.js. File: `dompetkeluarga-transaksi-2026-11.csv` (header + 24
baris, total cocok Rp8.912.000; nama berkoma di-quote, mis.
"Belanja bulanan (beras, minyak)") dan `dompetkeluarga-anggaran-2026-11.csv`
(header + 10 baris; contoh Belanja Harian 3.500.000 / 2.397.000 / 1.103.000
/ 68%).

### 3. Seksi "Cara memakai" 4 langkah (Beranda)
"Setiap rupiah ada tugasnya" — adaptasi metode YNAB: (1) beri tugas tiap
rupiah, (2) siapkan pengeluaran tak rutin, (3) geser dana saat jebol,
(4) cek umur uang. Bahasa Indonesia, singkat.

### 4. Delta "vs bulan lalu" di 4 kartu KPI (Okt vs Nov, dari data 6 bulan)
Pemasukan ▲ Rp1.850.000 (+11,1%) — 18.450.000 vs 16.600.000;
pengeluaran ▼ Rp4.238.000 (−32,2%) — 8.912.000 vs 13.150.000 (turun =
baik, warna hijau); sisa ▲ Rp6.088.000 (+176,5%) — 9.538.000 vs sisa Okt
Rp3.450.000. Kartu tabungan: tidak ada riwayat total tabungan per bulan di
data.js, jadi deltanya memakai uang yang bisa ditabung bulan ini (sisa
bulan berjalan vs sisa Okt, angka yang sama +176,5%) dengan label yang
menyebutkannya eksplisit.

### File yang diubah
- app/views.js (+63/−6): helper `deltaVs` + `safeToSpend`, kartu aman +
  cara memakai, delta di 4 kartu KPI, tombol ekspor di Transaksi + Anggaran.
- app/app.js (+36): `csvCell`, `downloadCsv`, `exportTransactions`,
  `exportBudget`, handler `export-tx` / `export-budget`.
- app/style.css (+13): gaya `.delta`, `.safe-card`, `.steps`, `.per-day`.
- screenshots/ diambil ulang (4 file, render headless Chrome dari kode
  sendiri, tanpa edit): 1-dashboard.png 132.792 byte,
  2-anggaran.png 100.858 byte, 3-laporan.png 82.923 byte,
  4-dashboard-hp.png 192.538 byte.

### Validasi revisi (26 Nov 2026 ~23:05 WIB, skrip CDP di
~/workspace/makefun/tmp-workspace/test-revisi-dompet.js)
- `node --check` semua file JS: lolos (5/5).
- 27/27 cek headless Chromium (CDP, tanpa Playwright — paket Playwright di
  path yang dirujuk brief tidak ada di VM ini; Chromium
  ~/.cache/ms-playwright/chromium-1255 dipakai langsung via CDP):
  kartu aman Rp1.589.600/hari + total Rp7.948.000 + proyeksi Rp10.283.070 /
  Rp8.166.930 + pace 23% di bawah rata-rata; delta KPI 11,1% / −32,2% /
  +176,5%; cara memakai 4 langkah; tambah transaksi 24→25 lalu hapus
  kembali 24 (dialog konfirmasi muncul); CSV transaksi terunduh 25 baris,
  total Rp8.912.000; CSV anggaran terunduh 11 baris, Belanja Harian cocok.
  Nol exception JavaScript.
- grep `http(s)://` di app/: NOL.
- main.ts dijalankan 2x (MAKEFUN_OUTPUT_DIR=out / out2): `diff -r` identik.
  Dossier terbentuk, 1.289.013 byte.
- Screenshot dibaca satu per satu: bersih, tanpa overlap, tanpa teks
  terpotong, angka terbaca (desktop + HP 390x844).
- CATATAN CAP SCREENSHOT: main.ts (kit, baris 32) membatasi screenshots/
  maks 4 file — shot ke-5 yang diminta brief (5-aman-dibelanjakan.png)
  membuat main.ts GAGAL (`screenshots.max`) saat dicoba. Karena itu shot
  ke-5 TIDAK dimasukkan ke screenshots/ repo; file-nya disimpan sebagai
  bukti di ~/workspace/makefun/tmp-workspace/5-aman-dibelanjakan.png
  (md5 3cdea692be924f4047600ccad0669a9f, 150.626 byte) dan 4 screenshot
  dossier tetap yang dipakai. Keputusan koordinator bila mau menukar isi
  keempat slot dossier.

## Yang TIDAK dikerjakan (urusan parent/watch)

Repo GitHub, bundle, check, dan submit — menunggu persetujuan user.
