// @ts-check
// Laden und Neustart eines Levels: Startzustand, Plattformen, Gegner, Einmachglas
import { FLOOR, EASE } from "./constants.js";
import { clampCam, focusX } from "./util.js";
import { float } from "./fx.js";
import { trackY } from "./modes/car.js";
import { makeBoss } from "./boss/common.js";

/* ---------- Laden / Neustart ---------- */
/** @param {Game} S */
export function load(S) {
  S.frame = 0;
  S.gravity = S.level.g || 0.5;
  S.gravityDir = 1;
  S.wind = 0;
  S.slow = 0;
  S.projectiles = [];
  S.tires = [];
  S.tireTimer = S.level.tires ? 120 : 0;
  S.flash = 0;
  S.knockout = null;
  S.confetti = [];
  S.rings = [];
  const sx = S.checkpoint ? S.checkpoint.x : S.level.spawn || 20,
    sy = S.checkpoint ? S.checkpoint.y : S.level.spawnY || FLOOR;
  S.player = {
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
  S.invincibleTimer = 0;
  S.bulletTime = 0;
  S.bulletTimeLeft = S.level.boss ? 3 : 4;
  S.bulletTimeCooldown = 0;
  S.megaTimer = 0;
  if (S.level.mega) S.megaPickup = { x: S.level.mega.x, y: FLOOR - 30, collected: false };
  S.floors = (S.level.floor || []).map(
    ({ from: a, to: b, fall: t, y }) =>
      /** @type {Floor} */ ({
        x: a,
        w: b - a,
        y: y || FLOOR,
        h: y && y < FLOOR ? 10 : 60,
        trigger: t || 0,
        falling: false,
        vy: 0,
        crumbleTimer: 0,
      }),
  );
  (S.level.roof || []).forEach(({ from: a, to: b }) =>
    S.floors.push({
      x: a,
      w: b - a,
      y: -20,
      h: (S.level.roofY || 40) + 20,
      trigger: 0,
      falling: false,
      vy: 0,
      crumbleTimer: 0,
      isRoof: 1,
    }),
  );
  S.spikes = (S.level.spikes || []).map(
    ({ from: a, to: b, trig: t, y, back }) =>
      /** @type {Spike} */ ({
        x: a,
        w: b - a,
        trigger: t || 0,
        h: t ? 0 : 10,
        y: y || FLOOR,
        backAfter: back || 0,
      }),
  ); /* back = n: klappt erst hoch, wenn die Tür n-mal gesprungen ist und man zurück nach links läuft */
  S.crushers = [];
  (S.level.crush || []).forEach(({ from: a, to: b, trig: t, back, stack }) => {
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
      groundY: FLOOR - 25,
    };
    S.crushers.push(c);
    if (stack)
      S.crushers.push({
        x: a,
        w: b - a,
        h: 25,
        y: -40,
        trigger: t,
        falling: false,
        vy: 0,
        landed: false,
        groundY: FLOOR - 50,
        after: c,
        waitTimer: stack,
      });
  }); /* stack: zweiter Block fällt kurz danach obendrauf */
  S.saws = (S.level.saws || []).map(
    ({ x, y, r, ax, ay, per, ph, kind }) =>
      /** @type {Saw} */ ({
        centerX: x,
        centerY: y,
        radius: r,
        ampX: ax,
        ampY: ay,
        period: per / EASE,
        phase: ph,
        kind,
        x,
        y,
      }),
  );
  S.boards = (S.level.boards || []).map(
    ({ x, w, toX: x2, speed: sp }) =>
      /** @type {Board} */ ({
        x,
        w,
        toX: x2,
        speed: sp,
        moving: false,
        y: FLOOR,
        h: 6,
      }),
  );
  S.movingPlatforms = (S.level.mps || [])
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
      (S.level.plats || []).map(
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
  S.flames = (S.level.flames || []).map(
    ({ x, dir, len, per, on, ph, y }) =>
      /** @type {Flame} */ ({
        x,
        dir,
        len,
        period: per,
        onTime: on,
        phase: ph,
        y: y || FLOOR,
      }),
  );
  S.throwers = (S.level.throwers || []).map(
    ({ x, y, every, ph }) =>
      /** @type {Thrower} */ ({
        x,
        y,
        every: Math.round((every * (S.level.throwSlow || 1)) / EASE),
        phase: ph || 0,
        armTimer: 0,
      }),
  );
  S.tanks = (S.level.tanks || []).map(
    ({ x, w, from: a, to: b, speed: sp, every }) =>
      /** @type {Tank} */ ({
        x,
        y: FLOOR - 24,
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
  S.foes = (S.level.foes || []).map(
    ({ x, from: a, to: b, speed: sp, kind, y }) =>
      /** @type {Foe} */ ({
        x,
        fromX: a,
        toX: b,
        speed: sp,
        kind: kind || "zwiebel",
        y: y || FLOOR,
        dir: -1,
        dead: 0,
        w: kind === "biene" ? 16 : kind === "tomatino" ? 14 : 18,
        h: kind === "biene" ? 14 : kind === "tomatino" ? 14 : 18,
        phase: x * 0.1,
      }),
  );
  S.trees = [];
  (S.level.trees || []).forEach(({ x, apples: n, regrow, lead: ahead }) => {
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
    S.trees.push(tr);
  });
  S.droppers = (S.level.drops || []).map(
    ({ x, every, ph }) =>
      /** @type {Dropper} */ ({
        x,
        every: Math.round((every / EASE) * (S.mode === "fly" ? 1.25 : 1)),
        phase: ph || 0,
      }),
  );
  S.checkpoints = (S.level.cps || []).map(
    ({ x, y }) =>
      /** @type {Checkpoint} */ ({
        x,
        y: y || FLOOR,
        active: S.checkpoint && S.checkpoint.x >= x,
      }),
  );
  S.door = S.level.door
    ? {
        x: S.level.door.x,
        y: S.level.door.y,
        hops: (S.level.door.hops
          ? S.level.door.hops.map((h) => [h.when, h.at, h.x, h.y])
          : S.level.door.run
            ? [[">", S.level.door.run, S.level.door.to, S.level.door.y]]
            : []
        ).map((h) => h.slice()),
        moving: false,
        moved: 0,
        targetX: 0,
        targetY: 0,
      }
    : null;
  if (S.door && S.checkpoint && S.checkpoint.doorMoves)
    for (let k = 0; k < S.checkpoint.doorMoves && S.door.hops.length; k++) {
      const h = S.door.hops.shift();
      S.door.x = h[2];
      S.door.y = h[3];
      S.door.moved++;
    }
  S.boss = S.level.boss ? makeBoss(S, S.level.boss) : null;
  S.bazooka = null;
  S.rockets = [];
  if (S.player) S.player.hasBazooka = 0;
  if (S.ui.arm)
    S.ui.arm(
      S.mode === "fly" ? S.bulletTimeLeft : S.level.tower ? 1 : 0,
      S.mode === "fly" ? "⏳" : S.level.tower ? "⤓" : undefined,
    );
  if (
    S.mode === "run" &&
    !S.level.roof &&
    !S.level.water &&
    S.deaths >= S.megaAfterDeaths &&
    !(S.megaPickup && S.level.mega)
  ) {
    /* Hilfe nach vielen Toden: kurz vor der Gurke auf sicherem Boden */
    S.megaPickup = null;
    for (const d of [60, 90, 40, 120, 30, 150]) {
      const x = S.player.x + 8 + d;
      const f = S.floors.find((f) => !f.trigger && f.y === FLOOR && x > f.x + 10 && x < f.x + f.w - 10);
      if (f && !(S.level.spikes || []).some(({ from: a, to: b }) => x > a - 16 && x < b + 16)) {
        S.megaPickup = { x, y: FLOOR - 30, collected: false };
        break;
      }
    }
    if (S.megaPickup && S.deaths === S.megaAfterDeaths)
      float(S, S.megaPickup.x, S.megaPickup.y - 26, "HILFE IST DA!", "#7fd66b", true);
  }
  /* Auto */
  S.track = S.level.track || null;
  S.obstacles = (S.level.obst || []).map(({ x, kind }) => ({ x, kind: kind || "kegel" }));
  if (S.mode === "car") {
    const x0 = S.checkpoint ? S.checkpoint.x : S.level.spawn || 40;
    S.car = {
      x: x0,
      y: trackY(S, x0) ?? FLOOR,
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
    S.nitroBottles = [];
    const segs = S.track || [],
      end = S.level.finish || S.levelWidth;
    const okNB = (x) => {
      const y = trackY(S, x);
      if (y == null) return false;
      for (let d = -50; d <= 50; d += 10) {
        const yy = trackY(S, x + d);
        if (yy == null || Math.abs(yy - y) > 6) return false;
      } /* nicht an Rampen und Kanten */
      return (
        !S.obstacles.some((o) => Math.abs(o.x - x) < 60) &&
        !(S.level.spikes || []).some(({ from: a, to: b }) => x > a - 60 && x < b + 60) &&
        !(S.level.flames || []).some((f) => Math.abs(f.x - x) < 70)
      );
    };
    for (let i = 0; i < segs.length - 1; i++) {
      const e = segs[i][segs[i].length - 1][0],
        nx = segs[i + 1][0][0];
      if (nx - e > 40) {
        for (const d of [140, 180, 110, 220, 260, 300, 90]) {
          if (okNB(e - d)) {
            S.nitroBottles.push({ x: e - d, collected: false });
            break;
          }
        }
      }
    }
    for (let x = 350; x < end - 100; x += 20) {
      if (!okNB(x)) continue;
      if (S.nitroBottles.some((b) => Math.abs(b.x - x) < 420)) continue;
      S.nitroBottles.push({ x, collected: false });
    }
    S.nitroBottles.forEach((b) => (b.y = trackY(S, b.x) - 24));
  }
  /* Teppich */
  S.birds = (S.level.birds || []).map(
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
  S.towers = (S.level.towers || []).map(({ x, w, top, hang }) => /** @type {Tower} */ ({ x, w, top, hang: !!hang }));
  if (S.mode === "fly") {
    S.player = {
      x: S.checkpoint ? S.checkpoint.x : S.level.spawn || 40,
      y: S.checkpoint ? S.checkpoint.y : 100,
      w: 34,
      h: 26,
      vx: 0,
      vy: 0,
      facing: 1,
      tilt: 0,
    };
  }
  S.cameraX = clampCam(S, S.mode === "fly" ? (S.checkpoint ? S.checkpoint.x - 60 : 0) : focusX(S) - 170);
  if (S.level.chase) {
    S.cameraX = Math.max(0, S.player.x - 60);
    S.cameraSpeed = S.level.chase;
  }
  S.cameraY = S.level.tower ? Math.max(S.level.tower, Math.min(0, S.player.y + 12 - 130)) : 0;
  S.ui.tip(S.deaths >= 3 && S.level.tip ? "Tipp: " + S.level.tip : S.level.hello || "Rette die Gurke!");
}

/* Einmachglas auf sicheren Boden um 35 % des Levels legen (nach load) */
/** @param {Game} S */
export function placeJar(S) {
  if (
    S.powers.jar &&
    S.mode === "run" &&
    !S.level.boss &&
    !S.level.bonus &&
    !S.level.roof &&
    !S.level.water &&
    !S.level.flip &&
    (S.level.n || 0) >= 5
  ) {
    /* Einmachglas auf sicheren Boden um 35 % des Levels legen */
    if (S.level.jarAt) S.jar = { x: S.level.jarAt.x, y: S.level.jarAt.y - 26 };
    const bad = (x) =>
      (S.level.spikes || []).some(({ from: a, to: b }) => x > a - 24 && x < b + 24) ||
      (S.level.crush || []).some(({ from: a, to: b }) => x > a - 20 && x < b + 20) ||
      (S.level.trees || []).some(({ x: t }) => Math.abs(x - t) < 40);
    for (let d = 0; d < 400 && !S.jar; d += 10)
      for (const x of [S.levelWidth * 0.35 + d, S.levelWidth * 0.35 - d]) {
        const f = S.floors.find((f) => !f.trigger && f.y === FLOOR && x > f.x + 12 && x < f.x + f.w - 12);
        if (f && !bad(x) && x > 80) {
          S.jar = { x, y: FLOOR - 26 };
          break;
        }
      }
  }
}
