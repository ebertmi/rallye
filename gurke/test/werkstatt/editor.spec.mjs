import { test, expect } from "@playwright/test";
import fs from "node:fs";
import { LIST_FIELDS } from "../../src/levels/schema.ts";

/* Kopie, die der Test-Server statt src/levels nutzt (playwright.werkstatt.config.mjs) */
const FILE = ".werkstatt-test/levels/world2.ts";
/* Listen-Schlüssel aus dem Schema: neue Listen sind damit automatisch im Test */
const LIST_KEYS = Object.keys(LIST_FIELDS);
const LEVEL_URL = "/index.html?werkstatt=2-3";

/* Level-Datei sichern, Test ausführen, Datei wiederherstellen */
async function withFile(file, body) {
  const original = fs.readFileSync(file, "utf8");
  try {
    await body(original);
  } finally {
    fs.writeFileSync(file, original);
    await new Promise((resolve) => setTimeout(resolve, 1500));
  }
}

/* Seite öffnen und Bearbeiten-Modus einschalten */
async function openEditor(page, url = LEVEL_URL) {
  await page.goto(url);
  await page.waitForFunction(() => window.__werkstatt && window.__werkstatt.editor && window.__game);
  await page.keyboard.press("e");
  await page.waitForFunction(() => window.__werkstatt.editor.state.editing);
}

/* Weltkoordinate → Bildschirmkoordinate */
const toScreen = (page, wx, wy) =>
  page.evaluate(
    ([x, y]) => {
      const cv = document.getElementById("cv");
      const r = cv.getBoundingClientRect();
      const vw = __game.debug.viewWidth;
      const sc = Math.min(cv.clientWidth / vw, cv.clientHeight / 240);
      const left = r.left + cv.clientLeft + (cv.clientWidth - vw * sc) / 2;
      const top = r.top + cv.clientTop + (cv.clientHeight - 240 * sc) / 2;
      return { x: left + (x - __game.debug.cameraX) * sc, y: top + (y - __game.debug.cameraY) * sc, sc };
    },
    [wx, wy],
  );

/* Mit der Maus von einem Weltpunkt zu einem anderen ziehen */
async function dragWorld(page, from, dx, alt) {
  const a = await toScreen(page, from.x, from.y);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  if (alt) await page.keyboard.down("Alt");
  await page.mouse.move(a.x + (dx * a.sc) / 2, a.y, { steps: 3 });
  await page.mouse.move(a.x + dx * a.sc, a.y, { steps: 3 });
  await page.mouse.up();
  if (alt) await page.keyboard.up("Alt");
}

const waitFile = async (check) => {
  const deadline = Date.now() + 3000;
  while (Date.now() < deadline) {
    if (check(fs.readFileSync(FILE, "utf8"))) return;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error("Datei hat sich nicht wie erwartet geändert");
};

const diffLines = (a, b) => {
  const x = a.split("\n");
  const y = b.split("\n");
  expect(y.length).toBe(x.length);
  return x.map((line, i) => (line === y[i] ? null : [line, y[i]])).filter(Boolean);
};

test("Ziehen rastet auf 5, mit Alt frei", async ({ page }) => {
  await withFile(FILE, async (original) => {
    await openEditor(page);
    await dragWorld(page, { x: 377, y: 32 }, 23, false);
    await waitFile((t) => t !== original);
    let changed = diffLines(original, fs.readFileSync(FILE, "utf8"));
    expect(changed.length).toBe(1);
    expect(changed[0][1]).toContain("crush: [{ from: 385, to: 420, trig: 365 }]");
    fs.writeFileSync(FILE, original);
    await page.waitForTimeout(1500);

    await page.reload();
    await page.waitForFunction(() => window.__werkstatt && window.__werkstatt.editor);
    await page.keyboard.press("e");
    await page.waitForFunction(() => window.__werkstatt.editor.state.editing);
    await dragWorld(page, { x: 377, y: 32 }, 23, true);
    await waitFile((t) => t !== original);
    changed = diffLines(original, fs.readFileSync(FILE, "utf8"));
    expect(changed.length).toBe(1);
    expect(changed[0][1]).toContain("crush: [{ from: 383, to: 418, trig: 363 }]");
  });
});

test("Anklicken allein speichert nichts (auch bei Werten, die nicht auf 5 liegen)", async ({ page }) => {
  await withFile(FILE, async (original) => {
    /* Stampfer in 2-3 auf krumme Werte setzen, dann nur anklicken */
    const odd = original.replace(
      "crush: [{ from: 360, to: 395, trig: 340 }]",
      "crush: [{ from: 362, to: 397, trig: 341 }]",
    );
    expect(odd).not.toBe(original);
    fs.writeFileSync(FILE, odd);
    await page.waitForTimeout(1500);
    await openEditor(page);
    const point = await toScreen(page, 379, 32);
    await page.mouse.click(point.x, point.y);
    await page.waitForTimeout(1500);
    expect(await page.evaluate(() => window.__werkstatt.editor.state.selection)).toEqual({
      listKey: "crush",
      index: 0,
    });
    expect(fs.readFileSync(FILE, "utf8")).toBe(odd);
    expect(await page.evaluate(() => window.__werkstatt.editor.state.undo)).toBe(0);
  });
});

test("Hinzufügen und Löschen", async ({ page }) => {
  await withFile(FILE, async (original) => {
    const comments = (t) => t.match(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g) ?? [];
    const sawCount = (t) => (t.match(/\{ x: \d+, y: \d+, r: /g) ?? []).length;
    await openEditor(page);
    const before = await page.evaluate(() => levelByN(7).saws.length);
    await page.locator('.gurke-werkstatt button[data-list="saws"]').click();
    const p = await toScreen(page, 150, 120);
    await page.mouse.click(p.x, p.y);
    await page.waitForFunction((n) => levelByN(7).saws.length === n, before + 1, { timeout: 3000 });
    const added = fs.readFileSync(FILE, "utf8");
    expect(added).not.toBe(original);
    expect(comments(added)).toEqual(comments(original));
    expect(sawCount(added)).toBe(sawCount(original) + 1);

    /* Stachel löschen */
    const spikes = await page.evaluate(() => levelByN(7).spikes.length);
    const s = await toScreen(page, 270, 196);
    await page.mouse.click(s.x, s.y);
    await page.waitForFunction(() => window.__werkstatt.editor.state.selection?.listKey === "spikes");
    await page.keyboard.press("Delete");
    await page.waitForFunction((n) => levelByN(7).spikes.length === n, spikes - 1, { timeout: 3000 });
    const after = fs.readFileSync(FILE, "utf8");
    expect(comments(after)).toEqual(comments(original));
    expect(after).not.toContain("{ from: 260, to: 280 }");
  });
});

test("Undo und Redo", async ({ page }) => {
  await withFile(FILE, async (original) => {
    await openEditor(page);
    await dragWorld(page, { x: 377, y: 32 }, 23, false);
    await waitFile((t) => t !== original);
    const changed = fs.readFileSync(FILE, "utf8");
    await page.waitForFunction(() => window.__werkstatt.editor.state.undo > 0 && !window.__werkstatt.editor.state.busy);
    await page.keyboard.press("ControlOrMeta+z");
    await waitFile((t) => t === original);
    expect(fs.readFileSync(FILE)).toEqual(Buffer.from(original));
    await page.waitForFunction(() => window.__werkstatt.editor.state.redo > 0 && !window.__werkstatt.editor.state.busy);
    await page.keyboard.press("ControlOrMeta+Shift+z");
    await waitFile((t) => t === changed);
  });
});

test("Ungültiger Wert im Panel", async ({ page }) => {
  await withFile(FILE, async (original) => {
    await openEditor(page);
    await page.evaluate(() => window.__werkstatt.editor.select("foes", 0));
    const input = page
      .locator(".gurke-werkstatt label", { has: page.locator("span", { hasText: /^speed\??$/ }) })
      .locator("input");
    await input.fill("abc");
    await input.press("Enter");
    await page.waitForTimeout(1000);
    /* Meldung steht in der Leiste, die Datei bleibt unverändert */
    const bar = await page.locator("#werkstatt").innerText();
    expect(bar).toMatch(/abc|Zahl|ungültig|Fehler|number/i);
    expect(fs.readFileSync(FILE, "utf8")).toBe(original);
  });
});

test("Panel: Tabs, Hilfetexte und Palette nach Level-Modus", async ({ page }) => {
  await openEditor(page);
  const panel = page.locator("#werkstatt-panel");
  /* Lauf-Level 2-3: Vögel (nur Teppich) fehlen in der Palette, Säge ist da */
  await expect(panel.locator('button[data-list="saws"]')).toHaveCount(1);
  await expect(panel.locator('button[data-list="birds"]')).toHaveCount(0);
  /* Objekt gewählt: Beschreibung des Feldes steht dabei */
  await page.evaluate(() => window.__werkstatt.editor.select("foes", 0));
  await expect(panel).toContainText("Läuft zwischen from und to");
  await expect(panel).toContainText("Tempo (px pro Frame)");
  /* Tab Level: Einzelwerte mit Hilfe, ohne Teppich-Werte */
  await panel.locator('button[data-tab="level"]').click();
  await expect(panel).toContainText("Tipp ab dem 3. Tod");
  await expect(panel).not.toContainText("Scrolltempo");
  await expect(panel.locator('button[data-list="saws"]')).toHaveCount(0);
  /* neue Auswahl wechselt zurück zu Objekte */
  await page.evaluate(() => window.__werkstatt.editor.select("saws", 0));
  await expect(panel).toContainText("Säge · saws[0]");
  /* erstes Teppich-Level: Vögel in der Palette, kein Boden */
  const flyId = await page.evaluate(() => {
    for (let n = 1; n <= 33; n++) if (levelByN(n).mode === "fly") return levelByN(n).id;
  });
  await openEditor(page, `/index.html?werkstatt=${encodeURIComponent(flyId)}`);
  await expect(panel.locator('button[data-list="birds"]')).toHaveCount(1);
  await expect(panel.locator('button[data-list="floor"]')).toHaveCount(0);
});

test("Bearbeiten: Kamera scrollen, bleibt beim Speichern, Start an der sichtbaren Stelle", async ({ page }) => {
  await withFile(FILE, async (original) => {
    await openEditor(page);
    const cam = () => page.evaluate(() => ({ x: __game.debug.cameraX, view: window.__werkstatt.state.view }));
    const width = await page.evaluate(() => __game.debug.viewWidth);
    await page.keyboard.press("End");
    await page.waitForTimeout(100);
    expect((await cam()).x).toBe(900 - width);
    await page.keyboard.press("ArrowLeft");
    await page.waitForTimeout(100);
    expect((await cam()).x).toBe(900 - width - 40);
    await page.keyboard.press("Shift+ArrowLeft");
    await page.waitForTimeout(100);
    expect((await cam()).x).toBe(900 - width - 240);
    await page.keyboard.press("End");
    /* Mausrad scrollt ebenfalls */
    const box = await page.locator("#cv").boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.wheel(0, -200);
    await page.waitForTimeout(200);
    const afterWheel = (await cam()).x;
    expect(afterWheel).toBeLessThan(900 - width);
    /* Speichern (Panel) → Live-Neuladen: Kamera bleibt stehen */
    await page.evaluate(() => window.__werkstatt.editor.select("saws", 0));
    const radius = page
      .locator("#werkstatt-panel label", { has: page.locator("span", { hasText: /^r$/ }) })
      .locator("input");
    await radius.fill("11");
    await radius.press("Enter");
    await waitFile((t) => t !== original);
    await page.waitForFunction(() => !window.__werkstatt.editor.state.busy);
    await page.waitForTimeout(300);
    expect((await cam()).x).toBe(afterWheel);
    /* Verlassen: Gurke startet links im sichtbaren Bereich, Kamera bleibt dort */
    await page.evaluate(() => document.activeElement.blur()); /* Eingabefeld verlassen, sonst landet „e“ dort */
    await page.keyboard.press("e");
    await page.waitForTimeout(300);
    const after = await page.evaluate(() => ({
      x: __game.debug.player.x,
      cam: __game.debug.cameraX,
      editing: window.__werkstatt.editor.state.editing,
      view: window.__werkstatt.state.view,
    }));
    expect(after.editing).toBe(false);
    expect(after.view).toBeNull();
    expect(after.x).toBeGreaterThan(afterWheel);
    expect(after.x).toBeLessThan(afterWheel + width);
    /* Kamera sofort an der üblichen Stelle (Gurke 170 px vom linken Rand), kein Hingleiten von x 0 */
    expect(Math.abs(after.cam - (after.x + 8 - 170))).toBeLessThan(5);
  });
});

test("Alle Level: Auswahl und Panel", async ({ page }) => {
  test.setTimeout(180_000);
  const errors = [];
  page.on("pageerror", (err) => errors.push(String(err)));
  for (let n = 1; n <= 33; n++) {
    const id = n === 33 ? "★" : `${Math.ceil(n / 4)}-${((n - 1) % 4) + 1}`;
    await openEditor(page, `/index.html?werkstatt=${encodeURIComponent(id)}`);
    /* pro vorhandenem Listen-Schlüssel den ersten Eintrag wählen und das Panel prüfen */
    const keys = await page.evaluate(
      ([levelN, lists]) => {
        const level = levelByN(levelN);
        return lists.filter((key) => Array.isArray(level[key]) && level[key].length);
      },
      [n, LIST_KEYS],
    );
    for (const key of keys) {
      await page.evaluate((k) => window.__werkstatt.editor.select(k, 0), key);
      const title = await page.locator(".gurke-werkstatt >> text=" + key + "[0]").count();
      expect(title, `Level ${id}: ${key}`).toBeGreaterThan(0);
    }
  }
  expect(errors).toEqual([]);
});
