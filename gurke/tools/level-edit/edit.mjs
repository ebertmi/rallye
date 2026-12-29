/* Ändert ein Level in einer Level-Datei (src/levels/worldN.ts, bonus.ts) an einer Stelle.
   Der Text wird mit dem TypeScript-Parser gelesen und nur an der betroffenen Stelle ersetzt,
   alles andere (Kommentare, Reihenfolge) bleibt erhalten. Danach formatiert Prettier. */
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import * as prettier from "prettier";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const DEFAULT_FILE = path.join(ROOT, "src/levels/world1.ts");

const isIdentifier = (key) => /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key);

/* Wert als TypeScript-Quelltext */
export function toSource(value) {
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error("Zahl ist nicht endlich");
    return String(value);
  }
  if (typeof value === "string") return JSON.stringify(value);
  if (typeof value === "boolean") return String(value);
  if (Array.isArray(value)) return `[${value.map(toSource).join(", ")}]`;
  if (value !== null && typeof value === "object") {
    const parts = Object.entries(value).map(
      ([key, entry]) => `${isIdentifier(key) ? key : JSON.stringify(key)}: ${toSource(entry)}`,
    );
    return `{ ${parts.join(", ")} }`;
  }
  throw new Error(`Wert nicht darstellbar: ${typeof value}`);
}

/* Level-Knoten (ObjectLiteralExpression) in der Datei suchen und prüfen */
function findLevel(text, levelIndex, levelName) {
  const sf = ts.createSourceFile("level.ts", text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const mismatch = () => new Error("Level passt nicht (Datei wurde geändert?)");
  let init = null;
  for (const st of sf.statements) {
    if (!ts.isVariableStatement(st)) continue;
    if (!st.modifiers?.some((mod) => mod.kind === ts.SyntaxKind.ExportKeyword)) continue;
    init = st.declarationList.declarations[0]?.initializer ?? null;
    if (init) break;
  }
  if (!init) throw mismatch();
  let level = init;
  if (levelIndex !== null) {
    if (!ts.isArrayLiteralExpression(init)) throw mismatch();
    level = init.elements[levelIndex];
  }
  if (!level || !ts.isObjectLiteralExpression(level)) throw mismatch();
  const nameProp = findProp(level, "name");
  if (!nameProp || !ts.isStringLiteralLike(nameProp.initializer) || nameProp.initializer.text !== levelName)
    throw mismatch();
  return level;
}

function propName(prop) {
  if (!ts.isPropertyAssignment(prop)) return null;
  const nameNode = prop.name;
  return ts.isIdentifier(nameNode) || ts.isStringLiteralLike(nameNode) ? nameNode.text : null;
}

function findProp(obj, key) {
  return obj.properties.find((prop) => propName(prop) === key) ?? null;
}

/* Kind eines Knotens: bei Objekt der Wert-Knoten der Eigenschaft, bei Liste das Element */
function child(node, key) {
  if (ts.isObjectLiteralExpression(node) && typeof key === "string") return findProp(node, key)?.initializer ?? null;
  if (ts.isArrayLiteralExpression(node) && typeof key === "number") return node.elements[key] ?? null;
  throw new Error(`Pfad passt nicht zur Struktur bei ${JSON.stringify(key)}`);
}

/* Verschachtelten Wert für einen noch fehlenden Pfadrest bauen */
function buildNested(rest, value) {
  if (rest.length === 0) return value;
  const [key, ...tail] = rest;
  if (typeof key === "number") {
    if (key !== 0) throw new Error("Fehlende Liste kann nur mit Index 0 angelegt werden");
    return [buildNested(tail, value)];
  }
  return { [key]: buildNested(tail, value) };
}

function splice(text, start, end, insert) {
  return text.slice(0, start) + insert + text.slice(end);
}

/* Eigenschaft neu an Objekt anhängen */
function addProperty(text, obj, key, valueText) {
  const entry = `${isIdentifier(key) ? key : JSON.stringify(key)}: ${valueText}`;
  const last = obj.properties[obj.properties.length - 1];
  if (last) return splice(text, last.getEnd(), last.getEnd(), `, ${entry}`);
  return splice(text, obj.getStart() + 1, obj.getStart() + 1, ` ${entry} `);
}

/* Element in Liste einfügen (vor dem Element an index, sonst am Ende) */
function insertElement(text, list, index, valueText) {
  const els = list.elements;
  if (index < 0 || index > els.length) throw new Error("Index außerhalb der Liste");
  /* ab getFullStart, damit ein Kommentar über dem alten Element bei diesem bleibt */
  if (index < els.length) return splice(text, els[index].getFullStart(), els[index].getFullStart(), ` ${valueText},`);
  if (els.length > 0) return splice(text, els[els.length - 1].getEnd(), els[els.length - 1].getEnd(), `, ${valueText}`);
  return splice(text, list.getStart() + 1, list.getStart() + 1, valueText);
}

function applyOne(text, { levelIndex, levelName }, op) {
  const level = findLevel(text, levelIndex, levelName);
  const route = op.path;
  if (!Array.isArray(route) || route.length === 0) throw new Error("Pfad fehlt");

  if (op.op === "insert") {
    const list = route.reduce((node, key) => (node ? child(node, key) : null), level);
    if (!list) return applyOne(text, { levelIndex, levelName }, { op: "set", path: route, value: [op.value] });
    if (!ts.isArrayLiteralExpression(list)) throw new Error("insert braucht eine Liste");
    return insertElement(text, list, op.index, toSource(op.value));
  }

  /* bis zum letzten vorhandenen Knoten laufen */
  let node = level;
  let depth = 0;
  while (depth < route.length) {
    const next = child(node, route[depth]);
    if (!next) break;
    node = next;
    depth++;
  }
  const complete = depth === route.length;

  if (op.op === "set") {
    if (complete) return splice(text, node.getStart(), node.getEnd(), toSource(op.value));
    const key = route[depth];
    const valueText = toSource(buildNested(route.slice(depth + 1), op.value));
    if (ts.isObjectLiteralExpression(node)) return addProperty(text, node, key, valueText);
    if (key !== node.elements.length) throw new Error("Index außerhalb der Liste");
    return insertElement(text, node, key, valueText);
  }

  if (op.op === "delete") {
    if (!complete) throw new Error("delete: Pfad existiert nicht");
    const parentPath = route.slice(0, -1);
    const parent = parentPath.reduce((cur, key) => child(cur, key), level);
    const items = ts.isObjectLiteralExpression(parent) ? parent.properties : parent.elements;
    const target = ts.isObjectLiteralExpression(parent) ? findProp(parent, route[route.length - 1]) : node;
    const at = items.indexOf(target);
    /* Kommentare über dem Element gehören zu ihm und gehen mit; Kommentare über dem Nachbarn bleiben */
    const comma = /^\s*,/.exec(text.slice(target.getEnd()));
    if (comma) return splice(text, target.getFullStart(), target.getEnd() + comma[0].length, "");
    if (at > 0) return splice(text, items[at - 1].getEnd(), target.getEnd(), "");
    return splice(text, target.getFullStart(), target.getEnd(), "");
  }
  throw new Error(`Unbekannte Op: ${op.op}`);
}

export async function applyLevelEdit(source, { levelIndex, levelName, ops }, { filePath = DEFAULT_FILE } = {}) {
  let text = source;
  for (const op of ops) text = applyOne(text, { levelIndex, levelName }, op);
  /* Syntaxprüfung */
  const result = ts.transpileModule(text, { reportDiagnostics: true });
  if (result.diagnostics?.length) {
    const msg = result.diagnostics.map((diag) => ts.flattenDiagnosticMessageText(diag.messageText, "\n")).join("; ");
    throw new Error(`Syntaxfehler im Ergebnis: ${msg}`);
  }
  const config = (await prettier.resolveConfig(filePath)) ?? {};
  return prettier.format(text, { ...config, parser: "typescript" });
}
