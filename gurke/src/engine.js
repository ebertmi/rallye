/* Rette die Gurke – Spiel-Engine.
   Drei Spielarten: "run" (Jump'n'Run, scrollt), "car" (Auto mit Schanzen und Nitro), "fly" (fliegender Teppich).
   Alles selbst gezeichnet auf einem 400 x 240 Canvas. */
import { AU } from "./audio.js";
import { drawCape } from "./levels.js";

const VH = 240,
  FLOOR = 200,
  EASE = 0.9; /* EASE: globaler Leichtigkeits-Faktor (alle Level ca. 10 % leichter) */
export const THEMES = [
  {
    name: "Gemüsegarten",
    sky: ["#1a0b2e", "#3b1a5e"],
    ground: "#ff4f9a",
    edge: "#ffd23f",
    deco: "hills",
    far: "#2b1450",
    near: "#3a1d66",
  },
  {
    name: "Obstwiese",
    sky: ["#0f1f3a", "#2b4a6e"],
    ground: "#4fae5a",
    edge: "#ffd23f",
    deco: "trees",
    far: "#1d3a52",
    near: "#24503f",
  },
  {
    name: "Neon-Straße",
    sky: ["#1b0e40", "#6a2a7a"],
    ground: "#ff4fa3",
    edge: "#7ef9ff",
    deco: "city",
    far: "#2a1760",
    near: "#3a1a70",
  },
  {
    name: "Hafen",
    sky: ["#0a1a3a", "#2a5a8a"],
    ground: "#ffb547",
    edge: "#fff3b0",
    deco: "sea",
    far: "#16325a",
    near: "#1d4470",
  },
  {
    name: "Wüste",
    sky: ["#3a0f2e", "#ff7a4f"],
    ground: "#e0a050",
    edge: "#fff3b0",
    deco: "dunes",
    far: "#a8456a",
    near: "#c86a5a",
  },
  {
    name: "Wolkenland",
    sky: ["#3a5ad0", "#a8d8ff"],
    ground: "#3b4a9a",
    edge: "#ffffff",
    deco: "clouds",
    far: "#7fa8ef",
    near: "#cfe4ff",
  },
  {
    name: "Fabrik",
    sky: ["#101018", "#3a3a50"],
    ground: "#8a8aa0",
    edge: "#ff9a3c",
    deco: "factory",
    far: "#22222e",
    near: "#2e2e3e",
  },
  {
    name: "Dorf & Landstraße",
    sky: ["#1d1446", "#ff8a5c"],
    ground: "#4a4a5a",
    edge: "#ffd23f",
    deco: "village",
    far: "#3a2a6a",
    near: "#2a1d4a",
  },
  {
    name: "Bonus",
    sky: ["#200008", "#6a1000"],
    ground: "#ff4f2a",
    edge: "#ffd23f",
    deco: "fire",
    far: "#3a0a0a",
    near: "#5a1010",
  },
];
const DEATH_WORDS = [
  "Autsch!",
  "Upsi!",
  "Nochmal!",
  "Fies, oder?",
  "Gaaanz knapp!",
  "Gurkensalat!",
  "Mist!",
  "Nicht aufgeben!",
  "Haha!",
  "So nah!",
];

const SPD = 2.4;
const JV = -8.2;
const RAINBOW = ["#ff4f9a", "#ffd23f", "#7ef9ff", "#7fd66b", "#ff4f2a", "#b46cff", "#ffffff"];
const SPLC = {
  tomatino: ["#e8323c", "#ff8a8a", "#3fae4f", "#ffffff"],
  zwiebel: ["#f2e6ff", "#c77dff", "#ffffff", "#9b5de5"],
  knoblauch: ["#fff8e7", "#e8dcc0", "#ffffff", "#c9b98f"],
  biene: ["#ffd23f", "#1a0b2e"],
  wurst: ["#c0392b", "#f4a261", "#ffd23f"],
  panzer: ["#3a3a3a", "#6b7f3a", "#ffd23f", "#ff4f2a"],
  lebkuchen: ["#b5651d", "#8a4a14", "#ffffff", "#ff4f9a"],
  tomate: ["#e8323c", "#ff8a8a", "#2e8b3d", "#ffd23f"],
  saege: ["#cfd6e6", "#6b6f80", "#ff9f1c", "#1a0b2e"],
  kraehe: ["#2a1a40", "#1a0b2e", "#ffd23f"],
  mixer: ["#ff4f9a", "#7ef9ff", "#ffd23f", "#3fae4f"],
  koch: ["#e8323c", "#ffffff", "#ffd23f", "#8a5a3a"],
  prinzessin: ["#ff4f9a", "#6b3e1f", "#ffd23f", "#ffffff", "#b46cff"],
};

export function runLevel(cv, L, ui) {
  /** @type {import("./engine/types.js").State} */
  const S = { cv, L, ui };
  S.cx = S.cv.getContext("2d");
  S.dpr = Math.min(
    2,
    window.devicePixelRatio || 1,
  ); /* Pixel-Art braucht nicht mehr, spart auf Handys viel Füllarbeit */
  /* Spielbild füllt die Fläche: bei breitem Bildschirm sieht man mehr von der Welt (Boss-Arenen bleiben 400 breit) */
  S.ARENA = (S.L.w || 400) <= 400;
  function fitView() {
    const r = S.cv.getBoundingClientRect(),
      asp = r.width > 50 && r.height > 50 ? r.width / r.height : 400 / 240;
    const nv = S.ARENA ? 400 : Math.max(400, Math.min(680, Math.round(VH * asp)));
    S.VW = nv;
    S.cv.width = Math.round(S.VW * S.dpr);
    S.cv.height = VH * S.dpr;
    S.cx.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
    S.cx.imageSmoothingEnabled = false;
  }
  S.VW = 400;
  fitView();
  const onResize = () => {
    if (!S.stopped) fitView();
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

  /* Splatter: Tropfen fliegen, Flecken bleiben ein paar Sekunden am Boden, bei Bossen auch auf dem Bildschirm */
  function splat(x, y, cols, big) {
    const n = big ? 60 : 40;
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2,
        v = (big ? 2 : 1.2) + Math.random() * (big ? 5 : 3.2);
      S.PT.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - (big ? 3 : 2.5),
        g: 0.25,
        life: 30 + Math.random() * 30,
        max: 60,
        c: cols[k % cols.length],
        s: 2.5 + Math.random() * (big ? 4 : 3),
      });
    }
    const gy = S.MODE === "fly" ? y + 10 : S.gs < 0 ? y : FLOOR;
    const blobs = [];
    for (let k = 0; k < (big ? 14 : 10); k++)
      blobs.push([
        (Math.random() - 0.5) * (big ? 90 : 54),
        (Math.random() - 0.5) * 3,
        3 + Math.random() * (big ? 9 : 7),
        cols[k % cols.length],
      ]);
    S.SPL.push({ x, y: gy, blobs, life: big ? 360 : 240, max: big ? 360 : 240 });
    if (big) {
      for (let k = 0; k < 7; k++)
        S.SCR.push({
          x: 30 + Math.random() * 340,
          y: 20 + Math.random() * 180,
          r: 10 + Math.random() * 22,
          c: cols[k % cols.length],
          life: 120 + Math.random() * 40,
          max: 160,
          dr: [...Array(4)].map(() => [Math.random() * 2 - 1, Math.random(), 2 + Math.random() * 4]),
        });
    }
  }
  function drawSplats() {
    S.SPL.forEach((s) => {
      S.cx.globalAlpha = Math.min(1, s.life / 60) * 0.85;
      s.blobs.forEach(([dx, dy, r, c]) => {
        S.cx.fillStyle = c;
        S.cx.beginPath();
        S.cx.ellipse(s.x + dx, s.y + dy, r, r * 0.35, 0, 0, 7);
        S.cx.fill();
      });
    });
    S.cx.globalAlpha = 1;
  }
  function drawScreenSplats() {
    S.SCR.forEach((s) => {
      const t = s.life / s.max;
      S.cx.globalAlpha = Math.min(1, t * 2) * 0.7;
      S.cx.fillStyle = s.c;
      S.cx.beginPath();
      S.cx.arc(s.x, s.y + (1 - t) * 14, s.r, 0, 7);
      S.cx.fill();
      s.dr.forEach(([dx, sp, r]) => {
        S.cx.beginPath();
        S.cx.arc(s.x + dx * s.r, s.y + s.r * 0.6 + (1 - t) * s.max * sp * 0.5, r, 0, 7);
        S.cx.fill();
      });
    });
    S.cx.globalAlpha = 1;
  }

  S.rng = 1;
  const rnd = () => (S.rng = (S.rng * 16807) % 2147483647) / 2147483647;

  /* ---------- Hintergrund: vorberechnete Deko je Level ---------- */
  S.rng = 7 + (S.L.seed || S.L.name.length * 31);
  S.DECO = [];
  for (let k = 0; k < 40; k++) S.DECO.push({ x: rnd() * Math.max(S.W, 800), y: rnd(), s: rnd(), t: rnd() });
  S.STARS = [];
  for (let k = 0; k < 40; k++) S.STARS.push({ x: rnd() * S.VW, y: rnd() * 150, s: rnd() });

  /* ---------- Laden / Neustart ---------- */
  function load() {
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
    if (S.L.mega) S.MEGA = { x: S.L.mega[0], y: FLOOR - 30, got: false };
    S.F = (S.L.floor || []).map(([a, b, t, y]) => ({
      x: a,
      w: b - a,
      y: y || FLOOR,
      h: y && y < FLOOR ? 10 : 60,
      t: t || 0,
      fall: false,
      vy: 0,
      st: 0,
    }));
    (S.L.roof || []).forEach(([a, b]) =>
      S.F.push({ x: a, w: b - a, y: -20, h: (S.L.roofY || 40) + 20, t: 0, fall: false, vy: 0, st: 0, roof: 1 }),
    );
    S.SP = (S.L.spikes || []).map(([a, b, t, y, back]) => ({
      x: a,
      w: b - a,
      t: t || 0,
      h: t ? 0 : 10,
      y: y || FLOOR,
      back: back || 0,
    })); /* back = n: klappt erst hoch, wenn die Tür n-mal gesprungen ist und man zurück nach links läuft */
    S.CR = [];
    (S.L.crush || []).forEach(([a, b, t, back, stack]) => {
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
    S.SW = (S.L.saws || []).map(([x, y, r, ax, ay, per, ph, kind]) => ({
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
    S.BD = (S.L.boards || []).map(([x, w, x2, sp]) => ({ x, w, x2, sp, go: false, y: FLOOR, h: 6 }));
    S.MP = (S.L.mps || [])
      .map(([x, y, w, ax, ay, per, ph]) => ({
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
        (S.L.plats || []).map(([x, y, w, ax, ay, per, ph]) => ({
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
    S.FL = (S.L.flames || []).map(([x, dir, len, per, on, ph, y]) => ({ x, dir, len, per, on, ph, y: y || FLOOR }));
    S.TH = (S.L.throwers || []).map(([x, y, every, ph]) => ({
      x,
      y,
      every: Math.round((every * (S.L.throwSlow || 1)) / EASE),
      ph: ph || 0,
      arm: 0,
    }));
    S.TK = (S.L.tanks || []).map(([x, w, a, b, sp, every]) => ({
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
    S.FO = (S.L.foes || []).map(([x, a, b, sp, kind, y]) => ({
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
    (S.L.trees || []).forEach(([x, n, regrow, ahead]) => {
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
    S.DR = (S.L.drops || []).map(([x, every, ph]) => ({
      x,
      every: Math.round((every / EASE) * (S.MODE === "fly" ? 1.25 : 1)),
      ph: ph || 0,
    }));
    S.CPS = (S.L.cps || []).map(([x, y]) => ({ x, y: y || FLOOR, on: S.cpt && S.cpt.x >= x }));
    S.D = S.L.door
      ? {
          x: S.L.door.x,
          y: S.L.door.y,
          hops: (S.L.door.hops || (S.L.door.run ? [[">", S.L.door.run, S.L.door.to, S.L.door.y]] : [])).map((h) =>
            h.slice(),
          ),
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
    S.BS = S.L.boss ? makeBoss(S.L.boss) : null;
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
        if (f && !(S.L.spikes || []).some(([a, b]) => x > a - 16 && x < b + 16)) {
          S.MEGA = { x, y: FLOOR - 30, got: false };
          break;
        }
      }
      if (S.MEGA && S.deaths === S.megaAt) float(S.MEGA.x, S.MEGA.y - 26, "HILFE IST DA!", "#7fd66b", true);
    }
    /* Auto */
    S.TRK = S.L.track || null;
    S.OB = (S.L.obst || []).map(([x, kind]) => ({ x, kind: kind || "kegel" }));
    if (S.MODE === "car") {
      const x0 = S.cpt ? S.cpt.x : S.L.spawn || 40;
      S.C = {
        x: x0,
        y: trackY(x0) ?? FLOOR,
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
        const y = trackY(x);
        if (y == null) return false;
        for (let d = -50; d <= 50; d += 10) {
          const yy = trackY(x + d);
          if (yy == null || Math.abs(yy - y) > 6) return false;
        } /* nicht an Rampen und Kanten */
        return (
          !S.OB.some((o) => Math.abs(o.x - x) < 60) &&
          !(S.L.spikes || []).some(([a, b]) => x > a - 60 && x < b + 60) &&
          !(S.L.flames || []).some((f) => Math.abs(f[0] - x) < 70)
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
      S.NB.forEach((b) => (b.y = trackY(b.x) - 24));
    }
    /* Teppich */
    S.BI = (S.L.birds || []).map(([x, y, kind, sp]) => ({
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
    S.TW = (S.L.towers || []).map(([x, w, top, hang]) => ({ x, w, top, hang: !!hang }));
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
    S.cam = clampCam(S.MODE === "fly" ? (S.cpt ? S.cpt.x - 60 : 0) : focusX() - 170);
    if (S.L.chase) {
      S.cam = Math.max(0, S.P.x - 60);
      S.camV = S.L.chase;
    }
    S.camY = S.L.tower ? Math.max(S.L.tower, Math.min(0, S.P.y + 12 - 130)) : 0;
    S.ui.tip(S.deaths >= 3 && S.L.tip ? "Tipp: " + S.L.tip : S.L.hello || "Rette die Gurke!");
  }
  const clampCam = (c) => Math.max(0, Math.min(S.W - S.VW, c));
  const focusX = () => (S.MODE === "car" ? S.C.x : S.P.x + 8);
  const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const shrink = (b, m) => ({ x: b.x + m, y: b.y + m, w: b.w - 2 * m, h: b.h - 2 * m });

  /* ---------- Effekte ---------- */
  function emit(x, y, n, colors, spd, g, life, size) {
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2,
        s = (spd || 2) * (0.3 + Math.random());
      S.PT.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - (g ? 1 : 0),
        g: g ?? 0.15,
        life: (life || 30) * (0.6 + Math.random() * 0.6),
        max: life || 30,
        c: colors[k % colors.length],
        s: size || 2 + Math.random() * 2,
      });
    }
  }
  function float(x, y, t, c, big) {
    S.FX.push({ x, y, t, c: c || "#ffd23f", life: 60, big });
  }
  function shake(a, t) {
    S.shakeA = Math.max(S.shakeA, a);
    S.shakeT = Math.max(S.shakeT, t);
  }

  /* ---------- Tod: weich mit Hüpfer, Drehung, Funken und Kreisblende ---------- */
  function die(why) {
    if (S.dead || S.fin || window.__god || S.inv > 0) return;
    if (S.megaT > 0 && S.P.y < 240) return; /* MEGA-GURKE ist unverwundbar, nur Abgründe zählen */
    if (S.jarSt === 1 && S.MODE === "run") {
      /* das Einmachglas rettet: Glas zerspringt, Gurke hüpft hoch */
      S.jarSt = 2;
      S.inv = 100;
      S.P.y = Math.min(S.P.y, 236);
      S.P.vy = -11.5 * S.gs;
      S.P.ground = false;
      S.P.on = null;
      S.P.bnc = 14;
      S.P.dj = 1;
      emit(S.P.x + 8, S.P.y + 12, 26, ["#bfefff", "#ffffff", "#7ef9ff", "#ffd23f"], 3.2, 0.18, 40);
      shake(3, 8);
      S.flash = 3;
      S.sfx("star");
      S.sfx("stomp");
      float(S.P.x + 8, S.P.y - 12, "GLAS GERETTET!", "#7ef9ff", true);
      if (S.ui.jar) S.ui.jar(0);
      return;
    }
    S.dead = 1;
    S.deaths++;
    const px = S.MODE === "car" ? S.C.x : S.P.x + (S.MODE === "fly" ? 17 : 8),
      py = S.MODE === "car" ? S.C.y - 10 : S.P.y + 12;
    S.P.dx = px;
    S.P.dy = py;
    S.P.dvx = S.MODE === "car" ? -1.5 : -S.P.face * 1.3;
    S.P.dvy = -6.5;
    S.P.rot = 0;
    emit(px, py, 18, ["#3fae4f", "#7fd66b", "#ffffff", "#ffd23f"], 3, 0.2, 40);
    shake(5, 14);
    S.flash = 6;
    S.sfx(S.MODE === "car" ? "boom" : "die");
    if (S.MODE === "car") AU.engineOff();
    float(px, py - 20, why || DEATH_WORDS[(S.deaths - 1) % DEATH_WORDS.length], "#ff4f9a", true);
    S.ui.died(S.deaths);
  }
  function stepDead() {
    S.dead++;
    S.P.dx += S.P.dvx;
    S.P.dy += S.P.dvy;
    S.P.dvy += 0.32;
    S.P.rot += 0.18;
    if (S.dead === 50) S.irisT = 1;
    if (S.irisT) S.irisT++;
    if (S.dead === 66) {
      load();
    }
    if (S.dead >= 66 + 20) {
      S.dead = 0;
      S.irisT = 0;
    }
  }

  /* ---------- Bosse ---------- */
  function makeBoss(o) {
    const b = {
      kind: o.kind,
      hp: o.hp,
      max: o.hp,
      inv: 0,
      dead: 0,
      t: 0,
      st: "start",
      vx: 0,
      vy: 0,
      dir: -1,
      ground: true,
      say: "",
      sayT: 0,
      phase: 1,
      ...BOSS[o.kind].init(o),
    };
    b.name = BOSS[o.kind].name;
    return b;
  }
  function say(b, t, n) {
    b.say = t;
    b.sayT = n || 70;
  }
  function proj(o) {
    const p = Object.assign(
      { vx: 0, vy: 0, g: 0, rot: 0, vr: 0, w: 10, h: 10, life: 400, gnd: "die", kind: "ball" },
      o,
    );
    p.vx *= EASE;
    p.vy *= EASE;
    p.g *= EASE * EASE;
    p.life = Math.round(p.life / EASE);
    S.PR.push(p);
  } /* alles 10 % langsamer, gleiche Flugbahn */
  function aimed(sx, sy, t, kind, extra, lead) {
    const tx = S.P.x + 8 + S.P.vx * t * (lead ?? 0.8),
      ty = FLOOR - 10,
      g = 0.2;
    proj(
      Object.assign(
        { x: sx, y: sy, vx: (tx - sx) / t, vy: (ty - sy - 0.5 * g * t * t) / t, g, kind, vr: 0.3, w: 12, h: 8 },
        extra || {},
      ),
    );
    S.sfx("throw");
  }
  /* Hoher, langsamer Bogenwurf auf die aktuelle Position (nie flach) */
  function lob(sx, sy, kind) {
    const g = 0.18,
      vy = -5.2,
      ty = FLOOR - 10,
      t = (-vy + Math.sqrt(vy * vy + 2 * g * (ty - sy))) / g;
    const vx = Math.max(-2.2, Math.min(2.2, (S.P.x + 8 - sx) / t));
    proj({ x: sx, y: sy, vx, vy, g, kind, vr: 0.25, w: 12, h: 7 });
    S.sfx("throw");
  }
  const BOSS = {
    wurst: {
      name: "WURST-WILLI XL",
      init: (o) => ({ x: 300, y: FLOOR - 46, w: 30, h: 46, cool: 60, n: 0, arm: 0 }),
      upd(b) {
        const fast = b.max - b.hp;
        if (b.arm) b.arm--;
        /* Erster Boss: gemütlich. Wirft langsam, zielt nicht voraus, springt selten */
        if (b.ground) {
          const want = S.P.x < 200 ? 330 : 60;
          b.dir = Math.sign(want - b.x) || 1;
          b.x += b.dir * (0.4 + fast * 0.15);
          /* Nur werfen, wenn die Gurke weit genug weg ist – wer auf ihn zuspringt, wird nie beworfen */
          const far = Math.abs(S.P.x + 8 - (b.x + 15)) > 110;
          if (--b.cool <= 0 && far && S.fr - (b.lastT || -999) >= 120) {
            b.lastT = S.fr;
            b.cool = 130 - fast * 12;
            b.n++;
            b.arm = 14;
            lob(b.x + 15, b.y + 4, "wurst");
            if (b.n % 4 === 0) {
              b.vy = -6;
              b.ground = false;
            }
          }
        } else {
          b.vy += 0.4;
          b.y += b.vy;
          if (b.y >= FLOOR - b.h) {
            b.y = FLOOR - b.h;
            b.vy = 0;
            b.ground = true;
            shake(2, 6);
            S.sfx("land");
          }
        }
      },
      weak: () => true,
      hitBy(b) {
        b.cool = Math.max(b.cool, 90);
        say(b, ["Aua, mein Senf!", "Na warte!", "Wurst-Alarm!"][b.max - b.hp - 1] || "Aua!");
      },
      draw: drawWurst,
    },
    panzer: {
      name: "DÖNER-PANZER",
      init: (o) => ({
        x: 300,
        y: FLOOR - 30,
        w: 64,
        h: 30,
        cool: 90,
        n: 0,
        pause: 0,
        face: -1,
        recoil: 0,
        lastT: -999,
        side: 0,
        lap: 420,
        edge: 0,
        ceilT: 0,
        toll: 0,
        tollCd: 300,
      }),
      upd(b) {
        const fast = b.max - b.hp;
        if (b.recoil) b.recoil--;
        const sp = 0.65 + fast * 0.22;
        /* Tollwut: ab und zu springt er 3 Sekunden lang wild zwischen Boden und Decke hin und her (vorher zittert er kurz) */
        if (b.toll) {
          b.toll--;
          b.dx = 0;
          const ry = S.L.roofY || 40,
            fy = FLOOR - 30;
          if (b.toll > 180) {
            b.x = Math.max(0, Math.min(S.VW - 64, b.x + (b.toll % 4 < 2 ? 1.5 : -1.5)));
            if (b.toll === 219) {
              say(b, "TOLLWUT!!", 70);
              S.sfx("flip");
              shake(2, 30);
            }
            return;
          }
          const t = 180 - b.toll,
            up = Math.floor(t / 18) % 2 === 0,
            ty = up ? ry : fy;
          if (t % 18 === 0) {
            b.thud = 0;
            S.sfx("boing");
          }
          b.y += (ty - b.y) * 0.5;
          b.side = b.y < (ry + fy) / 2 ? 2 : 0;
          b.face = S.P.x + 8 < b.x + b.w / 2 ? -1 : 1;
          if (!b.thud && Math.abs(ty - b.y) < 3) {
            b.thud = 1;
            shake(4, 8);
            S.sfx("land");
            emit(b.x + 32, up ? ry + 2 : FLOOR - 2, 10, ["#ffd23f", "#ffffff", "#6b7f3a"], 2, 0.1, 16);
          }
          if (b.toll === 0) {
            b.y = fy;
            b.side = 0;
            b.pause = 60;
            b.cool = Math.max(b.cool, 90);
            b.tollCd = 360 + Math.floor(Math.random() * 240);
            b.lap = Math.max(b.lap, 200);
          }
          return;
        }
        /* Rundfahrt: Boden → Wand hoch → Decke → Wand runter (side 0 Boden, 1 rechte Wand, 2 Decke, 3 linke Wand) */
        if (b.side === 1 || b.side === 3) {
          b.dx = 0;
          if (b.down) {
            b.y += sp * 1.6;
            if (b.y >= FLOOR - 64) {
              const r = b.side === 1;
              b.side = 0;
              b.down = false;
              b.w = 64;
              b.h = 30;
              b.y = FLOOR - 30;
              b.x = r ? S.VW - 64 : 0;
              b.dir = r ? -1 : 1;
              b.pause = 40;
              b.lap = 420;
              shake(3, 8);
              S.sfx("land");
            }
          } else {
            b.y -= sp * 1.6;
            if (b.y <= (S.L.roofY || 40)) {
              const r = b.side === 1;
              b.side = 2;
              b.w = 64;
              b.h = 30;
              b.y = S.L.roofY || 40;
              b.x = r ? S.VW - 64 : 0;
              b.dir = r ? -1 : 1;
              b.ceilT = 360;
              b.pause = 30;
              say(b, "Huiii!");
            }
          }
          return;
        }
        if (b.side === 2) {
          b.face = S.P.x + 8 < b.x + b.w / 2 ? -1 : 1;
          if (b.pause > 0) {
            b.pause--;
            b.dx = 0;
            return;
          }
          b.ceilT--;
          b.x += b.dir * sp;
          b.dx = b.dir * sp;
          if (b.x <= 0 || b.x >= S.VW - 64) {
            const r = b.x >= S.VW - 64;
            b.x = r ? S.VW - 64 : 0;
            if (b.ceilT <= 0) {
              b.side = r ? 1 : 3;
              b.down = true;
              b.w = 30;
              b.h = 64;
              b.x = r ? S.VW - 30 : 0;
              b.y = S.L.roofY || 40;
            } else {
              b.dir = r ? -1 : 1;
              b.pause = 40;
            }
          }
          return;
        }
        if (b.edge) {
          b.dx = b.edge * sp * 1.5;
          b.x += b.dx;
          b.face = b.edge;
          if (b.x <= 0 || b.x >= S.VW - 64) {
            const r = b.edge > 0;
            b.edge = 0;
            b.side = r ? 1 : 3;
            b.w = 30;
            b.h = 64;
            b.x = r ? S.VW - 30 : 0;
            b.y = FLOOR - 64;
            S.sfx("flip");
          }
          return;
        }
        if (!b.pause && --b.tollCd <= 0) {
          b.toll = 220;
          return;
        }
        if (--b.lap <= 0 && !b.pause) {
          b.edge = S.P.x + 8 < S.VW / 2 ? 1 : -1;
          say(b, "Ab an die Wand!");
          return;
        }
        /* Zweiter Boss: fährt gemächlich, schießt selten und langsam, nie aus nächster Nähe */
        b.face = S.P.x + 8 < b.x + b.w / 2 ? -1 : 1;
        if (b.pause > 0) {
          b.pause--;
          b.dx = 0;
        } else {
          b.x += b.dir * sp;
          b.dx = b.dir * sp;
          if (b.x < 30) {
            b.x = 30;
            b.dir = 1;
            b.pause = 50;
          }
          if (b.x > 312) {
            b.x = 312;
            b.dir = -1;
            b.pause = 50;
          }
          if (Math.random() < 0.004) {
            b.dir *= -1;
            b.pause = 50;
          }
        }
        const gap = Math.abs(S.P.x + 8 - (b.x + b.w / 2));
        if (--b.cool <= 0 && gap > 110 && S.fr - b.lastT >= 120) {
          b.n++;
          b.lastT = S.fr;
          const hi = b.n % 4 === 0;
          b.cool = 110 - fast * 12;
          b.recoil = 8;
          const mx = b.face < 0 ? b.x - 12 : b.x + b.w + 2;
          proj({
            x: mx,
            y: hi ? FLOOR - 40 : FLOOR - 12,
            vx: b.face * (2.2 + fast * 0.2),
            w: 16,
            h: 7,
            kind: "doener",
            gnd: "none",
          });
          S.sfx("shoot");
          emit(mx, hi ? FLOOR - 37 : FLOOR - 9, 6, ["#ffd23f", "#ff9a3c", "#888"], 1.5, 0, 14);
        }
      },
      weak: (b) => !b.toll && (b.side === 0 || b.side === 2),
      hitBy(b) {
        if (b.side === 0) b.lap = Math.max(b.lap, 240);
        b.dir = S.P.x < b.x ? 1 : -1;
        b.pause = 30;
        b.cool = Math.max(b.cool, 90);
        say(b, ["Klonk!", "Meine Luke!", "GRRR!"][b.max - b.hp - 1] || "Klonk!");
      },
      draw: drawPanzer,
    },
    lebkuchen: {
      name: "LEBKUCHEN-LORD",
      init: (o) => ({ x: 250, y: FLOOR - 46, w: 46, h: 46, jt: 0, kb: 0 }),
      upd(b) {
        const fast = b.max - b.hp,
          spd = 0.65 + fast * 0.35;
        if (b.kb) {
          b.x += b.kb;
          b.kb *= 0.9;
          if (Math.abs(b.kb) < 0.3) b.kb = 0;
        }
        if (b.ground) {
          b.dir = S.P.x + 8 < b.x + b.w / 2 ? -1 : 1;
          if (b.crouch) {
            /* deutlich ansagen: in die Knie gehen und wackeln, dann springen */
            if (--b.crouch <= 0) {
              b.vy = -6.2 - fast * 0.25;
              b.ground = false;
              const air = (2 * Math.abs(b.vy)) / 0.35,
                tx = S.P.x + 8 - b.dir * 60,
                want = (tx - (b.x + b.w / 2)) / air; /* landet ein Stück vor der Gurke, nicht auf ihr */
              b.jvx = b.dir > 0 ? Math.max(0, Math.min(spd * 1.3, want)) : Math.min(0, Math.max(-spd * 1.3, want));
            }
          } else {
            b.x += b.dir * spd;
            if (++b.jt > 150 - fast * 15) {
              b.jt = 0;
              b.crouch = 45;
              S.sfx("shake");
            }
          }
        } else {
          b.vy += 0.35;
          b.y += b.vy;
          b.x += b.jvx || 0;
          if (b.y >= FLOOR - b.h) {
            b.y = FLOOR - b.h;
            b.vy = 0;
            b.ground = true;
            shake(4, 10);
            S.sfx("land");
            proj({
              x: b.x - 4,
              y: FLOOR - 12,
              vx: -2.6 - fast * 0.25,
              w: 12,
              h: 12,
              kind: "shock",
              gnd: "none",
              life: 200,
            });
            proj({
              x: b.x + b.w - 8,
              y: FLOOR - 12,
              vx: 2.6 + fast * 0.25,
              w: 12,
              h: 12,
              kind: "shock",
              gnd: "none",
              life: 200,
            });
          }
        }
        b.x = Math.max(0, Math.min(S.VW - b.w, b.x));
      },
      weak: () => true,
      hitBy(b) {
        b.kb = (b.x + b.w / 2 > S.P.x + 8 ? 1 : -1) * 4;
        b.jt = -30;
        say(b, ["Mein Zuckerguss!", "Krümel-Alarm!", "Ich bröckle!"][b.max - b.hp - 1] || "Grr!");
      },
      draw: drawLebkuchen,
    },
    tomate: {
      name: "TOMATEN-KÖNIG",
      init: (o) => ({ x: 300, y: FLOOR - 40, w: 44, h: 40, wait: 70, sq: 0 }),
      upd(b) {
        const fast = b.max - b.hp;
        if (b.sq) b.sq--;
        /* Gemütlicher: lange Pausen, landet nie direkt auf der Gurke, nur eine kleine Tomate pro Seite, langsam */
        if (b.ground) {
          if (--b.wait <= 0) {
            const t = 56,
              side = b.x + 22 > S.P.x + 8 ? 1 : -1,
              tx = Math.max(10, Math.min(S.VW - 54, S.P.x + 8 - 22 + side * 75));
            b.vx = (tx - b.x) / t;
            b.vy = -0.5 * 0.35 * t;
            b.ground = false;
            S.sfx("spring");
          }
        } else {
          b.vy += 0.35;
          b.y += b.vy;
          b.x += b.vx;
          if (b.y >= FLOOR - b.h) {
            b.y = FLOOR - b.h;
            b.ground = true;
            b.vy = 0;
            b.sq = 14;
            b.wait = 95 - fast * 10;
            shake(3, 8);
            S.sfx("splat");
            [-1, 1].forEach((d) =>
              proj({
                x: b.x + b.w / 2 - 6 + d * 16,
                y: FLOOR - 12,
                vx: d * 1.3,
                w: 12,
                h: 12,
                kind: "tomate",
                gnd: "none",
                life: 150,
                vr: d * 0.15,
              }),
            );
          }
        }
        b.x = Math.max(0, Math.min(S.VW - b.w, b.x));
      },
      weak: () => true,
      hitBy(b) {
        say(b, ["Matsch!", "Meine Krone!", "Ketchup!", "Nein!"][b.max - b.hp - 1] || "Matsch!");
        b.wait = 80;
      },
      draw: drawTomate,
    },
    saege: {
      name: "SÄGE-BOT 3000",
      init: (o) => ({ x: 320, y: FLOOR - 30, w: 40, h: 30, st: "aim", t: 40, face: -1 }),
      upd(b) {
        const fast = b.max - b.hp;
        b.t--;
        if (b.st === "aim") {
          b.face = S.P.x + 8 < b.x + b.w / 2 ? -1 : 1;
          if (b.t % 8 === 0) S.sfx("saw");
          if (b.t % 4 === 0) emit(b.x + b.w / 2, b.y, 2, ["#ffd23f", "#fff"], 2, 0.1, 12);
          if (fast >= 1 && b.t === 20)
            [-1.6, 1.6].forEach((v) =>
              proj({
                x: b.x + b.w / 2,
                y: b.y - 4,
                vx: v,
                vy: -5,
                g: 0.25,
                w: 8,
                h: 8,
                kind: "funke",
                gnd: "bounce",
                life: 150,
              }),
            );
          if (b.t <= 0) {
            b.st = "charge";
            b.vx = b.face * (3.2 + fast * 0.6);
          }
        } else if (b.st === "charge") {
          b.x += b.vx;
          if (S.fr % 6 === 0) S.sfx("saw");
          emit(b.x + (b.vx > 0 ? 0 : b.w), FLOOR - 2, 1, ["#ffd23f", "#ff9a3c"], 1.5, 0.1, 10);
          if (b.x <= 4 || b.x >= S.VW - b.w - 4) {
            b.x = Math.max(4, Math.min(S.VW - b.w - 4, b.x));
            b.st = "dizzy";
            b.t = 110 - fast * 15;
            shake(5, 12);
            S.sfx("clang");
            emit(b.x + b.w / 2, b.y + 10, 14, ["#ffd23f", "#ffffff", "#cfd6e6"], 3, 0.15, 25);
          }
        } else if (b.st === "dizzy") {
          if (b.t <= 0) {
            b.st = "aim";
            b.t = 50 - fast * 8;
          }
        }
      },
      weak: (b) => b.st === "dizzy",
      spiky: (b) => b.st !== "dizzy",
      soft: 1,
      hitBy(b) {
        b.st = "aim";
        b.t = 60;
        say(b, ["Kurzschluss!", "Bzzzt!", "Fehler 404!"][b.max - b.hp - 1] || "Bzzt!");
      },
      draw: drawSaege,
    },
    kraehe: {
      name: "RIESEN-KRÄHE",
      init: (o) => ({ x: 280, y: 50, w: 48, h: 30, st: "circle", t: 200, a: 0, tx: 0, ty: 0 }),
      upd(b) {
        const fast = b.max - b.hp;
        b.t--;
        b.a += 0.022;
        /* Deutlich entschärft: einzelne langsame Federn, lange Warnung, langsamer Sturzflug, der immer unten endet, lange Pause */
        if (b.st === "circle") {
          const tx = 200 + Math.cos(b.a) * 140 - b.w / 2,
            ty = 45 + Math.sin(b.a * 2) * 20;
          b.x += (tx - b.x) * 0.05;
          b.y += (ty - b.y) * 0.05;
          if (b.t % 95 === 0 && b.t < 170) {
            S.sfx("caw");
            const dx = S.P.x + 17 - (b.x + b.w / 2),
              dy = S.P.y + 12 - (b.y + b.h / 2),
              a = Math.atan2(dy, dx);
            proj({
              x: b.x + b.w / 2,
              y: b.y + b.h / 2,
              vx: Math.cos(a) * 1.6,
              vy: Math.sin(a) * 1.6,
              w: 10,
              h: 5,
              kind: "feder",
              gnd: "none",
              life: 260,
              rot: a,
            });
          }
          if (b.t <= 0) {
            b.st = "warn";
            b.t = 55;
            S.sfx("caw");
            const px = S.P.x + 8;
            b.tx = px < S.VW / 2 ? Math.min(S.VW - b.w - 6, px + 150) : Math.max(6, px - 150 - b.w);
          }
        } else if (b.st === "warn") {
          if (b.t <= 0) {
            b.st = "swoop";
            const px = S.P.x + 8;
            if (Math.abs(b.tx + b.w / 2 - px) < 110) b.tx = px < S.VW / 2 ? S.VW - b.w - 6 : 6;
            /* landet nie bei der Gurke */ const dx = b.tx - b.x,
              dy = 172 - b.y,
              d = Math.hypot(dx, dy) || 1;
            b.vx = (dx / d) * 2.8;
            b.vy = (dy / d) * 2.8;
          }
        } else if (b.st === "swoop") {
          b.x += b.vx;
          b.y += b.vy;
          if (b.y >= 172 || b.x < -10 || b.x > S.VW - b.w + 10) {
            b.y = Math.min(172, b.y);
            b.x = Math.max(0, Math.min(S.VW - b.w, b.x));
            b.st = "tired";
            b.t = 220 - fast * 20;
            shake(3, 8);
          }
        } else if (b.st === "tired") {
          b.y += (176 - b.y) * 0.2;
          if (b.t <= 0) {
            b.st = "up";
            b.t = 60;
          }
        } else if (b.st === "up") {
          b.y -= 2;
          if (b.y < 50 || b.t <= 0) {
            b.st = "circle";
            b.t = 200;
          }
        }
      },
      weak: (b) => b.st === "tired",
      soft: 1,
      hitBy(b) {
        b.st = "up";
        b.t = 60;
        say(b, ["KRAAH!", "Meine Federn!", "Ich geb auf…"][b.max - b.hp - 1] || "Kraah!");
      },
      draw: drawKraehe,
    },
    mixer: {
      name: "MIXER-MAX",
      init: (o) => ({ x: 300, y: FLOOR - 60, w: 46, h: 60, jt: 0, st: "walk", t: 200, spin: 0 }),
      upd(b) {
        const fast = b.max - b.hp;
        b.t--;
        b.spin += b.st === "suck" ? 0.6 : 0.15;
        if (b.st === "walk") {
          S.wind = 0;
          if (b.ground) {
            b.dir = S.P.x + 8 < b.x + b.w / 2 ? -1 : 1;
            b.x += b.dir * (0.7 + fast * 0.3);
            if (++b.jt > 90 - fast * 12) {
              b.jt = 0;
              b.vy = -7;
              b.ground = false;
            }
          } else {
            b.vy += 0.35;
            b.y += b.vy;
            b.x += b.dir * 1.6;
            if (b.y >= FLOOR - b.h) {
              b.y = FLOOR - b.h;
              b.vy = 0;
              b.ground = true;
              shake(4, 10);
              S.sfx("land");
              proj({ x: b.x - 4, y: FLOOR - 12, vx: -3.2, w: 12, h: 12, kind: "shock", gnd: "none", life: 200 });
              proj({ x: b.x + b.w - 8, y: FLOOR - 12, vx: 3.2, w: 12, h: 12, kind: "shock", gnd: "none", life: 200 });
            }
          }
          if (b.t <= 0 && b.ground) {
            b.st = "suck";
            b.t = 120;
            S.sfx("whirl");
            say(b, "SCHLÜRF!", 50);
          }
        } else if (b.st === "suck") {
          S.wind = Math.sign(b.x + b.w / 2 - (S.P.x + 8)) * (0.9 + fast * 0.2);
          if (b.t % (24 - fast * 4) === 0)
            proj({
              x: b.x + b.w / 2,
              y: b.y + 4,
              vx: (Math.random() - 0.5) * 5,
              vy: -6 - Math.random() * 2,
              g: 0.25,
              w: 10,
              h: 10,
              kind: ["banane", "tomate", "apfel"][b.t % 3],
              gnd: "die",
              vr: 0.2,
            });
          if (b.t <= 0) {
            b.st = "walk";
            b.t = 220 - fast * 30;
            S.wind = 0;
          }
        }
        b.x = Math.max(0, Math.min(S.VW - b.w, b.x));
      },
      weak: () => true,
      hitBy(b) {
        b.st = "walk";
        b.t = 160;
        S.wind = 0;
        b.jt = -20;
        say(b, ["Mein Deckel!", "Püree!", "Kurzschluss!", "Aus!"][b.max - b.hp - 1] || "Bzzt!");
      },
      draw: drawMixer,
    },
    koch: {
      name: "CHEFKOCH KRAWALL",
      init: (o) => ({
        x: 310,
        y: FLOOR - 74,
        w: 48,
        h: 74,
        st: "intro",
        t: 90,
        q: [],
        n: 0,
        face: -1,
        arm: 0,
        sweat: 0,
      }),
      upd(b) {
        bossKoch(b);
      },
      weak: (b) => b.st === "tired",
      bouncy: (b) => b.st !== "tired",
      soft: 1,
      hitBy(b) {
        b.st = "angry";
        b.t = 50;
        b.q = [];
        b.h = 74;
        b.y = FLOOR - 74;
        S.sfx("roar");
        say(
          b,
          ["Mein Hut!!", "Du kleine Essiggurke!", "Na warte!", "Jetzt wird's scharf!", "NEEEIN!"][b.max - b.hp - 1] ||
            "Aua!",
          80,
        );
        shake(6, 16);
      },
      draw: drawKoch,
    },
    /* Endboss: Passenger Princess Evelyn – eigene Figur mit braunen Haaren und Krönchen, voller Sonderwünsche */
    prinzessin: {
      name: "PASSENGER PRINCESS EVELYN",
      init: (o) => ({
        x: 310,
        y: FLOOR - 74,
        w: 48,
        h: 74,
        st: "intro",
        t: 90,
        q: [],
        n: 0,
        face: -1,
        arm: 0,
        sweat: 0,
        pr: 1,
      }),
      upd(b) {
        bossKoch(b);
        if (b.st !== "intro" && b.st !== "tired" && !b.sayT && Math.random() < 0.004) {
          say(
            b,
            ["Knuddel mich! Hihihi!", "Hihihi!", "Knuddel mich!", "Hihi, fang mich doch!"][
              Math.floor(Math.random() * 4)
            ],
            70,
          );
          S.sfx("laugh");
        }
      },
      weak: (b) => b.st === "tired",
      bouncy: (b) => b.st !== "tired",
      soft: 1,
      hitBy(b) {
        b.st = "angry";
        b.t = 50;
        b.q = [];
        b.h = 74;
        b.y = FLOOR - 74;
        S.sfx("laugh");
        say(
          b,
          ["Meine Frisur!!", "Mein Nagellack!", "Hihi, nochmal!", "Nicht mein Make-up!", "NEEEIN!"][b.max - b.hp - 1] ||
            "Hihi!",
          80,
        );
        shake(6, 16);
      },
      draw: drawPrinz,
    },
  };
  /* Endboss: Angriffsfolgen je Phase, danach erschöpft („Puh!“) und verwundbar */
  function bossKoch(b) {
    const ph = b.hp > (b.max * 2) / 3 ? 1 : b.hp > b.max / 3 ? 2 : 3;
    b.phase = ph;
    if (b.arm) b.arm--;
    const E = b.pr ? 1 : 0; /* Evelyn ist etwas gnädiger: weniger Würfe, längere Nagelpause */
    b.face = S.P.x + 8 < b.x + b.w / 2 ? -1 : 1;
    const hand = () => ({ x: b.x + (b.face < 0 ? 0 : b.w), y: b.y + 26 });
    if (!b.ground) {
      b.vy += 0.4;
      b.y += b.vy;
      b.x += b.vx;
      if (b.y >= FLOOR - b.h) {
        b.y = FLOOR - b.h;
        b.vy = 0;
        b.ground = true;
        shake(6, 12);
        S.sfx("land");
        if (b.shock) {
          b.shock = 0;
          [-1, 1].forEach((d) =>
            proj({
              x: b.x + b.w / 2 - 6 + d * 20,
              y: FLOOR - 12,
              vx: d * (3 + ph * 0.4),
              w: 12,
              h: 12,
              kind: b.pr ? "herz" : "shock",
              gnd: "none",
              life: 200,
            }),
          );
        }
      }
    }
    b.x = Math.max(0, Math.min(S.VW - b.w, b.x));
    b.t--;
    if (b.st === "intro") {
      if (b.t === 80) say(b, b.pr ? "Knuddel mich! Hihihi!" : "Wer klaut meine Gurke?!", 90);
      if (b.pr) S.sfx("laugh");
      if (b.t <= 0) {
        b.st = "next";
      }
      return;
    }
    if (b.st === "angry") {
      if (b.t === 40) {
        b.vy = -9;
        b.vx = (b.x > 200 ? -1 : 1) * ((Math.abs(b.x - 200) + 120) / 45);
        b.ground = false;
      }
      if (b.t <= 0 && b.ground) {
        b.st = "next";
        b.n = 0;
      }
      return;
    }
    if (b.st === "tired") {
      b.sweat++;
      if (b.t <= 0) {
        b.st = "next";
        b.n = 0;
        b.h = 74;
        b.y = FLOOR - 74;
        say(b, b.pr ? "Weiterfahren, aber flott!" : "Pause vorbei!", 50);
      }
      return;
    }
    if (b.st === "next") {
      const POOL =
        ph === 1
          ? ["loeffel", "nudel", "toepfe"]
          : ph === 2
            ? ["loeffel", "pfanne", "bretter", "toepfe", "nudel"]
            : ["loeffel", "pfanne", "bretter", "toepfe", "sprung", "nudel"];
      if (b.n >= (ph === 1 ? 3 : 4) - E) {
        b.st = "tired";
        b.t = [0, 160, 135, 115][ph] + E * 45;
        b.sweat = 0;
        b.h = 50;
        b.y = FLOOR - 50;
        say(b, b.pr ? "Puh… Nagelpause!" : "Puh… Pause!", 60);
        return;
      }
      let a;
      do {
        a = POOL[Math.floor(Math.random() * POOL.length)];
      } while (a === b.last && POOL.length > 1);
      b.last = a;
      b.st = a;
      b.t = 0;
      b.n++;
      b.k = 0;
      return;
    }
    const tt = -b.t; /* Zeit im Angriff */
    if (b.st === "loeffel") {
      const cnt = Math.max(1, 1 + ph - E),
        gap = 28 - ph * 3 + E * 8;
      if (tt === 1) say(b, b.pr ? "Stanley-Becher!" : "Kochlöffel!", 40);
      if (tt > 10 && (tt - 10) % gap === 0 && b.k < cnt) {
        b.k++;
        b.arm = 10;
        const h = hand();
        if (b.pr) aimed(h.x, h.y, 54 + Math.random() * 10, "becher", { w: 10, h: 14, vr: 0.25 });
        else aimed(h.x, h.y, 54 + Math.random() * 10, ["loeffel", "loeffel", "nudelholz"][b.k % 3]);
      }
      if (tt > 10 + cnt * gap + 30) b.st = "next";
    } else if (b.st === "nudel") {
      if (tt === 1) say(b, b.pr ? "Handtaschen-Lasso!" : "Nudelholz!", 40);
      const cnt = ph === 1 ? 1 : 2;
      if (tt === 20 || (cnt === 2 && tt === 70)) {
        b.arm = 10;
        const h = hand();
        proj({
          x: h.x,
          y: FLOOR - 12,
          vx: b.face * (2.4 + ph * 0.4),
          w: 22,
          h: 10,
          kind: b.pr ? "lasso" : "rolle",
          gnd: "none",
          life: 300,
          vr: b.face * 0.3,
          bob: ph >= 2,
        });
        S.sfx("throw");
      }
      if (tt > 120) b.st = "next";
    } else if (b.st === "toepfe") {
      if (tt === 1) say(b, b.pr ? "Kosmetik-Regen!" : "Topf-Regen!", 40);
      const cnt = 2 + ph * 2 - E * 2,
        iv = 20 - ph * 2 + E * 6;
      if (tt > 10 && tt % iv === 0 && b.k < cnt) {
        b.k++;
        b.arm = 6;
        const x = Math.max(10, Math.min(380, S.P.x + 8 + (Math.random() - 0.5) * 120));
        proj({
          x: x - 9,
          y: -30,
          vy: 0,
          g: 0,
          w: 18,
          h: 14,
          kind: b.pr ? ["lippenstift", "puder", "parfum"][b.k % 3] : ["topf", "pfanne", "topf"][b.k % 3],
          gnd: "die",
          warn: 40,
          life: 400,
        });
      }
      if (tt > 10 + cnt * iv + 70) b.st = "next";
    } else if (b.st === "pfanne") {
      if (tt === 1) say(b, b.pr ? "Handtaschen-Bumerang!" : "Pfannen-Bumerang!", 40);
      if (tt === 24 || (ph === 3 && tt === 64)) {
        b.arm = 10;
        const h = hand(),
          hi = tt === 24 ? Math.random() < 0.5 : !b.lastHi;
        b.lastHi = hi;
        proj({
          x: h.x,
          y: hi ? FLOOR - 44 : FLOOR - 14,
          vx: b.face * 4.2,
          ax: -b.face * 0.07,
          w: 20,
          h: 10,
          kind: b.pr ? "tasche" : "pfanne",
          gnd: "none",
          life: 240,
          vr: 0.4,
          boom: 1,
        });
        S.sfx("throw");
      }
      if (tt > 150) b.st = "next";
    } else if (b.st === "bretter") {
      if (tt === 1)
        say(
          b,
          b.pr
            ? [
                "Sonderwunsch: Sitzheizung an!",
                "Sonderwunsch: Musik lauter!",
                "Sonderwunsch: Erst zum Drive-in!",
                "Sonderwunsch: Fenster zu!",
              ][Math.floor(Math.random() * 4)]
            : "Schneidebretter!",
          60,
        );
      const cnt = 2 + ph - E;
      if (tt > 16 && (tt - 16) % 34 === 0 && b.k < cnt) {
        b.k++;
        b.arm = 10;
        const hi = b.k % 2 === 0;
        const h = hand();
        proj({
          x: h.x,
          y: hi ? 128 : FLOOR - 14,
          vx: b.face * 3.4,
          w: b.pr ? 10 : 26,
          h: b.pr ? 14 : 7,
          kind: b.pr ? "becher" : "brett",
          gnd: "none",
          life: 240,
          vr: b.pr ? 0.25 : 0,
        });
        S.sfx("throw");
      }
      if (tt > 16 + cnt * 34 + 40) b.st = "next";
    } else if (b.st === "sprung") {
      if (tt === 1) {
        say(b, b.pr ? "KNUDDEL MICH! Hihihi!" : "BAUCHPLATSCHER!", 60);
        if (b.pr) S.sfx("laugh");
      }
      if (tt === 20) {
        b.vy = -9.5;
        b.vx = (S.P.x + 8 - b.x - b.w / 2) / 48;
        b.ground = false;
        b.shock = 1;
      }
      if (tt > 30 && b.ground) b.st = "next";
    }
  }

  /* ---------- Spielschritt: Jump'n'Run ---------- */
  function solids() {
    return S.F.map((f) => ({
      x: f.x,
      y: f.y,
      w: f.w,
      h: f.h,
      f,
      mp: S.L.tower && f.h === 10 ? 1 : 0,
    })) /* Turm-Plattformen: von unten durchspringbar */
      .concat(S.CR.filter((c) => c.on || c.done).map((c) => ({ x: c.x, y: c.y, w: c.w, h: c.h })))
      .concat(S.BD.map((b) => ({ x: b.x, y: b.y, w: b.w, h: b.h, b })))
      .concat(S.TK.map((t) => ({ x: t.x, y: t.y + 4, w: t.w, h: t.h - 4, b: t, tank: 1 })))
      .concat(S.MP.filter((m) => !m.gone).map((m) => ({ x: m.x, y: m.y, w: m.w, h: m.h, b: m, mp: 1 })));
  }
  const flameState = (f) => {
    const t = (S.fr + f.ph) % f.per,
      onT = f.per * f.on;
    return t < onT ? 2 : t > f.per - 22 ? 1 : 0;
  };
  const flameBox = (f) =>
    f.dir === "up"
      ? { x: f.x, y: f.y - f.len, w: 16, h: f.len }
      : f.dir === "down"
        ? { x: f.x, y: f.y, w: 16, h: f.len }
        : { x: f.x - f.len, y: f.y - 22, w: f.len, h: 12 };

  function stepRun() {
    S.fr++;
    const flip = S.L.flip ? -1 : 1,
      dir = ((S.keys.R ? 1 : 0) - (S.keys.L ? 1 : 0)) * flip;
    S.P.vx += (dir * SPD - S.P.vx) * 0.55;
    if (Math.abs(S.P.vx) < 0.05) S.P.vx = 0;
    if (dir) S.P.face = dir;
    if (S.wind) S.P.vx += S.wind;
    if (S.P.ground) S.P.coy = 6;
    else if (S.P.coy > 0) S.P.coy--;
    if (S.L.gpad && S.gs > 0 && S.P.ground && S.P.x + S.P.w > S.L.gpad[0] + 4 && S.P.x < S.L.gpad[1]) {
      S.gs = -1;
      S.P.ground = false;
      S.P.vy = -2;
      S.sfx("flip");
      emit(S.P.x + 8, S.P.y + 24, 10, ["#7ef9ff", "#fff"], 2, 0, 20);
    }
    (S.L.rpads || []).forEach(([a, b]) => {
      if (S.gs < 0 && S.P.ground && S.P.x + S.P.w > a + 4 && S.P.x < b) {
        S.gs = 1;
        S.P.ground = false;
        S.P.vy = 2;
        S.sfx("flip");
        emit(S.P.x + 8, S.P.y, 10, ["#7ef9ff", "#fff"], 2, 0, 20);
      }
    });
    (S.L.gpads || []).forEach(([a, b]) => {
      if (S.gs > 0 && S.P.ground && S.P.x + S.P.w > a + 4 && S.P.x < b) {
        S.gs = -1;
        S.P.ground = false;
        S.P.vy = -2;
        S.sfx("flip");
        emit(S.P.x + 8, S.P.y + 24, 10, ["#7ef9ff", "#fff"], 2, 0, 20);
      }
    });
    if (S.keys.J && (S.P.ground || S.P.coy > 0) && !S.P.jl) {
      S.P.vy = JV * S.gs;
      S.P.ground = false;
      S.P.coy = 0;
      S.P.carry =
        S.P.on && S.P.on.go && S.P.on.x < S.P.on.x2 ? S.P.on.sp : S.P.on && S.TK.includes(S.P.on) ? S.P.on.dx : 0;
      S.P.on = null;
      S.P.sq = -6;
      S.sfx("jump");
      S.P.jl = 1;
      if (S.fr - (S.P.pupsT ?? -9999) > 600 && Math.random() < 0.07) {
        S.P.pupsT = S.fr;
        S.sfx("pups"); /* ab und zu ein kleiner Pups beim Springen */
        for (let k = 0; k < 14; k++)
          S.PT.push({
            x: S.P.x + 8 - S.P.face * 7 + (Math.random() - 0.5) * 6,
            y: (S.gs > 0 ? S.P.y + 21 : S.P.y + 3) + (Math.random() - 0.5) * 4,
            vx: -S.P.face * (0.2 + Math.random() * 0.6) + (Math.random() - 0.5) * 0.4,
            vy: (Math.random() - 0.5) * 0.4 + 0.2 * S.gs,
            g: -0.01 * S.gs,
            life: 50 + Math.random() * 30,
            max: 80,
            c: ["#b8e07a", "#9acd5a", "#d8f0a0", "#c8e890"][k % 4],
            s: 3 + Math.random() * 3,
          });
        float(
          Math.max(S.cam + 75, Math.min(S.cam + S.VW - 75, S.P.x + 8)),
          S.P.y - 16,
          "Upsi! Gurkenduft für euch",
          "#c8f08a",
        );
      }
    } else if (S.PW.dj && S.keys.J && !S.P.jl && !S.P.ground && S.P.dj) {
      S.P.dj = 0;
      S.P.vy = S.gs * Math.max(-15, Math.min(JV * 0.88, S.P.vy * S.gs + JV * 0.45));
      /* schnell nach oben (z. B. vom Trampolin): Doppelsprung legt noch etwas drauf statt zu bremsen */ S.P.sq = -6;
      S.P.bnc = S.P.vy * S.gs < -10 ? 12 : 0;
      S.sfx("jump");
      S.P.jl = 1;
      S.P.spin = 16;
      emit(S.P.x + 8, S.gs > 0 ? S.P.y + 24 : S.P.y, 10, ["#ffffff", "#7ef9ff", "#ffd23f"], 2, 0.05, 18);
    }
    if (S.P.ground) S.P.dj = 1;
    if (!S.keys.J) S.P.jl = 0;
    if (S.keys.J && S.P.ground) S.P.jl = 0;
    if (!S.P.ground && S.P.carry) S.P.x += S.P.carry;
    if (S.P.bnc) S.P.bnc--;
    else if (!S.keys.J && S.P.vy * S.gs < -3) S.P.vy = -3 * S.gs;
    S.P.vy = Math.max(
      -16,
      Math.min(S.P.vy + S.G * S.gs, 10),
    ); /* nach oben bis 16 (Trampolin + Doppelsprung), nach unten höchstens 10 */
    S.P.glide = S.PW.glide && S.keys.J && !S.P.ground && S.P.vy * S.gs > 1.1 && !S.P.bnc;
    if (S.P.glide) {
      S.P.vy = 1.1 * S.gs;
      if (S.fr % 4 === 0)
        S.PT.push({
          x: S.P.x + 8 - S.P.face * 6,
          y: S.P.y + (S.gs > 0 ? 4 : 20),
          vx: -S.P.face * 0.4,
          vy: -0.3 * S.gs,
          g: 0,
          life: 16,
          max: 16,
          c: "rgba(255,255,255,.7)",
          s: 2,
        });
    }
    if (S.inv > 0) S.inv--;
    if (S.P.spin > 0) S.P.spin--;
    if (S.MEGA && !S.MEGA.got && hit(S.P, { x: S.MEGA.x - 10, y: S.MEGA.y - 12, w: 20, h: 24 })) {
      S.MEGA.got = true;
      S.megaT = 300;
      S.P.y -= 48;
      S.P.w = 48;
      S.P.h = 72;
      S.P.vy = -4;
      S.P.ground = false;
      S.sfx("win");
      shake(6, 20);
      S.flash = 8;
      emit(S.P.x + 24, S.P.y + 36, 40, ["#3fae4f", "#7fd66b", "#ffd23f", "#ffffff"], 4, 0.1, 40);
      float(S.P.x + 24, S.P.y - 10, "MEGA-GURKE!", "#7fd66b", true);
    }
    if (S.megaT > 0 && --S.megaT === 0) {
      S.P.w = 16;
      S.P.h = 24;
      S.P.y += 48;
      S.sfx("flip");
      emit(S.P.x + 8, S.P.y + 12, 20, ["#3fae4f", "#ffffff"], 2.5, 0.05, 24);
      float(S.P.x + 8, S.P.y - 10, "Wieder klein!", "#fff");
    }
    if (S.JAR && S.jarSt === 0 && hit(S.P, { x: S.JAR.x - 7, y: S.JAR.y - 9, w: 14, h: 18 })) {
      S.jarSt = 1;
      S.sfx("jar");
      float(S.JAR.x, S.JAR.y - 14, "EINMACHGLAS!", "#7ef9ff", true);
      emit(S.JAR.x, S.JAR.y, 12, ["#bfefff", "#ffffff"], 2, 0.05, 24);
      if (S.ui.jar) S.ui.jar(1);
    }
    if (S.P.sq < 0) S.P.sq++;
    else if (S.P.sq > 0) S.P.sq--;

    /* bewegte Dinge */
    S.SW.forEach((w) => {
      const a = Math.sin((S.fr * 2 * Math.PI) / w.per + w.ph);
      w.x = w.cx + w.ax * a;
      w.y = w.cy + w.ay * a;
    });
    S.BD.forEach((b) => {
      if (!b.go && S.P.on === b && S.P.x + 8 > b.x && S.P.x + 8 < b.x + b.w) b.go = true;
      /* erst losfahren, wenn die Gurke richtig draufsteht */ if (b.go && b.x < b.x2) {
        const nx = Math.min(b.x2, b.x + b.sp),
          dx = nx - b.x;
        b.x = nx;
        if (S.P.on === b) S.P.x += dx;
      }
    });
    S.TK.forEach((t) => {
      t.face = S.P.x + 8 < t.x + t.w / 2 ? -1 : 1;
      if (t.pause > 0) {
        t.pause--;
        t.dx = 0;
      } else {
        t.dx = t.dir * t.sp;
        t.x += t.dx;
        if (t.x < t.a) {
          t.x = t.a;
          t.dir = 1;
          t.pause = 30;
        }
        if (t.x > t.b) {
          t.x = t.b;
          t.dir = -1;
          t.pause = 30;
        }
      }
      if (S.P.on === t) S.P.x += t.dx;
      if (Math.abs(t.x - S.P.x) < 420 && S.fr % t.every === 0) {
        const hi = ++t.n % 3 === 0,
          mx = t.face < 0 ? t.x - 12 : t.x + t.w + 2;
        proj({
          x: mx,
          y: hi ? FLOOR - 38 : FLOOR - 12,
          vx: t.face * 3.2,
          w: 10,
          h: 6,
          kind: "kugel",
          gnd: "none",
          life: 240,
        });
        if (Math.abs(t.x - S.P.x) < 300) S.sfx("shoot");
      }
    });
    S.MP.forEach((m) => {
      if (m.gone) {
        if (--m.gone === 0) m.st = 0;
        return;
      }
      const a = Math.sin((S.fr * 2 * Math.PI) / m.per + m.ph),
        nx = m.cx + m.ax * a,
        ny = m.cy + m.ay * a,
        dx = nx - m.x,
        dy = ny - m.y;
      m.x = nx;
      m.y = ny;
      if (S.P.on === m) {
        S.P.x += dx;
        S.P.y += dy;
        if (m.crumble && ++m.st > 38) {
          m.gone = 80;
          S.P.on = null;
          S.P.ground = false;
          S.sfx("splat");
          emit(m.x + m.w / 2, m.y + 6, 12, ["#e8323c", "#ff8a8a"], 2, 0.2, 25);
        }
      }
    });
    S.TH.forEach((t) => {
      if (t.arm) t.arm--;
      if (
        (S.fr + t.ph) % t.every === 0 &&
        S.fr > 20 &&
        t.x > S.cam + 4 &&
        t.x < S.cam + S.VW - 4 &&
        Math.abs(S.P.x + 8 - t.x) < (S.L.throwRange || 9999)
      ) {
        /* nur wenn der Werfer im Bild ist (und, falls begrenzt, nah genug) */ t.arm = 12;
        const tt = 40 + Math.floor(Math.random() * 20),
          sx = t.x - 2,
          sy = t.y - 20;
        const rg = S.L.throwRange || 9999,
          tx = Math.max(t.x - rg, Math.min(t.x + rg, S.P.x + 8 + S.P.vx * tt * 0.85)),
          ty = FLOOR - 10,
          g = 0.2;
        proj({
          x: sx,
          y: sy,
          vx: (tx - sx) / tt,
          vy: (ty - sy - 0.5 * g * tt * tt) / tt,
          g,
          kind: "wurst",
          vr: 0.3,
          w: 12,
          h: 7,
        });
        S.sfx("throw");
      }
    });
    S.DR.forEach((d) => {
      if ((S.fr + d.ph) % d.every === 0 && d.x > S.cam - 20 && d.x < S.cam + S.VW + 20)
        proj({ x: d.x - 9, y: -30, g: 0, w: 18, h: 14, kind: S.L.dropKind || "topf", gnd: "die", warn: 36 });
    });
    const solidAt = (x, y) => S.F.some((f) => !f.fall && Math.abs(f.y - y) < 2 && x >= f.x && x <= f.x + f.w);
    S.FO.forEach((o) => {
      if (o.dead) {
        o.dead++;
        return;
      }
      if (o.kind !== "biene") {
        /* Läufer: nicht über Abgründe laufen, und mitfallen, wenn der Boden wegbricht */
        if (o.vy || !solidAt(o.x + o.w / 2, o.y)) {
          o.vy = (o.vy || 0) + 0.5;
          o.y += o.vy;
          if (o.y > 300) o.dead = 99;
          return;
        }
        const nx = o.x + o.dir * o.sp;
        if (!solidAt(o.dir > 0 ? nx + o.w - 2 : nx + 2, o.y)) {
          o.dir = -o.dir;
          return;
        }
      }
      o.x += o.dir * o.sp;
      if (o.x < o.a) {
        o.x = o.a;
        o.dir = 1;
      }
      if (o.x + o.w > o.b) {
        o.x = o.b - o.w;
        o.dir = -1;
      }
      if (o.kind === "biene") o.yy = o.y - 40 + Math.sin(S.fr * 0.06 + o.ph) * 26;
    });
    S.TRS.forEach((tr) =>
      tr.apples.forEach((a) => {
        if (a.st === 0) {
          const dx = a.hx - (S.P.x + 8) * 1;
          if (
            (dx > 0 && dx < a.ahead && S.P.x > S.cam - 10) ||
            (a.regrow && a.wait-- <= 0 && Math.abs(dx) < 220 && Math.random() < 0.01)
          ) {
            a.st = 1;
            a.t = 16;
            S.sfx("shake");
          }
        } else if (a.st === 1) {
          a.x = a.hx + Math.sin(S.fr * 1.3) * 1.6;
          if (--a.t <= 0) {
            a.st = 2;
            a.vy = 0;
            a.x = a.hx;
          }
        } else if (a.st === 2) {
          a.vy += 0.45;
          a.y += a.vy;
          if (a.y >= FLOOR - 6) {
            a.y = FLOOR - 6;
            a.st = 3;
            a.t = 24;
            S.sfx("apple");
            emit(a.x, FLOOR - 3, 5, ["#e8323c", "#7fd66b"], 1.5, 0.15, 14);
          }
        } else if (a.st === 3) {
          if (--a.t <= 0) {
            a.st = a.regrow ? 4 : 5;
            a.t = a.regrow;
          }
        } else if (a.st === 4) {
          if (--a.t <= 0) {
            a.st = 0;
            a.x = a.hx;
            a.y = a.hy;
            a.wait = 30 + Math.random() * 90;
          }
        }
      }),
    );
    stepProj();

    const front = S.P.x + S.P.w;
    S.F.forEach((f) => {
      if (f.t > 0 && !f.fall && front > f.t) {
        f.fall = true;
        S.sfx("shake");
      }
      if (f.t === -1 && f.st && ++f.st > 22) f.fall = true;
      if (f.fall) {
        f.vy += 0.6;
        f.y += f.vy;
      }
    });
    S.SP.forEach((s) => {
      if (s.t && s.h < 10 && (s.back ? S.D && S.D.moved >= s.back && S.P.x < s.t : front > s.t)) {
        if (s.h === 0) S.sfx("pop");
        s.h = Math.min(10, s.h + 2.5);
      }
    });
    S.CR.forEach((c) => {
      if (
        !c.on &&
        !c.done &&
        (c.after
          ? c.after.done && --c.wait <= 0
          : c.back < 0
            ? S.D && S.D.moved >= -c.back && S.P.x > c.t
            : c.back
              ? S.D && S.D.moved >= c.back && S.P.x < c.t
              : front > c.t)
      )
        c.on = true;
      if (c.on) {
        c.vy += 1.1;
        c.y += c.vy;
        if (c.y >= c.gy) {
          c.y = c.gy;
          c.on = false;
          c.done = true;
          shake(3, 8);
          S.sfx("land");
          emit(c.x + c.w / 2, c.gy + c.h, 8, ["#7ef9ff", "#fff"], 2, 0.1, 16);
        }
        if (hit(S.P, c)) die();
      }
    });
    if (S.D && !S.D.moving && S.D.hops.length) {
      const h = S.D.hops[0];
      if (
        h[0] === ">"
          ? S.P.x > h[1]
          : Math.abs(S.P.x + S.P.w / 2 - S.D.x - 10) < h[1] && Math.abs(S.P.y + S.P.h - S.D.y) < 30
      ) {
        S.D.moving = true;
        S.D.moved++;
        S.D.tx = h[2];
        S.D.ty = h[3];
        S.D.hops.shift();
        S.sfx("laugh");
        if ((S.L.door.cp || []).includes(S.D.moved)) {
          S.cpt = { x: Math.round(S.P.x), y: FLOOR, dm: S.D.moved };
          setTimeout(() => S.sfx("ding"), 400);
          float(S.P.x + 8, S.P.y - 14, "Checkpoint!", "#7ef9ff");
        }
      }
    } /* Checkpoint auf dem Rückweg: Tür bleibt nach dem Tod, wo sie war */
    if (S.D && S.D.moving) {
      const dx = S.D.tx - S.D.x,
        dy = S.D.ty - S.D.y,
        dd = Math.hypot(dx, dy);
      if (dd <= 7) {
        S.D.x = S.D.tx;
        S.D.y = S.D.ty;
        S.D.moving = false;
      } else {
        S.D.x += (dx / dd) * 7;
        S.D.y += (dy / dd) * 7;
      }
    }

    /* Bewegung + Kollision */
    if (S.P.drop > 0) S.P.drop--;
    if (
      S.L.tower &&
      S.keys.F &&
      S.P.ground &&
      S.gs > 0 &&
      S.F.some((f) => f.h === 10 && Math.abs(f.y - S.P.y - S.P.h) < 1.5 && S.P.x + S.P.w > f.x && S.P.x < f.x + f.w)
    ) {
      S.P.drop = 12;
      S.P.ground = false;
      S.P.y += 2;
      S.P.vy = 1;
    }
    const S2 = solids(),
      wasGround = S.P.ground,
      vyBefore = S.P.vy;
    S.P.x += S.P.vx;
    S.P.x = Math.max(S.L.chase ? S.cam - 30 : 0, Math.min(S.W - S.P.w, S.P.x));
    if (S.BS) S.P.x = Math.max(0, Math.min(S.VW - S.P.w, S.P.x));
    if (S.L.climb) {
      /* an den Seiten hochklettern: gegen die Wand drücken; oben geht es kopfüber an der Decke weiter */
      const push = (S.P.x <= 0.5 && S.keys.L) || (S.P.x >= S.VW - S.P.w - 0.5 && S.keys.R);
      if (!push) S.P.clk = 0; /* nach dem Umklappen erst Taste loslassen, sonst klettert man gleich wieder zurück */
      S.P.climb = push && !S.P.clk;
      if (S.P.climb) {
        S.P.vy = -2.2 * S.gs;
        S.P.dj = 1;
        S.P.bnc = 0;
        if (S.fr % 10 === 0)
          emit(S.P.x < 10 ? S.P.x + 2 : S.P.x + S.P.w - 2, S.P.y + 12, 2, ["#ffffff", "#e8e8ff"], 0.6, 0, 12, 2);
        if (S.gs > 0 && S.P.y <= (S.L.roofY || 40) + 1) {
          S.gs = -1;
          S.P.y = S.L.roofY || 40;
          S.P.vy = 0;
          S.P.clk = 1;
          S.sfx("flip");
        } else if (S.gs < 0 && S.P.y + S.P.h >= FLOOR - 1) {
          S.gs = 1;
          S.P.y = FLOOR - S.P.h;
          S.P.vy = 0;
          S.P.clk = 1;
          S.sfx("flip");
        }
      }
    }
    S2.forEach((s) => {
      if (!s.mp && hit(S.P, s)) {
        if (S.P.x + S.P.w / 2 < s.x + s.w / 2) S.P.x = s.x - S.P.w;
        else S.P.x = s.x + s.w;
      }
    });
    S.P.y += S.P.vy;
    S.P.ground = false;
    S.P.on = null;
    S2.forEach((s) => {
      if (s.mp) {
        if (s.f && S.P.drop > 0)
          return; /* Turm: mit ↓ durch die Plattform fallen */ /* Tomaten-Plattformen: nur von oben betretbar, schieben nie zur Seite */
        if (!hit(S.P, s)) return;
        const ok =
          S.gs > 0 ? S.P.vy >= 0 && S.P.y + S.P.h - S.P.vy <= s.y + 8 : S.P.vy <= 0 && S.P.y - S.P.vy >= s.y + s.h - 8;
        if (!ok) return;
      }
      if (hit(S.P, s)) {
        if (S.P.vy * S.gs > 0 || (S.gs > 0 ? S.P.vy > 0 : S.P.vy < 0)) {
          if (S.gs > 0) {
            S.P.y = s.y - S.P.h;
          } else {
            S.P.y = s.y + s.h;
          }
          S.P.vy = 0;
          S.P.ground = true;
          S.P.carry = 0;
          S.P.on = s.b || null;
          if (s.f && s.f.t === -1 && !s.f.st) {
            s.f.st = 1;
            S.sfx("shake");
          }
        } else {
          if (S.gs > 0) S.P.y = s.y + s.h;
          else S.P.y = s.y - S.P.h;
          S.P.vy = 0;
        }
      }
    });
    if (S.P.ground && !wasGround && Math.abs(vyBefore) > 3) {
      S.P.sq = 6;
      S.sfx("land");
      emit(S.P.x + 8, S.gs > 0 ? S.P.y + 24 : S.P.y, 5, ["#ffffff", "#e8e8ff"], 1, 0.05, 12, 2);
    }
    if (S.P.ground && Math.abs(S.P.vx) > 1 && S.fr % 8 === 0)
      emit(S.P.x + 8 - S.P.face * 6, S.gs > 0 ? S.P.y + 23 : S.P.y + 1, 1, ["rgba(255,255,255,.6)"], 0.5, -0.02, 14, 2);
    /* Panzer überrollt */
    S.TK.forEach((t) => {
      if (t.dx && S.P.y + S.P.h > t.y + 6 && S.P.y < t.y + t.h) {
        const side =
          t.dx > 0
            ? S.P.x >= t.x + t.w - 1 && S.P.x <= t.x + t.w + 2
            : S.P.x + S.P.w <= t.x + 1 && S.P.x + S.P.w >= t.x - 2;
        if (side) die("Überrollt!");
      }
    });
    if (S.P.y > 250 || (S.P.y < -50 && !S.L.tower)) die(S.P.y > 250 ? "Abgestürzt!" : "Ins All!");
    if (S.L.chase && S.P.x < S.cam - 12) die(S.L.chaser === "evelyn" ? "Weggeknuddelt!" : "Zu langsam!");
    if (S.L.water && S.P.y + S.P.h > FLOOR + 8) die("Platsch!");
    const pb = { x: S.P.x + 3, y: S.P.y + 3, w: S.P.w - 6, h: S.P.h - 4 };
    S.SW.forEach((w) => {
      const nx = Math.max(S.P.x + 3, Math.min(w.x, S.P.x + S.P.w - 3)),
        ny = Math.max(S.P.y + 3, Math.min(w.y, S.P.y + S.P.h - 3));
      if (Math.hypot(w.x - nx, w.y - ny) < w.r - 3) die(w.kind === "fish" ? "Fischfutter!" : "Zersägt!");
    });
    S.FL.forEach((f) => {
      if (flameState(f) === 2) {
        const b = flameBox(f);
        if (hit(pb, { x: b.x + 2, y: b.y + 3, w: b.w - 4, h: b.h - 3 })) die("Gegrillt!");
      }
    });
    (S.L.rspikes || []).forEach(([a, b]) => {
      if (hit(S.P, { x: a + 2, y: 40, w: b - a - 4, h: 9 })) die();
    });
    if (S.L.ceil && S.P.y < S.L.ceil) die("Kopfnuss!");
    S.SP.forEach((s) => {
      if (s.h > 3 && hit(S.P, { x: s.x + 2, y: s.y - s.h, w: s.w - 4, h: s.h })) die("Pieks!");
    });
    S.TRS.forEach((tr) =>
      tr.apples.forEach((a) => {
        if (a.st === 2 && hit(pb, { x: a.x - 5, y: a.y - 5, w: 10, h: 10 })) die("Apfel-Bonk!");
      }),
    );
    S.FO.forEach((o) => {
      if (o.dead) return;
      const ob = { x: o.x, y: o.kind === "biene" ? o.yy : o.y - o.h, w: o.w, h: o.h };
      if (hit(pb, ob)) {
        if (S.megaT > 0 || (o.kind !== "igel" && S.P.vy > 1 && S.P.y + S.P.h - ob.y < 12)) {
          o.dead = 1;
          if (!S.megaT) {
            S.P.vy = -6.5;
            S.P.bnc = 10;
          }
          S.sfx("squish");
          splat(o.x + 9, ob.y + 10, SPLC[o.kind] || SPLC.zwiebel, false);
          shake(2, 5);
          float(o.x + 9, ob.y - 6, "SPLATT!", "#fff");
        } else
          die(
            o.kind === "igel"
              ? "Stachelig!"
              : o.kind === "biene"
                ? "Gestochen!"
                : o.kind === "knoblauch"
                  ? "Knoblauch-Atem!"
                  : o.kind === "tomatino"
                    ? "Tomaten-Rempler!"
                    : "Zwiebel-Tränen!",
          );
      }
    });
    hitProj(pb);
    stepTires(pb);
    /* Boss */
    if (S.BS) {
      stepBossCommon();
    }
    /* Essiggürkchen einsammeln */
    S.PK.forEach((k) => {
      if (!k.got && hit(S.P, { x: k.x - 7, y: k.y - 9, w: 14, h: 18 })) {
        k.got = true;
        S.pickles++;
        S.sfx("ding");
        emit(k.x, k.y, 10, ["#7fd66b", "#3fae4f", "#ffffff", "#ffd23f"], 2, 0.05, 22);
        float(k.x, k.y - 14, "+2 ✨", "#7fd66b");
      }
    });
    /* Trampoline */
    S.TRA.forEach((t) => {
      if (t.sq) t.sq--;
      if (
        S.gs > 0 &&
        S.P.vy >= 0 &&
        S.P.x + S.P.w > t.x - 13 &&
        S.P.x < t.x + 13 &&
        S.P.y + S.P.h >= t.y - 8 &&
        S.P.y + S.P.h <= t.y + 6
      ) {
        S.P.y = t.y - 8 - S.P.h;
        S.P.vy = -13.2;
        S.P.ground = false;
        S.P.on = null;
        S.P.bnc = 18;
        S.P.dj = 1;
        S.P.sq = -8;
        t.sq = 12;
        S.sfx("boing");
        emit(t.x, t.y - 6, 8, ["#ff4f9a", "#ffffff", "#7ef9ff"], 1.8, 0.1, 18);
      }
    });
    /* Checkpoints */
    S.CPS.forEach((c) => {
      if (!c.on && (S.L.tower ? Math.abs(S.P.x + 8 - c.x) < 40 && Math.abs(S.P.y + S.P.h - c.y) < 20 : S.P.x > c.x)) {
        c.on = true;
        S.cpt = { x: c.x, y: c.y };
        S.sfx("ding");
        emit(c.x + 4, c.y - 30, 14, ["#ffd23f", "#7ef9ff", "#ff4f9a"], 2.5, 0.1, 30);
        float(c.x, c.y - 44, "Checkpoint!", "#7ef9ff");
      }
    });
    /* Tür */
    if (
      S.D &&
      !(S.BS && (S.BS.hp > 0 || S.BS.dead)) &&
      !S.D.moving &&
      !(S.D.hops.length && S.D.hops[0][0] === "near")
    ) {
      if (hit(S.P, { x: S.D.x, y: S.D.y - 28, w: 20, h: 28 })) finish();
    }
    /* Kamera */
    if (S.L.chase) {
      /* gleichmäßige Kamerafahrt: Tempo ändert sich weich, statt zwischen Autoscroll und Nachziehen zu springen */
      const want = S.L.chase + Math.max(0, S.P.x + 8 - S.cam - 200) * 0.04;
      S.camV += (want - S.camV) * 0.08;
      S.cam = Math.min(S.W - S.VW, S.cam + S.camV);
    } else S.cam += (clampCam(S.P.x + 8 - 170) - S.cam) * 0.15;
    if (S.L.tower)
      S.camY +=
        (Math.max(S.L.tower, Math.min(0, S.P.y + 12 - 130)) - S.camY) * 0.12; /* Turm: Kamera fährt mit nach oben */
  }
  /* Bazooka: erscheint, wenn der Boss nur noch ein Leben hat. Aufheben, dann mit 💥 (Taste F) feuern. */
  S.BZ = null;
  S.ROCK = [];
  const WIPE = () => S.BS && S.BS.kind === "prinzessin"; /* bei Evelyn: Abschminktücher statt Bazooka */
  function bossDown(b) {
    b.hp--;
    b.inv = 60;
    S.sfx("bosshit");
    shake(8, 18);
    S.flash = 6;
    if (b.hp > 0) float(b.x + b.w / 2, b.y - 10, "TREFFER!", "#ffd23f", true);
    if (b.hp <= 0) {
      b.dead = 220; /* völlig übertriebenes K.O.: Schockwellen, Feuerwerk, Konfetti, Riesen-Schrift */
      S.KO = { t: 0, x: b.x + b.w / 2, y: b.y + b.h / 2, c: SPLC[b.kind] || SPLC.tomate, name: BOSS[b.kind].name };
      emit(S.KO.x, S.KO.y, 70, S.KO.c.concat(RAINBOW), 6.5, 0.18, 90, 5);
      emit(S.KO.x, S.KO.y, 50, ["#ffffff", "#ffd23f"], 9, 0.05, 40, 2);
      S.RING.push({ x: S.KO.x, y: S.KO.y, r: 4, max: 260, c: "#ffffff", w: 6 });
      shake(14, 40);
      S.flash = 12;
      S.PR = [];
      S.wind = 0;
      S.sfx("boom");
      S.sfx("bigsquish");
      splat(b.x + b.w / 2, b.y + b.h / 2, SPLC[b.kind] || SPLC.tomate, true);
      S.P.baz = 0;
      S.ROCK = [];
      if (S.ui.arm) S.ui.arm(0);
    } else BOSS[b.kind].hitBy(b);
  }
  function stepBazooka() {
    const b = S.BS;
    if (!b || b.hp <= 0) return;
    if (b.hp === 1 && !S.BZ && !S.P.baz && !b.bzGiven) {
      b.bzGiven = 1;
      const left = b.x + b.w / 2 > S.VW / 2;
      S.BZ = { x: left ? 80 : S.VW - 104, y: S.MODE === "fly" ? 120 : FLOOR - 16, w: 24, h: 12, t: 0 };
      S.sfx("pop");
      float(
        Math.max(S.BZ.x + 12, 90),
        S.BZ.y - 14,
        WIPE() ? "ABSCHMINKTÜCHER!" : "BAZOOKA!",
        WIPE() ? "#ffb8e0" : "#7ef9ff",
        true,
      );
    }
    if (S.BZ) {
      S.BZ.t++;
      const pb =
        S.MODE === "fly"
          ? { x: S.P.x + 4, y: S.P.y, w: 26, h: 26 }
          : { x: S.P.x - 4, y: S.P.y - 4, w: S.P.w + 8, h: S.P.h + 8 };
      if (hit(pb, { x: S.BZ.x, y: S.BZ.y - 6 + Math.sin(S.BZ.t * 0.1) * 3, w: S.BZ.w, h: S.BZ.h + 6 })) {
        S.BZ = null;
        S.P.baz = 3;
        S.sfx("powerup");
        float(S.P.x + 8, S.P.y - 10, WIPE() ? "Tücher!" : "BAZOOKA!", WIPE() ? "#ffb8e0" : "#7ef9ff", true);
        if (S.ui.arm) S.ui.arm(3, WIPE() ? "🧻" : undefined);
      }
    }
    if (S.P.baz && S.keys.F && !S.P.fl && !S.dead) {
      S.P.fl = 1;
      S.P.baz--;
      if (S.ui.arm) S.ui.arm(S.P.baz, WIPE() ? "🧻" : undefined);
      const f = S.MODE === "fly" ? 1 : S.P.face;
      S.ROCK.push({
        x: S.P.x + (S.MODE === "fly" ? 30 : f > 0 ? 18 : -10),
        y: S.P.y + (S.MODE === "fly" ? 12 : 9),
        vx: f * 2,
        f,
        t: 0,
        w: WIPE(),
      });
      if (WIPE()) {
        S.sfx("jump");
        float(S.P.x + 8, S.P.y - 8, "Abschminken!", "#ffb8e0");
      } else {
        S.sfx("shoot");
        shake(3, 6);
        S.P.vx -= f * 1.5;
      }
    }
    if (!S.keys.F) S.P.fl = 0;
    S.ROCK.forEach((r) => {
      r.t++;
      r.vx = Math.max(-7.5, Math.min(7.5, r.vx + r.f * 0.35));
      r.x += r.vx;
      if (r.t % 2 === 0)
        S.PT.push({
          x: r.x - r.f * 6,
          y: r.y + 2,
          vx: -r.f * 1.2,
          vy: (Math.random() - 0.5) * 0.6,
          g: 0,
          life: 16,
          max: 16,
          c: r.w ? (Math.random() < 0.5 ? "#ffffff" : "#ffb8e0") : Math.random() < 0.5 ? "#ff9a3c" : "#ffd23f",
          s: r.w ? 2 : 3,
        });
      if (!b.dead && b.hp > 0 && hit({ x: r.x - 6, y: r.y - 3, w: 14, h: 8 }, { x: b.x, y: b.y, w: b.w, h: b.h })) {
        r.t = 999;
        emit(r.x, r.y, 30, r.w ? ["#ffffff", "#ffb8e0", "#ff4f9a"] : ["#ff4f2a", "#ffd23f", "#ffffff"], 4, 0.1, 34, 4);
        if (r.w) float(b.x + b.w / 2, b.y - 24, "Mein Make-up!!", "#ffb8e0", true);
        if (!b.inv) bossDown(b);
        else S.sfx("stomp");
      }
    });
    S.ROCK = S.ROCK.filter((r) => r.t < 200 && r.x > -30 && r.x < S.VW + 30);
    if (S.P.baz === 0 && !S.BZ && !S.ROCK.length && b.hp === 1 && b.bzGiven === 1 && !S.dead) {
      b.bzGiven = 2;
      b.bzWait = 360;
    }
    if (b.bzGiven === 2 && --b.bzWait <= 0) b.bzGiven = 0; /* alle Schüsse daneben: nach 6 s kommt eine neue */
  }
  S.TOUCH = matchMedia("(hover: none)").matches;
  function drawBazHint() {
    if (!S.P || !S.P.baz || S.dead || (S.BS && S.BS.hp <= 0)) return;
    const t = WIPE()
      ? S.TOUCH
        ? "🧻 tippen oder aufs Bild tippen = Tuch werfen"
        : "TUCH WERFEN: Taste F, ↓ oder Klick ins Bild" + "  (" + S.P.baz + "×)"
      : S.TOUCH
        ? "💥 tippen oder aufs Bild tippen = FEUER"
        : "FEUER: Taste F, ↓ oder Klick ins Bild" + "  (" + S.P.baz + "×)";
    S.cx.font = "bold 10px Nunito, sans-serif";
    const w = S.cx.measureText(t).width + 14;
    S.cx.globalAlpha = 0.75 + Math.sin(S.fr * 0.2) * 0.25;
    S.cx.fillStyle = "rgba(26,11,46,.85)";
    S.cx.fillRect(S.VW / 2 - w / 2, 214, w, 16);
    S.cx.strokeStyle = "#7ef9ff";
    S.cx.lineWidth = 1;
    S.cx.strokeRect(S.VW / 2 - w / 2 + 0.5, 214.5, w - 1, 15);
    S.cx.fillStyle = "#7ef9ff";
    S.cx.textAlign = "center";
    S.cx.fillText(t, S.VW / 2, 226);
    S.cx.textAlign = "left";
    S.cx.globalAlpha = 1;
  }
  function drawBazooka() {
    const tube = (x, y, f) => {
      S.cx.fillStyle = "#3f6b2a";
      S.cx.fillRect(x, y, 22 * f, 7);
      S.cx.fillStyle = "#ffd23f";
      S.cx.fillRect(x + (f > 0 ? 18 : -22), y - 1, 4, 9);
      S.cx.fillStyle = "#1a0b2e";
      S.cx.fillRect(x + (f > 0 ? 6 : -10), y + 7, 4, 4);
    };
    const pack = (x, y) => {
      S.cx.fillStyle = "#ff8ac8";
      S.cx.fillRect(x, y, 18, 10);
      S.cx.fillStyle = "#ffffff";
      S.cx.fillRect(x + 5, y - 3, 8, 5);
      S.cx.fillRect(x + 2, y + 3, 14, 2);
    };
    const w = WIPE();
    if (S.BZ) {
      const y = S.BZ.y + Math.sin(S.BZ.t * 0.1) * 3;
      S.cx.save();
      S.cx.globalAlpha = 0.35 + 0.25 * Math.sin(S.BZ.t * 0.2);
      S.cx.fillStyle = w ? "#ffb8e0" : "#7ef9ff";
      S.cx.beginPath();
      S.cx.ellipse(S.BZ.x + 12, y + 4, 20, 12, 0, 0, 7);
      S.cx.fill();
      S.cx.restore();
      if (w) pack(S.BZ.x + 3, y - 1);
      else tube(S.BZ.x, y, 1);
    }
    if (S.P.baz && !S.dead) {
      const f = S.MODE === "fly" ? 1 : S.P.face;
      if (w) pack(S.P.x + (f > 0 ? 12 : -6), S.P.y + 10);
      else tube(S.MODE === "fly" ? S.P.x + 14 : S.P.x + 8 - f * 4, S.MODE === "fly" ? S.P.y + 9 : S.P.y + 8, f);
    }
    S.ROCK.forEach((r) => {
      if (r.w) {
        S.cx.save();
        S.cx.translate(r.x, r.y + 2);
        S.cx.rotate(r.t * 0.35);
        S.cx.fillStyle = "#ffffff";
        S.cx.fillRect(-6, -6, 12, 12);
        S.cx.fillStyle = "#ffb8e0";
        S.cx.fillRect(-6, -6, 12, 2);
        S.cx.fillRect(-2, -1, 4, 4);
        S.cx.restore();
        return;
      }
      S.cx.fillStyle = "#cfd6e6";
      S.cx.fillRect(r.x - 6, r.y, 12, 5);
      S.cx.fillStyle = "#ff4f2a";
      S.cx.fillRect(r.x + (r.f > 0 ? 6 : -9), r.y - 1, 3, 7);
    });
  }
  function stepBossCommon() {
    const b = S.BS;
    stepBazooka();
    if (b.sayT) b.sayT--;
    if (b.hp > 0) {
      if (b.inv) b.inv--;
      BOSS[b.kind].upd(b);
      const bb = { x: b.x + 3, y: b.y, w: b.w - 6, h: b.h };
      const pb = S.MODE === "fly" ? { x: S.P.x + 6, y: S.P.y + 2, w: 22, h: 22 } : S.P;
      if (hit(pb, bb)) {
        const feet = pb.y + pb.h,
          above =
            b.side === 2
              ? b.y + b.h - pb.y < 16 && S.P.vy < -1
              : feet - b.y < 16 && S.P.vy > (S.MODE === "fly" ? 0.2 : 1);
        const B = BOSS[b.kind];
        if (above && B.weak(b) && !b.inv) {
          S.P.vy = S.MODE === "fly" ? -4 : -8;
          S.P.bnc = 14;
          if (b.side === 2) {
            S.P.y = b.y + b.h;
            S.P.vy = 3;
            S.P.bnc = 0;
          } else if (S.MODE !== "fly") S.P.y = b.y - S.P.h;
          emit(S.P.x + 8, b.y, 20, ["#ffd23f", "#ffffff", "#ff4f9a"], 3, 0.15, 30);
          bossDown(b);
        } else if (
          above &&
          (b.inv || (B.bouncy && B.bouncy(b)) || (!B.weak(b) && !(B.spiky && B.spiky(b)) && S.MODE !== "fly"))
        ) {
          S.P.vy = S.MODE === "fly" ? -3 : -6;
          S.P.bnc = 10;
          S.P.ground = false;
          S.P.carry = S.P.x + 8 < b.x + b.w / 2 ? -3 : 3;
          S.sfx("stomp");
        } else if (!b.inv && !(B.weak(b) && B.soft))
          die(
            b.kind === "koch"
              ? "Ab in den Salat!"
              : b.kind === "prinzessin"
                ? "Totgeknuddelt!"
                : b.kind === "saege"
                  ? "Zersägt!"
                  : undefined,
          );
      }
    } else if (b.dead) {
      b.dead--;
      if (S.KO) {
        const t = ++S.KO.t;
        if (t === 18 || t === 36) {
          S.RING.push({ x: S.KO.x, y: S.KO.y, r: 4, max: 300, c: RAINBOW[t % 7], w: 5 });
          shake(10, 24);
          S.flash = 6;
          S.sfx("boom");
          emit(S.KO.x, S.KO.y, 40, S.KO.c.concat(RAINBOW), 7, 0.15, 70, 4);
        }
        if (t % 13 === 0 && t < 180) {
          const fx = S.cam + 40 + Math.random() * (S.VW - 80),
            fy = 50 + Math.random() * 90,
            c1 = RAINBOW[Math.floor(Math.random() * 7)],
            c2 = RAINBOW[Math.floor(Math.random() * 7)];
          for (let k = 0; k < 40; k++) {
            const a = (k / 40) * Math.PI * 2,
              v = 2.6 + (k % 2) * 1.1;
            S.PT.push({
              x: fx,
              y: fy,
              vx: Math.cos(a) * v,
              vy: Math.sin(a) * v,
              g: 0.05,
              life: 55 + Math.random() * 20,
              max: 75,
              c: k % 2 ? c1 : c2,
              s: 3,
            });
          }
          S.RING.push({ x: fx, y: fy, r: 2, max: 46, c: c1, w: 2 });
          S.sfx(t % 26 ? "pop" : "boom");
        }
        if (t < 170)
          for (let k = 0; k < 3; k++)
            S.CF.push({
              x: S.cam + Math.random() * S.VW,
              y: -8 - Math.random() * 20,
              vx: (Math.random() - 0.5) * 0.8,
              vy: 1 + Math.random() * 1.6,
              a: Math.random() * 6,
              va: (Math.random() - 0.5) * 0.35,
              c: RAINBOW[Math.floor(Math.random() * 7)],
              life: 260,
            });
        if (t === 50) S.sfx("win");
      }
      if (b.dead % 8 === 0) {
        emit(
          b.x + Math.random() * b.w,
          b.y + Math.random() * b.h,
          14,
          ["#ffd23f", "#ff4f2a", "#ffffff", "#ff4f9a", "#7ef9ff"],
          3.5,
          0.05,
          40,
        );
        S.sfx("pop");
        shake(3, 6);
      }
      if (b.dead === 0) {
        S.sfx("door");
        if (S.D) emit(S.D.x + 10, S.D.y - 14, 24, ["#ffd23f", "#ffffff"], 3, 0.05, 40);
      }
    }
  }
  /* Wurfgeschosse und Kugeln */
  function stepProj() {
    const ground = S.MODE === "fly" ? 250 : FLOOR;
    S.PR.forEach((p) => {
      if (p.warn > 0) {
        p.warn--;
        return;
      }
      if (p.ax) p.vx += p.ax;
      p.vy += p.g || (p.warn === 0 ? 0.35 : 0);
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      p.life--;
      if (p.bob) p.y = FLOOR - 12 - Math.abs(Math.sin(S.fr * 0.12)) * 26;
      if (p.boom && Math.sign(p.vx) !== Math.sign(p.vx - p.ax) && !p.back) {
        p.back = 1;
        p.y = p.y < FLOOR - 30 ? FLOOR - 14 : FLOOR - 44;
      }
      /* Plattformen schützen: fallende Geschosse zerschellen oben auf Plattformen statt durchzufallen */
      if (p.gnd !== "none" && p.vy > 0 && S.MODE !== "fly") {
        const ctr = p.kind === "wurst" || p.kind === "loeffel" || p.kind === "nudelholz",
          px = ctr ? p.x : p.x + p.w / 2,
          bot = ctr ? p.y + 3 : p.y + p.h;
        for (const m of S.MP) {
          if (m.gone || px < m.x - 2 || px > m.x + m.w + 2) continue;
          if (bot >= m.y && bot - p.vy <= m.y + 2) {
            p.life = 0;
            if (p.kind === "topf" || p.kind === "pfanne") S.sfx("clang");
            emit(px, m.y - 2, 6, ["#ffffff", "#cfd6e6", "#ffd23f"], 1.5, 0.15, 14);
            break;
          }
        }
        if (p.life <= 0) return;
      }
      if (p.gnd !== "none" && p.y + p.h / 2 >= ground) {
        if (p.gnd === "bounce" && Math.abs(p.vy) > 1.5) {
          p.y = ground - p.h / 2;
          p.vy = -p.vy * 0.6;
        } else {
          p.life = 0;
          if (p.kind === "topf" || p.kind === "pfanne") {
            S.sfx("clang");
            shake(2, 6);
            emit(p.x + p.w / 2, ground - 4, 8, ["#cfd6e6", "#ffffff", "#ffd23f"], 2, 0.15, 18);
          } else
            emit(
              p.x,
              ground - 4,
              6,
              p.kind === "wurst"
                ? ["#a0522d", "#d9824a"]
                : p.kind === "tomate"
                  ? ["#e8323c", "#ff8a8a"]
                  : ["#ffffff", "#cfd6e6"],
              1.5,
              0.15,
              16,
            );
        }
      }
    });
    S.PR = S.PR.filter((p) => p.life > 0 && p.x > S.cam - 80 && p.x < S.cam + S.VW + 80 && p.y < 300);
  }
  /* Alte Autoreifen fliegen von der Seite herein (L.tires = Abstand in Frames). Vorher blinkt ein Warnzeichen am Rand. */
  function stepTires(pb) {
    if (!S.L.tires) return;
    if (--S.tyT <= 0 && !S.fin) {
      S.tyT = S.L.tires + Math.floor(Math.random() * S.L.tires * 0.6);
      if (S.MODE === "car") {
        const x = S.cam + S.VW + 30,
          ty = trackY(x),
          ok = [0, 60, 120, 180].every((d) => trackY(x - d) != null);
        if (ty != null && ok && S.C.x > 300 && S.C.x < S.L.finish - 400)
          S.TY.push({ x, y: ty - 8, vx: -1.7, vy: 0, warn: 50, rot: 0, side: 1 });
        else S.tyT = 15;
      } else {
        const side = Math.random() < 0.5 ? -1 : 1,
          x = side > 0 ? S.cam + S.VW + 20 : S.cam - 20,
          y = Math.max(S.camY + 30, Math.min(S.camY + VH - 40, S.P.y - 20));
        S.TY.push({ x, y, vx: -side * 2.1, vy: -2.2, warn: 50, rot: 0, side });
      }
    }
    S.TY.forEach((t) => {
      if (t.warn > 0) {
        t.warn--;
        if (S.MODE === "car") {
          t.x = S.cam + S.VW + 30;
          const ty = trackY(t.x);
          if (ty == null) {
            t.dead = 1;
            return;
          }
          t.y = ty - 8;
        } else t.x = t.side > 0 ? S.cam + S.VW + 20 : S.cam - 20;
        if (t.warn === 0) S.sfx("throw");
        return;
      }
      t.x += t.vx;
      t.rot += t.vx * 0.12;
      if (S.MODE === "car") {
        t.vy += 0.3;
        t.y += t.vy;
        const ty = trackY(t.x);
        if (ty != null && t.y + 8 >= ty && t.y + 8 - t.vy <= ty + 4) {
          t.y = ty - 8;
          t.vy = -2.6;
        }
        if (t.y > 300) t.dead = 1;
      } else {
        t.vy += 0.1;
        t.y += t.vy;
        if (!S.L.tower && t.y + 8 >= FLOOR) {
          t.y = FLOOR - 8;
          t.vy = -3.2;
        }
        if (t.y > S.camY + VH + 40) t.dead = 1;
      }
      if (t.x < S.cam - 60 || t.x > S.cam + S.VW + 60) t.dead = 1;
      const box = { x: t.x - 6, y: t.y - 6, w: 12, h: 12 };
      if (!t.dead && hit(pb, box)) {
        if (S.MODE !== "car" && (S.megaT > 0 || (S.P.vy > 1 && S.P.y + S.P.h - box.y < 12))) {
          t.dead = 1;
          if (!S.megaT) {
            S.P.vy = -6.5;
            S.P.bnc = 10;
          }
          S.sfx("boing");
          emit(t.x, t.y, 10, ["#222", "#555", "#888"], 2, 0.15, 18);
        } else die("Reifen-Treffer!");
      }
    });
    S.TY = S.TY.filter((t) => !t.dead);
  }
  function drawTires() {
    S.TY.forEach((t) => {
      if (t.warn > 0) {
        const ex = t.side > 0 ? S.cam + S.VW - 10 : S.cam + 10;
        S.cx.fillStyle = `rgba(255,79,42,${0.35 + 0.45 * (S.fr % 8 < 4)})`;
        S.cx.beginPath();
        S.cx.arc(ex, t.y, 8, 0, 7);
        S.cx.fill();
        S.cx.fillStyle = "#ffd23f";
        S.cx.font = "bold 12px sans-serif";
        S.cx.textAlign = "center";
        S.cx.fillText("!", ex, t.y + 4);
        S.cx.textAlign = "left";
        return;
      }
      S.cx.save();
      S.cx.translate(t.x, t.y);
      S.cx.rotate(t.rot);
      S.cx.fillStyle = "#1b1b1f";
      S.cx.beginPath();
      S.cx.arc(0, 0, 8, 0, 7);
      S.cx.fill();
      S.cx.strokeStyle = "#3a3a44";
      S.cx.lineWidth = 1;
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        S.cx.beginPath();
        S.cx.moveTo(Math.cos(a) * 6, Math.sin(a) * 6);
        S.cx.lineTo(Math.cos(a) * 8, Math.sin(a) * 8);
        S.cx.stroke();
      }
      S.cx.fillStyle = "#8a8f99";
      S.cx.beginPath();
      S.cx.arc(0, 0, 3.5, 0, 7);
      S.cx.fill();
      S.cx.fillStyle = "#1b1b1f";
      S.cx.fillRect(-1, -1, 2, 2);
      S.cx.restore();
    });
  }
  function hitProj(pb) {
    pb = { x: pb.x + 1, y: pb.y + 1, w: pb.w - 2, h: pb.h - 2 };
    S.PR.forEach((p) => {
      if (p.warn > 0) return;
      const box =
        p.kind === "wurst" || p.kind === "loeffel" || p.kind === "nudelholz"
          ? { x: p.x - 6, y: p.y - 3, w: 12, h: 6 }
          : { x: p.x + 1, y: p.y + 1, w: p.w - 2, h: p.h - 2 };
      if (hit(pb, box))
        die(
          {
            wurst: "Wurst-Treffer!",
            kugel: "Bumm!",
            doener: "Döner-Treffer!",
            shock: "Erdbeben!",
            tomate: "Ketchup!",
            loeffel: "Löffel-Bonk!",
            nudelholz: "Platt gerollt!",
            rolle: "Platt gerollt!",
            topf: "Topf auf den Kopf!",
            pfanne: "PFANNE!",
            brett: "Brett vorm Kopf!",
            becher: "Becher-Bonk!",
            lasso: "Eingefangen!",
            lippenstift: "Lippenstift-Treffer!",
            puder: "Puder-Wolke!",
            parfum: "Parfüm-Attacke!",
            tasche: "Handtaschen-Hieb!",
            herz: "Totgeknuddelt!",
            feder: "Federleicht… tot.",
            funke: "Funkenflug!",
            banane: "Bananen-Bonk!",
            apfel: "Apfel-Bonk!",
          }[p.kind],
        );
    });
  }

  /* ---------- Spielschritt: Auto ---------- */
  function trackY(x) {
    for (const s of S.TRK) {
      if (x >= s[0][0] && x <= s[s.length - 1][0]) {
        for (let i = 0; i < s.length - 1; i++) {
          const a = s[i],
            b = s[i + 1];
          if (x >= a[0] && x <= b[0]) {
            if (b[0] === a[0]) return Math.min(a[1], b[1]);
            return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
          }
        }
      }
    }
    return null;
  }
  function stepCar() {
    S.fr++;
    const targ = S.keys.R ? 4.8 : S.keys.L ? 1 : 2.6;
    if (S.C.ground) S.C.vx += (targ - S.C.vx) * (targ < S.C.vx ? 0.05 : 0.035);
    S.C.boost = false;
    if (S.keys.J && S.C.ground && !S.C.jheld) {
      S.C.vy = Math.min(S.C.vy, 0) - 5;
      S.C.ground = false;
      S.sfx("jump");
      emit(S.C.x, S.C.y, 6, ["#e8d8b0", "#fff"], 1.5, 0.05, 16);
    }
    if (!S.C.ground && S.keys.J && S.C.nitro > 0 && S.C.air > 6 && (S.C.airNit || 0) < 52) {
      /* Nitro pro Sprung begrenzt: weiter springen ja, ans Ende fliegen nein */
      S.C.vx = Math.min(6.4, S.C.vx + 0.13);
      S.C.vy -= 0.25;
      S.C.nitro = Math.max(0, S.C.nitro - 1.6);
      S.C.airNit = (S.C.airNit || 0) + 1.6;
      S.C.boost = true;
      if (!S.C.wasBoost) S.sfx("nitro");
      emit(S.C.x - 18, S.C.y - 6, 2, ["#7ef9ff", "#ffffff", "#4fa8ff", "#ffd23f"], 1.2, 0, 16, 3);
      S.PT.push({
        x: S.C.x - 20,
        y: S.C.y - 6,
        vx: -S.C.vx * 0.6 - 2,
        vy: Math.random() - 0.5,
        g: 0,
        life: 12,
        max: 12,
        c: "#ff9a3c",
        s: 4,
      });
    }
    S.C.wasBoost = S.C.boost;
    S.C.jheld = S.keys.J;
    if (S.C.ground) S.C.airNit = 0;
    S.NB.forEach((b) => {
      if (!b.got && Math.abs(b.x - S.C.x) < 22 && Math.abs(b.y - (S.C.y - 12)) < 26) {
        b.got = true;
        S.C.nitro = Math.min(100, S.C.nitro + 55);
        S.sfx("powerup");
        emit(b.x, b.y, 14, ["#7ef9ff", "#4fa8ff", "#ffffff"], 2.5, 0.05, 24);
        float(b.x, b.y - 16, "NITRO!", "#7ef9ff", true);
      }
    });
    if (S.C.ground) {
      const nx = S.C.x + S.C.vx,
        gy = trackY(nx);
      if (gy === null) {
        S.C.ground = false;
        S.C.x = nx;
        S.C.air = 0;
      } else if (gy < S.C.y - 14) {
        die("Gegen die Wand!");
        return;
      } else {
        const nvy = gy - S.C.y;
        if (S.C.vy < -1 && nvy > S.C.vy + 1.4) {
          S.C.ground = false;
          S.C.x = nx;
          S.C.y += S.C.vy;
          S.C.air = 0;
        } else {
          S.C.vy = nvy;
          S.C.y = gy;
          S.C.x = nx;
          S.C.ang += (Math.atan2(nvy, S.C.vx) - S.C.ang) * 0.4;
        }
      }
    } else {
      S.C.air = (S.C.air || 0) + 1;
      S.C.vy += 0.32;
      S.C.x += S.C.vx;
      S.C.y += S.C.vy;
      S.C.ang += (Math.max(-0.6, Math.min(0.6, Math.atan2(S.C.vy, S.C.vx) * 0.6)) - S.C.ang) * 0.08;
      const gy = trackY(S.C.x);
      if (gy !== null && S.C.y >= gy) {
        if (S.C.y - S.C.vy <= gy + 12) {
          const hard = S.C.vy > 6;
          S.C.y = gy;
          S.C.ground = true;
          S.sfx("land");
          emit(S.C.x, gy, hard ? 14 : 7, ["#e8d8b0", "#ffffff", "#c8b890"], hard ? 2.5 : 1.5, 0.08, 20);
          if (hard) shake(4, 8);
          S.C.vy = 0;
        } else {
          die("Gegen die Wand!");
          return;
        }
      }
    }
    S.C.wheel += S.C.vx * 0.25;
    if (S.C.y > 300) {
      die("Abgestürzt!");
      return;
    }
    if (S.C.ground && S.C.vx > 3.5 && S.fr % 3 === 0)
      emit(S.C.x - 14, S.C.y - 2, 1, ["rgba(232,216,176,.8)"], 0.6, -0.02, 16, 3);
    AU.engine(S.C.vx, S.C.boost);
    const cb = { x: S.C.x - 15, y: S.C.y - 17, w: 30, h: 14 };
    S.SP.forEach((s) => {
      const y = trackY(s.x + s.w / 2) ?? FLOOR;
      if (hit(cb, { x: s.x + 2, y: y - 10, w: s.w - 4, h: 10 })) die("Platter Reifen!");
    });
    stepTires(cb);
    S.OB.forEach((o) => {
      const y = trackY(o.x + 7) ?? FLOOR;
      if (hit(cb, { x: o.x + 2, y: y - 14, w: 10, h: 14 })) die(o.kind === "fass" ? "Fass-Crash!" : "Kegel-Crash!");
    });
    S.FL.forEach((f) => {
      if (flameState(f) === 2) {
        const y = trackY(f.x + 8) ?? FLOOR,
          b = { x: f.x, y: y - f.len, w: 16, h: f.len };
        if (hit(cb, shrink(b, 2))) die("Gegrillt!");
      }
    });
    S.SW.forEach((w) => {
      const a = Math.sin((S.fr * 2 * Math.PI) / w.per + w.ph);
      w.x = w.cx + w.ax * a;
      w.y = w.cy + w.ay * a;
      const nx = Math.max(cb.x, Math.min(w.x, cb.x + cb.w)),
        ny = Math.max(cb.y, Math.min(w.y, cb.y + cb.h));
      if (Math.hypot(w.x - nx, w.y - ny) < w.r - 2) die("Zersägt!");
    });
    S.CPS.forEach((c) => {
      if (!c.on && S.C.x > c.x) {
        c.on = true;
        S.cpt = { x: c.x, y: 0 };
        S.sfx("ding");
        float(c.x, (trackY(c.x) ?? FLOOR) - 44, "Checkpoint!", "#7ef9ff");
        emit(c.x, (trackY(c.x) ?? FLOOR) - 30, 14, ["#ffd23f", "#7ef9ff", "#ff4f9a"], 2.5, 0.1, 30);
      }
    });
    if (S.C.x > S.L.finish) finish();
    S.cam += (clampCam(S.C.x - 130 + S.C.vx * 10) - S.cam) * 0.12;
  }

  /* ---------- Spielschritt: Teppich ---------- */
  function stepFly() {
    S.fr++;
    if (!S.BS) S.cam = Math.min(S.W - S.VW, S.cam + (S.L.scroll || 1.2) * 0.9);
    const dx = (S.keys.R ? 1 : 0) - (S.keys.L ? 1 : 0);
    S.P.vx += (dx * 2.2 - S.P.vx) * 0.25;
    S.P.x += S.P.vx + (S.BS ? 0 : (S.L.scroll || 1.2) * 0.9); /* am Ende treibt der Teppich von selbst zur Flagge */
    if (S.keys.J) S.P.vy = Math.max(-2.8, S.P.vy - 0.32);
    else S.P.vy = Math.min(S.L.sink || 2.4, S.P.vy + (S.L.sink ? 0.1 : 0.15));
    S.P.y += S.P.vy;
    if (S.P.y < 6) {
      S.P.y = 6;
      S.P.vy = 0;
    }
    S.P.tilt += (S.P.vy * 0.06 + S.P.vx * 0.03 - S.P.tilt) * 0.2;
    S.P.x = Math.max(S.cam + 2, Math.min(S.cam + S.VW - 36, S.P.x));
    if (S.fr % 3 === 0)
      S.PT.push({
        x: S.P.x + 2,
        y: S.P.y + 24,
        vx: -1,
        vy: (Math.random() - 0.5) * 0.4,
        g: 0,
        life: 18,
        max: 18,
        c: ["#ffd23f", "#ff4f9a", "#7ef9ff"][S.fr % 3],
        s: 2,
      });
    const pb = { x: S.P.x + 9, y: S.P.y + 5, w: 17, h: 17 }; /* großzügige Trefferbox */
    if (S.BS && S.BS.hp <= 0 && S.P.y + 30 > (S.L.sea || 216)) {
      S.P.y = (S.L.sea || 216) - 30;
      if (S.P.vy > 0) S.P.vy = 0;
    } else if (S.P.y + 24 > (S.L.sea || 216)) die("Platsch!"); /* Boss besiegt: Boden wird fest */
    if (S.bt > 0) S.bt--;
    if (S.btCd > 0) S.btCd--;
    if (S.keys.F && !S.P.fk && !S.P.baz && !S.bt && S.btN > 0) {
      S.btN--;
      S.bt = 90;
      S.btCd = 60;
      S.sfx("flip");
      float(S.P.x + 17, S.P.y - 8, "ZEITLUPE! (" + S.btN + " übrig)", "#7ef9ff", true);
      if (S.ui.arm) S.ui.arm(S.btN, "⏳");
    } /* von Hand: F, ↓ oder ⏳-Knopf */
    S.P.fk = S.keys.F;
    const tf = (S.bt > 0 ? 0.35 : 1) * (S.L.boss ? 1 : 0.8); /* Teppich-Level: Vögel 20 % langsamer */
    if (
      !S.bt &&
      !S.btCd &&
      S.btN > 0 &&
      S.BI.some(
        (b) =>
          b.act &&
          !b.dead &&
          ((b.kind === "d" && b.st === 2) || b.kind === "s") &&
          b.x > S.P.x - 10 &&
          Math.hypot(b.x - S.P.x - 17, b.y - S.P.y - 12) < 95,
      )
    ) {
      S.btN--;
      S.bt = 80;
      S.btCd = 150;
      S.sfx("flip");
      float(S.P.x + 17, S.P.y - 8, "ZEITLUPE! (" + S.btN + " übrig)", "#7ef9ff", true);
      if (S.ui.arm) S.ui.arm(S.btN, "⏳");
    }
    S.BI.forEach((b) => {
      if (b.dead) return;
      const ox = b.x,
        oy = b.y;
      if (!b.act && b.x < S.cam + S.VW + 30) {
        b.act = true;
        if (Math.random() < 0.5) S.sfx("bird");
      }
      if (!b.act) return;
      if (b.kind === "w") {
        b.x -= b.sp * EASE;
        b.y = b.y0 + Math.sin(S.fr * 0.05 + b.ph) * 24;
      } else if (b.kind === "s") {
        b.x -= b.sp * 1.8 * EASE;
      } else if (b.kind === "d") {
        if (b.st === 0) {
          b.x -= b.sp;
          b.y = b.y0 + Math.sin(S.fr * 0.08 + b.ph) * 6;
          if (b.x - S.P.x < 150) {
            b.st = 1;
            b.t = 22;
            S.sfx("caw");
          }
        } else if (b.st === 1) {
          b.x -= b.sp * 0.3;
          if (--b.t <= 0) {
            b.st = 2;
            const ddx = S.P.x + 17 - b.x,
              ddy = S.P.y + 12 - b.y,
              d = Math.hypot(ddx, ddy) || 1;
            const ds = S.L.boss ? 4.2 : 3.6;
            b.vx = (ddx / d) * ds;
            b.vy = (ddy / d) * ds;
          }
        } else {
          b.x += b.vx;
          b.y += b.vy;
        }
      } else if (b.kind === "h") {
        b.x -= b.sp * 0.5;
        b.y += (S.P.y + 6 - b.y) * 0.02;
      }
      if (tf < 1 && b.act) {
        b.x = ox + (b.x - ox) * tf;
        b.y = oy + (b.y - oy) * tf;
        if (b.kind === "w") b.ph -= 0.05 * (1 - tf);
      }
      if (hit(pb, S.BS ? { x: b.x - 6, y: b.y - 4, w: 12, h: 8 } : { x: b.x - 5, y: b.y - 3, w: 10, h: 6 }))
        die("Vogel-Attacke!");
      if (b.x < S.cam - 50 || b.y > 280 || b.y < -60) b.dead = true;
    });
    S.TW.forEach((t) => {
      const box = t.hang ? { x: t.x, y: 0, w: t.w, h: t.top } : { x: t.x, y: t.top, w: t.w, h: VH - t.top };
      if (hit(pb, shrink(box, 1))) die("Bonk!");
    });
    S.DR.forEach((d) => {
      if ((S.fr + d.ph) % d.every === 0 && d.x > S.cam - 20 && d.x < S.cam + S.VW + 60)
        proj({
          x: d.x - 9,
          y: -30,
          g: 0,
          w: 18,
          h: 14,
          kind: S.L.dropKind || "topf",
          gnd: "none",
          warn: 30,
          life: 300,
        });
    });
    stepProj();
    hitProj(pb);
    if (S.BS) stepBossCommon();
    S.CPS.forEach((c) => {
      if (!c.on && S.P.x > c.x) {
        c.on = true;
        S.cpt = { x: c.x, y: 90 };
        S.sfx("ding");
        float(S.P.x + 17, S.P.y - 10, "Checkpoint!", "#7ef9ff");
      }
    });
    if (!S.BS && S.cam >= S.W - S.VW - 1 && S.P.x > S.W - 70) finish();
    if (S.BS && S.BS.hp <= 0 && !S.BS.dead && S.D && hit(pb, { x: S.D.x - 6, y: S.D.y - 40, w: 32, h: 40 })) finish();
  }

  function finish() {
    if (S.fin) return;
    S.fin = 1;
    S.finT = 0;
    S.sfx("door");
    setTimeout(() => S.sfx("win"), 250);
    if (S.MODE === "car") AU.engineOff();
  }
  function stepFin() {
    S.finT++;
    if (S.finT % 6 === 0)
      emit(
        S.cam + 40 + Math.random() * 320,
        20 + Math.random() * 80,
        10,
        ["#ffd23f", "#ff4f9a", "#7ef9ff", "#7fd66b", "#ffffff"],
        2.5,
        0.08,
        45,
      );
    if (S.finT === 80) S.ui.won(S.deaths, S.pickles);
  }

  /* ---------- Zeichnen ---------- */
  S.SKY = null;
  function drawBG() {
    if (!S.SKY) {
      S.SKY = S.cx.createLinearGradient(0, 0, 0, VH);
      S.SKY.addColorStop(0, S.T.sky[0]);
      S.SKY.addColorStop(1, S.T.sky[1]);
    }
    S.cx.fillStyle = S.SKY;
    S.cx.fillRect(0, 0, S.VW, VH);
    if (S.T.deco !== "clouds") {
      S.cx.fillStyle = "#ffffff";
      S.STARS.forEach((s) => {
        S.cx.globalAlpha = 0.25 + 0.35 * Math.abs(Math.sin(S.fr * 0.02 + s.s * 9));
        S.cx.fillRect(s.x, s.y, 1.5, 1.5);
      });
      S.cx.globalAlpha = 1;
    }
    const cs = Math.round(S.cam * S.dpr) / S.dpr,
      far = -cs * 0.2,
      near = -cs * 0.45;
    S.cx.save();
    if (S.T.deco === "dunes") {
      S.cx.fillStyle = "#ffd23f";
      S.cx.globalAlpha = 0.9;
      S.cx.beginPath();
      S.cx.arc(300, 120, 34, 0, 7);
      S.cx.fill();
      S.cx.globalAlpha = 1;
      S.cx.fillStyle = S.T.sky[1];
      for (let k = 0; k < 4; k++) S.cx.fillRect(260, 112 + k * 9, 80, 3);
    }
    if (S.T.deco === "village") {
      S.cx.fillStyle = "#ffd23f";
      S.cx.globalAlpha = 0.85;
      S.cx.beginPath();
      S.cx.arc(Math.round(S.VW * 0.72), 150, 26, 0, 7);
      S.cx.fill();
      S.cx.globalAlpha = 0.25;
      S.cx.beginPath();
      S.cx.arc(Math.round(S.VW * 0.72), 150, 40, 0, 7);
      S.cx.fill();
      S.cx.globalAlpha = 1;
      S.cx.fillStyle = "#4a3a7a";
      for (let k = 0; k < 7; k++) {
        const hx = ((((k * 130 - cs * 0.08) % 910) + 910) % 910) - 130;
        S.cx.beginPath();
        S.cx.ellipse(Math.round(hx * S.dpr) / S.dpr, 175, 110, 34 + ((k * 23) % 20), 0, Math.PI, 0);
        S.cx.fill();
      }
    }
    if (S.T.deco === "city" || S.T.deco === "sea") {
      S.cx.fillStyle = "#ff4fa3";
      S.cx.globalAlpha = 0.35;
      S.cx.beginPath();
      S.cx.arc(200, 170, 70, Math.PI, 0);
      S.cx.fill();
      S.cx.globalAlpha = 1;
    }
    for (let layer = 0; layer < 2; layer++) {
      const off = layer ? near : far;
      S.cx.fillStyle = layer ? S.T.near : S.T.far;
      S.DECO.forEach((d, i) => {
        if (i % 2 !== layer) return;
        const span = Math.max(S.W, 800) * (layer ? 0.45 : 0.2) + S.VW + 200,
          x = Math.round((((((d.x * (layer ? 0.45 : 0.2) + off) % span) + span) % span) - 100) * S.dpr) / S.dpr,
          base = FLOOR + 10; /* auf Gerätepixel runden, sonst flimmert es */
        switch (S.T.deco) {
          case "hills":
            S.cx.beginPath();
            S.cx.arc(x, base, 40 + d.s * 50, Math.PI, 0);
            S.cx.fill();
            break;
          case "trees":
            S.cx.fillRect(x - 3, base - 40 - d.s * 20, 6, 50);
            S.cx.beginPath();
            S.cx.arc(x, base - 50 - d.s * 20, 16 + d.s * 10, 0, 7);
            S.cx.fill();
            break;
          case "city": {
            const h = 40 + d.s * 90,
              w = 24 + d.t * 20;
            S.cx.fillRect(x, base - h, w, h);
            if (layer) {
              S.cx.fillStyle = "rgba(126,249,255,.5)";
              for (let r = 0, wy = base - h + 6; wy < base - 10; r++, wy += 10)
                for (let c = 0, wx = x + 4; wx < x + w - 4; c++, wx += 8)
                  if ((c * 7 + r * 3 + i) % 5 < 2) S.cx.fillRect(wx, wy, 3, 4);
              /* Fenstermuster hängt am Haus, nicht an der Bildschirmposition */ S.cx.fillStyle = S.T.near;
            }
            break;
          }
          case "sea":
            if (layer) {
              S.cx.fillRect(x, base - 30, 30, 12);
              S.cx.fillRect(x + 12, base - 54, 3, 24);
              S.cx.beginPath();
              S.cx.moveTo(x + 15, base - 54);
              S.cx.lineTo(x + 32, base - 34);
              S.cx.lineTo(x + 15, base - 34);
              S.cx.fill();
            } else {
              S.cx.fillRect(x, base - 20 - d.s * 30, 50, 40);
            }
            break;
          case "dunes":
            S.cx.beginPath();
            S.cx.ellipse(x, base, 70 + d.s * 40, 26 + d.s * 26, 0, Math.PI, 0);
            S.cx.fill();
            if (layer && d.t > 0.6) {
              S.cx.fillRect(x, base - 60, 5, 40);
              S.cx.fillRect(x - 8, base - 50, 8, 4);
              S.cx.fillRect(x - 8, base - 58, 4, 10);
              S.cx.fillRect(x + 5, base - 46, 8, 4);
              S.cx.fillRect(x + 9, base - 54, 4, 10);
            }
            break;
          case "clouds":
            S.cx.globalAlpha = layer ? 0.9 : 0.6;
            S.cx.fillStyle = "#ffffff";
            const cy = 30 + d.t * 120;
            S.cx.beginPath();
            S.cx.arc(x, cy, 14 + d.s * 10, 0, 7);
            S.cx.arc(x + 18, cy - 6, 18 + d.s * 10, 0, 7);
            S.cx.arc(x + 36, cy, 14 + d.s * 8, 0, 7);
            S.cx.fill();
            S.cx.globalAlpha = 1;
            break;
          case "factory": {
            const h = 50 + d.s * 70;
            S.cx.fillRect(x, base - h, 40, h);
            S.cx.fillRect(x + 8, base - h - 30, 8, 30);
            if (layer) {
              S.cx.fillStyle = "rgba(200,200,220,.25)";
              const sy = base - h - 34 - ((S.fr * 0.5 + d.t * 60) % 60);
              S.cx.beginPath();
              S.cx.arc(x + 12 + Math.sin(sy * 0.1) * 4, sy, 6 + (base - h - 34 - sy) * 0.1, 0, 7);
              S.cx.fill();
              S.cx.fillStyle = "#ff9a3c";
              S.cx.fillRect(x + 6, base - h + 10, 6, 6);
              S.cx.fillRect(x + 24, base - h + 10, 6, 6);
              S.cx.fillStyle = S.T.near;
            }
            break;
          }
          case "village":
            if (layer) {
              /* vorne: Häuschen mit Giebeldach, warme Fenster, Zaun, Laterne */
              if (d.t < 0.55) {
                const w = 30 + Math.round(d.s * 14),
                  h = 22 + Math.round(d.s * 12),
                  by = base - 4;
                S.cx.fillRect(x, by - h, w, h);
                S.cx.beginPath();
                S.cx.moveTo(x - 4, by - h);
                S.cx.lineTo(x + w / 2, by - h - 16 - d.s * 6);
                S.cx.lineTo(x + w + 4, by - h);
                S.cx.fill();
                S.cx.fillStyle = "#ffcf6a";
                S.cx.fillRect(x + 5, by - h + 6, 6, 6);
                if (w > 36) S.cx.fillRect(x + w - 11, by - h + 6, 6, 6);
                S.cx.fillStyle = "#1a1030";
                S.cx.fillRect(x + Math.round(w / 2) - 3, by - 11, 6, 11);
                S.cx.fillStyle = S.T.near;
                for (let k = 1; k < 4; k++) S.cx.fillRect(x + w + k * 7, by - 9, 2, 9);
                S.cx.fillRect(x + w + 5, by - 7, 24, 2);
              } else if (d.t < 0.8) {
                S.cx.fillRect(x - 2, base - 46, 5, 46);
                S.cx.beginPath();
                S.cx.arc(x, base - 54, 14 + d.s * 6, 0, 7);
                S.cx.arc(x - 8, base - 44, 10, 0, 7);
                S.cx.arc(x + 9, base - 44, 10, 0, 7);
                S.cx.fill();
              } else {
                S.cx.fillRect(x, base - 50, 3, 50);
                S.cx.fillRect(x - 3, base - 52, 9, 4);
                S.cx.fillStyle = "rgba(255,207,106,.9)";
                S.cx.fillRect(x - 1, base - 48, 5, 4);
                S.cx.fillStyle = "rgba(255,207,106,.12)";
                S.cx.beginPath();
                S.cx.arc(x + 1, base - 46, 14, 0, 7);
                S.cx.fill();
                S.cx.fillStyle = S.T.near;
              }
            } else {
              /* hinten: Dorfsilhouette mit Kirchturm und Windrad */
              if (d.t < 0.25) {
                S.cx.fillRect(x, base - 70, 14, 70);
                S.cx.beginPath();
                S.cx.moveTo(x - 2, base - 70);
                S.cx.lineTo(x + 7, base - 96);
                S.cx.lineTo(x + 16, base - 70);
                S.cx.fill();
                S.cx.fillRect(x + 14, base - 40, 34, 40);
                S.cx.fillStyle = "#ffcf6a";
                S.cx.fillRect(x + 5, base - 60, 4, 6);
                S.cx.fillStyle = S.T.far;
              } else if (d.t < 0.4) {
                S.cx.fillRect(x - 1, base - 60, 3, 60);
                S.cx.save();
                S.cx.translate(x, base - 60);
                S.cx.rotate(S.fr * 0.01 + i);
                for (let k = 0; k < 3; k++) {
                  S.cx.rotate(2.094);
                  S.cx.fillRect(-1, 0, 2, 20);
                }
                S.cx.restore();
              } else {
                const w = 22 + d.s * 18,
                  h = 16 + d.s * 14;
                S.cx.fillRect(x, base - h, w, h);
                S.cx.beginPath();
                S.cx.moveTo(x - 3, base - h);
                S.cx.lineTo(x + w / 2, base - h - 12);
                S.cx.lineTo(x + w + 3, base - h);
                S.cx.fill();
                if (i % 3 === 0) {
                  S.cx.fillStyle = "rgba(255,207,106,.6)";
                  S.cx.fillRect(x + 4, base - h + 4, 4, 4);
                  S.cx.fillStyle = S.T.far;
                }
              }
            }
            break;
          case "fire":
            S.cx.globalAlpha = 0.25 + 0.15 * Math.sin(S.fr * 0.1 + i);
            S.cx.fillStyle = layer ? "#ff4f2a" : "#7a1a0a";
            S.cx.beginPath();
            S.cx.moveTo(x - 12, base);
            S.cx.quadraticCurveTo(x, base - 40 - d.s * 50 - Math.sin(S.fr * 0.08 + i) * 10, x + 12, base);
            S.cx.fill();
            S.cx.globalAlpha = 1;
            break;
        }
      });
    }
    S.cx.restore();
  }
  function drawPickles() {
    S.PK.forEach((k) => {
      if (k.got) return;
      const y = k.y + Math.sin(S.fr * 0.08 + k.x) * 2;
      S.cx.save();
      S.cx.translate(k.x, y);
      S.cx.rotate(0.35);
      S.cx.fillStyle = "rgba(127,214,107,.25)";
      S.cx.beginPath();
      S.cx.arc(0, 0, 10 + Math.sin(S.fr * 0.15) * 1.5, 0, 7);
      S.cx.fill();
      S.cx.fillStyle = "#3f8a2f";
      S.cx.beginPath();
      S.cx.ellipse(0, 0, 4.5, 8, 0, 0, 7);
      S.cx.fill();
      S.cx.fillStyle = "#6fbf4a";
      S.cx.beginPath();
      S.cx.ellipse(-1, -1, 3, 6.5, 0, 0, 7);
      S.cx.fill();
      S.cx.fillStyle = "#2a5f20";
      S.cx.fillRect(-1, -5, 1, 1);
      S.cx.fillRect(1, -1, 1, 1);
      S.cx.fillRect(-1, 3, 1, 1);
      S.cx.fillStyle = "rgba(255,255,255,.6)";
      S.cx.fillRect(-2, -5, 1, 4);
      S.cx.restore();
    });
  }
  function drawTramps() {
    S.TRA.forEach((t) => {
      const q = t.sq > 0 ? Math.sin((t.sq / 12) * Math.PI) * 4 : 0,
        x = t.x - 13,
        y = t.y;
      S.cx.fillStyle = "#7ef9ff";
      S.cx.fillRect(x + 2, y - 7 + q, 2, 7 - q);
      S.cx.fillRect(x + 22, y - 7 + q, 2, 7 - q);
      S.cx.fillRect(x + 12, y - 6 + q, 2, 6 - q);
      S.cx.fillStyle = "#1a0b2e";
      S.cx.fillRect(x, y - 9 + q, 26, 3);
      S.cx.fillStyle = S.fr % 20 < 10 ? "#ff4f9a" : "#ffffff";
      S.cx.fillRect(x + 1, y - 10 + q, 24, 2);
    });
  }
  function drawGround() {
    S.F.forEach((f) => {
      if (f.x + f.w < S.cam - 10 || f.x > S.cam + S.VW + 10) return;
      S.cx.fillStyle = f.t === -1 ? "#c77dff" : S.T.ground;
      S.cx.fillRect(f.x, f.y, f.w, f.h);
      S.cx.fillStyle = "rgba(0,0,0,.12)";
      if (f.h > 20)
        for (let x = f.x + 6; x < f.x + f.w - 4; x += 18) S.cx.fillRect(x, f.y + 12 + (((x / 18) | 0) % 2) * 14, 8, 4);
      S.cx.fillStyle = S.T.edge;
      if (f.roof) S.cx.fillRect(f.x, f.y + f.h - 4, f.w, 4);
      else S.cx.fillRect(f.x, f.y, f.w, 4);
      if (f.t === -1 && f.st) {
        S.cx.fillStyle = "rgba(255,255,255,.5)";
        S.cx.fillRect(f.x + (S.fr % 4), f.y, f.w - 3, 2);
      }
    });
  }
  function drawNitroBottles() {
    S.NB.forEach((b) => {
      if (b.got || b.x < S.cam - 20 || b.x > S.cam + S.VW + 20) return;
      const y = b.y + Math.sin(S.fr * 0.1 + b.x) * 2;
      S.cx.fillStyle = `rgba(126,249,255,${0.18 + 0.1 * Math.sin(S.fr * 0.2)})`;
      S.cx.beginPath();
      S.cx.arc(b.x, y, 12, 0, 7);
      S.cx.fill();
      S.cx.fillStyle = "#1a5fd0";
      S.cx.fillRect(b.x - 5, y - 7, 10, 15);
      S.cx.fillStyle = "#4fa8ff";
      S.cx.fillRect(b.x - 4, y - 6, 3, 13);
      S.cx.fillStyle = "#cfd6e0";
      S.cx.fillRect(b.x - 2, y - 11, 4, 4);
      S.cx.fillStyle = "#ff4f2a";
      S.cx.fillRect(b.x - 3, y - 12, 6, 2);
      S.cx.fillStyle = "#ffffff";
      S.cx.font = "bold 7px Nunito, sans-serif";
      S.cx.textAlign = "center";
      S.cx.fillText("N", b.x + 1, y + 4);
      S.cx.textAlign = "left";
    });
  }
  function drawTrack() {
    S.TRK.forEach((s) => {
      S.cx.fillStyle = S.T.ground;
      S.cx.beginPath();
      S.cx.moveTo(s[0][0], 260);
      s.forEach((p) => S.cx.lineTo(p[0], p[1]));
      S.cx.lineTo(s[s.length - 1][0], 260);
      S.cx.closePath();
      S.cx.fill();
      S.cx.strokeStyle = S.T.edge;
      S.cx.lineWidth = 4;
      S.cx.beginPath();
      s.forEach((p, i) => (i ? S.cx.lineTo(p[0], p[1] + 2) : S.cx.moveTo(p[0], p[1] + 2)));
      S.cx.stroke();
      S.cx.strokeStyle = "rgba(255,255,255,.35)";
      S.cx.lineWidth = 1;
      S.cx.setLineDash([8, 10]);
      S.cx.beginPath();
      s.forEach((p, i) => (i ? S.cx.lineTo(p[0], p[1] + 12) : S.cx.moveTo(p[0], p[1] + 12)));
      S.cx.stroke();
      S.cx.setLineDash([]);
      for (let i = 0; i < s.length - 1; i++) {
        const a = s[i],
          b = s[i + 1];
        if (b[1] < a[1] - 10 && b[0] > a[0]) {
          /* Schanze */ S.cx.fillStyle = "#ffd23f";
          for (let k = 0; k < 3; k++) {
            const t = (k + 0.5) / 3,
              x = a[0] + (b[0] - a[0]) * t,
              y = a[1] + (b[1] - a[1]) * t;
            S.cx.beginPath();
            S.cx.moveTo(x - 4, y + 12);
            S.cx.lineTo(x + 2, y + 7);
            S.cx.lineTo(x - 4, y + 2);
            S.cx.fill();
          }
        }
      }
    });
    S.OB.forEach((o) => {
      const y = trackY(o.x + 7) ?? FLOOR;
      if (o.kind === "fass") {
        S.cx.fillStyle = "#c0392b";
        S.cx.fillRect(o.x, y - 16, 14, 16);
        S.cx.fillStyle = "#ffd23f";
        S.cx.fillRect(o.x, y - 12, 14, 2);
        S.cx.fillRect(o.x, y - 6, 14, 2);
        S.cx.fillStyle = "#1a0b2e";
        S.cx.font = "bold 7px sans-serif";
        S.cx.fillText("☠", o.x + 3, y - 7);
      } else {
        S.cx.fillStyle = "#ff7a1a";
        S.cx.beginPath();
        S.cx.moveTo(o.x, y);
        S.cx.lineTo(o.x + 7, y - 16);
        S.cx.lineTo(o.x + 14, y);
        S.cx.fill();
        S.cx.fillStyle = "#fff";
        S.cx.fillRect(o.x + 4, y - 9, 6, 3);
      }
    });
    if (S.L.finish) {
      const fy = trackY(S.L.finish) ?? FLOOR;
      drawFlag(S.L.finish, fy);
    }
  }
  function drawFlag(x, y) {
    S.cx.fillStyle = "#fff";
    S.cx.fillRect(x, y - 60, 3, 60);
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < 5; c++) {
        S.cx.fillStyle = (r + c) % 2 ? "#1a0b2e" : "#ffffff";
        S.cx.fillRect(x + 3 + c * 5, y - 60 + r * 5 + Math.sin(S.fr * 0.15 + c) * 1.5, 5, 5);
      }
  }
  function drawSpikes() {
    S.SP.forEach((s) => {
      if (s.h <= 0) return;
      const y0 = S.MODE === "car" ? (trackY(s.x + s.w / 2) ?? FLOOR) : s.y;
      S.cx.fillStyle = "#e8e8ff";
      for (let x = s.x; x < s.x + s.w - 1; x += 8) {
        S.cx.beginPath();
        S.cx.moveTo(x, y0);
        S.cx.lineTo(x + 4, y0 - s.h);
        S.cx.lineTo(x + 8, y0);
        S.cx.fill();
      }
      S.cx.fillStyle = "rgba(255,79,154,.6)";
      for (let x = s.x; x < s.x + s.w - 1; x += 8) S.cx.fillRect(x + 3, y0 - s.h, 2, 2);
    });
  }
  function drawThings() {
    if (S.L.water) {
      S.cx.fillStyle = "#1f6fd1";
      S.cx.fillRect(S.cam, FLOOR + 4, S.VW, 40);
      S.cx.fillStyle = "#7ef9ff";
      for (let x = Math.floor(S.cam / 20) * 20 - 20; x < S.cam + S.VW + 20; x += 20) {
        const o = (S.fr * 0.8) % 20;
        S.cx.beginPath();
        S.cx.arc(x + o, FLOOR + 6, 6, Math.PI, 0);
        S.cx.fill();
      }
    }
    /* Bäume */
    S.TRS.forEach((tr) => {
      const x = tr.x;
      S.cx.fillStyle = "#6b3e1f";
      S.cx.fillRect(x - 6, 130, 12, 70);
      S.cx.fillRect(x - 14, 150, 10, 4);
      S.cx.fillStyle = "#2e8b3d";
      S.cx.beginPath();
      S.cx.arc(x, 118, 34, 0, 7);
      S.cx.arc(x - 22, 128, 20, 0, 7);
      S.cx.arc(x + 22, 128, 20, 0, 7);
      S.cx.fill();
      S.cx.fillStyle = "#3fae4f";
      S.cx.beginPath();
      S.cx.arc(x - 8, 108, 18, 0, 7);
      S.cx.fill();
      tr.apples.forEach((a) => {
        if (a.st === 4 || a.st === 5) return;
        S.cx.fillStyle = a.st === 1 ? (S.fr % 6 < 3 ? "#ff6a6a" : "#e8323c") : "#e8323c";
        S.cx.beginPath();
        S.cx.arc(a.x, a.y, 5, 0, 7);
        S.cx.fill();
        S.cx.fillStyle = "#ffb0b0";
        S.cx.fillRect(a.x - 3, a.y - 3, 2, 2);
        S.cx.fillStyle = "#4a2a10";
        S.cx.fillRect(a.x - 0.5, a.y - 8, 1, 3);
        if (a.st === 2 && S.L.shadows !== false) {
          S.cx.fillStyle = "rgba(0,0,0,.3)";
          const s = Math.max(2, 7 - (FLOOR - a.y) / 20);
          S.cx.beginPath();
          S.cx.ellipse(a.x, FLOOR + 1, s, 2, 0, 0, 7);
          S.cx.fill();
        }
      });
    });
    S.SW.forEach((w) => {
      S.cx.save();
      S.cx.translate(w.x, w.y);
      if (w.kind === "fish") {
        const up = Math.cos((S.fr * 2 * Math.PI) / w.per + w.ph) < 0;
        S.cx.scale(1, up ? 1 : -1);
        S.cx.fillStyle = "#ff9a3c";
        S.cx.beginPath();
        S.cx.ellipse(0, 0, 7, w.r, 0, 0, 7);
        S.cx.fill();
        S.cx.beginPath();
        S.cx.moveTo(-6, w.r - 2);
        S.cx.lineTo(0, w.r - 6);
        S.cx.lineTo(6, w.r - 2);
        S.cx.lineTo(0, w.r + 6);
        S.cx.fill();
        S.cx.fillStyle = "#fff";
        S.cx.fillRect(-4, -5, 3, 3);
        S.cx.fillRect(1, -5, 3, 3);
        S.cx.fillStyle = "#1a0b2e";
        S.cx.fillRect(-3, -4, 1, 2);
        S.cx.fillRect(2, -4, 1, 2);
      } else {
        S.cx.rotate(S.fr * 0.25);
        S.cx.fillStyle = "#cfd6e6";
        S.cx.beginPath();
        for (let k = 0; k < 16; k++) {
          const a = (k * Math.PI) / 8,
            rr = k % 2 ? w.r - 3 : w.r + 1;
          S.cx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        S.cx.fill();
        S.cx.fillStyle = "#6b6f80";
        S.cx.beginPath();
        S.cx.arc(0, 0, w.r * 0.35, 0, 7);
        S.cx.fill();
        S.cx.fillStyle = "#ff4f2a";
        S.cx.fillRect(-1, -w.r * 0.35, 2, 3);
      }
      S.cx.restore();
    });
    S.BD.forEach((b) => {
      S.cx.fillStyle = "#ffd23f";
      S.cx.beginPath();
      S.cx.ellipse(b.x + b.w / 2, b.y + 4, b.w / 2, 4, 0, 0, 7);
      S.cx.fill();
      S.cx.fillStyle = "#ff4f9a";
      S.cx.fillRect(b.x + 6, b.y + 3, b.w - 12, 2);
      if (b.go && b.x < b.x2) {
        S.cx.fillStyle = "#fff";
        S.cx.fillRect(b.x - 6 - (S.fr % 4), b.y + 4, 4, 2);
      }
    });
    S.TK.forEach((t) => drawTank(t.x, t.y, t.w, t.face, 0, S.fr));
    S.MP.forEach((m) => {
      if (m.gone) {
        if (m.gone > 60 && m.crumble) {
          S.cx.fillStyle = "#e8323c";
          for (let k = 0; k < 6; k++)
            S.cx.fillRect(
              m.x + 12 + Math.cos(k) * (80 - m.gone) * 0.8,
              m.y + 6 + Math.sin(k * 2) * (80 - m.gone) * 0.5,
              4,
              4,
            );
        }
        return;
      }
      if (!m.crumble) {
        S.cx.fillStyle = "#c77dff";
        S.cx.fillRect(m.x, m.y, m.w, m.h);
        S.cx.fillStyle = S.T.edge;
        S.cx.fillRect(m.x, m.y, m.w, 3);
        S.cx.fillStyle = "rgba(0,0,0,.2)";
        S.cx.fillRect(m.x + 2, m.y + m.h - 2, m.w - 4, 2);
        return;
      }
      const sq = m.st > 22 ? 1 + (m.st - 22) / 20 : 1;
      S.cx.fillStyle = "#e8323c";
      S.cx.beginPath();
      S.cx.ellipse(m.x + m.w / 2, m.y + 9, (m.w / 2) * sq, 11 / sq, 0, 0, 7);
      S.cx.fill();
      S.cx.fillStyle = "#ff8a8a";
      S.cx.fillRect(m.x + 5, m.y + 4, 4, 3);
      S.cx.fillStyle = "#2e8b3d";
      S.cx.beginPath();
      S.cx.moveTo(m.x + m.w / 2 - 8, m.y);
      S.cx.lineTo(m.x + m.w / 2, m.y + 5);
      S.cx.lineTo(m.x + m.w / 2 + 8, m.y);
      S.cx.lineTo(m.x + m.w / 2, m.y - 3);
      S.cx.fill();
      S.cx.fillStyle = "#1a0b2e";
      S.cx.fillRect(m.x + 7, m.y + 9, 2, 3);
      S.cx.fillRect(m.x + m.w - 9, m.y + 9, 2, 3);
    });
    S.FL.forEach((f) => {
      const st = flameState(f),
        y0 = S.MODE === "car" ? (trackY(f.x + 8) ?? FLOOR) : f.y;
      if (f.dir === "up") {
        S.cx.fillStyle = st === 1 ? "#ff4f2a" : "#5a5a7a";
        S.cx.fillRect(f.x, y0 - 6, 16, 6);
        if (st === 1) {
          S.cx.fillStyle = "rgba(255,79,42,.35)";
          S.cx.fillRect(f.x - 2, y0 - 10, 20, 4);
        }
      } else if (f.dir === "down") {
        S.cx.fillStyle = st === 1 ? "#ff4f2a" : "#5a5a7a";
        S.cx.fillRect(f.x, y0 - 6, 16, 6);
      } else {
        S.cx.fillStyle = "#5a5a7a";
        S.cx.fillRect(f.x, y0 - 30, 14, 30);
        S.cx.fillStyle = st === 1 ? "#ff4f2a" : "#3a3a5a";
        S.cx.fillRect(f.x - 4, y0 - 21, 6, 10);
      }
      if (st !== 2) return;
      const b = f.dir === "up" ? { x: f.x, y: y0 - f.len, w: 16, h: f.len } : flameBox(f);
      for (let k = 0; k < 16; k++) {
        const r = Math.random();
        S.cx.fillStyle = ["#ffd23f", "#ff9a3c", "#ff4f2a", "#fff3b0"][k % 4];
        if (f.dir === "up") {
          const yy = y0 - 6 - r * b.h,
            ww = 16 * (1 - r * 0.6);
          S.cx.fillRect(f.x + 8 - ww / 2 + (Math.random() - 0.5) * 4, yy, ww, 6);
        } else if (f.dir === "down") {
          const yy = y0 + r * b.h,
            ww = 16 * (1 - r * 0.6);
          S.cx.fillRect(f.x + 8 - ww / 2 + (Math.random() - 0.5) * 4, yy, ww, 6);
        } else {
          const xx = f.x - 4 - r * b.w,
            hh = 12 * (1 - r * 0.5);
          S.cx.fillRect(xx, y0 - 16 - hh / 2 + (Math.random() - 0.5) * 3, 7, hh);
        }
      }
      if (S.fr % 2 === 0)
        S.PT.push({
          x: b.x + Math.random() * b.w,
          y: b.y + Math.random() * 8,
          vx: 0,
          vy: -1,
          g: -0.02,
          life: 16,
          max: 16,
          c: "rgba(255,200,80,.7)",
          s: 2,
        });
    });
    S.TH.forEach((t) => drawWilli(t.x, t.y, t.arm, 1));
    S.FO.forEach((o) => {
      if (o.dead > 20) return;
      const y = o.kind === "biene" ? o.yy : o.y - o.h;
      drawFoe(o, y);
    });
    (S.L.rspikes || []).forEach(([a, b]) => {
      S.cx.fillStyle = "#e8e8ff";
      for (let x = a; x < b - 1; x += 8) {
        S.cx.beginPath();
        S.cx.moveTo(x, 40);
        S.cx.lineTo(x + 4, 50);
        S.cx.lineTo(x + 8, 40);
        S.cx.fill();
      }
    });
    const pad = (a, b, up) => {
      S.cx.fillStyle = (up ? S.gs > 0 : S.gs < 0) ? "#7ef9ff" : "#3a6a7a";
      const y = up ? FLOOR : 40;
      S.cx.fillRect(a, up ? y - 3 : y, b - a, 3);
      S.cx.beginPath();
      if (up) {
        S.cx.moveTo(a + 2, y - 6);
        S.cx.lineTo((a + b) / 2, y - 16 - Math.sin(S.fr * 0.15) * 2);
        S.cx.lineTo(b - 2, y - 6);
      } else {
        S.cx.moveTo(a + 2, y + 6);
        S.cx.lineTo((a + b) / 2, y + 16 + Math.sin(S.fr * 0.15) * 2);
        S.cx.lineTo(b - 2, y + 6);
      }
      S.cx.fill();
    };
    if (S.L.gpad) pad(S.L.gpad[0], S.L.gpad[1], 1);
    (S.L.gpads || []).forEach(([a, b]) => pad(a, b, 1));
    (S.L.rpads || []).forEach(([a, b]) => pad(a, b, 0));
    if (S.L.ceil) {
      S.cx.fillStyle = "#3a2a5a";
      S.cx.fillRect(S.cam, 0, S.VW, S.L.ceil - 14);
      S.cx.fillStyle = "#e8e8ff";
      for (let x = Math.floor(S.cam / 10) * 10; x < S.cam + S.VW; x += 10) {
        S.cx.beginPath();
        S.cx.moveTo(x, S.L.ceil - 14);
        S.cx.lineTo(x + 5, S.L.ceil - 2);
        S.cx.lineTo(x + 10, S.L.ceil - 14);
        S.cx.fill();
      }
    }
    S.CR.forEach((c) => {
      S.cx.fillStyle = "#7ef9ff";
      S.cx.fillRect(c.x, c.y, c.w, c.h);
      S.cx.fillStyle = "#1a0b2e";
      S.cx.fillRect(c.x + 8, c.y + 8, 6, 4);
      S.cx.fillRect(c.x + c.w - 14, c.y + 8, 6, 4);
      S.cx.fillRect(c.x + 10, c.y + 17, c.w - 20, 3);
    });
    S.CPS.forEach((c) => {
      S.cx.fillStyle = "#cfd6e6";
      S.cx.fillRect(c.x, c.y - 40, 2, 40);
      S.cx.fillStyle = c.on ? "#7fd66b" : "#ff4f9a";
      S.cx.beginPath();
      S.cx.moveTo(c.x + 2, c.y - 40);
      S.cx.lineTo(c.x + 18 + Math.sin(S.fr * 0.2) * 2, c.y - 34);
      S.cx.lineTo(c.x + 2, c.y - 28);
      S.cx.fill();
      if (c.on) {
        S.cx.fillStyle = "#fff";
        S.cx.font = "bold 7px sans-serif";
        S.cx.fillText("✓", c.x + 4, c.y - 31);
      }
    });
    /* Teppich-Welt */
    if (S.MODE === "fly") {
      S.cx.fillStyle = S.L.seaColor || "#1f6fd1";
      S.cx.fillRect(S.cam, S.L.sea || 216, S.VW, 40);
      S.cx.fillStyle = "#7ef9ff";
      for (let x = Math.floor(S.cam / 24) * 24 - 24; x < S.cam + S.VW + 24; x += 24) {
        const o = (S.fr * 0.6) % 24;
        S.cx.beginPath();
        S.cx.arc(x + o, (S.L.sea || 216) + 2, 7, Math.PI, 0);
        S.cx.fill();
      }
      if (S.BS && S.BS.hp <= 0) {
        const sy = (S.L.sea || 216) - 6;
        S.cx.fillStyle = "#4fae5a";
        S.cx.fillRect(S.cam, sy, S.VW, 46);
        S.cx.fillStyle = "#ffd23f";
        S.cx.fillRect(S.cam, sy, S.VW, 3);
      } /* Boss besiegt: Wasser wird zu festem Boden */
      S.TW.forEach((t) => {
        if (t.x + t.w < S.cam - 10 || t.x > S.cam + S.VW + 10) return;
        S.cx.fillStyle = S.T.ground;
        if (t.hang) {
          S.cx.fillRect(t.x, 0, t.w, t.top);
          S.cx.fillStyle = S.T.edge;
          S.cx.fillRect(t.x, t.top - 4, t.w, 4);
          S.cx.fillStyle = "#e8e8ff";
          for (let x = t.x; x < t.x + t.w - 1; x += 8) {
            S.cx.beginPath();
            S.cx.moveTo(x, t.top);
            S.cx.lineTo(x + 4, t.top + 7);
            S.cx.lineTo(x + 8, t.top);
            S.cx.fill();
          }
        } else {
          S.cx.fillRect(t.x, t.top, t.w, VH - t.top);
          S.cx.fillStyle = S.T.edge;
          S.cx.fillRect(t.x - 3, t.top, t.w + 6, 5);
          S.cx.fillStyle = "rgba(0,0,0,.2)";
          for (let y = t.top + 12; y < VH; y += 14) S.cx.fillRect(t.x + 4, y, t.w - 8, 4);
        }
      });
      S.BI.forEach((b) => {
        if (!b.act || b.dead) return;
        drawBird(b);
      });
      if (!S.BS) {
        drawFlag(S.W - 40, S.L.sea || 216);
      }
    }
  }
  function drawBird(b) {
    const flap = Math.sin(S.fr * 0.4 + b.ph) > 0,
      warn = b.kind === "d" && b.st === 1;
    S.cx.save();
    S.cx.translate(b.x, b.y);
    if (b.kind === "d" && b.st === 2) S.cx.rotate(Math.atan2(b.vy, b.vx) + Math.PI);
    S.cx.fillStyle = warn
      ? S.fr % 4 < 2
        ? "#ff4f2a"
        : "#ffd23f"
      : b.kind === "d"
        ? "#3a2a5a"
        : b.kind === "s"
          ? "#ff4f9a"
          : b.kind === "h"
            ? "#7a5a3a"
            : "#e8e8ff";
    S.cx.beginPath();
    S.cx.ellipse(0, 0, 9, 5, 0, 0, 7);
    S.cx.fill();
    S.cx.beginPath();
    S.cx.moveTo(-2, -1);
    S.cx.lineTo(4, flap ? -10 : 6);
    S.cx.lineTo(7, -1);
    S.cx.fill();
    S.cx.fillStyle = "#ffd23f";
    S.cx.beginPath();
    S.cx.moveTo(-9, -1);
    S.cx.lineTo(-14, 1);
    S.cx.lineTo(-9, 2);
    S.cx.fill();
    S.cx.fillStyle = "#fff";
    S.cx.fillRect(-7, -3, 3, 3);
    S.cx.fillStyle = "#1a0b2e";
    S.cx.fillRect(-7, -2, 1.5, 2);
    if (b.kind === "d") {
      S.cx.fillStyle = "#1a0b2e";
      S.cx.fillRect(-8, -5, 5, 1.5);
    }
    S.cx.restore();
  }
  function drawFoe(o, y) {
    const x = o.x,
      sq = o.dead ? Math.max(0.15, 1 - o.dead / 10) : 1;
    S.cx.save();
    S.cx.translate(x + o.w / 2, y + o.h);
    S.cx.scale(o.dead ? 1 + o.dead / 20 : 1, sq);
    S.cx.translate(-x - o.w / 2, -y - o.h);
    if (o.kind === "zwiebel" || o.kind === "knoblauch") {
      const kn = o.kind === "knoblauch",
        w = Math.sin(S.fr * 0.3 + o.ph) * 1.5;
      S.cx.fillStyle = kn ? "#f7f1e3" : "#e9d7ff";
      S.cx.beginPath();
      S.cx.ellipse(x + 9, y + 11, 9, 8, 0, 0, 7);
      S.cx.fill();
      S.cx.fillStyle = kn ? "#e6d6b4" : "#c77dff";
      S.cx.beginPath();
      S.cx.moveTo(x + 4, y + 5);
      S.cx.quadraticCurveTo(x + 9, y - 6, x + 14, y + 5);
      S.cx.fill();
      S.cx.fillStyle = kn ? "#cfe3a0" : "#7fd66b";
      S.cx.fillRect(x + 8, y - 6, 2, 6);
      if (kn) {
        S.cx.strokeStyle = "rgba(170,140,100,.55)";
        S.cx.beginPath();
        S.cx.moveTo(x + 4, y + 6);
        S.cx.quadraticCurveTo(x + 2, y + 14, x + 6, y + 18);
        S.cx.moveTo(x + 14, y + 6);
        S.cx.quadraticCurveTo(x + 16, y + 14, x + 12, y + 18);
        S.cx.stroke();
      }
      S.cx.strokeStyle = kn ? "rgba(170,140,100,.6)" : "rgba(160,100,220,.6)";
      S.cx.beginPath();
      S.cx.moveTo(x + 9, y + 3);
      S.cx.lineTo(x + 9, y + 18);
      S.cx.stroke();
      S.cx.fillStyle = "#fff";
      S.cx.fillRect(x + (o.dir < 0 ? 3 : 8), y + 8, 4, 4);
      S.cx.fillRect(x + (o.dir < 0 ? 9 : 13), y + 8, 3, 4);
      S.cx.fillStyle = "#1a0b2e";
      S.cx.fillRect(x + (o.dir < 0 ? 3 : 10), y + 9, 2, 3);
      S.cx.fillRect(x + (o.dir < 0 ? 9 : 14), y + 9, 2, 3);
      S.cx.fillStyle = "#7ef9ff";
      S.cx.fillRect(x + (o.dir < 0 ? 4 : 11), y + 13 + (S.fr % 20) / 5, 1, 2);
      S.cx.fillStyle = "#8a5a2a";
      S.cx.fillRect(x + 4 + w, y + 18, 3, 2);
      S.cx.fillRect(x + 11 - w, y + 18, 3, 2);
    } else if (o.kind === "igel") {
      S.cx.fillStyle = "#5a3a2a";
      S.cx.beginPath();
      for (let k = 0; k <= 8; k++) {
        const a = Math.PI + (k * Math.PI) / 8,
          r = k % 2 ? 6 : 12;
        S.cx.lineTo(x + 9 + Math.cos(a) * r, y + 16 + Math.sin(a) * r);
      }
      S.cx.fill();
      S.cx.fillStyle = "#e8e8ff";
      for (let k = 1; k < 8; k += 2) {
        const a = Math.PI + (k * Math.PI) / 8;
        S.cx.fillRect(x + 9 + Math.cos(a) * 11 - 1, y + 16 + Math.sin(a) * 11 - 1, 2, 2);
      }
      S.cx.fillStyle = "#d9a070";
      S.cx.beginPath();
      S.cx.ellipse(x + (o.dir < 0 ? 3 : 15), y + 14, 5, 4, 0, 0, 7);
      S.cx.fill();
      S.cx.fillStyle = "#1a0b2e";
      S.cx.fillRect(x + (o.dir < 0 ? 0 : 17), y + 13, 2, 2);
      S.cx.fillRect(x + (o.dir < 0 ? 3 : 14), y + 11, 2, 2);
    } else if (o.kind === "tomatino") {
      const b = Math.abs(Math.sin(S.fr * 0.25 + o.ph)) * 2; /* kleine laufende Tomate */
      S.cx.fillStyle = "#e8323c";
      S.cx.beginPath();
      S.cx.ellipse(x + 7, y + 8 - b, 7, 6, 0, 0, 7);
      S.cx.fill();
      S.cx.fillStyle = "#ff8a8a";
      S.cx.fillRect(x + 3, y + 4 - b, 3, 2);
      S.cx.fillStyle = "#3fae4f";
      S.cx.fillRect(x + 5, y + 1 - b, 5, 2);
      S.cx.fillRect(x + 7, y - 1 - b, 1, 2);
      S.cx.fillStyle = "#fff";
      S.cx.fillRect(x + (o.dir < 0 ? 2 : 7), y + 6 - b, 3, 3);
      S.cx.fillStyle = "#1a0b2e";
      S.cx.fillRect(x + (o.dir < 0 ? 2 : 8), y + 7 - b, 2, 2);
      S.cx.fillStyle = "#8a1a1a";
      S.cx.fillRect(x + 2 + (S.fr % 10 < 5 ? 0 : 2), y + 13, 3, 1);
      S.cx.fillRect(x + 8 + (S.fr % 10 < 5 ? 2 : 0), y + 13, 3, 1);
    } else if (o.kind === "biene") {
      S.cx.fillStyle = "#ffd23f";
      S.cx.beginPath();
      S.cx.ellipse(x + 8, y + 8, 8, 6, 0, 0, 7);
      S.cx.fill();
      S.cx.fillStyle = "#1a0b2e";
      S.cx.fillRect(x + 6, y + 2, 2, 12);
      S.cx.fillRect(x + 10, y + 2, 2, 12);
      S.cx.fillStyle = "rgba(255,255,255,.7)";
      S.cx.beginPath();
      S.cx.ellipse(x + 6, y + (S.fr % 4 < 2 ? 0 : 2), 4, 3, 0, 0, 7);
      S.cx.ellipse(x + 11, y + (S.fr % 4 < 2 ? 0 : 2), 4, 3, 0, 0, 7);
      S.cx.fill();
      S.cx.fillStyle = "#1a0b2e";
      S.cx.fillRect(x + (o.dir < 0 ? 1 : 13), y + 6, 2, 2);
      S.cx.beginPath();
      S.cx.moveTo(x + (o.dir < 0 ? 16 : 0), y + 8);
      S.cx.lineTo(x + (o.dir < 0 ? 20 : -4), y + 9);
      S.cx.lineTo(x + (o.dir < 0 ? 16 : 0), y + 10);
      S.cx.fill();
    }
    S.cx.restore();
  }
  function drawProj() {
    S.PR.forEach((p) => {
      if (p.warn > 0) {
        const gy = S.MODE === "fly" ? S.L.sea || 216 : FLOOR;
        S.cx.fillStyle = `rgba(255,79,42,${0.25 + 0.35 * (S.fr % 8 < 4)})`;
        S.cx.beginPath();
        S.cx.ellipse(p.x + p.w / 2, gy + 1, 11 - p.warn * 0.1, 3, 0, 0, 7);
        S.cx.fill();
        S.cx.fillStyle = "#ffd23f";
        S.cx.font = "bold 12px sans-serif";
        S.cx.textAlign = "center";
        S.cx.fillText("!", p.x + p.w / 2, gy - 6);
        return;
      }
      S.cx.save();
      S.cx.translate(p.x + (p.cent ? 0 : 0), p.y);
      switch (p.kind) {
        case "wurst":
          S.cx.rotate(p.rot);
          S.cx.fillStyle = "#a0522d";
          S.cx.beginPath();
          S.cx.ellipse(0, 0, 8, 3.5, 0, 0, 7);
          S.cx.fill();
          S.cx.fillStyle = "#d9824a";
          S.cx.fillRect(-5, -2, 7, 1);
          break;
        case "doener": {
          const fl = p.vx > 0;
          if (fl) {
            S.cx.translate(p.w, 0);
            S.cx.scale(-1, 1);
          } /* Rollo-Döner: Fladen gerollt, Alufolie hinten, Füllung vorne */
          S.cx.fillStyle = "#e8c27a";
          S.cx.fillRect(2, 0, p.w - 4, p.h);
          S.cx.fillStyle = "#c9964a";
          S.cx.fillRect(4, 1, 2, p.h - 2);
          S.cx.fillRect(8, 1, 2, p.h - 2);
          S.cx.fillStyle = "#cfd6e0";
          S.cx.fillRect(p.w - 5, 0, 5, p.h);
          S.cx.fillStyle = "#ffffff";
          S.cx.fillRect(p.w - 4, 1, 1, p.h - 2);
          S.cx.fillStyle = "#7fd66b";
          S.cx.fillRect(0, 1, 3, 2);
          S.cx.fillStyle = "#e8323c";
          S.cx.fillRect(0, 3, 3, 2);
          S.cx.fillStyle = "#8a4a2a";
          S.cx.fillRect(0, 5, 3, 2);
          S.cx.fillStyle = "rgba(255,255,255,.35)";
          S.cx.fillRect(p.w + 2, 2, 6, 2);
          break;
        }
        case "kugel":
          S.cx.fillStyle = "#ffd23f";
          S.cx.fillRect(0, 0, p.w, p.h);
          S.cx.fillStyle = "#ff4f2a";
          S.cx.fillRect(p.vx < 0 ? p.w : -4, 1, 4, p.h - 2);
          S.cx.fillStyle = "rgba(255,255,255,.4)";
          S.cx.fillRect(p.vx < 0 ? p.w + 4 : -10, 2, 6, 2);
          break;
        case "shock":
          S.cx.fillStyle = "#ffd23f";
          S.cx.beginPath();
          S.cx.moveTo(0, 12);
          S.cx.lineTo(6, 0);
          S.cx.lineTo(12, 12);
          S.cx.fill();
          S.cx.fillStyle = "rgba(255,210,63,.4)";
          S.cx.fillRect(p.vx < 0 ? 12 : -8, 8, 8, 4);
          break;
        case "tomate":
        case "apfel":
          S.cx.translate(p.w / 2, p.h / 2);
          S.cx.rotate(p.rot);
          S.cx.fillStyle = p.kind === "apfel" ? "#7fd66b" : "#e8323c";
          S.cx.beginPath();
          S.cx.arc(0, 0, 6, 0, 7);
          S.cx.fill();
          S.cx.fillStyle = "#2e8b3d";
          S.cx.fillRect(-3, -7, 6, 2);
          S.cx.fillStyle = "rgba(255,255,255,.5)";
          S.cx.fillRect(-3, -3, 2, 2);
          break;
        case "banane":
          S.cx.translate(p.w / 2, p.h / 2);
          S.cx.rotate(p.rot);
          S.cx.strokeStyle = "#ffd23f";
          S.cx.lineWidth = 4;
          S.cx.beginPath();
          S.cx.arc(0, -4, 7, 0.3, Math.PI - 0.3);
          S.cx.stroke();
          break;
        case "loeffel":
          S.cx.rotate(p.rot);
          S.cx.fillStyle = "#c8894a";
          S.cx.fillRect(-8, -1.5, 11, 3);
          S.cx.beginPath();
          S.cx.ellipse(5, 0, 4, 3, 0, 0, 7);
          S.cx.fill();
          break;
        case "nudelholz":
          S.cx.rotate(p.rot);
          S.cx.fillStyle = "#e0b070";
          S.cx.fillRect(-6, -3, 12, 6);
          S.cx.fillStyle = "#8a5a2a";
          S.cx.fillRect(-10, -1.5, 4, 3);
          S.cx.fillRect(6, -1.5, 4, 3);
          break;
        case "rolle":
          S.cx.translate(p.w / 2, p.h / 2);
          S.cx.fillStyle = "#e0b070";
          S.cx.fillRect(-9, -5, 18, 10);
          S.cx.fillStyle = "#8a5a2a";
          S.cx.fillRect(-14, -2, 5, 4);
          S.cx.fillRect(9, -2, 5, 4);
          S.cx.fillStyle = "rgba(0,0,0,.2)";
          const o = (p.rot * 4) % 6;
          S.cx.fillRect(-9 + ((o + 6) % 6), -5, 2, 10);
          S.cx.fillRect(-9 + ((o + 12) % 18), -5, 2, 10);
          break;
        case "topf":
          S.cx.fillStyle = "#9aa3b8";
          S.cx.fillRect(0, 3, p.w, p.h - 3);
          S.cx.fillStyle = "#cfd6e6";
          S.cx.fillRect(-2, 2, p.w + 4, 3);
          S.cx.fillRect(-5, 5, 4, 2);
          S.cx.fillRect(p.w + 1, 5, 4, 2);
          S.cx.fillStyle = "#6b6f80";
          S.cx.fillRect(2, p.h - 3, p.w - 4, 2);
          break;
        case "pfanne":
          S.cx.translate(p.w / 2, p.h / 2);
          S.cx.rotate(p.rot);
          S.cx.fillStyle = "#3a3a4a";
          S.cx.beginPath();
          S.cx.ellipse(0, 0, 8, 6, 0, 0, 7);
          S.cx.fill();
          S.cx.fillStyle = "#6b6f80";
          S.cx.beginPath();
          S.cx.ellipse(0, 0, 6, 4, 0, 0, 7);
          S.cx.fill();
          S.cx.fillStyle = "#1a0b2e";
          S.cx.fillRect(7, -1.5, 10, 3);
          break;
        case "brett":
          S.cx.fillStyle = "#c8894a";
          S.cx.fillRect(0, 0, p.w, p.h);
          S.cx.fillStyle = "#a0683a";
          S.cx.fillRect(2, 2, p.w - 8, 1);
          S.cx.fillStyle = "#1a0b2e";
          S.cx.beginPath();
          S.cx.arc(p.vx < 0 ? 4 : p.w - 4, p.h / 2, 1.5, 0, 7);
          S.cx.fill();
          S.cx.fillStyle = "rgba(255,255,255,.3)";
          S.cx.fillRect(p.vx < 0 ? p.w + 2 : -10, 2, 8, 2);
          break;
        case "feder":
          S.cx.rotate(p.rot);
          S.cx.fillStyle = "#3a2a5a";
          S.cx.beginPath();
          S.cx.ellipse(0, 0, 7, 2.5, 0, 0, 7);
          S.cx.fill();
          S.cx.fillStyle = "#e8e8ff";
          S.cx.fillRect(-7, -0.5, 14, 1);
          break;
        case "becher":
          S.cx.translate(p.w / 2, p.h / 2);
          S.cx.rotate(p.rot);
          S.cx.fillStyle = "#b69cff";
          S.cx.beginPath();
          S.cx.moveTo(-5, -6);
          S.cx.lineTo(5, -6);
          S.cx.lineTo(4, 7);
          S.cx.lineTo(-4, 7);
          S.cx.fill();
          S.cx.fillStyle = "#e8e8f0";
          S.cx.fillRect(-5, -8, 10, 3);
          S.cx.fillStyle = "#ff4f9a";
          S.cx.fillRect(1, -12, 2, 5);
          S.cx.strokeStyle = "#b69cff";
          S.cx.lineWidth = 2;
          S.cx.beginPath();
          S.cx.arc(6, 0, 3, -1.4, 1.4);
          S.cx.stroke();
          break;
        case "lasso": {
          S.cx.translate(p.w / 2, p.h / 2);
          S.cx.fillStyle = "#ff4f9a";
          S.cx.fillRect(-8, -4, 16, 10);
          S.cx.fillStyle = "#ffd23f";
          S.cx.fillRect(-2, -1, 4, 3);
          S.cx.strokeStyle = "#c0397b";
          S.cx.lineWidth = 1.5;
          S.cx.beginPath();
          S.cx.arc(0, -4, 5, Math.PI, 0);
          S.cx.stroke();
          S.cx.strokeStyle = "#ffd23f";
          S.cx.beginPath();
          const sw = Math.sin(p.rot * 2) * 6;
          S.cx.moveTo(p.vx < 0 ? 8 : -8, 0);
          S.cx.quadraticCurveTo(p.vx < 0 ? 16 : -16, -10 + sw, p.vx < 0 ? 24 : -24, 2);
          S.cx.stroke();
          break;
        }
        case "lippenstift":
          S.cx.fillStyle = "#ffd23f";
          S.cx.fillRect(5, 4, 8, 10);
          S.cx.fillStyle = "#e8323c";
          S.cx.beginPath();
          S.cx.moveTo(6, 4);
          S.cx.lineTo(12, 4);
          S.cx.lineTo(12, 0);
          S.cx.lineTo(7, -2);
          S.cx.fill();
          break;
        case "puder":
          S.cx.fillStyle = "#ff9ac8";
          S.cx.beginPath();
          S.cx.ellipse(9, 8, 9, 5, 0, 0, 7);
          S.cx.fill();
          S.cx.fillStyle = "#ffd23f";
          S.cx.fillRect(1, 7, 16, 2);
          S.cx.fillStyle = "rgba(255,230,240,.6)";
          S.cx.beginPath();
          S.cx.arc(9 + Math.sin(S.fr * 0.3) * 3, 0, 4, 0, 7);
          S.cx.fill();
          break;
        case "parfum":
          S.cx.fillStyle = "rgba(191,239,255,.85)";
          S.cx.fillRect(3, 4, 12, 10);
          S.cx.fillStyle = "#b46cff";
          S.cx.fillRect(6, 0, 6, 4);
          S.cx.fillStyle = "#ff4f9a";
          S.cx.fillRect(5, 8, 8, 4);
          break;
        case "tasche":
          S.cx.translate(p.w / 2, p.h / 2);
          S.cx.rotate(p.rot);
          S.cx.fillStyle = "#c0397b";
          S.cx.fillRect(-8, -3, 16, 10);
          S.cx.strokeStyle = "#ffd23f";
          S.cx.lineWidth = 1.5;
          S.cx.beginPath();
          S.cx.arc(0, -3, 5, Math.PI, 0);
          S.cx.stroke();
          S.cx.fillStyle = "#ffd23f";
          S.cx.fillRect(-2, 0, 4, 3);
          break;
        case "herz":
          S.cx.fillStyle = "#ff4f9a";
          S.cx.beginPath();
          S.cx.moveTo(6, 12);
          S.cx.bezierCurveTo(-4, 4, 0, -2, 6, 3);
          S.cx.bezierCurveTo(12, -2, 16, 4, 6, 12);
          S.cx.fill();
          S.cx.fillStyle = "rgba(255,79,154,.4)";
          S.cx.fillRect(p.vx < 0 ? 12 : -8, 6, 8, 3);
          break;
        case "funke":
          S.cx.fillStyle = S.fr % 4 < 2 ? "#ffd23f" : "#ffffff";
          S.cx.beginPath();
          S.cx.arc(4, 4, 4, 0, 7);
          S.cx.fill();
          break;
        default:
          S.cx.fillStyle = "#fff";
          S.cx.fillRect(0, 0, p.w, p.h);
      }
      S.cx.restore();
    });
  }
  /* Hinweisschilder (Anleitung): [x, "Text"] – Holzschild auf einem Pfosten */
  function drawSigns() {
    (S.L.signs || []).forEach(([x, t]) => {
      if (x < S.cam - 120 || x > S.cam + S.VW + 40) return;
      S.cx.save();
      S.cx.font = "bold 8px Nunito, sans-serif";
      const w = Math.max(40, S.cx.measureText(t).width + 10),
        y = FLOOR - 46;
      S.cx.fillStyle = "#6b3e1f";
      S.cx.fillRect(x - 2, y + 14, 4, 32);
      S.cx.fillStyle = "#c98a4b";
      S.cx.fillRect(x - w / 2, y, w, 16);
      S.cx.fillStyle = "#8a5a2b";
      S.cx.fillRect(x - w / 2, y + 14, w, 2);
      S.cx.fillStyle = "#2a1650";
      S.cx.textAlign = "center";
      S.cx.fillText(t, x, y + 11);
      S.cx.restore();
    });
  }
  function drawDoor() {
    if (!S.D || S.MODE === "car") return;
    if (S.BS && (S.BS.hp > 0 || S.BS.dead)) return;
    const glow = 0.4 + 0.3 * Math.sin(S.fr * 0.1);
    S.cx.fillStyle = `rgba(255,210,63,${glow * 0.4})`;
    S.cx.fillRect(S.D.x - 4, S.D.y - 32, 28, 32);
    S.cx.fillStyle = "#ffd23f";
    S.cx.fillRect(S.D.x, S.D.y - 28, 20, 28);
    S.cx.fillStyle = "#1a0b2e";
    S.cx.fillRect(S.D.x + 3, S.D.y - 25, 14, 25);
    S.cx.fillStyle = "#ffd23f";
    S.cx.fillRect(S.D.x + 13, S.D.y - 13, 2, 2);
    if (S.fin) {
      S.cx.fillStyle = "#7fd66b";
      S.cx.fillRect(S.D.x + 3, S.D.y - 25, 14, 25);
    }
  }
  /* Gurke, 16 x 24 */
  function gurke(x, y, f, o) {
    o = o || {};
    if (S.CAPE) drawCape(S.cx, x, y, f, S.CAPE, S.fr, o.v == null ? 1 : o.v);
    const r = (c, a, b, w, h) => {
      S.cx.fillStyle = c;
      S.cx.fillRect(f > 0 ? x + a : x + 16 - a - w, y + b, w, h);
    };
    r("#2e8b3d", 5, 0, 6, 1);
    r("#2e8b3d", 4, 1, 8, 2);
    r("#3fae4f", 3, 3, 10, 17);
    r("#2e8b3d", 4, 20, 8, 1);
    r("#7fd66b", 5, 4, 2, 14);
    r("#1f6b2c", 11, 6, 1, 1);
    r("#1f6b2c", 4, 11, 1, 1);
    r("#1f6b2c", 11, 14, 1, 1);
    r("#1f6b2c", 6, 17, 1, 1);
    if (o.dead) {
      r("#1a0b2e", 7, 6, 3, 1);
      r("#1a0b2e", 8, 5, 1, 3);
      r("#1a0b2e", 11, 6, 3, 1);
      r("#1a0b2e", 12, 5, 1, 3);
      r("#1a0b2e", 9, 12, 4, 2);
    } else {
      r("#ffffff", 7, 6, 3, 3);
      r("#ffffff", 11, 6, 3, 3);
      r("#1a0b2e", 9, 7, 1, 2);
      r("#1a0b2e", 13, 7, 1, 2);
      if (o.happy) {
        r("#1a0b2e", 9, 11, 4, 1);
        r("#1a0b2e", 8, 10, 1, 1);
        r("#1a0b2e", 13, 10, 1, 1);
      } else r("#1a0b2e", 9, 11, 4, 1);
    }
    r("#ff4f9a", 2, 2, 12, 2);
    r("#ff4f9a", 1, 3, 2, 3); /* Stirnband */
    const step = o.run ? Math.sin(o.run) * 1.5 : 0;
    r("#1f6b2c", 5, 21 + (step > 0 ? -1 : 0), 2, 3);
    r("#1f6b2c", 10, 21 + (step < 0 ? -1 : 0), 2, 3);
  }
  function drawPlayer() {
    if (S.dead) {
      if (S.dead < 66) {
        S.cx.save();
        S.cx.translate(S.P.dx, S.P.dy);
        S.cx.rotate(S.P.rot);
        S.cx.translate(-8, -12);
        gurke(0, 0, 1, { dead: 1 });
        S.cx.restore();
      }
      return;
    }
    if (S.MODE === "car") return drawCar();
    if (S.MODE === "fly") return drawCarpet();
    if (S.fin && S.D) {
      const t = Math.min(1, S.finT / 30);
      S.cx.save();
      S.cx.globalAlpha = 1 - t;
      S.cx.translate(S.P.x + 8, S.P.y + 24);
      S.cx.scale(1 - t * 0.6, 1 - t * 0.6);
      S.cx.translate(-S.P.x - 8, -S.P.y - 24);
      gurke(S.P.x, S.P.y, S.P.face, { happy: 1 });
      S.cx.restore();
      return;
    }
    const sx = S.P.sq > 0 ? 1 + S.P.sq * 0.04 : S.P.sq < 0 ? 1 + S.P.sq * 0.025 : 1,
      sy = 1 / sx;
    if (S.P.ground && Math.abs(S.P.vx) > 0.5) S.P.run += 0.35;
    S.cx.save();
    if (S.gs < 0) {
      S.cx.translate(0, 2 * S.P.y + S.P.h);
      S.cx.scale(1, -1);
    }
    S.cx.translate(S.P.x + 8, S.P.y + 24);
    S.cx.scale(sx, sy);
    S.cx.translate(-S.P.x - 8, -S.P.y - 24);
    if (S.megaT > 0 && !(S.megaT < 120 && S.fr % 10 < 5)) {
      S.cx.translate(S.P.x, S.P.y);
      S.cx.scale(3, 3);
      S.cx.translate(-S.P.x, -S.P.y);
    }
    if (S.P.spin > 0) {
      S.cx.translate(S.P.x + 8, S.P.y + 12);
      S.cx.rotate(((S.P.face * (16 - S.P.spin)) / 16) * Math.PI * 2);
      S.cx.translate(-S.P.x - 8, -S.P.y - 12);
    }
    gurke(S.P.x, S.P.y + (S.P.ground && Math.abs(S.P.vx) > 0.5 ? -Math.abs(Math.sin(S.P.run)) * 1.5 : 0), S.P.face, {
      run: S.P.ground && Math.abs(S.P.vx) > 0.5 ? S.P.run : 0,
      v: S.P.glide ? 1.6 : Math.abs(S.P.vx) / 2.5 + (S.P.ground ? 0 : 0.5),
    });
    S.cx.restore();
  }
  function drawCar() {
    S.cx.save();
    S.cx.translate(S.C.x, S.C.y);
    S.cx.rotate(S.C.ang);
    if (S.C.boost) {
      for (let k = 0; k < 3; k++) {
        S.cx.fillStyle = ["#7ef9ff", "#ffffff", "#ffd23f"][k];
        S.cx.beginPath();
        S.cx.moveTo(-17, -9);
        S.cx.lineTo(-30 - k * 6 - Math.random() * 8, -6);
        S.cx.lineTo(-17, -3);
        S.cx.fill();
      }
    }
    /* blaues, flaches Sport-Coupé der frühen 90er: lange Keilform, tiefe Nase, flache Glaskuppel, kurzes Heck mit Abrisskante */
    S.cx.fillStyle = "#1f4fd8";
    S.cx.beginPath();
    S.cx.moveTo(-23, -5);
    S.cx.lineTo(-23, -10.5);
    S.cx.lineTo(-22, -12.5);
    S.cx.lineTo(-15, -12.5);
    S.cx.quadraticCurveTo(-11, -18.5, -2, -18.8);
    S.cx.quadraticCurveTo(3, -18.8, 8, -13);
    S.cx.lineTo(22, -10);
    S.cx.quadraticCurveTo(25, -9.5, 25, -7);
    S.cx.lineTo(24, -5);
    S.cx.closePath();
    S.cx.fill();
    S.cx.fillStyle = "#4f7ff0";
    S.cx.fillRect(-22, -11, 44, 1.2); /* Lichtkante */
    S.cx.fillStyle = "#12308a";
    S.cx.fillRect(-22, -6.5, 46, 2); /* Schweller */
    S.cx.save();
    S.cx.beginPath();
    S.cx.moveTo(-14, -12.6);
    S.cx.quadraticCurveTo(-10.5, -17.6, -2, -17.8);
    S.cx.quadraticCurveTo(2.5, -17.8, 6.5, -12.8);
    S.cx.closePath();
    S.cx.clip();
    S.cx.fillStyle = "#1a1640";
    S.cx.fillRect(-15, -19, 22, 7);
    S.cx.save();
    S.cx.translate(-7, -20.5);
    S.cx.scale(0.62, 0.62);
    gurke(0, 0, 1, { happy: S.C.boost });
    S.cx.restore(); /* Gurke am Steuer */
    S.cx.fillStyle = "rgba(126,249,255,.12)";
    S.cx.fillRect(-15, -19, 22, 7);
    S.cx.fillStyle = "rgba(255,255,255,.45)";
    S.cx.beginPath();
    S.cx.moveTo(1, -17.6);
    S.cx.lineTo(3.5, -17.6);
    S.cx.lineTo(-0.5, -12.8);
    S.cx.lineTo(-3, -12.8);
    S.cx.fill();
    S.cx.fillStyle = "#1f4fd8";
    S.cx.fillRect(-9.5, -18, 1.5, 6);
    S.cx.restore(); /* B-Säule */
    S.cx.fillStyle = "#0d2470";
    S.cx.fillRect(-8.5, -12, 1, 6);
    S.cx.fillRect(-12, -10.5, 3, 0.8); /* Türfuge, Griff */
    S.cx.fillStyle = "#fff3b0";
    S.cx.fillRect(19, -9.6, 5.5, 1.3);
    S.cx.fillStyle = "#ff3a3a";
    S.cx.fillRect(-23, -10.5, 1.8, 3);
    S.cx.fillStyle = "#cfd6e6";
    S.cx.fillRect(23, -5.8, 2, 0.8);
    S.cx.fillRect(-23, -5.8, 2, 0.8);
    [-14, 15].forEach((wx) => {
      S.cx.save();
      S.cx.translate(wx, -4);
      S.cx.rotate(S.C.wheel);
      S.cx.fillStyle = "#111";
      S.cx.beginPath();
      S.cx.arc(0, 0, 4.6, 0, 7);
      S.cx.fill();
      S.cx.fillStyle = "#cfd6e6";
      S.cx.beginPath();
      S.cx.arc(0, 0, 3, 0, 7);
      S.cx.fill();
      S.cx.fillStyle = "#555";
      for (let k = 0; k < 5; k++) {
        const a2 = k * 1.2566;
        S.cx.fillRect(Math.cos(a2) * 1.8 - 0.6, Math.sin(a2) * 1.8 - 0.6, 1.2, 1.2);
      }
      S.cx.restore();
    });
    S.cx.restore();
  }
  function drawCarpet() {
    const x = S.P.x,
      y = S.P.y;
    S.cx.save();
    S.cx.translate(x + 17, y + 20);
    S.cx.rotate(S.P.tilt);
    S.cx.translate(-x - 17, -y - 20);
    S.cx.save();
    S.cx.translate(x + 9, y - 4);
    S.cx.scale(0.9, 0.9);
    gurke(0, 0, 1, { happy: S.keys.J });
    S.cx.restore();
    for (let i = 0; i < 34; i += 2) {
      const wy = Math.sin(S.fr * 0.25 - i * 0.3) * 2;
      S.cx.fillStyle = (i / 2) % 2 ? "#c0392b" : "#e2574c";
      S.cx.fillRect(x + i, y + 18 + wy, 2, 6);
      S.cx.fillStyle = "#ffd23f";
      S.cx.fillRect(x + i, y + 18 + wy, 2, 1);
      S.cx.fillRect(x + i, y + 23 + wy, 2, 1);
    }
    S.cx.fillStyle = "#ffd23f";
    const w0 = Math.sin(S.fr * 0.25) * 2,
      w1 = Math.sin(S.fr * 0.25 - 10) * 2;
    S.cx.fillRect(x - 3, y + 20 + w0, 3, 1);
    S.cx.fillRect(x - 3, y + 22 + w0, 3, 1);
    S.cx.fillRect(x + 34, y + 20 + w1, 3, 1);
    S.cx.fillRect(x + 34, y + 22 + w1, 3, 1);
    S.cx.restore();
  }
  function drawParticles() {
    S.PT.forEach((p) => {
      S.cx.globalAlpha = Math.max(0, p.life / p.max);
      S.cx.fillStyle = p.c;
      S.cx.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
    });
    S.cx.globalAlpha = 1;
  }
  function stepParticles() {
    S.CF.forEach((f) => {
      f.x += f.vx + Math.sin(f.a) * 0.6;
      f.y += f.vy;
      f.a += f.va;
      f.life--;
    });
    S.CF = S.CF.filter((f) => f.life > 0 && f.y < VH + 10);
    S.RING.forEach((r) => {
      r.r += (r.max - r.r) * 0.07 + 1.2;
    });
    S.RING = S.RING.filter((r) => r.r < r.max - 2);
    S.SPL.forEach((s) => s.life--);
    S.SPL = S.SPL.filter((s) => s.life > 0);
    S.SCR.forEach((s) => s.life--);
    S.SCR = S.SCR.filter((s) => s.life > 0);
    S.PT.forEach((p) => {
      p.vy += p.g;
      p.x += p.vx;
      p.y += p.vy;
      p.life--;
    });
    S.PT = S.PT.filter((p) => p.life > 0);
    if (S.PT.length > 500) S.PT.splice(0, S.PT.length - 500);
    S.FX.forEach((f) => {
      f.y -= 0.5;
      f.life--;
    });
    S.FX = S.FX.filter((f) => f.life > 0);
  }
  function drawFX() {
    S.FX.forEach((f) => {
      S.cx.globalAlpha = Math.min(1, f.life / 20);
      S.cx.font = `${f.big ? 18 : 12}px "Lilita One", sans-serif`;
      S.cx.textAlign = "center";
      S.cx.lineWidth = 3;
      S.cx.strokeStyle = "#1a0b2e";
      S.cx.strokeText(f.t, f.x, f.y);
      S.cx.fillStyle = f.c;
      S.cx.fillText(f.t, f.x, f.y);
    });
    S.cx.globalAlpha = 1;
  }
  S.progMax = 0;
  function progBar(p) {
    /* Ladebalken oben rechts mit Prozentzahl */
    S.progMax = S.fin ? 1 : Math.max(p, S.dead ? S.progMax : p);
    const v = S.progMax,
      x = Math.round(S.VW / 2 - 17),
      y = 9,
      /* oben mittig: rechts liegen am Handy die Knöpfe */ w = 62,
      h = 6;
    S.cx.fillStyle = "rgba(26,11,46,.75)";
    S.cx.fillRect(x - 31, y - 4, w + 35, h + 8);
    S.cx.fillStyle = "#3a2a5a";
    S.cx.fillRect(x, y, w, h);
    const fw = Math.round((w - 2) * v);
    S.cx.fillStyle = "#7ef9ff";
    S.cx.fillRect(x + 1, y + 1, fw, h - 2);
    S.cx.fillStyle = "#ffd23f";
    S.cx.fillRect(x + 1 + Math.max(0, fw - 3), y + 1, Math.min(3, fw), h - 2);
    S.cx.fillStyle = "rgba(255,255,255,.35)";
    S.cx.fillRect(x + 1, y + 1, fw, 1);
    S.cx.fillStyle = "rgba(26,11,46,.55)";
    for (let k = 1; k < 10; k++) S.cx.fillRect(x + Math.round((k * w) / 10), y + 1, 1, h - 2);
    (S.L.cps || []).forEach((c) => {
      const cpx = x + Math.round(w * Math.min(1, c[0] / (S.MODE === "car" ? S.L.finish : S.W)));
      S.cx.fillStyle = "#3fae4f";
      S.cx.fillRect(cpx, y - 2, 1, h + 4);
    });
    S.cx.font = "10px 'Lilita One', sans-serif";
    S.cx.textAlign = "right";
    S.cx.fillStyle = "#ffd23f";
    S.cx.fillText(Math.floor(v * 100) + "%", x - 3, y + 7);
    S.cx.textAlign = "left";
  }
  function drawMega() {
    if (!S.MEGA || S.MEGA.got) return;
    const x = S.MEGA.x,
      y = S.MEGA.y + Math.sin(S.fr * 0.08) * 3;
    S.cx.fillStyle = `rgba(127,214,107,${0.25 + 0.15 * Math.sin(S.fr * 0.2)})`;
    S.cx.beginPath();
    S.cx.arc(x, y, 16, 0, 7);
    S.cx.fill();
    S.cx.save();
    S.cx.translate(x - 8, y - 12);
    gurke(0, 0, 1, { happy: 1 });
    S.cx.restore();
    S.cx.fillStyle = "#ffd23f";
    S.cx.font = "bold 9px 'Lilita One', sans-serif";
    S.cx.textAlign = "center";
    S.cx.fillText("MEGA", x, y - 16);
    S.cx.textAlign = "left";
  }
  function drawJar() {
    if (!S.JAR || S.jarSt !== 0) return;
    const x = S.JAR.x - 6,
      y = S.JAR.y - 8 + Math.round(Math.sin(S.fr * 0.08) * 2);
    S.cx.fillStyle = "rgba(126,249,255,.25)";
    S.cx.beginPath();
    S.cx.arc(x + 6, y + 8, 12 + Math.sin(S.fr * 0.1) * 1.5, 0, 7);
    S.cx.fill();
    S.cx.fillStyle = "#ffd23f";
    S.cx.fillRect(x + 1, y, 10, 3);
    S.cx.fillStyle = "#c79a1a";
    S.cx.fillRect(x + 1, y + 2, 10, 1);
    S.cx.fillStyle = "rgba(191,239,255,.85)";
    S.cx.fillRect(x, y + 3, 12, 13);
    S.cx.fillStyle = "#3fae4f";
    S.cx.fillRect(x + 4, y + 5, 4, 9);
    S.cx.fillStyle = "#7fd66b";
    S.cx.fillRect(x + 5, y + 6, 1, 6);
    S.cx.fillStyle = "rgba(255,255,255,.9)";
    S.cx.fillRect(x + 1, y + 4, 1, 9);
  }
  S.HX = 0;
  function drawPowHUD() {
    let x = 6;
    const y = 24;
    if (S.megaT > 0) {
      const w = 120;
      S.cx.fillStyle = "rgba(26,11,46,.8)";
      S.cx.fillRect(S.HX + 140, 30, w + 4, 14);
      S.cx.fillStyle = "#3fae4f";
      S.cx.fillRect(S.HX + 142, 32, (w * S.megaT) / 300, 10);
      S.cx.fillStyle = "#fff";
      S.cx.font = "bold 9px Nunito, sans-serif";
      S.cx.textAlign = "center";
      S.cx.fillText("MEGA-GURKE " + Math.ceil(S.megaT / 60) + " s", S.HX + 202, 40);
      S.cx.textAlign = "left";
    }
    if (S.jarSt === 1) {
      S.cx.fillStyle = "rgba(26,11,46,.7)";
      S.cx.fillRect(x - 2, y - 2, 16, 18);
      S.cx.fillStyle = "#ffd23f";
      S.cx.fillRect(x + 2, y, 8, 2);
      S.cx.fillStyle = "rgba(191,239,255,.9)";
      S.cx.fillRect(x + 1, y + 2, 10, 11);
      S.cx.fillStyle = "#3fae4f";
      S.cx.fillRect(x + 4, y + 4, 4, 7);
      x += 18;
    }
    if ((S.MODE === "fly" && !S.BS) || (S.MODE === "fly" && S.BS)) {
      S.cx.fillStyle = "rgba(26,11,46,.7)";
      S.cx.fillRect(x - 2, y - 2, 34, 18);
      S.cx.font = "bold 10px Nunito, sans-serif";
      S.cx.fillStyle = S.btN ? "#7ef9ff" : "#6a5a8a";
      S.cx.textAlign = "left";
      S.cx.fillText("⏳×" + S.btN, x, y + 11);
    }
    if (S.bt > 0) {
      S.cx.fillStyle = `rgba(126,249,255,${0.1 + 0.05 * Math.sin(S.fr * 0.3)})`;
      S.cx.fillRect(0, 0, S.VW, VH);
      S.cx.strokeStyle = "rgba(126,249,255,.6)";
      S.cx.lineWidth = 3;
      S.cx.strokeRect(1.5, 1.5, S.VW - 3, VH - 3);
    }
  }
  function drawKORays() {
    const t = S.KO.t,
      al = Math.min(1, t / 10) * Math.max(0, 1 - (t - 140) / 60) * 0.35;
    if (al <= 0) return;
    S.cx.save();
    S.cx.translate(S.KO.x, S.KO.y);
    S.cx.rotate(t * 0.025);
    S.cx.globalAlpha = al;
    for (let k = 0; k < 16; k++) {
      S.cx.fillStyle = RAINBOW[k % 7];
      S.cx.beginPath();
      S.cx.moveTo(0, 0);
      const a = (k / 16) * Math.PI * 2;
      S.cx.lineTo(Math.cos(a - 0.09) * 500, Math.sin(a - 0.09) * 500);
      S.cx.lineTo(Math.cos(a + 0.09) * 500, Math.sin(a + 0.09) * 500);
      S.cx.fill();
    }
    S.cx.restore();
  }
  function drawKOFx() {
    S.RING.forEach((r) => {
      S.cx.globalAlpha = Math.max(0, 1 - r.r / r.max);
      S.cx.strokeStyle = r.c;
      S.cx.lineWidth = r.w;
      S.cx.beginPath();
      S.cx.arc(r.x, r.y, r.r, 0, 7);
      S.cx.stroke();
    });
    S.cx.globalAlpha = 1;
    S.CF.forEach((f) => {
      S.cx.save();
      S.cx.translate(f.x, f.y);
      S.cx.rotate(f.a);
      S.cx.fillStyle = f.c;
      S.cx.fillRect(-3, -1.5 * Math.abs(Math.cos(f.a * 1.7)) - 0.5, 6, 3 * Math.abs(Math.cos(f.a * 1.7)) + 1);
      S.cx.restore();
    });
  }
  function drawKOText() {
    if (!S.KO || S.KO.t > 215) return;
    const t = S.KO.t;
    const al = t > 185 ? Math.max(0, 1 - (t - 185) / 30) : 1,
      sc = t < 14 ? 4 - 3 * (t / 14) : 1 + 0.06 * Math.sin(t * 0.35);
    S.cx.save();
    S.cx.globalAlpha = al;
    S.cx.translate(S.VW / 2 + (t < 30 ? (Math.random() - 0.5) * 6 : 0), 92);
    S.cx.rotate(Math.sin(t * 0.12) * 0.06);
    S.cx.scale(sc, sc);
    S.cx.font = "bold 54px 'Lilita One', sans-serif";
    S.cx.textAlign = "center";
    S.cx.textBaseline = "middle";
    S.cx.lineJoin = "round";
    S.cx.lineWidth = 10;
    S.cx.strokeStyle = "#1a0b2e";
    S.cx.strokeText("K.O.!", 0, 0);
    const g = S.cx.createLinearGradient(-90, -30, 90, 30);
    for (let k = 0; k < 7; k++) g.addColorStop(k / 6, RAINBOW[(k + Math.floor(t / 4)) % 7]);
    S.cx.fillStyle = g;
    S.cx.fillText("K.O.!", 0, 0);
    S.cx.restore();
    if (t > 22) {
      const s2 = Math.min(1, (t - 22) / 10);
      S.cx.save();
      S.cx.globalAlpha = al;
      S.cx.translate(S.VW / 2, 132);
      S.cx.scale(s2, s2);
      S.cx.font = "bold 16px 'Lilita One', sans-serif";
      S.cx.textAlign = "center";
      S.cx.textBaseline = "middle";
      S.cx.lineWidth = 5;
      S.cx.strokeStyle = "#1a0b2e";
      const txt = S.KO.name + " BESIEGT!";
      S.cx.strokeText(txt, 0, 0);
      S.cx.fillStyle = S.fr % 10 < 5 ? "#ffd23f" : "#ffffff";
      S.cx.fillText(txt, 0, 0);
      S.cx.restore();
    }
    S.cx.textBaseline = "alphabetic";
    S.cx.globalAlpha = 1;
  }
  function drawHUD() {
    S.HX = (S.VW - 400) / 2;
    drawKOText();
    drawScreenSplats();
    drawPowHUD();
    drawBazHint();
    if (S.BS && S.BS.hp > 0) {
      const b = S.BS;
      S.cx.fillStyle = "rgba(26,11,46,.8)";
      S.cx.fillRect(S.HX + 110, 6, 180, 22);
      S.cx.fillStyle = "#3a2a5a";
      S.cx.fillRect(S.HX + 116, 18, 168, 6);
      S.cx.fillStyle = b.inv && S.fr % 6 < 3 ? "#ffffff" : "#ff4f2a";
      S.cx.fillRect(S.HX + 116, 18, (168 * b.hp) / b.max, 6);
      S.cx.fillStyle = "#fff";
      S.cx.font = "11px 'Lilita One', sans-serif";
      S.cx.textAlign = "center";
      S.cx.fillText(b.name, S.HX + 200, 16);
      if (b.sayT) {
        const bx = Math.max(60, Math.min(340, b.x + b.w / 2)),
          by = Math.max(46, b.y - 14);
        S.cx.font = "bold 10px Nunito, sans-serif";
        const w = S.cx.measureText(b.say).width + 12;
        S.cx.fillStyle = "#ffffff";
        S.cx.fillRect(bx - w / 2, by - 14, w, 16);
        S.cx.beginPath();
        S.cx.moveTo(bx - 4, by + 2);
        S.cx.lineTo(bx, by + 7);
        S.cx.lineTo(bx + 4, by + 2);
        S.cx.fill();
        S.cx.fillStyle = "#1a0b2e";
        S.cx.fillText(b.say, bx, by - 3);
      }
    }
    if (S.BS && S.BS.hp <= 0 && !S.BS.dead && !S.fin) {
      S.cx.fillStyle = "#ffd23f";
      S.cx.font = "20px 'Lilita One', sans-serif";
      S.cx.textAlign = "center";
      S.cx.lineWidth = 4;
      S.cx.strokeStyle = "#1a0b2e";
      const t = S.MODE === "fly" ? "BESIEGT! Flieg zur Tür!" : "BESIEGT! Ab zur Tür!";
      S.cx.strokeText(t, S.VW / 2, 70);
      S.cx.fillText(t, S.VW / 2, 70);
    }
    if (S.MODE === "car") {
      S.cx.fillStyle = "rgba(26,11,46,.7)";
      S.cx.fillRect(8, 8, 74, 14);
      S.cx.fillStyle = "#3a2a5a";
      S.cx.fillRect(28, 12, 50, 6);
      S.cx.fillStyle = S.C.nitro > 25 ? "#7ef9ff" : "#ff4f2a";
      S.cx.fillRect(28, 12, (50 * S.C.nitro) / 100, 6);
      S.cx.fillStyle = "#fff";
      S.cx.font = "bold 8px Nunito, sans-serif";
      S.cx.textAlign = "left";
      S.cx.fillText("N₂O", 11, 19);
      progBar(Math.min(1, S.C.x / S.L.finish));
    }
    if ((S.MODE === "fly" && !S.BS) || (S.MODE === "run" && S.W > S.VW && !S.BS)) {
      progBar(S.MODE === "fly" ? Math.min(1, S.cam / (S.W - S.VW)) : Math.min(1, S.P.x / (S.W - 40)));
    }
    if (S.L.tower && !S.BS) progBar(Math.max(0, Math.min(1, (FLOOR - S.P.y - 24) / (FLOOR - S.L.tower - 130))));
    if (S.banner > 0 && !S.dead) {
      S.cx.globalAlpha = Math.min(1, S.banner / 10);
      S.cx.fillStyle = "rgba(26,11,46,.75)";
      S.cx.fillRect(0, 92, S.VW, 44);
      S.cx.fillStyle = "#ffd23f";
      S.cx.font = "22px 'Lilita One', sans-serif";
      S.cx.textAlign = "center";
      S.cx.fillText(S.L.id + "  " + S.L.name, S.VW / 2, 120);
      S.cx.globalAlpha = 1;
    }
  }
  function drawIris() {
    let r = null;
    if (S.dead >= 50 && S.dead < 66) r = 260 * (1 - (S.dead - 50) / 16);
    else if (S.dead >= 66) r = 260 * ((S.dead - 66) / 20);
    if (r === null) return;
    const px = S.MODE === "car" ? S.C.x - S.cam : S.MODE === "fly" ? S.P.x + 17 - S.cam : S.P.x + 8 - S.cam,
      py = S.MODE === "car" ? S.C.y - 10 : S.P.y + 12;
    const ox = S.dead < 66 ? S.P.dx - S.cam : px,
      oy = S.dead < 66 ? S.P.dy : py;
    S.cx.fillStyle = "#0d0520";
    S.cx.beginPath();
    S.cx.rect(0, 0, S.VW, VH);
    S.cx.arc(
      Math.max(20, Math.min(S.VW - 20, ox)),
      Math.max(20, Math.min(220, oy)),
      Math.max(0.1, r),
      0,
      Math.PI * 2,
      true,
    );
    S.cx.fill("evenodd");
  }
  function draw() {
    S.cx.save();
    let sx = 0,
      sy = 0;
    if (S.shakeT > 0) {
      sx = (Math.random() - 0.5) * S.shakeA * 2;
      sy = (Math.random() - 0.5) * S.shakeA * 2;
    }
    S.cx.translate(sx, sy);
    drawBG();
    S.cx.save();
    S.cx.translate(
      -Math.round(S.cam * S.dpr) / S.dpr,
      -Math.round(S.camY * S.dpr) / S.dpr,
    ); /* auf Gerätepixel runden: flüssiges Scrollen ohne Ruckeln */
    if (S.MODE === "car") {
      drawTrack();
      drawNitroBottles();
    } else drawGround();
    drawSigns();
    drawThings();
    drawSpikes();
    drawDoor();
    drawPickles();
    drawTramps();
    if (S.KO && S.KO.t < 200) drawKORays();
    if (S.BS && (S.BS.hp > 0 || S.BS.dead)) BOSS[S.BS.kind].draw(S.BS);
    drawSplats();
    drawMega();
    drawJar();
    drawProj();
    drawTires();
    if (!(S.inv > 0 && S.fr % 6 < 3)) drawPlayer();
    if (S.BS) drawBazooka();
    drawParticles();
    drawFX();
    drawKOFx();
    S.cx.restore();
    drawHUD();
    if (S.flash > 0) {
      S.cx.fillStyle = `rgba(255,255,255,${S.flash * 0.08})`;
      S.cx.fillRect(0, 0, S.VW, VH);
    }
    if (S.L.chase) {
      const g = S.cx.createLinearGradient(0, 0, 40, 0);
      g.addColorStop(0, "rgba(255,79,42,.7)");
      g.addColorStop(1, "rgba(255,79,42,0)");
      S.cx.fillStyle = g;
      S.cx.fillRect(0, 0, 40, VH);
      (S.L.chaser === "evelyn" ? drawPrinzFace : drawKochFace)(6, 90 + Math.sin(S.fr * 0.05) * 30);
    }
    drawIris();
    S.cx.restore();
  }

  /* ---------- Boss-Zeichnungen (alles eigene Figuren) ---------- */
  function blink(b) {
    return b.inv && S.fr % 6 < 3;
  }
  function drawWilli(x, y, arm, s) {
    S.cx.fillStyle = "#ffffff";
    S.cx.fillRect(x + 2, y - 30, 14, 5);
    S.cx.fillRect(x + 4, y - 34, 10, 4);
    S.cx.fillStyle = "#ffc9a8";
    S.cx.fillRect(x + 3, y - 25, 12, 7);
    S.cx.fillStyle = "#1a0b2e";
    S.cx.fillRect(x + 5, y - 23, 2, 2);
    S.cx.fillRect(x + 6, y - 20, 5, 1);
    S.cx.fillStyle = "#3a7bd5";
    S.cx.fillRect(x + 2, y - 18, 14, 12);
    S.cx.fillStyle = "#ffffff";
    S.cx.fillRect(x + 4, y - 16, 10, 10);
    S.cx.fillStyle = "#ffc9a8";
    S.cx.fillRect(arm ? x - 6 : x - 1, arm ? y - 24 : y - 16, 5, 3);
    S.cx.fillStyle = "#3a3a5a";
    S.cx.fillRect(x + 3, y - 6, 4, 6);
    S.cx.fillRect(x + 11, y - 6, 4, 6);
  }
  function drawWurst(b) {
    if (blink(b)) return;
    S.cx.save();
    deadFx(b);
    S.cx.translate(b.x - 15, b.y + 46);
    S.cx.scale(2, 2);
    drawWilli(0, 0, b.arm, 1);
    S.cx.restore();
    S.cx.fillStyle = "#a0522d";
    S.cx.beginPath();
    S.cx.ellipse(b.x + 26, b.y + 30, 8, 3, 0.6, 0, 7);
    S.cx.fill();
  }
  function deadFx(b) {
    if (b.hp <= 0) {
      const t = b.dead / 90;
      S.cx.globalAlpha = Math.max(0, t);
      S.cx.translate(b.x + b.w / 2, b.y + b.h);
      S.cx.rotate((1 - t) * 0.6);
      S.cx.scale(1 + (1 - t) * 0.4, Math.max(0.05, t));
      S.cx.translate(-b.x - b.w / 2, -b.y - b.h);
    }
  }
  function drawTank(x, y, w, face, recoil, f) {
    S.cx.save();
    if (face > 0) {
      S.cx.translate(2 * x + w, 0);
      S.cx.scale(-1, 1);
    }
    S.cx.fillStyle = "#4f7a3a";
    S.cx.fillRect(x, y + 6, w, 12);
    S.cx.fillStyle = "#3a5a2a";
    S.cx.fillRect(x + w * 0.25, y - 4, w * 0.45, 12);
    S.cx.fillRect(x - 16 + (recoil || 0), y, 30, 5);
    S.cx.fillStyle = "#1a0b2e";
    for (let k = 0; k < Math.floor(w / 10); k++) {
      S.cx.beginPath();
      S.cx.arc(x + 6 + k * 10, y + 20, 4, 0, 7);
      S.cx.fill();
      S.cx.fillStyle = "#6b6f80";
      S.cx.fillRect(x + 5 + k * 10, y + 19 + ((f / 4 + k) % 2), 2, 2);
      S.cx.fillStyle = "#1a0b2e";
    }
    S.cx.fillStyle = "#ffd23f";
    S.cx.fillRect(x + w * 0.55, y - 1, 3, 3);
    S.cx.restore();
  }
  function drawPanzer(b) {
    if (blink(b)) return;
    S.cx.save();
    deadFx(b);
    let x = b.x,
      y = b.y;
    if (b.side) {
      S.cx.translate(b.x + b.w / 2 + [0, -3, 0, 3][b.side], b.y + b.h / 2 + (b.side === 2 ? 3 : 0));
      S.cx.rotate([0, -Math.PI / 2, Math.PI, Math.PI / 2][b.side]);
      x = -32;
      y = -15;
    }
    S.cx.save();
    if (b.face > 0) {
      S.cx.translate(2 * x + 64, 0);
      S.cx.scale(-1, 1);
    }
    S.cx.fillStyle = "#4f7a3a";
    S.cx.fillRect(x, y + 8, 64, 14);
    S.cx.fillStyle = "#3a5a2a";
    S.cx.fillRect(x + 16, y - 4, 32, 14);
    S.cx.fillRect(x - 18 + b.recoil, y + 1, 36, 6);
    S.cx.fillStyle = "#ff4f9a";
    S.cx.fillRect(x + 24, y - 9, 16, 5);
    S.cx.fillStyle = "#ffd23f";
    S.cx.fillRect(x + 30, y - 11, 4, 2);
    S.cx.fillStyle = "#1a0b2e";
    for (let k = 0; k < 6; k++) {
      S.cx.beginPath();
      S.cx.arc(x + 6 + k * 10.4, y + 25, 5, 0, 7);
      S.cx.fill();
    }
    S.cx.fillStyle = "#fff";
    S.cx.fillRect(x + 18, y, 6, 5);
    S.cx.fillStyle = "#1a0b2e";
    S.cx.fillRect(x + 18, y + 2, 3, 3);
    S.cx.fillStyle = "#1a0b2e";
    S.cx.fillRect(x + 17, y - 1, 8, 1);
    S.cx.restore();
    S.cx.restore();
  }
  function drawLebkuchen(b) {
    if (blink(b)) return;
    S.cx.save();
    deadFx(b);
    if (b.crouch) {
      const k = 1 - b.crouch / 45;
      S.cx.translate(b.x + b.w / 2 + (S.fr % 4 < 2 ? 1 : -1), b.y + b.h);
      S.cx.scale(1 + k * 0.15, 1 - k * 0.2);
      S.cx.translate(-b.x - b.w / 2, -b.y - b.h);
      S.cx.save();
      S.cx.fillStyle = S.fr % 8 < 4 ? "#ff4f2a" : "#ffd23f";
      S.cx.font = "bold 14px 'Lilita One', sans-serif";
      S.cx.textAlign = "center";
      S.cx.fillText("!", b.x + b.w / 2, b.y - 18);
      S.cx.restore();
    }
    S.cx.translate(b.x, b.y);
    S.cx.scale(46 / 56, 46 / 56);
    const x = 0,
      y = 0;
    S.cx.fillStyle = "#b5651d";
    S.cx.beginPath();
    S.cx.arc(x + 28, y + 14, 13, 0, 7);
    S.cx.fill();
    S.cx.fillRect(x + 12, y + 24, 32, 22);
    S.cx.fillRect(x + 2, y + 26, 12, 9);
    S.cx.fillRect(x + 42, y + 26, 12, 9);
    S.cx.fillRect(x + 12, y + 44, 12, 12);
    S.cx.fillRect(x + 32, y + 44, 12, 12);
    S.cx.fillStyle = "#ffffff";
    S.cx.fillRect(x + 21, y + 9, 5, 5);
    S.cx.fillRect(x + 31, y + 9, 5, 5);
    S.cx.fillRect(x + 4, y + 29, 8, 2);
    S.cx.fillRect(x + 44, y + 29, 8, 2);
    S.cx.fillRect(x + 12, y + 50, 12, 2);
    S.cx.fillRect(x + 32, y + 50, 12, 2);
    /* böser Blick: rot glühende Pupillen, V-Brauen, Zackenmaul */
    S.cx.fillStyle = S.fr % 40 < 20 ? "#ff1f1f" : "#ff5a2a";
    S.cx.fillRect(x + 23 + b.dir, y + 10, 2, 3);
    S.cx.fillRect(x + 32 + b.dir, y + 10, 2, 3);
    S.cx.fillStyle = "#1a0b2e";
    S.cx.beginPath();
    S.cx.moveTo(x + 18, y + 5);
    S.cx.lineTo(x + 28, y + 10);
    S.cx.lineTo(x + 28, y + 7);
    S.cx.lineTo(x + 19, y + 2);
    S.cx.fill();
    S.cx.beginPath();
    S.cx.moveTo(x + 38, y + 5);
    S.cx.lineTo(x + 28, y + 10);
    S.cx.lineTo(x + 28, y + 7);
    S.cx.lineTo(x + 37, y + 2);
    S.cx.fill();
    S.cx.fillRect(x + 20, y + 18, 16, 5);
    S.cx.fillStyle = "#ffffff";
    for (let k = 0; k < 4; k++) {
      S.cx.beginPath();
      S.cx.moveTo(x + 21 + k * 4, y + 18);
      S.cx.lineTo(x + 23 + k * 4, y + 21);
      S.cx.lineTo(x + 25 + k * 4, y + 18);
      S.cx.fill();
    }
    S.cx.fillStyle = "#8a4a14";
    S.cx.fillRect(x + 19, y + 16, 2, 2);
    S.cx.fillRect(x + 35, y + 16, 2, 2);
    S.cx.fillStyle = "#ff4f9a";
    [30, 37, 44].forEach((yy) => {
      S.cx.beginPath();
      S.cx.arc(x + 28, y + yy, 2.5, 0, 7);
      S.cx.fill();
    });
    S.cx.fillStyle = "#ffd23f";
    S.cx.beginPath();
    S.cx.moveTo(x + 16, y + 2);
    S.cx.lineTo(x + 18, y - 10);
    S.cx.lineTo(x + 23, y - 3);
    S.cx.lineTo(x + 28, y - 12);
    S.cx.lineTo(x + 33, y - 3);
    S.cx.lineTo(x + 38, y - 10);
    S.cx.lineTo(x + 40, y + 2);
    S.cx.fill();
    S.cx.restore();
  }
  function drawTomate(b) {
    if (blink(b)) return;
    S.cx.save();
    deadFx(b);
    const x = b.x,
      y = b.y,
      sq = b.sq ? 1 + b.sq / 30 : b.ground ? 1 : 0.9;
    S.cx.translate(x + 22, y + 40);
    S.cx.scale(sq, 1 / sq);
    S.cx.translate(-x - 22, -y - 40);
    S.cx.fillStyle = "#e8323c";
    S.cx.beginPath();
    S.cx.ellipse(x + 22, y + 22, 22, 18, 0, 0, 7);
    S.cx.fill();
    S.cx.fillStyle = "#ff8a8a";
    S.cx.beginPath();
    S.cx.ellipse(x + 12, y + 14, 5, 4, -0.5, 0, 7);
    S.cx.fill();
    S.cx.fillStyle = "#2e8b3d";
    S.cx.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = (k * Math.PI) / 5,
        r = k % 2 ? 4 : 12;
      S.cx.lineTo(x + 22 + Math.cos(a) * r, y + 5 + Math.sin(a) * r * 0.4);
    }
    S.cx.fill();
    S.cx.fillStyle = "#ffd23f";
    S.cx.beginPath();
    S.cx.moveTo(x + 10, y + 2);
    S.cx.lineTo(x + 12, y - 10);
    S.cx.lineTo(x + 17, y - 3);
    S.cx.lineTo(x + 22, y - 12);
    S.cx.lineTo(x + 27, y - 3);
    S.cx.lineTo(x + 32, y - 10);
    S.cx.lineTo(x + 34, y + 2);
    S.cx.fill();
    const lx = S.P.x + 8 > x + 22 ? 1 : -1;
    S.cx.fillStyle = "#fff";
    S.cx.fillRect(x + 12, y + 18, 7, 7);
    S.cx.fillRect(x + 25, y + 18, 7, 7);
    S.cx.fillStyle = "#1a0b2e";
    S.cx.fillRect(x + 14 + lx * 2, y + 20, 3, 4);
    S.cx.fillRect(x + 27 + lx * 2, y + 20, 3, 4);
    S.cx.fillRect(x + 11, y + 15, 8, 2);
    S.cx.fillRect(x + 25, y + 15, 8, 2);
    S.cx.fillRect(x + 16, y + 30, 12, 2);
    S.cx.restore();
  }
  function drawSaege(b) {
    if (blink(b)) return;
    S.cx.save();
    deadFx(b);
    const x = b.x,
      y = b.y;
    if (b.st !== "dizzy") {
      S.cx.save();
      S.cx.translate(x + b.w / 2, y - 2);
      S.cx.rotate(S.fr * (b.st === "charge" ? 0.6 : 0.3));
      S.cx.fillStyle = "#cfd6e6";
      S.cx.beginPath();
      for (let k = 0; k < 16; k++) {
        const a = (k * Math.PI) / 8,
          rr = k % 2 ? 9 : 13;
        S.cx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      S.cx.fill();
      S.cx.fillStyle = "#6b6f80";
      S.cx.beginPath();
      S.cx.arc(0, 0, 4, 0, 7);
      S.cx.fill();
      S.cx.restore();
    }
    S.cx.fillStyle = "#6b6f80";
    S.cx.fillRect(x, y + 4, b.w, 20);
    S.cx.fillStyle = "#9aa3b8";
    S.cx.fillRect(x + 2, y + 6, b.w - 4, 4);
    S.cx.fillStyle = b.st === "aim" ? (S.fr % 8 < 4 ? "#ff4f2a" : "#ffd23f") : b.st === "dizzy" ? "#7ef9ff" : "#ff4f2a";
    S.cx.fillRect(x + (b.face < 0 ? 4 : b.w - 16), y + 12, 12, 5);
    S.cx.fillStyle = "#1a0b2e";
    for (let k = 0; k < 4; k++) {
      S.cx.beginPath();
      S.cx.arc(x + 6 + k * 9.5, y + 26, 4, 0, 7);
      S.cx.fill();
    }
    if (b.st === "dizzy") {
      for (let k = 0; k < 3; k++) {
        const a = S.fr * 0.12 + k * 2.1;
        S.cx.fillStyle = "#ffd23f";
        S.cx.font = "10px sans-serif";
        S.cx.fillText("★", x + b.w / 2 + Math.cos(a) * 16 - 4, y - 6 + Math.sin(a) * 4);
      }
    }
    S.cx.restore();
  }
  function drawKraehe(b) {
    if (blink(b)) return;
    S.cx.save();
    deadFx(b);
    const x = b.x,
      y = b.y,
      flap = Math.sin(S.fr * (b.st === "tired" ? 0.1 : 0.35)) > 0;
    if (b.st === "tired") {
      S.cx.fillStyle = "#6b3e1f";
      S.cx.fillRect(x + 18, y + 26, 12, 40);
      S.cx.fillStyle = "#ff4f2a";
      S.cx.fillRect(x + 16, y + 26, 16, 4);
    }
    if ((b.st === "warn" || b.st === "swoop") && b.tx !== undefined) {
      S.cx.fillStyle = S.fr % 8 < 4 ? "rgba(255,79,42,.8)" : "rgba(255,230,0,.8)";
      S.cx.beginPath();
      S.cx.ellipse(b.tx + b.w / 2, FLOOR - 2, 22, 4, 0, 0, 7);
      S.cx.fill();
    }
    const warn = b.st === "warn" && S.fr % 4 < 2;
    S.cx.fillStyle = warn ? "#ff4f2a" : "#2a1a40";
    S.cx.beginPath();
    S.cx.ellipse(x + 24, y + 16, 22, 12, 0, 0, 7);
    S.cx.fill();
    S.cx.beginPath();
    S.cx.moveTo(x + 12, y + 12);
    S.cx.lineTo(x + 26, flap ? y - 18 : y + 34);
    S.cx.lineTo(x + 36, y + 12);
    S.cx.fill();
    S.cx.beginPath();
    S.cx.arc(x + 6, y + 8, 9, 0, 7);
    S.cx.fill();
    S.cx.fillStyle = "#ffd23f";
    S.cx.beginPath();
    S.cx.moveTo(x - 2, y + 6);
    S.cx.lineTo(x - 14, y + 10);
    S.cx.lineTo(x - 2, y + 12);
    S.cx.fill();
    S.cx.fillStyle = "#fff";
    S.cx.fillRect(x + 2, y + 4, 5, 5);
    S.cx.fillStyle = "#ff4f2a";
    S.cx.fillRect(x + 3, y + 5, 3, 3);
    S.cx.fillStyle = "#1a0b2e";
    S.cx.fillRect(x, y + 1, 8, 2);
    S.cx.fillStyle = "#2a1a40";
    S.cx.beginPath();
    S.cx.moveTo(x + 44, y + 12);
    S.cx.lineTo(x + 56, y + 6);
    S.cx.lineTo(x + 54, y + 20);
    S.cx.fill();
    if (b.st === "tired") {
      S.cx.fillStyle = "#ffd23f";
      S.cx.font = "11px 'Lilita One', sans-serif";
      S.cx.textAlign = "center";
      S.cx.fillText("▼ JETZT DRAUF! ▼", x + 24, y - 22 + Math.sin(S.fr * 0.2) * 2);
      S.cx.textAlign = "left";
      S.cx.fillStyle = "#7ef9ff";
      S.cx.font = "10px sans-serif";
      S.cx.fillText("z", x + 20, y - 4 - (S.fr % 30) / 4);
      S.cx.fillText("Z", x + 30, y - 10 - (S.fr % 30) / 4);
    }
    S.cx.restore();
  }
  function drawMixer(b) {
    if (blink(b)) return;
    S.cx.save();
    deadFx(b);
    const x = b.x,
      y = b.y;
    S.cx.fillStyle = "rgba(126,249,255,.35)";
    S.cx.fillRect(x + 6, y + 8, 34, 34);
    S.cx.strokeStyle = "#cfd6e6";
    S.cx.lineWidth = 2;
    S.cx.strokeRect(x + 6, y + 8, 34, 34);
    const fill = b.st === "suck" ? 30 : 16;
    S.cx.fillStyle = "#ff8a3c";
    S.cx.fillRect(x + 8, y + 40 - fill, 30, fill);
    S.cx.fillStyle = "#e8323c";
    for (let k = 0; k < 4; k++)
      S.cx.fillRect(x + 10 + ((S.fr * 0.7 + k * 9) % 26), y + 40 - fill + ((k * 7 + S.fr * 0.3) % fill), 4, 4);
    S.cx.save();
    S.cx.translate(x + 23, y + 36);
    S.cx.scale(Math.cos(b.spin), 1);
    S.cx.fillStyle = "#e8e8ff";
    S.cx.fillRect(-12, -1, 24, 2);
    S.cx.restore();
    S.cx.fillStyle = "#3a3a5a";
    S.cx.fillRect(x + 2, y, 42, 9);
    S.cx.fillStyle = "#ff4f9a";
    S.cx.fillRect(x + 18, y - 5, 10, 5);
    S.cx.fillStyle = "#6b6f80";
    S.cx.fillRect(x + 2, y + 42, 42, 18);
    S.cx.fillStyle = "#ffd23f";
    S.cx.fillRect(x + 8, y + 48, 6, 6);
    S.cx.fillStyle = "#ff4f2a";
    S.cx.fillRect(x + 20, y + 48, 6, 6);
    S.cx.fillStyle = "#7ef9ff";
    S.cx.fillRect(x + 32, y + 48, 6, 6);
    S.cx.fillStyle = "#fff";
    S.cx.fillRect(x + 12, y + 16, 8, 8);
    S.cx.fillRect(x + 26, y + 16, 8, 8);
    S.cx.fillStyle = "#1a0b2e";
    const lx = S.P.x + 8 > x + 23 ? 2 : -1;
    S.cx.fillRect(x + 15 + lx, y + 18, 3, 4);
    S.cx.fillRect(x + 29 + lx, y + 18, 3, 4);
    S.cx.fillRect(x + 11, y + 13, 9, 2);
    S.cx.fillRect(x + 26, y + 13, 9, 2);
    if (b.st === "suck") {
      S.cx.strokeStyle = "rgba(255,255,255,.5)";
      S.cx.lineWidth = 1;
      for (let k = 0; k < 5; k++) {
        const r = 30 + ((S.fr * 2 + k * 20) % 100);
        S.cx.beginPath();
        S.cx.arc(x + 23, y + 30, Math.max(1, 130 - r), 0, 7);
        S.cx.stroke();
      }
    }
    S.cx.restore();
  }
  /* Chefkoch Krawall: eigene Figur, großer Bauch, hohe Mütze, Schnurrbart, rote Halstuch-Schleife */
  function drawKoch(b) {
    if (blink(b)) return;
    S.cx.save();
    deadFx(b);
    const x = b.x,
      f = b.face,
      tired = b.st === "tired",
      angry = b.st === "angry" || b.phase === 3,
      y = FLOOR - 74 + (b.y - (FLOOR - b.h));
    S.cx.save();
    if (f > 0) {
      S.cx.translate(2 * x + b.w, 0);
      S.cx.scale(-1, 1);
    }
    if (tired) {
      S.cx.translate(0, FLOOR);
      S.cx.scale(1, 50 / 74);
      S.cx.translate(0, -FLOOR);
    }
    const bob = tired ? Math.sin(S.fr * 0.1) * 1.5 : 0;
    /* Beine + Schuhe */
    S.cx.fillStyle = "#2a2a3a";
    S.cx.fillRect(x + 12, y + 62, 9, 10);
    S.cx.fillRect(x + 28, y + 62, 9, 10);
    S.cx.fillStyle = "#1a0b2e";
    S.cx.fillRect(x + 9, y + 70, 13, 4);
    S.cx.fillRect(x + 27, y + 70, 13, 4);
    /* Bauch + Jacke */
    S.cx.fillStyle = "#ffffff";
    S.cx.beginPath();
    S.cx.ellipse(x + 24, y + 48 + bob, 22, 18, 0, 0, 7);
    S.cx.fill();
    S.cx.fillRect(x + 6, y + 32 + bob, 36, 16);
    S.cx.fillStyle = "#cfd6e6";
    [40, 48, 56].forEach((yy) => {
      S.cx.beginPath();
      S.cx.arc(x + 20, y + yy + bob, 1.8, 0, 7);
      S.cx.fill();
    });
    /* Schürze */
    S.cx.fillStyle = "#e8e8f0";
    S.cx.fillRect(x + 12, y + 50 + bob, 24, 14);
    S.cx.fillStyle = "#ff4f2a";
    S.cx.fillRect(x + 12, y + 50 + bob, 24, 2);
    /* Arme */
    const arm = b.arm > 0;
    S.cx.fillStyle = "#ffffff";
    S.cx.fillRect(x - 2, y + 34 + bob, 10, 8);
    S.cx.fillStyle = "#8a5a3a";
    S.cx.fillRect(arm ? x - 10 : x - 4, arm ? y + 22 : y + 40 + bob, 7, 7);
    S.cx.fillStyle = "#ffffff";
    S.cx.fillRect(x + 40, y + 34 + bob, 8, 8);
    S.cx.fillStyle = "#8a5a3a";
    S.cx.fillRect(x + 42, y + 42 + bob, 7, 6);
    /* Kopf */
    S.cx.fillStyle = "#8a5a3a";
    S.cx.beginPath();
    S.cx.arc(x + 24, y + 22 + bob, 12, 0, 7);
    S.cx.fill();
    S.cx.fillStyle = "#ff4f2a";
    S.cx.beginPath();
    S.cx.moveTo(x + 14, y + 32 + bob);
    S.cx.lineTo(x + 24, y + 36 + bob);
    S.cx.lineTo(x + 34, y + 32 + bob);
    S.cx.lineTo(x + 24, y + 40 + bob);
    S.cx.fill();
    /* Gesicht */
    S.cx.fillStyle = "#fff";
    S.cx.fillRect(x + 15, y + 17 + bob, 6, 5);
    S.cx.fillRect(x + 25, y + 17 + bob, 6, 5);
    S.cx.fillStyle = "#1a0b2e";
    S.cx.fillRect(x + 15, y + 18 + bob, 3, 3);
    S.cx.fillRect(x + 25, y + 18 + bob, 3, 3);
    S.cx.fillStyle = "#1a0b2e";
    if (angry) {
      S.cx.fillRect(x + 14, y + 13 + bob, 8, 2);
      S.cx.fillRect(x + 25, y + 15 + bob, 8, 2);
    } else {
      S.cx.fillRect(x + 14, y + 14 + bob, 8, 2);
      S.cx.fillRect(x + 25, y + 14 + bob, 8, 2);
    }
    S.cx.fillStyle = "#2a1a1a";
    S.cx.beginPath();
    S.cx.moveTo(x + 13, y + 27 + bob);
    S.cx.quadraticCurveTo(x + 18, y + 23 + bob, x + 23, y + 26 + bob);
    S.cx.quadraticCurveTo(x + 28, y + 23 + bob, x + 33, y + 27 + bob);
    S.cx.quadraticCurveTo(x + 23, y + 30 + bob, x + 13, y + 27 + bob);
    S.cx.fill();
    if (tired) {
      S.cx.fillStyle = "#1a0b2e";
      S.cx.beginPath();
      S.cx.ellipse(x + 23, y + 31 + bob, 3, 2, 0, 0, 7);
      S.cx.fill();
    }
    /* Mütze */
    S.cx.fillStyle = "#ffffff";
    S.cx.fillRect(x + 12, y + 6 + bob, 24, 6);
    S.cx.beginPath();
    S.cx.arc(x + 16, y + 2 + bob, 7, 0, 7);
    S.cx.arc(x + 24, y - 2 + bob, 8, 0, 7);
    S.cx.arc(x + 32, y + 2 + bob, 7, 0, 7);
    S.cx.fill();
    S.cx.fillStyle = "#e0e4ee";
    S.cx.fillRect(x + 12, y + 10 + bob, 24, 2);
    if (tired) {
      S.cx.fillStyle = "#7ef9ff";
      const s = b.sweat % 30;
      S.cx.beginPath();
      S.cx.arc(x + 36, y + 14 + s * 0.6 + bob, 2, 0, 7);
      S.cx.fill();
      S.cx.beginPath();
      S.cx.arc(x + 12, y + 18 + ((s + 15) % 30) * 0.6 + bob, 1.6, 0, 7);
      S.cx.fill();
    }
    S.cx.restore();
    if (tired) {
      S.cx.fillStyle = "#ffd23f";
      S.cx.font = "11px 'Lilita One', sans-serif";
      S.cx.textAlign = "center";
      S.cx.fillText("▼ JETZT! ▼", x + b.w / 2, b.y - 18 + Math.sin(S.fr * 0.2) * 2);
    }
    S.cx.restore();
  }
  /* Passenger Princess Evelyn: lange braune Haare, Krönchen, Sonnenbrille im Haar, rosa Kleid – eigene Figur */
  function drawPrinz(b) {
    if (blink(b)) return;
    S.cx.save();
    deadFx(b);
    const x = b.x,
      f = b.face,
      tired = b.st === "tired",
      angry = b.st === "angry" || b.phase === 3,
      y = FLOOR - 74 + (b.y - (FLOOR - b.h));
    S.cx.save();
    if (f > 0) {
      S.cx.translate(2 * x + b.w, 0);
      S.cx.scale(-1, 1);
    }
    if (tired) {
      S.cx.translate(0, FLOOR);
      S.cx.scale(1, 50 / 74);
      S.cx.translate(0, -FLOOR);
    }
    const bob = tired ? Math.sin(S.fr * 0.1) * 1.5 : Math.sin(S.fr * 0.08) * 1;
    const HAIR = "#6b3e1f",
      SKIN = "#f1c7a0";
    /* Haare hinten (lang) */
    S.cx.fillStyle = HAIR;
    S.cx.beginPath();
    S.cx.ellipse(x + 24, y + 30 + bob, 16, 22, 0, 0, 7);
    S.cx.fill();
    S.cx.fillRect(x + 9, y + 26 + bob, 30, 22);
    /* Beine + Schuhe */
    S.cx.fillStyle = SKIN;
    S.cx.fillRect(x + 16, y + 62, 5, 9);
    S.cx.fillRect(x + 27, y + 62, 5, 9);
    S.cx.fillStyle = "#ff4f9a";
    S.cx.fillRect(x + 13, y + 69, 10, 5);
    S.cx.fillRect(x + 26, y + 69, 10, 5);
    /* Kleid */
    S.cx.fillStyle = "#ff4f9a";
    S.cx.beginPath();
    S.cx.moveTo(x + 15, y + 36 + bob);
    S.cx.lineTo(x + 33, y + 36 + bob);
    S.cx.lineTo(x + 44, y + 64);
    S.cx.lineTo(x + 4, y + 64);
    S.cx.fill();
    S.cx.fillStyle = "#ff9ac8";
    S.cx.fillRect(x + 6, y + 60, 36, 4);
    S.cx.fillStyle = "#ffd23f";
    [12, 24, 36].forEach((xx) => S.cx.fillRect(x + xx - 1, y + 52, 2, 2));
    S.cx.fillStyle = "#ffd23f";
    S.cx.fillRect(x + 15, y + 42 + bob, 18, 2);
    /* Arme */
    const arm = b.arm > 0;
    S.cx.fillStyle = SKIN;
    S.cx.fillRect(arm ? x - 6 : x + 8, arm ? y + 26 : y + 38 + bob, 6, arm ? 12 : 14);
    S.cx.fillRect(x + 34, y + 38 + bob, 6, 14);
    S.cx.fillStyle = "#c0397b";
    S.cx.fillRect(x + 36, y + 50 + bob, 9, 8);
    S.cx.strokeStyle = "#ffd23f";
    S.cx.lineWidth = 1;
    S.cx.beginPath();
    S.cx.arc(x + 40.5, y + 50 + bob, 3, Math.PI, 0);
    S.cx.stroke(); /* Handtasche */
    /* Kopf */
    S.cx.fillStyle = SKIN;
    S.cx.beginPath();
    S.cx.arc(x + 24, y + 22 + bob, 11, 0, 7);
    S.cx.fill();
    /* Pony + Seitenhaare */
    S.cx.fillStyle = HAIR;
    S.cx.beginPath();
    S.cx.arc(x + 24, y + 17 + bob, 12, Math.PI, 0);
    S.cx.fill();
    S.cx.fillRect(x + 11, y + 15 + bob, 5, 20);
    S.cx.fillRect(x + 32, y + 15 + bob, 5, 20);
    /* Sonnenbrille im Haar */
    S.cx.fillStyle = "#1a0b2e";
    S.cx.fillRect(x + 15, y + 8 + bob, 7, 4);
    S.cx.fillRect(x + 26, y + 8 + bob, 7, 4);
    S.cx.fillRect(x + 22, y + 9 + bob, 4, 1);
    /* Krönchen */
    S.cx.fillStyle = "#ffd23f";
    S.cx.beginPath();
    S.cx.moveTo(x + 16, y + 6 + bob);
    S.cx.lineTo(x + 18, y - 2 + bob);
    S.cx.lineTo(x + 21, y + 3 + bob);
    S.cx.lineTo(x + 24, y - 4 + bob);
    S.cx.lineTo(x + 27, y + 3 + bob);
    S.cx.lineTo(x + 30, y - 2 + bob);
    S.cx.lineTo(x + 32, y + 6 + bob);
    S.cx.fill();
    S.cx.fillStyle = "#ff4f9a";
    S.cx.fillRect(x + 23, y - 1 + bob, 2, 2);
    /* Gesicht */
    S.cx.fillStyle = "#fff";
    S.cx.fillRect(x + 17, y + 19 + bob, 5, 4);
    S.cx.fillRect(x + 26, y + 19 + bob, 5, 4);
    S.cx.fillStyle = "#4a2a10";
    S.cx.fillRect(x + 18, y + 20 + bob, 3, 3);
    S.cx.fillRect(x + 27, y + 20 + bob, 3, 3);
    S.cx.fillStyle = "#1a0b2e";
    if (angry) {
      S.cx.fillRect(x + 16, y + 16 + bob, 6, 1.5);
      S.cx.fillRect(x + 26, y + 17 + bob, 6, 1.5);
    } else {
      S.cx.fillRect(x + 16, y + 18 + bob, 1, 2);
      S.cx.fillRect(x + 31, y + 18 + bob, 1, 2);
    } /* Wimpern */
    S.cx.fillStyle = "rgba(255,79,154,.45)";
    S.cx.fillRect(x + 15, y + 25 + bob, 4, 2);
    S.cx.fillRect(x + 29, y + 25 + bob, 4, 2);
    S.cx.fillStyle = "#e8323c";
    if (tired) {
      S.cx.beginPath();
      S.cx.ellipse(x + 24, y + 29 + bob, 2.5, 2, 0, 0, 7);
      S.cx.fill();
    } else {
      S.cx.beginPath();
      S.cx.arc(x + 24, y + 27 + bob, 3.5, 0, Math.PI);
      S.cx.fill();
    }
    if (tired) {
      S.cx.fillStyle = "#7ef9ff";
      const s = b.sweat % 30;
      S.cx.beginPath();
      S.cx.arc(x + 36, y + 14 + s * 0.6 + bob, 2, 0, 7);
      S.cx.fill();
    }
    S.cx.restore();
    if (tired) {
      S.cx.fillStyle = "#ffd23f";
      S.cx.font = "11px 'Lilita One', sans-serif";
      S.cx.textAlign = "center";
      S.cx.fillText("▼ JETZT! ▼", x + b.w / 2, b.y - 18 + Math.sin(S.fr * 0.2) * 2);
    }
    S.cx.restore();
  }
  function drawPrinzFace(x, y) {
    S.cx.fillStyle = "#6b3e1f";
    S.cx.beginPath();
    S.cx.ellipse(x + 10, y + 12, 13, 15, 0, 0, 7);
    S.cx.fill();
    S.cx.fillStyle = "#f1c7a0";
    S.cx.beginPath();
    S.cx.arc(x + 10, y + 11, 8, 0, 7);
    S.cx.fill();
    S.cx.fillStyle = "#6b3e1f";
    S.cx.beginPath();
    S.cx.arc(x + 10, y + 7, 9, Math.PI, 0);
    S.cx.fill();
    S.cx.fillStyle = "#ffd23f";
    S.cx.beginPath();
    S.cx.moveTo(x + 4, y - 1);
    S.cx.lineTo(x + 6, y - 6);
    S.cx.lineTo(x + 10, y - 2);
    S.cx.lineTo(x + 14, y - 6);
    S.cx.lineTo(x + 16, y - 1);
    S.cx.fill();
    S.cx.fillStyle = "#4a2a10";
    S.cx.fillRect(x + 6, y + 9, 2, 2);
    S.cx.fillRect(x + 12, y + 9, 2, 2);
    S.cx.fillStyle = "#e8323c";
    S.cx.beginPath();
    S.cx.arc(x + 10, y + 14, 2.5, 0, Math.PI);
    S.cx.fill();
    if (S.fr % 160 < 50) {
      S.cx.fillStyle = "#fff";
      S.cx.font = "bold 8px Nunito, sans-serif";
      S.cx.fillText("Knuddel mich! Hihi!", x + 24, y + 4);
    }
  }
  function drawKochFace(x, y) {
    S.cx.fillStyle = "#8a5a3a";
    S.cx.beginPath();
    S.cx.arc(x + 10, y + 10, 10, 0, 7);
    S.cx.fill();
    S.cx.fillStyle = "#fff";
    S.cx.beginPath();
    S.cx.arc(x + 6, y - 4, 6, 0, 7);
    S.cx.arc(x + 14, y - 6, 7, 0, 7);
    S.cx.fill();
    S.cx.fillStyle = "#fff";
    S.cx.fillRect(x + 11, y + 6, 4, 4);
    S.cx.fillStyle = "#1a0b2e";
    S.cx.fillRect(x + 13, y + 7, 2, 2);
    S.cx.fillRect(x + 10, y + 4, 6, 1);
    S.cx.fillStyle = "#2a1a1a";
    S.cx.fillRect(x + 8, y + 13, 10, 3);
  }

  /* ---------- Schleife ---------- */
  function step() {
    if (S.shakeT > 0) S.shakeT--;
    else S.shakeA = 0;
    if (S.flash > 0) S.flash--;
    if (S.banner > 0 && !S.dead) S.banner--;
    stepParticles();
    if (S.dead) {
      stepDead();
      return;
    }
    if (S.fin) {
      stepFin();
      S.fr++;
      return;
    }
    if (S.MODE === "car") stepCar();
    else if (S.MODE === "fly") stepFly();
    else stepRun();
  }
  S.paused = false;
  function loop(t) {
    if (S.stopped) return;
    S.raf = requestAnimationFrame(loop);
    if (!S.last) S.last = t;
    S.acc += Math.min(100, t - S.last);
    S.last = t;
    if (S.paused) {
      S.acc = 0;
      draw();
      drawPause();
      return;
    }
    while (S.acc >= 1000 / 60) {
      step();
      S.acc -= 1000 / 60;
    }
    draw();
  }
  function drawPause() {
    S.cx.save();
    S.cx.fillStyle = "rgba(13,5,32,.86)";
    S.cx.fillRect(0, 0, S.VW, VH);
    S.cx.fillStyle = "#ffd23f";
    S.cx.textAlign = "center";
    S.cx.font = "bold 28px Nunito, sans-serif";
    S.cx.fillText("PAUSE", S.VW / 2, VH / 2 - 6);
    S.cx.fillStyle = "#fff";
    S.cx.font = "bold 11px Nunito, sans-serif";
    S.cx.fillText("Tippen oder ▶ drücken zum Weiterspielen", S.VW / 2, VH / 2 + 18);
    S.cx.restore();
  }
  load();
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
    if (S.L.jarAt) S.JAR = { x: S.L.jarAt[0], y: S.L.jarAt[1] - 26 };
    const bad = (x) =>
      (S.L.spikes || []).some(([a, b]) => x > a - 24 && x < b + 24) ||
      (S.L.crush || []).some(([a, b]) => x > a - 20 && x < b + 20) ||
      (S.L.trees || []).some(([t]) => Math.abs(x - t) < 40);
    for (let d = 0; d < 400 && !S.JAR; d += 10)
      for (const x of [S.W * 0.35 + d, S.W * 0.35 - d]) {
        const f = S.F.find((f) => !f.t && f.y === FLOOR && x > f.x + 12 && x < f.x + f.w - 12);
        if (f && !bad(x) && x > 80) {
          S.JAR = { x, y: FLOOR - 26 };
          break;
        }
      }
  }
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
      trackY: (x) => trackY(x),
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
      step,
      draw,
      die,
      finish,
      setCp(x, y) {
        S.cpt = { x, y: y || FLOOR };
        load();
      },
    },
  };
  return S.api;
}
