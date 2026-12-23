# Rette die Gurke – Cucumber Hunt

Jump'n'Run im Pixel-/Neon-Stil, komplett in Vanilla-JavaScript mit Canvas 2D und WebAudio. Es gibt keine Abhängigkeiten, keinen Build-Schritt und keine Bilder: Alles wird zur Laufzeit gezeichnet und synthetisiert.

- Live: https://ebertmi.github.io/rallye/gurke/ (GitHub Pages aus `main`; Deploy über `.github/workflows/pages.yml`)
- Stand dieser Doku: Version **1.77**

Die Stadtrallye im Repo-Wurzelverzeichnis (`/index.html`, `/img`, `/sound`) ist ein eigenes Projekt und wird vom Spiel nicht benutzt.

---

## 1. Spielprinzip

- **8 Welten × 4 Level** wie bei Mario. Jedes x-4 ist ein Boss-Level, 8-4 ist der Endboss. Dazu kommt ein Bonus-Level „Flammenwerfer“ (Nummer 33, Anzeige „★“), das nach 2-4 frei wird.
- **Freischalten:** Level n wird frei, sobald Level n−1 geschafft ist.
- **Aura** gibt es pro Level, jedes Level gibt mehr (Formeln in `levels.js`):
  - Grundwert `auraBase = n*10`, beim Bonus 250.
  - Ohne Tod: Grundwert × Boost. Der Boost steigt von 1,5 (1-1) bis 4 (8-4) in Schritten von 0,5.
  - Mit Toden: Grundwert − Tode × ⌈Grundwert/4⌉, aber nie unter −10.
  - Jedes Essiggürkchen bringt +2 Aura (siehe 5-3).
  - Gezählt wird pro Level immer der **beste** Lauf. Die Gesamt-Aura ist die Summe aller besten Läufe.
- **Capes:** Nach jedem x-4 bekommt man ein neues Cape (`CAPES` in `levels.js`, Index = Welt). Gewechselt wird es in der Levelübersicht. Mit Cape kann die Gurke gleiten.
- **Superkräfte:**
  - Doppelsprung/Salto, sobald 1-4 geschafft ist.
  - Gleiten mit Cape: Sprungtaste beim Fallen halten.
  - Zeitlupe im Teppich: 4× pro Leben, in Boss-Leveln 3×. Sie geht automatisch an oder per Taste F/↓.
  - Einmachglas als Extra-Leben, ab Level 5 automatisch auf sicherem Boden um 35 % des Levels.
  - MEGA-GURKE: Nach 8–12 Toden erscheint sie zufällig als Hilfe in Run-Leveln. Sie macht die Gurke 5 s lang dreimal so groß und unverwundbar, nur Abgründe bleiben tödlich. In 5-2 liegt sie fest im Level (`mega`).
  - Bazooka im Boss-Level, wenn der Boss nur noch 1 Leben hat. Bei Evelyn (8-4) sind es stattdessen Abschminktücher.
- **Gurken-Pups:** Bei etwa jedem 15. Sprung, höchstens alle 10 s, mit Text „Upsi! Gurkenduft für euch“.

## 2. Dateien und Ladereihenfolge

`index.html` lädt die Skripte in dieser Reihenfolge, alle als klassische Skripte mit globalem Scope und ohne Module:

| Datei | Zeilen | Inhalt |
|---|---|---|
| `index.html` | ~230 | Markup aller Bildschirme (Titel, Levelübersicht, Spiel, Ergebnis, Abspann), komplettes CSS, Touch-Steuerkreuz |
| `tracker.js` | ~180 | Chiptune-Tracker: rendert Songs in PCM-Puffer. Läuft **als Web Worker** (dieselbe Datei) oder direkt als Fallback |
| `audio.js` | ~160 | `AU`: WebAudio-Kontext, Busse (SFX/Musik), alle Soundeffekte (`SFX`), Musik-Abspielen und -Caching, Stummschalten |
| `engine.js` | ~1240 | `THEMES`, `runLevel(cv, L, ui)`: die komplette Spiel-Engine (Physik, Gegner, Bosse, Zeichnen) |
| `levels.js` | ~210 | `WORLDS`, `LEVELS` (32 Level), `BONUS`, Aura-Formeln, `CAPES`, `drawCape()` |
| `app.js` | ~250 | UI-Schicht: Speicherstand, Levelübersicht, Tastatur/Touch, Start eines Levels, Ergebnis, Abspann, Titelbild |

**Cache-Busting:** Jede Änderung erhöht `VERSION` in `app.js` **und** alle `?v=N` in `index.html` (gleiche Zahl, z. B. 1.77 ↔ `?v=77`). Die Version steht unten auf Start- und Übersichtsseite.

## 3. Architektur

### 3.1 Datenfluss

```
app.js  play(n) ──► runLevel(canvas, L, ui)  ──► Objekt G (stop, pause, debug …)
           ▲                      │
           │  ui.won(deaths, pk)  │  ui.died(d), ui.tip(text), ui.arm(n, icon), ui.jar(n)
           └──────────────────────┘
```

- `app.js` ruft `runLevel` mit dem Level-Objekt `L` und einem `ui`-Objekt auf:
  - `keys`: gemeinsames Objekt `{L, R, J, F}`, das Tastatur und Touch füllen.
  - `sfx`: entspricht `AU.sfx`.
  - `cape`: getragenes Cape (0 = keins).
  - `powers`: `{dj, glide, jar}`.
  - Callbacks: `tip`, `died`, `won`, `arm` (Sonderknopf 💥/⏳/⤓/🧻 mit Zähler), `jar`.
- `runLevel` ist **eine große Closure**. Der ganze Spielzustand liegt in lokalen `let`-Variablen, die Funktionen sind innere Funktionen. Zurück kommt `G` mit `stop()`, Pause-Steuerung und `debug`, einem Getter-Objekt für Tests, siehe Abschnitt 7.
- Globale Konstanten in `engine.js`:
  - `VH = 240`, `FLOOR = 200` (Boden-y), `EASE = .9` (globaler Leichtigkeitsfaktor für Intervalle).
  - `VW` ist eine **globale Variable** (400–680), die `fitView()` aus dem Seitenverhältnis setzt.
  - `THEMES[]`: Himmel, Boden- und Kantenfarbe, Hintergrund-Deko je Welt; Index 8 = Bonus.

### 3.2 Spielschleife

- Feste Schrittweite mit 60 Schritten pro Sekunde (`loop()` sammelt die Zeit, ruft `step()` und danach einmal `draw()`).
- `step()`: Partikel weiterschieben, dann je nach Zustand `stepDead()` (Sterbeanimation, danach `load()` am Checkpoint), `stepFin()` (Tür und Iris) oder je nach `MODE` `stepRun()`, `stepCar()` oder `stepFly()`.
- `load()` baut alle Laufzeit-Listen aus dem Level-Objekt neu auf, auch nach jedem Tod: `F` Boden, `SP` Stacheln, `CR` Stampfer, `SW` Sägen, `MP` Plattformen, `FO` Gegner, `TRS` Bäume, `DR` Abwürfe, `TH` Werfer, `TK` Panzer, `BI` Vögel, `TW` Türme, `NB` Nitroflaschen, `D` Tür, `BS` Boss, `PR` Geschosse, `TY` Reifen …
- Checkpoint: `cpt = {x, y, dm}`. `dm` ist die Zahl der Tür-Sprünge, die nach einem Tod direkt wieder angewendet werden.
- Kamera: `cam` (x) mit `clampCam`. `camY` gibt es nur im Turm (5-3).
- Zeichnen: `draw()` → `drawBG()` (Parallax-Deko des Themes) → Boden/Track → Dinge → Gegner/Boss → Geschosse → Spieler → Partikel/FX → HUD (`progBar`, Boss-Leiste, Power-HUD) → Iris/Pause.
- **Pixelstabilität:** Hintergrund-Ebenen und Muster werden auf Gerätepixel gerundet, und Muster hängen an der Welt-Position, nicht an der Bildschirmposition. Sonst flackern Fenster und Fliesen (alter Bug in 3-1 und 8-2).

### 3.3 Spielarten (`L.mode`)

- **`run`** (Standard): Jump'n'Run. Spieler `P` ist 16×24 groß, Sprungkraft `JV = -8.2`, Tempo `SPD = 2.4`. Dazu kommen Coyote-Time, Doppelsprung, Gleiten und Schwerkraftwechsel über `gs`.
- **`car`**: Auto `C` auf einem Track aus Polylinien. Pfeil rechts gibt Gas, links bremst, Sprungtaste springt, in der Luft gehalten gibt sie Nitro. Nitro lädt sich nicht selbst auf, es gibt Flaschen (`NB`, automatisch platziert). Ziel ist `L.finish`.
- **`fly`**: fliegender Teppich mit automatischem Scrollen (`L.scroll`). Sprungtaste steigt. Unten ist Wasser (`L.sea`, Standard 216), Berührung bedeutet Tod („Platsch!“). Nach einem Boss-Sieg wird das Wasser zu festem Boden.

### 3.4 Bosse

Bosse sind in `BOSS` in `engine.js` definiert, als `kind: {name, init(o), upd(b), weak(b), bouncy, hitBy(b), draw}`. `makeBoss` mischt Grundwerte (`hp`, `max`, `inv`, `dead` …) mit `init`.

- Treffer gibt es durch einen Sprung auf den Boss, wenn `weak(b)` wahr ist, oder durch die Bazooka/Tücher (`bossDown`).
- `stepBossCommon` macht Kollision, Unverwundbarkeit, Sprechblasen (`say`) und das K.O.
- Das K.O. ist eine völlig übertriebene Animation: Schockwellen, Feuerwerk, Konfetti, „K.O.!“-Schrift, Dauer etwa 3,7 s.
- Geschosse: `proj({...})` mit `kind`, Größe, `vx/vy/g`, `gnd` („die“, „none“, „roll“ …), `warn`, `life`, `boom` (Bumerang). Gezielte Würfe gehen über `aimed()` und `lob()`.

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

`prinzessin` nutzt die Angriffslogik `bossKoch(b)` mit `b.pr = 1`, also Varianten wie Stanley-Becher, Kosmetik-Regen, Handtaschen-Lasso und -Bumerang, Sonderwünsche und die Knuddel-Attacke, dazu `E = 1` (gnädiger). `koch` (Chefkoch Krawall) existiert noch im Code, wird aber von keinem Level mehr benutzt. Endboss-Erkennung in `app.js`: `kind === "koch" || kind === "prinzessin"` führt zum Abspann.

### 3.5 Audio

- **SFX:** `AU.sfx(name)` ruft `SFX[name]()` auf (Pulswellen 12,5/25/50 %, Rauschen, Dreieck). Ein unbekannter Name bleibt **stumm**, ohne Fehler. Beim Hinzufügen also prüfen, dass es den Namen gibt.
- **Musik:** `AU.music(song, transpose)`. `songFor(L)` in `app.js` wählt `happy`, `cool`, `fly`, `boss` oder `chef` (Endboss). `tracker.js` rendert im Web Worker und hat eigene Melodien im Stil von FastTracker/FamiTracker/SID-Chiptunes.
- **Lautstärke:** Musikbus 0,13 und SFX-Bus 0,55, die Musik soll leise im Hintergrund bleiben. Bei gesperrtem Handy oder Tab im Hintergrund wird der Kontext angehalten.
- **Regel:** Keine fremden Melodien übernehmen, die Seite ist öffentlich. Nur eigene Melodien im gleichen Stil.

### 3.6 App-Schicht (`app.js`)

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

## 4. Level-Format (für Leveldesign)

Ein Level ist ein Objekt in `LEVELS` (`levels.js`). Die Reihenfolge ergibt automatisch `n` (1–32), `world`, `stage`, `id` („3-2“), `theme` (= Welt, überschreibbar), `isBoss` und `seed`.

Koordinaten: Welt-Pixel, x von links, y von oben. Der Bildschirm ist 240 hoch, der Boden liegt bei y = 200. Die Breite eines Levels ist `w` (Standard 400, das ist eine Bildschirmbreite: dann ist es eine Arena ohne Scrollen).

### 4.1 Allgemein

| Schlüssel | Bedeutung |
|---|---|
| `name`, `hello`, `tip` | Titel; Text beim Start; Tipp ab dem 3. Tod |
| `w` | Levelbreite in px |
| `mode` | `"run"` (Standard), `"car"`, `"fly"` |
| `theme` | Index in `THEMES` (Standard = Welt) |
| `spawn`, `spawnY` | Startposition |
| `cps` | Checkpoints `[[x, y?], …]` |
| `door` | Ziel `{x, y, hops?, cp?, run?, to?}` (siehe 4.3) |
| `signs` | Schilder `[[x, "Text"], …]` |
| `boss` | `{kind, hp}` |
| `g` | Schwerkraft (Standard .5; 3-3 „Mondsprung“ niedriger) |
| `ceil` | tödliche Stachel-Decke bei y |
| `flip` | Links und rechts vertauscht |
| `chase`, `chaser` | Kamera schiebt mit Tempo `chase`, links ist der Rand tödlich; `chaser: "evelyn"` zeichnet Evelyn als Verfolgerin |
| `mega: [x]` | feste MEGA-GURKE |
| `jarAt: [x, y]` | Einmachglas an fester Stelle (sonst automatisch) |
| `bonus` | Bonus-Level |

### 4.2 Run-Elemente

| Schlüssel | Format | Bedeutung |
|---|---|---|
| `floor` | `[von, bis, t?, y?]` | Bodenstück. `t > 0`: fällt weg, sobald die Gurke x > t erreicht. `t = -1`: lila Bröckelboden, fällt kurz nach dem Betreten. `y < 200`: schwebende Stufe |
| `roof`, `roofY` | `[[von, bis]]`, Höhe | Decke (Panzer-Arena, Kopfüber-Level) |
| `plats` | `[x, y, w, ax?, ay?, per?, ph?]` | feste oder bewegte Plattform (Sinus mit Amplitude ax/ay, Periode per) |
| `mps` | `[x, y, w, ax, ay, per, ph]` | Bröckelplattform (verschwindet kurz nach Betreten, kommt wieder) |
| `spikes` | `[von, bis, t?, y?, back?]` | Stacheln. Mit `t`: klappen hoch, wenn x > t. `back = n`: erst nach dem n-ten Tür-Sprung, beim Zurücklaufen (P.x < t) |
| `rspikes` | `[von, bis]` | Stacheln an der Decke |
| `crush` | `[von, bis, t, back?, stack?]` | Stampfer: fällt, wenn x > t, und bleibt als Block liegen. `back = n > 0`: nach n Tür-Sprüngen, wenn P.x < t. `back = -n`: nach n Tür-Sprüngen, wenn P.x > t. `stack = frames`: zweiter Block fällt so viele Frames später obendrauf |
| `saws` | `[x, y, r, ax, ay, per, ph, kind?]` | Kreissäge auf Sinusbahn; `kind: "fish"` springender Fisch (4-1) |
| `foes` | `[x, von, bis, tempo, kind?, y?]` | Patrouille. `kind`: `zwiebel` (Standard), `knoblauch`, `igel` (nicht draufspringen), `biene`, `tomatino`. Sie drehen an Abgründen um |
| `trees` | `[x, äpfel, nachwachsen?, vorlauf?]` | Apfelbaum, Äpfel fallen, wenn die Gurke sich nähert (vorher wackeln sie). Äpfel rollen nicht |
| `drops` | `[x, alle_frames, phase]` + `dropKind` | Dinge von oben mit rotem Schatten (`topf`, `becher`, `apfel` …) |
| `throwers` | `[x, y, alle_frames, phase]` | Wurst-Werfer. `throwRange` begrenzt die Wurfweite, `throwSlow` multipliziert das Intervall. Werfer außerhalb des Bilds werfen nicht |
| `flames` | `[x, "up"/"left", länge, periode, an_anteil, phase, y?]` | Flammendüse, glüht vor dem Feuern |
| `boards`, `water` | `[x, w, ziel_x, tempo]` | Surfbrett, fährt erst los, wenn die Gurke draufsteht; `water: true` macht den Boden tödlich |
| `gpads`, `rpads` (`gpad`) | `[von, bis]` | Pfeil-Felder: Schwerkraft nach oben bzw. zurück nach unten |
| `climb` | `true` | Wände und Decke beklettern (Panzer-Arena) |
| `tower` | negativer y-Wert | vertikaler Aufstieg mit Kamera nach oben (5-3). Dazu `tramps` `[x, y]` (Trampoline), `pickles` `[x, y]` (Essiggürkchen, +2 Aura), Durchfallen mit ↓ |
| `tires` | Frames | alte Reifen fliegen von der Seite (run) oder hüpfen über den Track (car), mit „!“-Warnung |

### 4.3 Tür-Tricks (`door`)

- `door.hops = [[bedingung, wert, ziel_x, ziel_y], …]`: Die Tür springt nacheinander weg.
  - `[">", x, …]`: wenn die Gurke x überschreitet.
  - `["near", r, …]`: wenn die Gurke näher als r an der Tür ist.
  - Kurzform: `run`/`to` für einen einzigen „>“-Sprung.
- `door.cp = [n, …]`: Nach dem n-ten Sprung entsteht ein Checkpoint, und die Tür bleibt nach einem Tod dort, wo sie war.
- `D.moved` (Zahl der Sprünge) steuert die `back`-Fallen bei `spikes` und `crush`.

### 4.4 Auto (`mode: "car"`)

| Schlüssel | Bedeutung |
|---|---|
| `track` | Liste von Segmenten; jedes Segment ist eine Polylinie `[[x, y], …]`. Lücken zwischen Segmenten sind Abgründe, ansteigende Enden sind Schanzen |
| `finish` | x der Ziellinie |
| `obst` | `[x, "kegel"/"fass"]` |
| `spikes`, `flames`, `saws`, `tires`, `cps` | wie oben, auf dem Track |

Nitroflaschen werden automatisch gesetzt: vor jeder Lücke und alle etwa 420 px, nur auf flacher Strecke und mit Abstand zu Hindernissen.

### 4.5 Teppich (`mode: "fly"`)

| Schlüssel | Bedeutung |
|---|---|
| `scroll` | Scrolltempo (Standard 1,2) |
| `sink` | Sinkgeschwindigkeit |
| `sea`, `seaColor` | Wasserhöhe und -farbe |
| `birds` | `[x, y, art, tempo]`, Art: `w` (Welle), `d` (Sturzflug), `h` (folgt langsam der Höhe der Gurke), `s` (schnell) |
| `towers` | `[x, breite, oberkante, hängend?]`, Säulen von unten oder von oben |
| `drops`, `dropKind` | wie oben |

### 4.6 Beispiel

```js
{ name:"Beispiel", w:1200,
  floor:[[0,400],[450,800],[800,850,-1],[850,1200]],      // Lücke bei 400–450, lila Bröckelboden 800–850
  plats:[[600,150,50]], spikes:[[700,720,680]],           // Stacheln klappen hoch, sobald x > 680
  crush:[[950,990,930,0,45]],                             // Stampfer + zweiter Block nach 45 Frames
  foes:[[520,470,620,.7,"knoblauch"]], trees:[[1050,3]],
  cps:[[820]], door:{x:1160,y:200,hops:[["near",50,900,200]],cp:[1]},
  tip:"Erst gucken, dann springen." }
```

## 5. Design-Regeln und Wünsche (bisher)

- **Schwierigkeit:** Die Bosse sollen leicht sein. Kein Wurf, während man draufspringt, keine Würfe von außerhalb des Bilds, keine waagerechten Blitzwürfe, nie zwei Würfe direkt hintereinander.
- **Überraschungen sind gewollt** (vor allem aus 2-1): plötzliche Abgründe, Dinge von oben, wegspringende Türen. Jede Falle muss beim zweiten Versuch schaffbar sein.
- **Öffentliche Seite:** eigene Figuren, keine Kopien bekannter Figuren, Logos oder Melodien. Bei Ideen aus anderen Spielen nur die Mechanik übernehmen.
- **Stil:** Neon/Vice, Pixel-Look, viele Partikel und Effekte, sanfte Sterbeanimation (Iris).
- **Texte im Spiel** sind deutsch und kindgerecht, mit Jugendsprache-Humor.

## 6. Bekannte Baustellen (Ideen für die Architektur)

- **`engine.js` ist ein Monolith:** eine Closure mit ~1200 Zeilen, Spielarten, Bosse und Zeichnen gemischt. Sinnvolle Schnitte wären Module pro Spielart (`run`/`car`/`fly`), pro Boss (`init`/`upd`/`draw`), für Effekte, HUD und Hintergründe. Dazu ein explizites State-Objekt statt Closure-Variablen.
- **Globales `VW`:** wird von `fitView()` gesetzt und überall gelesen.
- **Level-Arrays mit Positions-Parametern** sind schwer lesbar (`[x, y, r, ax, ay, per, ph]`). Benannte Felder oder ein kleiner Level-Editor würden helfen. Neue Parameter sind bisher hinten angehängt worden.
- **`EASE`, `throwSlow`, `E` bei Evelyn …:** Schwierigkeit ist an mehreren Stellen verteilt.
- **`koch`-Boss und `drawKoch`** sind unbenutzter Code.
- **Golden-Test vorhanden (Abschnitt 7), aber nur bis zum Phaser-Umbau gültig.** Vorher wurde mit Playwright-Skripten außerhalb des Repos getestet.

## 7. Testen

### Golden-Test (automatisch)

- Einmalig: `cd gurke && npm install && npx playwright install chromium`.
- `npm test` prüft alle 33 Level gegen `test/golden/`: pro Level der Zustand alle 30 Frames sowie 3 Bilder. Deterministisch durch `test/harness/init.js` (festes `Math.random`).
- Die Eingaben sind synthetisch (`test/harness/run.mjs`): Godmode plus Sonder-Eingaben pro Level. Der Turm in 5-3 ist damit kaum abgedeckt.
- `npm run test:update` nur, wenn eine Verhaltensänderung gewollt ist. Das im Commit nennen.
- Ausprobieren: Server vorher mit `node test/server.mjs` starten, dann `node test/harness/try-level.mjs <n…>`.

- Lokal: `python3 -m http.server` im Repo-Wurzelverzeichnis, dann http://localhost:8000/gurke/?alle aufrufen. Der Worker braucht `http://`, nicht `file://`.
- In der Browser-Konsole beziehungsweise per Playwright:
  - `play(n)` startet ein Level; `window.__game` ist das laufende `G`.
  - `__game.debug.step()` rechnet einen Frame, `__game.debug.draw()` zeichnet.
  - `__game.debug.P`, `.C`, `.BS`, `.D`, `.PR`, `.CR`, `.SP`, `.NB`, `.TY`, `.cam`, `.fin`, `.dead`, `.deaths` lesen den Zustand.
  - `keys.R = true` usw. steuern.
  - `window.__god = 1` macht unverwundbar, nur für Tests.
- Bewährte Checks: Alle 33 Level ohne JS-Fehler laden (Smoke-Test). Pro geänderten Level einen Bot mit `keys` durchlaufen lassen, einmal mit und einmal ohne `__god`.

## 8. Arbeitsweise

- Jede Änderung bekommt eine neue Version (`VERSION` + `?v=`), die Commit-Message beginnt mit „Gurke X.YY: …“.
- Michael möchte, dass Änderungen direkt nach `main` gemergt werden, nicht als offene PRs warten.
- Viele Pushes kurz hintereinander können sich bei GitHub Pages gegenseitig abbrechen. Lieber bündeln.
