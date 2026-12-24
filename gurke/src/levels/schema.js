// @ts-check
// Schema der Level-Daten: benannte Felder pro Liste (Reihenfolge wie im alten Array-Format)
/* pro Listen-Schlüssel die Feldnamen in der Array-Reihenfolge, optionale Felder mit ? */
export const LIST_FIELDS = {
  floor: ["from", "to", "fall?", "y?"], // fall: >0 fällt bei x > fall, -1 Bröckelboden
  plats: ["x", "y", "w", "ax?", "ay?", "per?", "ph?"],
  mps: ["x", "y", "w", "ax", "ay", "per", "ph"],
  spikes: ["from", "to", "trig?", "y?", "back?"],
  rspikes: ["from", "to"],
  crush: ["from", "to", "trig", "back?", "stack?"],
  saws: ["x", "y", "r", "ax", "ay", "per", "ph", "kind?"],
  foes: ["x", "from", "to", "speed", "kind?", "y?"],
  trees: ["x", "apples", "regrow?", "lead?"],
  drops: ["x", "every", "ph"],
  throwers: ["x", "y", "every", "ph"],
  flames: ["x", "dir", "len", "per", "on", "ph", "y?"],
  boards: ["x", "w", "toX", "speed"],
  gpads: ["from", "to"],
  rpads: ["from", "to"],
  roof: ["from", "to"],
  signs: ["x", "text"],
  cps: ["x", "y?"],
  obst: ["x", "kind?"],
  birds: ["x", "y", "kind", "speed"],
  towers: ["x", "w", "top", "hang?"],
  tramps: ["x", "y"],
  pickles: ["x", "y"],
  tanks: ["x", "w", "from", "to", "speed", "every"], // fahrender Panzer zwischen from und to (in keinem Level genutzt)
};

/* einzelne Arrays, die zu Objekten werden */
export const TUPLE_FIELDS = { gpad: ["from", "to"], mega: ["x"], jarAt: ["x", "y"] };

/* door.hops: [bedingung, wert, x, y] */
export const HOP_FIELDS = ["when", "at", "x", "y"];

/* erlaubte Einzelwerte (Schlüssel → typeof) */
export const SCALARS = {
  name: "string",
  hello: "string",
  tip: "string",
  w: "number",
  mode: "string",
  theme: "number",
  spawn: "number",
  spawnY: "number",
  g: "number",
  ceil: "number",
  flip: "boolean",
  climb: "boolean",
  water: "boolean",
  roofY: "number",
  finish: "number",
  scroll: "number",
  sink: "number",
  sea: "number",
  seaColor: "string",
  dropKind: "string",
  throwRange: "number",
  throwSlow: "number",
  tires: "number",
  tower: "number",
  chase: "number",
  chaser: "string",
  bonus: "number",
};

/* sonstige Objekte: door {x, y, hops?, cp?, run?, to?}, boss {kind, hp}, track (Liste von Polylinien [[x, y], …], bleibt so) */
export const OBJECT_KEYS = {
  door: ["x", "y", "hops?", "cp?", "run?", "to?"],
  boss: ["kind", "hp"],
};

/* aus dem Level abgeleitete Schlüssel */
export const DERIVED_KEYS = ["n", "world", "stage", "id", "isBoss", "seed"];
