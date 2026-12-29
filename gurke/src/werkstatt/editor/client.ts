// Editor: Speichern über den Dev-Server und Verlauf für Undo/Redo
import type { LevelOp } from "./ops.ts";

type Entry = { levelN: number; before: string; after: string };
export type SaveResult = {
  ok: boolean;
  error?: string;
  changed?: boolean;
}; /* changed: Datei geändert, Live-Neuladen folgt */

const undoStack: Entry[] = [];
const redoStack: Entry[] = [];

export function historySize() {
  return { undo: undoStack.length, redo: redoStack.length };
}

async function post(body: unknown): Promise<{ ok: boolean; error?: string; before?: string; after?: string }> {
  try {
    const response = await fetch("/__level-edit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return await response.json();
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

/* Ops an den Dev-Server schicken; bei Erfolg kommt der Eintrag auf den Undo-Verlauf */
export async function saveOps(levelN: number, levelName: string, ops: LevelOp[]): Promise<SaveResult> {
  const answer = await post({ levelN, levelName, ops });
  if (!answer.ok) return { ok: false, error: answer.error ?? "Speichern fehlgeschlagen" };
  if (answer.before !== answer.after) {
    undoStack.push({ levelN, before: answer.before as string, after: answer.after as string });
    redoStack.length = 0;
  }
  return { ok: true, changed: answer.before !== answer.after };
}

export async function undo(): Promise<SaveResult> {
  const entry = undoStack[undoStack.length - 1];
  if (!entry) return { ok: false, error: "Nichts zum Rückgängigmachen" };
  const answer = await post({ levelN: entry.levelN, restore: entry.before, expect: entry.after });
  if (!answer.ok) return { ok: false, error: answer.error ?? "Rückgängig fehlgeschlagen" };
  undoStack.pop();
  redoStack.push(entry);
  return { ok: true, changed: true };
}

export async function redo(): Promise<SaveResult> {
  const entry = redoStack[redoStack.length - 1];
  if (!entry) return { ok: false, error: "Nichts zum Wiederholen" };
  const answer = await post({ levelN: entry.levelN, restore: entry.after, expect: entry.before });
  if (!answer.ok) return { ok: false, error: answer.error ?? "Wiederholen fehlgeschlagen" };
  redoStack.pop();
  undoStack.push(entry);
  return { ok: true, changed: true };
}
