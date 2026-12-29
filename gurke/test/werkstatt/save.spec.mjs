import { test, expect } from "@playwright/test";
import fs from "node:fs";

/* Kopie, die der Test-Server statt src/levels nutzt (playwright.werkstatt.config.mjs) */
const FILE = ".werkstatt-test/levels/world2.ts";

/* Schickt eine Anfrage an das Speicher-Plugin des Dev-Servers */
const post = (page, body) =>
  page.evaluate(async (payload) => {
    const res = await fetch("/__level-edit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return res.json();
  }, body);

test("Speichern, Undo und Fehlerfälle", async ({ page }) => {
  const original = fs.readFileSync(FILE, "utf8");
  try {
    await page.goto("/index.html?werkstatt=2-3");
    await page.waitForFunction(() => window.__werkstatt);
    const oldFrom = await page.evaluate(() => levelByN(7).crush[0].from);
    const newFrom = oldFrom + 5;
    const name = await page.evaluate(() => levelByN(7).name);

    const saved = await post(page, {
      levelN: 7,
      levelName: name,
      ops: [{ op: "set", path: ["crush", 0, "from"], value: newFrom }],
    });
    expect(saved.ok).toBe(true);
    expect(saved.file).toBe(FILE);
    expect(saved.before).toBe(original);
    expect(fs.readFileSync(FILE, "utf8")).toBe(saved.after);
    expect(saved.after).not.toBe(original);
    /* Live-Neuladen übernimmt den neuen Wert */
    await page.waitForFunction((v) => levelByN(7).crush[0].from === v, newFrom, { timeout: 2000 });

    /* falsche Erwartung: Datei bleibt unverändert */
    const stale = await post(page, { levelN: 7, restore: saved.before, expect: "falsch" });
    expect(stale.ok).toBe(false);
    expect(stale.error).toBe("Datei wurde inzwischen geändert");
    expect(fs.readFileSync(FILE, "utf8")).toBe(saved.after);

    /* falscher Level-Name */
    const wrongName = await post(page, {
      levelN: 7,
      levelName: "gibt es nicht",
      ops: [{ op: "set", path: ["crush", 0, "from"], value: 1 }],
    });
    expect(wrongName.ok).toBe(false);
    expect(fs.readFileSync(FILE, "utf8")).toBe(saved.after);

    /* ungültige Level-Nummer */
    const bad = await page.evaluate(async () => {
      const res = await fetch("/__level-edit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ levelN: 34, ops: [] }),
      });
      return res.status;
    });
    expect(bad).toBe(400);

    /* Undo */
    const undone = await post(page, { levelN: 7, restore: saved.before, expect: saved.after });
    expect(undone.ok).toBe(true);
    expect(fs.readFileSync(FILE, "utf8")).toBe(original);
  } finally {
    fs.writeFileSync(FILE, original);
  }
});

test("Fremde Anfragen werden abgelehnt", async ({ page }) => {
  const original = fs.readFileSync(FILE, "utf8");
  try {
    const url = "http://localhost:4318/__level-edit";
    const payload = JSON.stringify({
      levelN: 7,
      levelName: "Verkehrte Welt",
      ops: [{ op: "set", path: ["crush", 0, "from"], value: 1 }],
    });
    const plain = await page.request.post(url, { headers: { "Content-Type": "text/plain" }, data: payload });
    expect(plain.status()).toBe(415);
    expect(fs.readFileSync(FILE, "utf8")).toBe(original);
    const evil = await page.request.post(url, {
      headers: { "Content-Type": "application/json", Origin: "http://evil.example" },
      data: payload,
    });
    expect(evil.status()).toBe(403);
    expect(fs.readFileSync(FILE, "utf8")).toBe(original);
  } finally {
    fs.writeFileSync(FILE, original);
  }
});
