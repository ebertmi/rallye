import { test, expect } from "@playwright/test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { applyLevelEdit } from "../tools/level-edit/edit.mjs";
import { validateLevel } from "../src/levels/validate.ts";

/* Prüft das Node-Werkzeug zum Ändern einer Level-Datei, ohne Browser; die Level-Dateien werden nur gelesen. */

const WORLD2 = fs.readFileSync(new URL("../src/levels/world2.ts", import.meta.url), "utf8");
const BONUS_TEXT = fs.readFileSync(new URL("../src/levels/bonus.ts", import.meta.url), "utf8");
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "level-edit-"));
let counter = 0;

test.afterAll(() => fs.rmSync(TMP, { recursive: true, force: true }));

const verkehrt = { levelIndex: 2, levelName: "Verkehrte Welt" };
const apfel = { levelIndex: 0, levelName: "Apfelbäume" };

/* Ergebnis als eigene .ts-Datei laden und das Level zurückgeben (validiert) */
async function load(text, exportName, index) {
  const file = path.join(TMP, `lvl${counter++}.ts`);
  fs.writeFileSync(file, text);
  const mod = await import(pathToFileURL(file).href);
  const level = index === null ? mod[exportName] : mod[exportName][index];
  validateLevel(level);
  return level;
}

function changedLines(a, b) {
  const x = a.split("\n");
  const y = b.split("\n");
  expect(y.length).toBe(x.length);
  return x.filter((line, i) => line !== y[i]).length;
}

test("set ändert nur die eine Zahl, Kommentare bleiben", async () => {
  const out = await applyLevelEdit(WORLD2, {
    ...verkehrt,
    ops: [{ op: "set", path: ["crush", 0, "from"], value: 365 }],
  });
  expect(changedLines(WORLD2, out)).toBe(1);
  expect(out).toContain("crush: [{ from: 365, to: 395, trig: 340 }]");
  expect(out.match(/\/\*[\s\S]*?\*\/|\/\/.*/g)).toEqual(WORLD2.match(/\/\*[\s\S]*?\*\/|\/\/.*/g));
  const level = await load(out, "WORLD2", 2);
  expect(level.crush[0].from).toBe(365);
});

test("set legt neues Feld und neue Liste an", async () => {
  const withKind = await applyLevelEdit(WORLD2, {
    ...apfel,
    ops: [{ op: "set", path: ["foes", 0, "kind"], value: "zwiebel" }],
  });
  expect((await load(withKind, "WORLD2", 0)).foes[0].kind).toBe("zwiebel");

  const saw = { x: 815, y: 188, r: 10, ax: 55, ay: 0, per: 135, ph: 1.5708, trig: 745 };
  const withSaws = await applyLevelEdit(WORLD2, { ...apfel, ops: [{ op: "set", path: ["saws", 0], value: saw }] });
  expect((await load(withSaws, "WORLD2", 0)).saws).toEqual([saw]);
  const viaInsert = await applyLevelEdit(WORLD2, {
    ...apfel,
    ops: [{ op: "insert", path: ["saws"], index: 0, value: saw }],
  });
  expect((await load(viaInsert, "WORLD2", 0)).saws).toEqual([saw]);
});

test("insert am Anfang, in der Mitte und am Ende", async () => {
  const base = (await load(WORLD2, "WORLD2", 0)).floor;
  const item = { from: 1, to: 2 };
  for (const index of [0, 3, base.length]) {
    const out = await applyLevelEdit(WORLD2, {
      ...apfel,
      ops: [{ op: "insert", path: ["floor"], index, value: item }],
    });
    const floor = (await load(out, "WORLD2", 0)).floor;
    const expected = [...base];
    expected.splice(index, 0, item);
    expect(floor).toEqual(expected);
  }
});

test("delete von erstem, mittlerem, letztem Element, einziges Element und Feld", async () => {
  const base = (await load(WORLD2, "WORLD2", 0)).floor;
  for (const index of [0, 3, base.length - 1]) {
    const out = await applyLevelEdit(WORLD2, { ...apfel, ops: [{ op: "delete", path: ["floor", index] }] });
    const expected = [...base];
    expected.splice(index, 1);
    expect((await load(out, "WORLD2", 0)).floor).toEqual(expected);
  }
  const single = await applyLevelEdit(WORLD2, { ...apfel, ops: [{ op: "delete", path: ["crush", 0] }] });
  expect((await load(single, "WORLD2", 0)).crush).toEqual([]);
  const noTip = await applyLevelEdit(WORLD2, { ...verkehrt, ops: [{ op: "delete", path: ["tip"] }] });
  expect((await load(noTip, "WORLD2", 2)).tip).toBeUndefined();
  const noFall = await applyLevelEdit(WORLD2, { ...apfel, ops: [{ op: "delete", path: ["floor", 1, "fall"] }] });
  expect((await load(noFall, "WORLD2", 0)).floor[1]).toEqual({ from: 160, to: 210 });
});

test("mehrere Ops nacheinander", async () => {
  const out = await applyLevelEdit(WORLD2, {
    ...verkehrt,
    ops: [
      { op: "insert", path: ["spikes"], index: 0, value: { from: 10, to: 20 } },
      { op: "set", path: ["spikes", 1, "from"], value: 261 },
    ],
  });
  const level = await load(out, "WORLD2", 2);
  expect(level.spikes[0]).toEqual({ from: 10, to: 20 });
  expect(level.spikes[1].from).toBe(261);
});

test("hin und zurück ergibt bytegleichen Text", async () => {
  const there = await applyLevelEdit(WORLD2, {
    ...verkehrt,
    ops: [{ op: "set", path: ["crush", 0, "from"], value: 365 }],
  });
  expect(there).not.toBe(WORLD2);
  const back = await applyLevelEdit(there, {
    ...verkehrt,
    ops: [{ op: "set", path: ["crush", 0, "from"], value: 360 }],
  });
  expect(back).toBe(WORLD2);
});

test("falscher Levelname wirft Fehler", async () => {
  await expect(
    applyLevelEdit(WORLD2, { levelIndex: 2, levelName: "Falsch", ops: [{ op: "set", path: ["w"], value: 1 }] }),
  ).rejects.toThrow("Level passt nicht");
});

test("Bonus-Level (levelIndex null)", async () => {
  const out = await applyLevelEdit(BONUS_TEXT, {
    levelIndex: null,
    levelName: "Flammenwerfer",
    ops: [{ op: "set", path: ["flames", 0, "x"], value: 105 }],
  });
  expect(changedLines(BONUS_TEXT, out)).toBe(1);
  expect((await load(out, "BONUS", null)).flames[0].x).toBe(105);
});

test("delete eines Eintrags nimmt nur seine eigenen Kommentare mit", async () => {
  const out = await applyLevelEdit(WORLD2, { ...verkehrt, ops: [{ op: "delete", path: ["foes"] }] });
  expect(out).toContain("/* versteckt hinter der Tür;");
  const level = await load(out, "WORLD2", 2);
  expect(level.foes).toBeUndefined();
  expect(level.saws).toHaveLength(1);
});

const COMMENTED = `export const WORLD9: Level[] = [
  {
    name: "T",
    floor: [
      /* erster */
      { from: 0, to: 10 },
      { from: 20, to: 30 },
      /* letzter */
      { from: 40, to: 50 },
    ],
  },
];
`;
const small = { levelIndex: 0, levelName: "T" };

test("insert an Index 0 lässt den Kommentar beim alten Element", async () => {
  const out = await applyLevelEdit(COMMENTED, {
    ...small,
    ops: [{ op: "insert", path: ["floor"], index: 0, value: { from: 1, to: 2 } }],
  });
  expect(out).toMatch(/\/\* erster \*\/\s*\{ from: 0, to: 10 \}/);
});

test("delete des mittleren Elements lässt den Kommentar über dem letzten", async () => {
  const out = await applyLevelEdit(COMMENTED, { ...small, ops: [{ op: "delete", path: ["floor", 1] }] });
  expect(out).toMatch(/\/\* letzter \*\/\s*\{ from: 40, to: 50 \}/);
  expect(out).toContain("/* erster */");
  expect(out).not.toContain("from: 20");
});
