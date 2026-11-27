// charts.js - grafik kanvas sederhana, tanpa pustaka luar, tanpa jaringan.
// Semua grafik menggambar ulang saat ukuran berubah supaya tajam di HP
// maupun di layar 1280 px.

const FONT = "13px ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
const FONT_KECIL = "11px ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
const FONT_TEBAL = "600 13px ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
const TINTA = "#1f2a24";
const TINTA_LEMBUT = "#6b7a70";
const GARIS = "#e3ddd0";

/** Siapkan kanvas dengan rasio piksel perangkat. */
function siapkan(el) {
  const cssW = el.clientWidth || 640;
  const cssH = el.clientHeight || 260;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  el.width = Math.round(cssW * dpr);
  el.height = Math.round(cssH * dpr);
  const ctx = el.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cssW, cssH);
  ctx.font = FONT;
  ctx.textBaseline = "middle";
  return { ctx, w: cssW, h: cssH };
}

/** Gambar ulang saat elemen berubah ukuran, sekali pasang. */
function pantau(el, gambar) {
  gambar();
  if (el._pantau) return;
  let t = null;
  const ro = new ResizeObserver(() => {
    clearTimeout(t);
    t = setTimeout(gambar, 90);
  });
  ro.observe(el);
  el._pantau = ro;
}

function bulat(ctx, x, y, w, h, r) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

/**
 * Grafik batang berpasangan plus satu garis saldo.
 * opsi: { labels, batang: [{nilai:[], warna, nama}], garis: {nilai:[], warna, nama},
 *         format(n), tinggiLabel, tandaIndeks }
 */
export function grafikArus(el, opsi) {
  if (!el) return;
  pantau(el, () => {
    const { ctx, w, h } = siapkan(el);
    const padKiri = 46, padKanan = 10, padAtas = 22, padBawah = 34;
    const lebar = w - padKiri - padKanan;
    const tinggi = h - padAtas - padBawah;
    if (lebar <= 10 || tinggi <= 10) return;

    const semua = [];
    opsi.batang.forEach((b) => b.nilai.forEach((v) => semua.push(v)));
    if (opsi.garis) opsi.garis.nilai.forEach((v) => semua.push(v));
    const maks = Math.max(...semua, 1);
    const puncak = Math.ceil(maks / 5000000) * 5000000 || 5000000;

    // garis bantu horizontal
    ctx.strokeStyle = GARIS;
    ctx.fillStyle = TINTA_LEMBUT;
    ctx.font = FONT_KECIL;
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = padAtas + (tinggi * i) / 4;
      ctx.beginPath();
      ctx.moveTo(padKiri, y);
      ctx.lineTo(padKiri + lebar, y);
      ctx.stroke();
      const nilai = puncak - (puncak * i) / 4;
      ctx.textAlign = "right";
      ctx.fillText(opsi.format(nilai), padKiri - 8, y);
    }

    const n = opsi.labels.length;
    const slot = lebar / n;
    const lebarBatang = Math.max(3, Math.min(13, slot / (opsi.batang.length + 1.2)));

    opsi.batang.forEach((seri, si) => {
      ctx.fillStyle = seri.warna;
      seri.nilai.forEach((v, i) => {
        const tinggiBatang = (v / puncak) * tinggi;
        const x = padKiri + slot * i + slot / 2 - (opsi.batang.length * lebarBatang) / 2 + si * lebarBatang;
        const y = padAtas + tinggi - tinggiBatang;
        bulat(ctx, x, y, lebarBatang - 1.5, Math.max(1.5, tinggiBatang), 2.4);
        ctx.fill();
      });
    });

    if (opsi.garis) {
      ctx.strokeStyle = opsi.garis.warna;
      ctx.lineWidth = 2;
      ctx.lineJoin = "round";
      ctx.beginPath();
      opsi.garis.nilai.forEach((v, i) => {
        const x = padKiri + slot * i + slot / 2;
        const y = padAtas + tinggi - (v / puncak) * tinggi;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.fillStyle = opsi.garis.warna;
      opsi.garis.nilai.forEach((v, i) => {
        const x = padKiri + slot * i + slot / 2;
        const y = padAtas + tinggi - (v / puncak) * tinggi;
        ctx.beginPath();
        ctx.arc(x, y, 2.6, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // label bulan: hitung dulu berapa yang muat, supaya tidak pernah
    // bertumpuk di panel sempit maupun lebar
    ctx.font = FONT_KECIL;
    const lebarLabel = opsi.labels.reduce((a, s) => Math.max(a, ctx.measureText(String(s)).width), 0);
    const ruangPerLabel = lebarLabel + 10;
    const muat = Math.max(1, Math.floor(lebar / ruangPerLabel));
    const langkah = Math.max(1, Math.ceil(n / muat));
    const indeksTanda = opsi.tandaIndeks;

    ctx.textAlign = "center";
    opsi.labels.forEach((lab, i) => {
      const wajib = i === indeksTanda || i === n - 1 || i === 0;
      if (!wajib && i % langkah !== 0) return;
      // jangan tabrak label wajib yang sudah digambar sebelumnya
      if (i === indeksTanda && indeksTanda !== 0 && indeksTanda !== n - 1 && (indeksTanda % langkah !== 0)) {
        const kiri = padKiri + slot * (indeksTanda - 1) + slot / 2;
        const kanan = padKiri + slot * (indeksTanda + 1) + slot / 2;
        const x = padKiri + slot * i + slot / 2;
        if (x - kiri < ruangPerLabel || kanan - x < ruangPerLabel) return;
      }
      const x = padKiri + slot * i + slot / 2;
      if (i === indeksTanda) {
        ctx.fillStyle = "#0e3b2a";
        ctx.font = FONT_TEBAL;
      } else {
        ctx.fillStyle = TINTA_LEMBUT;
        ctx.font = FONT_KECIL;
      }
      ctx.fillText(lab, x, h - 14);
    });
  });
}

/**
 * Batang horizontal untuk kategori.
 * opsi: { item: [{nama, nilai, maks, warna, keterangan}], format(n) }
 */
export function grafikBatangKategori(el, opsi) {
  if (!el) return;
  pantau(el, () => {
    const { ctx, w, h } = siapkan(el);
    const item = opsi.item;
    if (!item.length) return;
    const baris = item.length;
    const tinggiBaris = Math.max(22, Math.min(34, (h - 8) / baris));
    const labelW = Math.min(132, Math.max(84, w * 0.3));
    const nilaiW = 78;
    const jalur = Math.max(20, w - labelW - nilaiW - 12);

    item.forEach((it, i) => {
      const y = 4 + i * tinggiBaris;
      const tengah = y + tinggiBaris / 2;
      ctx.textAlign = "left";
      ctx.fillStyle = TINTA;
      ctx.font = FONT_KECIL;
      ctx.fillText(it.nama.length > 19 ? it.nama.slice(0, 18) + "." : it.nama, 0, tengah);

      const x0 = labelW;
      const tinggiBatang = Math.max(7, tinggiBaris - 13);
      ctx.fillStyle = "#efe9dc";
      bulat(ctx, x0, tengah - tinggiBatang / 2, jalur, tinggiBatang, tinggiBatang / 2);
      ctx.fill();

      const rasio = Math.max(0.008, Math.min(1, it.nilai / it.maks));
      ctx.fillStyle = it.warna;
      bulat(ctx, x0, tengah - tinggiBatang / 2, jalur * rasio, tinggiBatang, tinggiBatang / 2);
      ctx.fill();

      ctx.textAlign = "right";
      ctx.fillStyle = it.lebih ? "#b23c17" : TINTA;
      ctx.font = FONT_KECIL;
      ctx.fillText(opsi.format(it.nilai), w, tengah);
    });
  });
}

/**
 * Donat untuk komposisi (siapa belanja berapa).
 * opsi: { bagian: [{nama, nilai, warna}], tengah: {nilai, label} }
 */
export function grafikDonat(el, opsi) {
  if (!el) return;
  pantau(el, () => {
    const { ctx, w, h } = siapkan(el);
    const total = opsi.bagian.reduce((a, b) => a + b.nilai, 0) || 1;
    const cx = Math.min(w * 0.34, h * 0.52);
    const cy = h / 2;
    const luar = Math.max(30, Math.min(h / 2 - 8, w * 0.3));
    const dalam = luar * 0.62;
    let mulai = -Math.PI / 2;
    opsi.bagian.forEach((b) => {
      const sudut = (b.nilai / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx, cy, luar, mulai, mulai + sudut);
      ctx.arc(cx, cy, dalam, mulai + sudut, mulai, true);
      ctx.closePath();
      ctx.fillStyle = b.warna;
      ctx.fill();
      mulai += sudut;
    });
    ctx.textAlign = "center";
    ctx.fillStyle = TINTA;
    ctx.font = FONT_TEBAL;
    ctx.fillText(opsi.tengah.nilai, cx, cy - 6);
    ctx.fillStyle = TINTA_LEMBUT;
    ctx.font = FONT_KECIL;
    ctx.fillText(opsi.tengah.label, cx, cy + 11);

    // legenda
    const xLeg = cx + luar + 18;
    const ruang = w - xLeg - 4;
    if (ruang > 70) {
      const tinggiItem = Math.min(24, (h - 10) / opsi.bagian.length);
      opsi.bagian.forEach((b, i) => {
        const y = 10 + i * tinggiItem + tinggiItem / 2;
        ctx.fillStyle = b.warna;
        bulat(ctx, xLeg, y - 4, 8, 8, 2);
        ctx.fill();
        ctx.textAlign = "left";
        ctx.fillStyle = TINTA;
        ctx.font = FONT_KECIL;
        const nama = b.nama.length > 14 ? b.nama.slice(0, 13) + "." : b.nama;
        ctx.fillText(nama, xLeg + 13, y - 5);
        ctx.fillStyle = TINTA_LEMBUT;
        ctx.fillText(opsi.format(b.nilai), xLeg + 13, y + 7);
      });
    }
  });
}

/**
 * Area tren untuk satu seri 12 bulan.
 * opsi: { labels, nilai, warna, format, garisRata }
 */
export function grafikArea(el, opsi) {
  if (!el) return;
  pantau(el, () => {
    const { ctx, w, h } = siapkan(el);
    const padKiri = 44, padKanan = 8, padAtas = 14, padBawah = 26;
    const lebar = w - padKiri - padKanan;
    const tinggi = h - padAtas - padBawah;
    const nilai = opsi.nilai;
    if (!nilai.length || lebar < 20 || tinggi < 20) return;
    const maks = Math.max(...nilai, 1) * 1.12;
    const min = Math.min(0, Math.min(...nilai));
    const skala = (v) => padAtas + tinggi - ((v - min) / (maks - min)) * tinggi;

    ctx.strokeStyle = GARIS;
    ctx.lineWidth = 1;
    ctx.fillStyle = TINTA_LEMBUT;
    ctx.font = FONT_KECIL;
    for (let i = 0; i <= 3; i++) {
      const y = padAtas + (tinggi * i) / 3;
      ctx.beginPath();
      ctx.moveTo(padKiri, y);
      ctx.lineTo(padKiri + lebar, y);
      ctx.stroke();
      const v = maks - ((maks - min) * i) / 3;
      ctx.textAlign = "right";
      ctx.fillText(opsi.format(v), padKiri - 8, y);
    }

    const n = nilai.length;
    const xd = (i) => padKiri + (lebar * i) / Math.max(1, n - 1);

    const grad = ctx.createLinearGradient(0, padAtas, 0, padAtas + tinggi);
    grad.addColorStop(0, opsi.warna + "55");
    grad.addColorStop(1, opsi.warna + "05");
    ctx.beginPath();
    ctx.moveTo(xd(0), padAtas + tinggi);
    nilai.forEach((v, i) => ctx.lineTo(xd(i), skala(v)));
    ctx.lineTo(xd(n - 1), padAtas + tinggi);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.beginPath();
    nilai.forEach((v, i) => (i ? ctx.lineTo(xd(i), skala(v)) : ctx.moveTo(xd(i), skala(v))));
    ctx.strokeStyle = opsi.warna;
    ctx.lineWidth = 2.2;
    ctx.lineJoin = "round";
    ctx.stroke();

    if (opsi.garisRata != null) {
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = "#8a9384";
      ctx.lineWidth = 1.2;
      const y = skala(opsi.garisRata);
      ctx.beginPath();
      ctx.moveTo(padKiri, y);
      ctx.lineTo(padKiri + lebar, y);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // label sumbu: hanya sebanyak yang muat, tidak pernah bertumpuk
    ctx.font = FONT_KECIL;
    ctx.fillStyle = TINTA_LEMBUT;
    ctx.textAlign = "center";
    const lebarLab = opsi.labels.reduce((a, s) => Math.max(a, ctx.measureText(String(s)).width), 0);
    const langkahLab = Math.max(1, Math.ceil((n * (lebarLab + 9)) / Math.max(1, lebar)));
    opsi.labels.forEach((lab, i) => {
      if (i % langkahLab !== 0 && i !== n - 1) return;
      if (i === n - 1 && (n - 1) % langkahLab !== 0) {
        const sebelum = padKiri + (lebar * (n - 1 - langkahLab)) / Math.max(1, n - 1);
        if (xd(n - 1) - sebelum < lebarLab + 9) return;
      }
      ctx.fillText(lab, xd(i), h - 10);
    });

    ctx.fillStyle = opsi.warna;
    nilai.forEach((v, i) => {
      ctx.beginPath();
      ctx.arc(xd(i), skala(v), 2.4, 0, Math.PI * 2);
      ctx.fill();
    });
  });
}

/** Cincin persentase untuk kartu target tabungan. */
export function cincin(el, opsi) {
  if (!el) return;
  pantau(el, () => {
    const { ctx, w, h } = siapkan(el);
    const cx = w / 2, cy = h / 2;
    const r = Math.max(18, Math.min(w, h) / 2 - 6);
    ctx.lineWidth = 7;
    ctx.strokeStyle = "#e8e2d5";
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = opsi.warna || "#166534";
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, opsi.rasio));
    ctx.stroke();
    ctx.lineCap = "butt";
    ctx.fillStyle = TINTA;
    ctx.font = FONT_TEBAL;
    ctx.textAlign = "center";
    ctx.fillText(opsi.teks, cx, cy);
  });
}

/** Batang bertumpuk satu baris untuk komposisi amplop. */
export function bilahBertumpuk(el, opsi) {
  if (!el) return;
  pantau(el, () => {
    const { ctx, w, h } = siapkan(el);
    const total = opsi.bagian.reduce((a, b) => a + b.nilai, 0) || 1;
    let x = 0;
    const tinggi = Math.min(h - 6, 20);
    opsi.bagian.forEach((b) => {
      const lebarBagian = Math.max(0, (b.nilai / total) * w);
      ctx.fillStyle = b.warna;
      bulat(ctx, x, 3, Math.max(0, lebarBagian - 2), tinggi, 3);
      ctx.fill();
      x += lebarBagian;
    });
  });
}
