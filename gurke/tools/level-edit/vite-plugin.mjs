/* Vite-Plugin (nur Dev-Server): nimmt Änderungen aus dem Level-Editor entgegen und schreibt sie
   in die Level-Dateien. Der Dateipfad entsteht immer nur aus levelN, nie aus der Anfrage. */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { applyLevelEdit } from "./edit.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
/* Ordner der Level-Dateien: normal src/levels; die Werkstatt-Tests setzen GURKE_LEVEL_DIR auf eine Kopie,
   damit sie nie in die echten Dateien schreiben (siehe levelDirPlugin) */
export const LEVEL_DIR = path.resolve(ROOT, process.env.GURKE_LEVEL_DIR || "src/levels");
const LEVEL_FILE = /^\.\/(world[1-8]|bonus)\.ts$/;

/* Vite-Plugin: leitet die Imports der Welt-Dateien aus src/levels/index.ts auf LEVEL_DIR um */
export function levelDirPlugin() {
  const levelsIndex = path.join(ROOT, "src/levels/index.ts");
  return {
    name: "gurke-level-dir",
    apply: "serve",
    enforce: "pre",
    resolveId(source, importer) {
      if (!process.env.GURKE_LEVEL_DIR || !importer || !LEVEL_FILE.test(source)) return null;
      if (path.resolve(importer.split("?")[0]) !== levelsIndex) return null;
      return path.join(LEVEL_DIR, source.slice(2));
    },
  };
}
const LOCAL_ADDRESSES = new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);
const MAX_BODY = 5_000_000;

/* Datei und Listen-Index zu einer Level-Nummer; null bei ungültiger Nummer */
function locateLevel(levelN) {
  if (!Number.isInteger(levelN)) return null;
  if (levelN === 33) return { filePath: path.join(LEVEL_DIR, "bonus.ts"), levelIndex: null };
  if (levelN < 1 || levelN > 32) return null;
  return {
    filePath: path.join(LEVEL_DIR, `world${Math.ceil(levelN / 4)}.ts`),
    levelIndex: (levelN - 1) % 4,
  };
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(new Error("Anfrage zu groß"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

/* Origin (falls gesetzt) muss zum Host-Header passen und lokal sein; sec-fetch-site nur same-origin */
function isOwnOrigin(req) {
  const site = req.headers["sec-fetch-site"];
  if (site !== undefined && site !== "same-origin") return false;
  const origin = req.headers.origin;
  if (origin === undefined) return true;
  try {
    const url = new URL(origin);
    return (
      (url.protocol === "http:" || url.protocol === "https:") &&
      (url.hostname === "localhost" || url.hostname === "127.0.0.1") &&
      url.host === req.headers.host
    );
  } catch {
    return false;
  }
}

function send(res, status, data) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(data));
}

async function handle(req, res) {
  if (!LOCAL_ADDRESSES.has(req.socket.remoteAddress)) return send(res, 403, { ok: false, error: "Nicht erlaubt" });
  /* Schutz vor fremden Webseiten: nur JSON (erzwingt sonst einen Preflight) und nur eigene Herkunft */
  if (!String(req.headers["content-type"] ?? "").startsWith("application/json"))
    return send(res, 415, { ok: false, error: "Nur JSON erlaubt" });
  if (!isOwnOrigin(req)) return send(res, 403, { ok: false, error: "Nicht erlaubt" });
  let body;
  try {
    body = JSON.parse(await readBody(req));
  } catch {
    return send(res, 400, { ok: false, error: "Ungültige Anfrage" });
  }
  const target = body && typeof body === "object" ? locateLevel(body.levelN) : null;
  if (!target) return send(res, 400, { ok: false, error: "Ungültige Level-Nummer" });
  const { filePath, levelIndex } = target;
  const file = path.relative(ROOT, filePath);
  try {
    const before = await fs.readFile(filePath, "utf8");
    let after;
    if (typeof body.restore === "string") {
      /* Undo/Redo: nur schreiben, wenn die Datei noch so aussieht wie erwartet */
      if (before !== body.expect) return send(res, 200, { ok: false, error: "Datei wurde inzwischen geändert" });
      after = body.restore;
    } else {
      if (typeof body.levelName !== "string" || !Array.isArray(body.ops))
        return send(res, 400, { ok: false, error: "Ungültige Anfrage" });
      after = await applyLevelEdit(before, { levelIndex, levelName: body.levelName, ops: body.ops }, { filePath });
    }
    if (after !== before) await fs.writeFile(filePath, after);
    return send(res, 200, { ok: true, file, before, after });
  } catch (err) {
    return send(res, 200, { ok: false, error: err instanceof Error ? err.message : String(err) });
  }
}

export function levelEditPlugin() {
  return {
    name: "level-edit",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use("/__level-edit", (req, res, next) => {
        if (req.method !== "POST") return next();
        handle(req, res).catch((err) => send(res, 500, { ok: false, error: String(err) }));
      });
    },
  };
}
