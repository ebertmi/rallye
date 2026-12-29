#!/usr/bin/env node
/* Prüft die Namensregeln (Spec „sprechende Namen“):
 *  1. Felder in src/types.d.ts unter 3 Zeichen nur, wenn in names.json → keepShort.fields
 *     (ausgenommen: Interfaces Level* = Level-Datenformat, und Keys = Tastenkürzel).
 *  2. Jedes `any` in src/types.d.ts braucht einen Kommentar in derselben Zeile.
 *  3. Keine exportierten Funktionen/Konstanten in GROSSBUCHSTABEN außer den echten Konstantentabellen unten.
 *
 *   node tools/rename/check-names.mjs     Exit 1 bei Befund
 */
import ts from "typescript";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const NAMES = JSON.parse(fs.readFileSync(path.join(ROOT, "tools/rename/names.json"), "utf8"));
const keepShort = new Set(NAMES.keepShort.fields);

/* Echte Konstantentabellen / Daten (bleiben in GROSSBUCHSTABEN): Versionsstring, Level-Daten
 * pro Welt, Level-Schema, Bonus-/Umhang-/Welt-Tabellen. */
const UPPER_OK = new Set([
  "VERSION",
  "LEVELS",
  "WORLDS",
  "BONUS",
  "CAPES",
  "LIST_FIELDS",
  "TUPLE_FIELDS",
  "HOP_FIELDS",
  "SCALARS",
  "OBJECT_KEYS",
  "DERIVED_KEYS",
  "KIND_VALUES",
  "DIR_VALUES",
  ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `WORLD${n}`),
]);

const problems = [];

/* 1 + 2: types.d.ts */
const dts = path.join(ROOT, "src/types.d.ts");
const text = fs.readFileSync(dts, "utf8");
const sf = ts.createSourceFile(dts, text, ts.ScriptTarget.Latest, true);
const lineOf = (pos) => sf.getLineAndCharacterOfPosition(pos).line;
const lines = text.split("\n");

function visit(node, iface) {
  if (ts.isInterfaceDeclaration(node)) iface = node.name.text;
  const skip = !iface || iface.startsWith("Level") || iface === "Keys";
  if (
    !skip &&
    (ts.isPropertySignature(node) || ts.isMethodSignature(node)) &&
    node.name &&
    ts.isIdentifier(node.name)
  ) {
    const n = node.name.text;
    if (n.length < 3 && !keepShort.has(n))
      problems.push(`src/types.d.ts:${lineOf(node.name.getStart()) + 1}: Feld ${iface}.${n} ist kürzer als 3 Zeichen`);
  }
  if (node.kind === ts.SyntaxKind.AnyKeyword) {
    const ln = lineOf(node.getStart());
    if (!/\/\/|\/\*/.test(lines[ln])) problems.push(`src/types.d.ts:${ln + 1}: any ohne Kommentar`);
  }
  ts.forEachChild(node, (c) => visit(c, iface));
}
visit(sf, undefined);

/* 3: exportierte Namen in GROSSBUCHSTABEN */
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith(".ts")) {
      const src = fs.readFileSync(p, "utf8");
      const re = /^export\s+(?:const|let|function)\s+([A-Z][A-Z0-9_]+)\b/gm;
      let m;
      while ((m = re.exec(src)))
        if (!UPPER_OK.has(m[1])) problems.push(`${path.relative(ROOT, p)}: exportiertes ${m[1]} in GROSSBUCHSTABEN`);
    }
  }
}
walk(path.join(ROOT, "src"));

if (problems.length) {
  console.log(problems.join("\n"));
  console.log(`${problems.length} Befund(e)`);
  process.exit(1);
}
console.log("Namensregeln eingehalten");
