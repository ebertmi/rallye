// Panel zum Bearbeiten der Werte des gewählten Eintrags (oder der Einzelwerte des Levels)
import { LIST_FIELDS, OBJECT_KEYS, SCALARS } from "../../levels/schema.ts";
import { KIND_VALUES, DIR_VALUES } from "./defaults.ts";
import { doorHelp, listHelp, scalarHelp, levelMode, listWorks, modesText, modeNames } from "./help.ts";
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
type Tab = "objects" | "level";
let tab: Tab = "objects";
let lastSelection = ""; /* um bei neuer Auswahl auf den Tab „Objekte“ zu wechseln */

export function initPanel(host: PanelHost) {
  panelHost = host;
  panel = document.createElement("div");
  panel.className = "gurke-werkstatt";
  panel.id = "werkstatt-panel";
  panel.style.cssText =
    "position:fixed;right:0;top:50px;width:280px;max-height:85vh;overflow:auto;z-index:1000;" +
    "font:12px monospace;background:rgba(0,0,0,.8);color:#fff;padding:6px;display:none";
  /* Eingaben im Panel lösen keine Spiel-Tasten aus */
  for (const type of ["keydown", "keyup", "keypress"]) panel.addEventListener(type, (e) => e.stopPropagation());
  /* Klicks im Panel gehören nicht dem Spiel */
  panel.addEventListener("pointerdown", (e) => e.stopPropagation());
  document.body.appendChild(panel);
}

/* hat ein Eingabefeld des Panels den Fokus? */
function hasFocus(): boolean {
  const active = document.activeElement;
  /* nur Eingabefelder zählen: ein angeklickter Knopf (Reiter, Palette) darf den Neuaufbau nicht sperren */
  return !!panel && !!active && panel.contains(active) && ["INPUT", "SELECT", "TEXTAREA"].includes(active.tagName);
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
  const sel = panelHost.getSelection();
  const selKey = sel ? JSON.stringify(sel) : "";
  if (selKey && selKey !== lastSelection) tab = "objects";
  lastSelection = selKey;
  addTabs(root);
  if (tab === "level") buildLevel(root, level);
  else buildObjects(root, level, sel);
}

/* Reiter oben: Objekte | Level */
function addTabs(root: HTMLDivElement) {
  const bar = document.createElement("div");
  bar.style.cssText = "display:flex;gap:4px;margin-bottom:6px;position:sticky;top:-6px;background:#111;padding:2px 0";
  for (const [key, text] of [
    ["objects", "Objekte"],
    ["level", "Level"],
  ] as [Tab, string][]) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.tab = key;
    button.textContent = text;
    const active = tab === key;
    button.style.cssText =
      "flex:1;font:bold 12px monospace;padding:3px;border:1px solid #888;cursor:pointer;" +
      (active ? "background:#fd4;color:#000" : "background:#333;color:#fff");
    button.addEventListener("click", () => {
      tab = key;
      refreshPanel();
    });
    bar.appendChild(button);
  }
  root.appendChild(bar);
}

function addNote(root: HTMLElement, text: string, color = "#aaa") {
  const note = document.createElement("div");
  note.style.cssText = `color:${color};font-size:11px;margin:2px 0 6px;white-space:normal`;
  note.textContent = text;
  root.appendChild(note);
  return note;
}

function addHeading(root: HTMLElement, text: string) {
  const head = document.createElement("div");
  head.style.cssText = "font-weight:bold;margin:8px 0 4px;border-top:1px solid #666;padding-top:4px";
  head.textContent = text;
  root.appendChild(head);
}

/* Reiter „Objekte“: gewähltes Objekt, Warnungen, Palette */
function buildObjects(root: HTMLDivElement, level: Level, sel: PanelSelection) {
  const raw = level as Record<string, any>;
  const mode = levelMode(level);
  const title = document.createElement("div");
  title.style.cssText = "font-weight:bold;margin-bottom:2px";
  root.appendChild(title);
  if (!sel) {
    title.textContent = "Nichts ausgewählt";
    addNote(root, "Objekt im Bild anklicken oder unten eines hinzufügen.");
  } else if ("door" in sel) {
    title.textContent = "Tür · door";
    addNote(root, "Ziel des Levels. Tür-Sprünge (hops) nur im Code.");
    for (const spec of fieldSpecs(OBJECT_KEYS.door.filter((n) => n !== "hops?")))
      addField(
        root,
        spec.name,
        raw.door?.[spec.name],
        spec.optional,
        "any",
        ["door", spec.name],
        "",
        doorHelp[spec.name],
      );
  } else {
    const entry = raw[sel.listKey]?.[sel.index];
    const help = listHelp[sel.listKey];
    title.textContent = `${help?.label ?? sel.listKey} · ${sel.listKey}[${sel.index}]`;
    if (!entry) {
      addNote(root, "(nichts)");
    } else {
      if (help) addNote(root, help.text);
      if (!listWorks(sel.listKey, mode))
        addNote(root, `⚠ wirkt nur in: ${modesText(help.modes)} – dieses ist ein ${modeNames[mode]}`, "#f66");
      for (const spec of fieldSpecs((LIST_FIELDS as any)[sel.listKey]))
        addField(
          root,
          spec.name,
          entry[spec.name],
          spec.optional,
          "any",
          [sel.listKey, sel.index, spec.name],
          sel.listKey,
          help?.fields[spec.name],
        );
    }
  }
  /* Listen im Level, die in diesem Modus nichts bewirken */
  for (const listKey of Object.keys(LIST_FIELDS)) {
    const list = raw[listKey];
    if (Array.isArray(list) && list.length && !listWorks(listKey, mode))
      addNote(
        root,
        `⚠ ${listHelp[listKey].label} (${listKey}, ${list.length}×) wirkt nur in: ${modesText(listHelp[listKey].modes)}`,
        "#f66",
      );
  }
  addPalette(root, mode);
}

/* Abschnitt „Hinzufügen“: ein Knopf je Objekt-Art, die im Modus des Levels wirkt */
function addPalette(root: HTMLDivElement, mode: ReturnType<typeof levelMode>) {
  addHeading(root, `Hinzufügen (${modeNames[mode]})`);
  for (const listKey of Object.keys(LIST_FIELDS)) {
    if (!listWorks(listKey, mode)) continue;
    const help = listHelp[listKey];
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.list = listKey;
    button.textContent = help?.label ?? listKey;
    button.title = `${listKey}: ${help?.text ?? ""}`;
    button.style.cssText = "font:12px monospace;margin:1px";
    button.addEventListener("click", () => panelHost.startPlacing(listKey));
    root.appendChild(button);
  }
}

/* Reiter „Level“: Einzelwerte, die im Modus des Levels wirken (oder schon gesetzt sind) */
function buildLevel(root: HTMLDivElement, level: Level) {
  const raw = level as Record<string, any>;
  const mode = levelMode(level);
  const title = document.createElement("div");
  title.style.cssText = "font-weight:bold;margin-bottom:2px";
  title.textContent = `Level · ${modeNames[mode]}`;
  root.appendChild(title);
  addNote(root, "Leeres Feld + Enter entfernt den Wert (Standard gilt).");
  for (const [key, type] of Object.entries(SCALARS)) {
    const help = scalarHelp[key];
    if (help?.modes && !help.modes.includes(mode) && raw[key] === undefined) continue;
    /* der Name ist Pflicht (Zuordnung beim Speichern) */
    addField(root, key, raw[key], key !== "name", type, [key], "", help?.text);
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
  helpText?: string,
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
  if (helpText) row.title = helpText;
  root.appendChild(row);
  if (helpText) addNote(root, helpText).style.margin = "0 0 4px";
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
