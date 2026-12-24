import { test, expect } from "@playwright/test";
import { openGame } from "./harness/page.mjs";

/* Stampfer und Läufer (Level 2-3, Stampfer bei x 360–395): der Golden-Test trifft diese Fälle nicht. */

/* Setzt die Zwiebel an offsetX relativ zum Stampfer, lässt ihn fallen und liefert den Zustand nach der Landung. */
async function dropOnOnion(page, offsetX, dir) {
  return page.evaluate(
    ({ offsetX, dir }) => {
      __seed(7);
      play(7);
      const d = __game.debug;
      const crusher = d.crushers[0];
      const onion = d.foes.find((o) => o.kind === "zwiebel");
      onion.fromX = crusher.x - 120;
      onion.toX = crusher.x + crusher.w + 120;
      onion.x = crusher.x + offsetX;
      onion.dir = dir;
      crusher.falling = true;
      for (let i = 0; i < 90; i++) d.step();
      return {
        crusher: { x: crusher.x, w: crusher.w, landed: crusher.landed },
        x: onion.x,
        w: onion.w,
        dir: onion.dir,
        dead: onion.dead,
      };
    },
    { offsetX, dir },
  );
}

test("Stampfer schiebt eine Zwiebel zur näheren Seite (links) weg", async ({ page }) => {
  const { errors } = await openGame(page);
  const r = await dropOnOnion(page, 2, -1);
  expect(r.crusher.landed).toBe(true);
  expect(r.dead).toBeFalsy();
  expect(r.x + r.w).toBeLessThanOrEqual(r.crusher.x); /* links neben dem Stampfer, nicht darin */
  expect(errors).toEqual([]);
});

test("Stampfer schiebt eine Zwiebel zur näheren Seite (rechts) weg", async ({ page }) => {
  const { errors } = await openGame(page);
  const r = await dropOnOnion(page, 30, -1);
  expect(r.crusher.landed).toBe(true);
  expect(r.dead).toBeFalsy();
  expect(r.x).toBeGreaterThanOrEqual(r.crusher.x + r.crusher.w); /* rechts neben dem Stampfer */
  expect(errors).toEqual([]);
});

test("Zwiebel läuft nicht durch einen gelandeten Stampfer", async ({ page }) => {
  const { errors } = await openGame(page);
  const r = await page.evaluate(() => {
    __seed(7);
    play(7);
    const d = __game.debug;
    const crusher = d.crushers[0];
    crusher.y = crusher.groundY;
    crusher.landed = true;
    const onion = d.foes.find((o) => o.kind === "zwiebel");
    onion.fromX = crusher.x - 120;
    onion.toX = crusher.x + crusher.w + 120;
    onion.x = crusher.x - onion.w - 30;
    onion.dir = 1;
    let maxRight = 0;
    for (let i = 0; i < 300; i++) {
      d.step();
      maxRight = Math.max(maxRight, onion.x + onion.w);
    }
    return { maxRight, crusherX: crusher.x };
  });
  expect(r.maxRight).toBeLessThanOrEqual(r.crusherX);
  expect(errors).toEqual([]);
});
