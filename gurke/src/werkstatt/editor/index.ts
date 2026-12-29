// Editor der Werkstatt: Bearbeiten-Modus, Auswahl, Löschen, Kopieren, Undo (nur Dev-Server)
import { LIST_FIELDS } from "../../levels/schema.ts";
import { checkOps, rawLevel, type LevelOp } from "./ops.ts";
import { entryBox, doorBox, type Box } from "./shapes.ts";
import { saveOps, undo, redo, historySize, type SaveResult } from "./client.ts";

export type EditorHost = {
  getGame: () => Game | null;
  getLevelN: () => number;
  getLevel: () => Level | null;
  setPaused: (value: boolean) => void;
  restart: (x: number | null) => void;
  setMessage: (text: string, isError?: boolean) => void;
  toWorld: (clientX: number, clientY: number) => { x: number; y: number };
};

type Selection = { listKey: string; index: number } | { door: true } | null;

const LIST_KEYS = Object.keys(LIST_FIELDS);
/* Felder, die beim Kopieren um 20 nach rechts wandern */
const SHIFT_FIELDS = ["x", "from", "to", "trig", "toX"];

let host: EditorHost;
let editing = false;
let selection: Selection = null;
let busy = false; /* ein Speichervorgang läuft: weitere Eingaben warten nicht, sie werden ignoriert */

export function initEditor(editorHost: EditorHost) {
  host = editorHost;
  (window as any).__werkstatt.editor = {
    get state() {
      return { editing, selection, ...historySize() };
    },
  };
}

export function isEditing() {
  return editing;
}

/* Auswahl nur behalten, wenn es den Eintrag noch gibt */
function validSelection(level: Level | null): Selection {
  if (!level || !selection) return null;
  if ("door" in selection) return level.door ? selection : null;
  const list = (level as any)[selection.listKey];
  return Array.isArray(list) && selection.index < list.length ? selection : null;
}

/* Alle wählbaren Rahmen des Levels */
function allBoxes(level: Level): { selection: Selection; box: Box }[] {
  const out: { selection: Selection; box: Box }[] = [];
  for (const listKey of LIST_KEYS) {
    const list = (level as any)[listKey];
    if (!Array.isArray(list)) continue;
    list.forEach((entry: any, index: number) => {
      if (entry && typeof entry === "object")
        out.push({ selection: { listKey, index }, box: entryBox(listKey, entry) });
    });
  }
  if (level.door) out.push({ selection: { door: true }, box: doorBox(level.door as any) });
  return out;
}

/* Ergebnis eines Speichervorgangs melden */
function report(result: SaveResult, okText: string) {
  if (result.ok) host.setMessage(okText);
  else host.setMessage(result.error ?? "Fehler", true);
}

async function commit(ops: LevelOp[], okText: string) {
  const level = host.getLevel();
  if (!level || busy) return;
  try {
    checkOps(level, ops);
  } catch (err) {
    host.setMessage(err instanceof Error ? err.message : String(err), true);
    return;
  }
  busy = true;
  try {
    report(await saveOps(host.getLevelN(), level.name, ops), okText);
  } finally {
    busy = false;
  }
}

async function history(action: () => Promise<SaveResult>, okText: string) {
  if (busy) return;
  busy = true;
  try {
    report(await action(), okText);
  } finally {
    busy = false;
  }
}

function toggleEditing() {
  editing = !editing;
  selection = null;
  if (editing) {
    const game = host.getGame();
    host.restart(game && game.mode === "run" ? game.player.x + game.player.w / 2 : null);
    host.setPaused(true);
    host.setMessage("Bearbeiten an");
  } else {
    host.setPaused(false);
    host.setMessage("Bearbeiten aus");
  }
}

function deleteSelected() {
  const sel = validSelection(host.getLevel());
  if (!sel) return;
  if ("door" in sel) {
    host.setMessage("Die Tür ist das Ziel und lässt sich nur verschieben", true);
    return;
  }
  const path: (string | number)[] = [sel.listKey, sel.index];
  selection = null;
  void commit([{ op: "delete", path }], "gespeichert (gelöscht)");
}

function copySelected() {
  const level = host.getLevel();
  const sel = validSelection(level);
  if (!level || !sel) return;
  if ("door" in sel) {
    host.setMessage("Die Tür lässt sich nicht kopieren", true);
    return;
  }
  const entry = rawLevel(level)[sel.listKey][sel.index];
  const copy = structuredClone(entry);
  for (const field of SHIFT_FIELDS) if (typeof copy[field] === "number") copy[field] += 20;
  selection = { listKey: sel.listKey, index: sel.index + 1 };
  void commit([{ op: "insert", path: [sel.listKey], index: sel.index + 1, value: copy }], "gespeichert (kopiert)");
}

/* Taste behandeln; true = verbraucht */
export function editorKey(e: KeyboardEvent): boolean {
  const target = e.target as HTMLElement | null;
  if (target && ["INPUT", "SELECT", "TEXTAREA"].includes(target.tagName)) return false;
  const key = e.key;
  const mod = e.ctrlKey || e.metaKey;
  if (!mod && !e.altKey && (key === "e" || key === "E")) {
    toggleEditing();
    return true;
  }
  if (!editing) return false;
  if (mod && (key === "z" || key === "Z")) {
    if (e.shiftKey) void history(redo, "wiederholt");
    else void history(undo, "rückgängig");
    return true;
  }
  if (mod || e.altKey) return false;
  if (key === "Delete" || key === "Backspace") deleteSelected();
  else if (key === "d" || key === "D") copySelected();
  else if (key === "Escape") selection = null;
  else return false;
  return true;
}

/* Klick im Bearbeiten-Modus: Auswahl setzen; true = verbraucht */
export function editorPointerDown(e: PointerEvent): boolean {
  if (!editing) return false;
  const level = host.getLevel();
  if (!level) return true;
  const point = host.toWorld(e.clientX, e.clientY);
  let best: { selection: Selection; area: number } | null = null;
  for (const item of allBoxes(level)) {
    const b = item.box;
    if (point.x < b.x || point.x > b.x + b.w || point.y < b.y || point.y > b.y + b.h) continue;
    const area = b.w * b.h;
    if (!best || area < best.area) best = { selection: item.selection, area };
  }
  selection = best ? best.selection : null;
  return true;
}

/* Rahmen über das Spiel zeichnen (Weltkoordinaten wie in overlay.ts) */
export function drawEditor(game: Game) {
  if (!editing) return;
  const level = host.getLevel();
  if (!level) return;
  const sel = validSelection(level);
  const ctx = game.ctx;
  ctx.save();
  ctx.setTransform(game.dpr, 0, 0, game.dpr, 0, 0);
  ctx.setLineDash([]);
  for (const item of allBoxes(level)) {
    const chosen =
      sel &&
      item.selection &&
      ("door" in sel
        ? "door" in item.selection
        : !("door" in item.selection) && item.selection.listKey === sel.listKey && item.selection.index === sel.index);
    ctx.strokeStyle = chosen ? "#ffd23f" : "rgba(255,255,255,.35)";
    ctx.lineWidth = chosen ? 2 : 1;
    const b = item.box;
    ctx.strokeRect(Math.round(b.x - game.cameraX) + 0.5, Math.round(b.y - game.cameraY) + 0.5, b.w, b.h);
  }
  ctx.restore();
}
