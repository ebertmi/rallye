// Einmalig: wandelt die Level-Arrays aus src/levels.js in benannte Felder um (src/levels/world1.js … world8.js, bonus.js)
// Aufruf: node tools/convert-levels.mjs   (danach: npm run format)
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { LEVELS, BONUS } from "../src/levels.js";
import { LIST_FIELDS, TUPLE_FIELDS, HOP_FIELDS, DERIVED_KEYS } from "../src/levels/schema.js";
import { toLegacy } from "../src/levels/legacy.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const WELTEN = [
  "Gemüsegarten",
  "Obstwiese",
  "Neon-Straße",
  "Hafen",
  "Wüste",
  "Wolkenland",
  "Fabrik",
  "Dorf & Landstraße",
];

/* Array → Objekt: Feld nur setzen, wenn die Position existiert und nicht undefined ist */
function toObj(a, fields) {
  const o = {};
  fields.forEach((f, i) => {
    const name = f.replace("?", "");
    if (i < a.length && a[i] !== undefined) o[name] = a[i];
  });
  return o;
}

function convert(L, skip) {
  const R = {};
  for (const k of Object.keys(L)) {
    if (skip.includes(k)) continue;
    const v = L[k];
    if (LIST_FIELDS[k]) R[k] = v.map((a) => toObj(a, LIST_FIELDS[k]));
    else if (TUPLE_FIELDS[k]) R[k] = toObj(v, TUPLE_FIELDS[k]);
    else if (k === "door" && v.hops) R[k] = { ...v, hops: v.hops.map((a) => toObj(a, HOP_FIELDS)) };
    else R[k] = v;
  }
  return R;
}

/* Wert als JS-Literal (Schlüssel ohne Anführungszeichen, wo möglich) */
function lit(v) {
  if (Array.isArray(v)) return "[" + v.map(lit).join(", ") + "]";
  if (v && typeof v === "object") {
    return (
      "{" +
      Object.entries(v)
        .map(([k, x]) => `${/^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k)}: ${lit(x)}`)
        .join(", ") +
      "}"
    );
  }
  if (v === undefined) return "undefined";
  return typeof v === "number" ? String(v) : JSON.stringify(v);
}

/* theme ist nur dann ein eigener Wert, wenn es von der Welt abweicht (sonst setzt die Nummerierung es) */
const neu = LEVELS.map((L, i) => {
  const skip = [...DERIVED_KEYS];
  if (L.theme === Math.floor(i / 4)) skip.push("theme");
  return convert(L, skip);
});
const neuBonus = convert(
  BONUS,
  DERIVED_KEYS.filter((k) => k !== "isBoss"),
);

/* Prüfung: Rückwandlung muss das alte Level ergeben (ohne abgeleitete Felder) */
function ohneAbgeleitete(L, i) {
  const R = { ...L };
  for (const k of DERIVED_KEYS) delete R[k];
  if (i !== null && L.theme === Math.floor(i / 4)) delete R.theme;
  return R;
}
const pruefe = (n, alt, i) => {
  if (!isDeepStrictEqual(toLegacy(n), ohneAbgeleitete(alt, i))) {
    console.error(`Abbruch: Rückwandlung von Level ${alt.name} weicht vom alten Level ab`);
    process.exit(1);
  }
};
neu.forEach((n, i) => pruefe(n, LEVELS[i], i));
{
  const alt = { ...BONUS };
  for (const k of DERIVED_KEYS) if (k !== "isBoss") delete alt[k];
  if (!isDeepStrictEqual(toLegacy(neuBonus), alt)) {
    console.error("Abbruch: Rückwandlung des Bonus-Levels weicht ab");
    process.exit(1);
  }
}

function datei(name, kopf, konst, liste) {
  const body = liste.map((L) => "  " + lit(L) + ",").join("\n");
  writeFileSync(join(root, "src", "levels", name), `// ${kopf}\nexport const ${konst} = [\n${body}\n];\n`);
}
for (let w = 0; w < 8; w++) {
  datei(`world${w + 1}.js`, `Welt ${w + 1}: ${WELTEN[w]} (4 Level)`, `WORLD${w + 1}`, neu.slice(w * 4, w * 4 + 4));
}
writeFileSync(
  join(root, "src", "levels", "bonus.js"),
  `// Bonus-Level: Flammenwerfer\nexport const BONUS = ${lit(neuBonus)};\n`,
);
console.log("Level umgewandelt:", neu.length, "+ Bonus");
