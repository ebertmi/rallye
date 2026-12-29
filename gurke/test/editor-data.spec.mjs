import { test, expect } from "@playwright/test";
import { LIST_FIELDS } from "../src/levels/schema.ts";
import { validateLevel } from "../src/levels/validate.ts";
import { defaultEntry } from "../src/werkstatt/editor/defaults.ts";
import { applyOps, checkOps, rawLevel } from "../src/werkstatt/editor/ops.ts";
import { moveFields } from "../src/werkstatt/editor/shapes.ts";

/* Daten des Editors (ohne Browser): Startwerte, Ops, Formen */

for (const key of Object.keys(LIST_FIELDS)) {
  test(`Startwert für ${key} ist gültig`, () => {
    const entry = defaultEntry(key, 100, 150);
    expect(() => validateLevel({ name: "Test", [key]: [entry] })).not.toThrow();
  });
}

test("defaultEntry rundet auf 5", () => {
  expect(defaultEntry("cps", 102, 0)).toEqual({ x: 100 });
});

test("applyOps: set, insert, delete, fehlende Liste", () => {
  const raw = { name: "A", plats: [{ x: 1, y: 2, w: 3 }] };
  applyOps(raw, [{ op: "set", path: ["plats", 0, "x"], value: 10 }]);
  expect(raw.plats[0].x).toBe(10);
  applyOps(raw, [{ op: "insert", path: ["plats"], index: 0, value: { x: 5, y: 5, w: 5 } }]);
  expect(raw.plats.map((p) => p.x)).toEqual([5, 10]);
  applyOps(raw, [{ op: "delete", path: ["plats", 0] }]);
  expect(raw.plats.length).toBe(1);
  applyOps(raw, [{ op: "insert", path: ["cps"], index: 0, value: { x: 7 } }]);
  expect(raw.cps).toEqual([{ x: 7 }]);
  applyOps(raw, [{ op: "set", path: ["door", "x"], value: 9 }]);
  expect(raw.door).toEqual({ x: 9 });
  applyOps(raw, [{ op: "delete", path: ["door", "x"] }]);
  expect(raw.door).toEqual({});
});

test("rawLevel entfernt abgeleitete Felder und kopiert tief", () => {
  const level = { name: "A", n: 1, id: "1-1", plats: [{ x: 1, y: 2, w: 3 }] };
  const raw = rawLevel(level);
  expect(raw).toEqual({ name: "A", plats: [{ x: 1, y: 2, w: 3 }] });
  raw.plats[0].x = 99;
  expect(level.plats[0].x).toBe(1);
});

test("checkOps lehnt unbekannte Art ab und akzeptiert gültige", () => {
  const level = { name: "A", id: "1-1", foes: [{ x: 100, from: 60, to: 140, speed: 1, kind: "igel" }] };
  expect(() => checkOps(level, [{ op: "set", path: ["foes", 0, "kind"], value: "banane" }])).toThrow(/banane/);
  expect(() => checkOps(level, [{ op: "set", path: ["foes", 0, "kind"], value: "biene" }])).not.toThrow();
  expect(() => checkOps(level, [{ op: "set", path: ["foes", 0, "quatsch"], value: 1 }])).toThrow();
  expect(level.foes[0].kind).toBe("igel");
});

test("moveFields: move verschiebt x, from, to", () => {
  const foe = { x: 100, from: 60, to: 140, speed: 1 };
  expect(moveFields("foes", foe, "move", 7, 0, false)).toEqual({ x: 105, from: 65, to: 145 });
  expect(moveFields("foes", foe, "move", 7, 0, true)).toEqual({ x: 107, from: 67, to: 147 });
  expect(moveFields("foes", foe, "to", 7, 3, false)).toEqual({ to: 145 });
});

test("moveFields: Bahn-Griff mit fehlendem ay zählt es als 0", () => {
  expect(moveFields("plats", { x: 100, y: 120, w: 50, ax: 40 }, "path", 7, 12, false)).toEqual({ ax: 45, ay: 10 });
});

test("Startwert der Flamme: on ist ein Anteil des Takts", () => {
  const flame = defaultEntry("flames", 100, 150);
  expect(flame.on).toBeGreaterThan(0);
  expect(flame.on).toBeLessThan(1);
});

test("checkOps lehnt ein Level ohne Namen ab", () => {
  expect(() => checkOps({ name: "Test", floor: [] }, [{ op: "delete", path: ["name"] }])).toThrow(/Namen/);
});
