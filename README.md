[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/belski21-growl/makefun-best-household-budget-site-20261126-1457/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/belski21-growl/makefun-best-household-budget-site-20261126-1457/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

# DompetKeluarga

Buku kas rumah tangga Indonesia untuk satu keluarga: Keluarga Hartono di Semarang,
dua orang tua dan dua anak sekolah. Rupiah, gajian awal bulan, THR Lebaran, arisan,
iuran RT, dan SPP. Metodenya satu kalimat: setiap rupiah ada tugasnya.

Isinya dua belas bulan catatan (Desember 2025 sampai November 2026) dengan 462 transaksi,
sepuluh amplop anggaran, delapan tagihan tetap, dan enam target tabungan. Semua angka
diturunkan dari daftar transaksi yang sama, jadi panel, grafik, dan narasi tidak bisa
berbeda cerita.

## Cara membuka

Situs statis, tanpa build step dan tanpa permintaan jaringan.

    cd app
    python3 -m http.server 8000

Lalu buka http://127.0.0.1:8000 di peramban desktop atau ponsel. Membuka `app/index.html`
langsung dari berkas juga jalan di sebagian peramban, tetapi modul ES butuh server lokal
supaya semua rute tampil.

## Halaman

Sembilan rute hash, semuanya berisi angka nyata dan minimal satu grafik atau tabel.

- `#/` Beranda: uang aman harian, arus kas 12 bulan, amplop, tagihan, target, siapa belanja berapa
- `#/transaksi` tambah, ubah, hapus transaksi, saring per bulan, ekspor CSV
- `#/anggaran` alur isi amplop dari pemasukan sampai nol
- `#/tagihan` kalender jatuh tempo dan penanda lunas
- `#/target` enam target dengan cincin kemajuan
- `#/laporan` rekap 12 bulan per bulan dan per kategori
- `#/kalkulator` uang aman harian, potong langganan, bagi 50 30 20
- `#/perencana` laju belanja versus rata-rata dan proyeksi akhir bulan
- `#/wawasan` bulan termahal dan terhemat, lima pemicu belanja, tren per kategori

## Penyimpanan

Perubahan disimpan di `localStorage` peramban dengan kunci `dompetkeluarga.v3`.
Tombol "Kosongkan data" tidak ada, tetapi menghapus data situs di peramban mengembalikan
angka awal. Ekspor CSV menghasilkan `dompetkeluarga-transaksi.csv` dan
`dompetkeluarga-anggaran.csv`, keduanya dihitung dari state yang sedang aktif.

## Uang aman harian

Rumusnya ditulis apa adanya di beranda dan bisa dihitung ulang di halaman Kalkulator:

    (pemasukan - terpakai - tagihan belum dibayar - setoran target) / sisa hari

Untuk November 2026: (18.450.000 - 8.912.000 - 1.090.000 - 500.000) / 5 = Rp1.589.600 per hari.
Data November mencakup 1 sampai 26 November saja, dan situs menyebutnya terang-terangan.

## Berkas

- `app/` situs statis: `index.html`, `style.css`, `format.js`, `data.js`, `charts.js`, `views.js`, `app.js`
- `main.ts` entrypoint Node 22 yang menyalin situs, menulis `dossier.json`, dan melayani port sendiri
- `vendor/makefun-frontend.ts` pustaka dossier dari kit, tidak diubah
- `screenshots/` tangkapan layar untuk penilaian

Kompetisi: `best-household-budget-site-20261126-1457`.
