---
name: spec
description: Schreibt eine kurze Spezifikation (Was und warum) für ein Gurke-Vorhaben nach gurke/docs/specs/. Nutzen, wenn Michael ein neues Vorhaben, eine Phase oder ein größeres Feature beginnen will.
argument-hint: <thema>
---

# /spec – Spezifikation schreiben

Thema: $ARGUMENTS

1. Lies `gurke/docs/WORKFLOW.md`, `gurke/README.md` und vorhandene Specs in `gurke/docs/specs/`. Sieh dir den betroffenen Code nur so weit an, wie es für das Was nötig ist.
2. Kläre offene Entscheidungen mit Michael: höchstens 4 Fragen in einem `AskUserQuestion`-Aufruf, jeweils mit Empfehlung. Was sich aus Code oder Doku ergibt, nicht fragen.
3. Schreibe `gurke/docs/specs/JJJJ-MM-TT-<thema>.md` (heutiges Datum, Thema als kurzer kebab-case) mit genau diesen Abschnitten, knapp gehalten (Ziel: 1–2 Bildschirmseiten):
   - **Ziel** – ein bis drei Sätze.
   - **Nicht-Ziele** – was ausdrücklich nicht dazugehört.
   - **Entscheidungen** – getroffene Festlegungen mit je einem Satz Begründung.
   - **Akzeptanzkriterien** – prüfbar formuliert (Befehl, Testergebnis, sichtbares Verhalten).
   - **Risiken** – und wie wir sie abfangen.
   - **Offene Fragen** – falls welche bleiben.
4. Kein Implementierungsplan, keine Aufgabenliste: das macht `/tasks`.
5. Zeige Michael die Kernpunkte in wenigen Zeilen und frage nach Freigabe. Nach Freigabe: Status-Zeile `Status: freigegeben (Datum)` oben eintragen und committen (`Gurke Refactor: Spec <thema>`).
