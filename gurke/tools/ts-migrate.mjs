#!/usr/bin/env node
/* Stellt src/ von JavaScript mit JSDoc-Typen auf TypeScript um (einmalig, Phase 2).
 *
 *   node tools/ts-migrate.mjs [--dry]
 *
 * 1. Jede src/**\/*.js wird (im Speicher) zu .ts; relative Importe "./x.js" → "./x.ts"; "// @ts-check" fällt weg.
 * 2. Code-Fix „annotateWithTypeFromJSDoc“ des TS-Sprachdienstes: @param/@type/@returns → TS-Annotationen.
 * 3. JSDoc-Casts "/** @type {T} *\/ (expr)" → "(expr as T)".
 * 3b. Parameter, die Aufrufer weglassen, werden optional (in JS waren alle optional).
 * 4. Reine Typ-Kommentare (nur @param/@type/@returns) werden entfernt, Typ-Zeilen aus gemischten Kommentaren auch.
 * Ohne --dry: Dateien per git mv umbenennen und neu schreiben, danach Prettier.
 */
import ts from "typescript";
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DRY = process.argv.includes("--dry");
const rel = (f) => path.relative(ROOT, f);

/* ---------- Dateien einlesen und umbenennen (im Speicher) ---------- */
const jsFiles = execSync("git ls-files 'src/*.js' 'src/**/*.js'", { cwd: ROOT, encoding: "utf8" })
  .trim()
  .split("\n")
  .filter(Boolean)
  .map((f) => path.join(ROOT, f));
const dts = execSync("git ls-files 'src/*.d.ts' 'src/**/*.d.ts'", { cwd: ROOT, encoding: "utf8" })
  .trim()
  .split("\n")
  .filter(Boolean)
  .map((f) => path.join(ROOT, f));

const files = new Map(); /* neuer .ts-Pfad → Text */
const versions = new Map();
const origin = new Map(); /* neuer Pfad → alter .js-Pfad */
const stats = {};
for (const f of jsFiles) {
  const t = f.replace(/\.js$/, ".ts");
  let s = fs.readFileSync(f, "utf8");
  s = s.replace(/^\/\/ @ts-check\r?\n/, "");
  s = s.replace(/(\bfrom\s+|\bimport\s*\(\s*|\bimport\s+)(["'])(\.{1,2}\/[^"']+)\.js\2/g, "$1$2$3.ts$2");
  files.set(t, s);
  versions.set(t, 0);
  origin.set(t, f);
  stats[rel(t)] = { annotate: 0, casts: 0, comments: 0 };
}
for (const f of dts) (files.set(f, fs.readFileSync(f, "utf8")), versions.set(f, 0));

const options = {
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  lib: ["lib.es2022.d.ts", "lib.dom.d.ts", "lib.dom.iterable.d.ts"],
  noEmit: true,
  allowImportingTsExtensions: true,
  strict: false,
  skipLibCheck: true,
};
const host = {
  getScriptFileNames: () => [...files.keys()],
  getScriptVersion: (f) => String(versions.get(path.resolve(f)) ?? 0),
  getScriptSnapshot: (f) => {
    const t = files.get(path.resolve(f)) ?? (fs.existsSync(f) ? fs.readFileSync(f, "utf8") : undefined);
    return t === undefined ? undefined : ts.ScriptSnapshot.fromString(t);
  },
  getCurrentDirectory: () => ROOT,
  getCompilationSettings: () => options,
  getDefaultLibFileName: (o) => ts.getDefaultLibFilePath(o),
  fileExists: (f) => files.has(path.resolve(f)) || ts.sys.fileExists(f),
  readFile: (f) => files.get(path.resolve(f)) ?? ts.sys.readFile(f),
  readDirectory: ts.sys.readDirectory,
  directoryExists: ts.sys.directoryExists,
  getDirectories: ts.sys.getDirectories,
};
const ls = ts.createLanguageService(host, ts.createDocumentRegistry());
const setText = (f, s) => {
  files.set(f, s);
  versions.set(f, versions.get(f) + 1);
};
const applyEdits = (s, edits) => {
  for (const e of [...edits].sort((a, b) => b.span.start - a.span.start))
    s = s.slice(0, e.span.start) + e.newText + s.slice(e.span.start + e.span.length);
  return s;
};

const tsFiles = [...origin.keys()];

/* ---------- 2. JSDoc-Casts → as (vor den Annotationen, sonst hält der Code-Fix sie für Deklarations-Typen) ---------- */
const castTag = (src, node) => {
  /* ParenthesizedExpression mit direkt davorstehendem /** @type {T} *\/ (Trivia per Hand lesen:
     getLeadingCommentRanges liefert mitten in der Zeile nichts) */
  const trivia = src.text.slice(node.getFullStart(), node.getStart(src));
  const m = /\/\*\*\s*@type\s*\{((?:(?!\*\/)[\s\S])+)\}\s*\*\/\s*$/.exec(trivia);
  return m ? { pos: node.getFullStart() + m.index, type: m[1].trim() } : null;
};
for (const f of tsFiles) {
  for (;;) {
    const src = ts.createSourceFile(f, files.get(f), ts.ScriptTarget.Latest, true);
    let inner = null;
    const visit = (n) => {
      if (ts.isParenthesizedExpression(n) && castTag(src, n)) {
        inner = n; /* tiefster zuletzt gefunden: erst Kinder ansehen */
      }
      n.forEachChild(visit);
    };
    visit(src);
    if (!inner) break;
    const tag = castTag(src, inner);
    const expr = inner.expression.getText(src);
    const s = files.get(f);
    setText(f, s.slice(0, tag.pos) + `(${expr} as ${tag.type})` + s.slice(inner.end));
    stats[rel(f)].casts++;
  }
}

/* ---------- 3. JSDoc → Annotationen ---------- */
for (const f of tsFiles) {
  for (let round = 0; round < 5; round++) {
    let fix;
    try {
      fix = ls.getCombinedCodeFix({ type: "file", fileName: f }, "annotateWithTypeFromJSDoc", {}, {});
    } catch {
      break;
    }
    const mine = fix.changes.filter((c) => path.resolve(c.fileName) === f).flatMap((c) => c.textChanges);
    if (!mine.length) break;
    stats[rel(f)].annotate += mine.length;
    setText(f, applyEdits(files.get(f), mine));
  }
}

/* ---------- 3b. In JS sind alle Parameter optional: fehlende Argumente → Parameter optional machen ---------- */
for (let round = 0; round < 10; round++) {
  const edits = new Map(); /* Datei → Set von Positionen (Ende des Parameternamens) */
  for (const f of tsFiles) {
    const prog = ls.getProgram();
    const src = prog.getSourceFile(f);
    for (const d of prog.getSemanticDiagnostics(src)) {
      if (d.code !== 2554 && d.code !== 2555) continue;
      const checker = prog.getTypeChecker();
      /* Aufruf an der Fehlerstelle finden */
      const find = (n) => (d.start >= n.getStart(src) && d.start < n.end ? n.forEachChild(find) || n : undefined);
      let call = find(src);
      while (call && !ts.isCallExpression(call) && !ts.isNewExpression(call)) call = call.parent;
      if (!call) continue;
      const sig = checker.getResolvedSignature(call);
      const decl = sig && sig.declaration;
      if (!decl || !decl.parameters) continue;
      const dsrc = decl.getSourceFile();
      if (!files.has(path.resolve(dsrc.fileName)) || dsrc.fileName.endsWith(".d.ts")) continue;
      const given = (call.arguments || []).length;
      decl.parameters.forEach((prm, i) => {
        if (i < given || prm.questionToken || prm.initializer || prm.dotDotDotToken) return;
        const key = path.resolve(dsrc.fileName);
        if (!edits.has(key)) edits.set(key, new Set());
        edits.get(key).add(prm.name.end);
      });
    }
  }
  if (!edits.size) break;
  for (const [f, set] of edits) {
    const e = [...set].map((pos) => ({ span: { start: pos, length: 0 }, newText: "?" }));
    setText(f, applyEdits(files.get(f), e));
    if (stats[rel(f)]) stats[rel(f)].optional = (stats[rel(f)].optional || 0) + e.length;
  }
}

/* ---------- 4. Typ-Kommentare aufräumen ---------- */
const TYPE_LINE = /^\s*\*?\s*@(param|type|returns?)\b.*$/;
for (const f of tsFiles) {
  const src = ts.createSourceFile(f, files.get(f), ts.ScriptTarget.Latest, true);
  const s = src.text;
  const edits = [];
  const re = /\/\*\*[\s\S]*?\*\//g;
  let m;
  while ((m = re.exec(s))) {
    const body = m[0];
    const inner = body
      .replace(/^\/\*\*/, "")
      .replace(/\*\/$/, "")
      .split("\n")
      .map((l) => l.replace(/^\s*\*\s?/, "").trim())
      .filter(Boolean);
    if (!inner.some((l) => /^@(param|type|returns?)\b/.test(l))) continue;
    const rest = inner.filter((l) => !/^@(param|type|returns?)\b/.test(l) && !/^\{.*\}/.test(l));
    let start = m.index,
      end = m.index + body.length;
    let text;
    if (!rest.length) {
      /* ganzer Kommentar weg, samt Zeile, wenn er allein darauf steht */
      const ls0 = s.lastIndexOf("\n", start - 1) + 1;
      const le = s.indexOf("\n", end);
      if (/^\s*$/.test(s.slice(ls0, start)) && /^\s*$/.test(s.slice(end, le < 0 ? s.length : le))) {
        start = ls0;
        end = le < 0 ? s.length : le + 1;
      } else if (s[end] === " ") end++;
      text = "";
    } else {
      text = rest.length === 1 ? `/** ${rest[0]} */` : "/**\n" + rest.map((l) => ` * ${l}`).join("\n") + "\n */";
    }
    edits.push({ span: { start, length: end - start }, newText: text });
    stats[rel(f)].comments++;
  }
  if (edits.length) setText(f, applyEdits(s, edits));
}

/* ---------- Bericht und Schreiben ---------- */
let leftovers = 0;
for (const f of tsFiles) {
  const s = files.get(f);
  const left = (s.match(/@(param|type|returns?)\b/g) || []).length;
  leftovers += left;
  const st = stats[rel(f)];
  console.log(
    `${rel(f)}: ${st.annotate} Annotationen, ${st.casts} Casts, ${st.optional || 0} optionale Parameter, ${st.comments} Kommentare${left ? `, ${left} JSDoc-Reste` : ""}`,
  );
}
console.log(`${tsFiles.length} Dateien, ${leftovers} JSDoc-Reste${DRY ? " (Trockenlauf, nichts geschrieben)" : ""}`);

if (!DRY) {
  for (const f of tsFiles) {
    execSync(`git mv "${rel(origin.get(f))}" "${rel(f)}"`, { cwd: ROOT });
    fs.writeFileSync(f, files.get(f));
  }
  execSync("npx prettier --write src --log-level warn", { cwd: ROOT, stdio: "inherit" });
}
