/* charts.js — grafik SVG murni dari data sendiri, tanpa library.
   Donat untuk porsi pengeluaran per kategori, batang untuk perbandingan bulanan. */
(function () {
  function donut(parts, size) {
    size = size || 200;
    var total = parts.reduce(function (s, p) { return s + p.value; }, 0);
    if (total <= 0) return '<p class="muted">Belum ada pengeluaran bulan ini.</p>';
    var cx = size / 2, cy = size / 2, r = size / 2 - 14, inner = r - 26;
    var start = -Math.PI / 2, out = [];
    parts.forEach(function (p) {
      var frac = p.value / total, end = start + frac * Math.PI * 2;
      var x1 = cx + r * Math.cos(start), y1 = cy + r * Math.sin(start);
      var x2 = cx + r * Math.cos(end), y2 = cy + r * Math.sin(end);
      var large = frac > 0.5 ? 1 : 0;
      out.push('<path d="M ' + x1.toFixed(1) + ' ' + y1.toFixed(1) +
        ' A ' + r + ' ' + r + ' 0 ' + large + ' 1 ' + x2.toFixed(1) + ' ' + y2.toFixed(1) +
        ' L ' + (cx + inner * Math.cos(end)).toFixed(1) + ' ' + (cy + inner * Math.sin(end)).toFixed(1) +
        ' A ' + inner + ' ' + inner + ' 0 ' + large + ' 0 ' + (cx + inner * Math.cos(start)).toFixed(1) +
        ' ' + (cy + inner * Math.sin(start)).toFixed(1) + ' Z" fill="' + p.color + '"><title>' +
        esc(p.label) + ': ' + fmtRp(p.value) + '</title></path>');
      start = end;
    });
    out.push('<text x="' + cx + '" y="' + (cy - 4) + '" text-anchor="middle" font-size="15" font-weight="700" fill="#1c1917">Total</text>');
    out.push('<text x="' + cx + '" y="' + (cy + 16) + '" text-anchor="middle" font-size="12" fill="#57534e">' + fmtJt(total) + '</text>');
    return '<svg viewBox="0 0 ' + size + ' ' + size + '" width="' + size + '" height="' + size +
      '" role="img" aria-label="Grafik donat pengeluaran per kategori">' + out.join("") + "</svg>";
  }

  function bars(series, height) {
    height = height || 220;
    var w = 560, padL = 46, padB = 26, padT = 14;
    var max = 0;
    series.forEach(function (s) {
      max = Math.max(max, s.income, s.expense);
    });
    if (max <= 0) return '<p class="muted">Belum ada data bulanan.</p>';
    var n = series.length, slot = (w - padL - 10) / n, bw = Math.min(22, (slot - 14) / 2);
    var y = function (v) { return padT + (height - padT - padB) * (1 - v / max); };
    var out = [];
    out.push('<svg viewBox="0 0 ' + w + ' ' + height + '" width="100%" role="img" aria-label="Grafik batang pemasukan dan pengeluaran enam bulan terakhir">');
    for (var g = 0; g <= 4; g++) {
      var gv = max * g / 4, gy = y(gv);
      out.push('<line x1="' + padL + '" y1="' + gy.toFixed(1) + '" x2="' + (w - 10) + '" y2="' + gy.toFixed(1) +
        '" stroke="#e7e5e4"/><text x="' + (padL - 6) + '" y="' + (gy + 4).toFixed(1) +
        '" text-anchor="end" font-size="10" fill="#a8a29e">' + fmtJt(gv) + '</text>');
    }
    series.forEach(function (s, i) {
      var x = padL + i * slot + (slot - bw * 2 - 6) / 2;
      out.push('<rect x="' + x.toFixed(1) + '" y="' + y(s.income).toFixed(1) + '" width="' + bw +
        '" height="' + (y(0) - y(s.income)).toFixed(1) + '" rx="3" fill="#166534"><title>' + esc(s.month) +
        ' pemasukan ' + fmtRp(s.income) + '</title></rect>');
      out.push('<rect x="' + (x + bw + 6).toFixed(1) + '" y="' + y(s.expense).toFixed(1) + '" width="' + bw +
        '" height="' + (y(0) - y(s.expense)).toFixed(1) + '" rx="3" fill="#d97706"><title>' + esc(s.month) +
        ' pengeluaran ' + fmtRp(s.expense) + '</title></rect>');
      out.push('<text x="' + (padL + i * slot + slot / 2).toFixed(1) + '" y="' + (height - 8) +
        '" text-anchor="middle" font-size="11" fill="#57534e">' + esc(s.month) + '</text>');
    });
    out.push('</svg>');
    return out.join("");
  }

  window.donutChart = donut;
  window.barChart = bars;
})();
