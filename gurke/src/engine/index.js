// @ts-check
/* Rette die Gurke – Spiel-Engine.
   Drei Spielarten: "run" (Jump'n'Run, scrollt), "car" (Auto mit Schanzen und Nitro), "fly" (fliegender Teppich).
   Alles selbst gezeichnet auf einem 400 x 240 Canvas. */
import { AU } from "../audio/index.js";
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
import { drawPause } from "./draw/hud.js";

/** @param {Game} S */
function fitView(S) {
  const r = S.canvas.getBoundingClientRect(),
    asp = r.width > 50 && r.height > 50 ? r.width / r.height : 400 / 240;
  const nv = S.isArena ? 400 : Math.max(400, Math.min(680, Math.round(VH * asp)));
  S.viewWidth = nv;
  S.canvas.width = Math.round(S.viewWidth * S.dpr);
  S.canvas.height = VH * S.dpr;
  S.ctx.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
  S.ctx.imageSmoothingEnabled = false;
}

/* ---------- Schleife ---------- */
/** @param {Game} S */
function step(S) {
  if (S.shakeTimer > 0) S.shakeTimer--;
  else S.shakeAmount = 0;
  if (S.flash > 0) S.flash--;
  if (S.bannerTimer > 0 && !S.dead) S.bannerTimer--;
  stepParticles(S);
  if (S.dead) {
    stepDead(S);
    return;
  }
  if (S.finished) {
    stepFin(S);
    S.frame++;
    return;
  }
  if (S.mode === "car") stepCar(S);
  else if (S.mode === "fly") stepFly(S);
  else stepRun(S);
}

/* ein Bildschirm-Frame: feste 60-Hz-Schritte, dann zeichnen */
/** @param {Game} S */
function frame(S, t) {
  if (S.stopped) return;
  S.animationFrame = requestAnimationFrame((t) => frame(S, t));
  if (!S.lastTime) S.lastTime = t;
  S.frameAccumulator += Math.min(100, t - S.lastTime);
  S.lastTime = t;
  if (S.paused) {
    S.frameAccumulator = 0;
    draw(S);
    drawPause(S);
    return;
  }
  while (S.frameAccumulator >= 1000 / 60) {
    step(S);
    S.frameAccumulator -= 1000 / 60;
  }
  draw(S);
}

export function runLevel(cv, L, ui) {
  /** @type {Game} */
  const S = /** @type {Game} */ (
    /** @type {Partial<Game>} */ ({ canvas: cv, level: L, ui })
  ); /* wird gleich unten befüllt */
  S.ctx = S.canvas.getContext("2d");
  S.dpr = Math.min(
    2,
    window.devicePixelRatio || 1,
  ); /* Pixel-Art braucht nicht mehr, spart auf Handys viel Füllarbeit */
  /* Spielbild füllt die Fläche: bei breitem Bildschirm sieht man mehr von der Welt (Boss-Arenen bleiben 400 breit) */
  S.isArena = (S.level.w || 400) <= 400;
  S.viewWidth = 400;
  fitView(S);
  const onResize = () => {
    if (!S.stopped) fitView(S);
  };
  addEventListener("resize", onResize);
  setTimeout(onResize, 60);
  S.keys = S.ui.keys;
  S.sfx = S.ui.sfx;
  S.cape = S.ui.cape || 0;
  S.theme = THEMES[S.level.theme] || THEMES[0];
  S.levelWidth = S.level.w || 400;
  S.mode = S.level.mode || "run";

  /* Superkräfte: Doppelsprung (ab 1-4), Gleiter (mit Cape), Zeitlupe (Teppich), Einmachglas (Extra-Leben) */
  S.powers = S.ui.powers || {};
  S.jar = null;
  S.jarState = 0;
  S.invincibleTimer = 0;
  S.bulletTime = 0;
  S.bulletTimeLeft = 3;
  S.bulletTimeCooldown = 0;
  S.megaPickup = null;
  S.megaTimer = 0;
  S.megaAfterDeaths =
    8 +
    Math.floor(
      Math.random() * 5,
    ); /* nach 8–12 Toden taucht die MEGA-GURKE als Hilfe auf */ /* MEGA-GURKE: 3x so groß für 15 s */
  S.deaths = 0;
  S.frame = 0;
  S.dead = 0;
  S.finished = 0;
  S.finishTimer = 0;
  S.animationFrame = 0;
  S.lastTime = 0;
  S.frameAccumulator = 0;
  S.stopped = false;
  S.tires = [];
  S.tireTimer = 0;
  S.nitroBottles = [];
  S.cameraY = 0;
  S.pickles = (S.level.pickles || []).map(({ x, y }) => /** @type {Pickup} */ ({ x, y, collected: false }));
  S.picklesCollected = 0;
  S.trampolines = (S.level.tramps || []).map(({ x, y }) => /** @type {Trampoline} */ ({ x, y, squash: 0 }));
  S.cameraX = 0;
  S.cameraSpeed = 0;
  S.shakeTimer = 0;
  S.shakeAmount = 0;
  S.irisTimer = 0;
  S.checkpoint = null;
  S.flash = 0;
  S.bannerTimer = 40;
  S.player = undefined;
  S.floors = undefined;
  S.spikes = undefined;
  S.crushers = undefined;
  S.saws = undefined;
  S.boards = undefined;
  S.movingPlatforms = undefined;
  S.flames = undefined;
  S.throwers = undefined;
  S.projectiles = undefined;
  S.foes = undefined;
  S.trees = undefined;
  S.birds = undefined;
  S.towers = undefined;
  S.tanks = undefined;
  S.boss = undefined;
  S.door = undefined;
  S.checkpoints = undefined;
  S.droppers = undefined;
  S.track = undefined;
  S.obstacles = undefined;
  S.car = undefined;
  S.gravity = undefined;
  S.gravityDir = undefined;
  S.wind = undefined;
  S.slow = undefined;
  S.particles = [];
  S.floatTexts = [];
  S.splats = [];
  S.screenSplats = [];
  S.knockout = null;
  S.confetti = [];
  S.rings = [];

  S.rng = 1;

  initBackground(S);
  /* Bazooka: erscheint, wenn der Boss nur noch ein Leben hat. Aufheben, dann mit 💥 (Taste F) feuern. */
  S.bazooka = null;
  S.rockets = [];
  S.isTouch = matchMedia("(hover: none)").matches;

  /* ---------- Zeichnen ---------- */
  S.skyGradient = null;
  S.maxProgress = 0;
  S.hudX = 0;
  S.paused = false;
  load(S);
  placeJar(S);
  S.animationFrame = requestAnimationFrame((t) => frame(S, t));
  S.api = {
    stop() {
      removeEventListener("resize", onResize);
      S.stopped = true;
      cancelAnimationFrame(S.animationFrame);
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
      get door() {
        return S.door;
      },
      get spikes() {
        return S.spikes;
      },
      get crushers() {
        return S.crushers;
      },
      get tires() {
        return S.tires;
      },
      get tireTimer() {
        return S.tireTimer;
      },
      trackY: (x) => trackY(S, x),
      get saws() {
        return S.saws;
      },
      get nitroBottles() {
        return S.nitroBottles;
      },
      get megaPickup() {
        return S.megaPickup;
      },
      get deaths() {
        return S.deaths;
      },
      get megaAfterDeaths() {
        return S.megaAfterDeaths;
      },
      get foes() {
        return S.foes;
      },
      get megaTimer() {
        return S.megaTimer;
      },
      get boards() {
        return S.boards;
      },
      get bazooka() {
        return S.bazooka;
      },
      get jar() {
        return S.jar;
      },
      get jarState() {
        return S.jarState;
      },
      get bulletTime() {
        return S.bulletTime;
      },
      get bulletTimeLeft() {
        return S.bulletTimeLeft;
      },
      get player() {
        return S.player;
      },
      get birds() {
        return S.birds;
      },
      get car() {
        return S.car;
      },
      get boss() {
        return S.boss;
      },
      get cameraX() {
        return S.cameraX;
      },
      get frame() {
        return S.frame;
      },
      get dead() {
        return S.dead;
      },
      get finished() {
        return S.finished;
      },
      get projectiles() {
        return S.projectiles;
      },
      /* nur lesen, für den Golden-Test */ get floors() {
        return S.floors;
      },
      get movingPlatforms() {
        return S.movingPlatforms;
      },
      get flames() {
        return S.flames;
      },
      get throwers() {
        return S.throwers;
      },
      get trees() {
        return S.trees;
      },
      get towers() {
        return S.towers;
      },
      get tanks() {
        return S.tanks;
      },
      get droppers() {
        return S.droppers;
      },
      get obstacles() {
        return S.obstacles;
      },
      get checkpoints() {
        return S.checkpoints;
      },
      get pickles() {
        return S.pickles;
      },
      get trampolines() {
        return S.trampolines;
      },
      get gravityDir() {
        return S.gravityDir;
      },
      get cameraY() {
        return S.cameraY;
      },
      get wind() {
        return S.wind;
      },
      get slow() {
        return S.slow;
      },
      step: (...a) => /** @type {any} */ (step)(S, ...a),
      draw: (...a) => /** @type {any} */ (draw)(S, ...a),
      die: (...a) => /** @type {any} */ (die)(S, ...a),
      finish: (...a) => /** @type {any} */ (finish)(S, ...a),
      setCp(x, y) {
        S.checkpoint = { x, y: y || FLOOR };
        load(S);
      },
    },
  };
  return S.api;
}
