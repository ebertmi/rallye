# Spec: Phaser für alle Welten

Status: freigegeben (2026-12-24, Michael: „Stück für Stück alles anpassen und umbauen“, ohne Handtest, nur auf dem Branch)

## Ziel

Alle 33 Level zeichnen ihre Spielwelt über Phaser-Ansichten (Texturen, TileSprites, wo nötig `Graphics` pro Bild), wie Welt 1 nach der Probe. Die Leinwand-Schicht zeichnet danach nur noch die Anzeigen (HUD, Banner, Pause, Iris).

## Nicht-Ziele

- Keine Änderung an Logik, Physik, Leveln oder Zufallsfolgen; kein neues Aussehen.
- HUD/Menüs nicht als Phaser-Objekte (kommt mit Editor/Menüs).
- Kein Merge nach `main`, keine Versionserhöhung, kein Push: Michael prüft später.
- Den alten Zeichencode nicht löschen: er ist die Referenz für den Gleichheitstest.

## Entscheidungen

- **Gleichheitstest zuerst:** Ein neuer Test zeichnet denselben Zustand einmal über die Ansichten und einmal nur mit der Leinwand-Schicht (alter Code) und vergleicht die Bilder mit Toleranz, an vielen Stellen im Level und nach einem erzwungenen Tod. Der Golden-Test sieht nur 3 Bilder je Level ohne Tod; günstige Modelle brauchen ein dichteres Netz.
- **Freischalten nach Lücken statt nach Welt:** Die Regel „nur Welt 1“ entfällt; ein Level nutzt Phaser, sobald `nativeViewGaps` leer ist. Hintergrund-Arten außer `hills` zählen als Lücke.
- **Reihenfolge nach Nutzen:** Hintergründe zuerst (schalten fünf Level frei), dann Fallen/Objekte nach Häufigkeit, dann Bosse einzeln, zuletzt die Modi Auto und Teppich.
- **Eine Aufgabe = eine Art von Inhalt**, damit jede Bildänderung klar einer Ursache zugeordnet ist.

## Akzeptanzkriterien

- `nativeViewGaps` ist für alle 33 Level leer (Ausgabe per `window.__logViews`).
- Golden-Zustand (`test/golden/*.json`) gegenüber `main` unverändert.
- Gleichheitstest grün für alle Level.
- Bildänderungen je Aufgabe nur in den Leveln, die in dieser Aufgabe freigeschaltet werden; vom Orchestrator angesehen, Übersicht für Michael gesammelt.
- `npm test`, `typecheck`, `format:check`, `names:check` grün; `/code-review high` am Ende ohne offene wichtige Befunde.
- Messung Handy-Ansicht (20 Mbit/s, CPU ÷ 4): alle Level-Arten 60 fps ohne wiederkehrende Ausreißer.

## Risiken

- **Gleichheitstest zu streng/zu lasch:** Kantenglättung und gestufte Animationen weichen pixelweise ab. Toleranz pro Pixel und Anteil abweichender Pixel festlegen und an Welt 1 kalibrieren; echte Fehler (fehlendes Objekt, falsche Farbe) betreffen viele Pixel an einer Stelle → zusätzlich größte zusammenhängende Abweichung begrenzen.
- **Zustand im Zeichencode** (wie `runPhase`): vor jeder Aufgabe den betroffenen Zeichencode auf Zuweisungen an `game`/Objekte prüfen (Hinweis im Aufgabentext); Golden-Zustand fängt Reste ab.
- **Leistung bei vielen `Graphics` pro Bild** (Sägen, Wasser, Feuer): nach den Aufgaben mit vielen bewegten Teilen messen.
