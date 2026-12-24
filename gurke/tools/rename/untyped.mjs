#!/usr/bin/env node
/* Listet Stellen, die das Umbenennungswerkzeug nicht erreicht: Zugriff auf ein Feld aus
 * names.json → types, dessen Objekt den Typ `any` hat (unter src/engine/, sonst nur Zugriffe über
 * `debug`), und Objekt-Literale ohne Kontexttyp (unter src/engine/; unter src/app/ nur mit Kontexttyp aus types.d.ts) mit solchen Feldern. Muss vor dem Umbenennen leer sein.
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
const texts = new Map(cfg.fileNames.map((f) => [path.resolve(f), fs.readFileSync(f, "utf8")]));
const ls = ts.createLanguageService(
  {
    getScriptFileNames: () => [...texts.keys()],
    getScriptVersion: () => "0",
    getScriptSnapshot: (f) => {
      const t = texts.get(path.resolve(f)) ?? (fs.existsSync(f) ? fs.readFileSync(f, "utf8") : undefined);
      return t === undefined ? undefined : ts.ScriptSnapshot.fromString(t);
    },
    getCurrentDirectory: () => ROOT,
    getCompilationSettings: () => cfg.options,
    getDefaultLibFileName: (o) => ts.getDefaultLibFilePath(o),
    fileExists: ts.sys.fileExists,
    readFile: ts.sys.readFile,
  },
  ts.createDocumentRegistry(),
);
const program = ls.getProgram();
const checker = program.getTypeChecker();
const isAny = (t) => !!t && (t.flags & ts.TypeFlags.Any) !== 0;

/* Kontexttyp stammt aus src/types.d.ts (in src/app/ nur solche Literale prüfen, der Rest sind App-eigene Objekte) */
const fromTypes = (t) =>
  !!t &&
  (t.isUnion() ? t.types : [t]).some((x) =>
    (x.getSymbol()?.declarations || []).some((d) => d.getSourceFile().fileName.endsWith("src/types.d.ts")),
  );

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
      ts.isObjectLiteralExpression(n) &&
      (f.startsWith("src/engine/") || (f.startsWith("src/app/") && fromTypes(checker.getContextualType(n)))) &&
      n.properties.some((p) => p.name && fields.has(p.name.getText(src)))
    ) {
      /* Jedes Feld muss per „Gehe zur Definition“ auf eine Typ-Deklaration zeigen (nicht nur auf sich selbst),
         sonst erreicht die Umbenennung es nicht (z. B. Object.assign({ … }, o), {Object}, unknown) */
      const missing = n.properties
        .filter((p) => p.name && fields.has(p.name.getText(src)))
        .filter((p) => {
          const defs = ls.getDefinitionAtPosition(src.fileName, p.name.getStart(src)) || [];
          const self = (d) =>
            path.resolve(d.fileName) === path.resolve(src.fileName) && d.textSpan.start === p.name.getStart(src);
          /* nur Feld-Deklarationen zählen; bei Kurzschreibweise { per } zeigt die Definition sonst auf die Variable */
          const field = (d) => ["property", "method", "getter", "setter"].includes(d.kind);
          return !defs.some((d) => field(d) && !self(d));
        })
        .map((p) => p.name.getText(src));
      if (missing.length) hits.push(`${at(n)} {${missing.join(", ")}} (Literal-Feld ohne Typ-Deklaration)`);
    }
    n.forEachChild(visit);
  };
  visit(src);
}
hits.forEach((h) => console.log(h));
console.log(`${hits.length} ungetypte Stellen${only ? ` (Typ ${only})` : ""}`);
process.exit(hits.length ? 1 : 0);
