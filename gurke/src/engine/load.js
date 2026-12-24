// @ts-check
// Laden und Neustart eines Levels: Startzustand, Plattformen, Gegner, Einmachglas
import { floorY, ease } from "./constants.js";
import { clampCam, focusX } from "./util.js";
import { float } from "./fx.js";
import { trackY } from "./modes/car.js";
import { makeBoss } from "./boss/common.js";

/* ---------- Laden / Neustart ---------- */
/** @param {Game} game */
export function loadLevel(game) {
  game.frame = 0;
  game.gravity = game.level.g || 0.5;
  game.gravityDir = 1;
  game.wind = 0;
  game.slow = 0;
  game.projectiles = [];
  game.tires = [];
  game.tireTimer = game.level.tires ? 120 : 0;
  game.flash = 0;
  game.knockout = null;
  game.confetti = [];
  game.rings = [];
  const sx = game.checkpoint ? game.checkpoint.x : game.level.spawn || 20,
    sy = game.checkpoint ? game.checkpoint.y : game.level.spawnY || floorY;
  game.player = {
    x: sx,
    y: sy - 24,
    w: 16,
    h: 24,
    vx: 0,
    vy: 0,
    onGround: true,
    facing: 1,
    coyoteTime: 0,
    standingOn: null,
    carryVx: 0,
    bounceTimer: 0,
    squash: 0,
    runPhase: 0,
    doubleJumpReady: 1,
  };
  game.invincibleTimer = 0;
  game.bulletTime = 0;
  game.bulletTimeLeft = game.level.boss ? 3 : 4;
  game.bulletTimeCooldown = 0;
  game.megaTimer = 0;
  if (game.level.mega) game.megaPickup = { x: game.level.mega.x, y: floorY - 30, collected: false };
  game.floors = (game.level.floor || []).map(
    ({ from: a, to: b, fall: t, y }) =>
      /** @type {Floor} */ ({
        x: a,
        w: b - a,
        y: y || floorY,
        h: y && y < floorY ? 10 : 60,
        trigger: t || 0,
        falling: false,
        vy: 0,
        crumbleTimer: 0,
      }),
  );
  (game.level.roof || []).forEach(({ from: a, to: b }) =>
    game.floors.push({
      x: a,
      w: b - a,
      y: -20,
      h: (game.level.roofY || 40) + 20,
      trigger: 0,
      falling: false,
      vy: 0,
      crumbleTimer: 0,
      isRoof: 1,
    }),
  );
  game.spikes = (game.level.spikes || []).map(
    ({ from: a, to: b, trig: t, y, back }) =>
      /** @type {Spike} */ ({
        x: a,
        w: b - a,
        trigger: t || 0,
        h: t ? 0 : 10,
        y: y || floorY,
        backAfter: back || 0,
      }),
  ); /* back = n: klappt erst hoch, wenn die Tür n-mal gesprungen ist und man zurück nach links läuft */
  game.crushers = [];
  (game.level.crush || []).forEach(({ from: a, to: b, trig: t, back, stack }) => {
    /** @type {Crusher} */
    const c = {
      x: a,
      w: b - a,
      h: 25,
      y: -40,
      trigger: t,
      back: back || 0,
      falling: false,
      vy: 0,
      landed: false,
      groundY: floorY - 25,
    };
    game.crushers.push(c);
    if (stack)
      game.crushers.push({
        x: a,
        w: b - a,
        h: 25,
        y: -40,
        trigger: t,
        falling: false,
        vy: 0,
        landed: false,
        groundY: floorY - 50,
        after: c,
        waitTimer: stack,
      });
  }); /* stack: zweiter Block fällt kurz danach obendrauf */
  game.saws = (game.level.saws || []).map(
    ({ x, y, r, ax, ay, per, ph, kind }) =>
      /** @type {Saw} */ ({
        centerX: x,
        centerY: y,
        radius: r,
        ampX: ax,
        ampY: ay,
        period: per / ease,
        phase: ph,
        kind,
        x,
        y,
      }),
  );
  game.boards = (game.level.boards || []).map(
    ({ x, w, toX: x2, speed: sp }) =>
      /** @type {Board} */ ({
        x,
        w,
        toX: x2,
        speed: sp,
        moving: false,
        y: floorY,
        h: 6,
      }),
  );
  game.movingPlatforms = (game.level.mps || [])
    .map(
      ({ x, y, w, ax, ay, per, ph }) =>
        /** @type {MovingPlatform} */ ({
          centerX: x,
          centerY: y,
          x,
          y,
          w,
          h: 14,
          ampX: ax,
          ampY: ay,
          period: per,
          phase: ph,
          crumbleTimer: 0,
          goneTimer: 0,
          crumbles: 1,
        }),
    )
    .concat(
      (game.level.plats || []).map(
        ({ x, y, w, ax, ay, per, ph }) =>
          /** @type {MovingPlatform} */ ({
            centerX: x,
            centerY: y,
            x,
            y,
            w,
            h: 10,
            ampX: ax || 0,
            ampY: ay || 0,
            period: per || 100,
            phase: ph || 0,
            crumbleTimer: 0,
            goneTimer: 0,
            crumbles: 0,
          }),
      ),
    );
  game.flames = (game.level.flames || []).map(
    ({ x, dir, len, per, on, ph, y }) =>
      /** @type {Flame} */ ({
        x,
        dir,
        len,
        period: per,
        onTime: on,
        phase: ph,
        y: y || floorY,
      }),
  );
  game.throwers = (game.level.throwers || []).map(
    ({ x, y, every, ph }) =>
      /** @type {Thrower} */ ({
        x,
        y,
        every: Math.round((every * (game.level.throwSlow || 1)) / ease),
        phase: ph || 0,
        armTimer: 0,
      }),
  );
  game.tanks = (game.level.tanks || []).map(
    ({ x, w, from: a, to: b, speed: sp, every }) =>
      /** @type {Tank} */ ({
        x,
        y: floorY - 24,
        w,
        h: 24,
        fromX: a,
        toX: b,
        speed: sp,
        every,
        dir: -1,
        shotCount: 0,
        pauseTimer: 0,
        facing: -1,
        dx: 0,
      }),
  );
  game.foes = (game.level.foes || []).map(
    ({ x, from: a, to: b, speed: sp, kind, y }) =>
      /** @type {Foe} */ ({
        x,
        fromX: a,
        toX: b,
        speed: sp,
        kind: kind || "zwiebel",
        y: y || floorY,
        dir: -1,
        dead: 0,
        w: kind === "biene" ? 16 : kind === "tomatino" ? 14 : 18,
        h: kind === "biene" ? 14 : kind === "tomatino" ? 14 : 18,
        phase: x * 0.1,
      }),
  );
  game.trees = [];
  (game.level.trees || []).forEach(({ x, apples: n, regrow, lead: ahead }) => {
    /** @type {Tree} */
    const tr = { x, apples: [] };
    for (let k = 0; k < n; k++) {
      const ang = -Math.PI * 0.9 + ((k + 0.5) / n) * Math.PI * 0.8;
      tr.apples.push({
        homeX: x + Math.cos(ang) * 26,
        homeY: 118 + Math.sin(ang) * 14 + 16,
        x: 0,
        y: 0,
        mode: 0,
        vy: 0,
        regrow: regrow || 0,
        lead: ahead || 90,
        waitTimer: 0,
      });
    }
    tr.apples.forEach((a) => {
      a.x = a.homeX;
      a.y = a.homeY;
    });
    game.trees.push(tr);
  });
  game.droppers = (game.level.drops || []).map(
    ({ x, every, ph }) =>
      /** @type {Dropper} */ ({
        x,
        every: Math.round((every / ease) * (game.mode === "fly" ? 1.25 : 1)),
        phase: ph || 0,
      }),
  );
  game.checkpoints = (game.level.cps || []).map(
    ({ x, y }) =>
      /** @type {Checkpoint} */ ({
        x,
        y: y || floorY,
        active: game.checkpoint && game.checkpoint.x >= x,
      }),
  );
  game.door = game.level.door
    ? {
        x: game.level.door.x,
        y: game.level.door.y,
        hops: (game.level.door.hops
          ? game.level.door.hops.map((h) => [h.when, h.at, h.x, h.y])
          : game.level.door.run
            ? [[">", game.level.door.run, game.level.door.to, game.level.door.y]]
            : []
        ).map((h) => h.slice()),
        moving: false,
        moved: 0,
        targetX: 0,
        targetY: 0,
      }
    : null;
  if (game.door && game.checkpoint && game.checkpoint.doorMoves)
    for (let k = 0; k < game.checkpoint.doorMoves && game.door.hops.length; k++) {
      const h = game.door.hops.shift();
      game.door.x = h[2];
      game.door.y = h[3];
      game.door.moved++;
    }
  game.boss = game.level.boss ? makeBoss(game, game.level.boss) : null;
  game.bazooka = null;
  game.rockets = [];
  if (game.player) game.player.hasBazooka = 0;
  if (game.ui.arm)
    game.ui.arm(
      game.mode === "fly" ? game.bulletTimeLeft : game.level.tower ? 1 : 0,
      game.mode === "fly" ? "⏳" : game.level.tower ? "⤓" : undefined,
    );
  if (
    game.mode === "run" &&
    !game.level.roof &&
    !game.level.water &&
    game.deaths >= game.megaAfterDeaths &&
    !(game.megaPickup && game.level.mega)
  ) {
    /* Hilfe nach vielen Toden: kurz vor der Gurke auf sicherem Boden */
    game.megaPickup = null;
    for (const d of [60, 90, 40, 120, 30, 150]) {
      const x = game.player.x + 8 + d;
      const f = game.floors.find((f) => !f.trigger && f.y === floorY && x > f.x + 10 && x < f.x + f.w - 10);
      if (f && !(game.level.spikes || []).some(({ from: a, to: b }) => x > a - 16 && x < b + 16)) {
        game.megaPickup = { x, y: floorY - 30, collected: false };
        break;
      }
    }
    if (game.megaPickup && game.deaths === game.megaAfterDeaths)
      float(game, game.megaPickup.x, game.megaPickup.y - 26, "HILFE IST DA!", "#7fd66b", true);
  }
  /* Auto */
  game.track = game.level.track || null;
  game.obstacles = (game.level.obst || []).map(({ x, kind }) => ({ x, kind: kind || "kegel" }));
  if (game.mode === "car") {
    const x0 = game.checkpoint ? game.checkpoint.x : game.level.spawn || 40;
    game.car = {
      x: x0,
      y: trackY(game, x0) ?? floorY,
      vx: 2,
      vy: 0,
      onGround: true,
      angle: 0,
      nitro: 100,
      boost: false,
      jumpHeld: true,
      wheelAngle: 0,
    };
    /* Nitro lädt sich nicht mehr auf: Flaschen kurz vor jeder Lücke und ab und zu dazwischen */
    game.nitroBottles = [];
    const segs = game.track || [],
      end = game.level.finish || game.levelWidth;
    const okNB = (x) => {
      const y = trackY(game, x);
      if (y == null) return false;
      for (let d = -50; d <= 50; d += 10) {
        const yy = trackY(game, x + d);
        if (yy == null || Math.abs(yy - y) > 6) return false;
      } /* nicht an Rampen und Kanten */
      return (
        !game.obstacles.some((o) => Math.abs(o.x - x) < 60) &&
        !(game.level.spikes || []).some(({ from: a, to: b }) => x > a - 60 && x < b + 60) &&
        !(game.level.flames || []).some((f) => Math.abs(f.x - x) < 70)
      );
    };
    for (let i = 0; i < segs.length - 1; i++) {
      const e = segs[i][segs[i].length - 1][0],
        nx = segs[i + 1][0][0];
      if (nx - e > 40) {
        for (const d of [140, 180, 110, 220, 260, 300, 90]) {
          if (okNB(e - d)) {
            game.nitroBottles.push({ x: e - d, collected: false });
            break;
          }
        }
      }
    }
    for (let x = 350; x < end - 100; x += 20) {
      if (!okNB(x)) continue;
      if (game.nitroBottles.some((b) => Math.abs(b.x - x) < 420)) continue;
      game.nitroBottles.push({ x, collected: false });
    }
    game.nitroBottles.forEach((b) => (b.y = trackY(game, b.x) - 24));
  }
  /* Teppich */
  game.birds = (game.level.birds || []).map(
    ({ x, y, kind, speed: sp }) =>
      /** @type {Bird} */ ({
        x,
        y,
        baseY: y,
        kind: kind || "w",
        speed: sp || 1.6,
        active: false,
        mode: 0,
        vx: 0,
        vy: 0,
        dead: false,
        phase: x * 0.07,
      }),
  );
  game.towers = (game.level.towers || []).map(
    ({ x, w, top, hang }) => /** @type {Tower} */ ({ x, w, top, hang: !!hang }),
  );
  if (game.mode === "fly") {
    game.player = {
      x: game.checkpoint ? game.checkpoint.x : game.level.spawn || 40,
      y: game.checkpoint ? game.checkpoint.y : 100,
      w: 34,
      h: 26,
      vx: 0,
      vy: 0,
      facing: 1,
      tilt: 0,
    };
  }
  game.cameraX = clampCam(
    game,
    game.mode === "fly" ? (game.checkpoint ? game.checkpoint.x - 60 : 0) : focusX(game) - 170,
  );
  if (game.level.chase) {
    game.cameraX = Math.max(0, game.player.x - 60);
    game.cameraSpeed = game.level.chase;
  }
  game.cameraY = game.level.tower ? Math.max(game.level.tower, Math.min(0, game.player.y + 12 - 130)) : 0;
  game.ui.tip(game.deaths >= 3 && game.level.tip ? "Tipp: " + game.level.tip : game.level.hello || "Rette die Gurke!");
}

/* Einmachglas auf sicheren Boden um 35 % des Levels legen (nach load) */
/** @param {Game} game */
export function placeJar(game) {
  if (
    game.powers.jar &&
    game.mode === "run" &&
    !game.level.boss &&
    !game.level.bonus &&
    !game.level.roof &&
    !game.level.water &&
    !game.level.flip &&
    (game.level.n || 0) >= 5
  ) {
    /* Einmachglas auf sicheren Boden um 35 % des Levels legen */
    if (game.level.jarAt) game.jar = { x: game.level.jarAt.x, y: game.level.jarAt.y - 26 };
    const bad = (x) =>
      (game.level.spikes || []).some(({ from: a, to: b }) => x > a - 24 && x < b + 24) ||
      (game.level.crush || []).some(({ from: a, to: b }) => x > a - 20 && x < b + 20) ||
      (game.level.trees || []).some(({ x: t }) => Math.abs(x - t) < 40);
    for (let d = 0; d < 400 && !game.jar; d += 10)
      for (const x of [game.levelWidth * 0.35 + d, game.levelWidth * 0.35 - d]) {
        const f = game.floors.find((f) => !f.trigger && f.y === floorY && x > f.x + 12 && x < f.x + f.w - 12);
        if (f && !bad(x) && x > 80) {
          game.jar = { x, y: floorY - 26 };
          break;
        }
      }
  }
}
