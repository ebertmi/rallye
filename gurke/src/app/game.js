// @ts-check
// Spiel: Tastatur, Touch, Pause, Level starten, beenden und gewinnen
import { AU } from "../audio/index.js";
import { runLevel } from "../engine/index.js";
import { auraFor } from "../levels/meta.js";
import { $ } from "./dom.js";
import { S, save, levelByN, done, total, wornCape, fmt } from "./progress.js";
import { hero } from "./art.js";
import { toMap, showResult, ending } from "./screens.js";

export const songFor = (L) => [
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
  const k = /** @type {any} */ (b).dataset.k,
    on = (e) => {
      e.preventDefault();
      if (G && G.paused) return;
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
export const KM = {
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
  if (!$("game").hidden && KM[e.key] && !(G && G.paused)) {
    keys[KM[e.key]] = true;
    e.preventDefault();
  }
  if (e.key === "Escape" && !$("game").hidden) quit();
  if ((e.key === "p" || e.key === "P") && !$("game").hidden) togglePause();
});
/* Pause: Knopf ⏸, Taste P, Tippen aufs Bild; automatisch, wenn das Handy gesperrt oder die App gewechselt wird */
export function setPause(v) {
  if (!G) return;
  G.setPaused(v);
  keys.L = keys.R = keys.J = keys.F = false;
  $("gPause").textContent = v ? "▶" : "II";
  $("gPause").setAttribute("aria-label", v ? "Weiterspielen" : "Pause");
  const ac = AU.ctx();
  if (ac) v ? ac.suspend() : ac.resume();
  document.querySelectorAll(".dpad button").forEach((b) => b.classList.remove("on"));
}
export function togglePause() {
  if (G) setPause(!G.paused);
}
$("gPause").addEventListener("click", (e) => {
  e.preventDefault();
  AU.sfx("click");
  togglePause();
});
/* Vollbild (Computer, Android). Safari auf dem iPhone kann das für Webseiten nicht, dort bleibt der Knopf weg. */
{
  const de = document.documentElement,
    req = de.requestFullscreen || de.webkitRequestFullscreen,
    fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  if (!(req && (document.fullscreenEnabled || document.webkitFullscreenEnabled))) {
    const b = $("gFull");
    b.hidden = false; /* iPhone: kein Vollbild für Webseiten – Knopf erklärt den Weg über den Home-Bildschirm */
    if (navigator.standalone || matchMedia("(display-mode: standalone)").matches) b.hidden = true;
    b.addEventListener("click", (e) => {
      e.preventDefault();
      AU.sfx("click");
      setPause(true);
      $("gtip").textContent =
        "Vollbild auf dem iPhone: In Safari auf Teilen ⬆︎ tippen → „Zum Home-Bildschirm“. Dann startet das Spiel ohne Leisten.";
    });
  }
  if (req && (document.fullscreenEnabled || document.webkitFullscreenEnabled)) {
    const b = $("gFull");
    b.hidden = false;
    b.addEventListener("click", (e) => {
      e.preventDefault();
      AU.sfx("click");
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
$("cv").addEventListener("pointerdown", () => {
  if (G && G.paused) return setPause(false);
  if (G && G.debug.player && (G.debug.player.hasBazooka || (cur && cur.mode === "fly"))) {
    keys.F = true;
    setTimeout(() => {
      keys.F = false;
    }, 120);
  }
}); /* Bazooka: aufs Spielbild tippen/klicken = Feuer */
document.addEventListener("visibilitychange", () => {
  if (document.hidden && G && !$("game").hidden) setPause(true);
});
/* iPhone: kein Zoomen/Verschieben durch langes Drücken, Doppeltippen oder Pinch im Spiel */
["gesturestart", "gesturechange", "dblclick"].forEach((ev) =>
  document.addEventListener(
    ev,
    (e) => {
      if (!$("game").hidden) e.preventDefault();
    },
    { passive: false },
  ),
);
document.addEventListener(
  "touchmove",
  (e) => {
    if (
      !$("game").hidden &&
      !(/** @type {any} */ (e.target).closest && /** @type {any} */ (e.target).closest(".overlay"))
    )
      e.preventDefault();
  },
  { passive: false },
); /* Ergebnis-Fenster bleibt scrollbar */
document.addEventListener("selectstart", (e) => {
  if (!(/** @type {any} */ (e.target).closest && /** @type {any} */ (e.target).closest("input,textarea")))
    e.preventDefault();
}); /* kein Text markieren */
let lastTouch = 0;
document.addEventListener(
  "touchend",
  (e) => {
    const now = Date.now();
    if (!$("game").hidden && now - lastTouch < 350) e.preventDefault();
    lastTouch = now;
  },
  { passive: false },
);
addEventListener("keyup", (e) => {
  if (KM[e.key]) keys[KM[e.key]] = false;
});
addEventListener("blur", () => {
  keys.L = keys.R = keys.J = keys.F = false;
});

/** @type {GameApi | null} */
let G = null,
  cur = null;
export function play(n) {
  const L = levelByN(n);
  cur = L;
  hero.stop();
  $("gPause").textContent = "II";
  $("result").hidden = true;
  $("game").hidden = false;
  $("mute").hidden = true;
  document.body.classList.add("playing");
  $("gName").textContent = `${L.id} ${L.name}`;
  setHud(0);
  const pw = { dj: done(4), glide: wornCape() > 0 };
  $("gKeys").textContent =
    L.mode === "fly"
      ? "↑ oder Leertaste steigen · ← → vor/zurück · F oder ↓ Zeitlupe (" +
        (L.boss ? 3 : 4) +
        "× pro Leben) · P Pause · Esc zur Übersicht"
      : L.mode === "car"
        ? "→ Gas · ← Bremse · ↑ springen, in der Luft halten = Nitro (Flaschen einsammeln) · P Pause · Esc zur Übersicht"
        : "← → laufen · ↑ oder Leertaste springen" +
          (pw.dj ? " · in der Luft nochmal ↑ = Salto" : "") +
          (pw.glide ? " · ↑ halten beim Fallen = Gleiten" : "") +
          (L.boss ? (L.boss.kind === "prinzessin" ? " · F = Abschminktuch werfen" : " · F = Bazooka") : "") +
          (L.tower ? " · ↓ = durch die Plattform fallen" : "") +
          " · P Pause · Esc zur Übersicht";
  keys.L = keys.R = keys.J = keys.F = false;
  if (G) G.stop();
  AU.music(...songFor(L));
  G = runLevel($("cv"), L, {
    keys,
    sfx: AU.sfx,
    cape: wornCape(),
    powers: { dj: done(4), glide: wornCape() > 0, jar: true },
    arm: (n, icon) => {
      const b = document.querySelector(".dpad .df");
      /** @type {any} */ (b).hidden = !n;
      $("bzIc").textContent = icon || "💥";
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
      $("bzN").textContent = n && icon !== "⤓" ? n : "";
      if (!n) {
        keys.F = false;
        b.classList.remove("on");
      }
    },
    tip: (t) => {
      $("gtip").textContent = t;
    },
    died: (d) => {
      setHud(d);
      const el = $("gDeaths");
      el.classList.add("bump");
      setTimeout(() => el.classList.remove("bump"), 160);
    },
    won: (d, pk) => win(L, d, pk || 0),
  });
  window.__game = G;
}
export function setHud(d) {
  $("gDeaths").textContent = "💀 " + d;
  const a = auraFor(cur, d),
    el = $("gAura");
  el.textContent = "✨ " + fmt(a);
  el.classList.toggle("neg", a < 0);
}
export function quit() {
  if (G) {
    G.stop();
    G = null;
  }
  $("game").hidden = true;
  document.body.classList.remove("playing");
  toMap();
}
export function win(L, deaths, pk = 0) {
  if (G) {
    G.stop();
    G = null;
  }
  AU.stopMusic();
  const aura = auraFor(L, deaths) + pk * 2,
    prev = S.best[L.n],
    before = total();
  const newCape = L.isBoss && !L.bonus && !prev ? L.world + 1 : 0;
  if (newCape) S.cape = newCape; /* neues Cape gleich anziehen */
  const better = !prev || aura > prev.aura;
  if (better) S.best[L.n] = { aura, deaths: prev ? Math.min(prev.deaths, deaths) : deaths };
  else S.best[L.n].deaths = Math.min(prev.deaths, deaths);
  save();
  if (L.boss && L.boss.kind === "prinzessin") return ending(L, deaths, aura, prev, before, newCape);
  showResult(L, deaths, aura, prev, before, newCape, pk);
}
