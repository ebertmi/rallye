// Version erhöhen und Import-Map in index.html erzeugen (Cache-Busting)
// Aufruf: node tools/bump.mjs [neueVersion] | --same | --check
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const versionPfad = join(root, "src", "version.js");
const indexPfad = join(root, "index.html");
const START = "<!-- importmap:start -->";
const ENDE = "<!-- importmap:end -->";

const arg = process.argv[2];
const check = arg === "--check";
const same = arg === "--same" || check;

// Alle Dateien unter src/ rekursiv, sortiert
function dateien(dir, prefix) {
  const liste = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) liste.push(...dateien(join(dir, e.name), prefix + e.name + "/"));
    else if (e.name.endsWith(".js")) liste.push(prefix + e.name); /* nur Module, keine .d.ts */
  }
  return liste;
}

const versionQuelle = readFileSync(versionPfad, "utf8");
const aktuell = /VERSION = "([^"]+)"/.exec(versionQuelle)?.[1];
if (!aktuell) {
  console.error("Version in src/version.js nicht gefunden");
  process.exit(2);
}

// Teil hinter dem Punkt als Ganzzahl (1.77 -> 77)
const nachkomma = (v) => parseInt(v.split(".")[1] ?? "0", 10);

let neu = aktuell;
if (!same) {
  if (arg) {
    if (!/^\d+\.\d+$/.test(arg)) {
      console.error("Ungültige Version: " + arg);
      process.exit(2);
    }
    neu = arg;
  } else {
    neu = aktuell.split(".")[0] + "." + (nachkomma(aktuell) + 1);
  }
}
const nn = nachkomma(neu);

const eintraege = dateien(join(root, "src"), "")
  .sort()
  .map((f) => `      "./src/${f}": "./src/${f}?v=${nn}"`);
const map =
  `${START}\n    <script type="importmap">\n    {\n      "imports": {\n` +
  eintraege.join(",\n") +
  `\n      }\n    }\n    </script>\n    ${ENDE}`;

let html = readFileSync(indexPfad, "utf8");
const re = new RegExp(`${START}[\\s\\S]*?${ENDE}`);
if (!re.test(html)) {
  console.error("Import-Map-Marker in index.html nicht gefunden");
  process.exit(2);
}

if (check) {
  // Nur die Dateiliste vergleichen (Version egal)
  const block = re.exec(html)[0];
  const vorhanden = [...block.matchAll(/"\.\/src\/([^"]+)":/g)].map((m) => m[1]).sort();
  const soll = dateien(join(root, "src"), "").sort();
  if (JSON.stringify(vorhanden) !== JSON.stringify(soll)) {
    console.error("Import-Map passt nicht zu src/ - bitte `npm run importmap` ausführen");
    process.exit(1);
  }
  console.log("Import-Map ok");
  process.exit(0);
}

html = html.replace(re, () => map).replace(/\?v=\d+/g, `?v=${nn}`);
writeFileSync(indexPfad, html);
if (!same) writeFileSync(versionPfad, versionQuelle.replace(/VERSION = "[^"]+"/, `VERSION = "${neu}"`));
console.log(`Version ${neu} (?v=${nn})`);
