---
name: tasks
description: Macht aus einer freigegebenen Gurke-Spec einen Umsetzungsplan mit kleinen, einzeln prüfbaren Aufgaben samt Modell-Stufe (haiku/sonnet/opus) in gurke/docs/plans/. Nutzen nach /spec, vor /implement.
argument-hint: <pfad-zur-spec>
---

# /tasks – Umsetzungsplan schreiben

Spec: $ARGUMENTS (fehlt sie, nimm die neueste freigegebene in `gurke/docs/specs/`).

1. Lies Spec, `gurke/docs/WORKFLOW.md` und den betroffenen Code gründlich. Der Plan wird von günstigen Modellen ohne Vorwissen ausgeführt: alle Entscheidungen fallen **jetzt**.
2. Schreibe `gurke/docs/plans/<gleicher-name-wie-spec>.md`:

   ```markdown
   # Plan: <thema>
   Spec: ../specs/<datei>.md
   Prüfbefehl (global): `<befehl>`   ← z. B. npm test; vor Phase 0 der manuelle Smoke-Test

   ## Kontext für alle Aufgaben
   <5–15 Zeilen: Projektregeln, Dateilage, Konventionen, die jede Aufgabe kennen muss>

   - [ ] **T1: <Titel>**
     - Modell: haiku | sonnet | opus
     - Dateien: <genaue Pfade, neu/geändert>
     - Schritte: <nummeriert, konkret; Code-Schnipsel, Funktionsnamen, Zielstruktur>
     - Prüfung: <Befehl + erwartetes Ergebnis>
     - Nicht anfassen: <was ausdrücklich unverändert bleibt>
   ```

3. Regeln für Aufgaben:
   - Eine Aufgabe = ein Commit, in 5–30 Minuten machbar, danach ist alles grün.
   - Jede Aufgabe steht für sich: keine Verweise wie „siehe oben“, außer auf den Abschnitt „Kontext für alle Aufgaben“.
   - Modell-Stufe nach der Faustregel in `WORKFLOW.md`. Im Zweifel die Aufgabe kleiner schneiden statt höher einstufen.
   - Reihenfolge so, dass frühe Aufgaben das Risiko senken (Tests zuerst).
4. Lies den Plan einmal als „Haiku ohne Kontext“ gegen: Fehlt irgendwo eine Entscheidung? Dann ergänzen.
5. Zeige Michael Anzahl der Aufgaben, Verteilung der Modell-Stufen und die riskantesten Schritte. Nach Freigabe committen (`Gurke Refactor: Plan <thema>`).
