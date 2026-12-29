/* Gleichheitstest: Level mit Phaser-Ansichten sehen aus wie mit dem alten Zeichencode (Leinwand-Schicht).
   Vergleicht an vielen Stellen im Level und nach einem erzwungenen Tod. Abweichende Bilder landen in test-results. */
import { test, expect } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { openGame } from "./harness/page.mjs";
import { runInPage, SNAP_EVERY } from "./harness/run.mjs";

const OUT = fileURLToPath(new URL("../test-results/parity/", import.meta.url));
const DEATH_AT = 600;
const PARITY = {
  every: 50,
  deathAt: DEATH_AT,
  extra: [DEATH_AT + 10, DEATH_AT + 40, DEATH_AT + 70, DEATH_AT + 95],
  tolerance: 40 /* größte Kanal-Abweichung, die noch als gleich gilt (Kantenglättung) */,
  maxShare: 0.01 /* höchstens 1 % abweichende Pixel im Bild (Gurke ausgenommen) */,
  maxCell: 0.25 /* höchstens 25 % abweichende Pixel in einem 16 × 16-Feld */,
};

for (let n = 1; n <= 33; n++) {
  test(`Gleichheit Level ${n}`, async ({ page }) => {
    const { errors } = await openGame(page);
    const r = await page.evaluate(runInPage, { n, FRAMES: 1000, SNAP_EVERY, SHOT_FRAMES: [], PARITY });
    expect(errors, "JS-Fehler im Spiel").toEqual([]);
    test.skip(!!r.skipped, "Level ohne Phaser-Ansichten");
    const failed = r.parity.filter((e) => e.views);
    for (const e of failed) {
      mkdirSync(OUT, { recursive: true });
      const name = `${OUT}level-${String(n).padStart(2, "0")}-f${e.f}`;
      writeFileSync(`${name}-views.png`, Buffer.from(e.views.split(",")[1], "base64"));
      writeFileSync(`${name}-layer.png`, Buffer.from(e.layer.split(",")[1], "base64"));
    }
    const summary = failed.map(
      (e) =>
        `f${e.f}${e.label ? " " + e.label : ""}: ${(e.share * 100).toFixed(2)} % Pixel, Feld bei ${e.worstAt} ${(e.worstCell * 100).toFixed(0)} %`,
    );
    expect(
      summary,
      `Level ${r.id}: Phaser-Ansichten weichen vom alten Zeichencode ab (Bilder in test-results/parity)`,
    ).toEqual([]);
  });
}
