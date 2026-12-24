# Hinweise für Claude Code – Rette die Gurke

Die ausführliche Doku (Architektur, Level-Format, Bosse, Audio, Tests) steht in [README.md](README.md). Lies sie vor größeren Änderungen.

Wichtigste Regeln:
- Bei **jeder** Änderung die Version mit `npm run bump` erhöhen (pflegt `src/version.js` und die Import-Map in `index.html`; nichts von Hand ändern). Commit-Messages beginnen mit „Gurke X.YY: …“.
- Code sind ES-Module unter `src/` (kein Build; nur `tracker.js` bleibt klassisches Skript im Wurzelordner). Jede Datei beginnt mit `// @ts-check`. Neue oder umbenannte Dateien: `npm run importmap`.
- Vor dem Commit: `npm test`, `npm run typecheck`, `npm run format` (in `gurke/`). Der Golden-Test ersetzt den manuellen Smoke-Test. `npm run test:update` nur bei gewollter Verhaltensänderung, dann die Golden-Dateien mit committen und das in der Commit-Message nennen.
- Die Reihenfolge der `Math.random`-Aufrufe ist Teil des Verhaltens (Golden-Test): nicht verschieben, zusammenfassen oder hinzufügen, ohne es zu wollen.
- Öffentliche Seite: nur eigene Figuren und eigene Melodien, keine Logos oder Kopien bekannter Spiele.
- Bosse sollen eher leicht sein. Fiese Überraschungen in normalen Leveln sind erwünscht, müssen aber beim zweiten Versuch schaffbar sein.
- `AU.sfx(name)` bleibt bei unbekanntem Namen stumm: neue Töne in `SFX` in `src/audio/sfx.js` anlegen.
- Geänderte Level mit einem Bot durchspielen (`window.__god = 1` nur zum Testen).
- Michael möchte Änderungen direkt nach `main` gemergt haben.

## Größere Umbauten

Ablauf und Rollen: [docs/WORKFLOW.md](docs/WORKFLOW.md): `/spec` → `/tasks` → `/implement` → `/code-review`.
- Eigener Branch, Commits heißen `Gurke Refactor: …` (eine Aufgabe = ein Commit). Die Version wird erst beim Merge nach `main` erhöht.
- Nächster Schritt: Phaser (Phase 2).
