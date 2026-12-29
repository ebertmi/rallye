# Plan: Werkstatt-Editor (Leveleditor Stufe 2)

Spec: ../specs/2026-12-29-werkstatt-editor.md
Prüfbefehl (global): `cd gurke && npm test && npm run test:werkstatt && npm run werkstatt:check && npm run typecheck && npm run format:check && npm run names:check && git diff --exit-code HEAD -- 'test/golden/' 'src/levels/'`

## Kontext für alle Aufgaben

- Branch `gurke-phaser`; nicht nach `main` mergen, keine Version erhöhen, nicht pushen, nicht committen (macht der Orchestrator). Spiel unter `gurke/`. Die Regeln in `gurke/CLAUDE.md` zu `npm run bump` und Merge nach `main` gelten hier nicht.
- Die Level-Werkstatt (Stufe 1) gibt es schon: `src/werkstatt/index.ts` (Start über `?werkstatt=<id>` im Dev-Server, Leiste, Tasten, Haken `adjustDelta`/`afterDraw`/`won`, Live-Neuladen über `onLevelsChanged` aus `src/levels/hot.ts`), `src/werkstatt/overlay.ts` (Einblendung). README Abschnitt 4 „Level-Werkstatt“ beschreibt sie. Der Editor ergänzt sie; alles Neue liegt unter `src/werkstatt/editor/` (Browser) und `tools/level-edit/` (Node, Vite-Plugin) und kommt nie in den Build.
- Level-Dateien: `src/levels/world1.ts` … `world8.ts` exportieren `export const WORLDn: Level[] = [ {…}, {…}, {…}, {…} ]` (je 4 Level), `src/levels/bonus.ts` exportiert `export const BONUS: Level = {…}`. Level `n` (1–32) liegt in `world${Math.ceil(n / 4)}.ts` an Index `(n - 1) % 4`; n = 33 ist `bonus.ts`. Im Browser liefern `LEVELS`/`BONUS` aus `src/levels/index.ts` die aktuellen Daten (nach Live-Neuladen ersetzt; immer frisch lesen). Abgeleitete Felder, die nicht in der Datei stehen: `n`, `world`, `stage`, `id`, `isBoss`, `seed` (`DERIVED_KEYS` in `src/levels/schema.ts`) und `theme`, wenn es in der Datei fehlt. Der Editor schreibt nie ganze Level, nur einzelne Änderungen („Ops“).
- Schema: `src/levels/schema.ts` (`LIST_FIELDS` = Listen-Schlüssel → Feldnamen, `?` = optional; `OBJECT_KEYS` für `door`/`boss`; `SCALARS` = Einzelwerte → `typeof`). `validateLevel(level)` in `src/levels/validate.ts` wirft bei unbekannten Schlüsseln/Feldern. Node 24 kann diese `.ts`-Dateien direkt importieren (`import { validateLevel } from "../../src/levels/validate.ts"`).
- **Op-Format** (überall gleich, JSON):
  - `{ op: "set", path: [...], value }` – setzt Feld oder Listen-Element; fehlendes Feld wird angelegt, fehlende Liste ebenfalls.
  - `{ op: "delete", path: [...] }` – entfernt Feld oder Listen-Element.
  - `{ op: "insert", path: [listKey], index, value }` – fügt in die Liste ein (`index` = Position; Liste wird angelegt, wenn sie fehlt).
  - `path` ist relativ zum Level-Objekt: Strings = Feldnamen, Zahlen = Listen-Index, z. B. `["crush", 0, "from"]`, `["door", "x"]`, `["name"]`.
- Werte im Editor: Positionen beim Ziehen auf Vielfache von 5 runden (`Math.round(v / 5) * 5`), mit gehaltener Alt-Taste nicht runden.
- Spielverhalten und Golden-Test bleiben unverändert; `test/golden/` und `src/levels/` dürfen nach jeder Aufgabe nicht verändert sein (Tests, die Level-Dateien ändern, stellen sie selbst wieder her). `Math.random` im Editor nicht benutzen.
- Namensregeln: englisch, camelCase, ≥ 3 Zeichen (`npm run names:check`); Kommentare und Oberflächentexte deutsch. Neue Felder in `src/types.d.ts`. Formatierung mit Prettier (`npx prettier --write <dateien>`, `printWidth` 120).
- Dev-Server für eigene Versuche: `npx vite --port 4318 --strictPort --host localhost --bypass-lock` (auf 5173 läuft evtl. Michaels Server: nicht anfassen); eigene Server nur über ihre Prozess-ID beenden. Temporäres nur unter `/private/tmp/claude-501/s/975239753964/scratchpad`.
- Bericht: geänderte Dateien, Exit-Codes der Prüfungen einzeln (nicht durch `| tail` verdecken), Zweifel.

- [x] **T1: Level-Datei an einer Stelle ändern (Node-Werkzeug)**
  - Modell: sonnet
  - Dateien: neu `tools/level-edit/edit.mjs`, neu `test/level-edit.spec.mjs`
  - Schritte:
    1. `tools/level-edit/edit.mjs` exportiert `async function applyLevelEdit(source, { levelIndex, levelName, ops })` → neuer Dateitext. `levelIndex` ist der Index im `WORLDn`-Array oder `null` für `bonus.ts`.
    2. Parsen mit `typescript` (`ts.createSourceFile(name, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)`). Level finden: die exportierte `VariableStatement` (`WORLDn` bzw. `BONUS`); Initialisierer ist `ArrayLiteralExpression` (Element `levelIndex`) bzw. `ObjectLiteralExpression`. Das Level muss eine Eigenschaft `name` mit dem Stringwert `levelName` haben, sonst Fehler `Level passt nicht (Datei wurde geändert?)`.
    3. Ops der Reihe nach anwenden, jede auf den Text, der nach der vorigen Op entstanden ist (nach jeder Op neu parsen und das Level neu suchen). Navigation: in `ObjectLiteralExpression` die `PropertyAssignment` mit passendem Namen (`Identifier` oder `StringLiteral`); in `ArrayLiteralExpression` das Element am Index.
       - `set` auf vorhandenen Knoten: Textbereich `node.getStart()`–`node.getEnd()` durch `toSource(value)` ersetzen. Fehlt die letzte Eigenschaft im Objekt: `, key: wert` vor der schließenden Klammer einfügen (nach dem letzten Element; Komma korrekt, auch bei leerem Objekt). Fehlt eine Zwischenstufe (z. B. Liste), diese als ganzes `set` des ersten fehlenden Schlüssels anlegen.
       - `delete`: Eigenschaft bzw. Element samt zugehörigem Komma entfernen (das Komma danach, beim letzten Element das davor).
       - `insert`: neues Element an Index `index` einfügen (vor dem Element an `index`, bzw. am Ende); fehlt die Liste, `set` mit `[value]`.
    4. `toSource(value)`: Zahlen wie `String(n)`; Strings mit `JSON.stringify`; Booleans; Arrays `[a, b]`; Objekte `{ key: wert, … }` mit unquotierten Schlüsseln, wenn sie gültige Bezeichner sind, sonst `JSON.stringify(key)`; keine Funktionen/`undefined` (Fehler).
    5. Danach: Ergebnis mit `ts.transpileModule(text, { reportDiagnostics: true })` prüfen (keine Syntaxfehler, sonst Fehler werfen) und mit Prettier formatieren: `prettier.format(text, { ...(await prettier.resolveConfig(filePath)), parser: "typescript" })`; `filePath` als drittes optionales Argument `{ filePath }` (Standard `src/levels/world1.ts` relativ zum Projekt), damit die Projekt-Konfiguration gilt.
    6. Kommentare außerhalb des ersetzten Bereichs bleiben dadurch erhalten.
    7. `test/level-edit.spec.mjs` (läuft mit `npm test`, ohne Browser: nur `import { test, expect } from "@playwright/test"`, keine `page`-Fixture), jeweils auf dem echten Inhalt von `src/levels/world2.ts` bzw. `bonus.ts` (nur gelesen, nie geschrieben):
       - `set` auf `["crush", 0, "from"]` von Level-Index 2: nur diese Zahl ändert sich (Zeilen-Diff: genau eine Zeile anders), Kommentare der Datei bleiben (`/* … */`- und `//`-Zahl gleich).
       - `set` eines neuen Feldes (`["foes", 0, "kind"]`), einer neuen Liste (`["saws"]` in Level-Index 0, falls dort keine), `insert` am Anfang/Ende, `delete` von erstem/mittlerem/letztem Element, `delete` eines Feldes.
       - Ergebnis jeweils in eine Datei im Scratchpad bzw. `os.tmpdir()` schreiben, per `import()` laden und mit `validateLevel` prüfen; der geänderte Wert steht dort.
       - Hin und zurück: `set` auf neuen Wert, dann `set` auf alten Wert ergibt wieder exakt den Ausgangstext (bytegleich).
       - Falscher `levelName` → Fehler. Bonus (`levelIndex: null`) funktioniert.
  - Prüfung: `npx playwright test test/level-edit.spec.mjs` grün; globaler Prüfbefehl grün.
  - Nicht anfassen: Level-Dateien, Spiel-Code.

  - Notiz: erste Fassung löschte beim `delete` Kommentare des Nachbarn und fügte bei `insert` zwischen Kommentar und Element ein; nach Rückmeldung behoben (getFullStart), Tests ergänzt. Orchestrator-Prüflauf über alle 2259 Pfade der echten Level: delete ok, set auf gleichen Wert bytegleich (außer Umbruch beim Ersetzen der ganzen Tür in 6-2).

- [x] **T2: Vite-Plugin zum Speichern**
  - Modell: sonnet
  - Dateien: neu `tools/level-edit/vite-plugin.mjs`; geändert `vite.config.mjs`; neu `test/werkstatt/save.spec.mjs`
  - Schritte:
    1. `levelEditPlugin()` mit `apply: "serve"` und `configureServer(server)`, Middleware für `POST /__level-edit` (JSON-Body):
       - `{ levelN, levelName, ops }` → Datei aus `levelN` (1–32 → `src/levels/world${Math.ceil(levelN / 4)}.ts`, Index `(levelN - 1) % 4`; 33 → `src/levels/bonus.ts`, Index `null`); andere `levelN` → 400. Datei lesen, `applyLevelEdit`, schreiben; Antwort `{ ok: true, file, before, after }` (ganzer Text vorher/nachher).
       - `{ levelN, restore, expect }` (Undo/Redo) → schreibt `restore` nur, wenn der aktuelle Dateiinhalt exakt `expect` ist; sonst `{ ok: false, error: "Datei wurde inzwischen geändert" }`. Antwort wie oben.
       - Fehler aus `applyLevelEdit` → `{ ok: false, error }` (Status 200, damit der Client die Meldung zeigt).
       - Nur Anfragen von `127.0.0.1`/`::1`/`::ffff:127.0.0.1` (`req.socket.remoteAddress`), sonst 403. Dateipfade nur aus `levelN` gebildet, nie aus der Anfrage.
    2. In `vite.config.mjs` `plugins: [levelEditPlugin()]` ergänzen (Import aus `./tools/level-edit/vite-plugin.mjs`).
    3. `test/werkstatt/save.spec.mjs` (läuft mit `npm run test:werkstatt`): Datei `src/levels/world2.ts` vorher sichern und in `finally` wiederherstellen. Über `page.goto("/index.html?werkstatt=2-3")` + `page.evaluate(fetch(...))`: `set` auf `["crush", 0, "from"]` (Wert +5) → Datei enthält den neuen Wert, `levelByN(7).crush[0].from` hat nach ≤ 2 s den neuen Wert (Live-Neuladen); `restore` mit `before`/`expect: after` → Datei bytegleich wie vorher; `restore` mit falschem `expect` → `ok: false`, Datei unverändert; falscher `levelName` → `ok: false`.
    4. `npm run werkstatt:check` muss grün bleiben (Plugin ist nur `serve`).
  - Prüfung: `npm run test:werkstatt` grün, `git status --short src/levels` leer, globaler Prüfbefehl grün.
  - Nicht anfassen: Spiel-Code, Level-Dateien (außer im Test vorübergehend).

  - Notiz: Plan hatte nur die localhost-Prüfung; fremde Webseiten im Browser kommen aber auch von localhost. Nach Rückmeldung: nur `application/json`, eigene Origin, `sec-fetch-site` same-origin; Tests dafür. Werkstatt-Tests mit `workers: 1`.

- [x] **T3: Editor-Daten: Ops, Startwerte, Formen**
  - Modell: sonnet
  - Dateien: neu `src/werkstatt/editor/ops.ts`, neu `src/werkstatt/editor/defaults.ts`, neu `src/werkstatt/editor/shapes.ts`, neu `test/editor-data.spec.mjs`
  - Schritte:
    1. `ops.ts`: Typ `LevelOp` (Op-Format aus dem Kontext); `rawLevel(level)` = tiefe Kopie (`structuredClone`) ohne `DERIVED_KEYS`; `applyOps(raw, ops)` wendet Ops auf ein Objekt an (gleiche Bedeutung wie im Node-Werkzeug, inkl. Anlegen fehlender Listen); `checkOps(level, ops)` = `applyOps(rawLevel(level), ops)` + `validateLevel` + Prüfung der bekannten Werte (`KIND_VALUES`), wirft mit deutscher Meldung.
    2. `defaults.ts`: `KIND_VALUES = { foes: ["zwiebel", "knoblauch", "igel", "biene", "tomatino"], birds: ["w", "d", "s", "h"], saws: ["fish"], obst: ["fass"] }` (bei optionalem `kind` ist „leer“ ebenfalls erlaubt), `DIR_VALUES = ["up", "left"]` (nur Vorschlag); `snap(value, free)`; `defaultEntry(listKey, x, y)` (x, y gerundet auf 5) mit genau diesen Startwerten:
       `floor {from: x, to: x + 100}`; `plats {x, y, w: 50}`; `mps {x, y, w: 40, ax: 0, ay: 0, per: 120, ph: 0}`; `spikes {from: x, to: x + 20}`; `rspikes {from: x, to: x + 30}`; `crush {from: x, to: x + 35, trig: x - 20}`; `saws {x, y, r: 10, ax: 0, ay: 30, per: 120, ph: 0}`; `foes {x, from: x - 40, to: x + 40, speed: 0.6}`; `trees {x, apples: 3}`; `drops {x, every: 120, ph: 0}`; `throwers {x, y, every: 120, ph: 0}`; `flames {x, dir: "up", len: 40, per: 120, on: 60, ph: 0}`; `boards {x, w: 50, toX: x + 150, speed: 1}`; `gpads {from: x, to: x + 40}`; `rpads {from: x, to: x + 40}`; `roof {from: x, to: x + 100}`; `signs {x, text: "Hallo!"}`; `cps {x}`; `obst {x}`; `birds {x, y, kind: "w", speed: 1}`; `towers {x, w: 60, top: 100}`; `tramps {x, y}`; `pickles {x, y}`; `tanks {x, w: 40, from: x - 60, to: x + 60, speed: 1, every: 120}`. Jede Liste aus `LIST_FIELDS` muss abgedeckt sein (sonst Fehler beim Typcheck/Test).
    3. `shapes.ts`: `entryBox(listKey, entry)` → `{x, y, w, h}` in Weltkoordinaten (für Klick-Treffer und Rahmen; ungefähr genügt): hat `r` → Kreis-Quadrat `x - r … x + r`, `y - r … y + r`; hat `from`/`to` und kein `x` → `from … to`, `(y ?? 200) - 12 … (y ?? 200) + 4`; hat `x` und `w` → `x … x + w`, Höhe 10 ab `y ?? top ?? 200`; sonst `x - 10 … x + 10`, `(y ?? 200) - 20 … (y ?? 200)`. `entryHandles(listKey, entry)` → Liste `{ kind, x, y }` mit `kind` aus: `"move"` (Mitte der Box), `"from"`/`"to"` (Kanten, wenn beide Felder da), `"trig"` (bei `trig`, auf `y = 150`), `"fall"` (bei `fall > 0`, `y = 190`), `"path"` (bei `ax`/`ay`: `x + ax`, `y + ay`), `"toX"` (bei `toX`, Höhe der Box). `moveFields(listKey, entry, kind, dx, dy, free)` → Feld-Änderungen `{feld: neuerWert}`: `move` verschiebt `x`, `y` (falls vorhanden) und zusätzlich `from`, `to`, `trig`, `fall > 0`, `toX` um `dx` (bzw. `dy` nur auf `y`); `from`/`to`/`trig`/`fall`/`toX` ändern nur ihr Feld um `dx`; `path` ändert `ax` um `dx` und `ay` um `dy`. Ergebnis jeweils mit `snap` (nicht bei `free`). Für die Tür: `doorBox(door)` = `x … x + 20`, `y - 30 … y`, `doorHandles` nur `move` (ändert `x`, `y`).
    4. `test/editor-data.spec.mjs` (ohne Browser, Node importiert die `.ts`-Dateien direkt): für jeden Schlüssel in `LIST_FIELDS`: `defaultEntry` existiert und `validateLevel` akzeptiert ein Level `{ name: "Test", [key]: [defaultEntry(key, 100, 150)] }`; `applyOps` für `set`/`insert`/`delete` (inkl. fehlender Liste); `checkOps` lehnt `foes[0].kind = "banane"` ab; `moveFields("foes", …, "move", 7, 0, false)` verschiebt `x`, `from`, `to` um 5.
  - Prüfung: `npx playwright test test/editor-data.spec.mjs` grün; globaler Prüfbefehl grün.
  - Nicht anfassen: `src/werkstatt/index.ts`, Spiel-Code.

  - Notiz: zusätzlich `doorMoveFields` in `shapes.ts`; `KIND_VALUES`/`DIR_VALUES` in `UPPER_OK` von `tools/rename/check-names.mjs` (wie `LIST_FIELDS`).

- [x] **T4: Bearbeiten-Modus, Auswahl, Löschen, Kopieren, Undo**
  - Modell: sonnet
  - Dateien: neu `src/werkstatt/editor/index.ts`, neu `src/werkstatt/editor/client.ts`; geändert `src/werkstatt/index.ts`
  - Schritte:
    1. `client.ts`: `saveOps(levelN, levelName, ops)` → `fetch("/__level-edit", { method: "POST", body: JSON.stringify(...) })` → Antwort. Verlauf: `undoStack`/`redoStack` mit Einträgen `{ levelN, before, after }`; nach erfolgreichem Speichern push auf `undoStack`, `redoStack` leeren. `undo()` sendet `{ levelN, restore: before, expect: after }` und schiebt bei Erfolg auf `redoStack`; `redo()` umgekehrt (`restore: after, expect: before`). Fehler werden als Meldung zurückgegeben.
    2. `src/werkstatt/index.ts`: eine kleine Schnittstelle für den Editor exportieren bzw. übergeben: `initEditor({ getGame, getLevelN, getLevel: () => aktuelles Level aus LEVELS/BONUS, setPaused(v), restart(x), setMessage(text, isError), toWorld(clientX, clientY) })`. Im Tasten-Handler zuerst `if (editorKey(e)) { e.preventDefault(); e.stopImmediatePropagation(); return; }`; Tasten nicht abfangen, wenn `e.target` ein `input`/`select`/`textarea` ist. Den bestehenden Klick-Handler (kopieren/Alt + Klick) im Bearbeiten-Modus überspringen. Wichtig: `index.ts` hat auf `#cv` einen `pointerdown`-Listener in der Capture-Phase, der `stopImmediatePropagation()` ruft (damit das Spiel Klicks nicht sieht); dadurch erreichen weitere `pointerdown`-Listener auf `#cv` den Editor nicht. Deshalb in genau diesem Listener zuerst `editorPointerDown(e)` aufrufen; `pointermove`/`pointerup` für das Ziehen auf `window` registrieren. Im `afterDraw` nach der Einblendung `drawEditor(game)` aufrufen. Leiste: Hinweis „E Bearbeiten“ ergänzen und im Bearbeiten-Modus „BEARBEITEN“ anzeigen.
    3. `editor/index.ts`: Zustand `editing`, `selection: { listKey, index } | { door: true } | null`.
       - `E`: `editing = !editing`. Beim Einschalten: Level neu starten (`restart(Gurke-x)`) und pausieren, damit alle Objekte an der Startposition stehen; beim Ausschalten Pause aufheben.
       - Klick (pointerdown) im Bearbeiten-Modus: Treffer über `entryBox`/`doorBox` aller Listen-Einträge des aktuellen Levels (`getLevel()`), oberster/kleinster Treffer gewinnt; leerer Klick hebt die Auswahl auf.
       - `Entf`/`Backspace`: `delete` des gewählten Eintrags; `D`: `insert` einer Kopie mit `x`/`from`/`to`/`trig`/`toX` + 20 direkt hinter dem Original; `Esc`: Auswahl aufheben; `Strg/Cmd+Z` → `undo()`, `Strg/Cmd+Umschalt+Z` → `redo()`.
       - Vor jedem Speichern `checkOps(getLevel(), ops)`; bei Fehler Meldung, nichts senden. Nach Erfolg Meldung „gespeichert“ (Live-Neuladen startet das Level neu; der Bearbeiten-Modus und die Pause bleiben erhalten, die Auswahl bleibt, solange der Index noch existiert).
       - `drawEditor(game)`: im Bearbeiten-Modus alle Boxen dünn (`rgba(255,255,255,.35)`), die Auswahl dick (`#ffd23f`), Koordinaten wie in `overlay.ts` (Welt-Transform mit `cameraX`/`cameraY`, vorher `ctx.save(); ctx.setTransform(game.dpr, 0, 0, game.dpr, 0, 0);`).
       - Für Tests: `window.__werkstatt.editor = { get state() { return { editing, selection, undo: undoStack.length, redo: redoStack.length } } }`.
  - Prüfung: globaler Prüfbefehl grün; von Hand mit Playwright gegen den Dev-Server (Level-Datei vorher sichern, danach wiederherstellen): `?werkstatt=2-3`, `E`, Klick auf den Stampfer → `selection = { listKey: "crush", index: 0 }`; `Entf` → Datei ohne den Stampfer; `Strg+Z` → Datei bytegleich wie vorher. Bericht mit Ergebnissen.
  - Nicht anfassen: Spiel-Code, `tools/level-edit/`.

  - Notiz: Orchestrator korrigierte `entryBox` für Stampfer (hängen im Spiel über dem Bild; Editor-Band y 20–45), Deckenstacheln und Dach (y 0–14) und sperrte das Löschen der Tür.

- [x] **T5: Ziehen mit Griffen**
  - Modell: sonnet
  - Dateien: `src/werkstatt/editor/index.ts`
  - Schritte:
    1. Im Bearbeiten-Modus für den gewählten Eintrag (bzw. die Tür) die Griffe aus `entryHandles`/`doorHandles` zeichnen (Quadrat 5 × 5, `move` weiß, Kanten gelb, `trig`/`fall` rot, `path`/`toX` türkis).
    2. `pointerdown` auf einem Griff (Abstand ≤ 5 Welt-Einheiten) startet das Ziehen; ohne Griff, aber auf der Box eines Eintrags: Auswahl und Ziehen mit `move`.
    3. Während des Ziehens: Vorschau – die Box an der neuen Stelle gestrichelt zeichnen und die neuen Werte als Text daneben; das Spiel selbst ändert sich noch nicht.
    4. `pointerup`: Änderungen aus `moveFields(listKey, entry, kind, dx, dy, e.altKey)` als `set`-Ops (je Feld eine Op), `checkOps`, speichern. Kein Speichern, wenn sich nichts geändert hat.
  - Prüfung: globaler Prüfbefehl grün; von Hand (Datei sichern/wiederherstellen): Stampfer in 2-3 um ~23 px nach rechts ziehen → `from`/`to`/`trig` je + 25 in der Datei, `git diff` zeigt nur diese Zeile; mit Alt → + 23.
  - Nicht anfassen: `shapes.ts`-Regeln (bei Bedarf Fehler melden statt ändern), Spiel-Code.

  - Notiz: ein Lauf von `test:werkstatt` hing direkt danach (vermutlich noch laufender Server des Subagents); Wiederholung grün in 14 s.

- [x] **T6: Panel zum Bearbeiten der Werte**
  - Modell: sonnet
  - Dateien: neu `src/werkstatt/editor/panel.ts`; geändert `src/werkstatt/editor/index.ts`
  - Schritte:
    1. DOM-Panel rechts (`position: fixed; right: 0; top: 50px; width: 240px; max-height: 80vh; overflow: auto; z-index: 1000; font: 12px monospace; background: rgba(0,0,0,.8); color: #fff; padding: 6px`), Klasse `gurke-werkstatt`, nur im Bearbeiten-Modus sichtbar.
    2. Mit Auswahl: Überschrift `<listKey>[<index>]`, je Feld aus `LIST_FIELDS[listKey]` (bzw. `OBJECT_KEYS.door` ohne `hops`) ein `input` (Zahlenfelder `type="text"` mit Zahl, damit leer möglich ist); `kind` als `select` aus `KIND_VALUES` (plus leer bei optionalem Feld), `dir` mit `datalist` aus `DIR_VALUES`. Ohne Auswahl: Einzelwerte des Levels aus `SCALARS` (vorhandene Werte und leere Felder für fehlende).
    3. Übernehmen bei `change` (Enter oder Feld verlassen): Zahlfelder → `Number`, ungültige Zahl → Meldung, kein Speichern; leeres optionales Feld → `delete`-Op; leeres Pflichtfeld → Meldung; sonst `set`-Op. `checkOps`, speichern.
    4. Panel nach Live-Neuladen und nach Auswahlwechsel neu aufbauen; Eingaben im Panel lösen keine Spiel-/Werkstatt-Tasten aus.
  - Prüfung: globaler Prüfbefehl grün; von Hand (Datei sichern/wiederherstellen): Gegner in 2-3 wählen, `speed` auf `0.9` → Datei; `kind` auf `knoblauch` → Datei; `speed` auf `abc` → Meldung, Datei unverändert.
  - Nicht anfassen: Spiel-Code, `tools/level-edit/`.

  - Notiz: Subagent ergänzte in `src/werkstatt/index.ts`, dass Tasten in Eingabefeldern nicht als Werkstatt-Tasten zählen. Handprüfung (speed 0.9, kind knoblauch, abc abgelehnt, Undo bytegleich) vom Orchestrator gemacht.

- [x] **T7: Palette zum Hinzufügen**
  - Modell: sonnet
  - Dateien: `src/werkstatt/editor/panel.ts`, `src/werkstatt/editor/index.ts`
  - Schritte:
    1. Im Panel unter den Werten: Abschnitt „Hinzufügen“ mit einem Knopf je Schlüssel aus `LIST_FIELDS` (Beschriftung = Schlüssel).
    2. Klick auf einen Knopf → Platzieren-Modus (Leiste zeigt „Klick setzt <listKey>, Esc bricht ab“); nächster Klick ins Bild → `insert` von `defaultEntry(listKey, x, y)` am Ende der Liste; danach ist der neue Eintrag gewählt.
  - Prüfung: globaler Prüfbefehl grün; von Hand (Datei sichern/wiederherstellen): in 2-3 eine Säge setzen → neuer Eintrag in `saws`, Kommentar über `saws` bleibt; Strg+Z → Datei bytegleich.
  - Nicht anfassen: Spiel-Code.

  - Notiz: Handprüfung vom Orchestrator (Säge in 2-3 gesetzt, Kommentar bleibt, Undo bytegleich).

- [x] **T8: Ende-zu-Ende-Tests des Editors**
  - Modell: sonnet
  - Dateien: neu `test/werkstatt/editor.spec.mjs`
  - Schritte: Jede Prüfung sichert die betroffene Level-Datei vorher und stellt sie in `finally` wieder her; nach dem Test `git status --short src/levels` leer.
    1. Ziehen: 2-3, `E`, Stampfer per Maus um 23 px ziehen → Datei-Werte + 25; mit Alt → + 23; `git diff`-artiger Zeilenvergleich: genau eine Zeile geändert.
    2. Hinzufügen und Löschen: Säge aus der Palette setzen → `saws` hat einen Eintrag mehr; Stachel löschen → einer weniger; Kommentare in der Datei unverändert vorhanden.
    3. Undo/Redo: nach einer Änderung `Strg+Z` (bzw. `Meta+Z` auf macOS: im Test `ControlOrMeta+z`) → Datei bytegleich wie vorher; `ControlOrMeta+Shift+z` → wieder geändert.
    4. Ungültiger Wert im Panel (`speed` = `abc`) → Meldung in der Leiste, Datei unverändert.
    5. Alle Level: für alle 33 IDs `?werkstatt=<id>` öffnen, `E` drücken, für jeden vorhandenen Listen-Eintrag-Typ den ersten Eintrag per `page.evaluate` auswählen (Test-Hilfe `__werkstatt.editor.select(listKey, index)` in `editor/index.ts` ergänzen) → keine Seitenfehler, Panel zeigt den Eintrag.
  - Prüfung: `npm run test:werkstatt` grün (zweimal hintereinander, um Reste auszuschließen); globaler Prüfbefehl grün.
  - Nicht anfassen: Spiel-Code.

  - Notiz: Orchestrator ersetzte die fest eingetragenen Listen-Schlüssel durch `Object.keys(LIST_FIELDS)` und entfernte einen ungenutzten Import.

- [x] **T9: Abnahme und Doku** (Orchestrator)
  - Modell: opus
  - Dateien: `README.md` (Abschnitt „Level-Werkstatt“ um den Editor ergänzen: Modus `E`, Griffe, Panel, Palette, Tasten, Undo, Grenzen), Plan abhaken
  - Schritte: von Hand ein Stück Level umbauen (Ziehen, Panel, Palette, Undo) und die Datei-Diffs ansehen; `/code-review high` über die Editor-Commits; Übergabe an Michael.
  - Prüfung: globaler Prüfbefehl grün.
  - Notiz: Handabnahme in 1-2 (Tipp im Panel, Checkpoint aus der Palette: Diff genau zwei Zeilen). `/code-review high e97e338..HEAD` fand 9 Fehler, alle behoben: bloßes Anklicken speicherte gerundete Werte; Flammen-Startwert `on` war Frames statt Anteil; schnelle Folge-Änderungen rechneten mit alten Indizes (jetzt gesperrt bis zum Neuladen, mit Meldung); Panel im Bonus-Level nicht aktualisiert; `name` ließ sich löschen; Auswahl nach Kopieren/Platzieren vor Erfolg gesetzt; `door.cp` als Zahl statt Liste; Bahn-Griff mit fehlendem `ax`/`ay` ergab NaN; Auswahl nach Undo/Redo zeigte auf anderes Objekt. Neue Tests: Anklicken speichert nichts (Gegenprobe ohne Fix rot), Bahn-Griff, Flammen-Startwert, Level ohne Namen.
