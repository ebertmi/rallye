// @ts-check
// Einstieg: verdrahtet Knöpfe, startet den Titelbildschirm und stellt die Test-Schnittstelle bereit
import { sound } from "./audio/index.js";
import { VERSION } from "./version.js";
import { $, toTitle, toMap, renderMap, syncMute } from "./app/screens.js";
import { setSaveData, save, levelByN, unlocked } from "./app/progress.js";
import { play, keys, quit } from "./app/game.js";

/* ---------- Knöpfe ---------- */
$("play").onclick = () => {
  sound.ctx();
  sound.sfx("click");
  toMap();
};
$("toTitle").onclick = () => toTitle();
$("gBack").onclick = quit;
$("reset").onclick = () => {
  if (confirm("Wirklich den ganzen Fortschritt und alle Aura löschen?")) {
    setSaveData({ best: {} });
    save();
    renderMap();
  }
};
$("mute").onclick = $("gMute").onclick = () => {
  sound.setMuted(!sound.muted);
  syncMute();
};
syncMute();
toTitle();
if (/[?&]level=(\d+)/.test(location.search)) {
  const n = Number(/[?&]level=(\d+)/.exec(location.search)[1]);
  if (n >= 1 && n <= 33 && unlocked(n)) play(n);
}

document.querySelectorAll(".vno").forEach((e) => {
  e.textContent = VERSION;
});

/* Schnittstelle für Tests und Konsole */
Object.assign(window, { play, levelByN, keys });
