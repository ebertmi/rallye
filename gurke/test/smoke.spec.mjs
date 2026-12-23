import { test, expect } from "@playwright/test";
import { openGame } from "./harness/page.mjs";

for (let n = 1; n <= 33; n++) {
  test(`Level ${n} lädt`, async ({ page }) => {
    const { errors } = await openGame(page);
    await page.evaluate((n) => {
      __seed(n);
      play(n);
      for (let i = 0; i < 60; i++) __game.debug.step();
      __drawRng(true);
      __game.debug.draw();
      __drawRng(false);
    }, n);
    await page.waitForTimeout(500); /* Timer des Spiels (fitView, Töne) laufen nach evaluate */
    expect(errors).toEqual([]);
  });
}
