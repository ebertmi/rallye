# Plan: Phaser für alle Welten

Spec: ../specs/2026-12-24-phaser-alle-welten.md
Prüfbefehl (global): `cd gurke && npm test && npm run typecheck && npm run format:check && npm run names:check && git diff --exit-code main -- 'test/golden/*.json'`

## Kontext für alle Aufgaben

- Branch `gurke-phaser`; nicht nach `main` mergen, keine Version erhöhen, nicht pushen. Spiel unter `gurke/`.
- Logik/Physik bleiben unverändert; `game` (Typen in `src/types.d.ts`) ist die einzige Quelle, Phaser liest nur.
- `npm test` = Golden-Test (Zustand + 3 Bilder je Level), Smoke-Test und **Gleichheitstest** (`test/parity.spec.mjs`): Level mit Phaser-Ansichten werden an ~25 Stellen (alle 50 Frames, nach erzwungenem Tod bei Frame 600) einmal über die Ansichten und einmal nur mit dem alten Zeichencode gezeichnet und verglichen (weichgezeichnet, 1 px Versatz erlaubt, Gurke ausgenommen; Grenzen 1 % Bild / 25 % je 16 × 16-Feld). Abweichende Bildpaare in `test-results/parity/`. Grenzen nicht lockern; bei Fehlschlag die Ansicht korrigieren.
- Zustand `test/golden/*.json` ändert sich nie. Bilder nur per `npm run test:update` und nur für Level, die die Aufgabe freischaltet.
- Ansichten: `src/phaser/views/<name>.ts`, `create…View(scene, game): View { sync, destroy }`, in `factories` (`src/phaser/views/index.ts`) eintragen; die Schicht überspringt übernommene Teile per `game.nativeViews.has(name)`. Ein Level nutzt die Ansichten erst, wenn `nativeViewGaps(game)` leer ist: jede Aufgabe entfernt dort die Lücke, die sie schließt. Lücken je Level: `window.__logViews = 1` → Konsole beim Levelstart.
- Texturen über `makeTexture` (`src/phaser/textures.ts`); Zeichenfunktionen, die nur `game.ctx` nutzen, mit Ersatz-Objekt `{ ctx } as Game` aufrufen statt kopieren. Bewegtes, das sich jedes Bild verformt, als `Graphics` mit Kommentar `/* bewusst pro Frame */`. Farben über `Phaser.Display.Color.ValueToColor` (CSS-Strings sind gemischt: `#rgb`, `#rrggbb`, `rgba(…)`), Deckkraft der Farbe mitnehmen.
- Vorher prüfen, ob der betroffene Zeichencode Zustand ändert (Zuweisungen an `game.…` oder Objekte); falls ja, wie `advanceRunPhase` herauslösen.
- Tiefen: Hintergrund −10 … −8, Welt-Ansichten in Zeichenreihenfolge ab −7.9 in Schritten von 0,01 (siehe Tiefen in vorhandenen Ansichten), Schicht (HUD) 10.

- [x] **T1: Gleichheitstest** (Orchestrator)
  - `debug.drawLayerOnly`, `debug.nativeViewCount`, `debug.viewWidth`; `PARITY`-Modus in `test/harness/run.mjs`; `test/parity.spec.mjs`.
  - Kalibriert an Welt 1: Rauschen ohne Gurke ≤ 15 % je Feld. Gegenprobe: unsichtbare Baumkronen → 100 %, unsichtbare Äpfel (6 px) → 26–38 % → erkannt.
  - Notiz: Erste Gegenprobe mit Sammel-Gurken war ungültig (gibt es nur in Welt 5).
- [ ] **T2: Hintergründe** (`trees`, `city`, `sea`, `dunes`, `clouds`, `factory`, `village`, `fire`): Lücke `deco:<art>` in `nativeViewGaps` einführen, dann Regel „nur `1-`“ in `usesNativeViews` entfernen; Hintergrund-Ansicht um alle Arten erweitern (je Deko-Element eine Textur, Parallaxe wie im Original; Animiertes als `Graphics`). Schaltet Level ohne weitere Lücken frei.
- [ ] **T3: Decke, rote Stacheln, Schwerkraft-Pads** (`ceil`, `rspikes`, `gpads`, `rpads`, `gpad`)
- [ ] **T4: Sägen** (inkl. Art `fish`)
- [ ] **T5: Bretter und Wasser**
- [ ] **T6: Flammen und Werfer** (inkl. ihrer Geschosse)
- [ ] **T7: Trampoline, bröckelnde Plattformen, Reifen**
- [ ] **T8: Verfolger** (`chase`)
- [ ] **T9–T15: Bosse** je einer: panzer, lebkuchen, tomate, saege, kraehe, mixer, prinzessin (mit Geschossen und Gesichtern)
- [ ] **T16: Modus Auto** (Strecke, Nitro, Hindernisse, Auto)
- [ ] **T17: Modus Teppich** (Teppich, Vögel, Türme)
- [ ] **T18: Abnahme** (Orchestrator): Lücken überall leer, Messung, `/code-review high`, Übersicht der Bilder für Michael.

Aufgaben T2–T17 werden vor dem Delegieren einzeln ausformuliert (Dateien, Zeichenfunktionen, Tiefen), sobald die vorherige fertig ist.
