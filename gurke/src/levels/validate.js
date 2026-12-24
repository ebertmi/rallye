// @ts-check
// Prüft ein Level im neuen Format gegen das Schema (unbekannte Schlüssel, fehlende/unbekannte Felder)
import { LIST_FIELDS, TUPLE_FIELDS, HOP_FIELDS, SCALARS, OBJECT_KEYS, DERIVED_KEYS } from "./schema.js";

/* prüft ein Objekt gegen eine Feldliste (mit ?-Markierung für optionale Felder) */
function checkFields(L, k, i, o, fields) {
  const names = fields.map((f) => f.replace("?", ""));
  for (const f of fields) {
    if (!f.endsWith("?") && !(f in o))
      throw new Error(`Level ${L.id ? L.id + " " : ""}${L.name}: Feld "${f}" fehlt in ${k}[${i}]`);
  }
  for (const f of Object.keys(o)) {
    if (!names.includes(f))
      throw new Error(`Level ${L.id ? L.id + " " : ""}${L.name}: unbekanntes Feld "${f}" in ${k}[${i}]`);
  }
}

export function validateLevel(L) {
  for (const k of Object.keys(L)) {
    const v = L[k];
    if (LIST_FIELDS[k]) {
      v.forEach((o, i) => checkFields(L, k, i, o, LIST_FIELDS[k]));
    } else if (TUPLE_FIELDS[k]) {
      checkFields(L, k, 0, v, TUPLE_FIELDS[k]);
    } else if (OBJECT_KEYS[k]) {
      checkFields(L, k, 0, v, OBJECT_KEYS[k]);
      if (k === "door" && v.hops) v.hops.forEach((o, i) => checkFields(L, "door.hops", i, o, HOP_FIELDS));
    } else if (k === "track" || k in SCALARS || DERIVED_KEYS.includes(k)) {
      // erlaubt, keine weitere Prüfung
    } else {
      throw new Error(`Level ${L.id ? L.id + " " : ""}${L.name}: unbekannter Schlüssel "${k}"`);
    }
  }
}
