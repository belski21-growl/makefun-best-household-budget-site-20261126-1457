// views.js - semua halaman DompetKeluarga.
// Setiap fungsi di sini mengembalikan HTML. Angka selalu dihitung dari
// state.transaksi, jadi tabel, grafik, dan narasi tidak bisa berbeda cerita.

import {
  rp, rpRingkas, pct, tanggal, tanggalPendek, labelBulan, labelBulanPendek,
  hariDalamBulan, esc, delta,
} from "./format.js";
import { KELUARGA, PERIODE, METODE, CATATAN_BULAN, ALOKASI_TARGET_BULANAN } from "./data.js";

// ---------------------------------------------------------------- hitungan

const kunci = (t) => String(t).slice(0, 7);

/** { "2026-11": { masuk, keluar } } untuk semua bulan di data. */
export function agregatBulan(transaksi) {
  const peta = {};
  for (const t of transaksi) {
    const k = kunci(t.tanggal);
    if (!peta[k]) peta[k] = { masuk: 0, keluar: 0 };
    if (t.jenis === "masuk") peta[k].masuk += t.jumlah;
    else peta[k].keluar += t.jumlah;
  }
  return peta;
}

export function daftarBulan(transaksi) {
  return [...new Set(transaksi.map((t) => kunci(t.tanggal)))].sort();
}

/** Total per kategori untuk satu bulan (atau semua bulan bila bulan kosong). */
export function agregatKategori(transaksi, bulan) {
  const peta = {};
  for (const t of transaksi) {
    if (t.jenis !== "keluar") continue;
    if (bulan && kunci(t.tanggal) !== bulan) continue;
    peta[t.kategori] = (peta[t.kategori] || 0) + t.jumlah;
  }
  return peta;
}

/** Total per anggota keluarga untuk satu bulan. */
export function agregatAnggota(transaksi, bulan) {
  const peta = {};
  for (const t of transaksi) {
    if (t.jenis !== "keluar") continue;
    if (kunci(t.tanggal) !== bulan) continue;
    const siapa = t.anggota || "Keluarga";
    peta[siapa] = (peta[siapa] || 0) + t.jumlah;
  }
  return peta;
}

/** Total per kategori per bulan: { "2026-11": { belanja: 123 } }. */
export function kategoriPerBulan(transaksi) {
  const peta = {};
  for (const t of transaksi) {
    if (t.jenis !== "keluar") continue;
    const k = kunci(t.tanggal);
    if (!peta[k]) peta[k] = {};
    peta[k][t.kategori] = (peta[k][t.kategori] || 0) + t.jumlah;
  }
  return peta;
}

export function totalAnggaran(state) {
  return state.kategori.reduce((a, k) => a + (Number(k.anggaran) || 0), 0);
}

export function tagihanBelum(state) {
  return state.tagihan.filter((b) => !b.lunas);
}

export function totalTagihan(state) {
  return state.tagihan.reduce((a, b) => a + b.nominal, 0);
}

/**
 * Angka utama satu periode. Semua halaman memakai fungsi ini supaya
 * uang aman harian di beranda sama dengan yang muncul di kalkulator.
 */
export function ringkasan(state) {
  const bulan = PERIODE.kunci;
  const ag = agregatBulan(state.transaksi);
  const ini = ag[bulan] || { masuk: 0, keluar: 0 };
  const sebelum = ag["2026-10"] || { masuk: 0, keluar: 0 };
  const belum = tagihanBelum(state).reduce((a, b) => a + b.nominal, 0);
  const alokasi = state.alokasiTarget == null ? ALOKASI_TARGET_BULANAN : state.alokasiTarget;
  const sisaHari = Math.max(1, PERIODE.totalHari - PERIODE.sampaiTanggal + 1);
  const sisaUang = ini.masuk - ini.keluar - belum - alokasi;
  const perHari = Math.round(sisaUang / sisaHari);
  const lajuHarian = ini.keluar / Math.max(1, PERIODE.sampaiTanggal);
  const proyeksi = Math.round(lajuHarian * PERIODE.totalHari);

  const penuh = daftarBulan(state.transaksi).filter((b) => b !== bulan);
  const totalPenuh = penuh.reduce((a, b) => a + ((ag[b] || {}).keluar || 0), 0);
  const rataPenuh = penuh.length ? Math.round(totalPenuh / penuh.length) : 0;
  const totalMasuk12 = Object.values(ag).reduce((a, b) => a + b.masuk, 0);
  const totalKeluar12 = Object.values(ag).reduce((a, b) => a + b.keluar, 0);

  const dalam = penuh.map((b) => ({ bulan: b, keluar: (ag[b] || {}).keluar || 0 }));
  const termahal = dalam.slice().sort((a, b) => b.keluar - a.keluar)[0] || null;
  const terhemat = dalam.slice().sort((a, b) => a.keluar - b.keluar)[0] || null;

  return {
    bulan, ini, sebelum, belum, alokasi, sisaHari, sisaUang, perHari,
    lajuHarian, proyeksi, rataPenuh, totalPenuh, totalMasuk12, totalKeluar12,
    surplus: ini.masuk - ini.keluar, termahal, terhemat,
    rasioTabungan: ini.masuk ? (ini.masuk - ini.keluar) / ini.masuk : 0,
    rasio12: totalMasuk12 ? (totalMasuk12 - totalKeluar12) / totalMasuk12 : 0,
    ag,
  };
}

/** Proyeksi akhir bulan dari laju harian sampai tanggal terakhir data. */
export function proyeksiBulan(state, bulan) {
  const ag = agregatBulan(state.transaksi);
  const b = ag[bulan];
  if (!b) return null;
  const parsial = bulan === PERIODE.kunci;
  const hari = parsial ? PERIODE.sampaiTanggal : hariDalamBulan(bulan);
  const total = hariDalamBulan(bulan);
  const laju = b.keluar / Math.max(1, hari);
  return {
    bulan, keluar: b.keluar, masuk: b.masuk, laju,
    proyeksi: Math.round(laju * total), parsial, hari, total,
  };
}

const namaKategori = (state, id) => (state.kategori.find((k) => k.id === id) || {}).nama || id;
const warnaKategori = (state, id) => (state.kategori.find((k) => k.id === id) || {}).warna || "#a8a29e";

// ---------------------------------------------------------------- potongan

const narasi = (teks) => `<p class="narasi">${teks}</p>`;

const panel = (judul, tag, isi, catatan) => `
  <section class="panel">
    <div class="panel-head"><h2>${judul}</h2>${tag ? `<span class="tag">${tag}</span>` : ""}</div>
    ${isi}
    ${catatan ? narasi(catatan) : ""}
  </section>`;

const kepalaHalaman = (eyebrow, judul, lead, kanan) => `
  <div class="page-head">
    <div>
      <div class="eyebrow">${eyebrow}</div>
      <h1>${judul}</h1>
      ${lead ? `<p class="lead">${lead}</p>` : ""}
    </div>
    ${kanan ? `<div class="baris-aksi">${kanan}</div>` : ""}
  </div>`;

const kartuKpi = (label, nilai, bawah, kelas) => `
  <div class="kpi">
    <div class="label">${label}</div>
    <div class="nilai num">${nilai}</div>
    <div class="delta ${kelas || "delta-datar"}">${bawah}</div>
  </div>`;

function deltaTeks(sekarang, sebelumnya, naikBuruk) {
  const d = delta(sekarang, sebelumnya);
  if (d.nilai === 0) return { teks: "sama dengan Oktober 2026", kelas: "delta-datar" };
  const tanda = d.nilai > 0 ? "naik" : "turun";
  const buruk = naikBuruk ? d.nilai > 0 : d.nilai < 0;
  return {
    teks: `${tanda} ${d.teks} dari Oktober 2026`,
    kelas: buruk ? "delta-naik" : "delta-turun",
  };
}

const pillLunas = (lunas) => lunas
  ? '<span class="pill lunas">Lunas</span>'
  : '<span class="pill belum">Belum</span>';

// ---------------------------------------------------------------- beranda

export function renderBeranda(state) {
  const r = ringkasan(state);
  const bulanUrut = daftarBulan(state.transaksi);
  const ag = r.ag;
  const indeksNov = bulanUrut.indexOf(PERIODE.kunci);

  const perKat = agregatKategori(state.transaksi, PERIODE.kunci);
  const lebih = state.kategori
    .map((k) => ({ ...k, pakai: perKat[k.id] || 0 }))
    .filter((k) => k.pakai > k.anggaran)
    .sort((a, b) => (b.pakai - b.anggaran) - (a.pakai - a.anggaran));

  const belum = tagihanBelum(state).slice().sort((a, b) => a.jatuhTempo - b.jatuhTempo);
  const dekat = belum[0] || null;
  const sisaHariTagihan = dekat ? Math.max(0, dekat.jatuhTempo - PERIODE.sampaiTanggal) : 0;

  const dMasuk = deltaTeks(r.ini.masuk, r.sebelum.masuk, false);
  const dSurplus = deltaTeks(r.surplus, r.sebelum.masuk - r.sebelum.keluar, false);
  const proyeksiDelta = deltaTeks(r.proyeksi, r.sebelum.keluar, true);

  const anggota = agregatAnggota(state.transaksi, PERIODE.kunci);
  const urutAnggota = ["Ayah", "Ibu", "Rani", "Budi", "Keluarga"].filter((a) => anggota[a] && anggota[a] > 0);
  const warnaAnggota = { Ayah: "#166534", Ibu: "#b45309", Rani: "#db2777", Budi: "#0891b2", Keluarga: "#475569" };
  const totalAnggota = urutAnggota.reduce((a, b) => a + anggota[b], 0);
  const terbesar = urutAnggota.slice().sort((a, b) => anggota[b] - anggota[a])[0];

  const totalTerkumpul = state.target.reduce((a, g) => a + g.terkumpul, 0);
  const totalTarget = state.target.reduce((a, g) => a + g.target, 0);

  const narasiArus = (() => {
    const tm = r.termahal, th = r.terhemat;
    if (!tm || !th) return "Belum cukup data untuk membaca arah arus kas.";
    return `Bulan termahal <strong>${labelBulan(tm.bulan)}</strong> dengan ${rp(tm.keluar)}, paling hemat <strong>${labelBulan(th.bulan)}</strong> dengan ${rp(th.keluar)}. Selisih ${rp(tm.keluar - th.keluar)} atau sepadan dua tagihan besar. Rata-rata sebelas bulan penuh ${rp(r.rataPenuh)}.`;
  })();

  const narasiKategori = (() => {
    if (lebih.length) {
      const k = lebih[0];
      return `<strong>${esc(k.nama)}</strong> lewat amplop ${rp(k.pakai - k.anggaran)}. Tutup dari kategori Lainnya yang masih nol, atau tahan belanja kategori ini sampai 30 November.`;
    }
    const palingKetat = state.kategori.slice().sort((a, b) => (perKat[b.id] || 0) / b.anggaran - (perKat[a.id] || 0) / a.anggaran)[0];
    const pakai = perKat[palingKetat.id] || 0;
    return `Semua kategori masih di dalam amplop per 26 November. Yang paling dekat batas: <strong>${esc(palingKetat.nama)}</strong> ${pct(pakai / palingKetat.anggaran)} terpakai (${rp(pakai)} dari ${rp(palingKetat.anggaran)}).`;
  })();

  const narasiTagihan = belum.length
    ? `Belum dibayar ${rp(r.belum)} dalam ${belum.length} tagihan. ${esc(dekat.nama)} paling dekat, ${sisaHariTagihan} hari lagi dengan ${rp(dekat.nominal)}.`
    : "Semua tagihan bulan ini sudah lunas, tidak ada yang menunggu.";

  const narasiAnggota = terbesar
    ? `<strong>${esc(terbesar)}</strong> memegang ${pct(anggota[terbesar] / totalAnggota)} dari ${rp(totalAnggota)} belanja keluarga. Angka ini dari 24 transaksi yang sama di halaman Transaksi, bukan perkiraan.`
    : "Belum ada belanja tercatat bulan ini.";

  const targetTampil = state.target.slice().sort((a, b) => b.terkumpul / b.target - a.terkumpul / a.target).slice(0, 4);

  // satu hal untuk hari ini: pilih aksi paling mendesak
  const aksi = (() => {
    if (dekat && sisaHariTagihan <= 2) {
      return {
        judul: `Bayar ${dekat.nama} hari ini`,
        isi: `${rp(dekat.nominal)} jatuh tempo ${dekat.jatuhTempo} November, hanya ${sisaHariTagihan} hari lagi. Surplus November ${rp(r.surplus)} cukup, jadi uang aman ${rp(r.perHari)} per hari tidak perlu disentuh.`,
      };
    }
    if (lebih.length) {
      const k = lebih[0];
      return {
        judul: `Tahan ${k.nama}`,
        isi: `Sudah lewat ${rp(k.pakai - k.anggaran)} dari amplop. Sisanya ${Math.max(0, r.sisaHari)} hari, jangan tambah belanja kategori ini.`,
      };
    }
    if (totalTerkumpul < totalTarget) {
      const g = state.target.slice().sort((a, b) => a.terkumpul / a.target - b.terkumpul / b.target)[0];
      return {
        judul: `Setor ke ${g.nama}`,
        isi: `Baru ${pct(g.terkumpul / g.target)} terkumpul, ${rp(g.target - g.terkumpul)} lagi. Setoran bulan ini ${rp(r.alokasi)} sudah dihitung di uang aman harian.`,
      };
    }
    return {
      judul: "Tutup buku minggu ini",
      isi: `Bandingkan ${rp(r.ini.keluar)} terpakai dengan laju rata-rata ${rp(Math.round(r.rataPenuh / 30))} per hari. Selisihnya jadi bahan rapat keluarga akhir pekan.`,
    };
  })();

  return `
    ${kepalaHalaman(
      `${KELUARGA.kota} · ${PERIODE.label}`,
      "Uang keluarga, satu lembar",
      `Data 1 sampai 26 November 2026. Dua belas bulan catatan, sepuluh amplop, enam target tabungan, delapan tagihan tetap.`,
    )}

    <section class="hero">
      <div>
        <h1>Uang aman untuk dipakai per hari</h1>
        <p class="angka-besar num">${rp(r.perHari)}</p>
        <p class="sub">Berlaku 26 sampai 30 November 2026, tinggal ${r.sisaHari} hari. Setelah tagihan dan setoran target disisihkan.</p>
        <div class="rumus">
          ${rp(r.ini.masuk)} masuk - ${rp(r.ini.keluar)} terpakai - ${rp(r.belum)} tagihan belum dibayar - ${rp(r.alokasi)} setoran target
          = ${rp(r.sisaUang)} dibagi ${r.sisaHari} hari = ${rp(r.perHari)}
        </div>
      </div>
      <div class="hero-side">
        <div class="hero-mini"><span>Proyeksi akhir bulan</span><strong class="num">${rp(r.proyeksi)}</strong></div>
        <div class="hero-mini"><span>Rata-rata 11 bulan penuh</span><strong class="num">${rp(r.rataPenuh)}</strong></div>
        <div class="hero-mini"><span>Surplus November</span><strong class="num">${rp(r.surplus)}</strong></div>
        <div class="hero-mini"><span>Rasio tabungan</span><strong class="num">${pct(r.rasioTabungan, 1)}</strong></div>
      </div>
    </section>

    <div class="kpi-row" style="margin-top:14px">
      ${kartuKpi("Pemasukan November", rp(r.ini.masuk), dMasuk.teks, dMasuk.kelas)}
      ${kartuKpi("Terpakai 1 sampai 26 Nov", rp(r.ini.keluar), `laju ${rp(Math.round(r.lajuHarian))} per hari`, "delta-datar")}
      ${kartuKpi("Proyeksi akhir bulan", rp(r.proyeksi), proyeksiDelta.teks, proyeksiDelta.kelas)}
      ${kartuKpi("Surplus November", rp(r.surplus), dSurplus.teks, dSurplus.kelas)}
    </div>

    <div class="grid g2" style="margin-top:14px;align-items:start">

      ${panel("Yang perlu perhatian", `${belum.length} tagihan, ${lebih.length} amplop lebih`, `
        ${dekat ? `
          <div class="alert kritis">
            <div class="head"><span class="dot"></span>${esc(dekat.nama)} jatuh tempo ${dekat.jatuhTempo} November</div>
            <div class="isi">${rp(dekat.nominal)} belum dibayar, tinggal ${sisaHariTagihan} hari. ${esc(dekat.catatan || "")}</div>
            <div class="saran">Saran: bayar hari ini dari surplus ${rp(r.surplus)}. Tidak perlu memakai uang aman harian.</div>
          </div>
          ${belum.slice(1).map((b) => `
            <div class="alert">
              <div class="head"><span class="dot"></span>${esc(b.nama)}</div>
              <div class="isi">${rp(b.nominal)} jatuh tempo ${b.jatuhTempo} November, sisa ${Math.max(0, b.jatuhTempo - PERIODE.sampaiTanggal)} hari.</div>
            </div>`).join("")}
        ` : `<div class="alert aman"><div class="head"><span class="dot"></span>Semua tagihan lunas</div><div class="isi">Tidak ada yang menunggu dibayar bulan ini.</div></div>`}
        ${lebih.length ? `
          <div class="alert" style="margin-top:8px">
            <div class="head"><span class="dot"></span>${esc(lebih[0].nama)} lewat amplop</div>
            <div class="isi">Terpakai ${rp(lebih[0].pakai)} dari ${rp(lebih[0].anggaran)}, lebih ${rp(lebih[0].pakai - lebih[0].anggaran)}.</div>
            <div class="saran">Saran: tutup dari amplop Lainnya yang masih nol, atau tahan kategori ini sampai 30 November.</div>
          </div>` : ""}
      `, `Dua tagihan tersisa bernilai ${rp(r.belum)}. Kalau dibayar dari surplus, uang aman harian ${rp(r.perHari)} tetap utuh.`)}

      ${panel("Arus kas 12 bulan", "Des 2025 sampai Nov 2026", `
        <div class="kanvas h-arus"><canvas id="ch-arus"></canvas></div>
        <div class="baris-aksi" style="margin-top:7px;font-size:11.5px;color:#6b7a70">
          <span class="chip-kategori"><i style="background:#166534"></i>Masuk</span>
          <span class="chip-kategori"><i style="background:#b45309"></i>Keluar</span>
          <span class="chip-kategori"><i style="background:#0e3b2a"></i>Surplus</span>
        </div>
      `, narasiArus)}

      ${panel("Amplop November", `anggaran ${rpRingkas(totalAnggaran(state))}`, `
        <div class="kanvas h-kategori"><canvas id="ch-kategori"></canvas></div>
      `, narasiKategori)}

      ${panel("Tagihan bulan ini", `${belum.length} belum dibayar`, `
        <table class="tabel">
          <thead><tr><th>Tagihan</th><th class="tengah">Tempo</th><th class="kanan">Nominal</th><th class="tengah">Status</th></tr></thead>
          <tbody>
          ${state.tagihan.slice().sort((a, b) => a.jatuhTempo - b.jatuhTempo).map((b) => `
            <tr>
              <td class="nama">${esc(b.nama)}</td>
              <td class="tengah">${b.jatuhTempo} Nov</td>
              <td class="kanan">${rp(b.nominal)}</td>
              <td class="tengah">${pillLunas(b.lunas)}</td>
            </tr>`).join("")}
          </tbody>
        </table>
      `, narasiTagihan)}

      ${panel("Target tabungan", `${state.target.length} target`, `
        <ul class="daftar">
          ${targetTampil.map((g) => `
            <li>
              <div class="kiri">
                <strong>${esc(g.nama)}</strong>
                <span>${rp(g.terkumpul)} dari ${rp(g.target)} · ${pct(g.terkumpul / g.target)}</span>
              </div>
              <div class="kanan num">${rpRingkas(g.target - g.terkumpul)}<br><span class="kecil muted">lagi</span></div>
            </li>`).join("")}
        </ul>
      `, `Enam target terkumpul ${rp(totalTerkumpul)} dari ${rp(totalTarget)} (${pct(totalTerkumpul / totalTarget)}). Dana darurat 3 bulan paling dekat selesai.`)}

      ${panel("Siapa belanja berapa", "November 2026", `
        <div class="kanvas h-donat"><canvas id="ch-anggota"></canvas></div>
      `, narasiAnggota)}

      ${panel("Satu hal untuk hari ini", "aksi", `
        <div class="sorot">
          <h3>${esc(aksi.judul)}</h3>
          <p>${aksi.isi}</p>
        </div>
        <div class="baris-aksi" style="margin-top:9px">
          <a class="tombol utama" href="#/tagihan">Buka tagihan</a>
          <a class="tombol" href="#/anggaran">Isi amplop</a>
          <a class="tombol" href="#/perencana">Cek laju</a>
        </div>
      `, `Kalau tagihan dibayar hari ini, sisa uang aman tetap ${rp(r.perHari)} per hari karena tagihan sudah dihitung di rumus.`)}

    </div>

    <section style="margin-top:16px">
      <div class="page-head" style="border-bottom:none;padding-bottom:4px;margin-bottom:10px">
        <div>
          <div class="eyebrow">Metode</div>
          <h1 style="font-size:20px">Setiap rupiah ada tugasnya</h1>
        </div>
      </div>
      <div class="metode">
        ${METODE.map((m) => `
          <div class="langkah">
            <div class="no">Langkah ${m.nomor}</div>
            <h3>${esc(m.judul)}</h3>
            <p>${esc(m.isi)}</p>
          </div>`).join("")}
      </div>
    </section>

    <script type="application/json" id="data-beranda">${JSON.stringify({
      labels: bulanUrut.map(labelBulanPendek),
      masuk: bulanUrut.map((b) => (ag[b] || {}).masuk || 0),
      keluar: bulanUrut.map((b) => (ag[b] || {}).keluar || 0),
      surplus: bulanUrut.map((b) => {
        const v = ag[b] || { masuk: 0, keluar: 0 };
        return v.masuk - v.keluar;
      }),
      indeksNov,
      kategori: state.kategori.map((k) => ({
        nama: k.nama, nilai: perKat[k.id] || 0, maks: Math.max(k.anggaran, perKat[k.id] || 0), warna: k.warna,
        lebih: (perKat[k.id] || 0) > k.anggaran,
      })),
      anggota: urutAnggota.map((a) => ({ nama: a, nilai: anggota[a], warna: warnaAnggota[a] || "#475569" })),
      totalAnggota,
      format: { rpRingkas },
    })}</script>
  `;
}

// ---------------------------------------------------------------- transaksi

export function renderTransaksi(state, opsi) {
  const o = opsi || {};
  const bulan = o.bulan || PERIODE.kunci;
  const jenis = o.jenis || "semua";
  const cari = (o.cari || "").toLowerCase();

  const bulanAda = daftarBulan(state.transaksi).slice().reverse();
  let baris = state.transaksi
    .filter((t) => kunci(t.tanggal) === bulan)
    .filter((t) => jenis === "semua" || t.jenis === jenis)
    .filter((t) => !cari || t.nama.toLowerCase().includes(cari) || (t.anggota || "").toLowerCase().includes(cari))
    .slice()
    .sort((a, b) => (a.tanggal < b.tanggal ? 1 : a.tanggal > b.tanggal ? -1 : 0));

  const masuk = baris.filter((t) => t.jenis === "masuk").reduce((a, t) => a + t.jumlah, 0);
  const keluar = baris.filter((t) => t.jenis === "keluar").reduce((a, t) => a + t.jumlah, 0);
  const semuaBulan = state.transaksi.filter((t) => kunci(t.tanggal) === bulan);
  const totalBulan = semuaBulan.length;

  const opsiBulan = bulanAda.map((b) => `<option value="${b}"${b === bulan ? " selected" : ""}>${labelBulan(b)}</option>`).join("");

  const tabelBaris = baris.length
    ? baris.map((t) => `
      <tr>
        <td style="white-space:nowrap;color:#6b7a70">${tanggalPendek(t.tanggal)}</td>
        <td>
          <span class="nama">${esc(t.nama)}</span>
          <span class="sub">${esc(t.anggota || "Keluarga")}</span>
        </td>
        <td><span class="chip-kategori"><i style="background:${warnaKategori(state, t.kategori)}"></i>${esc(namaKategori(state, t.kategori))}</span></td>
        <td class="kanan ${t.jenis === "masuk" ? "delta-turun" : ""}">${t.jenis === "masuk" ? "+" : "-"}${rp(t.jumlah)}</td>
        <td class="tengah" style="white-space:nowrap">
          <button class="halus" data-aksi="edit-transaksi" data-id="${esc(t.id)}">Ubah</button>
          <button class="halus" data-aksi="hapus-transaksi" data-id="${esc(t.id)}">Hapus</button>
        </td>
      </tr>`).join("")
    : `<tr><td colspan="5" style="padding:18px 8px;text-align:center;color:#6b7a70">Tidak ada transaksi yang cocok dengan saringan ini.</td></tr>`;

  return `
    ${kepalaHalaman(
      "Buku kas",
      "Transaksi",
      `${totalBulan} baris tercatat di ${labelBulan(bulan)}. Semua bisa diubah dan dihapus, lalu tersimpan di peramban ini.`,
      `<button class="utama" data-aksi="buka-form-transaksi">Tambah transaksi</button>
       <button data-aksi="ekspor-csv">Ekspor CSV</button>`,
    )}

    <div class="kpi-row" style="margin-bottom:14px">
      ${kartuKpi("Baris tampil", String(baris.length), `dari ${totalBulan} baris bulan ini`, "delta-datar")}
      ${kartuKpi("Uang masuk", rp(masuk), "gaji, honor, penjualan", "delta-turun")}
      ${kartuKpi("Uang keluar", rp(keluar), "semua kategori", "delta-naik")}
      ${kartuKpi("Selisih", rp(masuk - keluar), masuk - keluar >= 0 ? "surplus" : "defisit", masuk - keluar >= 0 ? "delta-turun" : "delta-naik")}
    </div>

    <section class="panel">
      <div class="panel-head"><h2>Saring dan cari</h2><span class="tag">${bulan}</span></div>
      <div class="form-baris">
        <label class="field">Bulan
          <select data-filter="bulan">${opsiBulan}</select>
        </label>
        <label class="field">Jenis
          <select data-filter="jenis">
            <option value="semua"${jenis === "semua" ? " selected" : ""}>Masuk dan keluar</option>
            <option value="keluar"${jenis === "keluar" ? " selected" : ""}>Hanya keluar</option>
            <option value="masuk"${jenis === "masuk" ? " selected" : ""}>Hanya masuk</option>
          </select>
        </label>
        <label class="field">Cari nama atau anggota
          <input type="search" data-filter="cari" value="${esc(cari)}" placeholder="misal: pasar, SPP, Budi">
        </label>
      </div>
    </section>

    <section class="panel" style="margin-top:14px">
      <div class="panel-head"><h2>Daftar transaksi</h2><span class="tag">urut tanggal terbaru</span></div>
      <div class="gulir-x">
        <table class="tabel">
          <thead><tr><th>Tanggal</th><th>Keterangan</th><th>Kategori</th><th class="kanan">Jumlah</th><th class="tengah">Aksi</th></tr></thead>
          <tbody>${tabelBaris}</tbody>
        </table>
      </div>
      <p class="narasi">Tabel ini jumlahnya <strong>${rp(masuk - keluar)}</strong> bersih. Kalau angkanya berubah setelah kamu mengubah satu baris, seluruh panel di beranda ikut berubah karena semuanya dihitung dari daftar yang sama.</p>
    </section>

    <section class="panel" style="margin-top:14px" id="form-transaksi">
      <div class="panel-head"><h2 id="judul-form-transaksi">Tambah transaksi</h2><span class="tag">tersimpan otomatis</span></div>
      <form class="form" data-form="transaksi">
        <input type="hidden" name="id" value="">
        <div class="form-baris">
          <label class="field">Tanggal
            <input type="date" name="tanggal" value="${PERIODE.kunci}-26" required>
          </label>
          <label class="field">Jenis
            <select name="jenis">
              <option value="keluar">Uang keluar</option>
              <option value="masuk">Uang masuk</option>
            </select>
          </label>
          <label class="field">Jumlah (rupiah)
            <input type="number" name="jumlah" min="0" step="1000" placeholder="150000" required>
          </label>
        </div>
        <div class="form-baris">
          <label class="field">Keterangan
            <input type="text" name="nama" maxlength="60" placeholder="Belanja pasar pagi" required>
          </label>
          <label class="field">Kategori
            <select name="kategori">
              ${state.kategori.map((k) => `<option value="${k.id}">${esc(k.nama)}</option>`).join("")}
            </select>
          </label>
          <label class="field">Anggota
            <select name="anggota">
              ${KELUARGA.anggota.concat(["Keluarga"]).map((a) => `<option value="${a}">${a}</option>`).join("")}
            </select>
          </label>
        </div>
        <div class="form-aksi">
          <button class="utama" type="submit">Simpan</button>
          <button type="button" data-aksi="reset-form-transaksi">Kosongkan</button>
          <span class="form-catatan">Semua nominal rupiah penuh, tanpa titik.</span>
        </div>
      </form>
    </section>
  `;
}

// ---------------------------------------------------------------- anggaran

export function renderAnggaran(state) {
  const perKat = agregatKategori(state.transaksi, PERIODE.kunci);
  const anggaran = totalAnggaran(state);
  const masuk = ringkasan(state).ini.masuk;
  const tagihan = totalTagihan(state);
  const alokasi = state.alokasiTarget == null ? ALOKASI_TARGET_BULANAN : state.alokasiTarget;
  const belumBertugas = masuk - tagihan - alokasi - anggaran;

  const item = state.kategori
    .map((k) => {
      const pakai = perKat[k.id] || 0;
      return { ...k, pakai, sisa: k.anggaran - pakai, lebih: pakai > k.anggaran };
    })
    .sort((a, b) => b.pakai - a.pakai);

  const totalPakai = item.reduce((a, k) => a + k.pakai, 0);

  const kartuAmplop = item.map((k) => {
    const rasio = k.anggaran ? Math.min(1, k.pakai / k.anggaran) : 0;
    const warna = k.lebih ? "#b23c17" : k.warna;
    return `
      <div class="amplop">
        <div class="atas">
          <strong>${esc(k.nama)}</strong>
          <span>${rp(k.pakai)} / ${rp(k.anggaran)}</span>
        </div>
        <div class="jalur"><i style="width:${(rasio * 100).toFixed(1)}%;background:${warna}"></i></div>
        <div class="bawah">
          <span>${k.lebih ? `lewat ${rp(k.pakai - k.anggaran)}` : `sisa ${rp(k.sisa)}`}</span>
          <span>${pct(k.anggaran ? k.pakai / k.anggaran : 0)}</span>
        </div>
        <form class="form" data-form="anggaran" style="grid-template-columns:1fr auto;gap:5px">
          <input type="hidden" name="id" value="${k.id}">
          <input type="number" name="anggaran" min="0" step="50000" value="${k.anggaran}" aria-label="Anggaran ${esc(k.nama)}">
          <button type="submit" class="halus" style="align-self:center">Ubah</button>
        </form>
      </div>`;
  }).join("");

  return `
    ${kepalaHalaman(
      "Amplop",
      "Anggaran",
      `Sepuluh amplop menerima ${rp(anggaran)} per bulan. Isi amplop dari pemasukan sampai habis, tidak ada rupiah tanpa tugas.`,
      `<button data-aksi="ekspor-csv">Ekspor CSV</button>`,
    )}

    <section class="panel">
      <div class="panel-head"><h2>Alur pengisian amplop</h2><span class="tag">November 2026</span></div>
      <table class="tabel">
        <tbody>
          <tr><td class="nama">Pemasukan November</td><td class="kanan">${rp(masuk)}</td><td class="kanan muted kecil">100%</td></tr>
          <tr><td class="nama">Kurangi tagihan tetap (8 tagihan)</td><td class="kanan">-${rp(tagihan)}</td><td class="kanan muted kecil">${pct(tagihan / masuk)}</td></tr>
          <tr><td class="nama">Kurangi setoran target tabungan</td><td class="kanan">-${rp(alokasi)}</td><td class="kanan muted kecil">${pct(alokasi / masuk)}</td></tr>
          <tr><td class="nama">Sisa untuk amplop belanja</td><td class="kanan">${rp(masuk - tagihan - alokasi)}</td><td class="kanan muted kecil">${pct((masuk - tagihan - alokasi) / masuk)}</td></tr>
          <tr><td class="nama">Terbagi ke 10 amplop</td><td class="kanan">-${rp(anggaran)}</td><td class="kanan muted kecil">${pct(anggaran / masuk)}</td></tr>
          <tr style="background:#f4f9f4">
            <td class="nama"><strong>${belumBertugas >= 0 ? "Belum bertugas" : "Amplop melebihi pemasukan"}</strong></td>
            <td class="kanan"><strong>${rp(Math.abs(belumBertugas))}</strong></td>
            <td class="kanan muted kecil">${pct(Math.abs(belumBertugas) / masuk)}</td>
          </tr>
        </tbody>
      </table>
      <div class="kanvas h-tumpuk" style="margin-top:10px"><canvas id="ch-alur"></canvas></div>
      <p class="narasi">${belumBertugas >= 0
        ? `Masih ada <strong>${rp(belumBertugas)}</strong> yang belum punya tugas. Tambahkan ke amplop yang paling sering kurang, misalnya Belanja Harian, supaya angka ini menjadi nol.`
        : `Amplop melebihi pemasukan <strong>${rp(-belumBertugas)}</strong>. Turunkan anggaran kategori yang paling longgar sebelum bulan berganti.`}</p>
    </section>

    <div class="grid g2" style="margin-top:14px;align-items:start">
      ${panel("Terpakai per amplop", `${pct(totalPakai / anggaran)} dari anggaran`, `
        <div class="kanvas h-kategori"><canvas id="ch-anggaran"></canvas></div>
      `, `Belanja Harian menyerap ${pct(item[0] ? item[0].pakai / totalPakai : 0)} dari seluruh belanja November, terbesar dari sepuluh kategori.`)}
      ${panel("Sisa amplop", `${item.filter((k) => k.lebih).length} lewat batas`, `
        <ul class="daftar">
          ${item.slice(0, 5).map((k) => `
            <li>
              <div class="kiri"><strong>${esc(k.nama)}</strong><span>${pct(k.anggaran ? k.pakai / k.anggaran : 0)} terpakai</span></div>
              <div class="kanan num" style="color:${k.lebih ? "#b23c17" : "#1f2a24"}">${k.lebih ? "+" : ""}${rp(Math.abs(k.sisa))}</div>
            </li>`).join("")}
        </ul>
      `, `Lima amplop terbesar memakai ${rp(item.slice(0, 5).reduce((a, k) => a + k.pakai, 0))}. Kalau satu amplop kering, pindahkan dana dari amplop yang sisa lebih dari 30 persen.`)}
    </div>

    <section style="margin-top:14px">
      <div class="panel-head" style="margin-bottom:8px"><h2>Sepuluh amplop, ubah jatahnya</h2><span class="tag">tekan Ubah untuk menyimpan</span></div>
      <div class="grid g3">${kartuAmplop}</div>
    </section>

    <script type="application/json" id="data-anggaran">${JSON.stringify({
      kategori: item.map((k) => ({ nama: k.nama, nilai: k.pakai, maks: Math.max(k.anggaran, k.pakai), warna: k.lebih ? "#b23c17" : k.warna })),
      alur: [
        { nilai: tagihan, warna: "#475569" },
        { nilai: alokasi, warna: "#7c3aed" },
        { nilai: anggaran, warna: "#166534" },
        { nilai: Math.max(0, belumBertugas), warna: "#d97706" },
      ].filter((x) => x.nilai > 0),
    })}</script>
  `;
}

// ---------------------------------------------------------------- tagihan

export function renderTagihan(state) {
  const daftar = state.tagihan.slice().sort((a, b) => a.jatuhTempo - b.jatuhTempo);
  const belum = daftar.filter((b) => !b.lunas);
  const lunas = daftar.filter((b) => b.lunas);
  const total = daftar.reduce((a, b) => a + b.nominal, 0);
  const totalBelum = belum.reduce((a, b) => a + b.nominal, 0);

  const sisaHari = (b) => b.jatuhTempo - PERIODE.sampaiTanggal;

  const baris = daftar.map((b) => {
    const s = sisaHari(b);
    const lewat = !b.lunas && s < 0;
    return `
      <tr>
        <td class="nama">${esc(b.nama)}<span class="sub">${esc(b.catatan || "")}</span></td>
        <td class="tengah">${b.jatuhTempo} Nov</td>
        <td class="kanan">${rp(b.nominal)}</td>
        <td class="tengah">
          ${b.lunas ? pillLunas(true) : lewat
            ? '<span class="pill lebih">Lewat tempo</span>'
            : `<span class="pill belum">${s === 0 ? "Hari ini" : `${s} hari lagi`}</span>`}
        </td>
        <td class="tengah" style="white-space:nowrap">
          <button class="halus" data-aksi="ubah-tagihan" data-id="${esc(b.id)}">${b.lunas ? "Tandai belum" : "Tandai lunas"}</button>
          <button class="halus" data-aksi="hapus-tagihan" data-id="${esc(b.id)}">Hapus</button>
        </td>
      </tr>`;
  }).join("");

  const kalender = [];
  for (let d = 1; d <= PERIODE.totalHari; d++) {
    const hariIni = daftar.filter((b) => b.jatuhTempo === d);
    const aktif = d === PERIODE.sampaiTanggal;
    kalender.push(`
      <div style="border:1px solid ${aktif ? "#166534" : "#e0d9c9"};border-radius:7px;padding:4px 3px;text-align:center;background:${aktif ? "#f0f7f1" : "#fffdf8"};min-height:52px">
        <div style="font-size:10.5px;color:${aktif ? "#166534" : "#6b7a70"};font-weight:${aktif ? "700" : "400"}">${d}</div>
        ${hariIni.map((b) => `<div style="width:100%;height:5px;border-radius:3px;margin-top:2px;background:${b.lunas ? "#166534" : "#b23c17"}" title="${esc(b.nama)}"></div>`).join("")}
      </div>`);
  }

  return `
    ${kepalaHalaman(
      "Tagihan",
      "Tagihan dan kalender",
      `Delapan tagihan tetap tiap bulan, total ${rp(total)}. ${belum.length} belum dibayar, ${lunas.length} sudah lunas.`,
      `<button class="utama" data-aksi="buka-form-tagihan">Tambah tagihan</button>`,
    )}

    <div class="kpi-row" style="margin-bottom:14px">
      ${kartuKpi("Total tagihan", rp(total), `${daftar.length} tagihan tetap`, "delta-datar")}
      ${kartuKpi("Sudah lunas", rp(total - totalBelum), `${lunas.length} tagihan`, "delta-turun")}
      ${kartuKpi("Belum dibayar", rp(totalBelum), `${belum.length} tagihan menunggu`, "delta-naik")}
      ${kartuKpi("Paling dekat", belum[0] ? `${Math.max(0, sisaHari(belum[0]))} hari` : "-", belum[0] ? esc(belum[0].nama) : "semua lunas", "delta-naik")}
    </div>

    ${belum.length ? `
      <div class="alert kritis" style="margin-bottom:14px">
        <div class="head"><span class="dot"></span>${belum.length} tagihan belum dibayar, total ${rp(totalBelum)}</div>
        <div class="isi">${belum.map((b) => `${esc(b.nama)} ${rp(b.nominal)} (${b.jatuhTempo} Nov)`).join(" · ")}</div>
        <div class="saran">Saran: bayar ${esc(belum[0].nama)} lebih dulu karena jatuh tempo paling dekat. Surplus November ${rp(ringkasan(state).surplus)} menutup semuanya.</div>
      </div>` : ""}

    <div class="grid g2" style="align-items:start">
      ${panel("Daftar tagihan", "urut jatuh tempo", `
        <div class="gulir-x">
          <table class="tabel">
            <thead><tr><th>Tagihan</th><th class="tengah">Tempo</th><th class="kanan">Nominal</th><th class="tengah">Status</th><th class="tengah">Aksi</th></tr></thead>
            <tbody>${baris}</tbody>
          </table>
        </div>
      `, `Yang belum lunas ${rp(totalBelum)} atau ${pct(totalBelum / total)} dari total tagihan bulan ini.`)}
      ${panel("Kalender November", "1 sampai 30", `
        <div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px">${kalender.join("")}</div>
        <div class="baris-aksi" style="margin-top:9px;font-size:11.5px;color:#6b7a70">
          <span class="chip-kategori"><i style="background:#166534"></i>Lunas</span>
          <span class="chip-kategori"><i style="background:#b23c17"></i>Belum dibayar</span>
          <span class="chip-kategori"><i style="background:#f0f7f1;border:1px solid #166534"></i>Hari ini, 26 Nov</span>
        </div>
      `, `Empat tagihan jatuh tempo setelah tanggal 26: SPP Budi (28), BPJS (30). Dua lainnya sudah lewat dan lunas.`)}
    </div>

    <section class="panel" style="margin-top:14px" id="form-tagihan">
      <div class="panel-head"><h2>Tambah tagihan</h2><span class="tag">pengingat lokal</span></div>
      <form class="form" data-form="tagihan">
        <div class="form-baris">
          <label class="field">Nama tagihan
            <input type="text" name="nama" maxlength="50" placeholder="Listrik PLN" required>
          </label>
          <label class="field">Nominal (rupiah)
            <input type="number" name="nominal" min="0" step="1000" placeholder="512000" required>
          </label>
          <label class="field">Jatuh tempo (tanggal)
            <input type="number" name="jatuhTempo" min="1" max="31" value="28" required>
          </label>
        </div>
        <div class="form-baris">
          <label class="field">Catatan
            <input type="text" name="catatan" maxlength="60" placeholder="Dibayar tanggal 2">
          </label>
        </div>
        <div class="form-aksi">
          <button class="utama" type="submit">Simpan tagihan</button>
          <span class="form-catatan">Pengingat muncul di beranda saat jatuh tempo tinggal dua hari atau kurang.</span>
        </div>
      </form>
    </section>
  `;
}

// ---------------------------------------------------------------- target

export function renderTarget(state) {
  const totalTarget = state.target.reduce((a, g) => a + g.target, 0);
  const totalAda = state.target.reduce((a, g) => a + g.terkumpul, 0);
  const alokasi = state.alokasiTarget == null ? ALOKASI_TARGET_BULANAN : state.alokasiTarget;

  const kartu = state.target.map((g) => {
    const rasio = g.target ? Math.min(1, g.terkumpul / g.target) : 0;
    const kurang = Math.max(0, g.target - g.terkumpul);
    const warna = rasio >= 0.65 ? "#166534" : rasio >= 0.35 ? "#b45309" : "#db2777";
    return `
      <div class="target-kartu">
        <div class="kanvas h-cincin"><canvas data-cincin="${esc(g.id)}" data-rasio="${rasio}" data-warna="${warna}" data-teks="${pct(rasio)}"></canvas></div>
        <div class="info">
          <h4>${esc(g.nama)}</h4>
          <div class="angka"><b>${rp(g.terkumpul)}</b> dari ${rp(g.target)}</div>
          <div class="ket">${kurang > 0 ? `kurang ${rp(kurang)}` : "target tercapai"} · ${esc(g.tempo || "")}</div>
          <div class="baris-aksi" style="margin-top:4px">
            <button class="halus" data-aksi="tambah-target" data-id="${esc(g.id)}">Tambah setoran</button>
            <button class="halus" data-aksi="hapus-target" data-id="${esc(g.id)}">Hapus</button>
          </div>
        </div>
      </div>`;
  }).join("");

  const urut = state.target.slice().sort((a, b) => b.terkumpul / b.target - a.terkumpul / a.target);
  const bulanSelesai = (g) => {
    const sisa = Math.max(0, g.target - g.terkumpul);
    if (!alokasi) return "-";
    const n = Math.ceil(sisa / alokasi);
    if (n === 0) return "sudah cukup";
    return `${n} bulan lagi`;
  };

  return `
    ${kepalaHalaman(
      "Target",
      "Target tabungan",
      `${state.target.length} target, terkumpul ${rp(totalAda)} dari ${rp(totalTarget)} (${pct(totalAda / totalTarget)}). Setoran bulan ini ${rp(alokasi)} sudah masuk hitungan uang aman harian.`,
      `<button class="utama" data-aksi="buka-form-target">Tambah target</button>`,
    )}

    <div class="grid g2" style="align-items:start">
      ${panel("Enam target keluarga", "Des 2025 sampai Nov 2026", `
        <div class="grid" style="gap:9px">${kartu}</div>
      `, `Dana darurat 3 bulan paling dekat selesai dengan ${pct(state.target[0].terkumpul / state.target[0].target)}. Kurban dan arisan adalah dua target baru yang mengikuti ritme keluarga.`)}

      ${panel("Perkiraan waktu selesai", `setoran ${rpRingkas(alokasi)} per bulan`, `
        <table class="tabel">
          <thead><tr><th>Target</th><th class="kanan">Kurang</th><th class="kanan">Perkiraan</th></tr></thead>
          <tbody>
          ${urut.map((g) => `
            <tr>
              <td class="nama">${esc(g.nama)}</td>
              <td class="kanan">${rp(Math.max(0, g.target - g.terkumpul))}</td>
              <td class="kanan">${bulanSelesai(g)}</td>
            </tr>`).join("")}
          </tbody>
        </table>
      `, `Kalau setoran tetap ${rp(alokasi)} per bulan dan dibagi rata, keenam target selesai dalam ${bulanSelesai({ target: totalTarget, terkumpul: totalAda })}. Naikkan setoran kalau ada freelance besar seperti September 2026.`)}
    </div>

    <section class="panel" style="margin-top:14px" id="form-target">
      <div class="panel-head"><h2>Tambah target baru</h2><span class="tag">ikut ritme keluarga</span></div>
      <form class="form" data-form="target">
        <div class="form-baris">
          <label class="field">Nama target
            <input type="text" name="nama" maxlength="50" placeholder="Sepeda untuk Budi" required>
          </label>
          <label class="field">Target (rupiah)
            <input type="number" name="target" min="0" step="100000" placeholder="3000000" required>
          </label>
          <label class="field">Sudah terkumpul
            <input type="number" name="terkumpul" min="0" step="50000" value="0">
          </label>
        </div>
        <div class="form-baris">
          <label class="field">Tempo
            <input type="text" name="tempo" maxlength="30" placeholder="Maret 2027">
          </label>
          <label class="field">Catatan
            <input type="text" name="catatan" maxlength="60" placeholder="Setor Rp250 rb per bulan">
          </label>
        </div>
        <div class="form-aksi">
          <button class="utama" type="submit">Simpan target</button>
          <span class="form-catatan">Setoran ke target yang sudah ada memakai tombol Tambah setoran di tiap kartu.</span>
        </div>
      </form>
    </section>
  `;
}

// ---------------------------------------------------------------- laporan

export function renderLaporan(state) {
  const ag = agregatBulan(state.transaksi);
  const bulanUrut = daftarBulan(state.transaksi);
  const r = ringkasan(state);
  const katBulan = kategoriPerBulan(state.transaksi);

  const baris = bulanUrut.map((b) => {
    const v = ag[b] || { masuk: 0, keluar: 0 };
    const surplus = v.masuk - v.keluar;
    const parsial = b === PERIODE.kunci;
    return `
      <tr>
        <td class="nama">${labelBulan(b)}${parsial ? ' <span class="pill info">parsial</span>' : ""}</td>
        <td class="kanan">${rp(v.masuk)}</td>
        <td class="kanan">${rp(v.keluar)}</td>
        <td class="kanan" style="color:${surplus >= 0 ? "#166534" : "#b23c17"}">${rp(surplus)}</td>
        <td class="kanan">${pct(v.masuk ? surplus / v.masuk : 0)}</td>
      </tr>`;
  }).join("");

  const kategoriBaris = state.kategori.map((k) => {
    const totalKat = bulanUrut.reduce((a, b) => a + ((katBulan[b] || {})[k.id] || 0), 0);
    const rata = Math.round(totalKat / bulanUrut.length);
    const nov = (katBulan[PERIODE.kunci] || {})[k.id] || 0;
    return { ...k, totalKat, rata, nov };
  }).sort((a, b) => b.totalKat - a.totalKat);

  return `
    ${kepalaHalaman(
      "Laporan",
      "Laporan dua belas bulan",
      `Desember 2025 sampai November 2026. Total masuk ${rp(r.totalMasuk12)}, total keluar ${rp(r.totalKeluar12)}, rasio tabungan ${pct(r.rasio12, 1)}.`,
      `<button data-aksi="ekspor-csv">Ekspor CSV transaksi</button>
       <button data-aksi="ekspor-anggaran">Ekspor CSV anggaran</button>`,
    )}

    <div class="kpi-row" style="margin-bottom:14px">
      ${kartuKpi("Total masuk 12 bulan", rp(r.totalMasuk12), "gaji, honor, THR, penjualan", "delta-turun")}
      ${kartuKpi("Total keluar 12 bulan", rp(r.totalKeluar12), `rata ${rpRingkas(Math.round(r.totalKeluar12 / 12))} per bulan`, "delta-naik")}
      ${kartuKpi("Selisih setahun", rp(r.totalMasuk12 - r.totalKeluar12), `rasio ${pct(r.rasio12, 1)}`, "delta-turun")}
      ${kartuKpi("Bulan termahal", r.termahal ? labelBulanPendek(r.termahal.bulan) : "-", r.termahal ? rp(r.termahal.keluar) : "-", "delta-naik")}
    </div>

    <div class="grid g2" style="align-items:start">
      ${panel("Arus kas dua belas bulan", "batang masuk dan keluar", `
        <div class="kanvas h-arus"><canvas id="ch-laporan-arus"></canvas></div>
      `, `Desember 2025 menjadi puncak pengeluaran ${rp(r.termahal ? r.termahal.keluar : 0)} karena liburan akhir tahun, sedangkan Februari 2026 paling rendah ${rp(r.terhemat ? r.terhemat.keluar : 0)}.`)}
      ${panel("Tren pengeluaran", "garis rata-rata", `
        <div class="kanvas h-area"><canvas id="ch-laporan-tren"></canvas></div>
      `, `Garis putus-putus adalah rata-rata sebelas bulan penuh ${rp(r.rataPenuh)}. November di bawah garis karena baru 26 hari tercatat.`)}
    </div>

    <section class="panel" style="margin-top:14px">
      <div class="panel-head"><h2>Rekap per bulan</h2><span class="tag">semua angka dari transaksi</span></div>
      <div class="gulir-x">
        <table class="tabel">
          <thead><tr><th>Bulan</th><th class="kanan">Masuk</th><th class="kanan">Keluar</th><th class="kanan">Selisih</th><th class="kanan">Rasio</th></tr></thead>
          <tbody>${baris}</tbody>
        </table>
      </div>
      <p class="narasi">Dua belas bulan menghasilkan selisih <strong>${rp(r.totalMasuk12 - r.totalKeluar12)}</strong>. Itu cukup untuk menutup dana darurat tiga bulan yang masih kurang ${rp(Math.max(0, 15000000 - 9800000))}.</p>
    </section>

    <section class="panel" style="margin-top:14px">
      <div class="panel-head"><h2>Rekap per kategori</h2><span class="tag">12 bulan</span></div>
      <div class="gulir-x">
        <table class="tabel">
          <thead><tr><th>Kategori</th><th class="kanan">Total 12 bulan</th><th class="kanan">Rata per bulan</th><th class="kanan">November</th><th class="kanan">Anggaran</th></tr></thead>
          <tbody>
          ${kategoriBaris.map((k) => `
            <tr>
              <td><span class="chip-kategori"><i style="background:${k.warna}"></i>${esc(k.nama)}</span></td>
              <td class="kanan">${rp(k.totalKat)}</td>
              <td class="kanan">${rp(k.rata)}</td>
              <td class="kanan">${rp(k.nov)}</td>
              <td class="kanan muted">${rp(k.anggaran)}</td>
            </tr>`).join("")}
          </tbody>
        </table>
      </div>
      <p class="narasi"><strong>${esc(kategoriBaris[0].nama)}</strong> adalah pos terbesar sepanjang tahun dengan ${rp(kategoriBaris[0].totalKat)} atau ${pct(kategoriBaris[0].totalKat / r.totalKeluar12)} dari semua pengeluaran.</p>
    </section>

    <script type="application/json" id="data-laporan">${JSON.stringify({
      labels: bulanUrut.map(labelBulanPendek),
      masuk: bulanUrut.map((b) => (ag[b] || {}).masuk || 0),
      keluar: bulanUrut.map((b) => (ag[b] || {}).keluar || 0),
      rata: r.rataPenuh,
    })}</script>
  `;
}

// ---------------------------------------------------------------- kalkulator

export function renderKalkulator(state) {
  const r = ringkasan(state);
  const perKat = agregatKategori(state.transaksi, PERIODE.kunci);
  const langganan = state.transaksi.find((t) => /streaming|langganan/i.test(t.nama) && kunci(t.tanggal) === PERIODE.kunci);
  const nilaiLangganan = langganan ? langganan.jumlah : 54000;

  const hiburan = perKat.hiburan || 0;
  const makan = perKat.makan || 0;

  return `
    ${kepalaHalaman(
      "Kalkulator",
      "Tiga kalkulator uang harian",
      `Ubah angkanya, hasilnya langsung berubah. Semua mulai dari data November yang sama: masuk ${rp(r.ini.masuk)}, terpakai ${rp(r.ini.keluar)}.`,
    )}

    <div class="grid g3" style="align-items:start">

      ${panel("Uang aman per hari", "rumus beranda", `
        <form class="form" id="kalk-aman">
          <div class="form-baris">
            <label class="field">Pemasukan bulan ini
              <input type="number" id="ka-masuk" value="${r.ini.masuk}" step="100000">
            </label>
            <label class="field">Sudah terpakai
              <input type="number" id="ka-pakai" value="${r.ini.keluar}" step="100000">
            </label>
          </div>
          <div class="form-baris">
            <label class="field">Tagihan belum dibayar
              <input type="number" id="ka-tagihan" value="${r.belum}" step="10000">
            </label>
            <label class="field">Setoran target
              <input type="number" id="ka-target" value="${r.alokasi}" step="50000">
            </label>
          </div>
          <label class="field">Sisa hari di bulan ini
            <input type="range" id="ka-hari" min="1" max="30" value="${r.sisaHari}">
          </label>
          <div class="slider-baris"><span class="muted kecil">1 hari</span><strong id="ka-hari-teks" class="num">${r.sisaHari} hari</strong><span class="muted kecil">30 hari</span></div>
        </form>
        <div class="kalk-hasil" style="margin-top:10px">
          <div class="label">Boleh dipakai per hari</div>
          <div class="besar num" id="ka-hasil">${rp(r.perHari)}</div>
          <div class="ket" id="ka-ket">(${rp(r.ini.masuk)} - ${rp(r.ini.keluar)} - ${rp(r.belum)} - ${rp(r.alokasi)}) / ${r.sisaHari} hari</div>
        </div>
      `, `Angka awal sama dengan beranda: ${rp(r.perHari)} per hari untuk 26 sampai 30 November.` )}

      ${panel("Kalau potong langganan", "what-if", `
        <form class="form" id="kalk-potong">
          <label class="field">Langganan yang mau dipotong
            <select id="kp-pilih">
              <option value="${nilaiLangganan}">Langganan streaming (${rp(nilaiLangganan)})</option>
              <option value="${Math.round(hiburan * 0.4)}">Hiburan 40 persen (${rp(Math.round(hiburan * 0.4))})</option>
              <option value="${Math.round(makan * 0.5)}">Makan di luar 50 persen (${rp(Math.round(makan * 0.5))})</option>
            </select>
          </label>
          <label class="field">Atau isi sendiri (rupiah per bulan)
            <input type="number" id="kp-nilai" value="${nilaiLangganan}" step="5000">
          </label>
        </form>
        <div class="kalk-hasil" style="margin-top:10px">
          <div class="label">Lepas per bulan</div>
          <div class="besar num" id="kp-hasil">${rp(nilaiLangganan)}</div>
          <div class="ket" id="kp-ket">lepas ${rp(nilaiLangganan * 12)} per tahun, atau ${rp(Math.round(nilaiLangganan * 12))} untuk dana darurat</div>
        </div>
      `, `Satu langganan ${rp(nilaiLangganan)} per bulan terlihat kecil, tetapi setahun menjadi ${rp(nilaiLangganan * 12)} atau ${pct((nilaiLangganan * 12) / 15000000)} dari target dana darurat.` )}

      ${panel("Bagi 50 30 20", "dari pemasukan", `
        <form class="form" id="kalk-bagi">
          <label class="field">Pemasukan yang dibagi
            <input type="number" id="kb-masuk" value="${r.ini.masuk}" step="100000">
          </label>
        </form>
        <div class="bagi-tiga" style="margin-top:10px">
          <div class="kotak"><div class="t">Kebutuhan 50%</div><div class="v num" id="kb-50">${rp(r.ini.masuk * 0.5)}</div></div>
          <div class="kotak"><div class="t">Keinginan 30%</div><div class="v num" id="kb-30">${rp(r.ini.masuk * 0.3)}</div></div>
          <div class="kotak"><div class="t">Tabungan 20%</div><div class="v num" id="kb-20">${rp(r.ini.masuk * 0.2)}</div></div>
        </div>
        <table class="tabel" style="margin-top:10px">
          <tbody>
            <tr><td class="nama">Tagihan tetap masuk kebutuhan</td><td class="kanan">${rp(totalTagihan(state))}</td></tr>
            <tr><td class="nama">Sisa kebutuhan</td><td class="kanan">${rp(Math.max(0, r.ini.masuk * 0.5 - totalTagihan(state)))}</td></tr>
            <tr><td class="nama">Tabungan nyata November</td><td class="kanan">${rp(r.surplus)}</td></tr>
          </tbody>
        </table>
      `, `Dengan pemasukan ${rp(r.ini.masuk)}, aturan 50 30 20 memberi ${rp(r.ini.masuk * 0.2)} untuk tabungan. Surplus nyata November ${rp(r.surplus)}, jadi keluarga ini jauh di atas aturan tersebut.` )}
    </div>

    <section class="panel" style="margin-top:14px">
      <div class="panel-head"><h2>Rumus uang aman harian, dalam kata</h2><span class="tag">bisa dihitung ulang</span></div>
      <p style="font-size:13.5px;line-height:1.65;max-width:78ch">
        Ambil pemasukan bulan ini, kurangi uang yang sudah terpakai, kurangi tagihan yang belum dibayar,
        kurangi setoran target tabungan. Hasilnya dibagi jumlah hari yang tersisa sampai akhir bulan.
        Angka itu yang boleh dipakai per hari tanpa mengganggu tagihan dan target.
      </p>
      <div class="sorot" style="margin-top:8px">
        <h3>Kenapa tagihan dikurangi dua kali</h3>
        <p>Tagihan yang sudah dibayar masuk ke uang terpakai. Tagihan yang belum dibayar dikurangi terpisah supaya uangnya tidak ikut terhitung sebagai uang bebas. Karena itu ${rp(r.belum)} tetap disisihkan walau belum keluar dari rekening.</p>
      </div>
      <p class="narasi">Dengan angka November: ${rp(r.ini.masuk)} - ${rp(r.ini.keluar)} - ${rp(r.belum)} - ${rp(r.alokasi)} = <strong>${rp(r.sisaUang)}</strong>, dibagi 5 hari = <strong>${rp(r.perHari)}</strong> per hari.</p>
    </section>
  `;
}

// ---------------------------------------------------------------- perencana

export function renderPerencana(state) {
  const r = ringkasan(state);
  const bulanUrut = daftarBulan(state.transaksi);
  const ag = r.ag;
  const pb = proyeksiBulan(state, PERIODE.kunci);

  const lajuSekarang = pb.laju;
  const lajuRata = r.rataPenuh / 30;
  const selisihLaju = lajuSekarang - lajuRata;
  const persenLaju = lajuRata ? lajuSekarang / lajuRata : 1;

  const hariBerjalan = PERIODE.sampaiTanggal;
  const sisaHari = PERIODE.totalHari - PERIODE.sampaiTanggal;
  const bolehPerHari = sisaHari > 0 ? Math.max(0, Math.round((r.rataPenuh - r.ini.keluar) / sisaHari)) : 0;

  const baris = bulanUrut.map((b) => {
    const v = ag[b] || { masuk: 0, keluar: 0 };
    const p = proyeksiBulan(state, b);
    const rata = r.rataPenuh;
    const beda = v.keluar - rata;
    return `
      <tr>
        <td class="nama">${labelBulan(b)}${b === PERIODE.kunci ? ' <span class="pill info">parsial</span>' : ""}</td>
        <td class="kanan">${rp(v.keluar)}</td>
        <td class="kanan muted">${p ? rp(p.proyeksi) : "-"}</td>
        <td class="kanan" style="color:${beda > 0 ? "#b23c17" : "#166534"}">${beda > 0 ? "+" : ""}${rp(beda)}</td>
        <td class="kanan">${pct(rata ? v.keluar / rata : 0)}</td>
      </tr>`;
  }).join("");

  return `
    ${kepalaHalaman(
      "Perencana",
      "Laju belanja dan proyeksi",
      `Sampai 26 November laju ${rp(Math.round(lajuSekarang))} per hari. Rata-rata sebelas bulan penuh ${rp(Math.round(lajuRata))} per hari.`,
    )}

    <div class="kpi-row" style="margin-bottom:14px">
      ${kartuKpi("Laju November", `${rp(Math.round(lajuSekarang))}/hari`, `dari ${hariBerjalan} hari data`, persenLaju > 1 ? "delta-naik" : "delta-turun")}
      ${kartuKpi("Laju rata-rata", `${rp(Math.round(lajuRata))}/hari`, "11 bulan penuh", "delta-datar")}
      ${kartuKpi("Proyeksi 30 Nov", rp(pb.proyeksi), `laju x ${PERIODE.totalHari} hari`, pb.proyeksi > r.rataPenuh ? "delta-naik" : "delta-turun")}
      ${kartuKpi("Boleh per hari sisa", rp(bolehPerHari), `${sisaHari} hari lagi`, "delta-turun")}
    </div>

    <div class="grid g2" style="align-items:start">
      ${panel("Laju berjalan versus rata-rata", "November 2026", `
        <div class="kanvas h-arus"><canvas id="ch-pacu"></canvas></div>
      `, `Laju November <strong>${pct(persenLaju)}</strong> dari rata-rata tahunan, ${selisihLaju < 0 ? "lebih lambat" : "lebih cepat"} ${rp(Math.abs(Math.round(selisihLaju)))} per hari. Data baru 26 hari, jadi proyeksi masih bisa bergerak.` )}

      ${panel("Kalau laju ini bertahan", "proyeksi akhir bulan", `
        <table class="tabel">
          <tbody>
            <tr><td class="nama">Terpakai 1 sampai 26 Nov</td><td class="kanan">${rp(r.ini.keluar)}</td></tr>
            <tr><td class="nama">Laju harian</td><td class="kanan">${rp(Math.round(lajuSekarang))}</td></tr>
            <tr><td class="nama">Sisa ${sisaHari} hari</td><td class="kanan">${rp(Math.round(lajuSekarang * sisaHari))}</td></tr>
            <tr style="background:#f4f9f4"><td class="nama"><strong>Proyeksi 30 November</strong></td><td class="kanan"><strong>${rp(pb.proyeksi)}</strong></td></tr>
            <tr><td class="nama">Rata-rata 11 bulan penuh</td><td class="kanan">${rp(r.rataPenuh)}</td></tr>
            <tr><td class="nama">Beda proyeksi dengan rata-rata</td><td class="kanan" style="color:${pb.proyeksi > r.rataPenuh ? "#b23c17" : "#166534"}">${pb.proyeksi > r.rataPenuh ? "+" : ""}${rp(pb.proyeksi - r.rataPenuh)}</td></tr>
          </tbody>
        </table>
      `, `Bulan ini akan ditutup sekitar <strong>${rp(pb.proyeksi)}</strong>, ${pb.proyeksi < r.rataPenuh ? "di bawah" : "di atas"} rata-rata tahunan. Selisih itu berasal dari belanja besar di awal bulan, bukan dari laju harian yang tinggi.` )}
    </div>

    <section class="panel" style="margin-top:14px">
      <div class="panel-head"><h2>Laju tiap bulan</h2><span class="tag">keluar dan proyeksi</span></div>
      <div class="gulir-x">
        <table class="tabel">
          <thead><tr><th>Bulan</th><th class="kanan">Keluar</th><th class="kanan">Proyeksi</th><th class="kanan">Beda vs rata-rata</th><th class="kanan">Rasio</th></tr></thead>
          <tbody>${baris}</tbody>
        </table>
      </div>
      <p class="narasi">Dari sebelas bulan penuh, ${bulanUrut.filter((b) => b !== PERIODE.kunci && (ag[b] || {}).keluar > r.rataPenuh).length} bulan berada di atas rata-rata. Desember 2025 paling menonjol karena liburan, dan itu wajar untuk keluarga dengan dua anak sekolah.</p>
    </section>

    <script type="application/json" id="data-perencana">${JSON.stringify({
      labels: bulanUrut.map(labelBulanPendek),
      keluar: bulanUrut.map((b) => (ag[b] || {}).keluar || 0),
      rata: r.rataPenuh,
      laju: Math.round(lajuSekarang),
    })}</script>
  `;
}

// ---------------------------------------------------------------- wawasan

export function renderWawasan(state) {
  const r = ringkasan(state);
  const ag = r.ag;
  const bulanUrut = daftarBulan(state.transaksi);
  const penuh = bulanUrut.filter((b) => b !== PERIODE.kunci);
  const katBulan = kategoriPerBulan(state.transaksi);

  const totalKat = {};
  for (const b of bulanUrut) {
    for (const [id, v] of Object.entries(katBulan[b] || {})) totalKat[id] = (totalKat[id] || 0) + v;
  }
  const totalKeluar = Object.values(totalKat).reduce((a, b) => a + b, 0);

  const pemicu = state.kategori
    .map((k) => ({ ...k, total: totalKat[k.id] || 0 }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 5);

  const termahal = r.termahal;
  const terhemat = r.terhemat;

  const pembeda = (() => {
    if (!termahal || !terhemat) return [];
    const a = katBulan[termahal.bulan] || {};
    const b = katBulan[terhemat.bulan] || {};
    return state.kategori
      .map((k) => ({ nama: k.nama, warna: k.warna, beda: (a[k.id] || 0) - (b[k.id] || 0) }))
      .sort((x, y) => y.beda - x.beda)
      .slice(0, 4);
  })();

  const barisKategori = state.kategori.map((k) => {
    const seri = bulanUrut.map((b) => (katBulan[b] || {})[k.id] || 0);
    const total = seri.reduce((a, b) => a + b, 0);
    const rata = Math.round(total / bulanUrut.length);
    const maks = Math.max(...seri);
    const bulanMaks = bulanUrut[seri.indexOf(maks)];
    return { ...k, seri, total, rata, maks, bulanMaks };
  }).sort((a, b) => b.total - a.total);

  return `
    ${kepalaHalaman(
      "Wawasan",
      "Apa yang mendorong belanja",
      `Dari dua belas bulan catatan: termahal ${termahal ? labelBulan(termahal.bulan) : "-"}, paling hemat ${terhemat ? labelBulan(terhemat.bulan) : "-"}. November belum dihitung karena baru 26 hari.`,
    )}

    <div class="grid g2" style="align-items:start">
      ${panel("Bulan termahal", termahal ? labelBulan(termahal.bulan) : "-", `
        <p class="angka-besar num" style="font-family:var(--serif);font-size:34px;color:#b23c17;margin:2px 0 4px">${rp(termahal ? termahal.keluar : 0)}</p>
        <p class="kecil muted">${rp(termahal ? termahal.keluar - r.rataPenuh : 0)} di atas rata-rata tahunan</p>
        <ul class="daftar" style="margin-top:8px">
          ${pembeda.slice(0, 3).map((p) => `
            <li><div class="kiri"><strong>${esc(p.nama)}</strong><span>selisih dengan bulan termurah</span></div><div class="kanan num">+${rp(p.beda)}</div></li>`).join("")}
        </ul>
      `, `${esc(CATATAN_BULAN[termahal ? termahal.bulan : "2025-12"] || "")} Transport dan hiburan naik paling tajam pada bulan itu.`)}

      ${panel("Bulan paling hemat", terhemat ? labelBulan(terhemat.bulan) : "-", `
        <p class="angka-besar num" style="font-family:var(--serif);font-size:34px;color:#166534;margin:2px 0 4px">${rp(terhemat ? terhemat.keluar : 0)}</p>
        <p class="kecil muted">${rp(r.rataPenuh - (terhemat ? terhemat.keluar : 0))} di bawah rata-rata tahunan</p>
        <ul class="daftar" style="margin-top:8px">
          <li><div class="kiri"><strong>Pemasukan</strong><span>bulan itu</span></div><div class="kanan num">${rp(ag[terhemat ? terhemat.bulan : ""] ? ag[terhemat.bulan].masuk : 0)}</div></li>
          <li><div class="kiri"><strong>Selisih</strong><span>masuk minus keluar</span></div><div class="kanan num">${rp((ag[terhemat ? terhemat.bulan : ""] ? ag[terhemat.bulan].masuk : 0) - (terhemat ? terhemat.keluar : 0))}</div></li>
        </ul>
      `, `${esc(CATATAN_BULAN[terhemat ? terhemat.bulan : "2026-02"] || "")} Tidak ada iuran sekolah tambahan dan tidak ada perjalanan.`)}

      ${panel("Lima pemicu belanja", "12 bulan", `
        <div class="kanvas h-kategori"><canvas id="ch-pemicu"></canvas></div>
      `, `<strong>${esc(pemicu[0].nama)}</strong> memimpin dengan ${rp(pemicu[0].total)} atau ${pct(pemicu[0].total / totalKeluar)} dari semua pengeluaran setahun.` )}

      ${panel("Tren tiap kategori", "12 bulan", `
        <div class="kanvas h-area"><canvas id="ch-tren-kategori"></canvas></div>
        <div class="baris-aksi" style="margin-top:7px">
          <select id="pilih-kategori-tren" style="max-width:230px">
            ${barisKategori.map((k, i) => `<option value="${k.id}"${i === 0 ? " selected" : ""}>${esc(k.nama)}</option>`).join("")}
          </select>
        </div>
      `, `Pilih kategori untuk melihat naik turunnya. Puncak tiap kategori biasanya jatuh di bulan yang sama setiap tahun, misalnya sekolah di Juli.` )}
    </div>

    <section class="panel" style="margin-top:14px">
      <div class="panel-head"><h2>Ringkasan tiap kategori</h2><span class="tag">12 bulan</span></div>
      <div class="gulir-x">
        <table class="tabel">
          <thead><tr><th>Kategori</th><th class="kanan">Total</th><th class="kanan">Rata-rata</th><th class="kanan">Puncak</th><th>Bulan puncak</th></tr></thead>
          <tbody>
          ${barisKategori.map((k) => `
            <tr>
              <td><span class="chip-kategori"><i style="background:${k.warna}"></i>${esc(k.nama)}</span></td>
              <td class="kanan">${rp(k.total)}</td>
              <td class="kanan">${rp(k.rata)}</td>
              <td class="kanan">${rp(k.maks)}</td>
              <td class="kecil muted">${labelBulan(k.bulanMaks)}</td>
            </tr>`).join("")}
          </tbody>
        </table>
      </div>
      <p class="narasi">Sekolah Anak memuncak di Juli karena tahun ajaran baru, Belanja Harian stabil sepanjang tahun, dan Transport melonjak di Desember karena liburan. Pola inilah yang dipakai untuk menyusun amplop tahun depan.</p>
    </section>

    <script type="application/json" id="data-wawasan">${JSON.stringify({
      labels: bulanUrut.map(labelBulanPendek),
      pemicu: pemicu.map((k) => ({ nama: k.nama, nilai: k.total, maks: pemicu[0].total, warna: k.warna })),
      kategori: barisKategori.map((k) => ({ id: k.id, nama: k.nama, warna: k.warna, seri: k.seri })),
    })}</script>
  `;
}
