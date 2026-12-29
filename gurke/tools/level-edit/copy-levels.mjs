/* Kopiert die Level-Dateien für die Werkstatt-Tests nach .werkstatt-test/levels (GURKE_LEVEL_DIR).
   So schreiben die Tests nie in src/levels, auch wenn daneben ein Editor offen ist. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const from = path.join(ROOT, "src/levels");
const to = path.join(ROOT, ".werkstatt-test/levels");
fs.rmSync(to, { recursive: true, force: true });
fs.mkdirSync(to, { recursive: true });
for (const file of fs.readdirSync(from)) {
  if (/^(world[1-8]|bonus)\.ts$/.test(file)) fs.copyFileSync(path.join(from, file), path.join(to, file));
}
