// main.ts - entrypoint for the DompetKeluarga make.fun entry.
// Node 22, standard library only. Default run (no arguments): copy the
// static site plus screenshots into the output directory, write the
// dossier, then exit 0. Pass --serve to also start a local static server
// after the build step. The build itself uses no network access.

import { createServer } from "node:http";
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { buildDossier } from "./vendor/makefun-frontend.ts";

const ROOT_DIR = import.meta.dirname;
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || "/output";

const LIMITS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
};

function buildSite(): void {
  const appSource = join(ROOT_DIR, "app");
  if (!existsSync(appSource) || !statSync(appSource).isDirectory()) {
    throw new Error("app/ directory not found next to main.ts");
  }
  mkdirSync(OUT_DIR, { recursive: true });
  cpSync(appSource, join(OUT_DIR, "app"), { recursive: true, force: true });
  const shotsSource = join(ROOT_DIR, "screenshots");
  if (existsSync(shotsSource) && statSync(shotsSource).isDirectory()) {
    cpSync(shotsSource, join(OUT_DIR, "screenshots"), {
      recursive: true,
      force: true,
    });
  }
  const dossier = buildDossier(OUT_DIR, LIMITS);
  writeFileSync(join(OUT_DIR, "dossier.json"), dossier);
  const appCount = readdirSync(join(OUT_DIR, "app")).length;
  const shotCount = existsSync(join(OUT_DIR, "screenshots"))
    ? readdirSync(join(OUT_DIR, "screenshots")).filter((f) =>
        /\.(png|jpe?g)$/i.test(f),
      ).length
    : 0;
  const dossierBytes = statSync(join(OUT_DIR, "dossier.json")).size;
  console.log(`app: ${appCount} files`);
  console.log(`screenshots: ${shotCount} images`);
  console.log(`dossier.json: ${dossierBytes} bytes`);
}

function contentType(filePath: string): string {
  const dot = filePath.lastIndexOf(".");
  const ext = dot >= 0 ? filePath.slice(dot).toLowerCase() : "";
  return MIME[ext] || "application/octet-stream";
}

function serveBuilt(): void {
  const port = Number(process.env.PORT || 8080);
  const base = resolve(OUT_DIR);
  const server = createServer((req, res) => {
    const url = new URL(req.url || "/", "http://localhost");
    if (url.pathname === "/healthz") {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ status: "ok" }));
      return;
    }
    let rel: string;
    if (url.pathname === "/") {
      rel = "/app/index.html";
    } else if (
      url.pathname.startsWith("/screenshots/") ||
      url.pathname === "/dossier.json"
    ) {
      rel = url.pathname;
    } else {
      rel = "/app" + url.pathname;
    }
    const filePath = resolve(join(base, "." + rel));
    if (filePath !== base && !filePath.startsWith(base + "/")) {
      res.writeHead(403);
      res.end("forbidden");
      return;
    }
    if (!existsSync(filePath) || !statSync(filePath).isFile()) {
      res.writeHead(404);
      res.end("not found");
      return;
    }
    res.writeHead(200, { "content-type": contentType(filePath) });
    res.end(readFileSync(filePath));
  });
  server.listen(port, () => {
    console.log(`DompetKeluarga serving ${base} on port ${port}`);
  });
}

const args = process.argv.slice(2);
buildSite();
if (args.includes("--serve")) {
  serveBuilt();
} else {
  process.exit(0);
}
