// Änderungen („Ops“) an Level-Daten: anwenden und vorab prüfen
import { DERIVED_KEYS } from "../../levels/schema.ts";
import { validateLevel } from "../../levels/validate.ts";
import { KIND_VALUES } from "./defaults.ts";

export type LevelOp =
  | { op: "set"; path: (string | number)[]; value: any }
  | { op: "delete"; path: (string | number)[] }
  | { op: "insert"; path: [string]; index: number; value: any };

/* tiefe Kopie ohne abgeleitete Felder (so wie die Daten in der Datei stehen) */
export function rawLevel(level: Level): Record<string, any> {
  const raw = structuredClone(level) as Record<string, any>;
  for (const key of DERIVED_KEYS) delete raw[key];
  return raw;
}

/* geht den Pfad bis zum Elternobjekt (legt fehlende Zwischenstufen an, wenn `create`) */
function parentOf(raw: Record<string, any>, path: (string | number)[], create: boolean): any {
  let node: any = raw;
  for (let i = 0; i < path.length - 1; i++) {
    const key = path[i];
    if (node[key] == null) {
      if (!create) throw new Error(`Pfad existiert nicht: ${path.join(".")}`);
      node[key] = typeof path[i + 1] === "number" ? [] : {};
    }
    node = node[key];
  }
  return node;
}

/* wendet Ops der Reihe nach auf das Objekt an (verändert `raw`) */
export function applyOps(raw: Record<string, any>, ops: LevelOp[]): Record<string, any> {
  for (const op of ops) {
    if (op.op === "insert") {
      const key = op.path[0];
      if (raw[key] == null) raw[key] = [];
      raw[key].splice(op.index, 0, structuredClone(op.value));
    } else if (op.op === "set") {
      const parent = parentOf(raw, op.path, true);
      parent[op.path[op.path.length - 1]] = structuredClone(op.value);
    } else if (op.op === "delete") {
      const parent = parentOf(raw, op.path, false);
      const last = op.path[op.path.length - 1];
      if (Array.isArray(parent)) parent.splice(last as number, 1);
      else delete parent[last];
    } else {
      throw new Error(`Unbekannte Op: ${(op as any).op}`);
    }
  }
  return raw;
}

/* prüft Ops auf einer Kopie: Schema und bekannte Werte; wirft mit deutscher Meldung */
export function checkOps(level: Level, ops: LevelOp[]): void {
  const raw = applyOps(rawLevel(level), ops);
  if (typeof raw.name !== "string" || raw.name === "") throw new Error("Das Level braucht einen Namen");
  validateLevel(raw);
  for (const listKey of Object.keys(KIND_VALUES)) {
    const list = raw[listKey];
    if (!Array.isArray(list)) continue;
    list.forEach((entry: Record<string, any>, i: number) => {
      const kind = entry.kind;
      if (kind === undefined || kind === "" || kind === null) return; // leer ist erlaubt (bei Pflicht prüft das Schema)
      if (!KIND_VALUES[listKey].includes(kind))
        throw new Error(`Unbekannte Art "${kind}" in ${listKey}[${i}] (erlaubt: ${KIND_VALUES[listKey].join(", ")})`);
    });
  }
}
