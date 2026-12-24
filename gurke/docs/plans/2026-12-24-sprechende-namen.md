# Plan: Sprechende Namen (Phase 1b)

Spec: ../specs/2026-12-24-sprechende-namen.md
Prüfbefehl (global): `cd gurke && npm test && npm run typecheck && npm run format:check && npm run importmap:check`

## Kontext für alle Aufgaben

- Branch `gurke-refactor`. Spiel unter `gurke/`, ES-Module unter `gurke/src/` mit `// @ts-check`, kein Build. Befehle in `gurke/`: `npm test` (Golden- und Smoke-Test, ~15 s), `npm run typecheck`, `npm run format`, `npm run importmap` (nach neuen/umbenannten Dateien).
- **Namenstabelle:** `gurke/tools/rename/names.json` ist die einzige Quelle für neue Namen. `types.<Typ>` = Feld alt → neu (nicht gelistete Felder bleiben), `fieldTypes` = welches Feld welchen Typ hat, `symbols` = Modul-Symbole und Parameter. Keine Namen selbst erfinden; fehlt ein Name, anhalten und melden.
- **Typen:** `gurke/src/types.d.ts` deklariert globale Interfaces (`Game`, `Player`, `Boss` …) für JSDoc (`/** @param {Game} S */`). Kein Import nötig.
- **Werkzeuge** (`gurke/tools/rename/`): `rename.mjs` benennt per TypeScript-Sprachdienst um (wie „Rename Symbol“), `verify-golden.mjs` beweist, dass neue Golden-Dateien gleich den alten bis auf die Umbenennung sind, `untyped.mjs` listet Zugriffe auf Felder aus der Tabelle, deren Objekt den Typ `any` hat.
- **Golden-Dateien:** Nur in Umbenennungsaufgaben und nur so: `npm run test:update`, dann `npm run rename:verify -- --types <Typen der Aufgabe, mit Komma>` (muss „33/33 gleich bis auf Umbenennung, Bilder unverändert“ melden). Sonst `test/` nie ändern.
- Keine Laufzeitänderung außer Namen. Reihenfolge von `Math.random` bleibt. Kommentare deutsch, neue Bezeichner englisch, camelCase.
- `window.play`, `window.levelByN`, `window.keys`, `window.__game` behalten ihre Namen. Felder von `keys` (`L`, `R`, `J`, `F`) bleiben.
- Nicht committen (macht der Orchestrator). Bericht: geänderte Dateien, Ausgabe der Prüfungen, Zweifel.

- [x] **T1: Werkzeuge (Orchestrator)**
  - Modell: opus
  - Dateien: neu `gurke/tools/rename/rename.mjs`, `verify-golden.mjs`, `untyped.mjs`; `gurke/package.json` (Skripte `rename`, `rename:verify`, `rename:untyped`); `gurke/.github`-Deploy-Ausschluss gilt schon für `tools/`.
  - Schritte:
    1. `rename.mjs --type <Typ>`: für jedes Feld aus `types.<Typ>` die Deklaration im Interface `<Typ>` in `src/types.d.ts` suchen, `findRenameLocations` (mit Präfix/Suffix für Kurzschreibweise `{ x }`) aufrufen, alle Stellen in `src/` ersetzen. Kollisionen (z. B. `Game.pickles` → `picklesCollected` und `PK` → `pickles`) in zwei Durchgängen über Zwischennamen. Danach `npm run format`.
    2. `rename.mjs --type Game` benennt zusätzlich die `debug`-Getter in `src/engine/index.js` sowie in `test/harness/run.mjs` die `KEYS`-Strings und `d.<alt>`-Zugriffe um.
    3. `rename.mjs --symbols <gruppe>`: Modul-Symbole bzw. Parameter aus `symbols` über ihre Deklarationen umbenennen.
    4. `verify-golden.mjs [ref]`: alte JSONs aus `git show <ref>:gurke/test/golden/…` (Standard `HEAD`), Schlüssel per Tabelle umschreiben (Typen über `fieldTypes`; verschachtelte Objekte ohne bekannten Typ über den Typ mit der größten Übereinstimmung der alten Feldnamen), dann exakt gegen die neuen vergleichen. PNGs: `git diff --quiet -- test/golden/screens`.
    5. `untyped.mjs`: listet `datei:zeile feld`, wo ein Feld aus `types` auf einem `any`-Objekt gelesen wird.
  - Prüfung: Trockenlauf mit `--type Knockout` auf einer Wegwerf-Kopie: Typecheck grün, `verify-golden` meldet gleich; danach verworfen.
  - Nicht anfassen: `src/`.
  - Notiz: Kollisionen brauchen keine Zwischennamen: alle Stellen werden auf einem Stand berechnet und gemeinsam ersetzt. `verify-golden` bekam `--types <Typen der Aufgabe>` (sonst gilt die ganze Tabelle) und erkennt verschachtelte Objekte nur, wenn **alle** ihre Felder im Interface aus `src/types.d.ts` stehen (Abgleich über ein einziges Feld wie `t` hatte `CR[].after` fälschlich als Knockout erkannt). Trockenlauf mit `Knockout` und `Game.megaT` (Getter, Harness, Golden) in Wegwerf-Kopie grün.

- [x] **T2: Typen anlegen (alte Namen)**
  - Modell: sonnet
  - Dateien: neu `gurke/src/types.d.ts`; `gurke/src/engine/types.js` löschen; alle `import("./types.js").State`/`State`-Verweise auf `Game` umstellen; `gurke/jsconfig.json` (nur falls nötig).
  - Schritte: Je Typ aus `names.json` (`types` und `fieldTypes`, dazu `Tree`, `Jar`, `Tower`, `Obstacle`, `Level` (Felder aus `src/levels/schema.js`), `Theme`) ein globales Interface mit **allen** heute benutzten Feldern unter **alten** Namen. Felder finden: Objekt-Literale in `src/engine/load.js` und den `push`-Stellen, `grep -rhoE "\bS\.P\.[A-Za-z_]+" src` usw.; Boss: alle `b.<feld>` in `src/engine/boss/`, `bazooka.js`, `fx.js`, `death.js` (Felder, die nur manche Bosse haben, optional). Typen genau (`number`, `boolean`, `string`, Interfaces, Unions wie `Board | Tank | MovingPlatform` für `Player.on`); `any` nur mit Kommentar warum. `Game` ersetzt `State` (alle 91 Felder).
  - Prüfung: global grün.
  - Nicht anfassen: Laufzeitcode.
  - Notiz: Sonnet fand die Felder über eine annotierte Wegwerf-Kopie (Typfehler auswerten), gut. `BossType.gnd` stand irrtümlich in names.json (gehört nur zu `Projectile`), vom Orchestrator entfernt. `GameApi.debug` ist noch `any`.

- [x] **T3: Engine-Funktionen typisieren**
  - Modell: sonnet
  - Dateien: alle `gurke/src/engine/**/*.js`, `gurke/src/types.d.ts`
  - Schritte: Jede Funktion mit erstem Parameter `S` bekommt `@param {Game} S` (vorhandenes JSDoc ergänzen). Boss-Methoden (`init`, `upd`, `draw`, `hitBy`, `weak`, `deadFx`) und Funktionen mit Boss-Parameter `b` bekommen `@param {Boss} b`; `BOSS`-Einträge `@type {BossType}`. Andere Parameter, die Laufzeitobjekte sind (`p` Geschoss, `f` Boden …), ebenso. Neue Typfehler nur durch Ergänzen/Korrigieren von `types.d.ts` oder JSDoc-Casts beheben, nie durch Code-Änderung.
  - Prüfung: global grün; `npm run rename:untyped` meldet „0 ungetypte Stellen“ (sonst weiter typisieren). Heute sind es über 100, v. a. Boss-Parameter `b`, Effekt-Objekte in `fx.js` und Objekt-Literale ohne Kontexttyp (z. B. `S.PT.push({...})` braucht typisiertes `S.PT`).
  - Nicht anfassen: Laufzeitcode, `test/`.
  - Zuschnitt (vom Orchestrator nach T2 ergänzt, Ausgangsstand 4580 Stellen): in drei Durchgängen, je ein Subagent, Zwischenstand jeweils global grün und committet.
    - [x] T3a (4580 → 427 Stellen): alle `S`-Parameter in `src/engine/**` (Skript erlaubt, nur JSDoc einfügen) und die Kern-Dateien `index.js`, `load.js`, `util.js`, `fx.js`, `death.js`, `tires.js`, `themes.js`, `bazooka.js`, `draw/index.js`; `GameApi.debug` bekommt ein Interface `GameDebug` mit den Gettern, `G` in `src/app/game.js` den Typ `GameApi`.
    - [x] T3b (427 → 16): `src/engine/boss/**`.
    - [x] T3c (16 → 0): `src/engine/modes/**` und `src/engine/draw/**`; danach muss `rename:untyped` 0 melden.
    - [x] T3d (nach T6-Fehlversuch ergänzt): `untyped.mjs` prüft jetzt per „Gehe zur Definition“, dass jedes Feld in Objekt-Literalen eine Typ-Deklaration hat; 21 Lücken (Literale in `.map(...)`-Callbacks in `load.js`, `index.js`, `modes/run.js`, die Standardwerte in `proj()`/`boss/common.js`) per JSDoc-Cast schließen, bis 0.

- [x] **T4: `Game` umbenennen**
  - Modell: haiku
  - Schritte: `cd gurke && npm run rename -- --type Game`, `npm run typecheck`, `npm run test:update`, `npm run rename:verify -- --types Game`, `npm test`.
  - Prüfung: verify meldet 33/33 gleich, Bilder unverändert; global grün.
  - Nicht anfassen: alles, was das Werkzeug nicht ändert. Schlägt etwas fehl: nicht von Hand nachbessern, anhalten und berichten.
  - Notiz: 1. Versuch (haiku) korrekt angehalten: `{ cv, L, ui }` war über `unknown` gecastet (kein Kontexttyp, Kurzschreibweise nicht umbenannt) und `GameDebug` war ein `Pick<Game, "P" | …>` (String-Literale werden nicht umbenannt). Orchestrator: Cast über `Partial<Game>`, `GameDebug` mit expliziten Feldern, `untyped.mjs` meldet auch Literale mit Kontexttyp `unknown`. Kein Modellfehler.

- [x] **T5: `Player`, `Car`, `CheckpointState`, `Door` umbenennen**
  - Modell: haiku
  - Schritte: wie T4, nacheinander `--type Player`, `--type Car`, `--type CheckpointState`, `--type Door`; nach jedem Typ `npm run typecheck`. Danach einmal `test:update`, `npm run rename:verify -- --types Player,Car,CheckpointState,Door`, `npm test`.
  - Prüfung: wie T4.

- [x] **T6: `Boss`, `BossType`, `Projectile` umbenennen**
  - Modell: haiku
  - Schritte und Prüfung: wie T5 mit diesen drei Typen; `npm run rename:verify -- --types Boss,BossType,Projectile`.

  - Notiz: 1. Versuch (haiku) korrekt angehalten: verify fand `projectiles[].g: nur neu` und 3 geänderte Bilder. Ursache: Standardwerte in `Object.assign({ g: 0, rot: 0, … }, o)` hatten keinen deklarierten Typ, Werkzeug und `untyped` sahen sie nicht. Lücke im Werkzeug, kein Modellfehler; siehe T3d.
- [x] **T7: Fallen, Gegner und Dinge umbenennen**
  - Modell: haiku
  - Schritte und Prüfung: wie T5 mit `Bird`, `Board`, `Checkpoint`, `Crusher`, `Dropper`, `Floor`, `Flame`, `Foe`, `MovingPlatform`, `Saw`, `Spike`, `Tank`, `Thrower`, `Tire`, `Trampoline`, `Apple`, `Pickup`; `rename:verify -- --types` mit genau dieser Liste (Komma, ohne Leerzeichen).

  - Notiz: 1. Versuch (haiku) korrekt beim Typecheck nach `Flame` angehalten: `untyped` wertete bei Kurzschreibweise `{ per }` die lokale Variable als Deklaration. Jetzt zählen nur Feld-Deklarationen; 2 Literale (`flames`, `towers` in `load.js`) vom Orchestrator gecastet. Kein Modellfehler.
- [x] **T8: Effekte umbenennen**
  - Modell: haiku
  - Schritte und Prüfung: wie T5 mit `Knockout`, `Particle`, `FloatText`, `Ring`, `Rocket`, `ScreenSplat`, `Splat`, `Star`, `Decoration`, `Confetto`, `BazookaPickup`; `rename:verify -- --types` mit genau dieser Liste (Komma, ohne Leerzeichen).

- [x] **T9: Parameter und Modul-Symbole umbenennen**
  - Modell: sonnet
  - Schritte: `npm run rename -- --symbols params`, `--symbols bossParam`, `--symbols engine`, `--symbols app`, `--symbols audio`; nach jeder Gruppe `npm run typecheck` und `npm test`. Golden-Dateien ändern sich hier nicht (sonst anhalten). Kommentare, die alte Namen erwähnen (`S.P`, `BS`, `VW` …), auf neue Namen anpassen (`grep -rnE "\b(S|P|BS|VW)\." src` in Kommentaren).
  - Prüfung: global grün; `grep -rnwE "S|BS|VW|SPD|JV|AU" src --include=*.js` zeigt nur Treffer in Strings/Daten.

  - Notiz: sonnet ohne Probleme. Orchestrator entfernte 15 verirrte `/** @param {Game} S */`-Zeilen vor `spawnProjectile(...)`-Aufrufen (Rest des Annotations-Skripts aus T3a). Echter Browserlauf (Titel, 4 Level, Pause, Abschluss) ohne Fehler.
- [x] **T10: Regeln prüfbar machen, Doku**
  - Modell: sonnet
  - Dateien: neu `gurke/tools/rename/check-names.mjs`, `package.json` (Skript `names:check`), `gurke/README.md` (Abschnitt 3 und Namensregeln), `gurke/CLAUDE.md`, `gurke/docs/WORKFLOW.md` (Prüfbefehl ergänzen)
  - Vorab (vom Orchestrator ergänzt, Felder fehlten in der Tabelle): `npm run rename -- --type Foe`, `--type Solid` und `--type Boss` (`Boss.ty` → `targetY`, `Foe.yy` → `hoverY`, `Solid.f/b/mp/tank` → `floor/platform/oneWay/isTank`), danach `npm run typecheck`, `npm run test:update`, `npm run rename:verify -- --types Foe,Solid,Boss` (33/33), `npm test`.
  - Schritte: `check-names.mjs` liest `src/types.d.ts` und meldet jedes Feld unter 3 Zeichen, das nicht in `keepShort.fields` steht (ausgenommen Interfaces `Level*` = Level-Datenformat, bleibt laut Spec, und `Keys`), jedes `any` ohne Kommentar in derselben Zeile, und jede exportierte Funktion/Konstante in GROSSBUCHSTABEN außer echten Konstantentabellen (keine übrig nach T9). README Abschnitt 3: Zustand `game` und wichtigste Felder; Namensregeln (englisch, camelCase, erlaubte Kürzel, Typen in `src/types.d.ts`). `CLAUDE.md`: Regel „neue Felder zuerst in `src/types.d.ts`, sprechende englische Namen“.
  - Prüfung: `npm run names:check` ohne Befund; global grün.

  - Notiz: 1. Anlauf stoppte, weil `rename.mjs` bei teilweise umbenannten Typen abbrach (jetzt: schon umbenannte Felder überspringen). `names:check` fand `powers.dj`: Orchestrator legte Interface `Powers` an, benannte zu `doubleJump` um; das `ui`-Literal in `app/game.js` hatte keinen Kontexttyp (Golden schlug an, 42/66), daher `runLevel` typisiert und `untyped.mjs` prüft nun auch Literale in `src/app/` mit Kontexttyp aus `types.d.ts`.
- [x] **T11: Abnahme (Orchestrator)**
  - Modell: opus
  - Schritte: alle Prüfungen; `git diff <Stand vor T4> -- gurke/test/golden/screens` leer; `/code-review high`; danach weiter mit T25 des Umbau-Plans (Handtest durch Michael, erst nach Zustimmung `npm run bump` → 1.78 und Merge).
  - Notiz: Golden-Beweis über die ganze Umbenennung (`verify-golden.mjs f23d436`, alle Typen) 33/33, Bilder unverändert; alle Prüfungen grün. `/code-review high`: ein Befund (Testserver lauschte auf allen Schnittstellen), behoben. Offen: T25 des Umbau-Plans (Handtest durch Michael, dann `npm run bump` → 1.78 und Merge).
