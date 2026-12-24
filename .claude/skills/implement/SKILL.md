---
name: implement
description: Arbeitet einen Gurke-Plan aus gurke/docs/plans/ Aufgabe für Aufgabe ab, delegiert an den Subagent gurke-implementer mit der im Plan genannten Modell-Stufe, prüft jedes Ergebnis und committet. Nutzen, wenn Michael einen Plan umsetzen oder fortsetzen will.
argument-hint: <pfad-zum-plan> [bis Tn]
---

# /implement – Plan umsetzen

Plan: $ARGUMENTS (fehlt er, nimm den neuesten Plan mit offenen Aufgaben).

Du bist Orchestrator: Du delegierst, prüfst und committest. Du schreibst Code nur selbst bei `Modell: opus` oder wenn ein Subagent zweimal scheitert.

0. Prüfe: Branch ist `gurke-refactor` (oder der im Plan genannte), Arbeitsbaum sauber. Sonst anhalten und Michael fragen.

Für jede offene Aufgabe `- [ ]` der Reihe nach (bis zur angegebenen Aufgabe, sonst bis zum Ende):

1. **Delegieren** (bei `haiku`/`sonnet`): `Agent` mit `subagent_type: "gurke-implementer"` und `model` = Stufe aus dem Plan. Prompt = Abschnitt „Kontext für alle Aufgaben“ + der vollständige Aufgabentext, wörtlich kopiert + Pfad des Plans. Nicht zusammenfassen.
2. **Prüfen** (immer selbst, dem Bericht nicht blind trauen):
   - `git diff --stat` und `git diff`: nur die genannten Dateien geändert? Nichts aus „Nicht anfassen“ berührt? Kein toter Code, keine Debug-Reste?
   - Prüfbefehl der Aufgabe und den globalen Prüfbefehl selbst ausführen.
3. **Bei Problemen:** einmal an denselben Agent zurück (`SendMessage`) mit konkretem Befund. Scheitert es erneut: Änderungen mit `git checkout -- <dateien>` (bzw. neue Dateien löschen) verwerfen und die Aufgabe eine Stufe höher erneut delegieren bzw. bei `sonnet` selbst machen. Notiere im Plan unter der Aufgabe kurz, was schiefging (hilft beim Einstufen künftiger Pläne).
4. **Abschließen:** Aufgabe im Plan abhaken (`- [x]`), Code und Plan zusammen committen: `Gurke Refactor: T<n> <Titel>`.

Anhalten und Michael fragen, wenn: der Plan eine Entscheidung offenlässt, die das Verhalten des Spiels ändert; der Golden-Test eine Abweichung zeigt, die nicht im Plan steht; oder drei Aufgaben in Folge eskaliert werden mussten (dann ist der Plan zu grob).

Am Ende: kurzer Bericht (erledigte Aufgaben, Eskalationen, offene Punkte) und Hinweis auf `/code-review high` für den Branch, wenn eine Phase fertig ist.
