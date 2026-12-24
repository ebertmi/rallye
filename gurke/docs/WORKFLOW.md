# Workflow: Spec → Plan → Umsetzung → Review

Leichtgewichtig, alles als Markdown im Repo. Ziel: teure Modelle denken (Spec, Plan, Review), günstige Modelle tippen (Umsetzung).

```
/spec <thema>      →  docs/specs/JJJJ-MM-TT-<thema>.md   (Was und warum; von Michael freigegeben)
/tasks <spec>      →  docs/plans/JJJJ-MM-TT-<thema>.md   (Wie; kleine Aufgaben mit Modell-Stufe)
/implement <plan>  →  Subagents setzen Aufgabe für Aufgabe um, Orchestrator prüft und committet
/code-review high  →  eingebauter Review des Branches vor dem Merge (danach ggf. /simplify)
```

## Rollen

| Wer | Modell | Macht |
|---|---|---|
| Hauptsitzung (Orchestrator) | Opus | Spec, Plan, Prüfung jeder Aufgabe, schwierige Aufgaben selbst, Commits |
| `gurke-implementer` (Subagent) | Haiku oder Sonnet, je Aufgabe | genau eine Plan-Aufgabe umsetzen, Prüfung laufen lassen, berichten |

Faustregel für die Modell-Stufe einer Aufgabe:
- **haiku**: rein mechanisch, Ergebnis vollständig im Plan beschrieben (Code verschieben, umbenennen, Daten umwandeln per Skript).
- **sonnet**: klar umrissen, aber mit kleinen Entscheidungen (neues Modul nach Vorgabe, Test schreiben, Phaser-Szene nach Muster).
- **opus**: Architektur-Schnitte, Zustandsumbau, alles, wo der Plan nicht jede Entscheidung vorwegnehmen kann. Macht der Orchestrator selbst.

## Regeln

- **Branch:** Der Umbau läuft auf `gurke-refactor`. `main` bleibt die Live-Seite; während des Umbaus sind dort keine Level-Änderungen geplant.
- **Nicht öffentlich:** `gurke/docs/` und `.claude/` werden vom Pages-Deploy ausgeschlossen (`.github/workflows/pages.yml`).
- **Version:** Auf dem Branch wird die Version (`npm run bump`) nicht pro Commit erhöht, sondern einmal beim Merge nach `main`.
- **Commits auf dem Branch:** `Gurke Refactor: <Aufgabe>` (eine Aufgabe = ein Commit).
- **Sicherheitsnetz:** Prüfbefehl: `cd gurke && npm test && npm run names:check`. Sobald der Golden-Test (Phase 0) existiert, muss jede Umbau-Aufgabe ihn bestehen. Verhaltensänderungen sind im Umbau nicht erlaubt, außer der Plan sagt es ausdrücklich.
- **Plan = Zwischenstand:** Erledigte Aufgaben werden im Plan abgehakt (`- [x]`). Eine neue Sitzung macht einfach mit `/implement <plan>` weiter.

## Roadmap

1. **Phase 0 – Sicherheitsnetz:** deterministischer Golden-Test aller 33 Level (Playwright, festes `Math.random`, aufgezeichnete Eingaben).
2. **Phase 1 – Umbau ohne Verhaltensänderung:** Zustandsobjekt statt Closure, Module pro Spielart/Boss/Effekt, Level mit benannten Feldern.
3. **Phase 2 – Phaser:** erst eine Welt als Probe, dann Rest; Level-Editor bzw. Tiled für das Leveldesign.
