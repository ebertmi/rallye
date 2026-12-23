# Plan: Sicherheitsnetz (Phase 0)
Spec: ../specs/2026-12-23-sicherheitsnetz.md
Prüfbefehl (global): `cd gurke && npm test` (ab T5; vorher die Prüfung der jeweiligen Aufgabe)

## Kontext für alle Aufgaben

- Repo-Wurzel: `/Users/michaelebert/Projects/rallye`, Branch `gurke-refactor`. Das Spiel liegt in `gurke/` (klassische Skripte ohne Build: `tracker.js`, `audio.js`, `engine.js`, `levels.js`, `app.js`, `index.html`).
- **Spielcode wird in diesem Plan nicht verändert.** Neue Dateien nur unter `gurke/test/`, dazu `gurke/package.json`, `gurke/playwright.config.mjs`, `gurke/.gitignore`, Doku.
- Node 24, ES-Module (`.mjs`). Einzige Abhängigkeit: `@playwright/test` (devDependency). Keine weiteren Pakete.
- Wichtige Globals im Spiel (im Browser über `page.evaluate` erreichbar): `play(n)` startet Level n (1–33); `levelByN(n)` liefert das Level-Objekt (`L.mode` = `"run"` (Standard, fehlt oft), `"car"`, `"fly"`; `L.boss` = `{kind, hp}` oder fehlt; `L.tower`, `L.id` wie `"3-2"`); `window.__game` = laufendes Spiel mit `__game.debug.step()` (ein Frame Logik), `__game.debug.draw()` (zeichnet ins Canvas `#cv`) und Gettern `P, C, cam, fr, dead, fin, deaths, D, BS, PR, FO, CR, SP, SW, BI, TY, NB, MEGA, megaT, JAR, jarSt, bt, btN, BZ, BD`. `keys` (globales `const`) = `{L, R, J, F}` (booleans) steuert die Gurke. `window.__god = 1` macht unverwundbar (auch Abgründe töten dann nicht).
- Kommentare auf Deutsch. Commit macht der Orchestrator, nicht die Aufgabe.

---

- [x] **T1: Node-Projekt anlegen**
  - Modell: haiku
  - Dateien: neu `gurke/package.json`, neu `gurke/.gitignore`; geändert `.github/workflows/pages.yml`
  - Schritte:
    1. `gurke/package.json`:
       ```json
       {
         "name": "rette-die-gurke",
         "private": true,
         "type": "module",
         "scripts": {
           "test": "playwright test",
           "test:update": "UPDATE_GOLDEN=1 playwright test --update-snapshots"
         },
         "devDependencies": { "@playwright/test": "^1.57.0" }
       }
       ```
    2. In `gurke/` ausführen: `npm install`, danach `npx playwright install chromium`. Die entstehende `package-lock.json` gehört dazu.
    3. `gurke/.gitignore` mit den Zeilen `node_modules/`, `test-results/`, `playwright-report/`.
    4. In `.github/workflows/pages.yml` im `rsync`-Befehl hinter `--exclude gurke/docs` ergänzen: `--exclude gurke/test --exclude gurke/node_modules --exclude 'gurke/package*.json' --exclude gurke/playwright.config.mjs --exclude gurke/.gitignore`.
  - Prüfung: `cd gurke && npx playwright --version` gibt eine Version aus; `git status` zeigt kein `node_modules/`.
  - Nicht anfassen: alle Spieldateien.

- [x] **T2: Statischer Server und Playwright-Konfiguration**
  - Modell: sonnet
  - Dateien: neu `gurke/test/server.mjs`, neu `gurke/playwright.config.mjs`
  - Schritte:
    1. `test/server.mjs`: Node-`http`-Server ohne Abhängigkeiten, liefert Dateien aus dem Ordner `gurke/` (= `path.resolve(import.meta.dirname, "..")`) aus, Port aus `process.env.PORT` oder `4173`. Query-Strings (`?v=77`) ignorieren, `/` → `index.html`, Pfade außerhalb von `gurke/` ablehnen (403), unbekannte Dateien 404. MIME-Typen mindestens: `.html`, `.js`, `.mjs`, `.css`, `.json`, `.png`, `.svg`.
    2. `playwright.config.mjs`:
       ```js
       import { defineConfig } from "@playwright/test";
       export default defineConfig({
         testDir: "./test",
         testMatch: /.*\.spec\.mjs/,
         fullyParallel: true,
         reporter: "list",
         timeout: 60_000,
         snapshotPathTemplate: "{testDir}/golden/screens/{arg}{ext}",
         use: { baseURL: "http://localhost:4173", browserName: "chromium",
                viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 },
         webServer: { command: "node test/server.mjs", url: "http://localhost:4173/index.html",
                      reuseExistingServer: true },
       });
       ```
  - Prüfung: `cd gurke && (node test/server.mjs & sleep 1; curl -s -o /dev/null -w "%{http_code} " http://localhost:4173/index.html; curl -s -o /dev/null -w "%{http_code} " "http://localhost:4173/engine.js?v=77"; curl -s -o /dev/null -w "%{http_code}\n" http://localhost:4173/../README.md; kill %1)` gibt `200 200 403` oder `200 200 404` aus (Hauptsache kein Zugriff außerhalb).
  - Nicht anfassen: Spieldateien, `package.json`.
  - Notiz: Prüfung im Plan war schwach (`/../README.md` normalisiert auf das vorhandene `gurke/README.md` → 200). Nachgeprüft mit `curl --path-as-is` auf `/../LICENSE` (404) und `/..%2fLICENSE` (403).

- [x] **T3: Init-Skript für Determinismus + Smoke-Test**
  - Modell: sonnet
  - Dateien: neu `gurke/test/harness/init.js`, neu `gurke/test/harness/page.mjs`, neu `gurke/test/smoke.spec.mjs`
  - Schritte:
    1. `test/harness/init.js` (klassisches Skript, wird per `page.addInitScript({ path })` vor allen Spielskripten geladen):
       ```js
       /* Golden-Test: macht das Spiel deterministisch. Läuft vor allen Spielskripten. */
       (() => {
         /* mulberry32: kleiner Zufallsgenerator mit festem Startwert */
         const gen = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s);
           t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
         let game = gen(1), draw = gen(2), useDraw = false;
         Math.random = () => (useDraw ? draw : game)();
         window.__seed = n => { game = gen(1000 + n); draw = gen(5000 + n); };
         window.__drawRng = on => { useDraw = !!on; };   /* Zeichnen bekommt eigenen Zufall */
         window.requestAnimationFrame = () => 0;          /* Spielschleife aus: der Test taktet selbst */
         window.cancelAnimationFrame = () => {};
         delete window.AudioContext; delete window.webkitAudioContext;  /* kein Ton, kein asynchroner Zufall */
         window.AudioContext = undefined; window.webkitAudioContext = undefined;
         const best = {}; for (let n = 1; n <= 33; n++) best[n] = { aura: 1, deaths: 0 };
         try { /* auf about:blank gibt es kein localStorage */
           localStorage.setItem("gurke-v1", JSON.stringify({ best, cape: 1 }));
           localStorage.setItem("gurke-mute", "1");
         } catch (e) {}
         window.__god = 1;
       })();
       ```
    2. `test/harness/page.mjs` exportiert `async function openGame(page, base = "")`: sammelt `pageerror`-Fehler in einem Array (Rückgabewert `errors`), blockiert alle Anfragen, die nicht an `localhost` gehen (`page.route("**/*", r => new URL(r.request().url()).hostname === "localhost" ? r.continue() : r.abort())`), registriert `init.js` per `page.addInitScript({ path: <absoluter Pfad> })`, öffnet `base + "/index.html?alle"` (leer = `baseURL` aus der Konfiguration) und wartet auf `() => typeof play === "function"`. Rückgabe: `{ errors }`.
    3. `test/smoke.spec.mjs`: ein Test pro Level n = 1..33 (`test(\`Level ${n} lädt\`, …)`): `openGame`, dann `page.evaluate(n => { __seed(n); play(n); for (let i = 0; i < 60; i++) __game.debug.step(); __drawRng(true); __game.debug.draw(); __drawRng(false); }, n)`, danach `expect(errors).toEqual([])`.
  - Prüfung: `cd gurke && npx playwright test smoke` → 33 passed.
  - Nicht anfassen: Spieldateien.

- [x] **T4: Lauf-Logik im Browser (Eingaben, Schnappschüsse, Bilder)**
  - Modell: sonnet
  - Dateien: neu `gurke/test/harness/run.mjs`, neu `gurke/test/harness/try-level.mjs`
  - Schritte:
    1. `test/harness/run.mjs` exportiert `FRAMES = 1500`, `SNAP_EVERY = 30`, `SHOT_FRAMES = [1, 750, 1500]` und `function runInPage({ n, FRAMES, SNAP_EVERY, SHOT_FRAMES })`. Diese Funktion wird per `page.evaluate(runInPage, {...})` **im Browser** ausgeführt, darf also nichts aus Node verwenden und muss alle Hilfsfunktionen in sich selbst definieren.
    2. Ablauf in `runInPage`:
       - `__seed(n); play(n); const g = __game, d = g.debug, L = levelByN(n);`
       - `kind` = `L.boss ? "boss" : (L.mode || "run")`.
       - Eingaben pro Frame `f` (1-basiert), danach `keys.L/R/J/F` setzen:
         - `run`: `R = !(f % 300 >= 240 && f % 300 < 270)`, `L = !R`, `J = f % 50 < 12`, `F = f % 90 < 3`
         - `car`: `R = !(f % 240 >= 200 && f % 240 < 230)`, `L = !R`, `J = f % 120 < 25`, `F = false`
         - `fly`: `R = f % 200 < 100`, `L = f % 200 >= 150`, `J = f % 40 < 14`, `F = f % 300 < 2`
         - `boss`: `R = f % 240 < 120`, `L = !R`, `J = f % 45 < 10`, `F = f % 60 < 2`
       - Dann `d.step()`.
       - Rettung bei Absturz (nur wenn nicht `d.fin`): Bei `L.mode` `run` (oder fehlend) und `!L.tower`: wenn `d.P.y > 320 || d.P.y < -120`, dann `d.P.x += 80; d.P.y = 60; d.P.vy = 0`. Bei `car`: wenn `d.C.y > 320`, dann `d.C.x += 120; d.C.y = 60; d.C.vy = 0`. Anzahl der Rettungen in `rescues` zählen.
       - Schnappschuss bei `f % SNAP_EVERY === 0` und im letzten Frame: `snap(f)` (siehe 3.) in Array `snaps`.
       - Bild bei `f` in `SHOT_FRAMES` (und im letzten Frame, falls vorher Schluss ist): `__drawRng(true); d.draw(); __drawRng(false);` dann `document.getElementById("cv").toDataURL("image/png")` mit Frame-Nummer in `shots` (`{ f, png }`).
       - Abbruch: sobald `d.fin` wahr ist, noch den Schnappschuss und das Bild für diesen Frame aufnehmen, dann Schleife beenden.
       - Abdeckung mitführen: `maxX` (größtes `d.P.x` bzw. bei `car` `d.C.x`), `bossHp0` / `bossHp1` (`d.BS ? d.BS.hp : null` am Anfang und Ende), `fin`, `deaths`, `frames`.
       - Rückgabe: `{ id: L.id, kind, snaps, shots, cover: { maxX, bossHp0, bossHp1, fin, deaths, frames, rescues } }`.
    3. Schnappschuss-Format (in `runInPage` definieren):
       ```js
       const KEYS = ["P","C","cam","fr","dead","fin","deaths","D","BS","PR","FO","CR","SP","SW","BI","TY","NB","MEGA","megaT","JAR","jarSt","bt","btN","BZ","BD"];
       /* Zahlen auf 3 Nachkommastellen; Funktionen weg; Tiefe begrenzt (fängt Zyklen ab) */
       const ser = (v, depth) => {
         if (typeof v === "number") return Number.isFinite(v) ? Math.round(v * 1000) / 1000 : String(v);
         if (v === null || typeof v === "boolean" || typeof v === "string") return v;
         if (typeof v !== "object" || depth > 2) return undefined;
         if (Array.isArray(v)) return v.map(x => ser(x, depth + 1) ?? null);
         const o = {}; for (const k of Object.keys(v).sort()) { const s = ser(v[k], depth + 1); if (s !== undefined) o[k] = s; } return o;
       };
       const snap = f => { const o = { f }; for (const k of KEYS) { const s = ser(d[k], 0); o[k] = s === undefined ? null : s; } return o; };
       ```
    4. `test/harness/try-level.mjs`: kleines Node-Skript zum Ausprobieren (kein Test): startet Chromium über `import { chromium } from "@playwright/test"`, nutzt `openGame` aus `page.mjs` (mit `baseURL` `http://localhost:4173` — Server muss laufen), führt `runInPage` für die Level aus `process.argv.slice(2)` aus und gibt pro Level `id`, `kind`, `cover` und die Größe von `JSON.stringify(snaps)` in KB aus. Aufruf: `openGame(page, "http://localhost:4173")`. Fehler aus `errors` ebenfalls ausgeben.
  - Prüfung: `cd gurke && (node test/server.mjs & sleep 1; node test/harness/try-level.mjs 1 4 9 24 33; kill %1)` gibt für alle fünf Level eine Zeile ohne Fehler aus; zweimal ausgeführt sind die `cover`-Werte identisch.
  - Nicht anfassen: Spieldateien, `smoke.spec.mjs`, `init.js` (außer ein Fehler darin verhindert die Prüfung; dann im Bericht nennen).

- [x] **T5: Golden-Test mit Vergleich und Aktualisierung**
  - Modell: sonnet
  - Dateien: neu `gurke/test/golden.spec.mjs`, neu `gurke/test/golden/*.json` und `gurke/test/golden/screens/*.png` (erzeugt)
  - Schritte:
    1. `test/golden.spec.mjs`: ein Test pro Level n = 1..33, Titel `Level ${n}`. Ablauf: `openGame(page)`; `const r = await page.evaluate(runInPage, { n, FRAMES, SNAP_EVERY, SHOT_FRAMES })`; `expect(errors, "JS-Fehler im Spiel").toEqual([])`.
    2. Zustand: Datei `test/golden/level-${String(n).padStart(2,"0")}.json` mit Inhalt `{ id, kind, cover, snaps }`, geschrieben so, dass jeder Schnappschuss eine eigene Zeile ist (`"[\n" + snaps.map(s => JSON.stringify(s)).join(",\n") + "\n]"` im Feld `snaps`; Rest normal). Ist `process.env.UPDATE_GOLDEN` gesetzt oder die Datei fehlt: schreiben und Test bestehen lassen. Sonst laden und vergleichen: erste Abweichung finden (Schnappschuss-Index → Frame `f`, Schlüssel und Pfad innerhalb des Objekts, alter und neuer Wert) und mit `expect.soft(...)` bzw. `throw new Error(\`Level ${id}: erste Abweichung bei Frame ${f}, ${pfad}: ${alt} → ${neu}\`)` melden. Auch unterschiedliche Anzahl Schnappschüsse ist eine Abweichung.
    3. Bilder: für jedes Element in `r.shots`: Base64 aus der Data-URL in einen `Buffer`, dann `expect(buf).toMatchSnapshot(\`level-${nn}-f${f}.png\`, { maxDiffPixelRatio: 0.002 })`.
    4. Am Ende jedes Tests `console.log` einer Zeile: `${id} ${kind} maxX=… boss=${bossHp0}→${bossHp1} fin=… deaths=… rescues=…`.
    5. Golden-Dateien erzeugen: `cd gurke && npm run test:update`.
  - Prüfung: danach `npm test` zweimal hintereinander → jeweils `66 passed` (33 Smoke + 33 Golden), Laufzeit unter 3 Minuten. Größe von `test/golden/` mit `du -sh test/golden` im Bericht nennen.
  - Nicht anfassen: Spieldateien, Dateien in `test/harness/` (außer echten Fehlern, im Bericht nennen).

- [x] **T6: Abdeckung prüfen und Mutationsproben**
  - Modell: opus
  - Dateien: ggf. `gurke/test/harness/run.mjs` (Eingaben pro Level), `gurke/test/golden/*` (neu erzeugt)
  - Schritte:
    1. Abdeckungs-Zeilen aus `npm test` auswerten. Level, in denen die Gurke kaum vorankommt (`maxX` deutlich unter Levelbreite bei Run/Car) oder in denen der Boss nie Leben verliert, bekommen in `run.mjs` eine Sonder-Eingabe (`SPECIAL = { [n]: (f) => ({L,R,J,F}) }`). Ziel: jeder Boss verliert mindestens 1 Leben, Run/Car-Level kommen mindestens über die Hälfte. Danach `npm run test:update` und zweimal `npm test`.
    2. Mutationsproben (jeweils danach `git checkout -- <datei>`): (a) `engine.js` `JV = -8.2` → `-8.3`: Golden rot mit Frame-Angabe. (b) eine Farbe in `THEMES[0]` ändern: nur Screenshot-Vergleich rot. (c) `throw new Error("probe")` am Anfang von `upd` des Bosses `wurst`: Level 4 rot wegen JS-Fehler. Ergebnisse unter dieser Aufgabe im Plan notieren.
  - Prüfung: `git status` zeigt keine Änderung an Spieldateien; `npm test` grün.
  - Nicht anfassen: Spieldateien (dauerhaft).
  - Ergebnis (2026-12-23):
    - Eingaben: Bosse folgen jetzt dem Boss und springen drauf, nach dem K.O. geht es zur Tür (Teppich-Boss: über den Boss steigen und absinken). `L.flip` tauscht links/rechts (2-3 kam vorher nur bis x=68). Sonder-Eingabe für 5-3 (Turm): hin und her, steigt nur ~100 px. **Lücke:** Der Turm wird kaum abgedeckt, das braucht einen echten Kletter-Bot.
    - Abdeckung: alle 8 Bosse verlieren alle Leben (7 erreichen die Tür, 8-4 nicht in 1500 Frames). 25 von 33 Leveln erreichen das Ziel; Teppich-Level scrollen bis zum Ende ohne Ziel.
    - Vergleich verbessert: erst Frame für Frame, dann Anzahl, dann Abdeckung (sonst meldete der Test nur „cover.frames“). Bilder exakt (`threshold: 0`, max. 20 Pixel), weil die Standard-Toleranz eine deutliche Farbänderung (#ff4f9a → #ff4f80) durchließ.
    - Mutationsproben: (a) `JV = -8.3` → 26 Level rot mit Frame-Angabe (z. B. „Level 8-3: erste Abweichung bei Frame 30, P.vy: 6.8 → 6.7“), die übrigen sind Auto- und Teppich-Level ohne JV. (b) Bodenfarbe und Himmelfarbe (1 Stufe) in `THEMES[0]` → nur Bild-Vergleiche der Welt 1 rot, Zustand grün. (c) `throw` in `wurst.upd` → Level 4 rot (Smoke und Golden), Rest grün.
    - Stabilität: 3× hintereinander `66 passed`, ca. 5 s.

- [x] **T7: Doku**
  - Modell: haiku
  - Dateien: geändert `gurke/README.md` (Abschnitt „## 7. Testen“), `gurke/docs/WORKFLOW.md`, `gurke/CLAUDE.md`
  - Schritte:
    1. In `gurke/README.md` am Anfang von Abschnitt „## 7. Testen“ einen Unterabschnitt „### Golden-Test (automatisch)“ einfügen: `cd gurke && npm install && npx playwright install chromium` einmalig; `npm test` prüft alle 33 Level gegen `test/golden/` (Zustand alle 30 Frames + 3 Bilder pro Level, deterministisch durch `test/harness/init.js`); `npm run test:update` nur, wenn eine Verhaltensänderung gewollt ist, und das im Commit nennen; `node test/harness/try-level.mjs <n…>` zum Ausprobieren (Server vorher mit `node test/server.mjs` starten). In Abschnitt 6 den Punkt „Keine automatischen Tests im Repo.“ ersetzen durch „Golden-Test vorhanden (Abschnitt 7), aber nur bis zum Phaser-Umbau gültig.“
    2. In `gurke/docs/WORKFLOW.md` unter „Regeln“ beim Punkt „Sicherheitsnetz“ den Satzanfang ergänzen: „Prüfbefehl: `cd gurke && npm test`.“
    3. In `gurke/CLAUDE.md` im Abschnitt „Umbau auf Branch `gurke-refactor`“ einen Punkt ergänzen: „Auf dem Branch ersetzt `cd gurke && npm test` den manuellen Smoke-Test.“
  - Prüfung: `grep -n "npm test" gurke/README.md gurke/docs/WORKFLOW.md gurke/CLAUDE.md` zeigt Treffer in allen drei Dateien.
  - Nicht anfassen: andere Abschnitte der Dateien, Spieldateien.
