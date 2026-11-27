// main.ts - entrypoint DompetKeluarga untuk make.fun.
// Node 22, hanya modul bawaan. Tugasnya: salin situs ke folder keluaran,
// catat dossier, lalu jawab kontrak forge (register, healthz, done).
// Situsnya sendiri statis dan tidak butuh proses ini untuk dibuka.

import { createServer } from "node:http";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync, cpSync } from "node:fs";
import { join, resolve } from "node:path";
import { buildDossier } from "./vendor/makefun-frontend.ts";

const AKAR = import.meta.dirname;
const KELUARAN = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const AMBANG_TEKS = 163840;
const AMBANG_GAMBAR = 262144;
const MAKS_GAMBAR = 4;
const MAKS_BERKAS = 993;
const MAKS_BYTES = 16777216;

type Cap = {
  text_max_bytes: number;
  screenshots: { max: number; max_bytes: number };
  app_max_files: number;
  app_max_bytes: number;
};

const CAP: Cap = {
  text_max_bytes: AMBANG_TEKS,
  screenshots: { max: MAKS_GAMBAR, max_bytes: AMBANG_GAMBAR },
  app_max_files: MAKS_BERKAS,
  app_max_bytes: MAKS_BYTES,
};

function ukuran(dir: string): number {
  let n = 0;
  for (const nama of readdirSync(dir)) {
    const p = join(dir, nama);
    const st = statSync(p);
    n += st.isDirectory() ? ukuran(p) : st.size;
  }
  return n;
}

function salinSitus(): { app: number; gambars: number } {
  mkdirSync(KELUARAN, { recursive: true });

  const sumberApp = join(AKAR, "app");
  if (!existsSync(sumberApp)) throw new Error("folder app/ tidak ditemukan di samping main.ts");
  cpSync(sumberApp, join(KELUARAN, "app"), { recursive: true });

  const sumberGambar = join(AKAR, "screenshots");
  let gambars = 0;
  if (existsSync(sumberGambar)) {
    cpSync(sumberGambar, join(KELUARAN, "screenshots"), { recursive: true });
    gambars = readdirSync(sumberGambar).filter((f) => /\.(png|jpe?g)$/i.test(f)).length;
  }

  return { app: readdirSync(join(KELUARAN, "app")).length, gambars };
}

function tulisDossier(): number {
  const isi = buildDossier(KELUARAN, CAP as never);
  writeFileSync(join(KELUARAN, "dossier.json"), isi);
  return isi.length;
}

/** Port bebas: pilih dari env, kalau tidak ada pakai 0 lalu baca port nyata. */
function portDiminta(): number {
  const env = process.env.PORT || process.env.MAKEFUN_PORT;
  const n = env ? Number(env) : 0;
  return Number.isInteger(n) && n > 0 && n <= 65535 ? n : 0;
}

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
};

function jenisDari(path: string): string {
  const titik = path.lastIndexOf(".");
  if (titik < 0) return "application/octet-stream";
  return MIME[path.slice(titik).toLowerCase()] || "application/octet-stream";
}

function layani(port: number): void {
  const akarApp = join(KELUARAN, "app");

  const server = createServer((req, res) => {
    const url = new URL(req.url || "/", `http://127.0.0.1:${port}`);

    if (url.pathname === "/healthz") {
      res.writeHead(200, { "content-type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ ok: true, app: "dompetkeluarga" }));
      return;
    }

    let rel = decodeURIComponent(url.pathname);
    if (rel === "/" || rel === "") rel = "/index.html";
    if (rel.endsWith("/")) rel += "index.html";

    const target = resolve(akarApp, "." + rel);
    if (!target.startsWith(resolve(akarApp))) {
      res.writeHead(403).end("terlarang");
      return;
    }
    if (!existsSync(target) || !statSync(target).isFile()) {
      res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
      res.end("tidak ditemukan");
      return;
    }
    const badan = readFileSync(target);
    res.writeHead(200, { "content-type": jenisDari(target), "cache-control": "no-store" });
    res.end(badan);
  });

  server.listen(port, "127.0.0.1", async () => {
    const alamat = server.address();
    const nyata = typeof alamat === "object" && alamat ? alamat.port : port;
    console.log(`DompetKeluarga siap di port ${nyata}`);

    const envUrl = process.env.MAKEFUN_ENV_URL;
    if (envUrl) {
      try {
        const r = await fetch(`${envUrl.replace(/\/$/, "")}/register`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ port: nyata }),
          signal: AbortSignal.timeout(8000),
        });
        console.log(`register ${r.status}`);
      } catch (e) {
        console.log(`register gagal: ${(e as Error).message}`);
      }
      // long-poll done di latar, jangan blokir proses
      void (async () => {
        try {
          await fetch(`${envUrl.replace(/\/$/, "")}/done`, { signal: AbortSignal.timeout(600000) });
          console.log("sesi selesai");
        } catch (e) {
          console.log(`done: ${(e as Error).message}`);
        }
      })();
    }
  });
}

function main(): void {
  const hasil = salinSitus();
  const bytes = tulisDossier();
  console.log(`app: ${hasil.app} berkas, ${ukuran(join(KELUARAN, "app"))} byte`);
  console.log(`screenshots: ${hasil.gambars} gambar`);
  console.log(`dossier.json: ${bytes} byte`);

  const args = process.argv.slice(2);
  if (args.includes("--build-only") || process.env.MAKEFUN_BUILD_ONLY === "1") {
    return;
  }
  layani(portDiminta());
}

main();
