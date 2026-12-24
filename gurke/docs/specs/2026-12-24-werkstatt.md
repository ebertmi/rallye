# Spec: Level-Werkstatt (Leveleditor Stufe 1)

Status: freigegeben (2026-12-24)

## Ziel

Level schneller bauen und abstimmen: Michael (oder Claude) bearbeitet eine Level-Datei unter `src/levels/` im Code-Editor, und das laufende Spiel zeigt die Änderung beim Speichern sofort an derselben Stelle. Eine Einblendung macht Unsichtbares sichtbar (Koordinaten, Auslöser, Bahnen, Takte), und eine Zeitsteuerung erlaubt genaues Abstimmen von Sprüngen und Timings.

## Nicht-Ziele

- Kein Klicken/Ziehen von Objekten und kein Zurückschreiben in die Level-Datei: das ist Stufe 2 und bekommt eine eigene Spec, wenn Stufe 1 trägt.
- Kein Tiled, kein Kachel-Raster, keine Änderung am Level-Format.
- Nichts davon auf der öffentlichen Seite; keine Touch-Bedienung.
- Keine Level-Änderungen und keine Verhaltensänderung des Spiels: der Golden-Zustand bleibt gleich.

## Entscheidungen

- **Eigene Werkstatt statt Tiled** (Michael, 2026-12-24): unsere Level sind nicht kachelbasiert (freie Böden, Auslöser, Bahnen, Takte); Tiled zeigte nur Platzhalter, keine Bewegung, und bräuchte eine zweite Datenquelle bzw. einen Umwandler.
- **Nur im Dev-Server** (`npm run dev`): die Werkstatt hängt an `import.meta.env.DEV` und wird aus dem Build entfernt; Live-Neuladen braucht ohnehin Vites Hot Module Replacement.
- **Aufruf per Adresse** `?werkstatt=<id>` (z. B. `?werkstatt=2-3`, Bonus `★`): startet das Level direkt, ohne Menü, mit Godmode an (umschaltbar), Einblendung an.
- **Live-Neuladen an derselben Stelle:** speichert man eine Datei unter `src/levels/`, nimmt das Spiel die neuen Level-Daten (HMR, ohne Seiten-Neuladen) und startet das Level neu; die Gurke steht danach an ihrer letzten x-Position auf dem obersten Boden darunter (sonst am Start). Die Spielzeit (`frame`) beginnt wieder bei 0 – Takte und Auslöser verhalten sich wie beim echten Start; das bleibt bewusst so, damit nichts Unechtes abgestimmt wird.
- **Einblendung** (Taste `O` an/aus; ursprünglich `W`, kollidiert aber mit Springen), gezeichnet in der HUD-Schicht über dem Spiel: Raster alle 50 Einheiten mit Beschriftung; Mausposition in Spielkoordinaten (Klick kopiert `x, y` in die Zwischenablage); Böden mit `from`/`to`; Auslöse-Linien (Stacheln, Stampfer, Türsprünge) mit Wert; Bahnen bewegter Dinge (Sägen, bewegte Plattformen) als Linie samt aktueller Phase; Laufbereiche der Gegner (`from`–`to`); Takte von Flammen und Fall-Gegenständen als kleine Uhr; Checkpoints und Tür-Ziele. Was gezeigt wird, kommt aus `game` bzw. `game.level`, nicht aus Kopien.
- **Zeitsteuerung per Tasten:** Pause (`P`), Einzelbild (`.`), Zeitlupe ½ / ¼ / normal (`1`/`2`/`3`), Godmode an/aus (`G`), Level neu (`R`), Gurke an die Mausposition setzen (Alt + Klick; Umschalt ist im Spiel F). Eine kleine Leiste zeigt Level, Frame, Tempo und Godmode.
- **Prüfen beim Neuladen:** die neuen Daten laufen durch die vorhandene Level-Prüfung (`src/levels/validate.ts`); bei Fehlern bleibt das alte Level stehen und die Werkstatt zeigt die Meldung, statt abzustürzen.

## Akzeptanzkriterien

- `npm run dev`, dann `http://localhost:5173/?werkstatt=2-3`: Level 2-3 startet direkt mit Einblendung und Leiste; die Tasten aus „Zeitsteuerung“ wirken.
- Ändern und Speichern von `src/levels/world2.ts` (z. B. Stampfer verschieben): innerhalb von 1 s steht das geänderte Level im Spiel, die Gurke an ihrer letzten x-Position; die Seite lädt nicht neu (Konsole/Netzwerk zeigen nur HMR).
- Fehlerhafte Level-Daten (z. B. Tippfehler im Feldnamen): Meldung in der Werkstatt, das Spiel läuft mit dem alten Stand weiter.
- `npm run build`: `dist/` enthält keinen Werkstatt-Code (Prüfung per Suche nach einem Kennwort aus dem Werkstatt-Modul).
- `npm test`, `npm run typecheck`, `npm run format:check`, `npm run names:check` grün; Golden-Zustand unverändert.
- Ein automatischer Test startet den Dev-Server, öffnet `?werkstatt=1-1`, prüft Einblendung und Pause/Einzelbild (Frame zählt nur bei `.` weiter) und dass keine Seitenfehler auftreten.
- Michael baut damit testweise ein Stück Level um und findet es hilfreich (Abnahme von Hand).

## Risiken

- **Level-Daten werden beim Laden verändert** (Umwandlung in Laufzeit-Objekte): Neuladen muss von den frischen Daten ausgehen, nicht vom bisherigen `game`; abgefangen über einen sauberen Neustart des Levels mit den neuen Daten.
- **HMR erfasst nicht jede Abhängigkeit** (z. B. `LEVELS` wird in `progress.ts` zusammengesetzt): die Werkstatt hört gezielt auf Änderungen der Level-Module und holt die Liste neu; notfalls voller Neustart des Levels über `R`.
- **Einblendung verfälscht Bilder im Golden-Test:** sie existiert nur im Werkstatt-Modus (nur Dev-Server); der Golden-Test läuft gegen den Build, also ohne Werkstatt.
- **Gurke landet nach dem Neuladen in einer Wand oder über einem Abgrund:** Godmode ist in der Werkstatt standardmäßig an; Umschalt + Klick setzt sie neu.

## Offene Fragen

- Keine.
