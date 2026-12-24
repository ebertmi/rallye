# Plan: Phaser für alle Welten

Spec: ../specs/2026-12-24-phaser-alle-welten.md
Prüfbefehl (global): `cd gurke && npm test && npm run typecheck && npm run format:check && npm run names:check && git diff --exit-code main -- 'test/golden/*.json'`

Hinweis (2026-12-24, nach T18): Auf Michaels Wunsch gewollte Verhaltensänderung „Gegner laufen nicht mehr durch Stampfer“ – ändert `test/golden/level-07.json`. Ab dann gilt für den Zustand: unverändert gegenüber diesem Commit statt gegenüber `main`.

## Kontext für alle Aufgaben

- Branch `gurke-phaser`; nicht nach `main` mergen, keine Version erhöhen, nicht pushen. Spiel unter `gurke/`.
- Logik/Physik bleiben unverändert; `game` (Typen in `src/types.d.ts`) ist die einzige Quelle, Phaser liest nur.
- `npm test` = Golden-Test (Zustand + 3 Bilder je Level), Smoke-Test und **Gleichheitstest** (`test/parity.spec.mjs`): Level mit Phaser-Ansichten werden an ~25 Stellen (alle 50 Frames, nach erzwungenem Tod bei Frame 600) einmal über die Ansichten und einmal nur mit dem alten Zeichencode gezeichnet und verglichen (weichgezeichnet, 1 px Versatz erlaubt, Gurke ausgenommen; Grenzen 1 % Bild / 25 % je 16 × 16-Feld). Abweichende Bildpaare in `test-results/parity/`. Grenzen nicht lockern; bei Fehlschlag die Ansicht korrigieren.
- Zustand `test/golden/*.json` ändert sich nie. Bilder nur per `npm run test:update` und nur für Level, die die Aufgabe freischaltet.
- Ansichten: `src/phaser/views/<name>.ts`, `create…View(scene, game): View { sync, destroy }`, in `factories` (`src/phaser/views/index.ts`) eintragen; die Schicht überspringt übernommene Teile per `game.nativeViews.has(name)`. Ein Level nutzt die Ansichten erst, wenn `nativeViewGaps(game)` leer ist: jede Aufgabe entfernt dort die Lücke, die sie schließt. Lücken je Level: `window.__logViews = 1` → Konsole beim Levelstart.
- Texturen über `makeTexture` (`src/phaser/textures.ts`); Zeichenfunktionen, die nur `game.ctx` nutzen, mit Ersatz-Objekt `{ ctx } as Game` aufrufen statt kopieren. Bewegtes, das sich jedes Bild verformt, als `Graphics` mit Kommentar `/* bewusst pro Frame */`. Farben über `Phaser.Display.Color.ValueToColor` (CSS-Strings sind gemischt: `#rgb`, `#rrggbb`, `rgba(…)`), Deckkraft der Farbe mitnehmen.
- Vorher prüfen, ob der betroffene Zeichencode Zustand ändert (Zuweisungen an `game.…` oder Objekte); falls ja, wie `advanceRunPhase` herauslösen.
- Tiefen = Zeichenreihenfolge in `draw()` / `drawThings` (`src/engine/draw/index.ts`, `things.ts`). Vergeben bzw. festgelegt: Hintergrund −10 … −8; `ground` −7.9; `signs` −7.8; Wasser −7.75; `trees` −7.7; Sägen −7.69; Bretter −7.68; Panzer −7.67; `platforms` −7.6 (auch bröckelnde); Flammen −7.58; Werfer −7.57; `foes` −7.5; rote Stacheln −7.498; Schwerkraft-Pads −7.497; Decke −7.496; `crushers` −7.49; `checkpoints` −7.48; `spikes` −7.47; `door` −7.46; `pickles` −7.45; Trampoline −7.44; K.O.-Strahlen −7.0; `boss` −6.99; `splats` −6.98; `jar` −6.97/−6.96; `projectiles` −6.95; Reifen −6.9; `player` −6.0; `effects` −5.0 … −4.97; Schicht (HUD) 10. Ein Ort für etwas Neues: zwischen den Nachbarn in der Zeichenreihenfolge.

- [x] **T1: Gleichheitstest** (Orchestrator)
  - `debug.drawLayerOnly`, `debug.nativeViewCount`, `debug.viewWidth`; `PARITY`-Modus in `test/harness/run.mjs`; `test/parity.spec.mjs`.
  - Kalibriert an Welt 1: Rauschen ohne Gurke ≤ 15 % je Feld. Gegenprobe: unsichtbare Baumkronen → 100 %, unsichtbare Äpfel (6 px) → 26–38 % → erkannt.
  - Notiz: Erste Gegenprobe mit Sammel-Gurken war ungültig (gibt es nur in Welt 5).
- [x] **T2a: Ruhende Hintergründe** (`trees`, `city`, `sea`, `dunes`) und Freischalten nach Lücken
  - Modell: sonnet
  - Dateien: `src/engine/draw/background.ts`, `src/phaser/views/background.ts`, `src/phaser/views/index.ts`, Bilder der freigeschalteten Level
  - Schritte:
    1. `background.ts`: den Rumpf des `switch (game.theme.deco)` in `drawBG` in eine exportierte Funktion `paintDecoration(ctx, deco, decoration, index, layer, x, base, frame, theme)` herausziehen (reines Verschieben, gleiche Reihenfolge der Zeichenbefehle; `game.ctx` → `ctx`, `game.frame` → `frame`, `game.theme` → `theme`). `drawBG` ruft sie mit denselben Werten. Bilder aller Level mit Leinwand-Schicht bleiben bytegleich (Prüfung unten).
    2. `views/index.ts`: in `nativeViewGaps` eine Lücke `"deco:" + game.theme.deco`, wenn die Art nicht in `supportedDecos` steht (neue Konstante, zunächst `hills`, `trees`, `city`, `sea`, `dunes`); in `usesNativeViews` die Regel „ID beginnt mit `1-`“ entfernen (nur noch: keine Lücken).
    3. `views/background.ts`: statt nur Hügel je Deko-Element eine Textur über `makeTexture`, die `paintDecoration` mit lokalem Ursprung aufruft (`x` = linker Rand der Textur plus Abstand, `base` = Unterkante der Textur): Ausmaß je Art aus dem Malcode ablesen (Breite/Höhe großzügig mit Rand, max. 2048 Gerätepixel). Texturschlüssel enthält Art, Index und Farben (die Stadt-Fenster hängen vom Index ab). Position pro Bild wie bisher bei den Hügeln (Parallaxe, auf Gerätepixel gerundet, plus Wackeln). Ebenen-Tiefen wie bisher (`depth + 1 + layer`).
    4. Himmels-Zusätze vor den Deko-Elementen (Tiefe `depth + 0.5`): `dunes` Sonne mit Streifen (fester Ort 300/120), `city` und `sea` rosa Halbkreis (200/170) – je eine Textur, mit Wackeln verschoben, `scrollFactor` 0. Die `village`-Zusätze gehören zu T2b.
    5. Sterne wie bisher (nicht bei `clouds`).
  - Prüfung: (a) Nach Schritt 1 allein: `npm test` grün ohne Bildänderung (`git status --short test/golden` leer). (b) Nach allem: `npm test` zunächst; `window.__logViews`-Liste (Skript `/private/tmp/claude-501/s/975239753964/scratchpad/t13b/logviews.mjs`, Server auf Port 4396 starten und danach beenden) → welche Level jetzt `[]` haben (erwartet 2-1, 2-2, 2-3, 5-2 zusätzlich zu Welt 1); dann `npm run test:update`; `git status --short test/golden` zeigt nur Bilder dieser Level; Gleichheitstest (`npx playwright test test/parity.spec.mjs`) grün für alle freigeschalteten Level. Schlägt der Gleichheitstest fehl: Bildpaare in `test-results/parity/` ansehen; liegt es an einem Inhalt, den keine Ansicht abdeckt, diesen als Lücke in `nativeViewGaps` eintragen (nicht die Grenzen ändern) und im Bericht nennen.
  - Nicht anfassen: Logik, `src/levels`, `test/` außer Bildern freigeschalteter Level.

  - Notiz: freigeschaltet 2-1, 2-2, 2-3, 5-2 (Bilder angesehen, gleichwertig; Übersicht `/private/tmp/claude-501/s/975239753964/scratchpad/t2a/vergleich.png`). Welt-1-Bilder mit geändert (Hügel jetzt über `paintDecoration`, ≤ 326 Kantenpixel). Regel „nur `1-`“ entfällt: Level mit `[]` laufen über Phaser.

- [x] **T2b: Bewegte Hintergründe** (`clouds`, `factory`, `village`, `fire`)
  - Modell: sonnet
  - Dateien: `src/engine/draw/background.ts`, `src/phaser/views/background.ts`, `src/phaser/views/index.ts`, Bilder der freigeschalteten Level
  - Schritte:
    1. `paintDecoration` (aus T2a, `src/engine/draw/background.ts`) bekommt einen letzten Parameter `withMotion = true`. Bei `false` lässt sie die bewegten Teile weg: `factory` den Rauch (der `rgba(200,200,220,.25)`-Kreis; Fenster bleiben), `village` die drei Windrad-Flügel (Mast bleibt), `fire` zeichnet gar nichts. `drawBG` ruft weiter ohne den Parameter → Bilder der Schicht-Level bytegleich.
    2. `views/background.ts`: Texturen je Element mit `withMotion = false`. `clouds`: Wolken-Textur in Weiß, Deckkraft per `setAlpha(layer ? 0.9 : 0.6)`; Sterne bei `clouds` wie bisher aus. Bewegtes pro Bild in einem `Graphics` je Ebene (Tiefe wie die Ebene, Kommentar `/* bewusst pro Frame */`), gleiche Formeln wie im Malcode: Rauch (`fillCircle`), Feuer (Zunge: die Kurve als Polygon aus ~12 Punkten der quadratischen Bézierkurve, `fillPoints`, Deckkraft `0.25 + 0.15 * sin(frame * 0.1 + index)`). Windrad-Flügel: eine Textur mit den drei Flügeln um den Nabenpunkt, `setRotation(frame * 0.01 + index + 2.094)` (die erste `rotate(2.094)` steckt im Malcode vor dem ersten Flügel), Ursprung an der Nabe.
    3. `village`-Himmel vor den Elementen (Tiefe `depth + 0.5`): Mond (zwei Kreise, Deckkraft 0.85 und 0.25, Ort `round(viewWidth * 0.72)`/150) als Textur; sieben Hügel-Ellipsen (`#4a3a7a`, Parallaxe `cs * 0.08`, Formel aus `drawBG`) je als Textur mit Position pro Bild.
    4. `supportedDecos` um die vier Arten erweitern.
  - Prüfung: wie T2a (a) nach Schritt 1 allein keine Bildänderung, (b) danach `__logViews`-Liste (erwartet zusätzlich 6-2), `npm run test:update`, nur Bilder freigeschalteter Level geändert, Gleichheitstest grün. Zusätzlich, weil Fabrik/Dorf/Feuer noch in keinem freigeschalteten Level vorkommen: ein Skript unter dem Scratchpad, das für je ein Level jeder dieser Arten (Welt 7, 8, Bonus ★ = Level 33) vorübergehend `nativeViewGaps` umgeht (z. B. `window.__forceViews = 1`, nur im Skript-Lauf, nicht committen) und ein Bildpaar Ansichten/Schicht für Frame 1 und 200 speichert; Paare selbst ansehen, im Bericht beschreiben. Den Umgehungs-Schalter danach wieder entfernen.
  - Nicht anfassen: Logik, `src/levels`, `test/` außer Bildern freigeschalteter Level.

  - Notiz: freigeschaltet 6-2 (Bilder gleich). Fabrik/Dorf/Feuer per vorübergehend erzwungenen Ansichten verglichen (`/private/tmp/claude-501/s/975239753964/scratchpad/t2b-cmp.png`): Hintergründe stimmen. Bewusste Abweichung: Fabrikrauch liegt als ein `Graphics` je Ebene über allen Elementen der Ebene statt direkt nach seinem Schornstein (25 % Deckkraft, kaum sichtbar).

- [x] **T3: Rote Stacheln, Schwerkraft-Pads, Decke** (`rspikes`, `gpads`, `rpads`, `gpad`, `ceil`)
  - Modell: sonnet
  - Dateien: neu `src/phaser/views/hazards.ts`, `src/phaser/views/index.ts`, `src/engine/draw/things.ts` (nur Abfragen `nativeViews.has("hazards")`), Bilder der freigeschalteten Level
  - Schritte: Eine Ansicht `hazards` mit drei Teilen in der Reihenfolge des Malcodes in `drawThings` (nach den Gegnern):
    1. Rote Stacheln (`level.rspikes`, Tiefe −7.498): je Abschnitt ein `TileSprite` aus einer 8 × 10-Kachel (Dreieck wie im Malcode, Farbe `#e8e8ff`, Spitze nach unten bei y 40 → 50); Breite so, dass genau die Zacken `x = a; x < b - 1; x += 8` entstehen.
    2. Schwerkraft-Pads (`level.gpad`, `level.gpads` nach oben, `level.rpads` an der Decke, Tiefe −7.497): ein `Graphics`, pro Bild neu (`/* bewusst pro Frame */`): Farbe hängt von `game.gravityDir` ab, Spitze wippt mit `sin(frame * 0.15)`; Formeln aus `pad` im Malcode (Dreieck als `fillTriangle`).
    3. Decke (`level.ceil`, Tiefe −7.496): dunkles Band `#3a2a5a` von y 0 bis `ceil - 14` und Zacken (10 px, `#e8e8ff`) als `TileSprite` über die ganze Levelbreite (`game.levelWidth` plus Bildbreite), Zacken an Vielfachen von 10 wie im Malcode.
    Danach die Lücken `rspikes`, `gpads`, `rpads`, `gpad`, `ceil` aus `nativeViewGaps` entfernen.
  - Prüfung: `npm test`; `__logViews` (Skript `/private/tmp/claude-501/s/975239753964/scratchpad/t13b/logviews.mjs`, Port 4396) → erwartet zusätzlich 3-3 und 7-3 leer; `npm run test:update`; nur Bilder dieser Level geändert; Gleichheitstest grün; Bilder selbst ansehen.
  - Nicht anfassen: Logik, `src/levels`, `test/` außer Bildern freigeschalteter Level.

  - Notiz: freigeschaltet 3-3, 4-3, 7-3 (4-3 brauchte Sägen und Pads). Bilder gleichwertig, auch bei umgedrehter Schwerkraft.

- [x] **T4: Sägen** (inkl. Art `fish`)
  - Modell: sonnet
  - Dateien: neu `src/phaser/views/saws.ts`, `src/phaser/views/index.ts`, `src/engine/draw/things.ts` (nur Abfrage `nativeViews.has("saws")`), Bilder der freigeschalteten Level
  - Schritte: Ansicht `saws` (Tiefe −7.69) nach dem Malcode in `drawThings` (`game.saws.forEach`): je Säge ein Bild aus einer Textur je Art und Radius (Schlüssel z. B. `saw-<radius>` / `fish-<radius>`), Ursprung in der Mitte (Textur mit Rand: Säge Radius + 1, Fisch Höhe bis `radius + 6`). Säge: `setRotation(frame * 0.25)`. Fisch: Spiegeln per `setFlipY(!up)` mit `up = cos(frame * 2π / period + phase) < 0` (im Malcode `scale(1, up ? 1 : -1)`; Achtung: Spiegeln um die Mitte = Position `w.x/w.y`). Position pro Bild `w.x * dpr`, `w.y * dpr`. Malcode als Funktion `paintSaw(ctx, saw)` in `things.ts` herausziehen (nur `ctx`-Befehle nach `translate`, ohne Drehung/Spiegelung) und von Schicht und Ansicht nutzen. Lücke `saws` aus `nativeViewGaps` entfernen.
  - Prüfung: `npm test`; `__logViews` (Skript `/private/tmp/claude-501/s/975239753964/scratchpad/t13b/logviews.mjs`, Port 4396) → erwartet zusätzlich 3-2, 7-2 leer; `npm run test:update`; nur Bilder dieser Level geändert; Gleichheitstest grün; Bilder selbst ansehen.
  - Nicht anfassen: Logik, `src/levels`, `test/` außer Bildern freigeschalteter Level.

  - Notiz: freigeschaltet 3-2, 7-2 (Bilder gleichwertig). Fisch (`fish`) noch ungeprüft: kommt erst mit 4-1 (T5) in den Gleichheitstest.

- [x] **T5: Wasser und Bretter**
  - Modell: sonnet
  - Dateien: neu `src/phaser/views/water.ts`, `src/phaser/views/boards.ts`, `src/phaser/views/index.ts`, `src/engine/draw/things.ts` (nur Abfragen), Bilder der freigeschalteten Level
  - Schritte: (1) `water` (Tiefe −7.75, nur wenn `level.water`): blaues Band `#1f6fd1` ab `floorY + 4`, 40 hoch, über die Bildbreite (mit `scrollFactor` 1 und Position pro Bild an `cameraX`, oder über die Levelbreite), Wellen als `TileSprite` mit 20-px-Kachel (Halbkreis r 6 `#7ef9ff` bei `floorY + 6`), Versatz `(frame * 0.8) % 20` über `tilePositionX` (Vorzeichen so, dass die Wellen wie im Malcode nach rechts laufen). (2) `boards` (Tiefe −7.68): je Brett eine Textur je Breite (gelbe Ellipse + rosa Streifen), Position pro Bild; Fahrtstreifen (weißes 4 × 2-Rechteck bei `b.x - 6 - frame % 4`, nur wenn `b.moving && b.x < b.toX`) als kleines Rechteck-Objekt. Lücken `water`, `boards` entfernen.
  - Prüfung: wie T3; erwartet zusätzlich 4-1 (und 4-3, falls T3 schon erledigt) leer; der Gleichheitstest prüft damit auch zum ersten Mal die Fische aus T4.
  - Nicht anfassen: Logik, `src/levels`, `test/` außer Bildern freigeschalteter Level.

  - Notiz: freigeschaltet 4-1; Fische damit erstmals im Gleichheitstest (grün). Gleichheitstest fand fehlende Fall-Äpfel (`drops`, `dropKind: "apfel"`) und Warnhinweise → Subagent hat `views/projectiles.ts` erweitert (außerhalb der Aufgabe, nötig). Orchestrator: Lücke `drops:<art>` für Fall-Arten außer `apfel` ergänzt (Topf, Becher kommen in Welt 8). Offen fürs Aufräumen: Apfel-Malcode in `views/projectiles.ts` doppelt zu `drawProj`.

- [x] **T6a: Werfer** (`throwers`; ihre Geschosse sind Würste, die zeigt `projectiles` schon)
  - Modell: sonnet
  - Dateien: neu `src/phaser/views/throwers.ts`, `src/phaser/views/index.ts`, `src/engine/draw/things.ts` (nur Abfrage `nativeViews.has("throwers")`), Bilder der freigeschalteten Level
  - Schritte: Ansicht `throwers` (Tiefe −7.57): zwei Texturen aus `drawWilli({ ctx } as Game, …, arm, 1)` (`src/engine/boss/wurst.ts`), mit und ohne erhobenen Arm (`arm` truthy/falsy; Vorbild: `src/phaser/views/boss.ts`, dort dieselbe Funktion). `drawWilli` zeichnet relativ zu (x, y) im Bereich x − 6 … x + 16, y − 34 … y: Textur 24 × 36 mit Ursprung so, dass der Punkt (x, y) des Malcodes auf `t.x/t.y` liegt. Je Werfer ein Bild; pro Bild Textur nach `t.armTimer` wählen, Position `t.x * dpr`, `t.y * dpr`. Lücke `throwers` entfernen.
  - Prüfung: `npm test`; `__logViews` → erwartet zusätzlich 6-3 leer; `npm run test:update`; nur Bilder dieses Levels geändert; Gleichheitstest grün; Bilder selbst ansehen.
  - Nicht anfassen: Logik, `src/levels`, `test/` außer Bildern freigeschalteter Level, `views/boss.ts`.

- [x] **T6b: Flammen** (`flames`)
  - Modell: sonnet
  - Dateien: neu `src/phaser/views/flames.ts`, `src/phaser/views/index.ts`, `src/engine/draw/things.ts`, `src/engine/draw/index.ts`, `src/types.d.ts`, Bilder der freigeschalteten Level
  - Hintergrund: Der Flammen-Malcode in `drawThings` (`game.flames.forEach`) würfelt pro aktiver Flamme (Zustand `flameState(game, f) === 2`) 16 Flacker-Rechtecke mit `Math.random` und legt jedes zweite Bild einen Partikel in `game.particles` an (wieder `Math.random`). Partikel sind Zustand (die Ansicht `effects` zeigt sie), und die Ansichten-Synchronisation läuft unter `withPhaserRandom` (eigener Zufall): würfeln darf die Ansicht also nicht selbst, sonst zeigen Ansicht und Schicht (Gleichheitstest setzt `Math.random` fest) Verschiedenes und die Partikel fehlen, wenn die Welt-Zeichnung übersprungen wird.
  - Schritte:
    1. In `things.ts` eine exportierte Funktion `rollFlames(game: Game): FlameFlicker[]` herausziehen: läuft über `game.flames` in derselben Reihenfolge, berechnet `st` und `y0` wie heute, und nur für `st === 2`: die 16 Rechtecke (`{ x, y, w, h, color }`, exakt dieselben Formeln und `Math.random`-Aufrufe in derselben Reihenfolge) und danach den Partikel-Push (unverändert). Rückgabe je Flamme `{ flame, state: st, y0, rects }` (für `st !== 2` mit leerem `rects`). Typ `FlameFlicker` in `src/types.d.ts`; neues Feld `Game.flameFlicker: FlameFlicker[]` (nur Anzeige, nicht im Golden-Zustand).
    2. Malcode der Schicht: `const flicker = rollFlames(game)` und dann je Eintrag Sockel (wie heute) und die fertigen `rects` zeichnen. Die Reihenfolge der `Math.random`-Aufrufe pro Bild bleibt damit gleich (alle Flammen nacheinander, je 16 × 2 Würfe, dann ggf. Partikel) – prüfen: Golden-Zustand und alle Bilder der nicht freigeschalteten Level unverändert.
    3. Bei aktiver Ansicht (`nativeViews.has("flames")`): in `src/engine/draw/index.ts` im Zweig `skipWorld` (neben `advanceRunPhase`, unabhängig vom Blinken) `game.flameFlicker = rollFlames(game)` aufrufen; im Schicht-Zweig das Ergebnis ebenfalls in `game.flameFlicker` ablegen.
    4. Ansicht `flames` (Tiefe −7.58): ein `Graphics`, pro Bild neu (`/* bewusst pro Frame */`): Sockel je Richtung und Zustand (Farben und Maße aus dem Malcode, inkl. Glühen `rgba(255,79,42,.35)` bei `up` und `st === 1`), dann die `rects` aus `game.flameFlicker`. Im Auto-Modus hängt `y0` von `trackY` ab: nur über `y0` aus `rollFlames` arbeiten.
    5. Lücke `flames` entfernen.
  - Prüfung: `npm test`; `__logViews` → erwartet zusätzlich ★ leer (7-1 und 8-2 bleiben wegen anderer Lücken); `npm run test:update`; nur Bilder dieses Levels geändert (Level 33); Gleichheitstest grün; Bilder selbst ansehen.
  - Nicht anfassen: Logik (`src/engine/modes`), `flameState`, `flameBox`, `src/levels`, `test/` außer Bildern freigeschalteter Level.

- [x] **T7: Trampoline, bröckelnde Plattformen, Reifen**
  - Modell: sonnet
  - Dateien: neu `src/phaser/views/trampolines.ts`, `src/phaser/views/tires.ts`; geändert `src/phaser/views/platforms.ts`, `src/phaser/views/index.ts`, `src/engine/draw/world.ts` (`drawTramps`), `src/engine/draw/things.ts` (Plattform-Schleife), `src/engine/tires.ts` (`drawTires`), Bilder der freigeschalteten Level
  - Schritte:
    1. Trampoline (`game.trampolines`, Ansicht `trampolines`, Tiefe −7.44): ein `Graphics` pro Bild (`/* bewusst pro Frame */`), Formeln aus `drawTramps` (Stauchung `q` aus `t.squash`, Farbwechsel `frame % 20 < 10`). `drawTramps` beginnt mit `if (game.nativeViews.has("trampolines")) return;`.
    2. Bröckelnde Plattformen (`movingPlatforms` mit `crumbles`): die vorhandene Ansicht `platforms` (Tiefe −7.6) erweitern. Bisher zeigt sie nur nicht bröckelnde; jetzt zusätzlich ein `Graphics` pro Bild für bröckelnde: Ellipse mit Stauchung `sq`, Glanz, grüner Stiel, Augen, und bei `goneTimer > 60` die 6 Bruchstücke – Formeln aus der Plattform-Schleife in `drawThings`. Dort die Abfrage auf `if (game.nativeViews.has("platforms")) return;` vereinfachen (die Ansicht zeigt jetzt alle). Achtung Reihenfolge: in der Schicht liegen bröckelnde und nicht bröckelnde in Listenreihenfolge übereinander; gleiche Tiefe −7.6 für beide reicht (überlappen nicht).
    3. Reifen (`game.tires`, Ansicht `tires`, Tiefe −6.9): je Reifen ein Bild aus einer Textur (Malcode nach `translate/rotate` aus `drawTires` als Funktion `paintTire(ctx)` in `src/engine/tires.ts` herausziehen, Schicht und Ansicht nutzen sie), Ursprung Mitte, `setRotation(t.rotation)`, Position `t.x/t.y`. Warnhinweis (`t.warnTimer > 0`): roter Kreis r 8 mit Deckkraft `0.35 + 0.45 * (frame % 8 < 4)` als `Graphics` pro Bild und „!“ als Textur (Vorbild: Warnhinweis in `src/phaser/views/projectiles.ts`), Position am Bildrand wie im Malcode (`cameraX + viewWidth - 10` bzw. `cameraX + 10`). Reifen sind pro Level dynamisch (entstehen und verschwinden): Bilder-Pool wie in `projectiles.ts`. `drawTires` beginnt mit `if (game.nativeViews.has("tires")) return;`.
    4. Lücken `trampolines`, `crumbleMovingPlatforms`, `tires` (beide Stellen: Liste und `level.tires`) entfernen.
  - Prüfung: `npm test`; `__logViews` → erwartet zusätzlich 5-3 und 8-2 leer (7-1 bleibt wegen `mode`); `npm run test:update`; nur Bilder dieser Level geändert; Gleichheitstest grün; Bilder selbst ansehen.
  - Nicht anfassen: Logik (`src/engine/modes`, Reifen-Logik in `tires.ts` außer `drawTires`/`paintTire`), `src/levels`, `test/` außer Bildern freigeschalteter Level.

  - Notiz: freigeschaltet 5-3, 8-2. Gleichheitstest fand Fehler in `views/foes.ts` (Tomatino-Auge per `flipX` statt wie im Malcode versetzt) → Subagent hat die Blickrichtung in die Textur-Phase genommen (außerhalb der Aufgabe, richtig).

- [x] **T8: Verfolger und Becher** (`chase`, `drops:becher`)
  - Modell: sonnet
  - Dateien: `src/phaser/views/index.ts`, `src/phaser/views/projectiles.ts`, `src/engine/draw/projectiles.ts`, Bilder der freigeschalteten Level
  - Hintergrund: Die Verfolger-Anzeige (roter Verlauf links und Gesicht von Koch bzw. Evelyn, `if (game.level.chase)` in `src/engine/draw/index.ts`) liegt in Bildschirm-Koordinaten nach dem HUD und wird von der Schicht immer gezeichnet, auch bei aktiven Ansichten. Die Lücke `chase` ist deshalb unnötig. 8-3 fehlt außerdem der herabfallende Becher (`dropKind: "becher"`).
  - Schritte:
    1. In `drawProj` den Malcode von `case "becher"` nach `translate(p.w / 2, p.h / 2)` und `rotate` als exportierte Funktion `paintBecher(ctx)` herausziehen; die Schicht ruft sie dort auf.
    2. Ansicht `projectiles`: Becher als Textur aus `paintBecher` (Ursprung Mitte; Textur groß genug für −8 … +10 in x und −12 … +8 in y, z. B. 24 × 24 mit Ursprung (8, 12) in Spielpunkten), Position `(p.x + p.w / 2, p.y + p.h / 2)`, `setRotation(p.rotation)`; im Bilder-Pool die Textur je Art setzen (`setTexture`), damit ein wiederverwendetes Bild die richtige Art zeigt. Den Überspringen-Zweig in `drawProj` um `becher` ergänzen.
    3. In `nativeViewGaps`: die Zeile `if (level.chase) gaps.push("chase");` entfernen und die Liste der unterstützten Fall-Arten auf `["apfel", "becher"]` erweitern.
  - Prüfung: `npm test`; `__logViews` → erwartet zusätzlich 8-3 leer; `npm run test:update`; nur Bilder dieses Levels geändert; Gleichheitstest grün; Bilder selbst ansehen (Verfolger-Gesicht links muss weiter sichtbar sein).
  - Nicht anfassen: Logik, Verfolger-Malcode in `src/engine/draw/index.ts`, `src/levels`, `test/` außer Bildern freigeschalteter Level.

- [x] **T9: Welt-Leinwand für Bosse und übrige Geschosse** (`boss:<art>` außer Wurst-Willi)
  - Modell: sonnet
  - Entscheidung (Orchestrator, 2026-12-24): statt sieben Boss-Aufgaben mit Texturen eine gemeinsame **Welt-Leinwand**: eine Canvas-Textur in Bildgröße an der richtigen Tiefe, in die der vorhandene Malcode unverändert zeichnet. Grund: die Boss-Malfunktionen (`src/engine/boss/*.ts`, `draw…`) ändern keinen Zustand und würfeln nicht, verformen sich aber fast jedes Bild (Drehen, Stauchen, Sterbe-Effekt `deadFx`); Texturen brächten wenig und kosteten 7 Aufgaben. Echte Phaser-Objekte je Boss können später einzeln folgen (Nachfolgeplan). Kosten: eine zusätzliche Textur-Übertragung pro Bild nur in Boss-Leveln → in T18 auf dem Handy-Profil messen.
  - Dateien: neu `src/phaser/views/canvas.ts`; geändert `src/phaser/views/boss.ts`, `src/phaser/views/projectiles.ts`, `src/phaser/views/index.ts`, `src/engine/draw/index.ts` (nur die Boss-Bedingung), `src/engine/draw/projectiles.ts`, Bilder der freigeschalteten Level
  - Schritte:
    1. `canvas.ts`: `createWorldCanvas(scene, game, key, depth)` → `{ paint(fn: (game) => void), destroy() }`. Eigener Canvas wie in `sizeLayer` (`src/phaser/host.ts`: `document.createElement("canvas")`, zuerst `getContext("2d")`, dann `scene.textures.addCanvas(key, canvas)`; nicht `createCanvas`, das hält den Canvas auf der CPU), Größe `viewWidth * dpr` × `viewHeight * dpr` (`viewHeight` aus `src/engine/constants.ts`; bei geänderter Bildbreite neu setzen), Bild mit `setOrigin(0, 0)`, `setScrollFactor(0)`, Tiefe `depth`. `paint(fn)`: `clearRect`, `setTransform(dpr, 0, 0, dpr, 0, 0)`, `translate(game.shakeX, game.shakeY)`, `translate(-Math.round(game.cameraX * dpr) / dpr, -Math.round(game.cameraY * dpr) / dpr)` (wie die Schicht in `draw()`), dann `game.ctx` vorübergehend auf diesen Kontext setzen, `fn(game)` aufrufen, `game.ctx` in `finally` zurücksetzen, `texture.refresh()`. Wurde im letzten und in diesem Bild nichts gezeichnet, Löschen und `refresh` überspringen (Merker). `destroy`: Bild zerstören, `scene.textures.remove(key)`.
    2. `boss.ts`: für Bosse außer `wurst` eine Welt-Leinwand (Schlüssel `boss-canvas`, Tiefe −6.99); pro Bild, wenn `game.boss && (game.boss.hp > 0 || game.boss.dead)`, `bossTypes[game.boss.kind].draw(game, game.boss)` hineinzeichnen. In `src/engine/draw/index.ts` die Boss-Bedingung auf `!game.nativeViews.has("boss")` vereinfachen (die Ansicht zeigt jetzt jeden Boss).
    3. Geschosse: in `src/engine/draw/projectiles.ts` den Körper der Schleife als exportierte Funktion `drawProjectile(game, p)` herausziehen; `drawProj(game)` = `if (game.nativeViews.has("projectiles")) return;` + Schleife. Ansicht `projectiles`: zusätzlich eine Welt-Leinwand (Schlüssel `projectiles-canvas`, Tiefe −6.951), in die pro Bild alle Geschosse gezeichnet werden, die die Ansicht nicht selbst zeigt (nicht `wurst`/`apfel`/`becher` und kein Warnhinweis), per `drawProjectile`. Reihenfolge der Würfe: `drawProj` würfelt nicht – vorher prüfen.
    4. In `nativeViewGaps` die Boss-Lücke entfernen und die Fall-Arten-Lücke (`drops:`) streichen (die Leinwand zeigt jetzt jede Art).
  - Prüfung: `npm test`; `__logViews` → erwartet zusätzlich 2-4, 3-4, 4-4, 5-4, 7-4, 8-4 leer (6-4 bleibt wegen `mode`); `npm run test:update`; nur Bilder dieser Level geändert; Gleichheitstest grün; Bilder selbst ansehen (Boss, Boss-Geschosse, Sprechblasen, Sterbe-Effekt).
  - Nicht anfassen: Logik, Boss-Malfunktionen in `src/engine/boss/`, `src/levels`, `test/` außer Bildern freigeschalteter Level.

- [x] **T10a: Auto-Strecke** (Strecke, Hindernisse, Zielflagge, Nitro-Flaschen, Stacheln im Auto-Modus)
  - Modell: sonnet
  - Dateien: neu `src/phaser/views/track.ts`; geändert `src/phaser/views/spikes.ts`, `src/phaser/views/index.ts`, `src/engine/draw/world.ts`, `src/engine/draw/index.ts` (nur Abfragen), Bilder: keine (der Modus bleibt in dieser Aufgabe Lücke)
  - Schritte:
    1. In `world.ts` aus `drawTrack` drei Funktionen herausziehen: `paintTrack(ctx, track, theme)` (nur die Strecken-Schleife: Fläche, Kante, gestrichelte Linie, Schanzen-Pfeile), `paintObstacle(ctx, kind)` (Fass bzw. Hütchen relativ zu (0, 0) = linke untere Ecke, also `o.x → 0`, `y → 0`), Flagge bleibt `drawFlag`. `drawTrack` ruft sie auf (Verhalten gleich). `drawTrack` und `drawNitroBottles` beginnen mit `if (game.nativeViews.has("track")) return;`.
    2. Ansicht `track` (nur sinnvoll im Modus `car`, legt sonst nichts an):
       - Strecke (Tiefe −7.9): statische Texturen in Streifen von 1024 Spiel-Einheiten Breite über die ganze Strecke (`game.track`: Abschnitte aus Punkten `[x, y]`, Fläche reicht bis y 260), je Streifen `makeTexture(scene, "track-<loadCount>-<i>", 1024, 260, dpr, ctx => { ctx.translate(-i * 1024, 0); paintTrack(ctx, game.track, game.theme); })` – gleicher Pfad in jedem Streifen, damit Strichmuster und Kanten an den Nahtstellen übereinstimmen. In `destroy` die Streifen-Texturen mit `scene.textures.remove` freigeben.
       - Hindernisse (Tiefe −7.89): je Hindernis ein Bild aus einer Textur je Art (`paintObstacle`), Position `o.x`, `trackY(game, o.x + 7) ?? floorY` (statisch, einmal setzen).
       - Zielflagge (Tiefe −7.88): `Graphics` pro Bild (`/* bewusst pro Frame */`) nach `drawFlag` an `game.level.finish`, `trackY(game, finish) ?? floorY`.
       - Nitro-Flaschen (Tiefe −7.87): je Flasche ein Bild aus einer Textur (Flasche mit „N“, ohne Glühen), Position pro Bild mit Wippen `y = b.y + sin(frame * 0.1 + b.x) * 2`, unsichtbar wenn `b.collected`; Glühen (Kreis r 12, Deckkraft `0.18 + 0.1 * sin(frame * 0.2)`, Farbe `#7ef9ff`) als ein gemeinsames `Graphics` pro Bild.
    3. `spikes.ts`: im Modus `car` nicht mehr verstecken, sondern `y0 = trackY(game, s.x + s.w / 2) ?? floorY` als Grundlinie nehmen (Bild unten an `y0`); `drawSpikes` überspringt dann bei `nativeViews.has("spikes")` in jedem Modus.
    4. Die Lücke `mode` bleibt (Auto selbst fehlt noch): Prüfung über einen vorübergehenden Versuch: in `nativeViewGaps` lokal `mode` für `car` auslassen, `npm test` laufen lassen – der Gleichheitstest darf dann für 3-1, 5-1, 7-1 nur an der Gurke im Auto scheitern (das Auto zeichnet in diesem Zustand niemand), nicht an Strecke/Hindernissen/Flagge/Nitro/Stacheln (Paare in `test-results/parity/` ansehen) – danach den Versuch zurücknehmen.
  - Prüfung: `npm test` grün ohne Bild-Änderungen; Bericht über den Versuch aus Schritt 4.
  - Nicht anfassen: Logik, `trackY`, `src/levels`, `test/`.

- [x] **T10b: Auto** (Auto mit Gurke; Modus `car` freischalten)
  - Modell: sonnet
  - Dateien: `src/phaser/random.ts`, `src/phaser/views/canvas.ts`, `src/phaser/views/player.ts`, `src/phaser/views/index.ts`, `src/engine/draw/index.ts` (nur die `drawPlayer`-Bedingung), Bilder der freigeschalteten Level
  - Hintergrund: `drawCar` (`src/engine/draw/actors.ts`) würfelt die Boost-Flammen mit `Math.random`. Die Ansichten laufen unter `withPhaserRandom`; damit Ansicht und Schicht dieselben Würfe sehen und die Zahl der Würfe pro Bild im Spielzufall gleich bleibt, muss die Welt-Leinwand für das Auto den Spielzufall benutzen.
  - Schritte:
    1. `random.ts`: `withPhaserRandom` merkt sich den äußeren Zufall in einer Modul-Variable; neue Funktion `withGameRandom(fn)` setzt `Math.random` für die Dauer von `fn` auf diesen äußeren Zufall zurück (außerhalb von `withPhaserRandom`: einfach `fn()`).
    2. `canvas.ts`: Option `{ gameRandom: true }` → `paint` ruft `fn` innerhalb von `withGameRandom`.
    3. Ansicht `player`: im Modus `car` eine Welt-Leinwand (Schlüssel `car-canvas`, Tiefe −6.0, `gameRandom: true`) anlegen und pro Bild `drawCar(game)` hineinzeichnen (nur wenn die Schicht es heute auch täte: gleiche Blink-Bedingung `!(game.invincibleTimer > 0 && game.frame % 6 < 3)` wie in `draw()`). In `draw()` (`src/engine/draw/index.ts`) die Bedingung für `drawPlayer` so ändern, dass im Modus `car` mit Ansicht `player` nicht mehr die Schicht zeichnet (Teppich `fly` bleibt bei der Schicht).
    4. `nativeViewGaps`: `mode` nur noch für `fly` melden.
  - Prüfung: `npm test`; `__logViews` → erwartet zusätzlich 3-1, 5-1, 7-1 leer; `npm run test:update`; nur Bilder dieser Level geändert; Gleichheitstest grün; Golden-Zustand unverändert (wichtig: Zufall!); Bilder selbst ansehen (Auto, Boost-Flammen, Strecke, Ziel).
  - Nicht anfassen: Logik, `drawCar`, `src/levels`, `test/` außer Bildern freigeschalteter Level.

  - Notiz: freigeschaltet 3-1, 5-1, 7-1. Welt-Leinwand ruft `drawPlayer` statt `drawCar` (zeigt auch die tote Gurke wie bisher) – richtig. `withGameRandom` für würfelnden Malcode in Ansichten.

- [x] **T11a: Teppich-Welt: Meer, Türme, Flagge**
  - Modell: sonnet
  - Dateien: neu `src/phaser/views/sea.ts`; geändert `src/phaser/views/index.ts`, `src/engine/draw/things.ts` (nur Abfragen), Bilder: keine (der Modus bleibt in dieser Aufgabe Lücke)
  - Schritte: Ansicht `sea` (nur im Modus `fly`), nach dem Block „Teppich-Welt“ am Ende von `drawThings`: Meer (Band in `level.seaColor || "#1f6fd1"` ab `level.sea || 216`, 40 hoch; Wellen als `TileSprite` mit 24-px-Kachel, Halbkreis r 7 `#7ef9ff`, Versatz `(frame * 0.6) % 24` nach rechts; Vorbild `src/phaser/views/water.ts`), fester Boden nach Boss-Sieg (grünes Band + gelbe Kante, sichtbar wenn `game.boss && game.boss.hp <= 0`), Türme (`game.towers`, statisch: je Turm eine Textur nach dem Malcode, hängend mit Zacken bzw. stehend mit Streifen, Farben aus `game.theme`), Flagge am Levelende (`!game.boss`: `Graphics` pro Bild nach `drawFlag` bei `levelWidth - 40`, `level.sea || 216`). Tiefen: Meer −7.75, Boden −7.74, Türme −7.6, Flagge −7.46. Im Malcode diese Teile bei `nativeViews.has("sea")` überspringen (Vögel bleiben). Lücke `towers` entfernen; `mode` bleibt.
  - Prüfung: wie T10a Schritt 4 mit vorübergehendem Versuch (`mode` für `fly` auslassen; Gleichheitstest darf für 4-2, 6-1, 6-4, 8-1 nur an Teppich und Vögeln scheitern); `npm test` grün ohne Bild-Änderungen.
  - Nicht anfassen: Logik, `src/levels`, `test/`.

- [x] **T11b: Teppich-Welt: Vögel und Teppich** (Modus `fly` freischalten)
  - Modell: sonnet
  - Dateien: `src/phaser/views/sea.ts` oder neu `src/phaser/views/birds.ts`, `src/phaser/views/player.ts`, `src/phaser/views/index.ts`, `src/engine/draw/things.ts`, `src/engine/draw/index.ts` (nur Abfragen), Bilder der freigeschalteten Level
  - Schritte: Vögel (`game.birds`, aktiv und nicht tot) über eine Welt-Leinwand (Schlüssel `birds-canvas`, Tiefe −7.5) mit `drawBird` – vorher prüfen, ob `drawBird` würfelt (dann `gameRandom: true`). Teppich: in der Ansicht `player` im Modus `fly` eine Welt-Leinwand wie das Auto in T10b mit `drawCarpet` (gleiche Blink-Bedingung, `gameRandom: true` falls nötig). Lücken `birds` und `mode` entfernen.
  - Prüfung: `npm test`; `__logViews` → alle Level leer; `npm run test:update`; nur Bilder von 4-2, 6-1, 6-4, 8-1 geändert; Gleichheitstest grün; Bilder selbst ansehen.
  - Nicht anfassen: Logik, `drawBird`, `drawCarpet`, `src/levels`, `test/` außer Bildern freigeschalteter Level.

- [x] **T18: Abnahme** (Orchestrator): Lücken überall leer, Messung, `/code-review high`, Übersicht der Bilder für Michael.
  - Notiz (2026-12-24): `__logViews`: alle 33 Level ohne Lücken. Handy-Profil (844 × 390, dpr 3, CPU ÷ 4, 20 Mbit/s): Laden 0,57 s; mit Godmode in 1-1, 2-4 (Boss), 3-1 (Auto), 4-2 (Teppich), 6-4 (Boss im Teppich), 8-4 (Boss), ★ jeweils 60 fps, kein Bild über 17 ms. Ohne Godmode einmalige Spitzen 50–83 ms beim Neuladen nach einem Tod (Ansichten werden neu aufgebaut, Auto-Strecke rendert ihre Streifen neu) → mögliche Verbesserung: Ansichten beim Neuladen wiederverwenden statt neu bauen. Übersicht main ↔ Branch, mittleres Bild je Level: `/private/tmp/claude-501/s/975239753964/scratchpad/abnahme-alle/uebersicht-{1,2,3}.png` – alle gleichwertig.
  - `/code-review high 2582ad6..HEAD`: keine wichtigen Funde.
  - Nachtrag: Ruckler nach einem Tod behoben – Auto-Strecke (Streifen je Level statt je Ladevorgang, ~40 ms) und Welt-Leinwände (erst beim ersten Zeichnen angelegt, beim Wiederbeleben wiederverwendet) werden nur noch beim Levelwechsel freigegeben. Messung Handy-Profil, je 3 Tode in 1-1, 1-3, 2-4, 3-1, 4-2, 8-4: jedes Bild ≤ 17 ms.

Aufgaben T2–T11b werden vor dem Delegieren einzeln ausformuliert (Dateien, Zeichenfunktionen, Tiefen), sobald die vorherige fertig ist.
