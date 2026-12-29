/* Zum Ausprobieren (kein Test): node test/harness/try-level.mjs 1 4 9
   Der Server muss auf Port 4317 (oder $PORT) laufen: npm run build && npx vite preview --port 4317 --host localhost */
import { chromium } from "@playwright/test";
import { openGame } from "./page.mjs";
import { runInPage, FRAMES, SNAP_EVERY, SHOT_FRAMES } from "./run.mjs";

const BASE = `http://localhost:${Number(process.env.PORT) || 4317}`;
const browser = await chromium.launch();
try {
  for (const a of process.argv.slice(2)) {
    const n = Number(a);
    const page = await browser.newPage();
    const { errors } = await openGame(page, BASE);
    const r = await page.evaluate(runInPage, { n, FRAMES, SNAP_EVERY, SHOT_FRAMES });
    const kb = (JSON.stringify(r.snaps).length / 1024).toFixed(1);
    console.log(r.id, r.kind, JSON.stringify(r.cover), kb + " KB");
    if (errors.length) console.log("  FEHLER:", errors);
    await page.close();
  }
} finally {
  await browser.close();
}
