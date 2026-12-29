// Panel zum Bearbeiten der Werte des gewählten Eintrags (oder der Einzelwerte des Levels)
import { LIST_FIELDS, OBJECT_KEYS, SCALARS } from "../../levels/schema.ts";
import { KIND_VALUES, DIR_VALUES } from "./defaults.ts";
import type { LevelOp } from "./ops.ts";

/* Auswahl wie im Editor: Listen-Eintrag, Tür oder nichts */
export type PanelSelection = { listKey: string; index: number } | { door: true } | null;

export type PanelHost = {
  getLevel: () => Level | null;
  getSelection: () => PanelSelection;
  isEditing: () => boolean;
  commit: (ops: LevelOp[], okText: string) => void;
  setMessage: (text: string, isError?: boolean) => void;
  startPlacing: (listKey: string) => void;
};

let panelHost: PanelHost;
let panel: HTMLDivElement | null = null;
let builtFor: Level | null = null; /* Level-Objekt beim letzten Aufbau (Live-Neuladen erkennen) */

export function initPanel(host: PanelHost) {
  panelHost = host;
  panel = document.createElement("div");
  panel.className = "gurke-werkstatt";
  panel.style.cssText =
    "position:fixed;right:0;top:50px;width:240px;max-height:80vh;overflow:auto;z-index:1000;" +
    "font:12px monospace;background:rgba(0,0,0,.8);color:#fff;padding:6px;display:none";
  /* Eingaben im Panel lösen keine Spiel-Tasten aus */
  for (const type of ["keydown", "keyup", "keypress"]) panel.addEventListener(type, (e) => e.stopPropagation());
  /* Klicks im Panel gehören nicht dem Spiel */
  panel.addEventListener("pointerdown", (e) => e.stopPropagation());
  document.body.appendChild(panel);
}

/* hat ein Eingabefeld des Panels den Fokus? */
function hasFocus(): boolean {
  return !!panel && panel.contains(document.activeElement) && document.activeElement !== panel;
}

/* Panel bei Bedarf neu aufbauen (nicht während einer Eingabe); `force` baut auch bei gleichem Level neu */
export function refreshPanel(force = true) {
  if (!panel) return;
  const level = panelHost.getLevel();
  if (!panelHost.isEditing() || !level) {
    panel.style.display = "none";
    builtFor = null;
    return;
  }
  if (!force && level === builtFor) return;
  if (hasFocus()) return;
  builtFor = level;
  panel.style.display = "block";
  build(panel, level);
}

/* nach Live-Neuladen: anderes Level-Objekt als beim letzten Aufbau */
export function syncPanel() {
  refreshPanel(false);
}

type FieldSpec = { name: string; optional: boolean };

function fieldSpecs(names: string[]): FieldSpec[] {
  return names.map((n) => ({ name: n.replace("?", ""), optional: n.endsWith("?") }));
}

function build(root: HTMLDivElement, level: Level) {
  root.replaceChildren();
  buildValues(root, level);
  addPalette(root);
}

/* Abschnitt „Hinzufügen“: ein Knopf je Listen-Schlüssel */
function addPalette(root: HTMLDivElement) {
  const head = document.createElement("div");
  head.style.cssText = "font-weight:bold;margin:8px 0 4px;border-top:1px solid #666;padding-top:4px";
  head.textContent = "Hinzufügen";
  root.appendChild(head);
  for (const listKey of Object.keys(LIST_FIELDS)) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = listKey;
    button.style.cssText = "font:12px monospace;margin:1px";
    button.addEventListener("click", () => panelHost.startPlacing(listKey));
    root.appendChild(button);
  }
}

function buildValues(root: HTMLDivElement, level: Level) {
  const sel = panelHost.getSelection();
  const raw = level as Record<string, any>;
  const title = document.createElement("div");
  title.style.cssText = "font-weight:bold;margin-bottom:4px";
  root.appendChild(title);
  if (sel) {
    const door = "door" in sel;
    const entry = door ? raw.door : raw[sel.listKey]?.[sel.index];
    if (!entry) {
      title.textContent = "(nichts)";
      return;
    }
    title.textContent = door ? "door" : `${sel.listKey}[${sel.index}]`;
    const listKey = door ? "" : sel.listKey;
    const names = door ? OBJECT_KEYS.door.filter((n) => n !== "hops?") : (LIST_FIELDS as any)[listKey];
    const base: (string | number)[] = door ? ["door"] : [listKey, sel.index];
    for (const spec of fieldSpecs(names)) {
      addField(root, spec.name, entry[spec.name], spec.optional, "any", [...base, spec.name], listKey);
    }
  } else {
    title.textContent = "Level";
    for (const [key, type] of Object.entries(SCALARS)) {
      addField(
        root,
        key,
        raw[key],
        key !== "name",
        type,
        [key],
        "",
      ); /* der Name ist Pflicht (Zuordnung beim Speichern) */
    }
  }
}

function addField(
  root: HTMLDivElement,
  name: string,
  value: any,
  optional: boolean,
  type: string,
  path: (string | number)[],
  listKey: string,
) {
  const row = document.createElement("label");
  row.style.cssText = "display:flex;justify-content:space-between;align-items:center;margin:2px 0";
  const label = document.createElement("span");
  label.textContent = name + (optional ? "?" : "");
  row.appendChild(label);
  const kinds = name === "kind" ? KIND_VALUES[listKey] : undefined;
  let input: HTMLInputElement | HTMLSelectElement;
  if (kinds) {
    const select = document.createElement("select");
    const options = optional ? ["", ...kinds] : [...kinds];
    /* unbekannten aktuellen Wert nicht verlieren */
    if (typeof value === "string" && !options.includes(value)) options.push(value);
    for (const o of options) {
      const opt = document.createElement("option");
      opt.value = o;
      opt.textContent = o === "" ? "(leer)" : o;
      select.appendChild(opt);
    }
    select.value = typeof value === "string" ? value : "";
    input = select;
  } else {
    const field = document.createElement("input");
    field.type = "text";
    field.value = value === undefined || value === null ? "" : Array.isArray(value) ? value.join(", ") : String(value);
    if (name === "dir") {
      const list = document.createElement("datalist");
      list.id = "gurke-dir-values";
      for (const d of DIR_VALUES) {
        const opt = document.createElement("option");
        opt.value = d;
        list.appendChild(opt);
      }
      row.appendChild(list);
      field.setAttribute("list", list.id);
    }
    input = field;
  }
  input.style.cssText = "width:120px;font:12px monospace";
  /* Zahl oder Text: nach vorhandenem Wert bzw. Schema-Typ */
  const isNumber = type === "any" ? typeof value === "number" || isNumericField(name) : type === "number";
  const isBoolean = type === "boolean" || typeof value === "boolean";
  /* Zahlenlisten wie door.cp: Komma-getrennt bearbeiten */
  const isList = Array.isArray(value) || (path[0] === "door" && name === "cp");
  input.addEventListener("change", () => apply(input.value, name, optional, isNumber, isBoolean, path, isList));
  row.appendChild(input);
  root.appendChild(row);
}

/* Felder, die Zahlen sind, auch wenn sie gerade fehlen (alles außer Text-, Art- und Richtungsfeldern) */
function isNumericField(name: string): boolean {
  return name !== "kind" && name !== "dir" && name !== "text";
}

function apply(
  text: string,
  name: string,
  optional: boolean,
  isNumber: boolean,
  isBoolean: boolean,
  path: (string | number)[],
  isList = false,
) {
  const trimmed = text.trim();
  if (trimmed === "") {
    if (!optional) {
      panelHost.setMessage(`${name}: darf nicht leer sein`, true);
      return;
    }
    panelHost.commit([{ op: "delete", path }], `gespeichert (${name} entfernt)`);
    return;
  }
  let value: any = text;
  if (isList) {
    value = trimmed.split(",").map((part) => Number(part.trim()));
    if (value.some((n: number) => !Number.isFinite(n))) {
      panelHost.setMessage(`${name}: nur Zahlen, durch Komma getrennt`, true);
      return;
    }
  } else if (isBoolean) {
    if (trimmed !== "true" && trimmed !== "false") {
      panelHost.setMessage(`${name}: nur true oder false`, true);
      return;
    }
    value = trimmed === "true";
  } else if (isNumber) {
    value = Number(trimmed);
    if (!Number.isFinite(value)) {
      panelHost.setMessage(`${name}: "${trimmed}" ist keine Zahl`, true);
      return;
    }
  }
  panelHost.commit([{ op: "set", path, value }], `gespeichert (${name} = ${value})`);
}
