// Spiel: Tastatur, Touch, Pause, Level starten, beenden und gewinnen
import { sound } from "../audio/index.ts";
import { runLevel } from "../engine/index.ts";
import { whenPhaserReady } from "../phaser/host.ts";
import { auraFor } from "../levels/meta.ts";
import { byId } from "./dom.ts";
import { saveData, save, levelByN, done, total, wornCape, formatSigned } from "./progress.ts";
import { hero } from "./art.ts";
import { toMap, showResult, ending } from "./screens.ts";

export const songFor = (L): [string, number] => [
  L.boss && L.boss.kind === "prinzessin"
    ? "chef"
    : L.boss
      ? "boss"
      : L.mode === "fly"
        ? "fly"
        : L.mode === "car"
          ? "cool"
          : L.world % 2
            ? "cool"
            : "happy",
  [0, 2, -3, 5, -2, 3, -5, 1, 0][L.world] || 0,
];
/* ---------- Spiel ---------- */
export const keys = { L: false, R: false, J: false, F: false };
document.querySelectorAll(".dpad button").forEach((b) => {
  let t0 = 0,
    tm = 0; /* kurzes Antippen trotzdem mindestens ~3 Bilder lang halten, sonst verpasst das Spiel es */
  const k = (b as any).dataset.k,
    on = (e) => {
      e.preventDefault();
      if (currentGame && currentGame.paused) return;
      clearTimeout(tm);
      t0 = performance.now();
      keys[k] = true;
      b.classList.add("on");
    },
    off = (e) => {
      e.preventDefault();
      b.classList.remove("on");
      const wait = Math.max(0, 50 - (performance.now() - t0));
      clearTimeout(tm);
      if (wait)
        tm = setTimeout(() => {
          keys[k] = false;
        }, wait);
      else keys[k] = false;
    };
  b.addEventListener("pointerdown", on);
  b.addEventListener("pointerup", off);
  b.addEventListener("pointercancel", off);
  b.addEventListener("pointerleave", off);
  b.addEventListener("contextmenu", (e) => e.preventDefault());
});
export const keyMap = {
  ArrowLeft: "L",
  ArrowRight: "R",
  ArrowUp: "J",
  " ": "J",
  a: "L",
  d: "R",
  w: "J",
  f: "F",
  F: "F",
  x: "F",
  X: "F",
  Enter: "F",
  ArrowDown: "F",
  s: "F",
  Shift: "F",
};
addEventListener("keydown", (e) => {
  if (!byId("game").hidden && keyMap[e.key] && !(currentGame && currentGame.paused)) {
    keys[keyMap[e.key]] = true;
    e.preventDefault();
  }
  if (e.key === "Escape" && !byId("game").hidden) quit();
  if ((e.key === "p" || e.key === "P") && !byId("game").hidden) togglePause();
});
/* Pause: Knopf ⏸, Taste P, Tippen aufs Bild; automatisch, wenn das Handy gesperrt oder die App gewechselt wird */
export function setPause(v) {
  if (!currentGame) return;
  currentGame.setPaused(v);
  keys.L = keys.R = keys.J = keys.F = false;
  byId("gPause").textContent = v ? "▶" : "II";
  byId("gPause").setAttribute("aria-label", v ? "Weiterspielen" : "Pause");
  const ac = sound.ctx();
  if (ac) v ? ac.suspend() : ac.resume();
  document.querySelectorAll(".dpad button").forEach((b) => b.classList.remove("on"));
}
export function togglePause() {
  if (currentGame) setPause(!currentGame.paused);
}
byId("gPause").addEventListener("click", (e) => {
  e.preventDefault();
  sound.sfx("click");
  togglePause();
});
/* Vollbild (Computer, Android). Safari auf dem iPhone kann das für Webseiten nicht, dort bleibt der Knopf weg. */
{
  const de = document.documentElement,
    req = de.requestFullscreen || de.webkitRequestFullscreen,
    fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  if (!(req && (document.fullscreenEnabled || document.webkitFullscreenEnabled))) {
    const b = byId("gFull");
    b.hidden = false; /* iPhone: kein Vollbild für Webseiten – Knopf erklärt den Weg über den Home-Bildschirm */
    if (navigator.standalone || matchMedia("(display-mode: standalone)").matches) b.hidden = true;
    b.addEventListener("click", (e) => {
      e.preventDefault();
      sound.sfx("click");
      setPause(true);
      byId("gtip").textContent =
        "Vollbild auf dem iPhone: In Safari auf Teilen ⬆︎ tippen → „Zum Home-Bildschirm“. Dann startet das Spiel ohne Leisten.";
    });
  }
  if (req && (document.fullscreenEnabled || document.webkitFullscreenEnabled)) {
    const b = byId("gFull");
    b.hidden = false;
    b.addEventListener("click", (e) => {
      e.preventDefault();
      sound.sfx("click");
      if (fsEl()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else {
        const r = req.call(de, { navigationUI: "hide" });
        if (r && r.catch) r.catch(() => {});
        try {
          screen.orientation && screen.orientation.lock && screen.orientation.lock("landscape").catch(() => {});
        } catch (_) {}
      }
    });
    const upd = () => {
      b.textContent = fsEl() ? "🗗" : "⛶";
      b.setAttribute("aria-label", fsEl() ? "Vollbild beenden" : "Vollbild");
    };
    document.addEventListener("fullscreenchange", upd);
    document.addEventListener("webkitfullscreenchange", upd);
  }
}
byId("cv").addEventListener("pointerdown", () => {
  if (currentGame && currentGame.paused) return setPause(false);
  if (
    currentGame &&
    currentGame.debug.player &&
    (currentGame.debug.player.hasBazooka || (currentLevel && currentLevel.mode === "fly"))
  ) {
    keys.F = true;
    setTimeout(() => {
      keys.F = false;
    }, 120);
  }
}); /* Bazooka: aufs Spielbild tippen/klicken = Feuer */
document.addEventListener("visibilitychange", () => {
  if (document.hidden && currentGame && !byId("game").hidden) setPause(true);
});
/* iPhone: kein Zoomen/Verschieben durch langes Drücken, Doppeltippen oder Pinch im Spiel */
["gesturestart", "gesturechange", "dblclick"].forEach((ev) =>
  document.addEventListener(
    ev,
    (e) => {
      if (!byId("game").hidden) e.preventDefault();
    },
    { passive: false },
  ),
);
document.addEventListener(
  "touchmove",
  (e) => {
    if (!byId("game").hidden && !((e.target as any).closest && (e.target as any).closest(".overlay")))
      e.preventDefault();
  },
  { passive: false },
); /* Ergebnis-Fenster bleibt scrollbar */
document.addEventListener("selectstart", (e) => {
  if (!((e.target as any).closest && (e.target as any).closest("input,textarea"))) e.preventDefault();
}); /* kein Text markieren */
let lastTouch = 0;
document.addEventListener(
  "touchend",
  (e) => {
    const now = Date.now();
    if (!byId("game").hidden && now - lastTouch < 350) e.preventDefault();
    lastTouch = now;
  },
  { passive: false },
);
addEventListener("keyup", (e) => {
  if (keyMap[e.key]) keys[keyMap[e.key]] = false;
});
addEventListener("blur", () => {
  keys.L = keys.R = keys.J = keys.F = false;
});

/* nur Werkstatt (Entwickler-Werkzeug): zusätzliche Haken für runLevel */
let devHooks: Partial<GameUi> = {};
let devLevel = 0; /* die Haken gelten nur für dieses Level */
export function setDevHooks(hooks: Partial<GameUi>, level: number) {
  devHooks = hooks;
  devLevel = level;
}
let currentGame: GameApi | null = null,
  currentLevel = null;
export function play(n) {
  whenPhaserReady(() => startLevel(n));
}

function startLevel(n) {
  const L = levelByN(n);
  currentLevel = L;
  hero.stop();
  byId("gPause").textContent = "II";
  byId("result").hidden = true;
  byId("game").hidden = false;
  byId("mute").hidden = true;
  document.body.classList.add("playing");
  byId("gName").textContent = `${L.id} ${L.name}`;
  setHud(0);
  const pw = { doubleJump: done(4), glide: wornCape() > 0 } as Powers;
  byId("gKeys").textContent =
    L.mode === "fly"
      ? "↑ oder Leertaste steigen · ← → vor/zurück · F oder ↓ Zeitlupe (" +
        (L.boss ? 3 : 4) +
        "× pro Leben) · P Pause · Esc zur Übersicht"
      : L.mode === "car"
        ? "→ Gas · ← Bremse · ↑ springen, in der Luft halten = Nitro (Flaschen einsammeln) · P Pause · Esc zur Übersicht"
        : "← → laufen · ↑ oder Leertaste springen" +
          (pw.doubleJump ? " · in der Luft nochmal ↑ = Salto" : "") +
          (pw.glide ? " · ↑ halten beim Fallen = Gleiten" : "") +
          (L.boss ? (L.boss.kind === "prinzessin" ? " · F = Abschminktuch werfen" : " · F = Bazooka") : "") +
          (L.tower ? " · ↓ = durch die Plattform fallen" : "") +
          " · P Pause · Esc zur Übersicht";
  keys.L = keys.R = keys.J = keys.F = false;
  if (currentGame) currentGame.stop();
  sound.music(...songFor(L));
  currentGame = runLevel(byId("cv") as HTMLCanvasElement, L, {
    keys,
    sfx: sound.sfx,
    cape: wornCape(),
    powers: { doubleJump: done(4), glide: wornCape() > 0, jar: true },
    arm: (n, icon) => {
      const b = document.querySelector(".dpad .df");
      (b as any).hidden = !n;
      byId("bzIc").textContent = icon || "💥";
      b.setAttribute(
        "aria-label",
        icon === "⤓"
          ? "Durch die Plattform fallen"
          : icon === "🧻"
            ? "Abschminktuch werfen"
            : icon
              ? "Zeitlupe"
              : "Bazooka feuern",
      );
      byId("bzN").textContent = n && icon !== "⤓" ? n : ("" as any); /* Zahl wird als Text gesetzt */
      if (!n) {
        keys.F = false;
        b.classList.remove("on");
      }
    },
    tip: (t) => {
      byId("gtip").textContent = t;
    },
    died: (d) => {
      setHud(d);
      const el = byId("gDeaths");
      el.classList.add("bump");
      setTimeout(() => el.classList.remove("bump"), 160);
    },
    won: (d, pk) => win(L, d, pk || 0),
    ...(n === devLevel ? devHooks : {}),
  });
  window.__game = currentGame;
}
export function setHud(d) {
  byId("gDeaths").textContent = "💀 " + d;
  const a = auraFor(currentLevel, d),
    el = byId("gAura");
  el.textContent = "✨ " + formatSigned(a);
  el.classList.toggle("neg", a < 0);
}
export function quit() {
  if (currentGame) {
    currentGame.stop();
    currentGame = null;
  }
  byId("game").hidden = true;
  document.body.classList.remove("playing");
  toMap();
}
export function win(L, deaths, pk = 0) {
  if (currentGame) {
    currentGame.stop();
    currentGame = null;
  }
  sound.stopMusic();
  const aura = auraFor(L, deaths) + pk * 2,
    prev = saveData.best[L.n],
    before = total();
  const newCape = L.isBoss && !L.bonus && !prev ? L.world + 1 : 0;
  if (newCape) saveData.cape = newCape; /* neues Cape gleich anziehen */
  const better = !prev || aura > prev.aura;
  if (better) saveData.best[L.n] = { aura, deaths: prev ? Math.min(prev.deaths, deaths) : deaths };
  else saveData.best[L.n].deaths = Math.min(prev.deaths, deaths);
  save();
  if (L.boss && L.boss.kind === "prinzessin") return ending(L, deaths, aura, prev, before, newCape);
  showResult(L, deaths, aura, prev, before, newCape, pk);
}
