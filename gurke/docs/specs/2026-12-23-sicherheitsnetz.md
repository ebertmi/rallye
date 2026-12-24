# Spec: Sicherheitsnetz (Phase 0)

Status: freigegeben (2026-12-23)

## Ziel

Ein lokaler, deterministischer Golden-Test (`npm test` in `gurke/`), der das heutige Verhalten aller 33 Level festhält. In Phase 1 meldet er jede unbeabsichtigte Verhaltens- oder Zeichenänderung. Damit können günstige Modelle umbauen, ohne dass Fehler erst beim Spielen auffallen.

## Nicht-Ziele

- Keine Änderung am Spielcode (`*.js`, `index.html`). Falls ein Test-Haken unvermeidbar ist, nur ohne Einfluss auf das Spiel und ausdrücklich im Plan begründet.
- Kein CI auf GitHub, nur lokal.
- Kein Aufnahmemodus für echte Durchläufe, kein Beweis, dass Level schaffbar sind.
- Kein Vite, kein TypeScript, kein Phaser. Das Spiel selbst läuft weiter ohne Build.
- Den Golden-Test über Phase 2 hinaus zu retten ist kein Ziel. Mit Phaser ändern sich interne Namen und Physik, dafür gibt es später eigene Tests.

## Entscheidungen

- **Werkzeug:** `gurke/package.json` mit `@playwright/test` (Chromium) als einziger Abhängigkeit. Das Spiel wird über einen kleinen Node-Server ausgeliefert, damit keine weiteren Pakete nötig sind und der Web Worker über `http://` läuft. Node 24 und Playwright sind lokal vorhanden.
- **Determinismus von außen:** Ein Init-Skript in Playwright ersetzt `Math.random` durch einen Zufallsgenerator mit festem Startwert, der pro Level neu startet. Dazu kommen eine feste Fenstergröße (ergibt `VW = 400`) und ein fester Speicherstand in `localStorage` (alle Level geschafft, Cape 1, damit Doppelsprung und Gleiten aktiv sind; Ton aus). Externe Anfragen (Google Fonts) werden blockiert, damit Screenshots offline gleich bleiben.
- **Taktung durch den Test:** Die `requestAnimationFrame`-Schleife des Spiels wird angehalten (`G.setPaused(true)`), danach treibt der Test die Frames selbst über `__game.debug.step()` und zeichnet für Screenshots über `debug.draw()`. Damit ist das Ergebnis unabhängig von der Geschwindigkeit des Rechners.
- **Eingaben:** Synthetische Eingabe-Skripte pro Spielart (`run`, `car`, `fly`, Boss-Arena), zum Beispiel rechts laufen, in festen Abständen springen und F drücken. `window.__god = 1`, etwa 1500 Frames pro Level. Fällt die Gurke unter den Bildschirm, darf das Testskript sie deterministisch zurücksetzen, damit der Lauf weiter Code abdeckt.
- **Vergleich, Teil 1 (Zustand):** Alle 30 Frames ein Schnappschuss der relevanten Zustände (Gurke/Auto, Kamera, Tür, Boss, Gegner, Geschosse, Fallen, Tode, Ziel). Zahlen werden auf 3 Nachkommastellen gerundet, damit umgestellte Rechenreihenfolgen im Refactoring nicht als Fehler gelten. Die Ergebnisse liegen als JSON pro Level in `gurke/test/golden/` und werden committet.
- **Vergleich, Teil 2 (Bild):** Wenige Screenshots pro Level (etwa Frame 1, Mitte, Ende) über die Screenshot-Vergleiche von Playwright, mit kleiner Pixeltoleranz.
- **Fehler im Spiel:** Jeder JS-Fehler (`pageerror`) in irgendeinem Level lässt den Test scheitern. Das ersetzt den bisherigen manuellen Smoke-Test.
- **Golden-Dateien aktualisieren:** Nur über `npm run test:update`, und nur wenn ein Plan eine Verhaltensänderung ausdrücklich erlaubt. Im Commit wird das genannt.

## Akzeptanzkriterien

1. `cd gurke && npm install && npm test` läuft auf dem unveränderten Spiel grün, und zwar zweimal hintereinander (Determinismus), in unter 3 Minuten.
2. **Mutationsprobe Physik:** Wird testweise `JV = -8.2` auf `-8.3` geändert, wird der Test rot und nennt Level und Frame der ersten Abweichung.
3. **Mutationsprobe Zeichnen:** Wird testweise eine Theme-Farbe in `THEMES` geändert, scheitert mindestens ein Screenshot-Vergleich, der Zustandsvergleich bleibt grün.
4. **Mutationsprobe Fehler:** Ein eingebauter `throw` in einem Boss-`upd` lässt den Test mit dem betroffenen Level scheitern.
5. Alle 33 Level werden durchlaufen, und jede Spielart sowie jeder der 8 Bosse kommt mindestens einmal an die Reihe (vom Test protokolliert).
6. Beschrieben in `gurke/README.md` (Abschnitt 7 Testen) und als globaler Prüfbefehl in `gurke/docs/WORKFLOW.md`. `node_modules/` und Playwright-Ausgaben stehen in `.gitignore`. `gurke/test/` und `gurke/package*.json` sind vom Pages-Deploy ausgeschlossen.

## Risiken

- **Versteckter Nichtdeterminismus** (`setTimeout` in `engine.js` nur für Töne, `performance.now` in `app.js` nur für die Oberfläche): Kriterium 1 (zweimal grün) deckt das auf. Bei Bedarf werden auch Timer im Init-Skript ersetzt.
- **Synthetische Eingaben decken wenig ab** (Gurke hängt an einer Wand fest, Boss wird nie getroffen): Die Abdeckung pro Level wird protokolliert (maximales x, Boss-Treffer). Bei schwacher Abdeckung bekommt ein Level ein eigenes Eingabe-Skript.
- **Unruhige Screenshots** durch Partikel oder Zufall in den Zeichenfunktionen: Der Zufall ist ohnehin festgelegt. Bleibt es trotzdem unruhig, wird die Toleranz pro Level erhöht statt den Vergleich abzuschalten.
- **Zu enge Kopplung an interne Namen:** Der Test liest nur über das vorhandene `debug`-Objekt. Phase 1 muss dieses Objekt (oder einen Adapter dafür) erhalten, das wird in der Phase-1-Spec festgelegt.

## Offene Fragen

- Keine.
