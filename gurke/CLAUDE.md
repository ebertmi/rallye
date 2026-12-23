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
