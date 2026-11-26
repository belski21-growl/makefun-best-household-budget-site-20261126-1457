/* format.js — pemformat angka dan tanggal ke gaya Indonesia (Rupiah). */
(function () {
  var rupiah = new Intl.NumberFormat("id-ID", {
    style: "currency", currency: "IDR", maximumFractionDigits: 0
  });
  var pendek = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });

  function fmtRp(n) { return rupiah.format(n); }
  function fmtJt(n) {
    if (Math.abs(n) >= 1000000) return "Rp" + (n / 1000000).toFixed(1).replace(".", ",") + " jt";
    return fmtRp(n);
  }
  function fmtSingkat(n) { return "Rp" + pendek.format(n); }
  function fmtTanggal(iso) {
    var d = new Date(iso + "T00:00:00");
    return d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  window.fmtRp = fmtRp;
  window.fmtJt = fmtJt;
  window.fmtSingkat = fmtSingkat;
  window.fmtTanggal = fmtTanggal;
  window.esc = esc;
})();
