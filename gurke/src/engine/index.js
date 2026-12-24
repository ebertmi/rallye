/* Rette die Gurke – Spiel-Engine.
   Drei Spielarten: "run" (Jump'n'Run, scrollt), "car" (Auto mit Schanzen und Nitro), "fly" (fliegender Teppich).
   Alles selbst gezeichnet auf einem 400 x 240 Canvas. */
import { AU } from "../audio.js";
import { VH, FLOOR } from "./constants.js";
import { THEMES } from "./themes.js";
import { stepParticles } from "./fx.js";
import { die, stepDead, finish, stepFin } from "./death.js";
import { load, placeJar } from "./load.js";
import { trackY, stepCar } from "./modes/car.js";
import { stepFly } from "./modes/fly.js";
import { stepRun } from "./modes/run.js";
import { initBackground } from "./draw/background.js";
import { draw } from "./draw/index.js";
import { toLegacy } from "../levels/legacy.js";
import { drawPause } from "./draw/hud.js";

function fitView(S) {
  const r = S.cv.getBoundingClientRect(),
    asp = r.width > 50 && r.height > 50 ? r.width / r.height : 400 / 240;
  const nv = S.ARENA ? 400 : Math.max(400, Math.min(680, Math.round(VH * asp)));
  S.VW = nv;
  S.cv.width = Math.round(S.VW * S.dpr);
  S.cv.height = VH * S.dpr;
  S.cx.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
  S.cx.imageSmoothingEnabled = false;
}

/* ---------- Schleife ---------- */
function step(S) {
  if (S.shakeT > 0) S.shakeT--;
  else S.shakeA = 0;
  if (S.flash > 0) S.flash--;
  if (S.banner > 0 && !S.dead) S.banner--;
  stepParticles(S);
  if (S.dead) {
    stepDead(S);
    return;
  }
  if (S.fin) {
    stepFin(S);
    S.fr++;
    return;
  }
  if (S.MODE === "car") stepCar(S);
  else if (S.MODE === "fly") stepFly(S);
  else stepRun(S);
}

export function runLevel(cv, L, ui) {
  L = toLegacy(L, [
    "saws",
    "foes",
    "trees",
    "drops",
    "throwers",
    "flames",
    "boards",
    "signs",
    "cps",
    "obst",
    "birds",
    "towers",
    "tramps",
    "pickles",
    "mega",
    "jarAt",
    "door.hops",
  ]); /* Übergang: Engine liest die übrigen Schlüssel noch im alten Array-Format */
  /** @type {import("./types.js").State} */
  const S = { cv, L, ui };
  S.cx = S.cv.getContext("2d");
  S.dpr = Math.min(
    2,
    window.devicePixelRatio || 1,
  ); /* Pixel-Art braucht nicht mehr, spart auf Handys viel Füllarbeit */
  /* Spielbild füllt die Fläche: bei breitem Bildschirm sieht man mehr von der Welt (Boss-Arenen bleiben 400 breit) */
  S.ARENA = (S.L.w || 400) <= 400;
  S.VW = 400;
  fitView(S);
  const onResize = () => {
    if (!S.stopped) fitView(S);
  };
  addEventListener("resize", onResize);
  setTimeout(onResize, 60);
  S.keys = S.ui.keys;
  S.sfx = S.ui.sfx;
  S.CAPE = S.ui.cape || 0;
  S.T = THEMES[S.L.theme] || THEMES[0];
  S.W = S.L.w || 400;
  S.MODE = S.L.mode || "run";

  /* Superkräfte: Doppelsprung (ab 1-4), Gleiter (mit Cape), Zeitlupe (Teppich), Einmachglas (Extra-Leben) */
  S.PW = S.ui.powers || {};
  S.JAR = null;
  S.jarSt = 0;
  S.inv = 0;
  S.bt = 0;
  S.btN = 3;
  S.btCd = 0;
  S.MEGA = null;
  S.megaT = 0;
  S.megaAt =
    8 +
    Math.floor(
      Math.random() * 5,
    ); /* nach 8–12 Toden taucht die MEGA-GURKE als Hilfe auf */ /* MEGA-GURKE: 3x so groß für 15 s */
  S.deaths = 0;
  S.fr = 0;
  S.dead = 0;
  S.fin = 0;
  S.finT = 0;
  S.raf = 0;
  S.last = 0;
  S.acc = 0;
  S.stopped = false;
  S.TY = [];
  S.tyT = 0;
  S.NB = [];
  S.camY = 0;
  S.PK = (S.L.pickles || []).map(([x, y]) => ({ x, y, got: false }));
  S.pickles = 0;
  S.TRA = (S.L.tramps || []).map(([x, y]) => ({ x, y, sq: 0 }));
  S.cam = 0;
  S.camV = 0;
  S.shakeT = 0;
  S.shakeA = 0;
  S.irisT = 0;
  S.cpt = null;
  S.flash = 0;
  S.banner = 40;
  S.P = undefined;
  S.F = undefined;
  S.SP = undefined;
  S.CR = undefined;
  S.SW = undefined;
  S.BD = undefined;
  S.MP = undefined;
  S.FL = undefined;
  S.TH = undefined;
  S.PR = undefined;
  S.FO = undefined;
  S.TRS = undefined;
  S.BI = undefined;
  S.TW = undefined;
  S.TK = undefined;
  S.BS = undefined;
  S.D = undefined;
  S.CPS = undefined;
  S.DR = undefined;
  S.TRK = undefined;
  S.OB = undefined;
  S.C = undefined;
  S.G = undefined;
  S.gs = undefined;
  S.wind = undefined;
  S.slow = undefined;
  S.PT = [];
  S.FX = [];
  S.SPL = [];
  S.SCR = [];
  S.KO = null;
  S.CF = [];
  S.RING = [];

  S.rng = 1;

  initBackground(S);
  /* Bazooka: erscheint, wenn der Boss nur noch ein Leben hat. Aufheben, dann mit 💥 (Taste F) feuern. */
  S.BZ = null;
  S.ROCK = [];
  S.TOUCH = matchMedia("(hover: none)").matches;

  /* ---------- Zeichnen ---------- */
  S.SKY = null;
  S.progMax = 0;
  S.HX = 0;
  S.paused = false;
  function loop(t) {
    if (S.stopped) return;
    S.raf = requestAnimationFrame(loop);
    if (!S.last) S.last = t;
    S.acc += Math.min(100, t - S.last);
    S.last = t;
    if (S.paused) {
      S.acc = 0;
      draw(S);
      drawPause(S);
      return;
    }
    while (S.acc >= 1000 / 60) {
      step(S);
      S.acc -= 1000 / 60;
    }
    draw(S);
  }
  load(S);
  placeJar(S);
  S.raf = requestAnimationFrame(loop);
  S.api = {
    stop() {
      removeEventListener("resize", onResize);
      S.stopped = true;
      cancelAnimationFrame(S.raf);
      AU.engineOff();
    },
    get paused() {
      return S.paused;
    },
    setPaused(v) {
      S.paused = !!v;
      if (S.paused) AU.engineOff();
      for (const k in S.ui.keys) S.ui.keys[k] = false;
    },
    get deaths() {
      return S.deaths;
    },
    debug: {
      get D() {
        return S.D;
      },
      get SP() {
        return S.SP;
      },
      get CR() {
        return S.CR;
      },
      get TY() {
        return S.TY;
      },
      get tyT() {
        return S.tyT;
      },
      trackY: (x) => trackY(S, x),
      get SW() {
        return S.SW;
      },
      get NB() {
        return S.NB;
      },
      get MEGA() {
        return S.MEGA;
      },
      get deaths() {
        return S.deaths;
      },
      get megaAt() {
        return S.megaAt;
      },
      get FO() {
        return S.FO;
      },
      get megaT() {
        return S.megaT;
      },
      get BD() {
        return S.BD;
      },
      get BZ() {
        return S.BZ;
      },
      get JAR() {
        return S.JAR;
      },
      get jarSt() {
        return S.jarSt;
      },
      get bt() {
        return S.bt;
      },
      get btN() {
        return S.btN;
      },
      get P() {
        return S.P;
      },
      get BI() {
        return S.BI;
      },
      get C() {
        return S.C;
      },
      get BS() {
        return S.BS;
      },
      get cam() {
        return S.cam;
      },
      get fr() {
        return S.fr;
      },
      get dead() {
        return S.dead;
      },
      get fin() {
        return S.fin;
      },
      get PR() {
        return S.PR;
      },
      /* nur lesen, für den Golden-Test */ get F() {
        return S.F;
      },
      get MP() {
        return S.MP;
      },
      get FL() {
        return S.FL;
      },
      get TH() {
        return S.TH;
      },
      get TRS() {
        return S.TRS;
      },
      get TW() {
        return S.TW;
      },
      get TK() {
        return S.TK;
      },
      get DR() {
        return S.DR;
      },
      get OB() {
        return S.OB;
      },
      get CPS() {
        return S.CPS;
      },
      get PK() {
        return S.PK;
      },
      get TRA() {
        return S.TRA;
      },
      get gs() {
        return S.gs;
      },
      get camY() {
        return S.camY;
      },
      get wind() {
        return S.wind;
      },
      get slow() {
        return S.slow;
      },
      step: (...a) => step(S, ...a),
      draw: (...a) => draw(S, ...a),
      die: (...a) => die(S, ...a),
      finish: (...a) => finish(S, ...a),
      setCp(x, y) {
        S.cpt = { x, y: y || FLOOR };
        load(S);
      },
    },
  };
  return S.api;
}
