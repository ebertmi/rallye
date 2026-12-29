# Rette die Gurke – Cucumber Hunt

Jump'n'Run im Pixel-/Neon-Stil in TypeScript mit Canvas 2D und WebAudio. Es gibt keine Bilder: Alles wird zur Laufzeit gezeichnet und synthetisiert. Gebaut wird mit Vite (`cd gurke && npm install`, dann `npm run dev` zum Entwickeln, `npm run build` für `dist/`).

- Live: https://ebertmi.github.io/rallye/gurke/ (GitHub Pages aus `main`; Deploy über `.github/workflows/pages.yml`)
- Stand dieser Doku: Version **1.77**

Die Stadtrallye im Repo-Wurzelverzeichnis (`/index.html`, `/img`, `/sound`) ist ein eigenes Projekt und wird vom Spiel nicht benutzt.

---

## 1. Spielprinzip

- **8 Welten × 4 Level** wie bei Mario. Jedes x-4 ist ein Boss-Level, 8-4 ist der Endboss. Dazu kommt ein Bonus-Level „Flammenwerfer“ (Nummer 33, Anzeige „★“), das nach 2-4 frei wird.
- **Freischalten:** Level n wird frei, sobald Level n−1 geschafft ist.
- **Aura** gibt es pro Level, jedes Level gibt mehr (Formeln in `src/levels/meta.ts`):
  - Grundwert `auraBase = n*10`, beim Bonus 250.
  - Ohne Tod: Grundwert × Boost. Der Boost steigt von 1,5 (1-1) bis 4 (8-4) in Schritten von 0,5.
  - Mit Toden: Grundwert − Tode × ⌈Grundwert/4⌉, aber nie unter −10.
  - Jedes Essiggürkchen bringt +2 Aura (siehe 5-3).
  - Gezählt wird pro Level immer der **beste** Lauf. Die Gesamt-Aura ist die Summe aller besten Läufe.
- **Capes:** Nach jedem x-4 bekommt man ein neues Cape (`CAPES` in `src/levels/capes.ts`, Index = Welt). Gewechselt wird es in der Levelübersicht. Mit Cape kann die Gurke gleiten.
- **Superkräfte:**
  - Doppelsprung/Salto, sobald 1-4 geschafft ist.
  - Gleiten mit Cape: Sprungtaste beim Fallen halten.
  - Zeitlupe im Teppich: 4× pro Leben, in Boss-Leveln 3×. Sie geht automatisch an oder per Taste F/↓.
  - Einmachglas als Extra-Leben, ab Level 5 automatisch auf sicherem Boden um 35 % des Levels.
  - MEGA-GURKE: Nach 8–12 Toden erscheint sie zufällig als Hilfe in Run-Leveln. Sie macht die Gurke 5 s lang dreimal so groß und unverwundbar, nur Abgründe bleiben tödlich. In 5-2 liegt sie fest im Level (`mega`).
  - Bazooka im Boss-Level, wenn der Boss nur noch 1 Leben hat. Bei Evelyn (8-4) sind es stattdessen Abschminktücher.
- **Gurken-Pups:** Bei etwa jedem 15. Sprung, höchstens alle 10 s, mit Text „Upsi! Gurkenduft für euch“.

## 2. Dateien und Ladereihenfolge

`index.html` lädt zuerst `tracker.js` aus `public/` als **klassisches Skript** (Web Worker und globales `TRACKER`), dann zuletzt `src/main.ts` als Modul. Alles unter `src/` ist TypeScript (`.ts`), Typen stehen als TS-Annotationen; JSDoc-Typen gelten nicht mehr. Vite baut daraus das Spiel: `npm run dev` zum Entwickeln, `npm run build` erzeugt `dist/`, `npm run preview` zeigt den Build.

```
gurke/
├── index.html          Markup aller Bildschirme, komplettes CSS, Touch-Steuerkreuz
├── public/tracker.js   Chiptune-Tracker: rendert Songs in PCM-Puffer (Web Worker, dieselbe Datei auch als Fallback)
├── src/
│   ├── main.ts         Einstieg: Knöpfe, Titelbildschirm, URL-Parameter, Test-Schnittstelle (play, levelByN, keys)
│   ├── version.ts      VERSION (wird von npm run bump gepflegt)
│   ├── types.d.ts      globale Typen (Interfaces Game, Player, Boss …) für die TS-Annotationen, kein Import nötig
│   ├── app/            UI-Schicht
│   │   ├── art.ts        Cape-Vorschau, Gurke, Prinzessin, Titel- und Endszene, Konfetti
│   │   ├── dom.ts        byId(id) für den DOM-Zugriff
│   │   ├── game.ts       Tastatur, Touch, Pause, Level starten/beenden/gewinnen, songFor
│   │   ├── progress.ts   Speicherstand, Freischaltung, Capes
│   │   └── screens.ts    Titel, Levelübersicht, Ergebnis, Abspann, Ton-Knopf
│   ├── audio/
│   │   ├── index.ts      sound: WebAudio-Kontext, Busse, Musik-Abspielen und -Caching, Stummschalten
│   │   └── sfx.ts        soundEffects: alle Soundeffekte
│   ├── engine/
│   │   ├── index.ts      runLevel: legt den Zustand `game` an, Spielschleife, Ansicht (fitView), Rückgabe `GameApi`
│   │   ├── constants.ts  Bildhöhe, Boden, Physik, Todeswörter, Farben
│   │   ├── themes.ts     themes: Farben und Deko je Welt
│   │   ├── load.ts       Laden und Neustart: Level-Daten → Laufzeit-Listen, Einmachglas
│   │   ├── death.ts      Tod und Level-Ende (Sterbe- und Sieg-Animation)
│   │   ├── fx.ts         Partikel, Schwebetexte, Wackeln, Splatter
│   │   ├── tires.ts      alte Autoreifen
│   │   ├── bazooka.ts    Bazooka bzw. Abschminktücher gegen den Boss
│   │   ├── util.ts       Zufall, Kamera, Kollision, Flammen
│   │   ├── modes/        Spielarten
│   │   │   ├── run.ts       Jump'n'Run: Kollisionsflächen und Schritt
│   │   │   ├── run-*.ts     Teile des Lauf-Schritts: player (Eingabe, Sprung), objects (Fallen, Gegner), move (Bewegung), hazards (Gefahren, Boss, Ziel), camera (Tür-Sprünge, Kamera)
│   │   │   ├── car.ts       Auto
│   │   │   └── fly.ts       Teppich
│   │   ├── boss/         je Boss eine Datei
│   │   │   ├── index.ts     bossTypes: Register nach Art
│   │   │   ├── common.ts    makeBoss, Sprechblasen, Geschosse, Treffer, Todeseffekte
│   │   │   ├── wurst.ts, panzer.ts, lebkuchen.ts, tomate.ts, saege.ts, kraehe.ts, mixer.ts
│   │   │   └── prinzessin.ts, prinzessin-attacks.ts   Endboss und seine Angriffsfolgen
│   │   └── draw/         Zeichnen
│   │       ├── index.ts     Einstieg, richtige Reihenfolge
│   │       └── background.ts, world.ts, things.ts, actors.ts, projectiles.ts, hud.ts
│   └── levels/
│       ├── world1.ts … world8.ts, bonus.ts   Level-Daten, eine Datei pro Welt
│       ├── index.ts     setzt zusammen, nummeriert, prüft jedes Level mit validate.ts
│       ├── schema.ts    erlaubte Schlüssel und Felder (siehe Abschnitt 4)
│       ├── validate.ts  prüft ein Level gegen das Schema, Fehlermeldung mit Level-ID und Name
│       ├── meta.ts      WORLDS, Aura-Formeln
│       └── capes.ts     Capes und drawCape()
├── tools/bump.mjs      Version und ?v= von tracker.js
├── test/               Golden-Test und Smoke-Test (Playwright)
└── docs/               Specs, Pläne, Workflow (nicht öffentlich)
```

**Version und Cache-Busting:** Die Version steht in `src/version.ts` und wird unten auf Start- und Übersichtsseite angezeigt. `?v=N` (z. B. 1.77 ↔ `?v=77`) steht nur noch am Tag für `tracker.js` in `index.html`. Das pflegt `npm run bump`, nichts von Hand ändern.

**npm-Befehle** (in `gurke/`):

| Befehl | Wirkung |
|---|---|
| `npm test` | Golden-Test und Smoke-Test |
| `npm run test:update` | Golden-Dateien neu schreiben, nur bei gewollter Verhaltensänderung (Dateien mit committen) |
| `npm run typecheck` | `tsc` über `tsconfig.json` |
| `npm run dev` | Vite-Entwicklungsserver auf http://localhost:5173 |
| `npm run build` / `npm run preview` | Build nach `dist/` bzw. Build lokal ansehen |
| `npm run format` / `npm run format:check` | Prettier anwenden bzw. prüfen |
| `npm run bump` | Version +0,01 in `src/version.ts`, `?v=` von `tracker.js` in `index.html` |
| `npm run names:check` | prüft die Namensregeln (siehe 3.7) |

## 3. Architektur

### 3.1 Datenfluss

```
app/game.ts  play(n) ──► runLevel(canvas, level, ui)  ──► Objekt GameApi (stop, pause, debug …)
           ▲                      │
           │  ui.won(deaths, pk)  │  ui.died(d), ui.tip(text), ui.arm(n, icon), ui.jar(n)
           └──────────────────────┘
```

- `app/game.ts` ruft `runLevel` (`src/engine/index.ts`) mit dem Level-Objekt `level` und einem `ui`-Objekt auf:
  - `keys`: gemeinsames Objekt `{L, R, J, F}`, das Tastatur und Touch füllen.
  - `sfx`: entspricht `sound.sfx`.
  - `cape`: getragenes Cape (0 = keins).
  - `powers`: `{dj, glide, jar}`.
  - Callbacks: `tip`, `died`, `won`, `arm` (Sonderknopf 💥/⏳/⤓/🧻 mit Zähler), `jar`.
- `runLevel` legt das **Zustandsobjekt `game`** an (Typ `Game` in `src/types.d.ts`, siehe 3.7). Alle Engine-Funktionen bekommen `game` als ersten Parameter. Nur-lesende Werte werden am Funktionsanfang entnommen (`const { ctx, level } = game;`), alles Veränderliche geht immer über `game.feld`. Zurück kommt `GameApi` (`game.api`) mit `stop()`, Pause-Steuerung und `debug`, einem Getter-Objekt für Tests, siehe Abschnitt 7.
- Konstanten in `src/engine/constants.ts`:
  - `viewHeight = 240`, `floorY = 200` (Boden-y), `ease = .9` (globaler Leichtigkeitsfaktor für Intervalle).
  - `game.viewWidth` ist die Bildbreite (400–680), die `fitView()` aus dem Seitenverhältnis setzt.
  - `themes[]` (`src/engine/themes.ts`): Himmel, Boden- und Kantenfarbe, Hintergrund-Deko je Welt; Index 8 = Bonus.

### 3.2 Spielschleife

- Feste Schrittweite mit 60 Schritten pro Sekunde (`loop()` sammelt die Zeit, ruft `step()` und danach einmal `draw()`).
- `step()`: Partikel weiterschieben, dann je nach Zustand `stepDead()` (Sterbeanimation, danach `loadLevel()` am Checkpoint), `stepFin()` (Tür und Iris) oder je nach `mode` `stepRun()` (`modes/run.ts`, aufgeteilt in `run-*.ts`), `stepCar()` oder `stepFly()`.
- `loadLevel(game)` (`src/engine/load.ts`) baut alle Laufzeit-Listen aus dem Level-Objekt neu auf, auch nach jedem Tod: `floors` Boden, `spikes` Stacheln, `crushers` Stampfer, `saws` Sägen, `movingPlatforms` Plattformen, `foes` Gegner, `trees` Bäume, `droppers` Abwürfe, `throwers` Werfer, `tanks` Panzer, `birds` Vögel, `towers` Türme, `nitroBottles` Nitroflaschen, `door` Tür, `boss` Boss, `projectiles` Geschosse, `tires` Reifen …
- Checkpoint: `checkpoint = {x, y, doorMoves}`. `doorMoves` ist die Zahl der Tür-Sprünge, die nach einem Tod direkt wieder angewendet werden.
- Kamera: `cameraX` mit `clampCam`. `cameraY` gibt es nur im Turm (5-3).
- Zeichnen: `draw()` → Hintergrund (`draw/background.ts`, Parallax-Deko des Themes) → Boden/Track → Dinge → Gegner/Boss → Geschosse → Spieler → Partikel/FX → HUD (`progBar`, Boss-Leiste, Power-HUD) → Iris/Pause.
- **Pixelstabilität:** Hintergrund-Ebenen und Muster werden auf Gerätepixel gerundet, und Muster hängen an der Welt-Position, nicht an der Bildschirmposition. Sonst flackern Fenster und Fliesen (alter Bug in 3-1 und 8-2).

### 3.3 Spielarten (`level.mode`)

- **`run`** (Standard): Jump'n'Run. Spieler `player` ist 16×24 groß, Sprungkraft `jumpVelocity = -8.2`, Tempo `runSpeed = 2.4`. Dazu kommen Coyote-Time, Doppelsprung, Gleiten und Schwerkraftwechsel über `gravityDir`.
- **`car`**: Auto `car` auf einem Track aus Polylinien. Pfeil rechts gibt Gas, links bremst, Sprungtaste springt, in der Luft gehalten gibt sie Nitro. Nitro lädt sich nicht selbst auf, es gibt Flaschen (`nitroBottles`, automatisch platziert). Ziel ist `level.finish`.
- **`fly`**: fliegender Teppich mit automatischem Scrollen (`level.scroll`). Sprungtaste steigt. Unten ist Wasser (`level.sea`, Standard 216), Berührung bedeutet Tod („Platsch!“). Nach einem Boss-Sieg wird das Wasser zu festem Boden.

### 3.4 Bosse

Jeder Boss hat eine Datei in `src/engine/boss/`; `boss/index.ts` sammelt sie in `bossTypes`, als `kind: {name, init(o), update(boss), weak(boss), bouncy, hitBy(boss), draw}`. `makeBoss` mischt Grundwerte (`hp`, `maxHp`, `invincibleTimer`, `dead` …) mit `init`.

- Treffer gibt es durch einen Sprung auf den Boss, wenn `weak(boss)` wahr ist, oder durch die Bazooka/Tücher (`bossDown`).
- `stepBossCommon` macht Kollision, Unverwundbarkeit, Sprechblasen (`bossSay`) und das K.O.
- Das K.O. ist eine völlig übertriebene Animation: Schockwellen, Feuerwerk, Konfetti, „K.O.!“-Schrift, Dauer etwa 3,7 s.
- Geschosse: `spawnProjectile({...})` mit `kind`, Größe, `vx/vy/gravity`, `groundMode` („die“, „none“, „roll“ …), `warnTimer`, `life`, `explodes` (Bumerang). Gezielte Würfe gehen über `aimed()` und `lob()`.

| Level | `kind` | Name | Leben |
|---|---|---|---|
| 1-4 | `wurst` | Wurst-Willi XL | 3 |
| 2-4 | `panzer` | Döner-Panzer (fährt an Wand und Decke, `climb`; Tollwut-Anfälle; schießt Rollo-Döner) | 3 |
| 3-4 | `lebkuchen` | Lebkuchen-Lord | 4 |
| 4-4 | `tomate` | Tomaten-König | 3 |
| 5-4 | `saege` | Säge-Bot 3000 | 3 |
| 6-4 | `kraehe` | Riesen-Krähe (Teppich) | 3 |
| 7-4 | `mixer` | Mixer-Max | 4 |
| 8-4 | `prinzessin` | Passenger Princess Evelyn | 3 |

`prinzessin` (Angriffsfolgen in `prinzessin-attacks.ts`) hat Varianten wie Stanley-Becher, Kosmetik-Regen, Handtaschen-Lasso und -Bumerang, Sonderwünsche und die Knuddel-Attacke, dazu `E = 1` (gnädiger). Endboss-Erkennung in `app/game.ts`: `kind === "prinzessin"` führt zum Abspann.

**Neuer Boss:** Datei in `src/engine/boss/` anlegen, in `boss/index.ts` eintragen.

### 3.5 Audio

- **SFX:** `sound.sfx(name)` ruft `soundEffects[name]()` auf (`soundEffects` steht in `src/audio/sfx.ts`) (Pulswellen 12,5/25/50 %, Rauschen, Dreieck). Ein unbekannter Name bleibt **stumm**, ohne Fehler. Neue Töne kommen in `soundEffects`; beim Hinzufügen prüfen, dass es den Namen gibt.
- **Musik:** `sound.music(song, transpose)`. `songFor(L)` in `app/game.ts` wählt `happy`, `cool`, `fly`, `boss` oder `chef` (Endboss). `tracker.js` rendert im Web Worker und hat eigene Melodien im Stil von FastTracker/FamiTracker/SID-Chiptunes.
- **Lautstärke:** Musikbus 0,13 und SFX-Bus 0,55, die Musik soll leise im Hintergrund bleiben. Bei gesperrtem Handy oder Tab im Hintergrund wird der Kontext angehalten.
- **Regel:** Keine fremden Melodien übernehmen, die Seite ist öffentlich. Nur eigene Melodien im gleichen Stil.

### 3.6 App-Schicht (`src/app/`)

- **Speicherstand:** `localStorage["gurke-v1"] = {best: {n: {aura, deaths}}, cape}`. Stummschalten: `localStorage["gurke-mute"]`.
- **URL-Parameter:**
  - `?alle` schaltet alle Level frei, vergibt aber keine Capes.
  - `?level=N` startet Level N (1–33) direkt, wenn es freigeschaltet ist.
- **Steuerung:**
  - Tastatur: ←/→, ↑/Leertaste, F oder ↓ (Bazooka/Zeitlupe), P (Pause), Esc (Übersicht).
  - Touch: Steuerkreuz mit großen Trefferflächen, dazu ein Tipp ins Bild für Bazooka/Zeitlupe.
  - Textauswahl, Zoom und Doppeltipp sind unterdrückt. Overlays bleiben scrollbar.
- **Querformat:** Das Spielbild füllt den Bildschirm, die Knöpfe liegen über dem Bild, die Notch wird per Safe-Area ausgespart. ⛶ schaltet Vollbild ein; auf dem iPhone erscheint stattdessen ein Hinweis auf „Zum Home-Bildschirm“.
- **Titelbild (`hero`):** Evelyn jagt die Gurke. **Abspann (`endScene`):** nach 8-4.

### 3.7 Zustand `game` und Namensregeln

**Zustand:** `game` (Typ `Game` in `src/types.d.ts`) ist der Zustand eines laufenden Levels. Die wichtigsten Felder:

| Feld | Bedeutung |
|---|---|
| `level`, `mode`, `theme` | Level-Objekt, Spielart (`run`/`car`/`fly`), Welt-Farben |
| `player`, `car`, `boss` | Gurke, Auto, aktueller Boss (oder `null`) |
| `floors`, `foes`, `spikes`, `saws`, `projectiles` … | Laufzeit-Listen aus `loadLevel` |
| `door`, `checkpoint`, `checkpoints` | Tür und Checkpoints |
| `cameraX`, `cameraY`, `viewWidth`, `levelWidth` | Kamera und Maße |
| `keys`, `powers`, `cape`, `sfx` | Eingabe, Fähigkeiten, Cape, Ton (aus `ui`) |
| `frame`, `deaths`, `dead`, `finished` | Schrittzähler, Tode, Sterbe- und Zielzustand |
| `api` | `GameApi`, was `runLevel` nach außen gibt (`debug` für Tests) |

**Namensregeln** (gelten für Code, nicht für das Level-Datenformat in Abschnitt 4):

- Englische Bezeichner in camelCase; Listen im Plural (`foes`, `saws`), Konstanten ebenfalls in camelCase (`jumpVelocity`). Kommentare bleiben deutsch.
- Felder sind mindestens 3 Zeichen lang. Erlaubte Kürzel (`keepShort.fields` in `tools/rename/names.json`): `x`, `y`, `w`, `h`, `vx`, `vy`, `dx`, `dy`, `hp`, `id`, `ctx`, `dpr`, `rng`, `fx`, `ui`, `api`. Die Tasten-Felder von `keys` (`L`, `R`, `J`, `F`) bleiben.
- Die Typen stehen in `src/types.d.ts` als globale Interfaces (`Game`, `Player`, `Boss` …) und werden als TS-Annotationen benutzt (`function f(game: Game)`), ohne Import. Neue Felder zuerst dort eintragen.
- `any` nur mit Kommentar in derselben Zeile.
- `npm run names:check` prüft das (Feldlänge, `any`, Großbuchstaben-Exporte).

## 4. Level-Format (für Leveldesign)

Ein Level ist ein Objekt in `src/levels/world1.ts` … `world8.ts` (Bonus: `bonus.ts`). `src/levels/index.ts` setzt `LEVELS` zusammen. Die Reihenfolge ergibt automatisch `n` (1–32), `world`, `stage`, `id` („3-2“), `theme` (= Welt, überschreibbar), `isBoss` und `seed`.

Koordinaten: Welt-Pixel, x von links, y von oben. Der Bildschirm ist 240 hoch, der Boden liegt bei y = 200. Die Breite eines Levels ist `w` (Standard 400, das ist eine Bildschirmbreite: dann ist es eine Arena ohne Scrollen).

Jedes Level hat **benannte Felder**. Die erlaubten Schlüssel und Felder stehen in `src/levels/schema.ts`; `src/levels/validate.ts` prüft jedes Level beim Laden. Ein unbekannter Schlüssel oder ein unbekanntes oder fehlendes Feld ergibt eine klare Fehlermeldung mit Level-ID und Name. Im Folgenden bedeutet `?` optional. Listen sind Arrays von Objekten, z. B. `floor: [{ from: 0, to: 420 }, …]`. Neue Parameter müssen zuerst ins Schema.

### Level-Werkstatt (nur lokal)

Zum Bauen und Abstimmen: `npm run dev`, dann `http://localhost:5173/?werkstatt=2-3` (Level-ID, Bonus `★`). Das Level startet direkt mit Godmode, einer Leiste oben links und einer Einblendung.

- **Live-Neuladen:** Level-Datei unter `src/levels/` ändern und speichern. Das Spiel übernimmt die neuen Daten sofort, ohne die Seite neu zu laden, und startet das Level neu. Die Gurke steht dann wieder an ihrer letzten x-Position (nur im Lauf-Modus; Auto und Teppich starten von vorn). Die Spielzeit beginnt bei 0, Takte und Auslöser verhalten sich also wie beim echten Start. Fehlerhafte Daten (z. B. ein unbekannter Feldname) zeigen eine rote Meldung, das alte Level läuft weiter.
- **Einblendung** (`O`): Raster alle 50, Mauskoordinaten, Böden mit `from`–`to` und `y`, Fall- und Bröckel-Böden, Auslöse-Linien von Stacheln und Stampfern, Bahnen von Sägen und bewegten Plattformen mit Takt, Laufbereiche der Gegner, Takte von Flammen und Fall-Gegenständen, Checkpoints und Sprungziele der Tür.
- **Tasten:** `P` Pause, `.` Einzelbild, `1`/`2`/`3` Tempo ½/¼/normal, `G` Godmode an/aus, `R` Level neu. Klick aufs Bild kopiert `x, y` in die Zwischenablage, Alt + Klick setzt die Gurke dorthin. (Nicht `W` bzw. Umschalt: die steuern im Spiel Springen bzw. F.)
- **Bearbeiten-Modus** (`E`): Das Spiel steht, alle Objekte stehen an ihrer Startposition. Jede Änderung wird sofort in die Level-Datei geschrieben; das Live-Neuladen zeigt sie gleich. `E` noch einmal startet das Level zum Testspielen: Die Gurke steht dann links im gerade sichtbaren Bereich (Lauf-Level; Auto und Teppich starten von vorn).
  - **Bewegen:** `←`/`→` (mit Umschalt weit), `Pos1`/`Ende`, Mausrad oder Wischen auf dem Trackpad; im Aufstiegs-Level `↑`/`↓`. Die Leiste zeigt den sichtbaren Bereich. Die Ansicht bleibt beim Speichern stehen.
  - **Auswählen:** Klick auf ein Objekt (Rahmen um alle Objekte; Stampfer hängen im Spiel über dem Bild und haben im Editor ein Band oben). Leerer Klick oder `Esc` hebt die Auswahl auf.
  - **Ziehen:** am Objekt oder an seinen Griffen: weiß = verschieben, gelb = Kanten `from`/`to`, rot = Auslöser `trig` bzw. Fall-Kante `fall`, türkis = Bahn (`ax`/`ay`) bzw. Ziel `toX`. Werte rasten auf 5 ein, mit gehaltener Alt-Taste pixelgenau. Die Tür lässt sich verschieben, aber nicht löschen.
  - **Panel rechts** mit zwei Reitern: **Objekte** zeigt das gewählte Objekt mit Beschreibung jedes Feldes (optionale mit `?`; leeren = Feld entfernen) und darunter die Palette; **Level** zeigt die Einzelwerte des Levels mit Beschreibung. Übernehmen mit Enter oder beim Verlassen des Feldes. Ungültige Werte (keine Zahl, unbekannte Art) werden abgelehnt, die Datei bleibt unverändert. Palette und Level-Werte zeigen nur, was im Modus des Levels wirkt (z. B. Vögel und Säulen nur im Teppich-Level); Listen ohne Wirkung werden rot gemeldet. Die Texte stehen in `src/werkstatt/editor/help.ts`.
  - **Hinzufügen:** Knopf der Objekt-Art im Panel, dann Klick ins Bild. Neue Objekte bekommen Startwerte (`src/werkstatt/editor/defaults.ts`).
  - **Tasten:** `Entf` löschen, `D` kopieren (20 weiter rechts), `Strg/Cmd+Z` rückgängig, `Strg/Cmd+Umschalt+Z` wiederholen (solange die Seite offen ist; danach hilft Git).
  - Geschrieben wird über ein Vite-Plugin (`tools/level-edit/`, nur Dev-Server, nur von der eigenen Seite). Es ändert nur die betroffene Stelle der Datei per TypeScript-Syntaxbaum und formatiert mit Prettier; Kommentare bleiben erhalten. Nicht per Ziehen: Auto-Strecken (`track`), Tür-Sprünge (`hops`), Boss.
- Der Code liegt in `src/werkstatt/` und `tools/level-edit/` und kommt nicht in den Build (`npm run werkstatt:check`). Tests: `npm run test:werkstatt` (gegen einen eigenen Dev-Server auf Port 4318, der eine Kopie der Level-Dateien in `.werkstatt-test/levels` nutzt; `src/levels` bleibt unberührt, ein offener Editor wird nicht gestört), dazu `test/level-edit.spec.mjs` und `test/editor-data.spec.mjs` in `npm test`.

### 4.1 Allgemein

| Schlüssel | Typ | Bedeutung |
|---|---|---|
| `name`, `hello`, `tip` | Text | Titel; Text beim Start; Tipp ab dem 3. Tod |
| `w` | Zahl | Levelbreite in px |
| `mode` | Text | `"run"` (Standard), `"car"`, `"fly"` |
| `theme` | Zahl | Index in `themes` (Standard = Welt) |
| `spawn`, `spawnY` | Zahl | Startposition |
| `cps` | Liste `{x, y?}` | Checkpoints |
| `door` | Objekt `{x, y, hops?, cp?, run?, to?}` | Ziel (siehe 4.3) |
| `signs` | Liste `{x, text}` | Schilder |
| `boss` | Objekt `{kind, hp}` | Boss (`kind` siehe 3.4, `hp` = Leben) |
| `g` | Zahl | Schwerkraft (Standard .5; 3-3 „Mondsprung“ niedriger) |
| `ceil` | Zahl | tödliche Stachel-Decke bei y |
| `flip` | Wahrheitswert | Links und rechts vertauscht |
| `chase`, `chaser` | Zahl, Text | Kamera schiebt mit Tempo `chase`, links ist der Rand tödlich; `chaser: "evelyn"` zeichnet Evelyn als Verfolgerin |
| `mega` | Objekt `{x}` | feste MEGA-GURKE |
| `jarAt` | Objekt `{x, y}` | Einmachglas an fester Stelle (sonst automatisch) |
| `bonus` | Zahl | Bonus-Level (`1`) |

### 4.2 Run-Elemente

Felder in Schema-Reihenfolge, `?` = optional.

| Schlüssel | Felder | Bedeutung |
|---|---|---|
| `floor` | `from`, `to`, `fall?`, `y?` | Bodenstück. `fall > 0`: fällt weg, sobald die Gurke x > fall erreicht. `fall = -1`: lila Bröckelboden, fällt kurz nach dem Betreten. `y < 200`: schwebende Stufe |
| `roof`, `roofY` | `from`, `to`; Zahl | Decke (Panzer-Arena, Kopfüber-Level), `roofY` = Höhe |
| `plats` | `x`, `y`, `w`, `ax?`, `ay?`, `per?`, `ph?` | feste oder bewegte Plattform (Sinus mit Amplitude `ax`/`ay`, Periode `per`, Phase `ph`) |
| `mps` | `x`, `y`, `w`, `ax`, `ay`, `per`, `ph` | Bröckelplattform (verschwindet kurz nach Betreten, kommt wieder) |
| `spikes` | `from`, `to`, `trig?`, `y?`, `back?` | Stacheln. Mit `trig`: klappen hoch, wenn x > trig. `back = n`: erst nach dem n-ten Tür-Sprung, beim Zurücklaufen (player.x < trig) |
| `rspikes` | `from`, `to` | Stacheln an der Decke |
| `crush` | `from`, `to`, `trig`, `back?`, `stack?` | Stampfer: fällt, wenn x > trig, und bleibt als Block liegen. `back = n > 0`: nach n Tür-Sprüngen, wenn player.x < trig. `back = -n`: nach n Tür-Sprüngen, wenn player.x > trig. `stack = frames`: zweiter Block fällt so viele Frames später obendrauf |
| `saws` | `x`, `y`, `r`, `ax`, `ay`, `per`, `ph`, `kind?` | Kreissäge auf Sinusbahn mit Radius `r`; `kind: "fish"` ist ein springender Fisch (4-1). Mit `trig`: steht still an der Stelle für Phase `ph`, bis die Gurke x = trig erreicht, dann fährt sie los (nur Lauf-Modus; Beispiel 2-3: hinter der Tür versteckt) |
| `foes` | `x`, `from`, `to`, `speed`, `kind?`, `y?` | Patrouille zwischen `from` und `to`. `kind`: `zwiebel` (Standard), `knoblauch`, `igel` (nicht draufspringen), `biene`, `tomatino`. Sie drehen an Abgründen um |
| `trees` | `x`, `apples`, `regrow?`, `lead?` | Apfelbaum, Äpfel fallen, wenn die Gurke sich nähert (vorher wackeln sie). `lead` = Vorlauf in px (Standard 90), `regrow` = Nachwachsen. Äpfel rollen nicht |
| `drops` | `x`, `every`, `ph` + `dropKind` | Dinge von oben mit rotem Schatten, alle `every` Frames (`topf`, `becher`, `apfel` …) |
| `throwers` | `x`, `y`, `every`, `ph` | Wurst-Werfer. `throwRange` begrenzt die Wurfweite, `throwSlow` multipliziert das Intervall. Werfer außerhalb des Bilds werfen nicht |
| `flames` | `x`, `dir`, `len`, `per`, `on`, `ph`, `y?` | Flammendüse, glüht vor dem Feuern. `dir`: `"up"` oder `"left"`, `len` = Länge, `per` = Periode, `on` = Anteil „an“ |
| `boards`, `water` | `x`, `w`, `toX`, `speed`; Wahrheitswert | Surfbrett, fährt erst los, wenn die Gurke draufsteht; `water: true` macht den Boden tödlich |
| `tanks` | `x`, `w`, `from`, `to`, `speed`, `every` | Fahrender Panzer zwischen `from` und `to`, schießt alle `every` Frames (zurzeit in keinem Level genutzt) |
| `gpads`, `rpads`, `gpad` | `from`, `to` | Pfeil-Felder: Schwerkraft nach oben bzw. zurück nach unten. `gpad` ist ein einzelnes Feld als Objekt `{from, to}` |
| `climb` | Wahrheitswert | Wände und Decke beklettern (Panzer-Arena) |
| `tower` | negativer y-Wert | vertikaler Aufstieg mit Kamera nach oben (5-3). Dazu `tramps` (`x`, `y`: Trampoline) und `pickles` (`x`, `y`: Essiggürkchen, +2 Aura), Durchfallen mit ↓ |
| `tires` | Zahl (Frames) | alte Reifen fliegen von der Seite (run) oder hüpfen über den Track (car), mit „!“-Warnung |

### 4.3 Tür-Tricks (`door`)

- `door.hops = [{ when, at, x, y }, …]`: Die Tür springt nacheinander nach (`x`, `y`) weg.
  - `when: ">"`: wenn die Gurke `at` überschreitet.
  - `when: "near"`: wenn die Gurke näher als `at` an der Tür ist.
  - Kurzform: `run`/`to` für einen einzigen „>“-Sprung (`run` = x-Schwelle, `to` = Ziel-x).
- `door.cp = [n, …]`: Nach dem n-ten Sprung entsteht ein Checkpoint, und die Tür bleibt nach einem Tod dort, wo sie war.
- `door.moved` (Zahl der Sprünge) steuert die `back`-Fallen bei `spikes` und `crush`.

### 4.4 Auto (`mode: "car"`)

| Schlüssel | Bedeutung |
|---|---|
| `track` | Liste von Segmenten; jedes Segment ist eine Polylinie `[[x, y], …]` (bleibt als Array). Lücken zwischen Segmenten sind Abgründe, ansteigende Enden sind Schanzen |
| `finish` | x der Ziellinie |
| `obst` | `{x, kind?}`, `kind`: `"kegel"` (Standard) oder `"fass"` |
| `spikes`, `flames`, `saws`, `tires`, `cps` | wie oben, auf dem Track |

Nitroflaschen werden automatisch gesetzt: vor jeder Lücke und alle etwa 420 px, nur auf flacher Strecke und mit Abstand zu Hindernissen.

### 4.5 Teppich (`mode: "fly"`)

| Schlüssel | Bedeutung |
|---|---|
| `scroll` | Scrolltempo (Standard 1,2) |
| `sink` | Sinkgeschwindigkeit |
| `sea`, `seaColor` | Wasserhöhe und -farbe |
| `birds` | `x`, `y`, `kind`, `speed`. `kind`: `w` (Welle), `d` (Sturzflug), `h` (folgt langsam der Höhe der Gurke), `s` (schnell) |
| `towers` | `x`, `w`, `top`, `hang?`: Säulen von unten oder (`hang`) von oben, `top` = Oberkante |
| `drops`, `dropKind` | wie oben |

### 4.6 Beispiel

Ein gültiges Run-Level im neuen Format (wird von `validateLevel` ohne Fehler akzeptiert):

```js
{
  name: "Beispiel",
  w: 1200,
  floor: [
    { from: 0, to: 400 },
    { from: 450, to: 800 },                     // Lücke bei 400–450
    { from: 800, to: 850, fall: -1 },           // lila Bröckelboden
    { from: 850, to: 1200 },
  ],
  plats: [{ x: 600, y: 150, w: 50 }],
  spikes: [{ from: 700, to: 720, trig: 680 }],  // Stacheln klappen hoch, sobald x > 680
  crush: [{ from: 950, to: 990, trig: 930, back: 0, stack: 45 }], // Stampfer + zweiter Block nach 45 Frames
  foes: [{ x: 520, from: 470, to: 620, speed: 0.7, kind: "knoblauch" }],
  trees: [{ x: 1050, apples: 3 }],
  signs: [{ x: 100, text: "Erst gucken, dann springen." }],
  cps: [{ x: 820 }],
  door: { x: 1160, y: 200, hops: [{ when: "near", at: 50, x: 900, y: 200 }], cp: [1] },
  tip: "Erst gucken, dann springen.",
}
```

## 5. Design-Regeln und Wünsche (bisher)

- **Schwierigkeit:** Die Bosse sollen leicht sein. Kein Wurf, während man draufspringt, keine Würfe von außerhalb des Bilds, keine waagerechten Blitzwürfe, nie zwei Würfe direkt hintereinander.
- **Überraschungen sind gewollt** (vor allem aus 2-1): plötzliche Abgründe, Dinge von oben, wegspringende Türen. Jede Falle muss beim zweiten Versuch schaffbar sein.
- **Öffentliche Seite:** eigene Figuren, keine Kopien bekannter Figuren, Logos oder Melodien. Bei Ideen aus anderen Spielen nur die Mechanik übernehmen.
- **Stil:** Neon/Vice, Pixel-Look, viele Partikel und Effekte, sanfte Sterbeanimation (Iris).
- **Texte im Spiel** sind deutsch und kindgerecht, mit Jugendsprache-Humor.

## 6. Ideen und offene Baustellen

Erledigt (Phase 1 des Umbaus): Engine in Module aufgeteilt, expliziter Zustand `game` statt Closure, Level mit benannten Feldern und Schema-Prüfung, Typen per JSDoc überall, Golden-Test.

- **Phaser (Phase 2):** alle Welten laufen über Phaser. Level-Werkstatt mit Editor (Stufe 1 und 2) ist da.
- **Schwierigkeit zentralisieren:** `ease`, `throwSlow`, `E` bei Evelyn … sind an mehreren Stellen verteilt.
- **Typen schärfen:** Die wenigen `any` in `src/types.d.ts` (je mit Kommentar) durch genaue Typen ersetzen.
- **Golden-Test:** deckt den Turm in 5-3 kaum ab, und er hängt am bisherigen Verhalten; bei einem Phaser-Umbau muss er neu bewertet werden.

## 7. Testen

### Golden-Test (automatisch)

- Einmalig: `cd gurke && npm install && npx playwright install chromium`.
- `npm test` prüft alle 33 Level × 1500 Frames mit festen Eingaben gegen `test/golden/`: Zustand und Bilder exakt. Dazu kommt ein Smoke-Test (`test/smoke.spec.mjs`). Deterministisch durch `test/harness/init.ts` (festes `Math.random`). **Die Reihenfolge der `Math.random`-Aufrufe ist Teil des Verhaltens.**
- Die Eingaben sind synthetisch (`test/harness/run.mjs`): Godmode plus Sonder-Eingaben pro Level. Der Turm in 5-3 ist damit kaum abgedeckt.
- `npm run test:werkstatt` prüft die Level-Werkstatt gegen den Dev-Server (nicht Teil von `npm test`), `npm run werkstatt:check`, dass sie nicht im Build steckt.
- `npm run test:update` nur, wenn eine Verhaltensänderung gewollt ist. Das im Commit nennen.
- Ausprobieren: Server vorher mit `npm run build && npx vite preview --port 4317 --host localhost` starten, dann `node test/harness/try-level.mjs <n…>`.

- Lokal: `cd gurke && npm run dev`, dann http://localhost:5173/?alle aufrufen. TS-Dateien laufen nur über Vite. Der Worker braucht `http://`, nicht `file://`.
- In der Browser-Konsole beziehungsweise per Playwright:
  - `play(n)` startet ein Level; `window.__game` ist das laufende `GameApi`.
  - `__game.debug.step()` rechnet einen Frame, `__game.debug.draw()` zeichnet.
  - `__game.debug.player`, `.car`, `.boss`, `.door`, `.projectiles`, `.crushers`, `.spikes`, `.nitroBottles`, `.tires`, `.cameraX`, `.finished`, `.dead`, `.deaths` lesen den Zustand.
  - `keys.R = true` usw. steuern.
  - `window.__god = 1` macht unverwundbar, nur für Tests.
- Bewährte Checks: Alle 33 Level ohne JS-Fehler laden (Smoke-Test). Pro geänderten Level einen Bot mit `keys` durchlaufen lassen, einmal mit und einmal ohne `__god`.

## 8. Arbeitsweise

- Jede Änderung an `main` bekommt eine neue Version über `npm run bump`, die Commit-Message beginnt mit „Gurke X.YY: …“.
- Vor jedem Commit: `npm test`, `npm run typecheck`, `npm run format`, `npm run names:check`. 
- Größere Umbauten laufen auf einem eigenen Branch (siehe `CLAUDE.md` und `docs/WORKFLOW.md`); die Version wird erst beim Merge erhöht.
- Michael möchte, dass Änderungen direkt nach `main` gemergt werden, nicht als offene PRs warten.
- Viele Pushes kurz hintereinander können sich bei GitHub Pages gegenseitig abbrechen. Lieber bündeln.
