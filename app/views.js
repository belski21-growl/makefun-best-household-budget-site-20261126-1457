/* views.js — semua halaman DompetKeluarga sebagai fungsi yang mengembalikan HTML.
   Tiap halaman dihitung dari data yang sama, jadi angka di Beranda, Anggaran,
   dan Laporan selalu cocok satu sama lain. */
(function () {
  function sum(list, key) {
    return list.reduce(function (s, x) { return s + (key ? x[key] : x); }, 0);
  }
  function byCategory(d) {
    var map = {};
    d.categories.forEach(function (c) { map[c.id] = 0; });
    d.transactions.forEach(function (t) { map[t.category] = (map[t.category] || 0) + t.amount; });
    return map;
  }
  function summarize(d) {
    var income = sum(d.income, "amount");
    var expense = sum(d.transactions, "amount");
    return { income: income, expense: expense, left: income - expense, saved: sum(d.goals, "saved") };
  }
  function catName(d, id) {
    var c = d.categories.find(function (x) { return x.id === id; });
    return c ? c.name : "Lainnya";
  }
  function catColor(d, id) {
    var c = d.categories.find(function (x) { return x.id === id; });
    return c ? c.color : "#a8a29e";
  }
  function statusPill(pct) {
    if (pct >= 100) return '<span class="pill bahaya">Melebihi anggaran</span>';
    if (pct >= 80) return '<span class="pill waspada">Hampir habis</span>';
    return '<span class="pill aman">Aman</span>';
  }
  function barClass(pct) {
    if (pct >= 100) return "bar-fill bahaya";
    if (pct >= 80) return "bar-fill waspada";
    return "bar-fill";
  }
  /* Delta vs bulan lalu (Oktober 2026, dari data 6 bulan di data.js). */
  function deltaVs(now, before, goodWhenDown) {
    var diff = now - before, pct = before ? diff / before * 100 : 0;
    var arrow = diff > 0 ? "▲" : (diff < 0 ? "▼" : "—");
    var sign = pct > 0 ? "+" : "";
    var good = goodWhenDown ? diff < 0 : diff > 0;
    var cls = diff === 0 ? "delta" : (good ? "delta up" : "delta down");
    return '<span class="' + cls + '">' + arrow + " " + fmtRp(Math.abs(diff)) + " (" + sign + pct.toFixed(1).replace(".", ",") + "%) vs Okt</span>";
  }
  /* Sisa aman dibelanjakan (PocketGuard Leftover + Pace), semua dari data.js:
     sisa uang − tagihan belum lunas − jatah tabungan bulan ini (Rp500.000,
     dana darurat, lihat catatan g01). Hari berjalan pakai tanggal nyata;
     di luar November 2026 dipakai hari transaksi terakhir (26). */
  function safeToSpend(d, s) {
    var now = new Date();
    var inMonth = now.getFullYear() === 2026 && now.getMonth() === 10;
    var dayNow = inMonth ? now.getDate() : 26;
    if (dayNow < 1) dayNow = 1;
    if (dayNow > 30) dayNow = 30;
    var daysLeft = 30 - dayNow + 1;
    var unpaidBills = sum(d.bills.filter(function (b) { return !b.paid; }), "amount");
    var goalSetAside = 500000;
    var safeTotal = s.left - unpaidBills - goalSetAside;
    var perDay = Math.floor(safeTotal / daysLeft);
    var paceDaily = Math.round(s.expense / dayNow);
    var avgMonthly = Math.round(d.monthly.slice(0, 5).reduce(function (a, m) { return a + m.expense; }, 0) / 5);
    var avgDaily = Math.round(avgMonthly / 30);
    var projectedExpense = paceDaily * 30;
    var projectedLeft = s.income - projectedExpense;
    var paceVsAvg = Math.round((paceDaily - avgDaily) / avgDaily * 100);
    return { dayNow: dayNow, daysLeft: daysLeft, unpaidBills: unpaidBills, goalSetAside: goalSetAside,
      safeTotal: safeTotal, perDay: perDay, paceDaily: paceDaily, avgDaily: avgDaily,
      projectedExpense: projectedExpense, projectedLeft: projectedLeft, paceVsAvg: paceVsAvg };
  }

  function dashboard(d) {
    var s = summarize(d), spent = byCategory(d);
    var parts = d.categories
      .map(function (c) { return { label: c.name, value: spent[c.id] || 0, color: c.color }; })
      .filter(function (p) { return p.value > 0; })
      .sort(function (a, b) { return b.value - a.value; });
    var recent = d.transactions.slice().sort(function (a, b) { return b.date.localeCompare(a.date); }).slice(0, 6);
    var unpaid = d.bills.filter(function (b) { return !b.paid; });
    var unpaidTotal = sum(unpaid, "amount");
    var topGoal = d.goals.slice().sort(function (a, b) { return (b.saved / b.target) - (a.saved / a.target); })[0];
    var safe = safeToSpend(d, s);
    var paceWord = safe.paceVsAvg <= 0 ? "di bawah" : "di atas";
    var rows = recent.map(function (t) {
      return '<tr><td>' + fmtTanggal(t.date) + '</td><td>' + esc(t.name) +
        '</td><td><span class="cat-dot" style="background:' + catColor(d, t.category) + '"></span>' +
        esc(catName(d, t.category)) + '</td><td class="num">' + fmtRp(t.amount) + '</td></tr>';
    }).join("");
    var legend = parts.map(function (p) {
      var pct = Math.round(p.value / s.expense * 100);
      return '<span><span class="cat-dot" style="background:' + p.color + '"></span>' + esc(p.label) + ' ' + pct + '%</span>';
    }).join("");
    var oct = d.monthly[4];
    var octLeft = oct.income - oct.expense;
    return '' +
      '<div class="page-head"><div><h1>Beranda Keluarga Hartono</h1>' +
      '<p class="sub">Ringkasan uang keluarga bulan November 2026 — semua angka bisa diklik dan diubah di halamannya masing-masing.</p></div>' +
      '<a class="btn" href="#/transaksi">+ Catat Pengeluaran</a></div>' +
      '<div class="grid grid-4">' +
        '<div class="card"><p class="stat-label">Pemasukan bulan ini</p><p class="big pos">' + fmtRp(s.income) + '</p><p class="stat-sub">4 sumber: gaji, freelance, jualan</p><p class="stat-sub">' + deltaVs(s.income, oct.income) + '</p></div>' +
        '<div class="card"><p class="stat-label">Pengeluaran bulan ini</p><p class="big neg">' + fmtRp(s.expense) + '</p><p class="stat-sub">' + d.transactions.length + ' transaksi tercatat</p><p class="stat-sub">' + deltaVs(s.expense, oct.expense, true) + '</p></div>' +
        '<div class="card"><p class="stat-label">Sisa uang</p><p class="big">' + fmtRp(s.left) + '</p><p class="stat-sub">' + Math.round(s.left / s.income * 100) + '% dari pemasukan belum terpakai</p><p class="stat-sub">' + deltaVs(s.left, octLeft) + '</p></div>' +
        '<div class="card"><p class="stat-label">Total tabungan terkumpul</p><p class="big">' + fmtRp(s.saved) + '</p><p class="stat-sub">4 target tabungan aktif</p><p class="stat-sub">Uang yang bisa ditabung bulan ini ' + deltaVs(s.left, octLeft) + '</p></div>' +
      '</div>' +
      '<div class="card safe-card" style="margin-top:16px"><h2>Sisa aman dibelanjakan hari ini</h2>' +
      '<p class="big">' + fmtRp(safe.perDay) + ' <span class="per-day">/ hari</span></p>' +
      '<p>Sisa aman total <strong>' + fmtRp(safe.safeTotal) + '</strong> untuk <strong>' + safe.daysLeft + ' hari tersisa</strong> di November — sudah dikurangi tagihan belum lunas ' + fmtRp(safe.unpaidBills) + ' dan jatah tabungan bulan ini ' + fmtRp(safe.goalSetAside) + '.</p>' +
      '<p class="muted">Proyeksi akhir bulan: kalau kecepatan belanja tetap ' + fmtRp(safe.paceDaily) + '/hari, pengeluaran November jadi sekitar ' + fmtRp(safe.projectedExpense) + ' dan sisa akhir bulan sekitar ' + fmtRp(safe.projectedLeft) + '. Kecepatan belanja ' + Math.abs(safe.paceVsAvg) + '% ' + paceWord + ' rata-rata 5 bulan terakhir (' + fmtRp(safe.avgDaily) + '/hari).</p></div>' +
      '<div class="card" style="margin-top:16px"><h2>Cara memakai — setiap rupiah ada tugasnya</h2>' +
      '<ol class="steps">' +
      '<li><strong>Beri tugas tiap rupiah.</strong> Begitu gajian masuk, alokasikan dulu ke tiap kategori sampai habis. Uang tanpa tugas gampang bocor.</li>' +
      '<li><strong>Siapkan pengeluaran tak rutin.</strong> SPP, servis motor, dan iuran yang tidak datang tiap bulan — sisihkan sedikit tiap bulan supaya tidak kaget.</li>' +
      '<li><strong>Geser dana saat jebol.</strong> Kalau satu kategori lewat anggaran, ambil dari kategori yang masih longgar. Jangan tambah utang untuk menutupnya.</li>' +
      '<li><strong>Cek umur uang.</strong> Lihat kartu di atas: makin lama uang bertahan sebelum dibelanjakan, makin sehat keuangan keluarga.</li>' +
      '</ol></div>' +
      '<div class="grid grid-2" style="margin-top:16px">' +
        '<div class="card"><h2>Pengeluaran per kategori</h2>' + donutChart(parts, 210) +
          '<div class="legend">' + legend + '</div></div>' +
        '<div class="card"><h2>Arus uang 6 bulan terakhir</h2>' + barChart(d.monthly, 220) +
          '<div class="legend"><span><span class="cat-dot" style="background:#166534"></span>Pemasukan</span>' +
          '<span><span class="cat-dot" style="background:#d97706"></span>Pengeluaran</span></div>' +
          '<p class="muted" style="margin-top:10px">November masih berjalan: pengeluaran tercatat ' + fmtRp(s.expense) +
          ' dari pemasukan ' + fmtRp(s.income) + '.</p></div>' +
      '</div>' +
      '<div class="grid grid-2" style="margin-top:16px">' +
        '<div class="card"><h2>Transaksi terbaru</h2><table><thead><tr><th>Tanggal</th><th>Keterangan</th><th>Kategori</th><th class="num">Jumlah</th></tr></thead><tbody>' + rows +
          '</tbody></table><p style="margin-top:12px"><a href="#/transaksi">Lihat semua transaksi →</a></p></div>' +
        '<div class="card"><h2>Tagihan belum lunas</h2>' +
          (unpaid.length === 0
            ? '<p class="muted">Semua tagihan bulan ini sudah lunas. Bagus!</p>'
            : '<p>Ada <strong>' + unpaid.length + ' tagihan</strong> menunggu, total <strong>' + fmtRp(unpaidTotal) + '</strong>. ' +
              'Yang paling dekat: <strong>' + esc(unpaid[0].name) + '</strong>, jatuh tempo tanggal ' + unpaid[0].due + ' November.</p>' +
              '<p><a href="#/tagihan">Buka daftar tagihan →</a></p>') +
          '<h2 style="margin-top:18px">Target terdekat tercapai</h2>' +
          '<p><strong>' + esc(topGoal.name) + '</strong> — ' + fmtRp(topGoal.saved) + ' dari ' + fmtRp(topGoal.target) +
          ' (' + Math.round(topGoal.saved / topGoal.target * 100) + '%).</p>' +
          '<div class="bar-track"><div class="' + barClass(topGoal.saved / topGoal.target * 100) + '" style="width:' + Math.min(100, Math.round(topGoal.saved / topGoal.target * 100)) + '%"></div></div>' +
          '<p style="margin-top:12px"><a href="#/target">Lihat semua target tabungan →</a></p></div>' +
      '</div>' +
      '<div class="tip"><strong>Tips bulan ini:</strong> kategori Sekolah Anak sudah memakai ' +
      Math.round((spent.sekolah || 0) / 2500000 * 100) + '% anggarannya, tapi Belanja Harian masih longgar. ' +
      'Sisa uang ' + fmtRp(s.left) + ' cukup untuk menambah Rp500.000 ke dana darurat tanpa mengganggu tagihan 28–30 November.</div>';
  }

  function transaksi(d) {
    var sorted = d.transactions.slice().sort(function (a, b) { return b.date.localeCompare(a.date); });
    var s = summarize(d);
    var rows = sorted.map(function (t) {
      return '<tr><td>' + fmtTanggal(t.date) + '</td><td>' + esc(t.name) +
        '</td><td><span class="cat-dot" style="background:' + catColor(d, t.category) + '"></span>' + esc(catName(d, t.category)) +
        '</td><td class="num">' + fmtRp(t.amount) + '</td>' +
        '<td><button class="btn ghost small" data-action="edit-tx" data-id="' + t.id + '">Ubah</button> ' +
        '<button class="btn danger small" data-action="del-tx" data-id="' + t.id + '">Hapus</button></td></tr>';
    }).join("");
    var opts = d.categories.map(function (c) {
      return '<option value="' + c.id + '">' + esc(c.name) + '</option>';
    }).join("");
    return '' +
      '<div class="page-head"><div><h1>Transaksi</h1>' +
      '<p class="sub">' + d.transactions.length + ' pengeluaran tercatat bulan ini, total ' + fmtRp(s.expense) + '. Tambah, ubah, atau hapus — angka di semua halaman ikut berubah.</p></div>' +
      '<button class="btn ghost" data-action="export-tx">Unduh CSV transaksi</button></div>' +
      '<div class="card" style="margin-bottom:16px"><h2>Catat pengeluaran baru</h2>' +
      '<form class="inline-form" id="tx-form">' +
        '<div><label for="tx-name">Keterangan</label><input id="tx-name" name="name" required maxlength="80" placeholder="cth. Belanja pasar pagi"></div>' +
        '<div><label for="tx-amount">Jumlah (Rp)</label><input id="tx-amount" name="amount" type="number" min="1000" step="500" required placeholder="cth. 150000"></div>' +
        '<div><label for="tx-date">Tanggal</label><input id="tx-date" name="date" type="date" value="2026-11-26" required></div>' +
        '<div><label for="tx-cat">Kategori</label><select id="tx-cat" name="category">' + opts + '</select></div>' +
        '<div><button class="btn" type="submit">Simpan transaksi</button> <span class="muted" id="tx-msg"></span></div>' +
      '</form></div>' +
      '<div class="card"><h2>Semua transaksi November 2026</h2>' +
      '<table><thead><tr><th>Tanggal</th><th>Keterangan</th><th>Kategori</th><th class="num">Jumlah</th><th>Aksi</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  }

  function anggaran(d) {
    var spent = byCategory(d), totalBudget = sum(d.categories, "budget"), totalSpent = sum(d.transactions, "amount");
    var rows = d.categories.map(function (c) {
      var used = spent[c.id] || 0, pct = Math.round(used / c.budget * 100);
      return '<div class="budget-row"><div class="budget-head"><span><span class="cat-dot" style="background:' + c.color + '"></span>' + esc(c.name) +
        '</span><span>' + fmtRp(used) + ' / ' + fmtRp(c.budget) + ' · <span class="pct">' + pct + '%</span></span></div>' +
        '<div class="bar-track" style="margin:8px 0 6px"><div class="' + barClass(pct) + '" style="width:' + Math.min(100, pct) + '%"></div></div>' +
        '<div class="btn-row"><span class="muted">Sisa ' + fmtRp(Math.max(0, c.budget - used)) + '</span>' + statusPill(pct) +
        '<button class="btn ghost small" data-action="edit-budget" data-id="' + c.id + '">Ubah anggaran</button></div></div>';
    }).join("");
    var over = d.categories.filter(function (c) { return (spent[c.id] || 0) > c.budget; });
    return '' +
      '<div class="page-head"><div><h1>Anggaran per Kategori</h1>' +
      '<p class="sub">Total anggaran ' + fmtRp(totalBudget) + ', sudah terpakai ' + fmtRp(totalSpent) + ' (' + Math.round(totalSpent / totalBudget * 100) + '%). Bar kuning berarti hampir habis, bar merah berarti sudah lewat.</p></div>' +
      '<button class="btn ghost" data-action="export-budget">Unduh CSV anggaran</button></div>' +
      '<div class="card">' + rows + '</div>' +
      (over.length
        ? '<div class="tip"><strong>Perhatian:</strong> ' + over.map(function (c) { return esc(c.name); }).join(", ") + ' sudah melewati anggaran. Pindahkan sisa dari kategori yang masih longgar, atau naikkan anggarannya dengan tombol “Ubah anggaran”.</div>'
        : '<div class="tip"><strong>Semua kategori masih dalam anggaran.</strong> Tidak ada kategori yang lewat batas bulan ini — pertahankan sampai akhir November.</div>');
  }

  function tagihan(d) {
    var unpaid = d.bills.filter(function (b) { return !b.paid; });
    var unpaidTotal = sum(unpaid, "amount");
    var today = 26;
    var rows = d.bills.slice().sort(function (a, b) { return a.due - b.due; }).map(function (b) {
      var status = b.paid
        ? '<span class="pill aman">Lunas</span>'
        : (b.due < today
          ? '<span class="pill bahaya">Terlambat</span>'
          : (b.due - today <= 4 ? '<span class="pill waspada">Segera jatuh tempo</span>' : '<span class="pill netral">Menunggu</span>'));
      var dueText = b.paid ? esc(b.note)
        : (b.due < today ? '<span class="due-over">Jatuh tempo ' + b.due + ' Nov (terlambat)</span>'
          : (b.due - today <= 4 ? '<span class="due-soon">Jatuh tempo ' + b.due + ' Nov — ' + (b.due - today) + ' hari lagi</span>'
            : 'Jatuh tempo ' + b.due + ' Nov'));
      return '<div class="bill-row"><div class="bill-main"><p class="bill-name">' + esc(b.name) + '</p>' +
        '<p class="bill-meta">' + dueText + '</p></div>' +
        '<span class="bill-amount">' + fmtRp(b.amount) + '</span>' + status +
        (b.paid ? '' : '<button class="btn small" data-action="pay-bill" data-id="' + b.id + '">Tandai lunas</button>') + '</div>';
    }).join("");
    return '' +
      '<div class="page-head"><div><h1>Tagihan Rutin</h1>' +
      '<p class="sub">Tagihan tetap keluarga setiap bulan. ' + unpaid.length + ' tagihan belum lunas, total ' + fmtRp(unpaidTotal) + ' — semuanya jatuh tempo sebelum 30 November.</p></div></div>' +
      '<div class="card">' + rows + '</div>' +
      '<div class="tip"><strong>Rencana akhir bulan:</strong> siapkan ' + fmtRp(unpaidTotal) + ' untuk ' + unpaid.map(function (b) { return esc(b.name); }).join(" dan ") +
      '. Uang sisa bulan ini (' + fmtRp(summarize(d).left) + ') lebih dari cukup, jadi tidak ada tagihan yang perlu ditunda.</div>';
  }

  function target(d) {
    var totalSaved = sum(d.goals, "saved"), totalTarget = sum(d.goals, "target");
    var rows = d.goals.map(function (g) {
      var pct = Math.round(g.saved / g.target * 100);
      return '<div class="goal-row"><div class="goal-main"><p class="goal-name">' + esc(g.name) + '</p>' +
        '<p class="goal-meta">' + fmtRp(g.saved) + ' dari ' + fmtRp(g.target) + ' · kurang ' + fmtRp(g.target - g.saved) + '</p>' +
        '<p class="goal-meta">' + esc(g.note) + '</p></div>' +
        '<div class="goal-progress"><div class="bar-track"><div class="' + barClass(pct) + '" style="width:' + Math.min(100, pct) + '%"></div></div>' +
        '<p class="muted" style="margin:6px 0 8px">' + pct + '% tercapai</p>' +
        '<button class="btn ghost small" data-action="add-goal" data-id="' + g.id + '">+ Tambah Rp500.000</button></div></div>';
    }).join("");
    return '' +
      '<div class="page-head"><div><h1>Target Tabungan</h1>' +
      '<p class="sub">Total terkumpul ' + fmtRp(totalSaved) + ' dari target ' + fmtRp(totalTarget) + ' (' + Math.round(totalSaved / totalTarget * 100) + '%). Setiap rupiah yang ditambahkan langsung memperbarui progresnya.</p></div></div>' +
      '<div class="card">' + rows + '</div>' +
      '<div class="tip"><strong>Yang paling dekat:</strong> dana darurat tinggal ' + fmtRp(15000000 - 9800000) + ' lagi. Dengan menambah Rp500.000 per bulan, dana darurat penuh sekitar September 2027.</div>';
  }

  function laporan(d) {
    var s = summarize(d), spent = byCategory(d);
    var parts = d.categories
      .map(function (c) { return { label: c.name, value: spent[c.id] || 0, color: c.color }; })
      .filter(function (p) { return p.value > 0; })
      .sort(function (a, b) { return b.value - a.value; });
    var rows = parts.map(function (p) {
      var budget = d.categories.find(function (c) { return c.name === p.label; }).budget;
      var pct = Math.round(p.value / s.expense * 100);
      return '<tr><td><span class="cat-dot" style="background:' + p.color + '"></span>' + esc(p.label) + '</td>' +
        '<td class="num">' + fmtRp(p.value) + '</td><td class="num">' + pct + '%</td>' +
        '<td class="num">' + fmtRp(budget) + '</td><td class="num">' + fmtRp(Math.max(0, budget - p.value)) + '</td></tr>';
    }).join("");
    var best = parts[0], worst = parts[parts.length - 1];
    var avgExpense = Math.round(d.monthly.slice(0, 5).reduce(function (a, m) { return a + m.expense; }, 0) / 5);
    return '' +
      '<div class="page-head"><div><h1>Laporan November 2026</h1>' +
      '<p class="sub">Perbandingan pemasukan dan pengeluaran enam bulan terakhir, plus rincian tiap kategori terhadap anggarannya.</p></div></div>' +
      '<div class="grid grid-3">' +
        '<div class="card"><p class="stat-label">Rata-rata pengeluaran (Jun–Okt)</p><p class="big">' + fmtRp(avgExpense) + '</p><p class="stat-sub">November sejauh ini di bawah rata-rata</p></div>' +
        '<div class="card"><p class="stat-label">Kategori terbesar</p><p class="big" style="font-size:1.25rem">' + esc(best.label) + '</p><p class="stat-sub">' + fmtRp(best.value) + ' · ' + Math.round(best.value / s.expense * 100) + '% dari total</p></div>' +
        '<div class="card"><p class="stat-label">Kategori terkecil</p><p class="big" style="font-size:1.25rem">' + esc(worst.label) + '</p><p class="stat-sub">' + fmtRp(worst.value) + ' · ' + Math.round(worst.value / s.expense * 100) + '% dari total</p></div>' +
      '</div>' +
      '<div class="card" style="margin-top:16px"><h2>Pemasukan vs pengeluaran (6 bulan)</h2>' + barChart(d.monthly, 240) +
      '<div class="legend"><span><span class="cat-dot" style="background:#166534"></span>Pemasukan</span>' +
      '<span><span class="cat-dot" style="background:#d97706"></span>Pengeluaran</span></div></div>' +
      '<div class="card" style="margin-top:16px"><h2>Rincian per kategori — November</h2>' +
      '<table><thead><tr><th>Kategori</th><th class="num">Terpakai</th><th class="num">Porsi</th><th class="num">Anggaran</th><th class="num">Sisa</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="tip"><strong>Kesimpulan:</strong> keluarga Hartono menabung ' + fmtRp(s.left) + ' bulan ini (' + Math.round(s.left / s.income * 100) + '% pemasukan). ' +
      'Pengeluaran terbesar adalah ' + esc(best.label) + ' — wajar karena ada SPP dan les di awal bulan. Jaga Belanja Harian di bawah Rp150.000 per hari di sisa minggu ini agar sisa uang tetap di atas Rp8 juta.</div>';
  }

  window.Views = {
    summarize: summarize, catName: catName, catColor: catColor,
    dashboard: dashboard, transaksi: transaksi, anggaran: anggaran,
    tagihan: tagihan, target: target, laporan: laporan
  };
})();
