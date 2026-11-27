// format.js - angka, tanggal, dan teks untuk pembaca Indonesia.
// Semua uang dalam rupiah, semua tanggal ditulis dalam Bahasa Indonesia.

const BULAN = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

const BULAN_PENDEK = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

/** 1589600 -> "Rp1.589.600" */
export function rp(n) {
  const v = Math.round(Number(n) || 0);
  const neg = v < 0;
  const s = Math.abs(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return (neg ? "-Rp" : "Rp") + s;
}

/** 1589600 -> "1,59 jt"; dipakai di label grafik yang sempit. */
export function rpRingkas(n) {
  const v = Number(n) || 0;
  const a = Math.abs(v);
  const sign = v < 0 ? "-" : "";
  if (a >= 1_000_000_000) return sign + trim(a / 1_000_000_000, 1) + " M";
  if (a >= 1_000_000) return sign + trim(a / 1_000_000, a >= 10_000_000 ? 1 : 2) + " jt";
  if (a >= 1_000) return sign + trim(a / 1_000, 0) + " rb";
  return sign + String(Math.round(a));
}

function trim(x, digits) {
  const s = x.toFixed(digits);
  return s.replace(/\.0+$/, "").replace(/(\.\d*?)0+$/, "$1").replace(".", ",");
}

/** 0.654 -> "65%" */
export function pct(x, digits = 0) {
  const v = (Number(x) || 0) * 100;
  return trim(v, digits) + "%";
}

/** Tanggal ISO "2026-11-26" -> "26 November 2026" */
export function tanggal(iso) {
  if (!iso) return "";
  const [y, m, d] = String(iso).slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return String(iso);
  return `${d} ${BULAN[m - 1]} ${y}`;
}

/** "2026-11-26" -> "26 Nov" */
export function tanggalPendek(iso) {
  const [y, m, d] = String(iso).slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return String(iso);
  return `${d} ${BULAN_PENDEK[m - 1]}`;
}

/** "2026-11" -> "November 2026" */
export function labelBulan(key) {
  const [y, m] = String(key).split("-").map(Number);
  if (!y || !m) return String(key);
  return `${BULAN[m - 1]} ${y}`;
}

/** "2026-11" -> "Nov" */
export function labelBulanPendek(key) {
  const [, m] = String(key).split("-").map(Number);
  return m ? BULAN_PENDEK[m - 1] : String(key);
}

/** Jumlah hari dalam bulan "2026-11" */
export function hariDalamBulan(key) {
  const [y, m] = String(key).split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** Teks aman untuk disisipkan ke HTML. */
export function esc(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** "1.500.000" atau "1500000" -> 1500000 */
export function angkaDari(teks) {
  const bersih = String(teks == null ? "" : teks).replace(/[^\d-]/g, "");
  const n = parseInt(bersih, 10);
  return Number.isFinite(n) ? n : 0;
}

/** Selisih dua angka sebagai teks delta plus arah. */
export function delta(sekarang, sebelumnya) {
  const d = (Number(sekarang) || 0) - (Number(sebelumnya) || 0);
  const arah = d === 0 ? "datar" : d > 0 ? "naik" : "turun";
  const dasar = Math.abs(Number(sebelumnya) || 0);
  const rasio = dasar === 0 ? null : Math.abs(d) / dasar;
  return { nilai: d, arah, rasio, teks: rasio == null ? rp(Math.abs(d)) : pct(rasio, 1) };
}
