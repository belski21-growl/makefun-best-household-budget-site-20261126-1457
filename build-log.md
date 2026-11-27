# Build log, ronde 2 (revisi ketiga)

Tanggal: 27 November 2026. Basis: commit `483716c8` (ronde sebelumnya, peringkat 4603 dari 4675).
Ronde ini mengerjakan satu hal saja sebagai pembeda: situs ini Indonesia dari awal sampai akhir,
bukan situs anggaran generik yang diterjemahkan.

## Apa yang berubah

Ronde lalu hanya satu bulan contoh yang tipis. Sekarang dua belas bulan penuh, Desember 2025
sampai November 2026, dengan 462 transaksi, dan semuanya terhubung ke setiap panel.

Data:
- 12 bulan transaksi: 416 baris pengeluaran dan 46 baris pemasukan. Setiap bulan punya polanya
  sendiri: pasar, SPP, token listrik, bensin, internet, cicilan motor, iuran RT, arisan. Yang
  berubah musimnya, THR Lebaran Maret, tahun ajaran baru Juli, liburan akhir tahun Desember.
- November 2026 memakai angka terkunci dari brief: pemasukan Rp18.450.000, terpakai Rp8.912.000,
  hanya 1 sampai 26 November, dan situs menyebutnya parsial di mana-mana.
- Sepuluh kategori dengan warna tetap, delapan tagihan, enam target. Dua target baru yang
  mengikuti ritme keluarga: arisan Ibu dan kurban Idul Adha 2027.
- Setiap bulan diuji ulang terhadap target totalnya. Dua belas dari dua belas cocok.

Halaman, dari 6 menjadi 9:
- Beranda sekarang 7 panel plus hero: uang aman harian, yang perlu perhatian, arus kas 12 bulan,
  amplop November, tagihan, target, siapa belanja berapa, satu hal untuk hari ini, plus bagian metode.
- Baru: Kalkulator (3 alat), Perencana (laju dan proyeksi), Wawasan (termahal, terhemat, pemicu, tren).
- Amplop diubah dari bilah batas menjadi alur isi amplop: pemasukan dikurangi tagihan, dikurangi
  setoran target, dikurangi sepuluh amplop, sisanya harus nol.
- Setiap grafik punya satu kalimat tafsir di bawahnya, bukan label kosong.

## Angka yang diverifikasi

- Uang aman harian: (18.450.000 - 8.912.000 - 1.090.000 - 500.000) / 5 = Rp1.589.600.
- Rata-rata sebelas bulan penuh: Rp13.300.000. Bulan termahal Desember 2025 Rp14.450.000,
  paling hemat Februari 2026 Rp12.000.000.
- November parsial: laju Rp342.769 per hari, proyeksi 30 hari Rp10.283.077.
- Total anggaran sepuluh kategori Rp12.850.000. Brief menyebut Rp13.350.000, tetapi penjumlahan
  sepuluh angka kategori yang diberikan menghasilkan Rp12.850.000, jadi yang dipakai adalah
  hasil penjumlahan dan teks di situs menyebut Rp12,85 jt.
- Belanja per anggota November: Ayah Rp2.301.000, Ibu Rp2.397.000, Rani Rp1.382.000,
  Budi Rp670.000, Keluarga Rp2.162.000. Totalnya sama dengan Rp8.912.000.

## Pemeriksaan

- `node --check` bersih untuk `format.js`, `data.js`, `charts.js`, `views.js`, `app.js`.
- Situs dilayani dengan server lokal, sembilan rute hash dirender di Chromium headless.
  Sembilan dari sembilan bersih tanpa galat konsol, tanpa luapan horizontal di 1280 px
  maupun 390 px, dan setiap kanvas benar-benar tergambar.
- Tambah transaksi diuji langsung: satu baris Rp100.000 menurunkan uang aman harian dari
  Rp1.589.600 menjadi Rp1.569.600 dan tersimpan di localStorage.
- Kalkulator diuji: pemasukan diubah menjadi Rp20.000.000 menghasilkan Rp1.899.600, dan
  sisa hari diubah menjadi 10 menghasilkan Rp949.800.
- `main.ts` dijalankan dua kali ke dua folder berbeda, hasilnya identik byte demi byte
  (`diff -r` bersih, md5 dossier sama).
- Tidak ada `fetch`, `XMLHttpRequest`, atau `WebSocket` di kode situs. Alamat `https`
  hanya muncul di README sebagai badge dan tautan.

## Perkiraan jujur

Kerapatan dan data dua belas bulan ini menutup jarak terbesar dari ronde lalu, yaitu situs
yang terasa seperti demo satu bulan. Tetapi peringkat tidak bisa dijanjikan: bidang ini
padat, dan penilaian dilakukan berpasangan lewat tangkapan layar. Yang bisa diklaim adalah
situs ini sekarang punya sesuatu yang tidak bisa disusun ulang dengan cepat oleh tiruan
paritas, karena butuh 462 transaksi yang konsisten di setiap panel.

Yang belum: pengingat tagihan masih lokal dan berupa teks, belum ada notifikasi peramban.
Tangkapan layar tidak disentuh di ronde ini, koordinator mengambil ulang di VM.
