import { test, expect } from "@playwright/test";

/* Öffnet die Werkstatt; sammelt Seitenfehler und wartet, bis das Spiel läuft. */
async function openWerkstatt(page, levelId) {
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(`/index.html?werkstatt=${levelId}`);
  /* bei unbekanntem Level gibt es keine Steuerung (__werkstatt), nur die Leiste */
  if (levelId === "9-9") await page.locator("#werkstatt").waitFor();
  else await page.waitForFunction(() => window.__werkstatt);
  return { errors };
}

const state = (page) => page.evaluate(() => window.__werkstatt.state);

async function waitRunning(page) {
  await page.waitForFunction(() => window.__werkstatt.state.frame > 0, null, { timeout: 15_000 });
}

test("Werkstatt startet", async ({ page }) => {
  const { errors } = await openWerkstatt(page, "2-3");
  await waitRunning(page);
  await expect(page.locator("#werkstatt")).toBeVisible();
  const s = await state(page);
  expect(s.levelN).toBe(7);
  expect(s.overlayOn).toBe(true);
  expect(errors).toEqual([]);
});

test("Pause und Einzelbild", async ({ page }) => {
  const { errors } = await openWerkstatt(page, "2-3");
  await waitRunning(page);
  await page.keyboard.press("p");
  expect((await state(page)).paused).toBe(true);
  const a = (await state(page)).frame;
  await page.waitForTimeout(300);
  const b = (await state(page)).frame;
  await page.waitForTimeout(300);
  const c = (await state(page)).frame;
  expect(b).toBe(a);
  expect(c).toBe(a);
  await page.keyboard.press(".");
  /* das Einzelbild wird im nächsten Bildschirm-Frame gerechnet */
  await page.waitForFunction((n) => window.__werkstatt.state.frame === n, c + 1);
  await page.waitForTimeout(300);
  expect((await state(page)).frame).toBe(c + 1);
  expect(errors).toEqual([]);
});

test("Tempo", async ({ page }) => {
  const { errors } = await openWerkstatt(page, "2-3");
  await waitRunning(page);
  await page.keyboard.press("2");
  expect((await state(page)).speed).toBe(0.25);
  await page.keyboard.press("3");
  expect((await state(page)).speed).toBe(1);
  expect(errors).toEqual([]);
});

test("Neu laden an gleicher Stelle", async ({ page }) => {
  const { errors } = await openWerkstatt(page, "2-3");
  await waitRunning(page);
  const before = await page.evaluate(() => window.__game.debug.player.x);
  const box = await page.locator("#cv").boundingBox();
  await page.keyboard.down("Alt");
  await page.mouse.click(box.x + box.width * 0.9, box.y + box.height / 2);
  await page.keyboard.up("Alt");
  const after = await page.evaluate(() => window.__game.debug.player.x);
  expect(after).not.toBe(before);
  /* Neu laden: Bildzähler beginnt von vorn */
  await page.waitForTimeout(1000);
  const old = (await state(page)).frame;
  await page.keyboard.press("r");
  await page.waitForTimeout(300);
  await waitRunning(page);
  expect((await state(page)).frame).toBeLessThan(old);
  expect(errors).toEqual([]);
});

test("Unbekanntes Level", async ({ page }) => {
  const { errors } = await openWerkstatt(page, "9-9");
  await expect(page.locator("#werkstatt")).toContainText("Unbekanntes Level");
  expect(errors).toEqual([]);
});

test("Koordinaten mit Balken (Boss-Arena)", async ({ page }) => {
  /* niedriges Fenster: max-height begrenzt den Canvas, die 400 breite Arena bekommt Balken links und rechts */
  await page.setViewportSize({ width: 1280, height: 500 });
  const { errors } = await openWerkstatt(page, "1-4");
  await waitRunning(page);
  const geo = await page.evaluate(() => {
    const cv = document.getElementById("cv");
    const r = cv.getBoundingClientRect();
    return {
      cx: r.left + cv.clientLeft + cv.clientWidth / 2,
      cy: r.top + cv.clientTop + cv.clientHeight / 2,
      cw: cv.clientWidth,
      ch: cv.clientHeight,
    };
  });
  expect(geo.cw / geo.ch).toBeGreaterThan(400 / 240 + 0.1); /* es gibt wirklich Balken */
  const scale = Math.min(geo.cw / 400, geo.ch / 240);
  await page.mouse.move(geo.cx + 100 * scale, geo.cy + 60 * scale);
  await page.waitForTimeout(200);
  const s = await state(page);
  expect(Math.abs(s.mouseX - 300)).toBeLessThanOrEqual(1);
  expect(Math.abs(s.mouseY - 180)).toBeLessThanOrEqual(1);
  expect(errors).toEqual([]);
});
