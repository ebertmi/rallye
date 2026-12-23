# Hinweise für Claude Code – Rette die Gurke

Die ausführliche Doku (Architektur, Level-Format, Bosse, Audio, Tests) steht in [README.md](README.md). Lies sie vor größeren Änderungen.

Wichtigste Regeln:
- Bei **jeder** Änderung `VERSION` in `app.js` und alle `?v=N` in `index.html` erhöhen (1.77 ↔ `?v=77`). Commit-Messages beginnen mit „Gurke X.YY: …“.
- Kein Build, keine Abhängigkeiten: klassische Skripte, Reihenfolge `tracker.js`, `audio.js`, `engine.js`, `levels.js`, `app.js`.
- Öffentliche Seite: nur eigene Figuren und eigene Melodien, keine Logos oder Kopien bekannter Spiele.
- Bosse sollen eher leicht sein. Fiese Überraschungen in normalen Leveln sind erwünscht, müssen aber beim zweiten Versuch schaffbar sein.
- `AU.sfx(name)` bleibt bei unbekanntem Namen stumm: neue Töne in `SFX` in `audio.js` anlegen.
- Nach Änderungen: alle 33 Level laden ohne JS-Fehler (`play(n)`, `__game.debug.step()`), geänderte Level mit einem Bot durchspielen (`window.__god = 1` nur zum Testen).
- Michael möchte Änderungen direkt nach `main` gemergt haben.

## Umbau auf Branch `gurke-refactor` (Ausnahmen)

Der große Umbau (Sicherheitsnetz → Refactoring → Phaser) läuft auf `gurke-refactor`, nicht auf `main`. Ablauf und Rollen: [docs/WORKFLOW.md](docs/WORKFLOW.md) (`/spec` → `/tasks` → `/implement` → `/code-review`).
- Auf dem Branch: keine Versionserhöhung pro Commit, Commits heißen `Gurke Refactor: …`. Version wird einmal beim Merge nach `main` erhöht.
- Die Regel „kein Build, keine Abhängigkeiten“ gilt auf dem Branch nicht mehr, sobald die Spec es festlegt. Ziel-Engine ist Phaser.
- Bis zum Merge gelten die Doku in README.md und die Regeln oben weiter für `main`.
- Auf dem Branch ersetzt `cd gurke && npm test` den manuellen Smoke-Test.
