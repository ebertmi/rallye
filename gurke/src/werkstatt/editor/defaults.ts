// Startwerte und Wertelisten für neue Editor-Objekte

/* bekannte Werte für `kind` je Liste (bei optionalem `kind` ist „leer“ ebenfalls erlaubt) */
export const KIND_VALUES: Record<string, string[]> = {
  foes: ["zwiebel", "knoblauch", "igel", "biene", "tomatino"],
  birds: ["w", "d", "s", "h"],
  saws: ["fish"],
  obst: ["fass"],
};

/* Vorschläge für die Richtung von Flammen (nur Vorschlag, keine Prüfung) */
export const DIR_VALUES = ["up", "left"];

/* rundet auf Vielfache von 5, bei `free` (Alt-Taste) nicht */
export function snap(value: number, free?: boolean): number {
  return free ? value : Math.round(value / 5) * 5;
}

/* neuer Eintrag für eine Liste an Position x, y (auf 5 gerundet) */
export function defaultEntry(listKey: string, x: number, y: number): Record<string, any> {
  x = snap(x);
  y = snap(y);
  switch (listKey) {
    case "floor":
      return { from: x, to: x + 100 };
    case "plats":
      return { x, y, w: 50 };
    case "mps":
      return { x, y, w: 40, ax: 0, ay: 0, per: 120, ph: 0 };
    case "spikes":
      return { from: x, to: x + 20 };
    case "rspikes":
      return { from: x, to: x + 30 };
    case "crush":
      return { from: x, to: x + 35, trig: x - 20 };
    case "saws":
      return { x, y, r: 10, ax: 0, ay: 30, per: 120, ph: 0 };
    case "foes":
      return { x, from: x - 40, to: x + 40, speed: 0.6 };
    case "trees":
      return { x, apples: 3 };
    case "drops":
      return { x, every: 120, ph: 0 };
    case "throwers":
      return { x, y, every: 120, ph: 0 };
    case "flames":
      return { x, dir: "up", len: 40, per: 120, on: 0.5, ph: 0 };
    case "boards":
      return { x, w: 50, toX: x + 150, speed: 1 };
    case "gpads":
      return { from: x, to: x + 40 };
    case "rpads":
      return { from: x, to: x + 40 };
    case "roof":
      return { from: x, to: x + 100 };
    case "signs":
      return { x, text: "Hallo!" };
    case "cps":
      return { x };
    case "obst":
      return { x };
    case "birds":
      return { x, y, kind: "w", speed: 1 };
    case "towers":
      return { x, w: 60, top: 100 };
    case "tramps":
      return { x, y };
    case "pickles":
      return { x, y };
    case "tanks":
      return { x, w: 40, from: x - 60, to: x + 60, speed: 1, every: 120 };
  }
  throw new Error(`Kein Startwert für die Liste "${listKey}"`);
}
