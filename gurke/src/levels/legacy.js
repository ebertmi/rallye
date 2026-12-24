// Rückwandlung: Level mit benannten Feldern wieder ins alte Array-Format
import { LIST_FIELDS, TUPLE_FIELDS, HOP_FIELDS } from "./schema.js";

/* Objekt → Array in Feldreihenfolge; Lücken in der Mitte undefined, fehlende Felder am Ende entfallen */
function toArray(o, fields) {
  const names = fields.map((f) => f.replace("?", ""));
  let last = -1;
  names.forEach((f, i) => {
    if (o[f] !== undefined) last = i;
  });
  return names.slice(0, last + 1).map((f) => o[f]);
}

export function toLegacy(L, keys) {
  const all = keys || [...Object.keys(LIST_FIELDS), ...Object.keys(TUPLE_FIELDS), "door.hops"];
  const R = { ...L };
  for (const k of all) {
    if (k === "door.hops") {
      if (L.door && L.door.hops) R.door = { ...L.door, hops: L.door.hops.map((o) => toArray(o, HOP_FIELDS)) };
    } else if (L[k] === undefined) {
      continue;
    } else if (LIST_FIELDS[k]) {
      R[k] = L[k].map((o) => toArray(o, LIST_FIELDS[k]));
    } else if (TUPLE_FIELDS[k]) {
      R[k] = toArray(L[k], TUPLE_FIELDS[k]);
    }
  }
  return R;
}
