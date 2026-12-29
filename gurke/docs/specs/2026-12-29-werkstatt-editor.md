# Spec: Werkstatt-Editor (Leveleditor Stufe 2)

Status: freigegeben (2026-12-29)

## Ziel

Level direkt in der Werkstatt bauen: Objekte anklicken, ziehen, hinzufügen, löschen und ihre Werte bearbeiten; jede Änderung landet sofort in der Level-Datei (`src/levels/worldN.ts` bzw. `bonus.ts`) und ist über das Live-Neuladen aus Stufe 1 gleich spielbar. Der Code-Editor bleibt gleichwertig nutzbar: die Dateien bleiben lesbar und von Hand bearbeitbar.

## Nicht-Ziele

- Kein Bearbeiten im laufenden Spiel: bearbeitet wird im eigenen Modus mit stehendem Spiel.
- Kein Anlegen, Löschen oder Umsortieren ganzer Level; keine neuen Objekt-Arten oder Engine-Funktionen (nur, was das Schema schon kennt).
- Keine Bearbeitung von `track` (Auto-Strecken als Polylinien), `door.hops` und `boss` per Ziehen; diese nur als Werte im Panel bzw. weiter im Code.
- Nichts auf der öffentlichen Seite, keine Touch-Bedienung, kein Mehrbenutzer-Betrieb.
- Keine Verhaltensänderung des Spiels; der Golden-Test bleibt gleich (außer der Editor wird bewusst benutzt, um ein Level zu ändern).

## Entscheidungen

- **Bearbeiten-Modus mit `E`** (Michael, 2026-12-29): `E` hält das Spiel an und zeigt das Level so, wie es geladen wird (alle Objekte an ihrer Startposition, Gurke am Start bzw. an ihrer letzten Stelle); nochmal `E` startet das Level an der zuletzt gewählten Stelle. Bewegte Dinge sind so greifbar, und es ist klar, was gespeichert wird.
- **Allgemein aus dem Schema** (Michael): Was auswählbar ist und welche Felder das Panel zeigt, kommt aus `src/levels/schema.ts` (`LIST_FIELDS`, `OBJECT_KEYS`, `SCALARS`); jeder Listen-Eintrag ist auswählbar, verschiebbar, kopierbar (`D`) und löschbar (`Entf`). Neue Schema-Felder erscheinen damit ohne Editor-Änderung.
- **Griffe nach Bedeutung der Felder:** `x`/`y` verschieben das Objekt; `from`/`to` haben je einen Griff für die Kanten (Böden, Stacheln, Stampfer, Gegner-Laufbereich, Bretter `x`/`toX`); Auslöser (`trig`) und Fall-Kanten (`fall`) haben einen eigenen senkrechten Griff; Sägen und Plattformen zusätzlich einen Griff für die Bahn (`ax`/`ay`). Die Tür (`door.x`/`y`) ist verschiebbar. Was keinen Griff hat, geht über das Panel.
- **Palette zum Hinzufügen:** Liste aller Schema-Listen mit sinnvollen Startwerten je Art (z. B. Säge `r 10, ax 0, ay 30, per 120, ph 0`), eingefügt an der Mausposition.
- **Panel:** zeigt die Felder des gewählten Objekts (Zahlen, Texte, `kind` als Auswahl, wo die Werte bekannt sind) sowie die Einzelwerte des Levels (`w`, `name`, `tip` …); Änderung mit Enter/Verlassen des Feldes.
- **Einrasten auf 5** (Michael): beim Ziehen werden Werte auf Vielfache von 5 gerundet, mit gehaltener Alt-Taste pixelgenau. (Im Bearbeiten-Modus setzt Alt + Klick die Gurke nicht; das gilt nur im Spiel-Modus.)
- **Sofort speichern + Undo** (Michael): jede abgeschlossene Änderung (Loslassen, Panel-Wert, Hinzufügen, Löschen) geht als ein Schritt an den Dev-Server und wird in die Datei geschrieben; `Strg+Z` / `Strg+Umschalt+Z` (bzw. `Cmd`) machen rückgängig/wiederholen (Verlauf im Browser, solange die Seite offen ist). Git ist das Sicherheitsnetz.
- **Zurückschreiben über den Vite-Dev-Server:** ein kleines Vite-Plugin (nur `serve`, nicht im Build) nimmt Änderungen als „Level `<id>`, Pfad, neuer Wert“ entgegen, findet das Level-Objekt per TypeScript-Syntaxbaum (`typescript` ist schon Dev-Abhängigkeit) und ersetzt **nur die betroffene Stelle** (Zahl, Listen-Eintrag, Feld); danach Prettier auf die Datei. Kommentare und Formatierung des Rests bleiben erhalten. Das Plugin akzeptiert nur Dateien unter `src/levels/` und nur Anfragen von `localhost`.
- **Prüfen vor dem Schreiben:** das geänderte Level läuft vor dem Schreiben durch `validateLevel`; ungültige Änderungen werden abgelehnt und als Meldung gezeigt, die Datei bleibt unverändert.

## Akzeptanzkriterien

- `npm run dev`, `?werkstatt=2-3`, `E`: Spiel steht, Objekte zeigen Griffe; einen Stampfer ziehen und loslassen → in `src/levels/world2.ts` stehen die neuen, auf 5 gerundeten Werte, `git diff` zeigt nur diese Zeile(n); nochmal `E` → das Level läuft mit dem verschobenen Stampfer.
- Hinzufügen einer Säge aus der Palette und Löschen eines Stachels erscheinen als genau ein neuer bzw. ein entfernter Listen-Eintrag in der Datei; Kommentare in der Datei sind danach noch da.
- `Strg+Z` nach einer Änderung stellt die Datei Byte für Byte wieder her (geprüft gegen den Stand davor); `Strg+Umschalt+Z` stellt die Änderung wieder her.
- Ein ungültiger Panel-Wert (z. B. Text in einem Zahlenfeld, unbekannter `kind`) wird abgelehnt: Meldung, Datei unverändert.
- Alle 33 Level lassen sich im Bearbeiten-Modus öffnen, ohne Seitenfehler; für jede Listen-Art im Schema funktioniert Auswählen, Verschieben und Hinzufügen (automatischer Test).
- `npm run build`: kein Editor- und kein Plugin-Code in `dist/` (`npm run werkstatt:check`).
- `npm test`, `npm run test:werkstatt`, `npm run typecheck`, `npm run format:check`, `npm run names:check` grün; Golden-Zustand unverändert.
- Michael baut damit ein Stück Level um und findet es hilfreich (Abnahme von Hand).

## Risiken

- **Zurückschreiben zerstört die Datei** (falsche Stelle, kaputte Syntax): Änderungen per Syntaxbaum an genau einer Stelle, danach erneut parsen und `validateLevel`; schlägt das fehl, wird nicht geschrieben. Tests vergleichen Dateien vor/nach (Hin- und Rückweg per Undo bytegleich).
- **Level-Zuordnung:** Level werden über Reihenfolge nummeriert, nicht über Namen; das Plugin findet ein Level über Datei + Index im Welt-Array (bzw. `BONUS`) und prüft zusätzlich den Namen, damit eine gleichzeitige Handänderung nicht das falsche Level trifft.
- **Werte, die die Engine beim Laden umrechnet** (z. B. `per / ease`, abgeleitete Felder): der Editor arbeitet nur mit den Rohwerten aus der Datei (`game.level`), nie mit Laufzeit-Objekten.
- **Gleichzeitiges Bearbeiten im Code-Editor:** das Plugin liest die Datei bei jeder Änderung frisch; Undo stellt nur eigene Schritte zurück und bricht ab (mit Meldung), wenn die Stelle inzwischen anders aussieht.
- **Sicherheit des Dev-Endpunkts:** nur Dev-Server, nur `localhost`, nur Pfade unter `src/levels/`, keine beliebigen Dateinamen aus der Anfrage.

## Offene Fragen

- Keine.
