// Editor der Werkstatt: Bearbeiten-Modus, Auswahl, Löschen, Kopieren, Undo (nur Dev-Server)
import { onLevelsChanged } from "../../levels/hot.ts";
import { LIST_FIELDS } from "../../levels/schema.ts";
import { checkOps, rawLevel, type LevelOp } from "./ops.ts";
import {
  entryBox,
  doorBox,
  entryHandles,
  doorHandles,
  moveFields,
  doorMoveFields,
  type Box,
  type Handle,
  type HandleKind,
} from "./shapes.ts";
import { defaultEntry } from "./defaults.ts";
import { initPanel, refreshPanel, syncPanel } from "./panel.ts";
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

/* laufendes Ziehen: Startpunkt und Verschiebung in Welt-Einheiten */
type Drag = {
  sel: NonNullable<Selection>;
  kind: HandleKind;
  startX: number;
  startY: number;
  dx: number;
  dy: number;
  free: boolean;
};
const HANDLE_REACH = 5; /* größter Abstand zum Griff, der ihn noch trifft */

let drag: Drag | null = null;
let host: EditorHost;
let editing = false;
let selection: Selection = null;
let placing: string | null = null; /* Platzieren-Modus: Liste, in die der nächste Klick einfügt */
/* ein Speichervorgang läuft – bis die Datei gespeichert UND neu geladen ist (sonst rechnen weitere Eingaben
   mit alten Indizes); weitere Eingaben werden so lange ignoriert */
let busy = false;
let busyTimer: ReturnType<typeof setTimeout> | null = null;

/* nach dem Speichern auf das Live-Neuladen warten (höchstens 3 s) */
function waitForReload() {
  busy = true;
  if (busyTimer) clearTimeout(busyTimer);
  busyTimer = setTimeout(releaseBusy, 3000);
}
function releaseBusy() {
  if (busyTimer) clearTimeout(busyTimer);
  busyTimer = null;
  busy = false;
  refreshPanel(); /* auch beim Bonus-Level, dessen Objekt beim Neuladen gleich bleibt */
}

export function initEditor(editorHost: EditorHost) {
  host = editorHost;
  onLevelsChanged(() => {
    if (busy) releaseBusy();
    else refreshPanel();
  });
  initPanel({
    getLevel: () => host.getLevel(),
    getSelection: () => validSelection(host.getLevel()),
    isEditing: () => editing,
    commit: (ops, okText) => void commit(ops, okText),
    setMessage: (text, isError) => host.setMessage(text, isError),
    startPlacing: (listKey) => {
      placing = listKey;
      host.setMessage(`Klick setzt ${listKey}, Esc bricht ab`);
    },
  });
  (window as any).__werkstatt.editor = {
    get state() {
      return { editing, selection, dragging: drag !== null, busy, ...historySize() };
    },
    /* Test-Hilfe: Eintrag direkt auswählen */
    select(listKey: string, index: number) {
      selection = { listKey, index };
      refreshPanel();
    },
  };
  /* auf window, damit das Ziehen auch außerhalb des Bildes weitergeht */
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", endDrag);
  window.addEventListener("pointercancel", () => {
    drag = null;
  });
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

/* prüfen und speichern; true, wenn gespeichert */
async function commit(ops: LevelOp[], okText: string): Promise<boolean> {
  const level = host.getLevel();
  if (!level) return false;
  if (busy) {
    host.setMessage("Moment, speichere noch …", true);
    return false;
  }
  try {
    checkOps(level, ops);
  } catch (err) {
    host.setMessage(err instanceof Error ? err.message : String(err), true);
    return false;
  }
  busy = true;
  let result: SaveResult = { ok: false };
  try {
    result = await saveOps(host.getLevelN(), level.name, ops);
    report(result, okText);
  } finally {
    if (result.ok && result.changed) waitForReload();
    else busy = false;
  }
  return result.ok;
}

async function history(action: () => Promise<SaveResult>, okText: string) {
  if (busy) {
    host.setMessage("Moment, speichere noch …", true);
    return;
  }
  busy = true;
  let result: SaveResult = { ok: false };
  try {
    result = await action();
    report(result, okText);
  } finally {
    /* die Liste hat sich geändert: alte Indizes zeigen evtl. auf andere Objekte */
    if (result.ok) selection = null;
    if (result.ok && result.changed) waitForReload();
    else busy = false;
  }
}

function toggleEditing() {
  editing = !editing;
  selection = null;
  placing = null;
  refreshPanel();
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
  refreshPanel();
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
  void commit([{ op: "insert", path: [sel.listKey], index: sel.index + 1, value: copy }], "gespeichert (kopiert)").then(
    (saved) => {
      if (saved) selection = { listKey: sel.listKey, index: sel.index + 1 };
      refreshPanel();
    },
  );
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
  else if (key === "Escape") {
    if (placing) host.setMessage("Platzieren abgebrochen");
    else selection = null;
    placing = null;
    refreshPanel();
  } else return false;
  return true;
}

/* Eintrag (oder Tür) zu einer Auswahl */
function entryOf(level: Level, sel: NonNullable<Selection>): Record<string, any> | null {
  if ("door" in sel) return (level.door as any) ?? null;
  const list = (level as any)[sel.listKey];
  return Array.isArray(list) ? (list[sel.index] ?? null) : null;
}

function handlesOf(sel: NonNullable<Selection>, entry: Record<string, any>): Handle[] {
  return "door" in sel ? doorHandles(entry) : entryHandles(sel.listKey, entry);
}

/* neue Feldwerte für das laufende Ziehen */
function dragFields(drag: Drag, entry: Record<string, any>): Record<string, number> {
  return "door" in drag.sel
    ? doorMoveFields(entry, drag.dx, drag.dy, drag.free)
    : moveFields(drag.sel.listKey, entry, drag.kind, drag.dx, drag.dy, drag.free);
}

/* Ziehen beenden: geänderte Felder als set-Ops speichern */
function endDrag(e: PointerEvent) {
  if (!drag) return;
  const current = drag;
  drag = null;
  const level = host.getLevel();
  const entry = level ? entryOf(level, current.sel) : null;
  if (!entry) return;
  const point = host.toWorld(e.clientX, e.clientY);
  current.dx = point.x - current.startX;
  current.dy = point.y - current.startY;
  current.free = e.altKey;
  /* bloßes Anklicken ist kein Verschieben (sonst würden Werte beim Auswählen auf 5 gerundet) */
  if (Math.abs(current.dx) < 1 && Math.abs(current.dy) < 1) return;
  const base: (string | number)[] = "door" in current.sel ? ["door"] : [current.sel.listKey, current.sel.index];
  const ops: LevelOp[] = [];
  for (const [field, value] of Object.entries(dragFields(current, entry)))
    if (entry[field] !== value) ops.push({ op: "set", path: [...base, field], value });
  if (ops.length) void commit(ops, "gespeichert (verschoben)");
}

/* Maus bewegt: Vorschau des Ziehens aktualisieren */
function onPointerMove(e: PointerEvent) {
  if (!drag) return;
  const point = host.toWorld(e.clientX, e.clientY);
  drag.dx = point.x - drag.startX;
  drag.dy = point.y - drag.startY;
  drag.free = e.altKey;
}

/* Klick im Bearbeiten-Modus: Griff ziehen, sonst Auswahl setzen (und mit `move` ziehen); true = verbraucht */
export function editorPointerDown(e: PointerEvent): boolean {
  if (!editing) return false;
  const level = host.getLevel();
  if (!level) return true;
  const point = host.toWorld(e.clientX, e.clientY);
  if (placing) {
    const listKey = placing;
    if (e.button !== 0 || busy) return true;
    placing = null;
    const list = (level as any)[listKey];
    const index = Array.isArray(list) ? list.length : 0;
    const value = defaultEntry(listKey, point.x, point.y);
    void commit([{ op: "insert", path: [listKey], index, value }], `gespeichert (${listKey} hinzugefügt)`).then(
      (saved) => {
        if (saved) selection = { listKey, index };
        refreshPanel();
      },
    );
    return true;
  }
  const startDrag = (sel: NonNullable<Selection>, kind: HandleKind) => {
    if (e.button === 0 && !busy) drag = { sel, kind, startX: point.x, startY: point.y, dx: 0, dy: 0, free: e.altKey };
  };
  const current = validSelection(level);
  const currentEntry = current ? entryOf(level, current) : null;
  if (current && currentEntry) {
    let nearest: Handle | null = null;
    let nearestDist = Infinity;
    for (const handle of handlesOf(current, currentEntry)) {
      const dist = Math.hypot(handle.x - point.x, handle.y - point.y);
      /* bei Gleichstand gewinnt der spätere Griff (nicht `move`) */
      if (dist <= HANDLE_REACH && dist <= nearestDist) {
        nearest = handle;
        nearestDist = dist;
      }
    }
    if (nearest) {
      startDrag(current, nearest.kind);
      return true;
    }
  }
  let best: { selection: Selection; area: number } | null = null;
  for (const item of allBoxes(level)) {
    const b = item.box;
    if (point.x < b.x || point.x > b.x + b.w || point.y < b.y || point.y > b.y + b.h) continue;
    const area = b.w * b.h;
    if (!best || area < best.area) best = { selection: item.selection, area };
  }
  selection = best ? best.selection : null;
  refreshPanel();
  if (selection) startDrag(selection, "move");
  return true;
}

const HANDLE_COLORS: Record<HandleKind, string> = {
  move: "#ffffff",
  from: "#ffd23f",
  to: "#ffd23f",
  trig: "#ff4d4d",
  fall: "#ff4d4d",
  path: "#3fe0d0",
  toX: "#3fe0d0",
};

/* Rahmen über das Spiel zeichnen (Weltkoordinaten wie in overlay.ts) */
export function drawEditor(game: Game) {
  syncPanel();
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
  const entry = sel ? entryOf(level, sel) : null;
  if (sel && entry) {
    /* Griffe des gewählten Eintrags (Quadrat 5 × 5) */
    for (const handle of handlesOf(sel, entry)) {
      ctx.fillStyle = HANDLE_COLORS[handle.kind];
      ctx.fillRect(Math.round(handle.x - game.cameraX - 2.5), Math.round(handle.y - game.cameraY - 2.5), 5, 5);
    }
    /* Vorschau beim Ziehen: Box an der neuen Stelle gestrichelt, daneben die neuen Werte */
    if (drag && drag.dx * drag.dx + drag.dy * drag.dy > 0) {
      const fields = dragFields(drag, entry);
      const moved = { ...entry, ...fields };
      const box = "door" in sel ? doorBox(moved) : entryBox(sel.listKey, moved);
      const bx = Math.round(box.x - game.cameraX) + 0.5;
      const by = Math.round(box.y - game.cameraY) + 0.5;
      ctx.strokeStyle = "#ffd23f";
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.strokeRect(bx, by, box.w, box.h);
      ctx.setLineDash([]);
      ctx.font = "8px monospace";
      ctx.textBaseline = "top";
      ctx.fillStyle = "#ffd23f";
      ctx.fillText(
        Object.entries(fields)
          .map(([field, value]) => `${field} ${value}`)
          .join("  "),
        bx + box.w + 4,
        by,
      );
    }
  }
  ctx.restore();
}
