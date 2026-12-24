import { test, expect } from "@playwright/test";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { openGame } from "./harness/page.mjs";
import { runInPage, FRAMES, SNAP_EVERY, SHOT_FRAMES } from "./harness/run.mjs";

const DIR = fileURLToPath(new URL("./golden/", import.meta.url));

/* Datei-Format: jeder Schnappschuss eine eigene Zeile, Rest normal */
function serialisiere({ id, kind, cover, snaps }) {
  const kopf = JSON.stringify({ id, kind, cover });
  return kopf.slice(0, -1) + ',"snaps":[\n' + snaps.map((s) => JSON.stringify(s)).join(",\n") + "\n]}\n";
}

/* Erste Abweichung zweier JSON-Werte: { pfad, alt, neu } oder null */
function ersteAbweichung(a, b, pfad = "") {
  if (a === b) return null;
  const objA = a !== null && typeof a === "object",
    objB = b !== null && typeof b === "object";
  if (!objA || !objB || Array.isArray(a) !== Array.isArray(b)) return { pfad, alt: a, neu: b };
  const keys = Array.isArray(a)
    ? [...Array(Math.max(a.length, b.length)).keys()]
    : [...new Set([...Object.keys(a), ...Object.keys(b)])];
  for (const k of keys) {
    const d = ersteAbweichung(a[k], b[k], pfad + (Array.isArray(a) ? `[${k}]` : "." + k));
    if (d) return d;
  }
  return null;
}

for (let n = 1; n <= 33; n++) {
  test(`Level ${n}`, async ({ page }) => {
    const nn = String(n).padStart(2, "0");
    const { errors } = await openGame(page);
    const r = await page.evaluate(runInPage, { n, FRAMES, SNAP_EVERY, SHOT_FRAMES });
    await page.waitForTimeout(500); /* Timer des Spiels (fitView, Töne) laufen nach evaluate */
    expect(errors, "JS-Fehler im Spiel").toEqual([]);

    /* Zustand */
    const datei = `${DIR}level-${nn}.json`;
    const neu = { id: r.id, kind: r.kind, cover: r.cover, snaps: r.snaps };
    let zustandFehler = null;
    if (process.env.UPDATE_GOLDEN) {
      mkdirSync(DIR, { recursive: true });
      writeFileSync(datei, serialisiere(neu));
    } else if (!existsSync(datei)) {
      zustandFehler = `Level ${r.id}: Golden-Datei fehlt (${datei}); nur npm run test:update legt sie an`;
    } else {
      const alt = JSON.parse(readFileSync(datei, "utf8"));
      const neuJ = JSON.parse(JSON.stringify(neu));
      /* Reihenfolge: erst Frame für Frame (aussagekräftigste Meldung), dann Anzahl, dann Abdeckung */
      for (let i = 0; i < Math.min(alt.snaps.length, neuJ.snaps.length) && !zustandFehler; i++) {
        const d = ersteAbweichung(alt.snaps[i], neuJ.snaps[i]);
        if (d)
          zustandFehler = `Level ${r.id}: erste Abweichung bei Frame ${alt.snaps[i].f}, ${d.pfad.replace(/^\./, "")}: ${JSON.stringify(d.alt)} → ${JSON.stringify(d.neu)}`;
      }
      if (!zustandFehler && alt.snaps.length !== neuJ.snaps.length)
        zustandFehler = `Level ${r.id}: Anzahl Schnappschüsse ${alt.snaps.length} → ${neuJ.snaps.length}`;
      if (!zustandFehler) {
        const k = ersteAbweichung(
          { id: alt.id, kind: alt.kind, cover: alt.cover },
          { id: neuJ.id, kind: neuJ.kind, cover: neuJ.cover },
        );
        if (k)
          zustandFehler = `Level ${r.id}: erste Abweichung bei Abdeckung${k.pfad}: ${JSON.stringify(k.alt)} → ${JSON.stringify(k.neu)}`;
      }
    }

    /* Bilder (erst alle vergleichen, Zustandsfehler danach) */
    for (const s of r.shots) {
      const buf = Buffer.from(s.png.split(",")[1], "base64");
      expect.soft(buf).toMatchSnapshot(`level-${nn}-f${s.f}.png`, { threshold: 0, maxDiffPixels: 20 });
    }

    const c = r.cover;
    console.log(
      `${r.id} ${r.kind} maxX=${c.maxX} boss=${c.bossHp0}→${c.bossHp1} fin=${c.fin} deaths=${c.deaths} rescues=${c.rescues}`,
    );
    if (zustandFehler) throw new Error(zustandFehler);
  });
}
