// Einstieg: verdrahtet Knöpfe, startet den Titelbildschirm und stellt die Test-Schnittstelle bereit
import { sound } from "./audio/index.ts";
import { VERSION } from "./version.ts";
import { $, toTitle, toMap, renderMap, syncMute } from "./app/screens.ts";
import { setSaveData, save, levelByN, unlocked } from "./app/progress.ts";
import { play, keys, quit } from "./app/game.ts";
import { bootPhaser } from "./phaser/host.ts";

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

document.querySelectorAll(".vno").forEach((e) => {
  e.textContent = VERSION;
});

/* Phaser starten; erst danach können Level laufen */
bootPhaser($("cv") as HTMLCanvasElement).then(() => {
  if (/[?&]level=(\d+)/.test(location.search)) {
    const n = Number(/[?&]level=(\d+)/.exec(location.search)[1]);
    if (n >= 1 && n <= 33 && unlocked(n)) play(n);
  }
  if (import.meta.env.DEV) {
    const match = /[?&]werkstatt=([^&]+)/.exec(location.search);
    if (match) import("./werkstatt/index.ts").then((w) => w.startWerkstatt(decodeURIComponent(match[1])));
  }
  /* Schnittstelle für Tests und Konsole */
  Object.assign(window, { play, levelByN, keys });
});
