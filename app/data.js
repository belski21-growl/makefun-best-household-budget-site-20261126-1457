/* Data contoh DompetKeluarga: satu rumah tangga (Keluarga Hartono, 2 dewasa + 2 anak)
   di bulan November 2026. Semua angka dalam Rupiah. Data ini hanya titik awal:
   pengguna bisa menambah, mengubah, dan menghapus semuanya dari situs. */
window.SEED_DATA = {
  household: "Keluarga Hartono",
  month: "November 2026",
  monthKey: "2026-11",
  categories: [
    { id: "belanja",  name: "Belanja Harian",   color: "#166534", budget: 3500000 },
    { id: "listrik",  name: "Listrik & Air",    color: "#d97706", budget: 900000 },
    { id: "internet", name: "Internet & HP",    color: "#1d4ed8", budget: 650000 },
    { id: "transport",name: "Transport",        color: "#7c3aed", budget: 1200000 },
    { id: "sekolah",  name: "Sekolah Anak",     color: "#db2777", budget: 2500000 },
    { id: "kesehatan",name: "Kesehatan",        color: "#0891b2", budget: 600000 },
    { id: "makan",    name: "Makan di Luar",    color: "#b45309", budget: 800000 },
    { id: "hiburan",  name: "Hiburan",          color: "#4d7c0f", budget: 500000 },
    { id: "cicilan",  name: "Cicilan & Iuran",  color: "#475569", budget: 1800000 },
    { id: "lainnya",  name: "Lainnya",          color: "#a8a29e", budget: 400000 }
  ],
  income: [
    { id: "gaji-ayah",  date: "2026-11-01", name: "Gaji Ayah (kantor)",        amount: 12500000 },
    { id: "gaji-ibu",   date: "2026-11-05", name: "Gaji Ibu (guru honorer)",   amount: 3200000 },
    { id: "freelance",  date: "2026-11-14", name: "Freelance desain Ayah",    amount: 2300000 },
    { id: "jual",       date: "2026-11-20", name: "Jual barang bekas (lemari)", amount: 450000 }
  ],
  transactions: [
    { id: "t01", date: "2026-11-01", name: "Belanja pasar pagi",        category: "belanja",  amount: 285000 },
    { id: "t02", date: "2026-11-02", name: "Token listrik 500 kWh",    category: "listrik",  amount: 512000 },
    { id: "t03", date: "2026-11-03", name: "Bensin motor (2x isi)",    category: "transport",amount: 120000 },
    { id: "t04", date: "2026-11-04", name: "SPP sekolah Rani",         category: "sekolah",  amount: 1250000 },
    { id: "t05", date: "2026-11-05", name: "Paket internet rumah",     category: "internet", amount: 385000 },
    { id: "t06", date: "2026-11-06", name: "Belanja mingguan supermarket", category: "belanja", amount: 642000 },
    { id: "t07", date: "2026-11-07", name: "Makan malam keluarga",     category: "makan",    amount: 214000 },
    { id: "t08", date: "2026-11-09", name: "Les matematika Budi",      category: "sekolah",  amount: 450000 },
    { id: "t09", date: "2026-11-10", name: "Cicilan motor",            category: "cicilan",  amount: 1450000 },
    { id: "t10", date: "2026-11-11", name: "Pulsa & kuota 2 HP",       category: "internet", amount: 150000 },
    { id: "t11", date: "2026-11-12", name: "Belanja pasar + sayur",    category: "belanja",  amount: 312000 },
    { id: "t12", date: "2026-11-13", name: "Servis motor berkala",     category: "transport",amount: 285000 },
    { id: "t13", date: "2026-11-15", name: "Obat & vitamin anak",      category: "kesehatan",amount: 178000 },
    { id: "t14", date: "2026-11-16", name: "Nonton bioskop keluarga",  category: "hiburan",  amount: 240000 },
    { id: "t15", date: "2026-11-17", name: "Belanja bulanan (beras, minyak)", category: "belanja", amount: 890000 },
    { id: "t16", date: "2026-11-18", name: "Tagihan air PDAM",         category: "listrik",  amount: 186000 },
    { id: "t17", date: "2026-11-19", name: "Ongkir & parkir",          category: "transport",amount: 96000 },
    { id: "t18", date: "2026-11-20", name: "Buku & alat tulis Rani",   category: "sekolah",  amount: 132000 },
    { id: "t19", date: "2026-11-21", name: "Makan siang di luar",      category: "makan",    amount: 168000 },
    { id: "t20", date: "2026-11-22", name: "Iuran RT & keamanan",      category: "cicilan",  amount: 75000 },
    { id: "t21", date: "2026-11-23", name: "Belanja pasar pagi",        category: "belanja",  amount: 268000 },
    { id: "t22", date: "2026-11-24", name: "Langganan streaming",      category: "hiburan",  amount: 54000 },
    { id: "t23", date: "2026-11-25", name: "Bensin mobil",             category: "transport",amount: 350000 },
    { id: "t24", date: "2026-11-26", name: "Periksa gigi Budi",        category: "kesehatan",amount: 220000 }
  ],
  bills: [
    { id: "b01", name: "Listrik PLN (pascabayar)", amount: 512000, due: 20, paid: true,  note: "Dibayar 2 Nov" },
    { id: "b02", name: "Air PDAM",                amount: 186000, due: 18, paid: true,  note: "Dibayar 18 Nov" },
    { id: "b03", name: "Internet rumah 50 Mbps",  amount: 385000, due: 5,  paid: true,  note: "Dibayar 5 Nov" },
    { id: "b04", name: "Cicilan motor",           amount: 1450000,due: 10, paid: true,  note: "Dibayar 10 Nov" },
    { id: "b05", name: "SPP sekolah Rani",        amount: 1250000,due: 4,  paid: true,  note: "Dibayar 4 Nov" },
    { id: "b06", name: "SPP sekolah Budi",        amount: 950000, due: 28, paid: false, note: "Jatuh tempo 28 Nov" },
    { id: "b07", name: "BPJS Kesehatan keluarga", amount: 140000, due: 30, paid: false, note: "Jatuh tempo 30 Nov" },
    { id: "b08", name: "Iuran RT & keamanan",     amount: 75000,  due: 22, paid: true,  note: "Dibayar 22 Nov" }
  ],
  goals: [
    { id: "g01", name: "Dana darurat 3 bulan",   target: 15000000, saved: 9800000, note: "65% — tambah Rp500 rb/bulan" },
    { id: "g02", name: "Liburan keluarga ke Jogja", target: 6000000, saved: 3250000, note: "54% — berangkat Juni 2027" },
    { id: "g03", name: "Laptop baru untuk Rani", target: 8500000, saved: 2100000, note: "25% — butuh sebelum semester baru" },
    { id: "g04", name: "Renovasi dapur",         target: 12000000, saved: 1500000, note: "13% — target akhir 2027" }
  ],
  monthly: [
    { month: "Jun 26", income: 16200000, expense: 12850000 },
    { month: "Jul 26", income: 17100000, expense: 13920000 },
    { month: "Agu 26", income: 15800000, expense: 12400000 },
    { month: "Sep 26", income: 17950000, expense: 14280000 },
    { month: "Okt 26", income: 16600000, expense: 13150000 },
    { month: "Nov 26", income: 18450000, expense: 8912000 }
  ]
};
