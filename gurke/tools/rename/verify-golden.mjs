#!/usr/bin/env node
/* Beweist: die Golden-Dateien im Arbeitsbaum sind gleich denen aus <ref> (Standard HEAD),
 * bis auf die Umbenennung laut names.json. Bilder müssen bytegleich sein.
 *
 *   node tools/rename/verify-golden.mjs [ref] [--types Player,Car]
 *
 * --types: nur diese Typen umbenennen (die Typen der aktuellen Aufgabe; Standard: alle).
 * Feldtypen (fieldTypes) gelten unter altem und schon neuem Feldnamen.
 *
 * Alte Schlüssel werden per Tabelle umgeschrieben: Typen über fieldTypes, verschachtelte Objekte
 * ohne bekannten Typ über die Interfaces in src/types.d.ts (Stand <ref>): ein Typ passt, wenn alle
 * Felder des Objekts im Interface vorkommen. Passen mehrere, die verschieden umbenennen: Fehler.
 */
import ts from "typescript";
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const NAMES = JSON.parse(fs.readFileSync(path.join(ROOT, "tools/rename/names.json"), "utf8"));
const argv = process.argv.slice(2);
const ti = argv.indexOf("--types");
const only = ti >= 0 ? argv.splice(ti, 2)[1].split(",") : undefined;
const REF = argv[0] || "HEAD";
for (const t of only || []) if (!NAMES.types[t]) throw new Error(`Typ ${t} fehlt in names.json`);
const TYPES = Object.fromEntries(Object.entries(NAMES.types).filter(([t]) => !only || only.includes(t)));
/* Feldtypen auch unter dem neuen Feldnamen finden (falls der Typ schon früher umbenannt wurde) */
const FIELD_TYPES = {};
for (const [t, ft] of Object.entries(NAMES.fieldTypes)) {
  FIELD_TYPES[t] = { ...ft };
  for (const [k, v] of Object.entries(ft)) {
    const nk = NAMES.types[t]?.[k];
    if (nk) FIELD_TYPES[t][nk] = v;
  }
}
const git = (c) => execSync(`git ${c}`, { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 28 });

/* Felder aller Interfaces aus src/types.d.ts im Stand <ref> (alte Namen) */
const MEMBERS = {};
{
  let text;
  try {
    text = git(`show ${REF}:./src/types.d.ts`);
  } catch {
    text = "";
  }
  const src = ts.createSourceFile("types.d.ts", text, ts.ScriptTarget.Latest, true);
  src.forEachChild((n) => {
    if (ts.isInterfaceDeclaration(n))
      MEMBERS[n.name.text] = new Set(n.members.filter((m) => m.name).map((m) => m.name.getText(src)));
  });
}

/** Typ eines Objekts ohne Hinweis: alle Felder müssen im Interface stehen */
function infer(keys, where) {
  const fits = Object.keys(TYPES).filter((t) => MEMBERS[t] && keys.every((k) => MEMBERS[t].has(k)));
  if (!fits.length) return undefined;
  /* mehrere Treffer sind nur schlimm, wenn sie die Schlüssel verschieden umbenennen */
  const sig = (t) => keys.map((k) => TYPES[t][k] ?? k).join(",");
  if (new Set(fits.map(sig)).size > 1)
    throw new Error(`${where}: Typ mehrdeutig (${fits.join(", ")}) für Felder ${keys.join(", ")}`);
  return fits[0];
}

function rename(v, type, where) {
  if (Array.isArray(v)) {
    const el = type && type.endsWith("[]") ? type.slice(0, -2) : undefined;
    return v.map((x, i) => rename(x, el, `${where}[${i}]`));
  }
  if (v === null || typeof v !== "object") return v;
  const keys = Object.keys(v);
  const t = type || infer(keys, where);
  const map = (t && TYPES[t]) || {};
  const ft = (t && FIELD_TYPES[t]) || {};
  const out = {};
  for (const k of keys) {
    const nk = map[k] ?? k;
    if (nk in out) throw new Error(`${where}: zwei Felder werden zu "${nk}"`);
    out[nk] = rename(v[k], ft[k], `${where}.${nk}`);
  }
  return out;
}

/** erster Unterschied als Pfad, sonst null */
function diff(a, b, p) {
  if (a === b) return null;
  if (typeof a !== typeof b || a === null || b === null || typeof a !== "object")
    return `${p}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`;
  if (Array.isArray(a) !== Array.isArray(b)) return `${p}: Array vs. Objekt`;
  const ks = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of [...ks].sort()) {
    if (!(k in a)) return `${p}.${k}: nur neu`;
    if (!(k in b)) return `${p}.${k}: nur alt (umbenannt erwartet ${JSON.stringify(a[k]).slice(0, 60)})`;
    const d = diff(a[k], b[k], `${p}.${k}`);
    if (d) return d;
  }
  return null;
}

const files = fs
  .readdirSync(path.join(ROOT, "test/golden"))
  .filter((f) => f.endsWith(".json"))
  .sort();
let ok = 0;
for (const f of files) {
  const fresh = JSON.parse(fs.readFileSync(path.join(ROOT, "test/golden", f), "utf8"));
  const old = JSON.parse(git(`show ${REF}:./test/golden/${f}`));
  const expected = { ...old, snaps: old.snaps.map((s, i) => rename(s, "Game", `${f} snaps[${i}]`)) };
  const d = diff(expected, fresh, f);
  if (d) console.log(`ABWEICHUNG ${d}`);
  else ok++;
}

const screens = git(`status --porcelain -- test/golden/screens`).trim();
const screensDiff = git(`diff --stat ${REF} -- test/golden/screens`).trim();
const imgOk = !screens && !screensDiff;
if (!imgOk) console.log(`BILDER geändert:\n${screens || screensDiff}`);

if (ok === files.length && imgOk) {
  console.log(`${ok}/${files.length} gleich bis auf Umbenennung, Bilder unverändert`);
} else {
  console.log(`${ok}/${files.length} gleich${imgOk ? "" : ", Bilder geändert"}`);
  process.exit(1);
}
