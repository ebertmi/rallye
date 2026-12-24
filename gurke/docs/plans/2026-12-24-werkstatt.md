# Plan: Level-Werkstatt (Leveleditor Stufe 1)

Spec: ../specs/2026-12-24-werkstatt.md
Prüfbefehl (global): `cd gurke && npm test && npm run typecheck && npm run format:check && npm run names:check && git diff --exit-code HEAD -- 'test/golden/'` (ab T5 zusätzlich `npm run test:werkstatt && npm run werkstatt:check`)

## Kontext für alle Aufgaben

- Branch `gurke-phaser`; nicht nach `main` mergen, keine Version erhöhen, nicht pushen, nicht committen (macht der Orchestrator). Spiel unter `gurke/`. Die Regeln in `gurke/CLAUDE.md` zu `npm run bump` und Merge nach `main` gelten hier nicht.
- Die Werkstatt ist ein reines Entwickler-Werkzeug: läuft nur im Vite-Dev-Server (`npm run dev`, Port 5173) und wird aus dem Build entfernt. Alles Werkstatt-Spezifische liegt unter `src/werkstatt/`; im übrigen Code nur kleine, optionale Haken, die ohne Werkstatt nichts tun.
- Spielverhalten und Golden-Test bleiben unverändert: `test/golden/` darf sich nicht ändern. `Math.random` in der Werkstatt nicht benutzen (die Reihenfolge der Würfe ist Teil des Verhaltens).
- Ablauf eines Levels: `play(n)` (`src/app/game.ts`) → `startLevel` baut das `ui`-Objekt und ruft `runLevel(canvas, level, ui)` (`src/engine/index.ts`). Phaser ruft pro Bildschirm-Frame `frame(game, delta)`: feste 60-Hz-Schritte (`step`), dann `draw(game)` in die Leinwand-Schicht (HUD, oberste Ebene, `game.ctx`, Transform `setTransform(dpr, 0, 0, dpr, 0, 0)`, Spielkoordinaten 0 … `game.viewWidth` × 0 … 240), dann `presentLayer()` und `syncLevelViews(game)`.
- Level-Daten: `src/levels/world1.ts` … `world8.ts`, `bonus.ts`; zusammengesetzt, nummeriert und geprüft in `src/levels/index.ts` (`LEVELS`, `BONUS`, `validateLevel`). `levelByN(n)` in `src/app/progress.ts` liest `LEVELS[n - 1]` bzw. `BONUS` (n = 33). Level-IDs: `"1-1"` … `"8-4"`, Bonus `"★"`.
- Godmode: `window.__god = 1` (Gurke stirbt nicht, `src/engine/death.ts`).
- Laufzeit-Objekte und Feldnamen stehen in `src/types.d.ts` (`Game`, `Floor`, `Spike`, `Crusher`, `Saw`, `MovingPlatform`, `Foe`, `Flame`, `Dropper`, `Checkpoint`, `Door`).
- Namensregeln: englisch, camelCase, ≥ 3 Zeichen (`npm run names:check`); Kommentare und Texte der Oberfläche deutsch. Neue Felder zuerst in `src/types.d.ts`. Formatierung mit Prettier (`npx prettier --write <dateien>`).
- Vite sperrt das Projekt pro Prozess; läuft schon ein Dev-Server (z. B. Michaels auf Port 5173, nicht anfassen), eigene Vite-Server mit `--bypass-lock` starten.
- Temporäres nur unter `/private/tmp/claude-501/s/975239753964/scratchpad`. Eigene Server (Vite) nur über ihre eigene Prozess-ID beenden.
- Bericht: geänderte Dateien, Ausgaben der Prüfungen (Exit-Codes einzeln, nicht durch `| tail` verdecken), Zweifel.

- [x] **T1: Haken in Engine und App**
  - Modell: sonnet
  - Dateien: `src/types.d.ts`, `src/engine/index.ts`, `src/app/game.ts`
  - Schritte:
    1. `GameUi` in `src/types.d.ts` um zwei optionale Haken erweitern, mit deutschem Kommentar „nur Werkstatt (Entwickler-Werkzeug)“:
       - `adjustDelta?: (delta: number, game: Game) => number;` – darf die Zeit pro Bildschirm-Frame ändern (0 = angehalten).
       - `afterDraw?: (game: Game) => void;` – zeichnet nach `draw` in die Leinwand-Schicht.
    2. In `frame(game, delta)` (`src/engine/index.ts`) ganz am Anfang nach `if (game.stopped) return;`: `if (game.ui.adjustDelta) delta = game.ui.adjustDelta(delta, game);`. Direkt nach jedem `draw(game);` (beide Stellen: Pause-Zweig nach `drawPause(game)` und normaler Zweig) und vor `presentLayer()`: `game.ui.afterDraw?.(game);`.
    3. In `src/app/game.ts`: `let devHooks: Partial<GameUi> = {};` und `export function setDevHooks(hooks: Partial<GameUi>) { devHooks = hooks; }` (Kommentar: nur Werkstatt). In `startLevel` das an `runLevel` übergebene `ui`-Objekt am Ende mit `...devHooks` ergänzen (Werkstatt darf z. B. `won` überschreiben).
  - Prüfung: globaler Prüfbefehl grün; `git diff --stat` zeigt nur die drei Dateien.
  - Nicht anfassen: Spiellogik, Zeichencode, Tests.

- [x] **T2: Level-Daten live neu laden (HMR)**
  - Modell: sonnet
  - Dateien: `src/levels/index.ts`, `src/types.d.ts` (falls nötig), neu `src/levels/hot.ts`
  - Hintergrund: Ändert man `world2.ts`, sucht Vite einen Modul-Kreis, der die Änderung annimmt; ohne Annahme lädt die Seite komplett neu. `levels/index.ts` wird von `app/progress.ts` und weiteren importiert – deshalb muss `levels/index.ts` selbst die Welt-Module annehmen und `LEVELS`/`BONUS` an Ort und Stelle erneuern (die Objekte/Arrays behalten ihre Identität, alle Importeure sehen die neuen Daten).
  - Schritte:
    1. In `src/levels/index.ts` das Nummerieren und Prüfen in eine Funktion `prepareLevels(levels: Level[], bonus: Level)` ziehen (gleicher Code, gleiche Reihenfolge; prüft am Ende mit `validateLevel` und wirft bei Fehlern). Beim Laden wie bisher aufrufen.
    2. Neu `src/levels/hot.ts`: kleine Ereignis-Liste `onLevelsChanged(listener: (error?: Error) => void)` und `emitLevelsChanged(error?: Error)`.
    3. In `src/levels/index.ts` unten:
       ```ts
       if (import.meta.hot) {
         import.meta.hot.accept(["./world1.ts", …, "./world8.ts", "./bonus.ts"], (modules) => { … });
       }
       ```
       Im Rückruf: aus den neuen Modulen (für nicht geänderte ist der Eintrag `undefined` → aktuelle Daten behalten; die aktuellen Welt-Arrays dafür in einer Liste `worlds` merken) eine neue Level-Liste bauen, auf Kopien `prepareLevels` laufen lassen; bei Fehler `emitLevelsChanged(error)` und nichts ändern; sonst `LEVELS.splice(0, LEVELS.length, ...neu)` und die Felder von `BONUS` per `Object.keys`-Löschen und `Object.assign` ersetzen, dann `emitLevelsChanged()`. Die Welt-Module exportieren `WORLD1` … `WORLD8` bzw. `BONUS` (Namen dort nachsehen).
    4. `import.meta.hot` ist im Build `undefined`; der Block fällt weg. Für TypeScript ggf. `/// <reference types="vite/client" />` in `src/globals.d.ts` (prüfen, ob schon vorhanden).
  - Prüfung: globaler Prüfbefehl grün. Zusätzlich von Hand: `npx vite --port 4318 --strictPort --bypass-lock` starten, `http://localhost:4318/?alle` in Playwright öffnen (Skript im Scratchpad), in `src/levels/world1.ts` den Namen von Level 1-1 vorübergehend ändern, 1 s warten, im Browser `levelByN(1).name` lesen → neuer Name, und prüfen, dass die Seite nicht neu geladen hat (z. B. vorher `window.__mark = 1` setzen, danach noch vorhanden). Änderung zurücknehmen (`git checkout src/levels/world1.ts`), Server beenden. Ergebnis berichten.
  - Nicht anfassen: Level-Inhalte, `validate.ts`, `schema.ts`.

- [x] **T3: Werkstatt-Grundgerüst (Start, Leiste, Zeitsteuerung, Neuladen)**
  - Modell: sonnet
  - Dateien: neu `src/werkstatt/index.ts`; geändert `src/main.ts`
  - Schritte:
    1. `src/main.ts`: im `bootPhaser(...).then(...)` nach der `?level=`-Behandlung:
       ```ts
       if (import.meta.env.DEV) {
         const match = /[?&]werkstatt=([^&]+)/.exec(location.search);
         if (match) import("./werkstatt/index.ts").then((w) => w.startWerkstatt(decodeURIComponent(match[1])));
       }
       ```
    2. `src/werkstatt/index.ts`, exportiert `startWerkstatt(levelId: string)`:
       - Level-Nummer: Index in `[...LEVELS, BONUS]` mit passender `id` (+1); unbekannte ID → Meldung in der Leiste, nichts starten.
       - Zustand (Modul-Variablen): `levelN`, `game` (zuletzt gesehenes `Game`, aus den Haken), `paused = false`, `stepRequested = false`, `speed = 1`, `overlayOn = true`, `pendingX: number | null = null`, `message = ""`.
       - `window.__god = 1` beim Start.
       - `setDevHooks({ adjustDelta, afterDraw, won })` (aus `src/app/game.ts`), dann `play(levelN)`:
         - `adjustDelta(delta, g)`: `game = g`; wenn `stepRequested` → `stepRequested = false`, `return 1000 / 60`; wenn `paused` → `return 0`; sonst `return delta * speed`.
         - `afterDraw(g)`: `game = g`; falls `pendingX !== null`: Gurke dorthin setzen (siehe unten), `pendingX = null`; Leiste aktualisieren (höchstens alle 10 Bildschirm-Frames, Text ändern nur wenn anders). Die Einblendung kommt in T4 (hier noch nicht).
         - `won()`: Level neu starten (wie Taste `R`), kein Ergebnis-Bildschirm.
       - Gurke setzen (`placePlayerAt(x)`): nur im Modus `run` (`game.mode === "run"`); `game.player.x = x - game.player.w / 2`; obersten Boden unter `x` suchen (`game.floors` ohne `falling`, `f.x <= x <= f.x + f.w`, kleinstes `f.y`), dann `game.player.y = f.y - game.player.h`, `game.player.vx = game.player.vy = 0`; ohne Boden nur x setzen.
       - Leiste: ein `div` mit `id="werkstatt"` und Klasse `gurke-werkstatt` (Kennwort für die Build-Prüfung), fest oben links über dem Spiel (`position: fixed; z-index: 1000; font: 12px monospace; background: rgba(0,0,0,.7); color: #fff; padding: 4px 8px; pointer-events: none`), Inhalt: `Werkstatt <id> · Frame <frame> · Tempo <speed> · Godmode an/aus · <pausiert?> · <Maus x, y> · <message>`; darunter eine Zeile mit den Tasten: „W Einblendung · P Pause · . Einzelbild · 1/2/3 Tempo ½/¼/1 · G Godmode · R neu · Klick kopiert x,y · Umschalt+Klick setzt Gurke“. Fehlermeldungen (siehe Neuladen) rot.
       - Tasten: `addEventListener("keydown", handler, true)` (Capture, damit das Spiel `P` nicht als eigene Pause sieht); für die Werkstatt-Tasten `e.preventDefault(); e.stopImmediatePropagation();`: `p`/`P` → `paused = !paused`; `.` → `paused = true; stepRequested = true`; `1` → `speed = 0.5`; `2` → `speed = 0.25`; `3` → `speed = 1`; `g`/`G` → `window.__god = window.__god ? 0 : 1`; `r`/`R` → `restart(null)`; `w`/`W` → `overlayOn = !overlayOn`. Andere Tasten unverändert durchlassen (Pfeile, Leertaste, Esc).
       - Maus auf `#cv`: Spielkoordinaten `x = game.cameraX + (clientX - rect.left) / rect.width * game.viewWidth`, `y = game.cameraY + (clientY - rect.top) / rect.height * 240` (`rect = canvas.getBoundingClientRect()`), gerundet; Anzeige in der Leiste. Klick: `navigator.clipboard.writeText(\`${x}, ${y}\`)` und `message = "kopiert"`; Umschalt + Klick: `placePlayerAt(x)`.
       - `restart(x: number | null)`: `pendingX = x`; `play(levelN)`.
       - Neuladen: `onLevelsChanged((error) => …)` aus `src/levels/hot.ts`: bei Fehler `message = error.message` (rot), Spiel läuft weiter; sonst `message = "neu geladen"` und `restart(game && game.mode === "run" ? game.player.x + game.player.w / 2 : null)`.
       - Für Tests: `window.__werkstatt = { get state() { return { levelN, paused, speed, overlayOn, frame: game?.frame ?? 0, message }; } }` (Typ in `src/globals.d.ts` als `any` ergänzen wie `__god`).
  - Prüfung: globaler Prüfbefehl grün. Von Hand mit Playwright-Skript im Scratchpad gegen `npx vite --port 4318 --strictPort --bypass-lock`: `http://localhost:4318/?werkstatt=2-3` → Leiste sichtbar, `__werkstatt.state.levelN === 7`; Taste `P` → Frame steht (zweimal mit 300 ms Abstand lesen); Taste `.` → Frame +1; keine Seitenfehler. `npm run build` und `grep -r "gurke-werkstatt" dist` → kein Treffer. Ergebnisse berichten.
  - Nicht anfassen: Spiellogik, Zeichencode, `src/app/game.ts` außer Import von `setDevHooks`/`play` (nur lesen).

  - Notiz: Orchestrator ergänzte, dass Klicks aufs Bild nicht ans Spiel gehen (sonst Bazooka). Live-Neuladen samt Gurke an alter Stelle und Fehlermeldung im Browser geprüft.

- [x] **T4: Einblendung**
  - Modell: sonnet
  - Dateien: neu `src/werkstatt/overlay.ts`; geändert `src/werkstatt/index.ts` (Aufruf im `afterDraw`, wenn `overlayOn`)
  - Schritte: `drawOverlay(game: Game, mouse: { x: number; y: number } | null)` zeichnet mit `game.ctx` (Transform beim Aufruf: `dpr`-Skalierung, Bildschirm-Koordinaten) – Welt-Teile in `ctx.save(); ctx.translate(-game.cameraX, -game.cameraY); … ctx.restore();`. Linien 1 px (`lineWidth = 1`), Schrift `8px monospace`, halbdurchsichtig, damit das Spiel sichtbar bleibt. Inhalte und Farben:
    1. Raster: senkrechte Linien alle 50 Einheiten über das sichtbare Stück (`rgba(255,255,255,.15)`), Beschriftung der x-Werte oben (bei Vielfachen von 100); waagerechte Linien alle 50 (y-Werte links).
    2. Böden (`game.floors`): Umriss `rgba(127,214,107,.8)`, Text `from–to` (also `x`–`x + w`) und bei `y !== 200` auch `y=…` über dem Boden; Fall-Böden (`trigger > 0`) mit senkrechter gestrichelter Linie bei `trigger` und Text `fällt ab x`; Bröckel-Böden (`trigger === -1`) Text `bröckelt`.
    3. Stacheln (`game.spikes`) mit `trigger > 0` und Stampfer (`game.crushers`) mit `trigger`: senkrechte gestrichelte Linie bei `trigger` in `rgba(255,79,42,.8)`, Text `▼ x` bzw. bei `back` den Wert.
    4. Sägen (`game.saws`) und bewegte Plattformen (`game.movingPlatforms`): Bahn als Ellipse bzw. Linie um `centerX/centerY` mit Halbachsen `ampX/ampY` (`rgba(126,249,255,.6)`), Punkt an der aktuellen Position, Text `per <period>`.
    5. Gegner (`game.foes`, nicht tot): waagerechte Linie `fromX`–`toX` auf Fußhöhe (`y + 2`) in `rgba(255,210,63,.7)` mit Endstrichen.
    6. Flammen (`game.flames`): Text `<onTime>/<period>` über dem Sockel und eine kleine Uhr (Kreis r 4, Zeiger nach `((game.frame + phase) % period) / period`); Fall-Gegenstände (`game.droppers`): dasselbe mit `every`/`phase` bei `x`, y 20.
    7. Checkpoints (`game.checkpoints`): Text `CP` über der Fahne. Tür (`game.door`): Umriss der aktuellen Tür und für jeden Sprung in `game.door.hops` (`[bedingung, wert, x, y]`) ein gestrichelter Umriss am Ziel (Türgröße 20 × 30, oben links `x, y - 30`) mit Text `<bedingung> <wert>`.
    8. Maus: Fadenkreuz an `mouse` (Weltkoordinaten) mit Text `x, y`.
    Nur zeichnen, was im sichtbaren Bereich liegt (`cameraX - 50` … `cameraX + viewWidth + 50`). Fehlende Listen (z. B. `game.saws` im Modus `fly`) mit `|| []` abfangen. Keine Zustandsänderung an `game`.
  - Prüfung: globaler Prüfbefehl grün. Von Hand mit Playwright gegen den Dev-Server (Port 4318): Bildschirmfoto von `?werkstatt=2-3` (Stampfer, Fall-Böden, Gegner) und `?werkstatt=3-2` (Sägen) ins Scratchpad legen, selbst ansehen, Pfade im Bericht nennen; Taste `W` blendet aus.
  - Nicht anfassen: Spiellogik, Zeichencode des Spiels.

- [x] **T5: Tests und Build-Prüfung**
  - Modell: sonnet
  - Dateien: neu `playwright.werkstatt.config.mjs`, neu `test/werkstatt/werkstatt.spec.mjs`; geändert `package.json`, `playwright.config.mjs` (nur `testIgnore` für `test/werkstatt/**`)
  - Schritte:
    1. `playwright.werkstatt.config.mjs`: wie `playwright.config.mjs` aufgebaut (dort nachsehen), aber `testDir: "./test/werkstatt"`, `webServer: { command: "npx vite --port 4318 --strictPort --host localhost --bypass-lock", url: "http://localhost:4318/index.html", timeout: 120_000, reuseExistingServer: false }`, `use.baseURL: "http://localhost:4318"`. In `playwright.config.mjs` `testIgnore: ["**/werkstatt/**"]` ergänzen.
    2. `test/werkstatt/werkstatt.spec.mjs` (Seite öffnen mit `page.goto("/index.html?werkstatt=…")`, Seitenfehler sammeln, warten bis `window.__werkstatt` und `__werkstatt.state.frame > 0`):
       - „Werkstatt startet“: `?werkstatt=2-3` → `#werkstatt` sichtbar, `state.levelN === 7`, `state.overlayOn === true`, keine Seitenfehler.
       - „Pause und Einzelbild“: Taste `p` → `paused`; Frame zweimal im Abstand von 300 ms gleich; Taste `.` → Frame genau +1.
       - „Tempo“: Taste `2` → `state.speed === 0.25`; Taste `3` → `1`.
       - „Neu laden an gleicher Stelle“: Gurke per `__game` nicht erreichbar – stattdessen Umschalt + Klick auf die Bildmitte (`page.mouse` mit `page.keyboard.down("Shift")`) und prüfen, dass `__game.debug.player.x` (vorhandener Getter in `src/engine/index.ts`) sich ändert; dann Taste `r` → neu gestartet (`state.frame` klein).
       - „Unbekanntes Level“: `?werkstatt=9-9` → Leiste zeigt eine Meldung, keine Seitenfehler.
    3. `package.json`: Skripte `"test:werkstatt": "playwright test -c playwright.werkstatt.config.mjs"` und `"werkstatt:check": "vite build && ! grep -rq gurke-werkstatt dist"` (Build darf das Kennwort nicht enthalten).
  - Prüfung: `npm run test:werkstatt` grün, `npm run werkstatt:check` Exit 0, globaler Prüfbefehl grün (`npm test` läuft die Werkstatt-Tests nicht mit).
  - Nicht anfassen: bestehende Tests und Golden-Dateien.

  - Notiz: Gegenprobe – mit Werkstatt im Build (DEV-Wächter entfernt) schlägt `werkstatt:check` an (Exit 1).

- [x] **T6: Abnahme und Doku** (Orchestrator)
  - Modell: opus
  - Dateien: `README.md` (neuer Abschnitt „Level-Werkstatt“), `docs/WORKFLOW.md` (Hinweis), `CLAUDE.md` (eine Zeile), Plan abhaken
  - Schritte: Live-Neuladen von Hand prüfen (Dev-Server, `?werkstatt=2-3`, in `world2.ts` einen Stampfer verschieben, speichern → innerhalb 1 s neues Level, Gurke an alter Stelle, kein Seiten-Neuladen; Fehler einbauen → Meldung; zurücknehmen); README-Abschnitt mit Aufruf, Tasten, Grenzen (Neuladen setzt die Gurke nur im Modus `run`; Zeit beginnt bei 0); `/code-review high` über die Werkstatt-Commits; Übergabe an Michael zum Ausprobieren.
  - Prüfung: globaler Prüfbefehl inkl. `test:werkstatt` und `werkstatt:check` grün.
  - Notiz: `/code-review high dcf3bd5..HEAD` fand 6 Fehler, alle behoben: Neustart nach Sieg mitten im alten Frame (jetzt verzögert); `W` war Springen → Einblendung auf `O`; Umschalt ist im Spiel F → Gurke setzen mit Alt + Klick; Mauskoordinaten bei Balken (object-fit) falsch → umgerechnet, neuer Test; Maus beim Scrollen veraltet → jedes Bild neu umgerechnet; Neuladen merkte Nummer statt ID; Haken galten auch für andere Level → nur für das Werkstatt-Level. Live-Neuladen von Hand in T3 geprüft. Handabnahme durch Michael offen.
