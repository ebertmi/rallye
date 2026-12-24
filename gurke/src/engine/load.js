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
  S.fr = 0;
  S.G = S.L.g || 0.5;
  S.gs = 1;
  S.wind = 0;
  S.slow = 0;
  S.PR = [];
  S.TY = [];
  S.tyT = S.L.tires ? 120 : 0;
  S.flash = 0;
  S.KO = null;
  S.CF = [];
  S.RING = [];
  const sx = S.cpt ? S.cpt.x : S.L.spawn || 20,
    sy = S.cpt ? S.cpt.y : S.L.spawnY || FLOOR;
  S.P = {
    x: sx,
    y: sy - 24,
    w: 16,
    h: 24,
    vx: 0,
    vy: 0,
    ground: true,
    face: 1,
    coy: 0,
    on: null,
    carry: 0,
    bnc: 0,
    sq: 0,
    run: 0,
    dj: 1,
  };
  S.inv = 0;
  S.bt = 0;
  S.btN = S.L.boss ? 3 : 4;
  S.btCd = 0;
  S.megaT = 0;
  if (S.L.mega) S.MEGA = { x: S.L.mega.x, y: FLOOR - 30, got: false };
  S.F = (S.L.floor || []).map(({ from: a, to: b, fall: t, y }) => ({
    x: a,
    w: b - a,
    y: y || FLOOR,
    h: y && y < FLOOR ? 10 : 60,
    t: t || 0,
    fall: false,
    vy: 0,
    st: 0,
  }));
  (S.L.roof || []).forEach(({ from: a, to: b }) =>
    S.F.push({ x: a, w: b - a, y: -20, h: (S.L.roofY || 40) + 20, t: 0, fall: false, vy: 0, st: 0, roof: 1 }),
  );
  S.SP = (S.L.spikes || []).map(({ from: a, to: b, trig: t, y, back }) => ({
    x: a,
    w: b - a,
    t: t || 0,
    h: t ? 0 : 10,
    y: y || FLOOR,
    back: back || 0,
  })); /* back = n: klappt erst hoch, wenn die Tür n-mal gesprungen ist und man zurück nach links läuft */
  S.CR = [];
  (S.L.crush || []).forEach(({ from: a, to: b, trig: t, back, stack }) => {
    /** @type {Crusher} */
    const c = { x: a, w: b - a, h: 25, y: -40, t, back: back || 0, on: false, vy: 0, done: false, gy: FLOOR - 25 };
    S.CR.push(c);
    if (stack)
      S.CR.push({
        x: a,
        w: b - a,
        h: 25,
        y: -40,
        t,
        on: false,
        vy: 0,
        done: false,
        gy: FLOOR - 50,
        after: c,
        wait: stack,
      });
  }); /* stack: zweiter Block fällt kurz danach obendrauf */
  S.SW = (S.L.saws || []).map(({ x, y, r, ax, ay, per, ph, kind }) => ({
    cx: x,
    cy: y,
    r,
    ax,
    ay,
    per: per / EASE,
    ph,
    kind,
    x,
    y,
  }));
  S.BD = (S.L.boards || []).map(({ x, w, toX: x2, speed: sp }) => ({ x, w, x2, sp, go: false, y: FLOOR, h: 6 }));
  S.MP = (S.L.mps || [])
    .map(({ x, y, w, ax, ay, per, ph }) => ({
      cx: x,
      cy: y,
      x,
      y,
      w,
      h: 14,
      ax,
      ay,
      per,
      ph,
      st: 0,
      gone: 0,
      crumble: 1,
    }))
    .concat(
      (S.L.plats || []).map(({ x, y, w, ax, ay, per, ph }) => ({
        cx: x,
        cy: y,
        x,
        y,
        w,
        h: 10,
        ax: ax || 0,
        ay: ay || 0,
        per: per || 100,
        ph: ph || 0,
        st: 0,
        gone: 0,
        crumble: 0,
      })),
    );
  S.FL = (S.L.flames || []).map(({ x, dir, len, per, on, ph, y }) => ({ x, dir, len, per, on, ph, y: y || FLOOR }));
  S.TH = (S.L.throwers || []).map(({ x, y, every, ph }) => ({
    x,
    y,
    every: Math.round((every * (S.L.throwSlow || 1)) / EASE),
    ph: ph || 0,
    arm: 0,
  }));
  S.TK = (S.L.tanks || []).map(({ x, w, from: a, to: b, speed: sp, every }) => ({
    x,
    y: FLOOR - 24,
    w,
    h: 24,
    a,
    b,
    sp,
    every,
    dir: -1,
    n: 0,
    pause: 0,
    face: -1,
    dx: 0,
  }));
  S.FO = (S.L.foes || []).map(({ x, from: a, to: b, speed: sp, kind, y }) => ({
    x,
    a,
    b,
    sp,
    kind: kind || "zwiebel",
    y: y || FLOOR,
    dir: -1,
    dead: 0,
    w: kind === "biene" ? 16 : kind === "tomatino" ? 14 : 18,
    h: kind === "biene" ? 14 : kind === "tomatino" ? 14 : 18,
    ph: x * 0.1,
  }));
  S.TRS = [];
  (S.L.trees || []).forEach(({ x, apples: n, regrow, lead: ahead }) => {
    /** @type {Tree} */
    const tr = { x, apples: [] };
    for (let k = 0; k < n; k++) {
      const ang = -Math.PI * 0.9 + ((k + 0.5) / n) * Math.PI * 0.8;
      tr.apples.push({
        hx: x + Math.cos(ang) * 26,
        hy: 118 + Math.sin(ang) * 14 + 16,
        x: 0,
        y: 0,
        st: 0,
        vy: 0,
        regrow: regrow || 0,
        ahead: ahead || 90,
        wait: 0,
      });
    }
    tr.apples.forEach((a) => {
      a.x = a.hx;
      a.y = a.hy;
    });
    S.TRS.push(tr);
  });
  S.DR = (S.L.drops || []).map(({ x, every, ph }) => ({
    x,
    every: Math.round((every / EASE) * (S.MODE === "fly" ? 1.25 : 1)),
    ph: ph || 0,
  }));
  S.CPS = (S.L.cps || []).map(({ x, y }) => ({ x, y: y || FLOOR, on: S.cpt && S.cpt.x >= x }));
  S.D = S.L.door
    ? {
        x: S.L.door.x,
        y: S.L.door.y,
        hops: (S.L.door.hops
          ? S.L.door.hops.map((h) => [h.when, h.at, h.x, h.y])
          : S.L.door.run
            ? [[">", S.L.door.run, S.L.door.to, S.L.door.y]]
            : []
        ).map((h) => h.slice()),
        moving: false,
        moved: 0,
        tx: 0,
        ty: 0,
      }
    : null;
  if (S.D && S.cpt && S.cpt.dm)
    for (let k = 0; k < S.cpt.dm && S.D.hops.length; k++) {
      const h = S.D.hops.shift();
      S.D.x = h[2];
      S.D.y = h[3];
      S.D.moved++;
    }
  S.BS = S.L.boss ? makeBoss(S, S.L.boss) : null;
  S.BZ = null;
  S.ROCK = [];
  if (S.P) S.P.baz = 0;
  if (S.ui.arm)
    S.ui.arm(S.MODE === "fly" ? S.btN : S.L.tower ? 1 : 0, S.MODE === "fly" ? "⏳" : S.L.tower ? "⤓" : undefined);
  if (S.MODE === "run" && !S.L.roof && !S.L.water && S.deaths >= S.megaAt && !(S.MEGA && S.L.mega)) {
    /* Hilfe nach vielen Toden: kurz vor der Gurke auf sicherem Boden */
    S.MEGA = null;
    for (const d of [60, 90, 40, 120, 30, 150]) {
      const x = S.P.x + 8 + d;
      const f = S.F.find((f) => !f.t && f.y === FLOOR && x > f.x + 10 && x < f.x + f.w - 10);
      if (f && !(S.L.spikes || []).some(({ from: a, to: b }) => x > a - 16 && x < b + 16)) {
        S.MEGA = { x, y: FLOOR - 30, got: false };
        break;
      }
    }
    if (S.MEGA && S.deaths === S.megaAt) float(S, S.MEGA.x, S.MEGA.y - 26, "HILFE IST DA!", "#7fd66b", true);
  }
  /* Auto */
  S.TRK = S.L.track || null;
  S.OB = (S.L.obst || []).map(({ x, kind }) => ({ x, kind: kind || "kegel" }));
  if (S.MODE === "car") {
    const x0 = S.cpt ? S.cpt.x : S.L.spawn || 40;
    S.C = {
      x: x0,
      y: trackY(S, x0) ?? FLOOR,
      vx: 2,
      vy: 0,
      ground: true,
      ang: 0,
      nitro: 100,
      boost: false,
      jheld: true,
      wheel: 0,
    };
    /* Nitro lädt sich nicht mehr auf: Flaschen kurz vor jeder Lücke und ab und zu dazwischen */
    S.NB = [];
    const segs = S.TRK || [],
      end = S.L.finish || S.W;
    const okNB = (x) => {
      const y = trackY(S, x);
      if (y == null) return false;
      for (let d = -50; d <= 50; d += 10) {
        const yy = trackY(S, x + d);
        if (yy == null || Math.abs(yy - y) > 6) return false;
      } /* nicht an Rampen und Kanten */
      return (
        !S.OB.some((o) => Math.abs(o.x - x) < 60) &&
        !(S.L.spikes || []).some(({ from: a, to: b }) => x > a - 60 && x < b + 60) &&
        !(S.L.flames || []).some((f) => Math.abs(f.x - x) < 70)
      );
    };
    for (let i = 0; i < segs.length - 1; i++) {
      const e = segs[i][segs[i].length - 1][0],
        nx = segs[i + 1][0][0];
      if (nx - e > 40) {
        for (const d of [140, 180, 110, 220, 260, 300, 90]) {
          if (okNB(e - d)) {
            S.NB.push({ x: e - d, got: false });
            break;
          }
        }
      }
    }
    for (let x = 350; x < end - 100; x += 20) {
      if (!okNB(x)) continue;
      if (S.NB.some((b) => Math.abs(b.x - x) < 420)) continue;
      S.NB.push({ x, got: false });
    }
    S.NB.forEach((b) => (b.y = trackY(S, b.x) - 24));
  }
  /* Teppich */
  S.BI = (S.L.birds || []).map(({ x, y, kind, speed: sp }) => ({
    x,
    y,
    y0: y,
    kind: kind || "w",
    sp: sp || 1.6,
    act: false,
    st: 0,
    vx: 0,
    vy: 0,
    dead: false,
    ph: x * 0.07,
  }));
  S.TW = (S.L.towers || []).map(({ x, w, top, hang }) => ({ x, w, top, hang: !!hang }));
  if (S.MODE === "fly") {
    S.P = {
      x: S.cpt ? S.cpt.x : S.L.spawn || 40,
      y: S.cpt ? S.cpt.y : 100,
      w: 34,
      h: 26,
      vx: 0,
      vy: 0,
      face: 1,
      tilt: 0,
    };
  }
  S.cam = clampCam(S, S.MODE === "fly" ? (S.cpt ? S.cpt.x - 60 : 0) : focusX(S) - 170);
  if (S.L.chase) {
    S.cam = Math.max(0, S.P.x - 60);
    S.camV = S.L.chase;
  }
  S.camY = S.L.tower ? Math.max(S.L.tower, Math.min(0, S.P.y + 12 - 130)) : 0;
  S.ui.tip(S.deaths >= 3 && S.L.tip ? "Tipp: " + S.L.tip : S.L.hello || "Rette die Gurke!");
}

/* Einmachglas auf sicheren Boden um 35 % des Levels legen (nach load) */
/** @param {Game} S */
export function placeJar(S) {
  if (
    S.PW.jar &&
    S.MODE === "run" &&
    !S.L.boss &&
    !S.L.bonus &&
    !S.L.roof &&
    !S.L.water &&
    !S.L.flip &&
    (S.L.n || 0) >= 5
  ) {
    /* Einmachglas auf sicheren Boden um 35 % des Levels legen */
    if (S.L.jarAt) S.JAR = { x: S.L.jarAt.x, y: S.L.jarAt.y - 26 };
    const bad = (x) =>
      (S.L.spikes || []).some(({ from: a, to: b }) => x > a - 24 && x < b + 24) ||
      (S.L.crush || []).some(({ from: a, to: b }) => x > a - 20 && x < b + 20) ||
      (S.L.trees || []).some(({ x: t }) => Math.abs(x - t) < 40);
    for (let d = 0; d < 400 && !S.JAR; d += 10)
      for (const x of [S.W * 0.35 + d, S.W * 0.35 - d]) {
        const f = S.F.find((f) => !f.t && f.y === FLOOR && x > f.x + 12 && x < f.x + f.w - 12);
        if (f && !bad(x) && x > 80) {
          S.JAR = { x, y: FLOOR - 26 };
          break;
        }
      }
  }
}
