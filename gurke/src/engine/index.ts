/* Rette die Gurke – Spiel-Engine.
   Drei Spielarten: "run" (Jump'n'Run, scrollt), "car" (Auto mit Schanzen und Nitro), "fly" (fliegender Teppich).
   Alles selbst gezeichnet auf einem 400 x 240 Canvas. */
import { sound } from "../audio/index.ts";
import { viewHeight, floorY } from "./constants.ts";
import { themes } from "./themes.ts";
import { stepParticles } from "./fx.ts";
import { die, stepDead, finish, stepFin } from "./death.ts";
import { loadLevel, placeJar } from "./load.ts";
import { trackY, stepCar } from "./modes/car.ts";
import { stepFly } from "./modes/fly.ts";
import { stepRun } from "./modes/run.ts";
import { initBackground } from "./draw/background.ts";
import { draw } from "./draw/index.ts";
import { drawPause } from "./draw/hud.ts";
import {
  sizeLayer,
  setFrameCallback,
  clearFrameCallback,
  presentLayer,
  renderNow,
  getLevelScene,
  setLayerOnTop,
} from "../phaser/host.ts";
import { openLevelViews, syncLevelViews, closeLevelViews } from "../phaser/views/index.ts";

function fitView(game: Game) {
  const r = game.canvas.getBoundingClientRect(),
    asp = r.width > 50 && r.height > 50 ? r.width / r.height : 400 / 240;
  const nv = game.isArena ? 400 : Math.max(400, Math.min(680, Math.round(viewHeight * asp)));
  game.viewWidth = nv;
  /* gezeichnet wird in die Leinwand-Schicht (Gerätepixel); Phaser zeigt sie auf game.canvas an */
  game.ctx = sizeLayer(Math.round(game.viewWidth * game.dpr), viewHeight * game.dpr);
  game.ctx.setTransform(game.dpr, 0, 0, game.dpr, 0, 0);
  game.ctx.imageSmoothingEnabled = false;
}

/* ---------- Schleife ---------- */
function step(game: Game) {
  if (game.shakeTimer > 0) game.shakeTimer--;
  else game.shakeAmount = 0;
  if (game.flash > 0) game.flash--;
  if (game.bannerTimer > 0 && !game.dead) game.bannerTimer--;
  stepParticles(game);
  if (game.dead) {
    stepDead(game);
    return;
  }
  if (game.finished) {
    stepFin(game);
    game.frame++;
    return;
  }
  if (game.mode === "car") stepCar(game);
  else if (game.mode === "fly") stepFly(game);
  else stepRun(game);
}

/* ein Bildschirm-Frame (von Phaser gerufen, delta in ms): feste 60-Hz-Schritte, dann zeichnen */
function frame(game: Game, delta: number) {
  if (game.stopped) return;
  if (game.ui.adjustDelta) delta = game.ui.adjustDelta(delta, game);
  game.frameAccumulator += Math.min(100, delta);
  if (game.paused) {
    game.frameAccumulator = 0;
    draw(game);
    drawPause(game);
    game.ui.afterDraw?.(game);
    presentLayer();
    syncLevelViews(game);
    return;
  }
  while (game.frameAccumulator >= 1000 / 60) {
    step(game);
    game.frameAccumulator -= 1000 / 60;
  }
  draw(game);
  game.ui.afterDraw?.(game);
  presentLayer();
  syncLevelViews(game);
}

export function runLevel(cv: HTMLCanvasElement, level: Level, ui: GameUi) {
  const game: Game = { canvas: cv, level: level, ui } as Partial<Game> as Game; /* wird gleich unten befüllt */
  game.dpr = Math.min(
    2,
    window.devicePixelRatio || 1,
  ); /* Pixel-Art braucht nicht mehr, spart auf Handys viel Füllarbeit */
  /* Spielbild füllt die Fläche: bei breitem Bildschirm sieht man mehr von der Welt (Boss-Arenen bleiben 400 breit) */
  game.isArena = (game.level.w || 400) <= 400;
  game.viewWidth = 400;
  fitView(game);
  const onResize = () => {
    if (!game.stopped) fitView(game);
  };
  addEventListener("resize", onResize);
  setTimeout(onResize, 60);
  game.keys = game.ui.keys;
  game.sfx = game.ui.sfx;
  game.cape = game.ui.cape || 0;
  game.theme = themes[game.level.theme] || themes[0];
  game.levelWidth = game.level.w || 400;
  game.mode = game.level.mode || "run";

  /* Superkräfte: Doppelsprung (ab 1-4), Gleiter (mit Cape), Zeitlupe (Teppich), Einmachglas (Extra-Leben) */
  game.powers = game.ui.powers || {};
  game.jar = null;
  game.jarState = 0;
  game.invincibleTimer = 0;
  game.bulletTime = 0;
  game.bulletTimeLeft = 3;
  game.bulletTimeCooldown = 0;
  game.megaPickup = null;
  game.megaTimer = 0;
  game.megaAfterDeaths =
    8 +
    Math.floor(
      Math.random() * 5,
    ); /* nach 8–12 Toden taucht die MEGA-GURKE als Hilfe auf */ /* MEGA-GURKE: 3x so groß für 15 s */
  game.deaths = 0;
  game.frame = 0;
  game.dead = 0;
  game.finished = 0;
  game.finishTimer = 0;
  game.frameAccumulator = 0;
  game.stopped = false;
  game.tires = [];
  game.tireTimer = 0;
  game.nitroBottles = [];
  game.cameraY = 0;
  game.pickles = (game.level.pickles || []).map(({ x, y }) => ({ x, y, collected: false }) as Pickup);
  game.picklesCollected = 0;
  game.trampolines = (game.level.tramps || []).map(({ x, y }) => ({ x, y, squash: 0 }) as Trampoline);
  game.cameraX = 0;
  game.cameraSpeed = 0;
  game.shakeTimer = 0;
  game.shakeAmount = 0;
  game.irisTimer = 0;
  game.checkpoint = null;
  game.flash = 0;
  game.bannerTimer = 40;
  game.player = undefined;
  game.floors = undefined;
  game.spikes = undefined;
  game.crushers = undefined;
  game.saws = undefined;
  game.boards = undefined;
  game.movingPlatforms = undefined;
  game.flames = undefined;
  game.throwers = undefined;
  game.projectiles = undefined;
  game.foes = undefined;
  game.trees = undefined;
  game.birds = undefined;
  game.towers = undefined;
  game.tanks = undefined;
  game.boss = undefined;
  game.door = undefined;
  game.checkpoints = undefined;
  game.droppers = undefined;
  game.track = undefined;
  game.obstacles = undefined;
  game.car = undefined;
  game.gravity = undefined;
  game.gravityDir = undefined;
  game.wind = undefined;
  game.slow = undefined;
  game.particles = [];
  game.floatTexts = [];
  game.splats = [];
  game.screenSplats = [];
  game.knockout = null;
  game.confetti = [];
  game.rings = [];

  game.rng = 1;

  initBackground(game);
  /* Bazooka: erscheint, wenn der Boss nur noch ein Leben hat. Aufheben, dann mit 💥 (Taste F) feuern. */
  game.bazooka = null;
  game.rockets = [];
  game.isTouch = matchMedia("(hover: none)").matches;

  /* ---------- Zeichnen ---------- */
  game.skyGradient = null;
  game.maxProgress = 0;
  game.hudX = 0;
  game.paused = false;
  loadLevel(game);
  placeJar(game);
  openLevelViews(getLevelScene(), game);
  const frameCallback = (delta: number) => frame(game, delta);
  setFrameCallback(frameCallback);
  game.api = {
    stop() {
      removeEventListener("resize", onResize);
      game.stopped = true;
      clearFrameCallback(frameCallback);
      closeLevelViews();
      sound.engineOff();
    },
    get paused() {
      return game.paused;
    },
    setPaused(v) {
      game.paused = !!v;
      if (game.paused) sound.engineOff();
      for (const k in game.ui.keys) game.ui.keys[k] = false;
    },
    get deaths() {
      return game.deaths;
    },
    debug: {
      get door() {
        return game.door;
      },
      get spikes() {
        return game.spikes;
      },
      get crushers() {
        return game.crushers;
      },
      get tires() {
        return game.tires;
      },
      get tireTimer() {
        return game.tireTimer;
      },
      trackY: (x) => trackY(game, x),
      get saws() {
        return game.saws;
      },
      get nitroBottles() {
        return game.nitroBottles;
      },
      get megaPickup() {
        return game.megaPickup;
      },
      get deaths() {
        return game.deaths;
      },
      get megaAfterDeaths() {
        return game.megaAfterDeaths;
      },
      get foes() {
        return game.foes;
      },
      get megaTimer() {
        return game.megaTimer;
      },
      get boards() {
        return game.boards;
      },
      get bazooka() {
        return game.bazooka;
      },
      get jar() {
        return game.jar;
      },
      get jarState() {
        return game.jarState;
      },
      get bulletTime() {
        return game.bulletTime;
      },
      get bulletTimeLeft() {
        return game.bulletTimeLeft;
      },
      get player() {
        return game.player;
      },
      get birds() {
        return game.birds;
      },
      get car() {
        return game.car;
      },
      get boss() {
        return game.boss;
      },
      get cameraX() {
        return game.cameraX;
      },
      get frame() {
        return game.frame;
      },
      get dead() {
        return game.dead;
      },
      get finished() {
        return game.finished;
      },
      get projectiles() {
        return game.projectiles;
      },
      /* nur lesen, für den Golden-Test */ get floors() {
        return game.floors;
      },
      get movingPlatforms() {
        return game.movingPlatforms;
      },
      get flames() {
        return game.flames;
      },
      get throwers() {
        return game.throwers;
      },
      get trees() {
        return game.trees;
      },
      get towers() {
        return game.towers;
      },
      get tanks() {
        return game.tanks;
      },
      get droppers() {
        return game.droppers;
      },
      get obstacles() {
        return game.obstacles;
      },
      get checkpoints() {
        return game.checkpoints;
      },
      get pickles() {
        return game.pickles;
      },
      get trampolines() {
        return game.trampolines;
      },
      get gravityDir() {
        return game.gravityDir;
      },
      get cameraY() {
        return game.cameraY;
      },
      get wind() {
        return game.wind;
      },
      get slow() {
        return game.slow;
      },
      step: (...a) => (step as any)(game, ...a),
      draw: () => {
        draw(game);
        presentLayer();
        syncLevelViews(game);
        renderNow();
      },
      get viewWidth() {
        return game.viewWidth;
      },
      get nativeViewCount() {
        return game.nativeViews.size;
      },
      /* Gleichheitstest: denselben Zustand nur mit der Leinwand-Schicht zeichnen (alter Zeichencode als Referenz).
         Die Schicht liegt dabei oben und deckt die Ansichten mit dem Himmel ganz ab. */
      drawLayerOnly: () => {
        const views = game.nativeViews;
        game.nativeViews = new Set();
        setLayerOnTop(true);
        draw(game);
        presentLayer();
        renderNow();
        game.nativeViews = views;
        setLayerOnTop(views.size > 0);
      },
      die: (...a) => (die as any)(game, ...a),
      finish: (...a) => (finish as any)(game, ...a),
      setCp(x, y) {
        game.checkpoint = { x, y: y || floorY };
        loadLevel(game);
      },
    },
  };
  return game.api;
}
