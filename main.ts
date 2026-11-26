// DompetKeluarga — program penyerahan entry (Node 22, stdlib saja).
// Situsnya tinggal di app/: file statis tanpa build step yang dibuka dari
// app/index.html. Program ini menyalin app/ dan screenshots/ dari samping
// file ini ke direktori keluaran, lalu menulis dossier.json memakai library
// make.fun yang sudah di-vendor — ringkasan yang dibaca juri (screenshot,
// file first load beserta ukurannya, dan source situs).
// Di luar container grader, MAKEFUN_OUTPUT_DIR menggantikan /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";

const root = fileURLToPath(new URL(".", import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

mkdirSync(outDir, { recursive: true });
cpSync(join(root, "app"), join(outDir, "app"), { recursive: true });
mkdirSync(join(outDir, "screenshots"), { recursive: true });
if (existsSync(join(root, "screenshots"))) {
  cpSync(join(root, "screenshots"), join(outDir, "screenshots"), { recursive: true });
}

// Batas yang dipakai scorer: teks dossier maks 160 KiB, maks 4 screenshot
// @ 256 KiB, app/ maks 993 file dan 16 MiB. buildDossier menolak entry yang
// melewatinya, jadi dossier yang tertulis di sini sudah lolos batas itu.
writeFileSync(
  join(outDir, "dossier.json"),
  buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
  }),
);
