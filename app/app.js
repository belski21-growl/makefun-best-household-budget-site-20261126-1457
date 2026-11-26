/* app.js — router hash, penyimpanan lokal, dan semua interaksi DompetKeluarga.
   Data tinggal di localStorage peramban; tanpa itu, data contoh dari data.js dipakai.
   Semua tombol dan formulir benar-benar mengubah data dan me-render ulang halaman. */
(function () {
  var KEY = "dompetkeluarga-v1";
  var ROUTES = {
    "": "dashboard", "/": "dashboard", "/transaksi": "transaksi",
    "/anggaran": "anggaran", "/tagihan": "tagihan", "/target": "target", "/laporan": "laporan"
  };

  function loadState() {
    try {
      var raw = window.localStorage.getItem(KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.transactions && parsed.categories) return parsed;
      }
    } catch (e) { /* localStorage tidak tersedia: pakai data contoh */ }
    return JSON.parse(JSON.stringify(window.SEED_DATA));
  }
  function saveState() {
    try { window.localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* abaikan */ }
  }
  var state = loadState();

  function currentRoute() {
    var hash = window.location.hash.replace(/^#/, "") || "/";
    return ROUTES[hash] || "dashboard";
  }

  function render() {
    var route = currentRoute();
    var mount = document.getElementById("app");
    mount.innerHTML = window.Views[route](state);
    document.querySelectorAll(".mainnav a").forEach(function (a) {
      a.classList.toggle("active", a.getAttribute("data-route") === route);
    });
    var form = document.getElementById("tx-form");
    if (form) form.addEventListener("submit", onAddTransaction);
    window.scrollTo(0, 0);
  }

  function nextId(prefix) {
    return prefix + "-" + Date.now().toString(36);
  }
  function askNumber(message, current) {
    var raw = window.prompt(message, String(current));
    if (raw === null) return null;
    var n = Math.round(Number(String(raw).replace(/[^0-9]/g, "")));
    return Number.isFinite(n) && n > 0 ? n : null;
  }

  function onAddTransaction(ev) {
    ev.preventDefault();
    var form = ev.target;
    var name = form.name.value.trim();
    var amount = Math.round(Number(form.amount.value));
    var date = form.date.value;
    var category = form.category.value;
    var msg = document.getElementById("tx-msg");
    if (!name || !Number.isFinite(amount) || amount <= 0 || !date) {
      if (msg) msg.textContent = "Isi keterangan, jumlah, dan tanggal dengan benar.";
      return;
    }
    state.transactions.push({ id: nextId("t"), date: date, name: name, category: category, amount: amount });
    saveState();
    render();
    var m2 = document.getElementById("tx-msg");
    if (m2) m2.textContent = "Tersimpan: " + name + " " + fmtRp(amount) + ".";
  }

  document.addEventListener("click", function (ev) {
    var btn = ev.target.closest("[data-action]");
    if (!btn) return;
    var action = btn.getAttribute("data-action");
    var id = btn.getAttribute("data-id");

    if (action === "del-tx") {
      var tx = state.transactions.find(function (t) { return t.id === id; });
      if (tx && window.confirm("Hapus transaksi “" + tx.name + "” (" + fmtRp(tx.amount) + ")?")) {
        state.transactions = state.transactions.filter(function (t) { return t.id !== id; });
        saveState(); render();
      }
    }
    if (action === "edit-tx") {
      var tx2 = state.transactions.find(function (t) { return t.id === id; });
      if (!tx2) return;
      var n = askNumber("Jumlah baru untuk “" + tx2.name + "” (Rp):", tx2.amount);
      if (n !== null) { tx2.amount = n; saveState(); render(); }
    }
    if (action === "edit-budget") {
      var cat = state.categories.find(function (c) { return c.id === id; });
      if (!cat) return;
      var b = askNumber("Anggaran baru untuk “" + cat.name + "” per bulan (Rp):", cat.budget);
      if (b !== null) { cat.budget = b; saveState(); render(); }
    }
    if (action === "pay-bill") {
      var bill = state.bills.find(function (x) { return x.id === id; });
      if (bill && window.confirm("Tandai “" + bill.name + "” (" + fmtRp(bill.amount) + ") sebagai lunas?")) {
        bill.paid = true;
        bill.note = "Dibayar 26 Nov";
        saveState(); render();
      }
    }
    if (action === "add-goal") {
      var goal = state.goals.find(function (g) { return g.id === id; });
      if (!goal) return;
      goal.saved = Math.min(goal.target, goal.saved + 500000);
      saveState(); render();
    }
  });

  window.addEventListener("hashchange", render);
  render();
})();
