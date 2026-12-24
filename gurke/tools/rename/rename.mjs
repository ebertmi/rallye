#!/usr/bin/env node
/* Benennt Felder bzw. Symbole per TypeScript-Sprachdienst um (wie „Rename Symbol“ in der IDE).
 *
 *   node tools/rename/rename.mjs --type Game        Felder aus names.json → types.Game
 *   node tools/rename/rename.mjs --symbols engine   Symbole aus names.json → symbols.engine
 *   Zusatz: --dry   nur anzeigen, nichts schreiben
 *
 * Alle Stellen werden auf einem Stand berechnet und gemeinsam ersetzt; Tausch-Kollisionen
 * (a → b und b → c im selben Lauf) sind so unkritisch. Danach läuft Prettier.
 */
import ts from "typescript";
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const NAMES = JSON.parse(fs.readFileSync(path.join(ROOT, "tools/rename/names.json"), "utf8"));
const TYPES_FILE = path.join(ROOT, "src/types.d.ts");
const ENGINE_INDEX = path.join(ROOT, "src/engine/index.js");
const HARNESS = path.join(ROOT, "test/harness/run.mjs");

const args = process.argv.slice(2);
const arg = (k) => (args.includes(k) ? args[args.indexOf(k) + 1] : undefined);
const DRY = args.includes("--dry");
const typeName = arg("--type");
const group = arg("--symbols");
if (!typeName === !group) {
  console.error("Aufruf: rename.mjs --type <Typ> | --symbols <Gruppe> [--dry]");
  process.exit(2);
}

/* ---------- Sprachdienst über jsconfig.json ---------- */
const cfgPath = path.join(ROOT, "jsconfig.json");
const cfg = ts.parseJsonConfigFileContent(ts.readConfigFile(cfgPath, ts.sys.readFile).config, ts.sys, ROOT);
const files = new Map(cfg.fileNames.map((f) => [path.resolve(f), fs.readFileSync(f, "utf8")]));
const host = {
  getScriptFileNames: () => [...files.keys()],
  getScriptVersion: () => "0",
  getScriptSnapshot: (f) => {
    const t = files.get(path.resolve(f)) ?? (fs.existsSync(f) ? fs.readFileSync(f, "utf8") : undefined);
    return t === undefined ? undefined : ts.ScriptSnapshot.fromString(t);
  },
  getCurrentDirectory: () => ROOT,
  getCompilationSettings: () => cfg.options,
  getDefaultLibFileName: (o) => ts.getDefaultLibFilePath(o),
  fileExists: ts.sys.fileExists,
  readFile: ts.sys.readFile,
  readDirectory: ts.sys.readDirectory,
  directoryExists: ts.sys.directoryExists,
  getDirectories: ts.sys.getDirectories,
};
const ls = ts.createLanguageService(host, ts.createDocumentRegistry());
const program = ls.getProgram();
const checker = program.getTypeChecker();
const PREFS = { providePrefixAndSuffixTextForRename: true };

/** edits: Datei → Map(start → {len, text}) ; doppelte Stellen werden zusammengefasst */
const edits = new Map();
const addLoc = (loc, newName) => {
  const f = path.resolve(loc.fileName);
  if (!files.has(f)) return; /* nur eigene Quellen */
  const text = (loc.prefixText || "") + newName + (loc.suffixText || "");
  if (!edits.has(f)) edits.set(f, new Map());
  const m = edits.get(f);
  const prev = m.get(loc.textSpan.start);
  if (prev && prev.text !== text) {
    console.error(`Widerspruch bei ${rel(f)}@${loc.textSpan.start}: "${prev.text}" vs "${text}"`);
    process.exit(1);
  }
  m.set(loc.textSpan.start, { len: loc.textSpan.length, text });
};
const renameAt = (file, pos, newName, what) => {
  const locs = ls.findRenameLocations(file, pos, false, false, PREFS);
  if (!locs) {
    console.error(`Nicht umbenennbar: ${what}`);
    process.exit(1);
  }
  locs.forEach((l) => addLoc(l, newName));
  return locs.length;
};
const rel = (f) => path.relative(ROOT, f);
const sf = (f) => program.getSourceFile(f);
const walk = (node, fn) => {
  fn(node);
  node.forEachChild((c) => walk(c, fn));
};

/* ---------- --type: Felder eines Interfaces ---------- */
const renamedGetters = {};
if (typeName) {
  const map = NAMES.types[typeName];
  if (!map) throw new Error(`Typ ${typeName} fehlt in names.json`);
  const src = sf(TYPES_FILE);
  if (!src) throw new Error("src/types.d.ts fehlt");
  let iface;
  walk(src, (n) => {
    if (ts.isInterfaceDeclaration(n) && n.name.text === typeName) iface = n;
  });
  if (!iface) throw new Error(`interface ${typeName} fehlt in src/types.d.ts`);
  for (const [oldName, newName] of Object.entries(map)) {
    const member = iface.members.find((m) => m.name && m.name.getText(src) === oldName);
    if (!member) {
      /* schon umbenannt (z. B. Nachtrag in names.json): überspringen */
      if (iface.members.some((m) => m.name && m.name.getText(src) === newName)) continue;
      console.error(`Feld ${typeName}.${oldName} fehlt im Interface (auch ${newName} nicht)`);
      process.exit(1);
    }
    const c = renameAt(TYPES_FILE, member.name.getStart(src), newName, `${typeName}.${oldName}`);
    console.log(`${typeName}.${oldName} → ${newName}: ${c} Stellen`);
  }
  /* Game: auch die debug-Getter in src/engine/index.js (gleicher Name wie das Feld) */
  if (typeName === "Game") {
    const idx = sf(ENGINE_INDEX);
    walk(idx, (n) => {
      if (
        ts.isPropertyAssignment(n) &&
        n.name.getText(idx) === "debug" &&
        ts.isObjectLiteralExpression(n.initializer)
      ) {
        for (const p of n.initializer.properties) {
          const nm = p.name && p.name.getText(idx);
          if (nm && map[nm]) {
            renameAt(ENGINE_INDEX, p.name.getStart(idx), map[nm], `debug.${nm}`);
            renamedGetters[nm] = map[nm];
          }
        }
      }
    });
  }
}

/* ---------- --symbols: Modul-Symbole und Parameter ---------- */
if (group) {
  const map = Object.fromEntries(Object.entries(NAMES.symbols[group] || {}).filter(([k]) => k !== "_doc"));
  if (!Object.keys(map).length) throw new Error(`Gruppe ${group} fehlt in names.json`);
  const inDir = (f, ...dirs) => dirs.some((d) => rel(f).startsWith(d));
  const scope = {
    params: (f) => inDir(f, "src/engine/"),
    bossParam: (f) => inDir(f, "src/engine/"),
    engine: (f) => inDir(f, "src/engine/"),
    app: (f) => inDir(f, "src/app/", "src/main.js"),
    audio: (f) => inDir(f, "src/audio/"),
  }[group];
  if (!scope) throw new Error(`Unbekannte Gruppe ${group}`);
  const isTop = (decl) => {
    /* Deklaration direkt im Modul (auch export const / function) */
    let p = decl.parent;
    if (ts.isVariableDeclarationList(p)) p = p.parent;
    return ts.isSourceFile(p) || (ts.isVariableStatement(p) && ts.isSourceFile(p.parent));
  };
  const isBoss = (decl) => {
    const t = checker.getTypeAtLocation(decl.name);
    const s = t.aliasSymbol || t.getSymbol();
    return !!s && s.getName() === "Boss";
  };
  const counts = {};
  for (const f of files.keys()) {
    if (!scope(f) || f.endsWith(".d.ts")) continue;
    const src = sf(f);
    walk(src, (n) => {
      let nameNode;
      if (group === "params" || group === "bossParam") {
        if ((ts.isParameter(n) || ts.isVariableDeclaration(n)) && ts.isIdentifier(n.name)) nameNode = n.name;
        if (nameNode && group === "bossParam" && !(ts.isParameter(n) && isBoss(n))) nameNode = undefined;
      } else if (
        (ts.isFunctionDeclaration(n) || (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name))) &&
        n.name &&
        isTop(n)
      )
        nameNode = n.name;
      if (!nameNode || !map[nameNode.text]) return;
      const c = renameAt(f, nameNode.getStart(src), map[nameNode.text], `${rel(f)}: ${nameNode.text}`);
      counts[nameNode.text] = (counts[nameNode.text] || 0) + c;
    });
  }
  for (const [o, n] of Object.entries(map)) console.log(`${o} → ${n}: ${counts[o] || 0} Stellen`);
}

/* ---------- Schreiben ---------- */
let total = 0;
for (const [f, m] of edits) {
  let text = files.get(f);
  const starts = [...m.keys()].sort((a, b) => b - a);
  for (const s of starts) {
    const { len, text: t } = m.get(s);
    text = text.slice(0, s) + t + text.slice(s + len);
  }
  total += starts.length;
  if (!DRY) fs.writeFileSync(f, text);
  console.log(`  ${rel(f)}: ${starts.length}`);
}

/* Golden-Harness: KEYS-Strings und d.<alt> folgen den debug-Gettern */
if (Object.keys(renamedGetters).length) {
  let h = fs.readFileSync(HARNESS, "utf8");
  const before = h;
  for (const [o, n] of Object.entries(renamedGetters)) {
    h = h.replace(new RegExp(`(^\\s*)"${o}",$`, "gm"), `$1"${n}",`);
    h = h.replace(new RegExp(`\\bd\\.${o}\\b`, "g"), `d.${n}`);
  }
  if (h !== before && !DRY) fs.writeFileSync(HARNESS, h);
  console.log(`  ${rel(HARNESS)}: ${h === before ? "unverändert" : "angepasst"}`);
}

console.log(`${total} Ersetzungen${DRY ? " (Trockenlauf, nichts geschrieben)" : ""}`);
if (!DRY && total) execSync("npx prettier --write src test/harness --log-level warn", { cwd: ROOT, stdio: "inherit" });
