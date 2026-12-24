# Spec: Sprechende Namen (Phase 1b)

Status: freigegeben (2026-12-24)

## Ziel

Alle Namen, die über eine Funktion oder Datei hinaus gelten, sind sprechend und englisch: das Zustandsobjekt, seine Felder, die Felder der Laufzeitobjekte (Gurke, Boss, Gegner …), Parameter, Modul-Konstanten. Das Spiel verhält sich danach exakt wie vorher. Der Schritt kommt vor dem Merge nach `main`, damit Phase 1 sauber live geht und Phase 2 (Phaser) auf klaren Namen aufbaut.

## Nicht-Ziele

- Keine Änderung an Verhalten, Aussehen, Ton oder Level-Daten. Die Level-Felder (`schema.js`) sind schon benannt und bleiben.
- Daten-Werte bleiben, wie sie sind: Boss- und Gegnerarten (`"wurst"`, `"kraehe"`, `"knoblauch"`), Theme-Namen, Spieltexte. Kommentare bleiben deutsch.
- Kurze lokale Namen in Formeln und kleinen Rümpfen (`x`, `y`, `w`, `h`, `vx`, `vy`, `dx`, `t`, `i`, `a`, `b` als Zahlen) bleiben. Es geht um Namen mit Reichweite.
- Keine Umstrukturierung von Modulen oder Funktionen.

## Entscheidungen

- **Englische Bezeichner, camelCase.** Passt zu JS- und Phaser-APIs und zu den meisten bestehenden Funktionsnamen (`load`, `step`, `draw`). Listen im Plural (`foes`, `saws`), Konstanten in camelCase (`jumpVelocity` statt `JV`). Erlaubte Kürzel: `x`, `y`, `w`, `h`, `vx`, `vy`, `dx`, `dy`, `ctx`, `dpr`, `hp`, `rng`, `id`, `fx` (Effekte).
- **Das Zustandsobjekt heißt `game`.** `game.player.x`, `game.boss.hp`, `game.camera` lesen sich als das, was es ist: ein laufendes Level. Die Level-Daten heißen `game.level` (heute `S.L`).
- **Volle Tiefe:** Felder von `State` (`P` → `player`, `BS` → `boss`, `FO` → `foes`, `cx` → `ctx` …) und Felder der Laufzeitobjekte (`P.jl` → z. B. `jumpsLeft`, `P.sq` → `squash`, `b.t` → `timer` …). Parameter (`S` → `game`, `b` als Boss → `boss`, `B` → `bossType`), Modul-Konstanten (`VH`, `SPD`, `JV`, `SPLC` …) und die App-Module (`S` Speicherstand → `progress`, `G`, `cur`) gehören dazu. Die vollständige Namenstabelle steht im Plan und danach in README.
- **Typen zuerst, dann umbenennen per Werkzeug.** Erst bekommen `State` und die wichtigsten Laufzeitobjekte (`Player`, `Boss`, `Foe`, `Saw` …) echte JSDoc-Typen und jede Funktion `@param` mit diesen Typen. Dann benennt ein Skript mit dem TypeScript-Sprachdienst um (wie „Rename Symbol“ in der IDE), nicht Suchen-und-Ersetzen. Mit echten Typen meldet `npm run typecheck` jeden übersehenen alten Namen als Fehler.
- **Golden-Dateien ändern sich nur in den Schlüsseln, mit Beweis.** Die `debug`-Getter heißen danach wie die neuen Felder, der Test-Harness liest die neuen Namen. Die Golden-JSONs werden neu erzeugt. Ein Prüfskript wendet die Namenstabelle auf die alten Dateien an und vergleicht: Werte, Reihenfolge und Anzahl müssen exakt gleich sein, alle PNGs bytegleich. Das ist die einzige erlaubte Änderung unter `test/` und steht in der Commit-Message.
- **Reihenfolge der Zufallszahlen bleibt** (wie in Phase 1).
- **Test-Schnittstelle:** `window.play`, `window.levelByN`, `window.keys`, `window.__game` bleiben unter diesen Namen (Konsole, Tests).
- **Danach Merge** wie geplant: Handtest, `npm run bump` (1.78), Merge nach `main`.

## Akzeptanzkriterien

1. `npm test`, `npm run typecheck`, `npm run format:check`, `npm run importmap:check` grün.
2. Das Prüfskript meldet für alle 33 Golden-JSONs „gleich bis auf Umbenennung“; `git diff --stat` unter `test/golden/screens` ist leer.
3. `State` und die Typen der Laufzeitobjekte haben keine `any`-Felder mehr außer begründeten Ausnahmen (je mit Kommentar). Jede Engine-Funktion hat `@param {Game} game`.
4. Kein Feld von `State` und kein Feld von Gurke, Boss, Gegnern, Geschossen ist kürzer als 3 Zeichen außer den erlaubten Kürzeln. Prüfung per Skript über die Typen.
5. Keine Modul-Konstante oder exportierte Funktion mit Großbuchstaben-Kürzel (`VH`, `SPD`, `B` …); Ausnahme: echte Konstantenobjekte wie `THEMES`, `BOSS` dürfen in SCREAMING_CASE bleiben, wenn der Plan es so festlegt.
6. README (Abschnitt 3) und `CLAUDE.md` nennen die neuen Namen und die Namensregeln.

## Risiken

- **Umbenennen über `any` hinweg verfehlt Stellen.** Abfangen: Typen zuerst; Umbenennen erst, wenn die Typen keine `any` mehr haben; Typecheck plus Golden-Test als doppeltes Netz.
- **Gleicher Kurzname, verschiedene Bedeutung** (`b` ist mal Boss, mal Brett, mal Zahl; `t` mal Timer, mal Zeit). Abfangen: Umbenennen nur über Typen/Symbole, nie über Text; die Namenstabelle nennt je Typ, nicht je Buchstabe.
- **Golden-Dateien neu erzeugen könnte eine echte Verhaltensänderung verdecken.** Abfangen: das Prüfskript vergleicht alt (umgeschlüsselt) gegen neu exakt, bevor die neuen Dateien committet werden; Bilder bleiben bytegleich.
- **Großer Diff, schwer zu reviewen.** Abfangen: eine Aufgabe pro Typ bzw. Modulgruppe, jeweils grün; mechanische Umbenennung per Skript, das im Commit beschrieben wird.

## Offene Fragen

- Keine.
