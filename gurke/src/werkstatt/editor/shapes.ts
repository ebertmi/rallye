// Formen der Level-Objekte für Klick-Treffer, Rahmen und Anfasser im Editor
import { snap } from "./defaults.ts";

export type Box = { x: number; y: number; w: number; h: number };
export type HandleKind = "move" | "from" | "to" | "trig" | "fall" | "path" | "toX";
export type Handle = { kind: HandleKind; x: number; y: number };

/* Rahmen eines Eintrags in Weltkoordinaten (ungefähr) */
export function entryBox(listKey: string, entry: Record<string, any>): Box {
  const e = entry;
  /* Dinge an der Decke: Stampfer hängen im Spiel über dem Bild, im Editor als Band oben (y 20–45) */
  if (listKey === "crush") return { x: e.from, y: 20, w: e.to - e.from, h: 25 };
  if (listKey === "rspikes" || listKey === "roof") return { x: e.from, y: 0, w: e.to - e.from, h: 14 };
  if (e.r !== undefined) return { x: e.x - e.r, y: e.y - e.r, w: e.r * 2, h: e.r * 2 };
  if (e.from !== undefined && e.to !== undefined && e.x === undefined) {
    const y = e.y ?? 200;
    return { x: e.from, y: y - 12, w: e.to - e.from, h: 16 };
  }
  if (e.x !== undefined && e.w !== undefined) return { x: e.x, y: e.y ?? e.top ?? 200, w: e.w, h: 10 };
  const y = e.y ?? 200;
  return { x: (e.x ?? 0) - 10, y: y - 20, w: 20, h: 20 };
}

/* Anfasser eines Eintrags (Mitte zum Verschieben, Kanten, Auslöser, Weg …) */
export function entryHandles(listKey: string, entry: Record<string, any>): Handle[] {
  const e = entry;
  const box = entryBox(listKey, e);
  const handles: Handle[] = [{ kind: "move", x: box.x + box.w / 2, y: box.y + box.h / 2 }];
  if (e.from !== undefined && e.to !== undefined) {
    handles.push({ kind: "from", x: e.from, y: box.y + box.h / 2 });
    handles.push({ kind: "to", x: e.to, y: box.y + box.h / 2 });
  }
  if (e.trig !== undefined) handles.push({ kind: "trig", x: e.trig, y: 150 });
  if (e.fall > 0) handles.push({ kind: "fall", x: e.fall, y: 190 });
  if (e.ax !== undefined || e.ay !== undefined)
    handles.push({ kind: "path", x: (e.x ?? 0) + (e.ax ?? 0), y: (e.y ?? 0) + (e.ay ?? 0) });
  if (e.toX !== undefined) handles.push({ kind: "toX", x: e.toX, y: box.y + box.h / 2 });
  return handles;
}

/* neue Feldwerte für das Ziehen eines Anfassers um dx, dy (gerundet, außer bei `free`) */
export function moveFields(
  listKey: string,
  entry: Record<string, any>,
  kind: HandleKind,
  dx: number,
  dy: number,
  free: boolean,
): Record<string, number> {
  const e = entry;
  const out: Record<string, number> = {};
  const shift = (field: string, delta: number) => {
    out[field] = snap(e[field] + delta, free);
  };
  if (kind === "move") {
    if (e.x !== undefined) shift("x", dx);
    if (e.y !== undefined) shift("y", dy);
    if (e.from !== undefined) shift("from", dx);
    if (e.to !== undefined) shift("to", dx);
    if (e.trig !== undefined) shift("trig", dx);
    if (e.fall > 0) shift("fall", dx);
    if (e.toX !== undefined) shift("toX", dx);
  } else if (kind === "from" || kind === "to" || kind === "trig" || kind === "fall" || kind === "toX") {
    shift(kind, dx);
  } else if (kind === "path") {
    /* fehlendes ax/ay zählt als 0 */
    out.ax = snap((e.ax ?? 0) + dx, free);
    out.ay = snap((e.ay ?? 0) + dy, free);
  }
  return out;
}

/* Rahmen der Tür */
export function doorBox(door: Record<string, any>): Box {
  return { x: door.x, y: door.y - 30, w: 20, h: 30 };
}

/* Anfasser der Tür: nur Verschieben */
export function doorHandles(door: Record<string, any>): Handle[] {
  const box = doorBox(door);
  return [{ kind: "move", x: box.x + box.w / 2, y: box.y + box.h / 2 }];
}

/* neue Feldwerte beim Verschieben der Tür */
export function doorMoveFields(
  door: Record<string, any>,
  dx: number,
  dy: number,
  free: boolean,
): Record<string, number> {
  return { x: snap(door.x + dx, free), y: snap(door.y + dy, free) };
}
