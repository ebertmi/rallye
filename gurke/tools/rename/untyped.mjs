#!/usr/bin/env node
/* Listet Stellen, die das Umbenennungswerkzeug nicht erreicht: Zugriff auf ein Feld aus
 * names.json → types, dessen Objekt den Typ `any` hat (unter src/engine/, sonst nur Zugriffe über
 * `debug`), und Objekt-Literale ohne Kontexttyp (unter src/engine/) mit solchen Feldern. Muss vor dem Umbenennen leer sein.
 *
 *   node tools/rename/untyped.mjs [--type <Typ>]   nur Felder dieses Typs prüfen
 */
import ts from "typescript";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const NAMES = JSON.parse(fs.readFileSync(path.join(ROOT, "tools/rename/names.json"), "utf8"));
const only = process.argv.includes("--type") ? process.argv[process.argv.indexOf("--type") + 1] : undefined;

const fields = new Set();
for (const [t, map] of Object.entries(NAMES.types))
  if (!only || t === only) Object.keys(map).forEach((k) => fields.add(k));

const cfg = ts.parseJsonConfigFileContent(
  ts.readConfigFile(path.join(ROOT, "jsconfig.json"), ts.sys.readFile).config,
  ts.sys,
  ROOT,
);
const program = ts.createProgram(cfg.fileNames, cfg.options);
const checker = program.getTypeChecker();
const isAny = (t) => !!t && (t.flags & ts.TypeFlags.Any) !== 0;
/* Literal ohne brauchbaren Kontexttyp: keiner, any oder unknown (z. B. nach Cast über unknown) */
const noContext = (t) => !t || (t.flags & (ts.TypeFlags.Any | ts.TypeFlags.Unknown)) !== 0;

const hits = [];
for (const src of program.getSourceFiles()) {
  const f = path.relative(ROOT, src.fileName);
  if (!f.startsWith("src/") || f.endsWith(".d.ts")) continue;
  const at = (n) => `${f}:${src.getLineAndCharacterOfPosition(n.getStart(src)).line + 1}`;
  const visit = (n) => {
    if (
      ts.isPropertyAccessExpression(n) &&
      fields.has(n.name.text) &&
      (f.startsWith("src/engine/") || /\bdebug\b/.test(n.expression.getText(src))) &&
      isAny(checker.getTypeAtLocation(n.expression))
    )
      hits.push(`${at(n)} ${n.name.text} (Objekt: ${n.expression.getText(src).slice(0, 40)})`);
    if (
      f.startsWith("src/engine/") &&
      ts.isObjectLiteralExpression(n) &&
      n.properties.some((p) => p.name && fields.has(p.name.getText(src)))
    ) {
      const ct = checker.getContextualType(n);
      if (noContext(ct)) {
        const names = n.properties
          .filter((p) => p.name && fields.has(p.name.getText(src)))
          .map((p) => p.name.getText(src));
        hits.push(`${at(n)} {${names.join(", ")}} (Literal ohne Typ)`);
      }
    }
    n.forEachChild(visit);
  };
  visit(src);
}
hits.forEach((h) => console.log(h));
console.log(`${hits.length} ungetypte Stellen${only ? ` (Typ ${only})` : ""}`);
process.exit(hits.length ? 1 : 0);
