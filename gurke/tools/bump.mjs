// Version erhöhen (src/version.js) und ?v=N von tracker.js in index.html setzen
// Aufruf: node tools/bump.mjs [neueVersion]
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const versionPfad = join(root, "src", "version.js");
const indexPfad = join(root, "index.html");

const arg = process.argv[2];

const versionQuelle = readFileSync(versionPfad, "utf8");
const aktuell = /VERSION = "([^"]+)"/.exec(versionQuelle)?.[1];
if (!aktuell) {
  console.error("Version in src/version.js nicht gefunden");
  process.exit(2);
}

// Teil hinter dem Punkt als Ganzzahl (1.77 -> 77)
const nachkomma = (v) => parseInt(v.split(".")[1] ?? "0", 10);

let neu;
if (arg) {
  if (!/^\d+\.\d+$/.test(arg)) {
    console.error("Ungültige Version: " + arg);
    process.exit(2);
  }
  neu = arg;
} else {
  neu = aktuell.split(".")[0] + "." + (nachkomma(aktuell) + 1);
}
const nn = nachkomma(neu);

const html = readFileSync(indexPfad, "utf8").replace(/(tracker\.js\?v=)\d+/, `$1${nn}`);
writeFileSync(indexPfad, html);
writeFileSync(versionPfad, versionQuelle.replace(/VERSION = "[^"]+"/, `VERSION = "${neu}"`));
console.log(`Version ${neu} (?v=${nn})`);
