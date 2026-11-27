// app.js - router, penyimpanan lokal, dan semua interaksi.
// Tidak ada permintaan jaringan: seluruh data tinggal di localStorage.

import {
  KATEGORI, PERIODE, KELUARGA, PEMASUKAN_NOVEMBER, PENGELUARAN_NOVEMBER,
  PENGELUARAN_LAMPAU, PEMASUKAN_LAMPAU, TAGIHAN_AWAL, TARGET_AWAL,
  ALOKASI_TARGET_BULANAN,
} from "./data.js";
import { rp, esc, angkaDari, labelBulan } from "./format.js";
import {
  renderBeranda, renderTransaksi, renderAnggaran, renderTagihan, renderTarget,
  renderLaporan, renderKalkulator, renderPerencana, renderWawasan,
} from "./views.js";
import { grafikArus, grafikBatangKategori, grafikDonat, grafikArea, cincin, bilahBertumpuk } from "./charts.js";

const KUNCI_SIMPAN = "dompetkeluarga.v3";
const KUNCI_FILTER = "dompetkeluarga.filter";

// ---------------------------------------------------------------- state

let idSeq = 1;
const idBaru = (awalan) => `${awalan}-${Date.now().toString(36)}-${(idSeq++).toString(36)}`;

function transaksiDariData() {
  const daftar = [];
  for (const [tanggal, nama, kategori, jumlah, anggota] of PENGELUARAN_NOVEMBER) {
    daftar.push({ id: idBaru("t"), tanggal, nama, kategori, jumlah, anggota: anggota || "Keluarga", jenis: "keluar" });
  }
  for (const [tanggal, nama, jumlah, anggota] of PEMASUKAN_NOVEMBER) {
    daftar.push({ id: idBaru("t"), tanggal, nama, kategori: "lainnya", jumlah, anggota: anggota || "Keluarga", jenis: "masuk" });
  }
  for (const [tanggal, nama, kategori, jumlah, anggota] of PENGELUARAN_LAMPAU) {
    daftar.push({ id: idBaru("t"), tanggal, nama, kategori, jumlah, anggota: anggota || "Keluarga", jenis: "keluar" });
  }
  for (const [tanggal, nama, jumlah, anggota] of PEMASUKAN_LAMPAU) {
    daftar.push({ id: idBaru("t"), tanggal, nama, kategori: "lainnya", jumlah, anggota: anggota || "Keluarga", jenis: "masuk" });
  }
  return daftar;
}

function stateAwal() {
  return {
    transaksi: transaksiDariData(),
    kategori: KATEGORI.map((k) => ({ ...k })),
    tagihan: TAGIHAN_AWAL.map((b) => ({ ...b })),
    target: TARGET_AWAL.map((g) => ({ ...g })),
    alokasiTarget: ALOKASI_TARGET_BULANAN,
  };
}

let state = stateAwal();
let filter = { bulan: PERIODE.kunci, jenis: "semua", cari: "" };
let rute = "#/";

// ---------------------------------------------------------------- simpan

function muat() {
  try {
    const mentah = localStorage.getItem(KUNCI_SIMPAN);
    if (!mentah) return false;
    const isi = JSON.parse(mentah);
    if (!isi || !Array.isArray(isi.transaksi) || !isi.transaksi.length) return false;
    state = {
      transaksi: isi.transaksi,
      kategori: Array.isArray(isi.kategori) && isi.kategori.length ? isi.kategori : KATEGORI.map((k) => ({ ...k })),
      tagihan: Array.isArray(isi.tagihan) ? isi.tagihan : TAGIHAN_AWAL.map((b) => ({ ...b })),
      target: Array.isArray(isi.target) ? isi.target : TARGET_AWAL.map((g) => ({ ...g })),
      alokasiTarget: Number.isFinite(isi.alokasiTarget) ? isi.alokasiTarget : ALOKASI_TARGET_BULANAN,
    };
    return true;
  } catch (e) {
    return false;
  }
}

function simpan() {
  try {
    localStorage.setItem(KUNCI_SIMPAN, JSON.stringify(state));
    return true;
  } catch (e) {
    return false;
  }
}

function muatFilter() {
  try {
    const mentah = localStorage.getItem(KUNCI_FILTER);
    if (!mentah) return;
    const isi = JSON.parse(mentah);
    if (isi && typeof isi === "object") filter = { ...filter, ...isi };
  } catch (e) { /* pakai bawaan */ }
}

function simpanFilter() {
  try { localStorage.setItem(KUNCI_FILTER, JSON.stringify(filter)); } catch (e) { /* abaikan */ }
}

// ---------------------------------------------------------------- toast

let jamToast = null;
function pesan(teks) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = teks;
  el.classList.add("tampil");
  clearTimeout(jamToast);
  jamToast = setTimeout(() => el.classList.remove("tampil"), 2400);
}

// ---------------------------------------------------------------- rute

const RUTE = {
  "#/": { judul: "Beranda", render: (s) => renderBeranda(s) },
  "#/transaksi": { judul: "Transaksi", render: (s) => renderTransaksi(s, filter) },
  "#/anggaran": { judul: "Anggaran", render: (s) => renderAnggaran(s) },
  "#/tagihan": { judul: "Tagihan", render: (s) => renderTagihan(s) },
  "#/target": { judul: "Target", render: (s) => renderTarget(s) },
  "#/laporan": { judul: "Laporan", render: (s) => renderLaporan(s) },
  "#/kalkulator": { judul: "Kalkulator", render: (s) => renderKalkulator(s) },
  "#/perencana": { judul: "Perencana", render: (s) => renderPerencana(s) },
  "#/wawasan": { judul: "Wawasan", render: (s) => renderWawasan(s) },
};

function ruteSekarang() {
  const h = location.hash || "#/";
  const bersih = h.split("?")[0];
  return RUTE[bersih] ? bersih : "#/";
}

function tandaiNav(aktif) {
  document.querySelectorAll(".site-nav a").forEach((a) => {
    if (a.getAttribute("href") === aktif) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
}

function gambar() {
  rute = ruteSekarang();
  const isi = RUTE[rute];
  const wadah = document.getElementById("view");
  if (!wadah) return;
  wadah.innerHTML = isi.render(state);
  document.title = `${isi.judul} · DompetKeluarga`;
  tandaiNav(rute);
  pasangGrafik();
  if (rute === "#/kalkulator") pasangKalkulator();
  if (rute === "#/wawasan") pasangWawasan();
  if (rute === "#/transaksi") pasangFilter();
  if (rute === "#/anggaran") pasangAnggaranForm();
  if (rute === "#/target") pasangCincin();
}

// ---------------------------------------------------------------- grafik

function bacaData(id) {
  const el = document.getElementById(id);
  if (!el) return null;
  try { return JSON.parse(el.textContent); } catch (e) { return null; }
}

function pasangGrafik() {
  const d = bacaData("data-beranda");
  if (d) {
    grafikArus(document.getElementById("ch-arus"), {
      labels: d.labels,
      batang: [
        { nilai: d.masuk, warna: "#166534", nama: "Masuk" },
        { nilai: d.keluar, warna: "#b45309", nama: "Keluar" },
      ],
      garis: { nilai: d.surplus, warna: "#0e3b2a", nama: "Surplus" },
      format: (n) => (n >= 1000000 ? `${Math.round(n / 1000000)} jt` : `${Math.round(n / 1000)} rb`),
      tandaIndeks: d.indeksNov,
    });
    grafikBatangKategori(document.getElementById("ch-kategori"), {
      item: d.kategori, format: (n) => (n >= 1000000 ? `${(n / 1000000).toFixed(1).replace(".", ",")} jt` : `${Math.round(n / 1000)} rb`),
    });
    grafikDonat(document.getElementById("ch-anggota"), {
      bagian: d.anggota,
      tengah: { nilai: `${Math.round(d.totalAnggota / 1000000 * 10) / 10}`.replace(".", ",") + " jt", label: "total" },
      format: (n) => `${Math.round(n / 1000)} rb`,
    });
  }

  const da = bacaData("data-anggaran");
  if (da) {
    grafikBatangKategori(document.getElementById("ch-anggaran"), {
      item: da.kategori, format: (n) => (n >= 1000000 ? `${(n / 1000000).toFixed(1).replace(".", ",")} jt` : `${Math.round(n / 1000)} rb`),
    });
    bilahBertumpuk(document.getElementById("ch-alur"), { bagian: da.alur });
  }

  const dl = bacaData("data-laporan");
  if (dl) {
    grafikArus(document.getElementById("ch-laporan-arus"), {
      labels: dl.labels,
      batang: [
        { nilai: dl.masuk, warna: "#166534", nama: "Masuk" },
        { nilai: dl.keluar, warna: "#b45309", nama: "Keluar" },
      ],
      format: (n) => (n >= 1000000 ? `${Math.round(n / 1000000)} jt` : `${Math.round(n / 1000)} rb`),
    });
    grafikArea(document.getElementById("ch-laporan-tren"), {
      labels: dl.labels, nilai: dl.keluar, warna: "#166534",
      garisRata: dl.rata,
      format: (n) => (n >= 1000000 ? `${Math.round(n / 1000000)} jt` : `${Math.round(n / 1000)} rb`),
    });
  }

  const dp = bacaData("data-perencana");
  if (dp) {
    grafikArus(document.getElementById("ch-pacu"), {
      labels: dp.labels,
      batang: [{ nilai: dp.keluar, warna: "#166534", nama: "Keluar" }],
      garis: { nilai: dp.keluar.map(() => dp.rata), warna: "#b23c17", nama: "Rata-rata" },
      format: (n) => (n >= 1000000 ? `${Math.round(n / 1000000)} jt` : `${Math.round(n / 1000)} rb`),
    });
  }

  const dw = bacaData("data-wawasan");
  if (dw) {
    grafikBatangKategori(document.getElementById("ch-pemicu"), {
      item: dw.pemicu, format: (n) => (n >= 1000000 ? `${(n / 1000000).toFixed(1).replace(".", ",")} jt` : `${Math.round(n / 1000)} rb`),
    });
    gambarTrenKategori(dw);
  }
}

function gambarTrenKategori(dw) {
  const pilih = document.getElementById("pilih-kategori-tren");
  if (!pilih) return;
  const kanvas = document.getElementById("ch-tren-kategori");
  if (!kanvas) return;
  const gambar = () => {
    const k = dw.kategori.find((x) => x.id === pilih.value) || dw.kategori[0];
    if (!k) return;
    grafikArea(kanvas, {
      labels: dw.labels, nilai: k.seri, warna: k.warna,
      format: (n) => (n >= 1000000 ? `${Math.round(n / 1000000)} jt` : `${Math.round(n / 1000)} rb`),
    });
  };
  pilih.addEventListener("change", gambar);
  gambar();
}

function pasangCincin() {
  document.querySelectorAll("canvas[data-cincin]").forEach((el) => {
    cincin(el, {
      rasio: Number(el.dataset.rasio) || 0,
      warna: el.dataset.warna || "#166534",
      teks: el.dataset.teks || "",
    });
  });
}

// ---------------------------------------------------------------- kalkulator

function pasangKalkulator() {
  const elMasuk = document.getElementById("ka-masuk");
  if (!elMasuk) return;
  const elPakai = document.getElementById("ka-pakai");
  const elTagihan = document.getElementById("ka-tagihan");
  const elTarget = document.getElementById("ka-target");
  const elHari = document.getElementById("ka-hari");
  const elHariTeks = document.getElementById("ka-hari-teks");
  const elHasil = document.getElementById("ka-hasil");
  const elKet = document.getElementById("ka-ket");

  const hitung = () => {
    const masuk = angkaDari(elMasuk.value);
    const pakai = angkaDari(elPakai.value);
    const tagihan = angkaDari(elTagihan.value);
    const target = angkaDari(elTarget.value);
    const hari = Math.max(1, angkaDari(elHari.value) || 1);
    const sisa = masuk - pakai - tagihan - target;
    const perHari = Math.round(sisa / hari);
    elHasil.textContent = rp(perHari);
    elKet.textContent = `(${rp(masuk)} - ${rp(pakai)} - ${rp(tagihan)} - ${rp(target)}) / ${hari} hari`;
    if (elHariTeks) elHariTeks.textContent = `${hari} hari`;
  };

  [elMasuk, elPakai, elTagihan, elTarget].forEach((el) => el.addEventListener("input", hitung));
  elHari.addEventListener("input", hitung);
  hitung();

  // what-if
  const pilih = document.getElementById("kp-pilih");
  const nilai = document.getElementById("kp-nilai");
  const hasil = document.getElementById("kp-hasil");
  const ket = document.getElementById("kp-ket");
  if (pilih && nilai && hasil) {
    const hitungPotong = () => {
      const v = angkaDari(nilai.value);
      hasil.textContent = rp(v);
      if (ket) ket.textContent = `lepas ${rp(v * 12)} per tahun, atau ${Math.round((v * 12) / 15000000 * 100)} persen dari target dana darurat`;
    };
    pilih.addEventListener("change", () => { nilai.value = pilih.value; hitungPotong(); });
    nilai.addEventListener("input", hitungPotong);
    hitungPotong();
  }

  // 50 30 20
  const bagi = document.getElementById("kb-masuk");
  if (bagi) {
    const hitungBagi = () => {
      const v = angkaDari(bagi.value);
      const a = document.getElementById("kb-50");
      const b = document.getElementById("kb-30");
      const c = document.getElementById("kb-20");
      if (a) a.textContent = rp(v * 0.5);
      if (b) b.textContent = rp(v * 0.3);
      if (c) c.textContent = rp(v * 0.2);
    };
    bagi.addEventListener("input", hitungBagi);
    hitungBagi();
  }
}

function pasangWawasan() {
  const dw = bacaData("data-wawasan");
  if (dw) gambarTrenKategori(dw);
}

// ---------------------------------------------------------------- filter transaksi

function pasangFilter() {
  document.querySelectorAll("[data-filter]").forEach((el) => {
    const nama = el.dataset.filter;
    const kejadian = nama === "cari" ? "input" : "change";
    el.addEventListener(kejadian, () => {
      filter[nama] = el.value;
      simpanFilter();
      if (nama === "cari") {
        gambarlagi(); // jaga fokus pencarian
      } else {
        gambar();
      }
    });
  });
}

let jamCari = null;
function gambarlagi() {
  clearTimeout(jamCari);
  jamCari = setTimeout(() => {
    const aktif = document.activeElement;
    const posisi = aktif && aktif.selectionStart != null ? aktif.selectionStart : null;
    gambar();
    const lagi = document.querySelector('[data-filter="cari"]');
    if (lagi && document.activeElement !== lagi) {
      lagi.focus();
      if (posisi != null) try { lagi.setSelectionRange(posisi, posisi); } catch (e) { /* abaikan */ }
    }
  }, 220);
}

function pasangAnggaranForm() {
  // form anggaran cukup ditangani lewat delegasi submit
}

// ---------------------------------------------------------------- CSV

function unduh(namaFile, teks) {
  const blob = new Blob([teks], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = namaFile;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

const sel = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`;

function eksporTransaksi() {
  const kepala = ["tanggal", "keterangan", "jenis", "kategori", "anggota", "jumlah"];
  const baris = state.transaksi
    .slice()
    .sort((a, b) => (a.tanggal < b.tanggal ? -1 : 1))
    .map((t) => [t.tanggal, t.nama, t.jenis, t.kategori, t.anggota || "Keluarga", t.jumlah].map(sel).join(","));
  unduh("dompetkeluarga-transaksi.csv", [kepala.join(","), ...baris].join("\n"));
  pesan(`CSV transaksi diunduh, ${state.transaksi.length} baris`);
}

function eksporAnggaran() {
  const kepala = ["kategori", "anggaran", "terpakai_november", "sisa"];
  const pakai = {};
  for (const t of state.transaksi) {
    if (t.jenis !== "keluar") continue;
    if (String(t.tanggal).slice(0, 7) !== PERIODE.kunci) continue;
    pakai[t.kategori] = (pakai[t.kategori] || 0) + t.jumlah;
  }
  const baris = state.kategori.map((k) => {
    const p = pakai[k.id] || 0;
    return [k.id, k.anggaran, p, k.anggaran - p].map(sel).join(",");
  });
  unduh("dompetkeluarga-anggaran.csv", [kepala.join(","), ...baris].join("\n"));
  pesan("CSV anggaran diunduh, 10 kategori");
}

// ---------------------------------------------------------------- aksi

function cariTransaksi(id) { return state.transaksi.find((t) => t.id === id); }

function ubahTransaksi(form) {
  const data = new FormData(form);
  const id = data.get("id");
  const isi = {
    tanggal: String(data.get("tanggal") || "").slice(0, 10),
    nama: String(data.get("nama") || "").trim(),
    jenis: data.get("jenis") === "masuk" ? "masuk" : "keluar",
    kategori: String(data.get("kategori") || "lainnya"),
    jumlah: Math.max(0, angkaDari(data.get("jumlah"))),
    anggota: String(data.get("anggota") || "Keluarga"),
  };
  if (!isi.tanggal || !isi.nama || !isi.jumlah) {
    pesan("Tanggal, keterangan, dan jumlah wajib diisi");
    return;
  }
  if (id) {
    const t = cariTransaksi(id);
    if (t) Object.assign(t, isi);
    pesan("Transaksi diperbarui");
  } else {
    state.transaksi.push({ id: idBaru("t"), ...isi });
    pesan("Transaksi ditambahkan");
  }
  simpan();
  gambar();
}

function isiFormTransaksi(id) {
  const form = document.querySelector('[data-form="transaksi"]');
  if (!form) return;
  const t = cariTransaksi(id);
  if (!t) return;
  form.querySelector('[name="id"]').value = t.id;
  form.querySelector('[name="tanggal"]').value = t.tanggal;
  form.querySelector('[name="nama"]').value = t.nama;
  form.querySelector('[name="jenis"]').value = t.jenis;
  form.querySelector('[name="kategori"]').value = t.kategori;
  form.querySelector('[name="jumlah"]').value = t.jumlah;
  form.querySelector('[name="anggota"]').value = t.anggota || "Keluarga";
  const judul = document.getElementById("judul-form-transaksi");
  if (judul) judul.textContent = "Ubah transaksi";
  form.scrollIntoView({ behavior: "smooth", block: "center" });
}

function resetFormTransaksi() {
  const form = document.querySelector('[data-form="transaksi"]');
  if (!form) return;
  form.reset();
  form.querySelector('[name="id"]').value = "";
  const judul = document.getElementById("judul-form-transaksi");
  if (judul) judul.textContent = "Tambah transaksi";
}

function hapusTransaksi(id) {
  const t = cariTransaksi(id);
  if (!t) return;
  const yakin = window.confirm(`Hapus "${t.nama}" ${rp(t.jumlah)}?`);
  if (!yakin) return;
  state.transaksi = state.transaksi.filter((x) => x.id !== id);
  simpan();
  gambar();
  pesan("Transaksi dihapus");
}

function ubahAnggaran(form) {
  const data = new FormData(form);
  const id = String(data.get("id"));
  const k = state.kategori.find((x) => x.id === id);
  if (!k) return;
  const baru = Math.max(0, angkaDari(data.get("anggaran")));
  k.anggaran = baru;
  simpan();
  gambar();
  pesan(`Anggaran ${k.nama} menjadi ${rp(baru)}`);
}

function ubahStatusTagihan(id) {
  const b = state.tagihan.find((x) => x.id === id);
  if (!b) return;
  b.lunas = !b.lunas;
  b.catatan = b.lunas ? `Dibayar ${PERIODE.sampaiTanggal} Nov` : `Jatuh tempo ${b.jatuhTempo} Nov`;
  simpan();
  gambar();
  pesan(`${b.nama} ditandai ${b.lunas ? "lunas" : "belum dibayar"}`);
}

function hapusTagihan(id) {
  const b = state.tagihan.find((x) => x.id === id);
  if (!b) return;
  if (!window.confirm(`Hapus tagihan "${b.nama}"?`)) return;
  state.tagihan = state.tagihan.filter((x) => x.id !== id);
  simpan();
  gambar();
  pesan("Tagihan dihapus");
}

function tambahTagihan(form) {
  const data = new FormData(form);
  const nama = String(data.get("nama") || "").trim();
  const nominal = Math.max(0, angkaDari(data.get("nominal")));
  const jatuhTempo = Math.min(31, Math.max(1, angkaDari(data.get("jatuhTempo")) || 28));
  if (!nama || !nominal) { pesan("Nama dan nominal tagihan wajib diisi"); return; }
  state.tagihan.push({
    id: idBaru("b"), nama, nominal, jatuhTempo, lunas: false,
    catatan: String(data.get("catatan") || `Jatuh tempo ${jatuhTempo} Nov`),
  });
  simpan();
  gambar();
  pesan("Tagihan ditambahkan");
}

function tambahSetoran(id) {
  const g = state.target.find((x) => x.id === id);
  if (!g) return;
  const masuk = window.prompt(`Tambah setoran untuk "${g.nama}" (rupiah):`, "500000");
  if (masuk == null) return;
  const n = Math.max(0, angkaDari(masuk));
  if (!n) { pesan("Jumlah setoran tidak valid"); return; }
  g.terkumpul = Math.min(g.target, g.terkumpul + n);
  simpan();
  gambar();
  pesan(`${g.nama} bertambah ${rp(n)}, total ${rp(g.terkumpul)}`);
}

function hapusTarget(id) {
  const g = state.target.find((x) => x.id === id);
  if (!g) return;
  if (!window.confirm(`Hapus target "${g.nama}"?`)) return;
  state.target = state.target.filter((x) => x.id !== id);
  simpan();
  gambar();
  pesan("Target dihapus");
}

function tambahTarget(form) {
  const data = new FormData(form);
  const nama = String(data.get("nama") || "").trim();
  const target = Math.max(0, angkaDari(data.get("target")));
  const terkumpul = Math.max(0, angkaDari(data.get("terkumpul")));
  if (!nama || !target) { pesan("Nama dan target wajib diisi"); return; }
  state.target.push({
    id: idBaru("g"), nama, target, terkumpul: Math.min(terkumpul, target),
    catatan: String(data.get("catatan") || ""), tempo: String(data.get("tempo") || ""),
  });
  simpan();
  gambar();
  pesan("Target ditambahkan");
}

// ---------------------------------------------------------------- delegasi

document.addEventListener("click", (ev) => {
  const tombol = ev.target.closest("[data-aksi]");
  if (!tombol) return;
  const aksi = tombol.dataset.aksi;
  const id = tombol.dataset.id;

  switch (aksi) {
    case "hapus-transaksi": hapusTransaksi(id); break;
    case "edit-transaksi": isiFormTransaksi(id); break;
    case "reset-form-transaksi": resetFormTransaksi(); break;
    case "buka-form-transaksi": {
      resetFormTransaksi();
      const el = document.getElementById("form-transaksi");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
      break;
    }
    case "ekspor-csv": eksporTransaksi(); break;
    case "ekspor-anggaran": eksporAnggaran(); break;
    case "ubah-tagihan": ubahStatusTagihan(id); break;
    case "hapus-tagihan": hapusTagihan(id); break;
    case "tambah-target": tambahSetoran(id); break;
    case "hapus-target": hapusTarget(id); break;
    case "buka-form-tagihan": {
      const el = document.getElementById("form-tagihan");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
      break;
    }
    case "buka-form-target": {
      const el = document.getElementById("form-target");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
      else pesan("Form target ada di bawah tabel perkiraan");
      break;
    }
    default: break;
  }
});

document.addEventListener("submit", (ev) => {
  const form = ev.target;
  const jenis = form.dataset.form;
  if (!jenis) return;
  ev.preventDefault();
  if (jenis === "transaksi") ubahTransaksi(form);
  else if (jenis === "anggaran") ubahAnggaran(form);
  else if (jenis === "tagihan") tambahTagihan(form);
  else if (jenis === "target") tambahTarget(form);
});

window.addEventListener("hashchange", () => {
  gambar();
  window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
});

window.addEventListener("storage", (ev) => {
  if (ev.key === KUNCI_SIMPAN && ev.newValue) {
    muat();
    gambar();
  }
});

// ---------------------------------------------------------------- mulai

function mulai() {
  muatFilter();
  muat();
  if (!location.hash) location.replace("#/");
  gambar();
}

mulai();
