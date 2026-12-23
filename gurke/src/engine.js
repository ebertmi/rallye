/* Rette die Gurke – Spiel-Engine.
   Drei Spielarten: "run" (Jump'n'Run, scrollt), "car" (Auto mit Schanzen und Nitro), "fly" (fliegender Teppich).
   Alles selbst gezeichnet auf einem 400 x 240 Canvas. */
import { AU } from "./audio.js";
import { drawCape } from "./levels.js";
let VW = 400;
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

export function runLevel(cv, L, ui) {
  const cx = cv.getContext("2d");
  const dpr = Math.min(
    2,
    window.devicePixelRatio || 1,
  ); /* Pixel-Art braucht nicht mehr, spart auf Handys viel Füllarbeit */
  /* Spielbild füllt die Fläche: bei breitem Bildschirm sieht man mehr von der Welt (Boss-Arenen bleiben 400 breit) */
  const ARENA = (L.w || 400) <= 400;
  function fitView() {
    const r = cv.getBoundingClientRect(),
      asp = r.width > 50 && r.height > 50 ? r.width / r.height : 400 / 240;
    const nv = ARENA ? 400 : Math.max(400, Math.min(680, Math.round(VH * asp)));
    VW = nv;
    cv.width = Math.round(VW * dpr);
    cv.height = VH * dpr;
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.imageSmoothingEnabled = false;
  }
  VW = 400;
  fitView();
  const onResize = () => {
    if (!stopped) fitView();
  };
  addEventListener("resize", onResize);
  setTimeout(onResize, 60);
  const keys = ui.keys,
    sfx = ui.sfx,
    CAPE = ui.cape || 0,
    T = THEMES[L.theme] || THEMES[0];
  const W = L.w || 400,
    MODE = L.mode || "run";
  const SPD = 2.4,
    JV = -8.2;
  /* Superkräfte: Doppelsprung (ab 1-4), Gleiter (mit Cape), Zeitlupe (Teppich), Einmachglas (Extra-Leben) */
  const PW = ui.powers || {};
  let JAR = null,
    jarSt = 0,
    inv = 0,
    bt = 0,
    btN = 3,
    btCd = 0,
    MEGA = null,
    megaT = 0,
    megaAt =
      8 +
      Math.floor(
        Math.random() * 5,
      ); /* nach 8–12 Toden taucht die MEGA-GURKE als Hilfe auf */ /* MEGA-GURKE: 3x so groß für 15 s */
  let deaths = 0,
    fr = 0,
    dead = 0,
    fin = 0,
    finT = 0,
    raf = 0,
    last = 0,
    acc = 0,
    stopped = false;
  let TY = [],
    tyT = 0,
    NB = [],
    camY = 0,
    PK = (L.pickles || []).map(([x, y]) => ({ x, y, got: false })),
    pickles = 0,
    TRA = (L.tramps || []).map(([x, y]) => ({ x, y, sq: 0 }));
  let cam = 0,
    camV = 0,
    shakeT = 0,
    shakeA = 0,
    irisT = 0,
    cpt = null,
    flash = 0,
    banner = 40;
  let P, F, SP, CR, SW, BD, MP, FL, TH, PR, FO, TRS, BI, TW, TK, BS, D, CPS, DR, TRK, OB, C, G, gs, wind, slow;
  let PT = [],
    FX = [],
    SPL = [],
    SCR = [],
    KO = null,
    CF = [],
    RING = [];
  const RAINBOW = ["#ff4f9a", "#ffd23f", "#7ef9ff", "#7fd66b", "#ff4f2a", "#b46cff", "#ffffff"];
  /* Splatter: Tropfen fliegen, Flecken bleiben ein paar Sekunden am Boden, bei Bossen auch auf dem Bildschirm */
  function splat(x, y, cols, big) {
    const n = big ? 60 : 40;
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2,
        v = (big ? 2 : 1.2) + Math.random() * (big ? 5 : 3.2);
      PT.push({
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
    const gy = MODE === "fly" ? y + 10 : gs < 0 ? y : FLOOR;
    const blobs = [];
    for (let k = 0; k < (big ? 14 : 10); k++)
      blobs.push([
        (Math.random() - 0.5) * (big ? 90 : 54),
        (Math.random() - 0.5) * 3,
        3 + Math.random() * (big ? 9 : 7),
        cols[k % cols.length],
      ]);
    SPL.push({ x, y: gy, blobs, life: big ? 360 : 240, max: big ? 360 : 240 });
    if (big) {
      for (let k = 0; k < 7; k++)
        SCR.push({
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
    SPL.forEach((s) => {
      cx.globalAlpha = Math.min(1, s.life / 60) * 0.85;
      s.blobs.forEach(([dx, dy, r, c]) => {
        cx.fillStyle = c;
        cx.beginPath();
        cx.ellipse(s.x + dx, s.y + dy, r, r * 0.35, 0, 0, 7);
        cx.fill();
      });
    });
    cx.globalAlpha = 1;
  }
  function drawScreenSplats() {
    SCR.forEach((s) => {
      const t = s.life / s.max;
      cx.globalAlpha = Math.min(1, t * 2) * 0.7;
      cx.fillStyle = s.c;
      cx.beginPath();
      cx.arc(s.x, s.y + (1 - t) * 14, s.r, 0, 7);
      cx.fill();
      s.dr.forEach(([dx, sp, r]) => {
        cx.beginPath();
        cx.arc(s.x + dx * s.r, s.y + s.r * 0.6 + (1 - t) * s.max * sp * 0.5, r, 0, 7);
        cx.fill();
      });
    });
    cx.globalAlpha = 1;
  }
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
  let rng = 1;
  const rnd = () => (rng = (rng * 16807) % 2147483647) / 2147483647;

  /* ---------- Hintergrund: vorberechnete Deko je Level ---------- */
  rng = 7 + (L.seed || L.name.length * 31);
  const DECO = [];
  for (let k = 0; k < 40; k++) DECO.push({ x: rnd() * Math.max(W, 800), y: rnd(), s: rnd(), t: rnd() });
  const STARS = [];
  for (let k = 0; k < 40; k++) STARS.push({ x: rnd() * VW, y: rnd() * 150, s: rnd() });

  /* ---------- Laden / Neustart ---------- */
  function load() {
    fr = 0;
    G = L.g || 0.5;
    gs = 1;
    wind = 0;
    slow = 0;
    PR = [];
    TY = [];
    tyT = L.tires ? 120 : 0;
    flash = 0;
    KO = null;
    CF = [];
    RING = [];
    const sx = cpt ? cpt.x : L.spawn || 20,
      sy = cpt ? cpt.y : L.spawnY || FLOOR;
    P = {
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
    inv = 0;
    bt = 0;
    btN = L.boss ? 3 : 4;
    btCd = 0;
    megaT = 0;
    if (L.mega) MEGA = { x: L.mega[0], y: FLOOR - 30, got: false };
    F = (L.floor || []).map(([a, b, t, y]) => ({
      x: a,
      w: b - a,
      y: y || FLOOR,
      h: y && y < FLOOR ? 10 : 60,
      t: t || 0,
      fall: false,
      vy: 0,
      st: 0,
    }));
    (L.roof || []).forEach(([a, b]) =>
      F.push({ x: a, w: b - a, y: -20, h: (L.roofY || 40) + 20, t: 0, fall: false, vy: 0, st: 0, roof: 1 }),
    );
    SP = (L.spikes || []).map(([a, b, t, y, back]) => ({
      x: a,
      w: b - a,
      t: t || 0,
      h: t ? 0 : 10,
      y: y || FLOOR,
      back: back || 0,
    })); /* back = n: klappt erst hoch, wenn die Tür n-mal gesprungen ist und man zurück nach links läuft */
    CR = [];
    (L.crush || []).forEach(([a, b, t, back, stack]) => {
      const c = { x: a, w: b - a, h: 25, y: -40, t, back: back || 0, on: false, vy: 0, done: false, gy: FLOOR - 25 };
      CR.push(c);
      if (stack)
        CR.push({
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
    SW = (L.saws || []).map(([x, y, r, ax, ay, per, ph, kind]) => ({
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
    BD = (L.boards || []).map(([x, w, x2, sp]) => ({ x, w, x2, sp, go: false, y: FLOOR, h: 6 }));
    MP = (L.mps || [])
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
        (L.plats || []).map(([x, y, w, ax, ay, per, ph]) => ({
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
    FL = (L.flames || []).map(([x, dir, len, per, on, ph, y]) => ({ x, dir, len, per, on, ph, y: y || FLOOR }));
    TH = (L.throwers || []).map(([x, y, every, ph]) => ({
      x,
      y,
      every: Math.round((every * (L.throwSlow || 1)) / EASE),
      ph: ph || 0,
      arm: 0,
    }));
    TK = (L.tanks || []).map(([x, w, a, b, sp, every]) => ({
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
    FO = (L.foes || []).map(([x, a, b, sp, kind, y]) => ({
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
    TRS = [];
    (L.trees || []).forEach(([x, n, regrow, ahead]) => {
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
      TRS.push(tr);
    });
    DR = (L.drops || []).map(([x, every, ph]) => ({
      x,
      every: Math.round((every / EASE) * (MODE === "fly" ? 1.25 : 1)),
      ph: ph || 0,
    }));
    CPS = (L.cps || []).map(([x, y]) => ({ x, y: y || FLOOR, on: cpt && cpt.x >= x }));
    D = L.door
      ? {
          x: L.door.x,
          y: L.door.y,
          hops: (L.door.hops || (L.door.run ? [[">", L.door.run, L.door.to, L.door.y]] : [])).map((h) => h.slice()),
          moving: false,
          moved: 0,
          tx: 0,
          ty: 0,
        }
      : null;
    if (D && cpt && cpt.dm)
      for (let k = 0; k < cpt.dm && D.hops.length; k++) {
        const h = D.hops.shift();
        D.x = h[2];
        D.y = h[3];
        D.moved++;
      }
    BS = L.boss ? makeBoss(L.boss) : null;
    BZ = null;
    ROCK = [];
    if (P) P.baz = 0;
    if (ui.arm) ui.arm(MODE === "fly" ? btN : L.tower ? 1 : 0, MODE === "fly" ? "⏳" : L.tower ? "⤓" : undefined);
    if (MODE === "run" && !L.roof && !L.water && deaths >= megaAt && !(MEGA && L.mega)) {
      /* Hilfe nach vielen Toden: kurz vor der Gurke auf sicherem Boden */
      MEGA = null;
      for (const d of [60, 90, 40, 120, 30, 150]) {
        const x = P.x + 8 + d;
        const f = F.find((f) => !f.t && f.y === FLOOR && x > f.x + 10 && x < f.x + f.w - 10);
        if (f && !(L.spikes || []).some(([a, b]) => x > a - 16 && x < b + 16)) {
          MEGA = { x, y: FLOOR - 30, got: false };
          break;
        }
      }
      if (MEGA && deaths === megaAt) float(MEGA.x, MEGA.y - 26, "HILFE IST DA!", "#7fd66b", true);
    }
    /* Auto */
    TRK = L.track || null;
    OB = (L.obst || []).map(([x, kind]) => ({ x, kind: kind || "kegel" }));
    if (MODE === "car") {
      const x0 = cpt ? cpt.x : L.spawn || 40;
      C = {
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
      NB = [];
      const segs = TRK || [],
        end = L.finish || W;
      const okNB = (x) => {
        const y = trackY(x);
        if (y == null) return false;
        for (let d = -50; d <= 50; d += 10) {
          const yy = trackY(x + d);
          if (yy == null || Math.abs(yy - y) > 6) return false;
        } /* nicht an Rampen und Kanten */
        return (
          !OB.some((o) => Math.abs(o.x - x) < 60) &&
          !(L.spikes || []).some(([a, b]) => x > a - 60 && x < b + 60) &&
          !(L.flames || []).some((f) => Math.abs(f[0] - x) < 70)
        );
      };
      for (let i = 0; i < segs.length - 1; i++) {
        const e = segs[i][segs[i].length - 1][0],
          nx = segs[i + 1][0][0];
        if (nx - e > 40) {
          for (const d of [140, 180, 110, 220, 260, 300, 90]) {
            if (okNB(e - d)) {
              NB.push({ x: e - d, got: false });
              break;
            }
          }
        }
      }
      for (let x = 350; x < end - 100; x += 20) {
        if (!okNB(x)) continue;
        if (NB.some((b) => Math.abs(b.x - x) < 420)) continue;
        NB.push({ x, got: false });
      }
      NB.forEach((b) => (b.y = trackY(b.x) - 24));
    }
    /* Teppich */
    BI = (L.birds || []).map(([x, y, kind, sp]) => ({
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
    TW = (L.towers || []).map(([x, w, top, hang]) => ({ x, w, top, hang: !!hang }));
    if (MODE === "fly") {
      P = { x: cpt ? cpt.x : L.spawn || 40, y: cpt ? cpt.y : 100, w: 34, h: 26, vx: 0, vy: 0, face: 1, tilt: 0 };
    }
    cam = clampCam(MODE === "fly" ? (cpt ? cpt.x - 60 : 0) : focusX() - 170);
    if (L.chase) {
      cam = Math.max(0, P.x - 60);
      camV = L.chase;
    }
    camY = L.tower ? Math.max(L.tower, Math.min(0, P.y + 12 - 130)) : 0;
    ui.tip(deaths >= 3 && L.tip ? "Tipp: " + L.tip : L.hello || "Rette die Gurke!");
  }
  const clampCam = (c) => Math.max(0, Math.min(W - VW, c));
  const focusX = () => (MODE === "car" ? C.x : P.x + 8);
  const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const shrink = (b, m) => ({ x: b.x + m, y: b.y + m, w: b.w - 2 * m, h: b.h - 2 * m });

  /* ---------- Effekte ---------- */
  function emit(x, y, n, colors, spd, g, life, size) {
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2,
        s = (spd || 2) * (0.3 + Math.random());
      PT.push({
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
    FX.push({ x, y, t, c: c || "#ffd23f", life: 60, big });
  }
  function shake(a, t) {
    shakeA = Math.max(shakeA, a);
    shakeT = Math.max(shakeT, t);
  }

  /* ---------- Tod: weich mit Hüpfer, Drehung, Funken und Kreisblende ---------- */
  function die(why) {
    if (dead || fin || window.__god || inv > 0) return;
    if (megaT > 0 && P.y < 240) return; /* MEGA-GURKE ist unverwundbar, nur Abgründe zählen */
    if (jarSt === 1 && MODE === "run") {
      /* das Einmachglas rettet: Glas zerspringt, Gurke hüpft hoch */
      jarSt = 2;
      inv = 100;
      P.y = Math.min(P.y, 236);
      P.vy = -11.5 * gs;
      P.ground = false;
      P.on = null;
      P.bnc = 14;
      P.dj = 1;
      emit(P.x + 8, P.y + 12, 26, ["#bfefff", "#ffffff", "#7ef9ff", "#ffd23f"], 3.2, 0.18, 40);
      shake(3, 8);
      flash = 3;
      sfx("star");
      sfx("stomp");
      float(P.x + 8, P.y - 12, "GLAS GERETTET!", "#7ef9ff", true);
      if (ui.jar) ui.jar(0);
      return;
    }
    dead = 1;
    deaths++;
    const px = MODE === "car" ? C.x : P.x + (MODE === "fly" ? 17 : 8),
      py = MODE === "car" ? C.y - 10 : P.y + 12;
    P.dx = px;
    P.dy = py;
    P.dvx = MODE === "car" ? -1.5 : -P.face * 1.3;
    P.dvy = -6.5;
    P.rot = 0;
    emit(px, py, 18, ["#3fae4f", "#7fd66b", "#ffffff", "#ffd23f"], 3, 0.2, 40);
    shake(5, 14);
    flash = 6;
    sfx(MODE === "car" ? "boom" : "die");
    if (MODE === "car") AU.engineOff();
    float(px, py - 20, why || DEATH_WORDS[(deaths - 1) % DEATH_WORDS.length], "#ff4f9a", true);
    ui.died(deaths);
  }
  function stepDead() {
    dead++;
    P.dx += P.dvx;
    P.dy += P.dvy;
    P.dvy += 0.32;
    P.rot += 0.18;
    if (dead === 50) irisT = 1;
    if (irisT) irisT++;
    if (dead === 66) {
      load();
    }
    if (dead >= 66 + 20) {
      dead = 0;
      irisT = 0;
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
    PR.push(p);
  } /* alles 10 % langsamer, gleiche Flugbahn */
  function aimed(sx, sy, t, kind, extra, lead) {
    const tx = P.x + 8 + P.vx * t * (lead ?? 0.8),
      ty = FLOOR - 10,
      g = 0.2;
    proj(
      Object.assign(
        { x: sx, y: sy, vx: (tx - sx) / t, vy: (ty - sy - 0.5 * g * t * t) / t, g, kind, vr: 0.3, w: 12, h: 8 },
        extra || {},
      ),
    );
    sfx("throw");
  }
  /* Hoher, langsamer Bogenwurf auf die aktuelle Position (nie flach) */
  function lob(sx, sy, kind) {
    const g = 0.18,
      vy = -5.2,
      ty = FLOOR - 10,
      t = (-vy + Math.sqrt(vy * vy + 2 * g * (ty - sy))) / g;
    const vx = Math.max(-2.2, Math.min(2.2, (P.x + 8 - sx) / t));
    proj({ x: sx, y: sy, vx, vy, g, kind, vr: 0.25, w: 12, h: 7 });
    sfx("throw");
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
          const want = P.x < 200 ? 330 : 60;
          b.dir = Math.sign(want - b.x) || 1;
          b.x += b.dir * (0.4 + fast * 0.15);
          /* Nur werfen, wenn die Gurke weit genug weg ist – wer auf ihn zuspringt, wird nie beworfen */
          const far = Math.abs(P.x + 8 - (b.x + 15)) > 110;
          if (--b.cool <= 0 && far && fr - (b.lastT || -999) >= 120) {
            b.lastT = fr;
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
            sfx("land");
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
          const ry = L.roofY || 40,
            fy = FLOOR - 30;
          if (b.toll > 180) {
            b.x = Math.max(0, Math.min(VW - 64, b.x + (b.toll % 4 < 2 ? 1.5 : -1.5)));
            if (b.toll === 219) {
              say(b, "TOLLWUT!!", 70);
              sfx("flip");
              shake(2, 30);
            }
            return;
          }
          const t = 180 - b.toll,
            up = Math.floor(t / 18) % 2 === 0,
            ty = up ? ry : fy;
          if (t % 18 === 0) {
            b.thud = 0;
            sfx("boing");
          }
          b.y += (ty - b.y) * 0.5;
          b.side = b.y < (ry + fy) / 2 ? 2 : 0;
          b.face = P.x + 8 < b.x + b.w / 2 ? -1 : 1;
          if (!b.thud && Math.abs(ty - b.y) < 3) {
            b.thud = 1;
            shake(4, 8);
            sfx("land");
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
              b.x = r ? VW - 64 : 0;
              b.dir = r ? -1 : 1;
              b.pause = 40;
              b.lap = 420;
              shake(3, 8);
              sfx("land");
            }
          } else {
            b.y -= sp * 1.6;
            if (b.y <= (L.roofY || 40)) {
              const r = b.side === 1;
              b.side = 2;
              b.w = 64;
              b.h = 30;
              b.y = L.roofY || 40;
              b.x = r ? VW - 64 : 0;
              b.dir = r ? -1 : 1;
              b.ceilT = 360;
              b.pause = 30;
              say(b, "Huiii!");
            }
          }
          return;
        }
        if (b.side === 2) {
          b.face = P.x + 8 < b.x + b.w / 2 ? -1 : 1;
          if (b.pause > 0) {
            b.pause--;
            b.dx = 0;
            return;
          }
          b.ceilT--;
          b.x += b.dir * sp;
          b.dx = b.dir * sp;
          if (b.x <= 0 || b.x >= VW - 64) {
            const r = b.x >= VW - 64;
            b.x = r ? VW - 64 : 0;
            if (b.ceilT <= 0) {
              b.side = r ? 1 : 3;
              b.down = true;
              b.w = 30;
              b.h = 64;
              b.x = r ? VW - 30 : 0;
              b.y = L.roofY || 40;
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
          if (b.x <= 0 || b.x >= VW - 64) {
            const r = b.edge > 0;
            b.edge = 0;
            b.side = r ? 1 : 3;
            b.w = 30;
            b.h = 64;
            b.x = r ? VW - 30 : 0;
            b.y = FLOOR - 64;
            sfx("flip");
          }
          return;
        }
        if (!b.pause && --b.tollCd <= 0) {
          b.toll = 220;
          return;
        }
        if (--b.lap <= 0 && !b.pause) {
          b.edge = P.x + 8 < VW / 2 ? 1 : -1;
          say(b, "Ab an die Wand!");
          return;
        }
        /* Zweiter Boss: fährt gemächlich, schießt selten und langsam, nie aus nächster Nähe */
        b.face = P.x + 8 < b.x + b.w / 2 ? -1 : 1;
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
        const gap = Math.abs(P.x + 8 - (b.x + b.w / 2));
        if (--b.cool <= 0 && gap > 110 && fr - b.lastT >= 120) {
          b.n++;
          b.lastT = fr;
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
          sfx("shoot");
          emit(mx, hi ? FLOOR - 37 : FLOOR - 9, 6, ["#ffd23f", "#ff9a3c", "#888"], 1.5, 0, 14);
        }
      },
      weak: (b) => !b.toll && (b.side === 0 || b.side === 2),
      hitBy(b) {
        if (b.side === 0) b.lap = Math.max(b.lap, 240);
        b.dir = P.x < b.x ? 1 : -1;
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
          b.dir = P.x + 8 < b.x + b.w / 2 ? -1 : 1;
          if (b.crouch) {
            /* deutlich ansagen: in die Knie gehen und wackeln, dann springen */
            if (--b.crouch <= 0) {
              b.vy = -6.2 - fast * 0.25;
              b.ground = false;
              const air = (2 * Math.abs(b.vy)) / 0.35,
                tx = P.x + 8 - b.dir * 60,
                want = (tx - (b.x + b.w / 2)) / air; /* landet ein Stück vor der Gurke, nicht auf ihr */
              b.jvx = b.dir > 0 ? Math.max(0, Math.min(spd * 1.3, want)) : Math.min(0, Math.max(-spd * 1.3, want));
            }
          } else {
            b.x += b.dir * spd;
            if (++b.jt > 150 - fast * 15) {
              b.jt = 0;
              b.crouch = 45;
              sfx("shake");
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
            sfx("land");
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
        b.x = Math.max(0, Math.min(VW - b.w, b.x));
      },
      weak: () => true,
      hitBy(b) {
        b.kb = (b.x + b.w / 2 > P.x + 8 ? 1 : -1) * 4;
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
              side = b.x + 22 > P.x + 8 ? 1 : -1,
              tx = Math.max(10, Math.min(VW - 54, P.x + 8 - 22 + side * 75));
            b.vx = (tx - b.x) / t;
            b.vy = -0.5 * 0.35 * t;
            b.ground = false;
            sfx("spring");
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
            sfx("splat");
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
        b.x = Math.max(0, Math.min(VW - b.w, b.x));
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
          b.face = P.x + 8 < b.x + b.w / 2 ? -1 : 1;
          if (b.t % 8 === 0) sfx("saw");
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
          if (fr % 6 === 0) sfx("saw");
          emit(b.x + (b.vx > 0 ? 0 : b.w), FLOOR - 2, 1, ["#ffd23f", "#ff9a3c"], 1.5, 0.1, 10);
          if (b.x <= 4 || b.x >= VW - b.w - 4) {
            b.x = Math.max(4, Math.min(VW - b.w - 4, b.x));
            b.st = "dizzy";
            b.t = 110 - fast * 15;
            shake(5, 12);
            sfx("clang");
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
            sfx("caw");
            const dx = P.x + 17 - (b.x + b.w / 2),
              dy = P.y + 12 - (b.y + b.h / 2),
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
            sfx("caw");
            const px = P.x + 8;
            b.tx = px < VW / 2 ? Math.min(VW - b.w - 6, px + 150) : Math.max(6, px - 150 - b.w);
          }
        } else if (b.st === "warn") {
          if (b.t <= 0) {
            b.st = "swoop";
            const px = P.x + 8;
            if (Math.abs(b.tx + b.w / 2 - px) < 110) b.tx = px < VW / 2 ? VW - b.w - 6 : 6;
            /* landet nie bei der Gurke */ const dx = b.tx - b.x,
              dy = 172 - b.y,
              d = Math.hypot(dx, dy) || 1;
            b.vx = (dx / d) * 2.8;
            b.vy = (dy / d) * 2.8;
          }
        } else if (b.st === "swoop") {
          b.x += b.vx;
          b.y += b.vy;
          if (b.y >= 172 || b.x < -10 || b.x > VW - b.w + 10) {
            b.y = Math.min(172, b.y);
            b.x = Math.max(0, Math.min(VW - b.w, b.x));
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
          wind = 0;
          if (b.ground) {
            b.dir = P.x + 8 < b.x + b.w / 2 ? -1 : 1;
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
              sfx("land");
              proj({ x: b.x - 4, y: FLOOR - 12, vx: -3.2, w: 12, h: 12, kind: "shock", gnd: "none", life: 200 });
              proj({ x: b.x + b.w - 8, y: FLOOR - 12, vx: 3.2, w: 12, h: 12, kind: "shock", gnd: "none", life: 200 });
            }
          }
          if (b.t <= 0 && b.ground) {
            b.st = "suck";
            b.t = 120;
            sfx("whirl");
            say(b, "SCHLÜRF!", 50);
          }
        } else if (b.st === "suck") {
          wind = Math.sign(b.x + b.w / 2 - (P.x + 8)) * (0.9 + fast * 0.2);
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
            wind = 0;
          }
        }
        b.x = Math.max(0, Math.min(VW - b.w, b.x));
      },
      weak: () => true,
      hitBy(b) {
        b.st = "walk";
        b.t = 160;
        wind = 0;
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
        sfx("roar");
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
          sfx("laugh");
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
        sfx("laugh");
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
    b.face = P.x + 8 < b.x + b.w / 2 ? -1 : 1;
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
        sfx("land");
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
    b.x = Math.max(0, Math.min(VW - b.w, b.x));
    b.t--;
    if (b.st === "intro") {
      if (b.t === 80) say(b, b.pr ? "Knuddel mich! Hihihi!" : "Wer klaut meine Gurke?!", 90);
      if (b.pr) sfx("laugh");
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
        sfx("throw");
      }
      if (tt > 120) b.st = "next";
    } else if (b.st === "toepfe") {
      if (tt === 1) say(b, b.pr ? "Kosmetik-Regen!" : "Topf-Regen!", 40);
      const cnt = 2 + ph * 2 - E * 2,
        iv = 20 - ph * 2 + E * 6;
      if (tt > 10 && tt % iv === 0 && b.k < cnt) {
        b.k++;
        b.arm = 6;
        const x = Math.max(10, Math.min(380, P.x + 8 + (Math.random() - 0.5) * 120));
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
        sfx("throw");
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
        sfx("throw");
      }
      if (tt > 16 + cnt * 34 + 40) b.st = "next";
    } else if (b.st === "sprung") {
      if (tt === 1) {
        say(b, b.pr ? "KNUDDEL MICH! Hihihi!" : "BAUCHPLATSCHER!", 60);
        if (b.pr) sfx("laugh");
      }
      if (tt === 20) {
        b.vy = -9.5;
        b.vx = (P.x + 8 - b.x - b.w / 2) / 48;
        b.ground = false;
        b.shock = 1;
      }
      if (tt > 30 && b.ground) b.st = "next";
    }
  }

  /* ---------- Spielschritt: Jump'n'Run ---------- */
  function solids() {
    return F.map((f) => ({
      x: f.x,
      y: f.y,
      w: f.w,
      h: f.h,
      f,
      mp: L.tower && f.h === 10 ? 1 : 0,
    })) /* Turm-Plattformen: von unten durchspringbar */
      .concat(CR.filter((c) => c.on || c.done).map((c) => ({ x: c.x, y: c.y, w: c.w, h: c.h })))
      .concat(BD.map((b) => ({ x: b.x, y: b.y, w: b.w, h: b.h, b })))
      .concat(TK.map((t) => ({ x: t.x, y: t.y + 4, w: t.w, h: t.h - 4, b: t, tank: 1 })))
      .concat(MP.filter((m) => !m.gone).map((m) => ({ x: m.x, y: m.y, w: m.w, h: m.h, b: m, mp: 1 })));
  }
  const flameState = (f) => {
    const t = (fr + f.ph) % f.per,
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
    fr++;
    const flip = L.flip ? -1 : 1,
      dir = ((keys.R ? 1 : 0) - (keys.L ? 1 : 0)) * flip;
    P.vx += (dir * SPD - P.vx) * 0.55;
    if (Math.abs(P.vx) < 0.05) P.vx = 0;
    if (dir) P.face = dir;
    if (wind) P.vx += wind;
    if (P.ground) P.coy = 6;
    else if (P.coy > 0) P.coy--;
    if (L.gpad && gs > 0 && P.ground && P.x + P.w > L.gpad[0] + 4 && P.x < L.gpad[1]) {
      gs = -1;
      P.ground = false;
      P.vy = -2;
      sfx("flip");
      emit(P.x + 8, P.y + 24, 10, ["#7ef9ff", "#fff"], 2, 0, 20);
    }
    (L.rpads || []).forEach(([a, b]) => {
      if (gs < 0 && P.ground && P.x + P.w > a + 4 && P.x < b) {
        gs = 1;
        P.ground = false;
        P.vy = 2;
        sfx("flip");
        emit(P.x + 8, P.y, 10, ["#7ef9ff", "#fff"], 2, 0, 20);
      }
    });
    (L.gpads || []).forEach(([a, b]) => {
      if (gs > 0 && P.ground && P.x + P.w > a + 4 && P.x < b) {
        gs = -1;
        P.ground = false;
        P.vy = -2;
        sfx("flip");
        emit(P.x + 8, P.y + 24, 10, ["#7ef9ff", "#fff"], 2, 0, 20);
      }
    });
    if (keys.J && (P.ground || P.coy > 0) && !P.jl) {
      P.vy = JV * gs;
      P.ground = false;
      P.coy = 0;
      P.carry = P.on && P.on.go && P.on.x < P.on.x2 ? P.on.sp : P.on && TK.includes(P.on) ? P.on.dx : 0;
      P.on = null;
      P.sq = -6;
      sfx("jump");
      P.jl = 1;
      if (fr - (P.pupsT ?? -9999) > 600 && Math.random() < 0.07) {
        P.pupsT = fr;
        sfx("pups"); /* ab und zu ein kleiner Pups beim Springen */
        for (let k = 0; k < 14; k++)
          PT.push({
            x: P.x + 8 - P.face * 7 + (Math.random() - 0.5) * 6,
            y: (gs > 0 ? P.y + 21 : P.y + 3) + (Math.random() - 0.5) * 4,
            vx: -P.face * (0.2 + Math.random() * 0.6) + (Math.random() - 0.5) * 0.4,
            vy: (Math.random() - 0.5) * 0.4 + 0.2 * gs,
            g: -0.01 * gs,
            life: 50 + Math.random() * 30,
            max: 80,
            c: ["#b8e07a", "#9acd5a", "#d8f0a0", "#c8e890"][k % 4],
            s: 3 + Math.random() * 3,
          });
        float(Math.max(cam + 75, Math.min(cam + VW - 75, P.x + 8)), P.y - 16, "Upsi! Gurkenduft für euch", "#c8f08a");
      }
    } else if (PW.dj && keys.J && !P.jl && !P.ground && P.dj) {
      P.dj = 0;
      P.vy = gs * Math.max(-15, Math.min(JV * 0.88, P.vy * gs + JV * 0.45));
      /* schnell nach oben (z. B. vom Trampolin): Doppelsprung legt noch etwas drauf statt zu bremsen */ P.sq = -6;
      P.bnc = P.vy * gs < -10 ? 12 : 0;
      sfx("jump");
      P.jl = 1;
      P.spin = 16;
      emit(P.x + 8, gs > 0 ? P.y + 24 : P.y, 10, ["#ffffff", "#7ef9ff", "#ffd23f"], 2, 0.05, 18);
    }
    if (P.ground) P.dj = 1;
    if (!keys.J) P.jl = 0;
    if (keys.J && P.ground) P.jl = 0;
    if (!P.ground && P.carry) P.x += P.carry;
    if (P.bnc) P.bnc--;
    else if (!keys.J && P.vy * gs < -3) P.vy = -3 * gs;
    P.vy = Math.max(
      -16,
      Math.min(P.vy + G * gs, 10),
    ); /* nach oben bis 16 (Trampolin + Doppelsprung), nach unten höchstens 10 */
    P.glide = PW.glide && keys.J && !P.ground && P.vy * gs > 1.1 && !P.bnc;
    if (P.glide) {
      P.vy = 1.1 * gs;
      if (fr % 4 === 0)
        PT.push({
          x: P.x + 8 - P.face * 6,
          y: P.y + (gs > 0 ? 4 : 20),
          vx: -P.face * 0.4,
          vy: -0.3 * gs,
          g: 0,
          life: 16,
          max: 16,
          c: "rgba(255,255,255,.7)",
          s: 2,
        });
    }
    if (inv > 0) inv--;
    if (P.spin > 0) P.spin--;
    if (MEGA && !MEGA.got && hit(P, { x: MEGA.x - 10, y: MEGA.y - 12, w: 20, h: 24 })) {
      MEGA.got = true;
      megaT = 300;
      P.y -= 48;
      P.w = 48;
      P.h = 72;
      P.vy = -4;
      P.ground = false;
      sfx("win");
      shake(6, 20);
      flash = 8;
      emit(P.x + 24, P.y + 36, 40, ["#3fae4f", "#7fd66b", "#ffd23f", "#ffffff"], 4, 0.1, 40);
      float(P.x + 24, P.y - 10, "MEGA-GURKE!", "#7fd66b", true);
    }
    if (megaT > 0 && --megaT === 0) {
      P.w = 16;
      P.h = 24;
      P.y += 48;
      sfx("flip");
      emit(P.x + 8, P.y + 12, 20, ["#3fae4f", "#ffffff"], 2.5, 0.05, 24);
      float(P.x + 8, P.y - 10, "Wieder klein!", "#fff");
    }
    if (JAR && jarSt === 0 && hit(P, { x: JAR.x - 7, y: JAR.y - 9, w: 14, h: 18 })) {
      jarSt = 1;
      sfx("jar");
      float(JAR.x, JAR.y - 14, "EINMACHGLAS!", "#7ef9ff", true);
      emit(JAR.x, JAR.y, 12, ["#bfefff", "#ffffff"], 2, 0.05, 24);
      if (ui.jar) ui.jar(1);
    }
    if (P.sq < 0) P.sq++;
    else if (P.sq > 0) P.sq--;

    /* bewegte Dinge */
    SW.forEach((w) => {
      const a = Math.sin((fr * 2 * Math.PI) / w.per + w.ph);
      w.x = w.cx + w.ax * a;
      w.y = w.cy + w.ay * a;
    });
    BD.forEach((b) => {
      if (!b.go && P.on === b && P.x + 8 > b.x && P.x + 8 < b.x + b.w) b.go = true;
      /* erst losfahren, wenn die Gurke richtig draufsteht */ if (b.go && b.x < b.x2) {
        const nx = Math.min(b.x2, b.x + b.sp),
          dx = nx - b.x;
        b.x = nx;
        if (P.on === b) P.x += dx;
      }
    });
    TK.forEach((t) => {
      t.face = P.x + 8 < t.x + t.w / 2 ? -1 : 1;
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
      if (P.on === t) P.x += t.dx;
      if (Math.abs(t.x - P.x) < 420 && fr % t.every === 0) {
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
        if (Math.abs(t.x - P.x) < 300) sfx("shoot");
      }
    });
    MP.forEach((m) => {
      if (m.gone) {
        if (--m.gone === 0) m.st = 0;
        return;
      }
      const a = Math.sin((fr * 2 * Math.PI) / m.per + m.ph),
        nx = m.cx + m.ax * a,
        ny = m.cy + m.ay * a,
        dx = nx - m.x,
        dy = ny - m.y;
      m.x = nx;
      m.y = ny;
      if (P.on === m) {
        P.x += dx;
        P.y += dy;
        if (m.crumble && ++m.st > 38) {
          m.gone = 80;
          P.on = null;
          P.ground = false;
          sfx("splat");
          emit(m.x + m.w / 2, m.y + 6, 12, ["#e8323c", "#ff8a8a"], 2, 0.2, 25);
        }
      }
    });
    TH.forEach((t) => {
      if (t.arm) t.arm--;
      if (
        (fr + t.ph) % t.every === 0 &&
        fr > 20 &&
        t.x > cam + 4 &&
        t.x < cam + VW - 4 &&
        Math.abs(P.x + 8 - t.x) < (L.throwRange || 9999)
      ) {
        /* nur wenn der Werfer im Bild ist (und, falls begrenzt, nah genug) */ t.arm = 12;
        const tt = 40 + Math.floor(Math.random() * 20),
          sx = t.x - 2,
          sy = t.y - 20;
        const rg = L.throwRange || 9999,
          tx = Math.max(t.x - rg, Math.min(t.x + rg, P.x + 8 + P.vx * tt * 0.85)),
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
        sfx("throw");
      }
    });
    DR.forEach((d) => {
      if ((fr + d.ph) % d.every === 0 && d.x > cam - 20 && d.x < cam + VW + 20)
        proj({ x: d.x - 9, y: -30, g: 0, w: 18, h: 14, kind: L.dropKind || "topf", gnd: "die", warn: 36 });
    });
    const solidAt = (x, y) => F.some((f) => !f.fall && Math.abs(f.y - y) < 2 && x >= f.x && x <= f.x + f.w);
    FO.forEach((o) => {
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
      if (o.kind === "biene") o.yy = o.y - 40 + Math.sin(fr * 0.06 + o.ph) * 26;
    });
    TRS.forEach((tr) =>
      tr.apples.forEach((a) => {
        if (a.st === 0) {
          const dx = a.hx - (P.x + 8) * 1;
          if (
            (dx > 0 && dx < a.ahead && P.x > cam - 10) ||
            (a.regrow && a.wait-- <= 0 && Math.abs(dx) < 220 && Math.random() < 0.01)
          ) {
            a.st = 1;
            a.t = 16;
            sfx("shake");
          }
        } else if (a.st === 1) {
          a.x = a.hx + Math.sin(fr * 1.3) * 1.6;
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
            sfx("apple");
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

    const front = P.x + P.w;
    F.forEach((f) => {
      if (f.t > 0 && !f.fall && front > f.t) {
        f.fall = true;
        sfx("shake");
      }
      if (f.t === -1 && f.st && ++f.st > 22) f.fall = true;
      if (f.fall) {
        f.vy += 0.6;
        f.y += f.vy;
      }
    });
    SP.forEach((s) => {
      if (s.t && s.h < 10 && (s.back ? D && D.moved >= s.back && P.x < s.t : front > s.t)) {
        if (s.h === 0) sfx("pop");
        s.h = Math.min(10, s.h + 2.5);
      }
    });
    CR.forEach((c) => {
      if (
        !c.on &&
        !c.done &&
        (c.after
          ? c.after.done && --c.wait <= 0
          : c.back < 0
            ? D && D.moved >= -c.back && P.x > c.t
            : c.back
              ? D && D.moved >= c.back && P.x < c.t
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
          sfx("land");
          emit(c.x + c.w / 2, c.gy + c.h, 8, ["#7ef9ff", "#fff"], 2, 0.1, 16);
        }
        if (hit(P, c)) die();
      }
    });
    if (D && !D.moving && D.hops.length) {
      const h = D.hops[0];
      if (h[0] === ">" ? P.x > h[1] : Math.abs(P.x + P.w / 2 - D.x - 10) < h[1] && Math.abs(P.y + P.h - D.y) < 30) {
        D.moving = true;
        D.moved++;
        D.tx = h[2];
        D.ty = h[3];
        D.hops.shift();
        sfx("laugh");
        if ((L.door.cp || []).includes(D.moved)) {
          cpt = { x: Math.round(P.x), y: FLOOR, dm: D.moved };
          setTimeout(() => sfx("ding"), 400);
          float(P.x + 8, P.y - 14, "Checkpoint!", "#7ef9ff");
        }
      }
    } /* Checkpoint auf dem Rückweg: Tür bleibt nach dem Tod, wo sie war */
    if (D && D.moving) {
      const dx = D.tx - D.x,
        dy = D.ty - D.y,
        dd = Math.hypot(dx, dy);
      if (dd <= 7) {
        D.x = D.tx;
        D.y = D.ty;
        D.moving = false;
      } else {
        D.x += (dx / dd) * 7;
        D.y += (dy / dd) * 7;
      }
    }

    /* Bewegung + Kollision */
    if (P.drop > 0) P.drop--;
    if (
      L.tower &&
      keys.F &&
      P.ground &&
      gs > 0 &&
      F.some((f) => f.h === 10 && Math.abs(f.y - P.y - P.h) < 1.5 && P.x + P.w > f.x && P.x < f.x + f.w)
    ) {
      P.drop = 12;
      P.ground = false;
      P.y += 2;
      P.vy = 1;
    }
    const S2 = solids(),
      wasGround = P.ground,
      vyBefore = P.vy;
    P.x += P.vx;
    P.x = Math.max(L.chase ? cam - 30 : 0, Math.min(W - P.w, P.x));
    if (BS) P.x = Math.max(0, Math.min(VW - P.w, P.x));
    if (L.climb) {
      /* an den Seiten hochklettern: gegen die Wand drücken; oben geht es kopfüber an der Decke weiter */
      const push = (P.x <= 0.5 && keys.L) || (P.x >= VW - P.w - 0.5 && keys.R);
      if (!push) P.clk = 0; /* nach dem Umklappen erst Taste loslassen, sonst klettert man gleich wieder zurück */
      P.climb = push && !P.clk;
      if (P.climb) {
        P.vy = -2.2 * gs;
        P.dj = 1;
        P.bnc = 0;
        if (fr % 10 === 0) emit(P.x < 10 ? P.x + 2 : P.x + P.w - 2, P.y + 12, 2, ["#ffffff", "#e8e8ff"], 0.6, 0, 12, 2);
        if (gs > 0 && P.y <= (L.roofY || 40) + 1) {
          gs = -1;
          P.y = L.roofY || 40;
          P.vy = 0;
          P.clk = 1;
          sfx("flip");
        } else if (gs < 0 && P.y + P.h >= FLOOR - 1) {
          gs = 1;
          P.y = FLOOR - P.h;
          P.vy = 0;
          P.clk = 1;
          sfx("flip");
        }
      }
    }
    S2.forEach((s) => {
      if (!s.mp && hit(P, s)) {
        if (P.x + P.w / 2 < s.x + s.w / 2) P.x = s.x - P.w;
        else P.x = s.x + s.w;
      }
    });
    P.y += P.vy;
    P.ground = false;
    P.on = null;
    S2.forEach((s) => {
      if (s.mp) {
        if (s.f && P.drop > 0)
          return; /* Turm: mit ↓ durch die Plattform fallen */ /* Tomaten-Plattformen: nur von oben betretbar, schieben nie zur Seite */
        if (!hit(P, s)) return;
        const ok = gs > 0 ? P.vy >= 0 && P.y + P.h - P.vy <= s.y + 8 : P.vy <= 0 && P.y - P.vy >= s.y + s.h - 8;
        if (!ok) return;
      }
      if (hit(P, s)) {
        if (P.vy * gs > 0 || (gs > 0 ? P.vy > 0 : P.vy < 0)) {
          if (gs > 0) {
            P.y = s.y - P.h;
          } else {
            P.y = s.y + s.h;
          }
          P.vy = 0;
          P.ground = true;
          P.carry = 0;
          P.on = s.b || null;
          if (s.f && s.f.t === -1 && !s.f.st) {
            s.f.st = 1;
            sfx("shake");
          }
        } else {
          if (gs > 0) P.y = s.y + s.h;
          else P.y = s.y - P.h;
          P.vy = 0;
        }
      }
    });
    if (P.ground && !wasGround && Math.abs(vyBefore) > 3) {
      P.sq = 6;
      sfx("land");
      emit(P.x + 8, gs > 0 ? P.y + 24 : P.y, 5, ["#ffffff", "#e8e8ff"], 1, 0.05, 12, 2);
    }
    if (P.ground && Math.abs(P.vx) > 1 && fr % 8 === 0)
      emit(P.x + 8 - P.face * 6, gs > 0 ? P.y + 23 : P.y + 1, 1, ["rgba(255,255,255,.6)"], 0.5, -0.02, 14, 2);
    /* Panzer überrollt */
    TK.forEach((t) => {
      if (t.dx && P.y + P.h > t.y + 6 && P.y < t.y + t.h) {
        const side =
          t.dx > 0 ? P.x >= t.x + t.w - 1 && P.x <= t.x + t.w + 2 : P.x + P.w <= t.x + 1 && P.x + P.w >= t.x - 2;
        if (side) die("Überrollt!");
      }
    });
    if (P.y > 250 || (P.y < -50 && !L.tower)) die(P.y > 250 ? "Abgestürzt!" : "Ins All!");
    if (L.chase && P.x < cam - 12) die(L.chaser === "evelyn" ? "Weggeknuddelt!" : "Zu langsam!");
    if (L.water && P.y + P.h > FLOOR + 8) die("Platsch!");
    const pb = { x: P.x + 3, y: P.y + 3, w: P.w - 6, h: P.h - 4 };
    SW.forEach((w) => {
      const nx = Math.max(P.x + 3, Math.min(w.x, P.x + P.w - 3)),
        ny = Math.max(P.y + 3, Math.min(w.y, P.y + P.h - 3));
      if (Math.hypot(w.x - nx, w.y - ny) < w.r - 3) die(w.kind === "fish" ? "Fischfutter!" : "Zersägt!");
    });
    FL.forEach((f) => {
      if (flameState(f) === 2) {
        const b = flameBox(f);
        if (hit(pb, { x: b.x + 2, y: b.y + 3, w: b.w - 4, h: b.h - 3 })) die("Gegrillt!");
      }
    });
    (L.rspikes || []).forEach(([a, b]) => {
      if (hit(P, { x: a + 2, y: 40, w: b - a - 4, h: 9 })) die();
    });
    if (L.ceil && P.y < L.ceil) die("Kopfnuss!");
    SP.forEach((s) => {
      if (s.h > 3 && hit(P, { x: s.x + 2, y: s.y - s.h, w: s.w - 4, h: s.h })) die("Pieks!");
    });
    TRS.forEach((tr) =>
      tr.apples.forEach((a) => {
        if (a.st === 2 && hit(pb, { x: a.x - 5, y: a.y - 5, w: 10, h: 10 })) die("Apfel-Bonk!");
      }),
    );
    FO.forEach((o) => {
      if (o.dead) return;
      const ob = { x: o.x, y: o.kind === "biene" ? o.yy : o.y - o.h, w: o.w, h: o.h };
      if (hit(pb, ob)) {
        if (megaT > 0 || (o.kind !== "igel" && P.vy > 1 && P.y + P.h - ob.y < 12)) {
          o.dead = 1;
          if (!megaT) {
            P.vy = -6.5;
            P.bnc = 10;
          }
          sfx("squish");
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
    if (BS) {
      stepBossCommon();
    }
    /* Essiggürkchen einsammeln */
    PK.forEach((k) => {
      if (!k.got && hit(P, { x: k.x - 7, y: k.y - 9, w: 14, h: 18 })) {
        k.got = true;
        pickles++;
        sfx("ding");
        emit(k.x, k.y, 10, ["#7fd66b", "#3fae4f", "#ffffff", "#ffd23f"], 2, 0.05, 22);
        float(k.x, k.y - 14, "+2 ✨", "#7fd66b");
      }
    });
    /* Trampoline */
    TRA.forEach((t) => {
      if (t.sq) t.sq--;
      if (
        gs > 0 &&
        P.vy >= 0 &&
        P.x + P.w > t.x - 13 &&
        P.x < t.x + 13 &&
        P.y + P.h >= t.y - 8 &&
        P.y + P.h <= t.y + 6
      ) {
        P.y = t.y - 8 - P.h;
        P.vy = -13.2;
        P.ground = false;
        P.on = null;
        P.bnc = 18;
        P.dj = 1;
        P.sq = -8;
        t.sq = 12;
        sfx("boing");
        emit(t.x, t.y - 6, 8, ["#ff4f9a", "#ffffff", "#7ef9ff"], 1.8, 0.1, 18);
      }
    });
    /* Checkpoints */
    CPS.forEach((c) => {
      if (!c.on && (L.tower ? Math.abs(P.x + 8 - c.x) < 40 && Math.abs(P.y + P.h - c.y) < 20 : P.x > c.x)) {
        c.on = true;
        cpt = { x: c.x, y: c.y };
        sfx("ding");
        emit(c.x + 4, c.y - 30, 14, ["#ffd23f", "#7ef9ff", "#ff4f9a"], 2.5, 0.1, 30);
        float(c.x, c.y - 44, "Checkpoint!", "#7ef9ff");
      }
    });
    /* Tür */
    if (D && !(BS && (BS.hp > 0 || BS.dead)) && !D.moving && !(D.hops.length && D.hops[0][0] === "near")) {
      if (hit(P, { x: D.x, y: D.y - 28, w: 20, h: 28 })) finish();
    }
    /* Kamera */
    if (L.chase) {
      /* gleichmäßige Kamerafahrt: Tempo ändert sich weich, statt zwischen Autoscroll und Nachziehen zu springen */
      const want = L.chase + Math.max(0, P.x + 8 - cam - 200) * 0.04;
      camV += (want - camV) * 0.08;
      cam = Math.min(W - VW, cam + camV);
    } else cam += (clampCam(P.x + 8 - 170) - cam) * 0.15;
    if (L.tower)
      camY += (Math.max(L.tower, Math.min(0, P.y + 12 - 130)) - camY) * 0.12; /* Turm: Kamera fährt mit nach oben */
  }
  /* Bazooka: erscheint, wenn der Boss nur noch ein Leben hat. Aufheben, dann mit 💥 (Taste F) feuern. */
  let BZ = null,
    ROCK = [];
  const WIPE = () => BS && BS.kind === "prinzessin"; /* bei Evelyn: Abschminktücher statt Bazooka */
  function bossDown(b) {
    b.hp--;
    b.inv = 60;
    sfx("bosshit");
    shake(8, 18);
    flash = 6;
    if (b.hp > 0) float(b.x + b.w / 2, b.y - 10, "TREFFER!", "#ffd23f", true);
    if (b.hp <= 0) {
      b.dead = 220; /* völlig übertriebenes K.O.: Schockwellen, Feuerwerk, Konfetti, Riesen-Schrift */
      KO = { t: 0, x: b.x + b.w / 2, y: b.y + b.h / 2, c: SPLC[b.kind] || SPLC.tomate, name: BOSS[b.kind].name };
      emit(KO.x, KO.y, 70, KO.c.concat(RAINBOW), 6.5, 0.18, 90, 5);
      emit(KO.x, KO.y, 50, ["#ffffff", "#ffd23f"], 9, 0.05, 40, 2);
      RING.push({ x: KO.x, y: KO.y, r: 4, max: 260, c: "#ffffff", w: 6 });
      shake(14, 40);
      flash = 12;
      PR = [];
      wind = 0;
      sfx("boom");
      sfx("bigsquish");
      splat(b.x + b.w / 2, b.y + b.h / 2, SPLC[b.kind] || SPLC.tomate, true);
      P.baz = 0;
      ROCK = [];
      if (ui.arm) ui.arm(0);
    } else BOSS[b.kind].hitBy(b);
  }
  function stepBazooka() {
    const b = BS;
    if (!b || b.hp <= 0) return;
    if (b.hp === 1 && !BZ && !P.baz && !b.bzGiven) {
      b.bzGiven = 1;
      const left = b.x + b.w / 2 > VW / 2;
      BZ = { x: left ? 80 : VW - 104, y: MODE === "fly" ? 120 : FLOOR - 16, w: 24, h: 12, t: 0 };
      sfx("pop");
      float(
        Math.max(BZ.x + 12, 90),
        BZ.y - 14,
        WIPE() ? "ABSCHMINKTÜCHER!" : "BAZOOKA!",
        WIPE() ? "#ffb8e0" : "#7ef9ff",
        true,
      );
    }
    if (BZ) {
      BZ.t++;
      const pb =
        MODE === "fly" ? { x: P.x + 4, y: P.y, w: 26, h: 26 } : { x: P.x - 4, y: P.y - 4, w: P.w + 8, h: P.h + 8 };
      if (hit(pb, { x: BZ.x, y: BZ.y - 6 + Math.sin(BZ.t * 0.1) * 3, w: BZ.w, h: BZ.h + 6 })) {
        BZ = null;
        P.baz = 3;
        sfx("powerup");
        float(P.x + 8, P.y - 10, WIPE() ? "Tücher!" : "BAZOOKA!", WIPE() ? "#ffb8e0" : "#7ef9ff", true);
        if (ui.arm) ui.arm(3, WIPE() ? "🧻" : undefined);
      }
    }
    if (P.baz && keys.F && !P.fl && !dead) {
      P.fl = 1;
      P.baz--;
      if (ui.arm) ui.arm(P.baz, WIPE() ? "🧻" : undefined);
      const f = MODE === "fly" ? 1 : P.face;
      ROCK.push({
        x: P.x + (MODE === "fly" ? 30 : f > 0 ? 18 : -10),
        y: P.y + (MODE === "fly" ? 12 : 9),
        vx: f * 2,
        f,
        t: 0,
        w: WIPE(),
      });
      if (WIPE()) {
        sfx("jump");
        float(P.x + 8, P.y - 8, "Abschminken!", "#ffb8e0");
      } else {
        sfx("shoot");
        shake(3, 6);
        P.vx -= f * 1.5;
      }
    }
    if (!keys.F) P.fl = 0;
    ROCK.forEach((r) => {
      r.t++;
      r.vx = Math.max(-7.5, Math.min(7.5, r.vx + r.f * 0.35));
      r.x += r.vx;
      if (r.t % 2 === 0)
        PT.push({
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
        else sfx("stomp");
      }
    });
    ROCK = ROCK.filter((r) => r.t < 200 && r.x > -30 && r.x < VW + 30);
    if (P.baz === 0 && !BZ && !ROCK.length && b.hp === 1 && b.bzGiven === 1 && !dead) {
      b.bzGiven = 2;
      b.bzWait = 360;
    }
    if (b.bzGiven === 2 && --b.bzWait <= 0) b.bzGiven = 0; /* alle Schüsse daneben: nach 6 s kommt eine neue */
  }
  const TOUCH = matchMedia("(hover: none)").matches;
  function drawBazHint() {
    if (!P || !P.baz || dead || (BS && BS.hp <= 0)) return;
    const t = WIPE()
      ? TOUCH
        ? "🧻 tippen oder aufs Bild tippen = Tuch werfen"
        : "TUCH WERFEN: Taste F, ↓ oder Klick ins Bild" + "  (" + P.baz + "×)"
      : TOUCH
        ? "💥 tippen oder aufs Bild tippen = FEUER"
        : "FEUER: Taste F, ↓ oder Klick ins Bild" + "  (" + P.baz + "×)";
    cx.font = "bold 10px Nunito, sans-serif";
    const w = cx.measureText(t).width + 14;
    cx.globalAlpha = 0.75 + Math.sin(fr * 0.2) * 0.25;
    cx.fillStyle = "rgba(26,11,46,.85)";
    cx.fillRect(VW / 2 - w / 2, 214, w, 16);
    cx.strokeStyle = "#7ef9ff";
    cx.lineWidth = 1;
    cx.strokeRect(VW / 2 - w / 2 + 0.5, 214.5, w - 1, 15);
    cx.fillStyle = "#7ef9ff";
    cx.textAlign = "center";
    cx.fillText(t, VW / 2, 226);
    cx.textAlign = "left";
    cx.globalAlpha = 1;
  }
  function drawBazooka() {
    const tube = (x, y, f) => {
      cx.fillStyle = "#3f6b2a";
      cx.fillRect(x, y, 22 * f, 7);
      cx.fillStyle = "#ffd23f";
      cx.fillRect(x + (f > 0 ? 18 : -22), y - 1, 4, 9);
      cx.fillStyle = "#1a0b2e";
      cx.fillRect(x + (f > 0 ? 6 : -10), y + 7, 4, 4);
    };
    const pack = (x, y) => {
      cx.fillStyle = "#ff8ac8";
      cx.fillRect(x, y, 18, 10);
      cx.fillStyle = "#ffffff";
      cx.fillRect(x + 5, y - 3, 8, 5);
      cx.fillRect(x + 2, y + 3, 14, 2);
    };
    const w = WIPE();
    if (BZ) {
      const y = BZ.y + Math.sin(BZ.t * 0.1) * 3;
      cx.save();
      cx.globalAlpha = 0.35 + 0.25 * Math.sin(BZ.t * 0.2);
      cx.fillStyle = w ? "#ffb8e0" : "#7ef9ff";
      cx.beginPath();
      cx.ellipse(BZ.x + 12, y + 4, 20, 12, 0, 0, 7);
      cx.fill();
      cx.restore();
      if (w) pack(BZ.x + 3, y - 1);
      else tube(BZ.x, y, 1);
    }
    if (P.baz && !dead) {
      const f = MODE === "fly" ? 1 : P.face;
      if (w) pack(P.x + (f > 0 ? 12 : -6), P.y + 10);
      else tube(MODE === "fly" ? P.x + 14 : P.x + 8 - f * 4, MODE === "fly" ? P.y + 9 : P.y + 8, f);
    }
    ROCK.forEach((r) => {
      if (r.w) {
        cx.save();
        cx.translate(r.x, r.y + 2);
        cx.rotate(r.t * 0.35);
        cx.fillStyle = "#ffffff";
        cx.fillRect(-6, -6, 12, 12);
        cx.fillStyle = "#ffb8e0";
        cx.fillRect(-6, -6, 12, 2);
        cx.fillRect(-2, -1, 4, 4);
        cx.restore();
        return;
      }
      cx.fillStyle = "#cfd6e6";
      cx.fillRect(r.x - 6, r.y, 12, 5);
      cx.fillStyle = "#ff4f2a";
      cx.fillRect(r.x + (r.f > 0 ? 6 : -9), r.y - 1, 3, 7);
    });
  }
  function stepBossCommon() {
    const b = BS;
    stepBazooka();
    if (b.sayT) b.sayT--;
    if (b.hp > 0) {
      if (b.inv) b.inv--;
      BOSS[b.kind].upd(b);
      const bb = { x: b.x + 3, y: b.y, w: b.w - 6, h: b.h };
      const pb = MODE === "fly" ? { x: P.x + 6, y: P.y + 2, w: 22, h: 22 } : P;
      if (hit(pb, bb)) {
        const feet = pb.y + pb.h,
          above =
            b.side === 2 ? b.y + b.h - pb.y < 16 && P.vy < -1 : feet - b.y < 16 && P.vy > (MODE === "fly" ? 0.2 : 1);
        const B = BOSS[b.kind];
        if (above && B.weak(b) && !b.inv) {
          P.vy = MODE === "fly" ? -4 : -8;
          P.bnc = 14;
          if (b.side === 2) {
            P.y = b.y + b.h;
            P.vy = 3;
            P.bnc = 0;
          } else if (MODE !== "fly") P.y = b.y - P.h;
          emit(P.x + 8, b.y, 20, ["#ffd23f", "#ffffff", "#ff4f9a"], 3, 0.15, 30);
          bossDown(b);
        } else if (
          above &&
          (b.inv || (B.bouncy && B.bouncy(b)) || (!B.weak(b) && !(B.spiky && B.spiky(b)) && MODE !== "fly"))
        ) {
          P.vy = MODE === "fly" ? -3 : -6;
          P.bnc = 10;
          P.ground = false;
          P.carry = P.x + 8 < b.x + b.w / 2 ? -3 : 3;
          sfx("stomp");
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
      if (KO) {
        const t = ++KO.t;
        if (t === 18 || t === 36) {
          RING.push({ x: KO.x, y: KO.y, r: 4, max: 300, c: RAINBOW[t % 7], w: 5 });
          shake(10, 24);
          flash = 6;
          sfx("boom");
          emit(KO.x, KO.y, 40, KO.c.concat(RAINBOW), 7, 0.15, 70, 4);
        }
        if (t % 13 === 0 && t < 180) {
          const fx = cam + 40 + Math.random() * (VW - 80),
            fy = 50 + Math.random() * 90,
            c1 = RAINBOW[Math.floor(Math.random() * 7)],
            c2 = RAINBOW[Math.floor(Math.random() * 7)];
          for (let k = 0; k < 40; k++) {
            const a = (k / 40) * Math.PI * 2,
              v = 2.6 + (k % 2) * 1.1;
            PT.push({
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
          RING.push({ x: fx, y: fy, r: 2, max: 46, c: c1, w: 2 });
          sfx(t % 26 ? "pop" : "boom");
        }
        if (t < 170)
          for (let k = 0; k < 3; k++)
            CF.push({
              x: cam + Math.random() * VW,
              y: -8 - Math.random() * 20,
              vx: (Math.random() - 0.5) * 0.8,
              vy: 1 + Math.random() * 1.6,
              a: Math.random() * 6,
              va: (Math.random() - 0.5) * 0.35,
              c: RAINBOW[Math.floor(Math.random() * 7)],
              life: 260,
            });
        if (t === 50) sfx("win");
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
        sfx("pop");
        shake(3, 6);
      }
      if (b.dead === 0) {
        sfx("door");
        if (D) emit(D.x + 10, D.y - 14, 24, ["#ffd23f", "#ffffff"], 3, 0.05, 40);
      }
    }
  }
  /* Wurfgeschosse und Kugeln */
  function stepProj() {
    const ground = MODE === "fly" ? 250 : FLOOR;
    PR.forEach((p) => {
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
      if (p.bob) p.y = FLOOR - 12 - Math.abs(Math.sin(fr * 0.12)) * 26;
      if (p.boom && Math.sign(p.vx) !== Math.sign(p.vx - p.ax) && !p.back) {
        p.back = 1;
        p.y = p.y < FLOOR - 30 ? FLOOR - 14 : FLOOR - 44;
      }
      /* Plattformen schützen: fallende Geschosse zerschellen oben auf Plattformen statt durchzufallen */
      if (p.gnd !== "none" && p.vy > 0 && MODE !== "fly") {
        const ctr = p.kind === "wurst" || p.kind === "loeffel" || p.kind === "nudelholz",
          px = ctr ? p.x : p.x + p.w / 2,
          bot = ctr ? p.y + 3 : p.y + p.h;
        for (const m of MP) {
          if (m.gone || px < m.x - 2 || px > m.x + m.w + 2) continue;
          if (bot >= m.y && bot - p.vy <= m.y + 2) {
            p.life = 0;
            if (p.kind === "topf" || p.kind === "pfanne") sfx("clang");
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
            sfx("clang");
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
    PR = PR.filter((p) => p.life > 0 && p.x > cam - 80 && p.x < cam + VW + 80 && p.y < 300);
  }
  /* Alte Autoreifen fliegen von der Seite herein (L.tires = Abstand in Frames). Vorher blinkt ein Warnzeichen am Rand. */
  function stepTires(pb) {
    if (!L.tires) return;
    if (--tyT <= 0 && !fin) {
      tyT = L.tires + Math.floor(Math.random() * L.tires * 0.6);
      if (MODE === "car") {
        const x = cam + VW + 30,
          ty = trackY(x),
          ok = [0, 60, 120, 180].every((d) => trackY(x - d) != null);
        if (ty != null && ok && C.x > 300 && C.x < L.finish - 400)
          TY.push({ x, y: ty - 8, vx: -1.7, vy: 0, warn: 50, rot: 0, side: 1 });
        else tyT = 15;
      } else {
        const side = Math.random() < 0.5 ? -1 : 1,
          x = side > 0 ? cam + VW + 20 : cam - 20,
          y = Math.max(camY + 30, Math.min(camY + VH - 40, P.y - 20));
        TY.push({ x, y, vx: -side * 2.1, vy: -2.2, warn: 50, rot: 0, side });
      }
    }
    TY.forEach((t) => {
      if (t.warn > 0) {
        t.warn--;
        if (MODE === "car") {
          t.x = cam + VW + 30;
          const ty = trackY(t.x);
          if (ty == null) {
            t.dead = 1;
            return;
          }
          t.y = ty - 8;
        } else t.x = t.side > 0 ? cam + VW + 20 : cam - 20;
        if (t.warn === 0) sfx("throw");
        return;
      }
      t.x += t.vx;
      t.rot += t.vx * 0.12;
      if (MODE === "car") {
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
        if (!L.tower && t.y + 8 >= FLOOR) {
          t.y = FLOOR - 8;
          t.vy = -3.2;
        }
        if (t.y > camY + VH + 40) t.dead = 1;
      }
      if (t.x < cam - 60 || t.x > cam + VW + 60) t.dead = 1;
      const box = { x: t.x - 6, y: t.y - 6, w: 12, h: 12 };
      if (!t.dead && hit(pb, box)) {
        if (MODE !== "car" && (megaT > 0 || (P.vy > 1 && P.y + P.h - box.y < 12))) {
          t.dead = 1;
          if (!megaT) {
            P.vy = -6.5;
            P.bnc = 10;
          }
          sfx("boing");
          emit(t.x, t.y, 10, ["#222", "#555", "#888"], 2, 0.15, 18);
        } else die("Reifen-Treffer!");
      }
    });
    TY = TY.filter((t) => !t.dead);
  }
  function drawTires() {
    TY.forEach((t) => {
      if (t.warn > 0) {
        const ex = t.side > 0 ? cam + VW - 10 : cam + 10;
        cx.fillStyle = `rgba(255,79,42,${0.35 + 0.45 * (fr % 8 < 4)})`;
        cx.beginPath();
        cx.arc(ex, t.y, 8, 0, 7);
        cx.fill();
        cx.fillStyle = "#ffd23f";
        cx.font = "bold 12px sans-serif";
        cx.textAlign = "center";
        cx.fillText("!", ex, t.y + 4);
        cx.textAlign = "left";
        return;
      }
      cx.save();
      cx.translate(t.x, t.y);
      cx.rotate(t.rot);
      cx.fillStyle = "#1b1b1f";
      cx.beginPath();
      cx.arc(0, 0, 8, 0, 7);
      cx.fill();
      cx.strokeStyle = "#3a3a44";
      cx.lineWidth = 1;
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        cx.beginPath();
        cx.moveTo(Math.cos(a) * 6, Math.sin(a) * 6);
        cx.lineTo(Math.cos(a) * 8, Math.sin(a) * 8);
        cx.stroke();
      }
      cx.fillStyle = "#8a8f99";
      cx.beginPath();
      cx.arc(0, 0, 3.5, 0, 7);
      cx.fill();
      cx.fillStyle = "#1b1b1f";
      cx.fillRect(-1, -1, 2, 2);
      cx.restore();
    });
  }
  function hitProj(pb) {
    pb = { x: pb.x + 1, y: pb.y + 1, w: pb.w - 2, h: pb.h - 2 };
    PR.forEach((p) => {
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
    for (const s of TRK) {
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
    fr++;
    const targ = keys.R ? 4.8 : keys.L ? 1 : 2.6;
    if (C.ground) C.vx += (targ - C.vx) * (targ < C.vx ? 0.05 : 0.035);
    C.boost = false;
    if (keys.J && C.ground && !C.jheld) {
      C.vy = Math.min(C.vy, 0) - 5;
      C.ground = false;
      sfx("jump");
      emit(C.x, C.y, 6, ["#e8d8b0", "#fff"], 1.5, 0.05, 16);
    }
    if (!C.ground && keys.J && C.nitro > 0 && C.air > 6 && (C.airNit || 0) < 52) {
      /* Nitro pro Sprung begrenzt: weiter springen ja, ans Ende fliegen nein */
      C.vx = Math.min(6.4, C.vx + 0.13);
      C.vy -= 0.25;
      C.nitro = Math.max(0, C.nitro - 1.6);
      C.airNit = (C.airNit || 0) + 1.6;
      C.boost = true;
      if (!C.wasBoost) sfx("nitro");
      emit(C.x - 18, C.y - 6, 2, ["#7ef9ff", "#ffffff", "#4fa8ff", "#ffd23f"], 1.2, 0, 16, 3);
      PT.push({
        x: C.x - 20,
        y: C.y - 6,
        vx: -C.vx * 0.6 - 2,
        vy: Math.random() - 0.5,
        g: 0,
        life: 12,
        max: 12,
        c: "#ff9a3c",
        s: 4,
      });
    }
    C.wasBoost = C.boost;
    C.jheld = keys.J;
    if (C.ground) C.airNit = 0;
    NB.forEach((b) => {
      if (!b.got && Math.abs(b.x - C.x) < 22 && Math.abs(b.y - (C.y - 12)) < 26) {
        b.got = true;
        C.nitro = Math.min(100, C.nitro + 55);
        sfx("powerup");
        emit(b.x, b.y, 14, ["#7ef9ff", "#4fa8ff", "#ffffff"], 2.5, 0.05, 24);
        float(b.x, b.y - 16, "NITRO!", "#7ef9ff", true);
      }
    });
    if (C.ground) {
      const nx = C.x + C.vx,
        gy = trackY(nx);
      if (gy === null) {
        C.ground = false;
        C.x = nx;
        C.air = 0;
      } else if (gy < C.y - 14) {
        die("Gegen die Wand!");
        return;
      } else {
        const nvy = gy - C.y;
        if (C.vy < -1 && nvy > C.vy + 1.4) {
          C.ground = false;
          C.x = nx;
          C.y += C.vy;
          C.air = 0;
        } else {
          C.vy = nvy;
          C.y = gy;
          C.x = nx;
          C.ang += (Math.atan2(nvy, C.vx) - C.ang) * 0.4;
        }
      }
    } else {
      C.air = (C.air || 0) + 1;
      C.vy += 0.32;
      C.x += C.vx;
      C.y += C.vy;
      C.ang += (Math.max(-0.6, Math.min(0.6, Math.atan2(C.vy, C.vx) * 0.6)) - C.ang) * 0.08;
      const gy = trackY(C.x);
      if (gy !== null && C.y >= gy) {
        if (C.y - C.vy <= gy + 12) {
          const hard = C.vy > 6;
          C.y = gy;
          C.ground = true;
          sfx("land");
          emit(C.x, gy, hard ? 14 : 7, ["#e8d8b0", "#ffffff", "#c8b890"], hard ? 2.5 : 1.5, 0.08, 20);
          if (hard) shake(4, 8);
          C.vy = 0;
        } else {
          die("Gegen die Wand!");
          return;
        }
      }
    }
    C.wheel += C.vx * 0.25;
    if (C.y > 300) {
      die("Abgestürzt!");
      return;
    }
    if (C.ground && C.vx > 3.5 && fr % 3 === 0) emit(C.x - 14, C.y - 2, 1, ["rgba(232,216,176,.8)"], 0.6, -0.02, 16, 3);
    AU.engine(C.vx, C.boost);
    const cb = { x: C.x - 15, y: C.y - 17, w: 30, h: 14 };
    SP.forEach((s) => {
      const y = trackY(s.x + s.w / 2) ?? FLOOR;
      if (hit(cb, { x: s.x + 2, y: y - 10, w: s.w - 4, h: 10 })) die("Platter Reifen!");
    });
    stepTires(cb);
    OB.forEach((o) => {
      const y = trackY(o.x + 7) ?? FLOOR;
      if (hit(cb, { x: o.x + 2, y: y - 14, w: 10, h: 14 })) die(o.kind === "fass" ? "Fass-Crash!" : "Kegel-Crash!");
    });
    FL.forEach((f) => {
      if (flameState(f) === 2) {
        const y = trackY(f.x + 8) ?? FLOOR,
          b = { x: f.x, y: y - f.len, w: 16, h: f.len };
        if (hit(cb, shrink(b, 2))) die("Gegrillt!");
      }
    });
    SW.forEach((w) => {
      const a = Math.sin((fr * 2 * Math.PI) / w.per + w.ph);
      w.x = w.cx + w.ax * a;
      w.y = w.cy + w.ay * a;
      const nx = Math.max(cb.x, Math.min(w.x, cb.x + cb.w)),
        ny = Math.max(cb.y, Math.min(w.y, cb.y + cb.h));
      if (Math.hypot(w.x - nx, w.y - ny) < w.r - 2) die("Zersägt!");
    });
    CPS.forEach((c) => {
      if (!c.on && C.x > c.x) {
        c.on = true;
        cpt = { x: c.x, y: 0 };
        sfx("ding");
        float(c.x, (trackY(c.x) ?? FLOOR) - 44, "Checkpoint!", "#7ef9ff");
        emit(c.x, (trackY(c.x) ?? FLOOR) - 30, 14, ["#ffd23f", "#7ef9ff", "#ff4f9a"], 2.5, 0.1, 30);
      }
    });
    if (C.x > L.finish) finish();
    cam += (clampCam(C.x - 130 + C.vx * 10) - cam) * 0.12;
  }

  /* ---------- Spielschritt: Teppich ---------- */
  function stepFly() {
    fr++;
    if (!BS) cam = Math.min(W - VW, cam + (L.scroll || 1.2) * 0.9);
    const dx = (keys.R ? 1 : 0) - (keys.L ? 1 : 0);
    P.vx += (dx * 2.2 - P.vx) * 0.25;
    P.x += P.vx + (BS ? 0 : (L.scroll || 1.2) * 0.9); /* am Ende treibt der Teppich von selbst zur Flagge */
    if (keys.J) P.vy = Math.max(-2.8, P.vy - 0.32);
    else P.vy = Math.min(L.sink || 2.4, P.vy + (L.sink ? 0.1 : 0.15));
    P.y += P.vy;
    if (P.y < 6) {
      P.y = 6;
      P.vy = 0;
    }
    P.tilt += (P.vy * 0.06 + P.vx * 0.03 - P.tilt) * 0.2;
    P.x = Math.max(cam + 2, Math.min(cam + VW - 36, P.x));
    if (fr % 3 === 0)
      PT.push({
        x: P.x + 2,
        y: P.y + 24,
        vx: -1,
        vy: (Math.random() - 0.5) * 0.4,
        g: 0,
        life: 18,
        max: 18,
        c: ["#ffd23f", "#ff4f9a", "#7ef9ff"][fr % 3],
        s: 2,
      });
    const pb = { x: P.x + 9, y: P.y + 5, w: 17, h: 17 }; /* großzügige Trefferbox */
    if (BS && BS.hp <= 0 && P.y + 30 > (L.sea || 216)) {
      P.y = (L.sea || 216) - 30;
      if (P.vy > 0) P.vy = 0;
    } else if (P.y + 24 > (L.sea || 216)) die("Platsch!"); /* Boss besiegt: Boden wird fest */
    if (bt > 0) bt--;
    if (btCd > 0) btCd--;
    if (keys.F && !P.fk && !P.baz && !bt && btN > 0) {
      btN--;
      bt = 90;
      btCd = 60;
      sfx("flip");
      float(P.x + 17, P.y - 8, "ZEITLUPE! (" + btN + " übrig)", "#7ef9ff", true);
      if (ui.arm) ui.arm(btN, "⏳");
    } /* von Hand: F, ↓ oder ⏳-Knopf */
    P.fk = keys.F;
    const tf = (bt > 0 ? 0.35 : 1) * (L.boss ? 1 : 0.8); /* Teppich-Level: Vögel 20 % langsamer */
    if (
      !bt &&
      !btCd &&
      btN > 0 &&
      BI.some(
        (b) =>
          b.act &&
          !b.dead &&
          ((b.kind === "d" && b.st === 2) || b.kind === "s") &&
          b.x > P.x - 10 &&
          Math.hypot(b.x - P.x - 17, b.y - P.y - 12) < 95,
      )
    ) {
      btN--;
      bt = 80;
      btCd = 150;
      sfx("flip");
      float(P.x + 17, P.y - 8, "ZEITLUPE! (" + btN + " übrig)", "#7ef9ff", true);
      if (ui.arm) ui.arm(btN, "⏳");
    }
    BI.forEach((b) => {
      if (b.dead) return;
      const ox = b.x,
        oy = b.y;
      if (!b.act && b.x < cam + VW + 30) {
        b.act = true;
        if (Math.random() < 0.5) sfx("bird");
      }
      if (!b.act) return;
      if (b.kind === "w") {
        b.x -= b.sp * EASE;
        b.y = b.y0 + Math.sin(fr * 0.05 + b.ph) * 24;
      } else if (b.kind === "s") {
        b.x -= b.sp * 1.8 * EASE;
      } else if (b.kind === "d") {
        if (b.st === 0) {
          b.x -= b.sp;
          b.y = b.y0 + Math.sin(fr * 0.08 + b.ph) * 6;
          if (b.x - P.x < 150) {
            b.st = 1;
            b.t = 22;
            sfx("caw");
          }
        } else if (b.st === 1) {
          b.x -= b.sp * 0.3;
          if (--b.t <= 0) {
            b.st = 2;
            const ddx = P.x + 17 - b.x,
              ddy = P.y + 12 - b.y,
              d = Math.hypot(ddx, ddy) || 1;
            const ds = L.boss ? 4.2 : 3.6;
            b.vx = (ddx / d) * ds;
            b.vy = (ddy / d) * ds;
          }
        } else {
          b.x += b.vx;
          b.y += b.vy;
        }
      } else if (b.kind === "h") {
        b.x -= b.sp * 0.5;
        b.y += (P.y + 6 - b.y) * 0.02;
      }
      if (tf < 1 && b.act) {
        b.x = ox + (b.x - ox) * tf;
        b.y = oy + (b.y - oy) * tf;
        if (b.kind === "w") b.ph -= 0.05 * (1 - tf);
      }
      if (hit(pb, BS ? { x: b.x - 6, y: b.y - 4, w: 12, h: 8 } : { x: b.x - 5, y: b.y - 3, w: 10, h: 6 }))
        die("Vogel-Attacke!");
      if (b.x < cam - 50 || b.y > 280 || b.y < -60) b.dead = true;
    });
    TW.forEach((t) => {
      const box = t.hang ? { x: t.x, y: 0, w: t.w, h: t.top } : { x: t.x, y: t.top, w: t.w, h: VH - t.top };
      if (hit(pb, shrink(box, 1))) die("Bonk!");
    });
    DR.forEach((d) => {
      if ((fr + d.ph) % d.every === 0 && d.x > cam - 20 && d.x < cam + VW + 60)
        proj({ x: d.x - 9, y: -30, g: 0, w: 18, h: 14, kind: L.dropKind || "topf", gnd: "none", warn: 30, life: 300 });
    });
    stepProj();
    hitProj(pb);
    if (BS) stepBossCommon();
    CPS.forEach((c) => {
      if (!c.on && P.x > c.x) {
        c.on = true;
        cpt = { x: c.x, y: 90 };
        sfx("ding");
        float(P.x + 17, P.y - 10, "Checkpoint!", "#7ef9ff");
      }
    });
    if (!BS && cam >= W - VW - 1 && P.x > W - 70) finish();
    if (BS && BS.hp <= 0 && !BS.dead && D && hit(pb, { x: D.x - 6, y: D.y - 40, w: 32, h: 40 })) finish();
  }

  function finish() {
    if (fin) return;
    fin = 1;
    finT = 0;
    sfx("door");
    setTimeout(() => sfx("win"), 250);
    if (MODE === "car") AU.engineOff();
  }
  function stepFin() {
    finT++;
    if (finT % 6 === 0)
      emit(
        cam + 40 + Math.random() * 320,
        20 + Math.random() * 80,
        10,
        ["#ffd23f", "#ff4f9a", "#7ef9ff", "#7fd66b", "#ffffff"],
        2.5,
        0.08,
        45,
      );
    if (finT === 80) ui.won(deaths, pickles);
  }

  /* ---------- Zeichnen ---------- */
  let SKY = null;
  function drawBG() {
    if (!SKY) {
      SKY = cx.createLinearGradient(0, 0, 0, VH);
      SKY.addColorStop(0, T.sky[0]);
      SKY.addColorStop(1, T.sky[1]);
    }
    cx.fillStyle = SKY;
    cx.fillRect(0, 0, VW, VH);
    if (T.deco !== "clouds") {
      cx.fillStyle = "#ffffff";
      STARS.forEach((s) => {
        cx.globalAlpha = 0.25 + 0.35 * Math.abs(Math.sin(fr * 0.02 + s.s * 9));
        cx.fillRect(s.x, s.y, 1.5, 1.5);
      });
      cx.globalAlpha = 1;
    }
    const cs = Math.round(cam * dpr) / dpr,
      far = -cs * 0.2,
      near = -cs * 0.45;
    cx.save();
    if (T.deco === "dunes") {
      cx.fillStyle = "#ffd23f";
      cx.globalAlpha = 0.9;
      cx.beginPath();
      cx.arc(300, 120, 34, 0, 7);
      cx.fill();
      cx.globalAlpha = 1;
      cx.fillStyle = T.sky[1];
      for (let k = 0; k < 4; k++) cx.fillRect(260, 112 + k * 9, 80, 3);
    }
    if (T.deco === "village") {
      cx.fillStyle = "#ffd23f";
      cx.globalAlpha = 0.85;
      cx.beginPath();
      cx.arc(Math.round(VW * 0.72), 150, 26, 0, 7);
      cx.fill();
      cx.globalAlpha = 0.25;
      cx.beginPath();
      cx.arc(Math.round(VW * 0.72), 150, 40, 0, 7);
      cx.fill();
      cx.globalAlpha = 1;
      cx.fillStyle = "#4a3a7a";
      for (let k = 0; k < 7; k++) {
        const hx = ((((k * 130 - cs * 0.08) % 910) + 910) % 910) - 130;
        cx.beginPath();
        cx.ellipse(Math.round(hx * dpr) / dpr, 175, 110, 34 + ((k * 23) % 20), 0, Math.PI, 0);
        cx.fill();
      }
    }
    if (T.deco === "city" || T.deco === "sea") {
      cx.fillStyle = "#ff4fa3";
      cx.globalAlpha = 0.35;
      cx.beginPath();
      cx.arc(200, 170, 70, Math.PI, 0);
      cx.fill();
      cx.globalAlpha = 1;
    }
    for (let layer = 0; layer < 2; layer++) {
      const off = layer ? near : far;
      cx.fillStyle = layer ? T.near : T.far;
      DECO.forEach((d, i) => {
        if (i % 2 !== layer) return;
        const span = Math.max(W, 800) * (layer ? 0.45 : 0.2) + VW + 200,
          x = Math.round((((((d.x * (layer ? 0.45 : 0.2) + off) % span) + span) % span) - 100) * dpr) / dpr,
          base = FLOOR + 10; /* auf Gerätepixel runden, sonst flimmert es */
        switch (T.deco) {
          case "hills":
            cx.beginPath();
            cx.arc(x, base, 40 + d.s * 50, Math.PI, 0);
            cx.fill();
            break;
          case "trees":
            cx.fillRect(x - 3, base - 40 - d.s * 20, 6, 50);
            cx.beginPath();
            cx.arc(x, base - 50 - d.s * 20, 16 + d.s * 10, 0, 7);
            cx.fill();
            break;
          case "city": {
            const h = 40 + d.s * 90,
              w = 24 + d.t * 20;
            cx.fillRect(x, base - h, w, h);
            if (layer) {
              cx.fillStyle = "rgba(126,249,255,.5)";
              for (let r = 0, wy = base - h + 6; wy < base - 10; r++, wy += 10)
                for (let c = 0, wx = x + 4; wx < x + w - 4; c++, wx += 8)
                  if ((c * 7 + r * 3 + i) % 5 < 2) cx.fillRect(wx, wy, 3, 4);
              /* Fenstermuster hängt am Haus, nicht an der Bildschirmposition */ cx.fillStyle = T.near;
            }
            break;
          }
          case "sea":
            if (layer) {
              cx.fillRect(x, base - 30, 30, 12);
              cx.fillRect(x + 12, base - 54, 3, 24);
              cx.beginPath();
              cx.moveTo(x + 15, base - 54);
              cx.lineTo(x + 32, base - 34);
              cx.lineTo(x + 15, base - 34);
              cx.fill();
            } else {
              cx.fillRect(x, base - 20 - d.s * 30, 50, 40);
            }
            break;
          case "dunes":
            cx.beginPath();
            cx.ellipse(x, base, 70 + d.s * 40, 26 + d.s * 26, 0, Math.PI, 0);
            cx.fill();
            if (layer && d.t > 0.6) {
              cx.fillRect(x, base - 60, 5, 40);
              cx.fillRect(x - 8, base - 50, 8, 4);
              cx.fillRect(x - 8, base - 58, 4, 10);
              cx.fillRect(x + 5, base - 46, 8, 4);
              cx.fillRect(x + 9, base - 54, 4, 10);
            }
            break;
          case "clouds":
            cx.globalAlpha = layer ? 0.9 : 0.6;
            cx.fillStyle = "#ffffff";
            const cy = 30 + d.t * 120;
            cx.beginPath();
            cx.arc(x, cy, 14 + d.s * 10, 0, 7);
            cx.arc(x + 18, cy - 6, 18 + d.s * 10, 0, 7);
            cx.arc(x + 36, cy, 14 + d.s * 8, 0, 7);
            cx.fill();
            cx.globalAlpha = 1;
            break;
          case "factory": {
            const h = 50 + d.s * 70;
            cx.fillRect(x, base - h, 40, h);
            cx.fillRect(x + 8, base - h - 30, 8, 30);
            if (layer) {
              cx.fillStyle = "rgba(200,200,220,.25)";
              const sy = base - h - 34 - ((fr * 0.5 + d.t * 60) % 60);
              cx.beginPath();
              cx.arc(x + 12 + Math.sin(sy * 0.1) * 4, sy, 6 + (base - h - 34 - sy) * 0.1, 0, 7);
              cx.fill();
              cx.fillStyle = "#ff9a3c";
              cx.fillRect(x + 6, base - h + 10, 6, 6);
              cx.fillRect(x + 24, base - h + 10, 6, 6);
              cx.fillStyle = T.near;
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
                cx.fillRect(x, by - h, w, h);
                cx.beginPath();
                cx.moveTo(x - 4, by - h);
                cx.lineTo(x + w / 2, by - h - 16 - d.s * 6);
                cx.lineTo(x + w + 4, by - h);
                cx.fill();
                cx.fillStyle = "#ffcf6a";
                cx.fillRect(x + 5, by - h + 6, 6, 6);
                if (w > 36) cx.fillRect(x + w - 11, by - h + 6, 6, 6);
                cx.fillStyle = "#1a1030";
                cx.fillRect(x + Math.round(w / 2) - 3, by - 11, 6, 11);
                cx.fillStyle = T.near;
                for (let k = 1; k < 4; k++) cx.fillRect(x + w + k * 7, by - 9, 2, 9);
                cx.fillRect(x + w + 5, by - 7, 24, 2);
              } else if (d.t < 0.8) {
                cx.fillRect(x - 2, base - 46, 5, 46);
                cx.beginPath();
                cx.arc(x, base - 54, 14 + d.s * 6, 0, 7);
                cx.arc(x - 8, base - 44, 10, 0, 7);
                cx.arc(x + 9, base - 44, 10, 0, 7);
                cx.fill();
              } else {
                cx.fillRect(x, base - 50, 3, 50);
                cx.fillRect(x - 3, base - 52, 9, 4);
                cx.fillStyle = "rgba(255,207,106,.9)";
                cx.fillRect(x - 1, base - 48, 5, 4);
                cx.fillStyle = "rgba(255,207,106,.12)";
                cx.beginPath();
                cx.arc(x + 1, base - 46, 14, 0, 7);
                cx.fill();
                cx.fillStyle = T.near;
              }
            } else {
              /* hinten: Dorfsilhouette mit Kirchturm und Windrad */
              if (d.t < 0.25) {
                cx.fillRect(x, base - 70, 14, 70);
                cx.beginPath();
                cx.moveTo(x - 2, base - 70);
                cx.lineTo(x + 7, base - 96);
                cx.lineTo(x + 16, base - 70);
                cx.fill();
                cx.fillRect(x + 14, base - 40, 34, 40);
                cx.fillStyle = "#ffcf6a";
                cx.fillRect(x + 5, base - 60, 4, 6);
                cx.fillStyle = T.far;
              } else if (d.t < 0.4) {
                cx.fillRect(x - 1, base - 60, 3, 60);
                cx.save();
                cx.translate(x, base - 60);
                cx.rotate(fr * 0.01 + i);
                for (let k = 0; k < 3; k++) {
                  cx.rotate(2.094);
                  cx.fillRect(-1, 0, 2, 20);
                }
                cx.restore();
              } else {
                const w = 22 + d.s * 18,
                  h = 16 + d.s * 14;
                cx.fillRect(x, base - h, w, h);
                cx.beginPath();
                cx.moveTo(x - 3, base - h);
                cx.lineTo(x + w / 2, base - h - 12);
                cx.lineTo(x + w + 3, base - h);
                cx.fill();
                if (i % 3 === 0) {
                  cx.fillStyle = "rgba(255,207,106,.6)";
                  cx.fillRect(x + 4, base - h + 4, 4, 4);
                  cx.fillStyle = T.far;
                }
              }
            }
            break;
          case "fire":
            cx.globalAlpha = 0.25 + 0.15 * Math.sin(fr * 0.1 + i);
            cx.fillStyle = layer ? "#ff4f2a" : "#7a1a0a";
            cx.beginPath();
            cx.moveTo(x - 12, base);
            cx.quadraticCurveTo(x, base - 40 - d.s * 50 - Math.sin(fr * 0.08 + i) * 10, x + 12, base);
            cx.fill();
            cx.globalAlpha = 1;
            break;
        }
      });
    }
    cx.restore();
  }
  function drawPickles() {
    PK.forEach((k) => {
      if (k.got) return;
      const y = k.y + Math.sin(fr * 0.08 + k.x) * 2;
      cx.save();
      cx.translate(k.x, y);
      cx.rotate(0.35);
      cx.fillStyle = "rgba(127,214,107,.25)";
      cx.beginPath();
      cx.arc(0, 0, 10 + Math.sin(fr * 0.15) * 1.5, 0, 7);
      cx.fill();
      cx.fillStyle = "#3f8a2f";
      cx.beginPath();
      cx.ellipse(0, 0, 4.5, 8, 0, 0, 7);
      cx.fill();
      cx.fillStyle = "#6fbf4a";
      cx.beginPath();
      cx.ellipse(-1, -1, 3, 6.5, 0, 0, 7);
      cx.fill();
      cx.fillStyle = "#2a5f20";
      cx.fillRect(-1, -5, 1, 1);
      cx.fillRect(1, -1, 1, 1);
      cx.fillRect(-1, 3, 1, 1);
      cx.fillStyle = "rgba(255,255,255,.6)";
      cx.fillRect(-2, -5, 1, 4);
      cx.restore();
    });
  }
  function drawTramps() {
    TRA.forEach((t) => {
      const q = t.sq > 0 ? Math.sin((t.sq / 12) * Math.PI) * 4 : 0,
        x = t.x - 13,
        y = t.y;
      cx.fillStyle = "#7ef9ff";
      cx.fillRect(x + 2, y - 7 + q, 2, 7 - q);
      cx.fillRect(x + 22, y - 7 + q, 2, 7 - q);
      cx.fillRect(x + 12, y - 6 + q, 2, 6 - q);
      cx.fillStyle = "#1a0b2e";
      cx.fillRect(x, y - 9 + q, 26, 3);
      cx.fillStyle = fr % 20 < 10 ? "#ff4f9a" : "#ffffff";
      cx.fillRect(x + 1, y - 10 + q, 24, 2);
    });
  }
  function drawGround() {
    F.forEach((f) => {
      if (f.x + f.w < cam - 10 || f.x > cam + VW + 10) return;
      cx.fillStyle = f.t === -1 ? "#c77dff" : T.ground;
      cx.fillRect(f.x, f.y, f.w, f.h);
      cx.fillStyle = "rgba(0,0,0,.12)";
      if (f.h > 20)
        for (let x = f.x + 6; x < f.x + f.w - 4; x += 18) cx.fillRect(x, f.y + 12 + (((x / 18) | 0) % 2) * 14, 8, 4);
      cx.fillStyle = T.edge;
      if (f.roof) cx.fillRect(f.x, f.y + f.h - 4, f.w, 4);
      else cx.fillRect(f.x, f.y, f.w, 4);
      if (f.t === -1 && f.st) {
        cx.fillStyle = "rgba(255,255,255,.5)";
        cx.fillRect(f.x + (fr % 4), f.y, f.w - 3, 2);
      }
    });
  }
  function drawNitroBottles() {
    NB.forEach((b) => {
      if (b.got || b.x < cam - 20 || b.x > cam + VW + 20) return;
      const y = b.y + Math.sin(fr * 0.1 + b.x) * 2;
      cx.fillStyle = `rgba(126,249,255,${0.18 + 0.1 * Math.sin(fr * 0.2)})`;
      cx.beginPath();
      cx.arc(b.x, y, 12, 0, 7);
      cx.fill();
      cx.fillStyle = "#1a5fd0";
      cx.fillRect(b.x - 5, y - 7, 10, 15);
      cx.fillStyle = "#4fa8ff";
      cx.fillRect(b.x - 4, y - 6, 3, 13);
      cx.fillStyle = "#cfd6e0";
      cx.fillRect(b.x - 2, y - 11, 4, 4);
      cx.fillStyle = "#ff4f2a";
      cx.fillRect(b.x - 3, y - 12, 6, 2);
      cx.fillStyle = "#ffffff";
      cx.font = "bold 7px Nunito, sans-serif";
      cx.textAlign = "center";
      cx.fillText("N", b.x + 1, y + 4);
      cx.textAlign = "left";
    });
  }
  function drawTrack() {
    TRK.forEach((s) => {
      cx.fillStyle = T.ground;
      cx.beginPath();
      cx.moveTo(s[0][0], 260);
      s.forEach((p) => cx.lineTo(p[0], p[1]));
      cx.lineTo(s[s.length - 1][0], 260);
      cx.closePath();
      cx.fill();
      cx.strokeStyle = T.edge;
      cx.lineWidth = 4;
      cx.beginPath();
      s.forEach((p, i) => (i ? cx.lineTo(p[0], p[1] + 2) : cx.moveTo(p[0], p[1] + 2)));
      cx.stroke();
      cx.strokeStyle = "rgba(255,255,255,.35)";
      cx.lineWidth = 1;
      cx.setLineDash([8, 10]);
      cx.beginPath();
      s.forEach((p, i) => (i ? cx.lineTo(p[0], p[1] + 12) : cx.moveTo(p[0], p[1] + 12)));
      cx.stroke();
      cx.setLineDash([]);
      for (let i = 0; i < s.length - 1; i++) {
        const a = s[i],
          b = s[i + 1];
        if (b[1] < a[1] - 10 && b[0] > a[0]) {
          /* Schanze */ cx.fillStyle = "#ffd23f";
          for (let k = 0; k < 3; k++) {
            const t = (k + 0.5) / 3,
              x = a[0] + (b[0] - a[0]) * t,
              y = a[1] + (b[1] - a[1]) * t;
            cx.beginPath();
            cx.moveTo(x - 4, y + 12);
            cx.lineTo(x + 2, y + 7);
            cx.lineTo(x - 4, y + 2);
            cx.fill();
          }
        }
      }
    });
    OB.forEach((o) => {
      const y = trackY(o.x + 7) ?? FLOOR;
      if (o.kind === "fass") {
        cx.fillStyle = "#c0392b";
        cx.fillRect(o.x, y - 16, 14, 16);
        cx.fillStyle = "#ffd23f";
        cx.fillRect(o.x, y - 12, 14, 2);
        cx.fillRect(o.x, y - 6, 14, 2);
        cx.fillStyle = "#1a0b2e";
        cx.font = "bold 7px sans-serif";
        cx.fillText("☠", o.x + 3, y - 7);
      } else {
        cx.fillStyle = "#ff7a1a";
        cx.beginPath();
        cx.moveTo(o.x, y);
        cx.lineTo(o.x + 7, y - 16);
        cx.lineTo(o.x + 14, y);
        cx.fill();
        cx.fillStyle = "#fff";
        cx.fillRect(o.x + 4, y - 9, 6, 3);
      }
    });
    if (L.finish) {
      const fy = trackY(L.finish) ?? FLOOR;
      drawFlag(L.finish, fy);
    }
  }
  function drawFlag(x, y) {
    cx.fillStyle = "#fff";
    cx.fillRect(x, y - 60, 3, 60);
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < 5; c++) {
        cx.fillStyle = (r + c) % 2 ? "#1a0b2e" : "#ffffff";
        cx.fillRect(x + 3 + c * 5, y - 60 + r * 5 + Math.sin(fr * 0.15 + c) * 1.5, 5, 5);
      }
  }
  function drawSpikes() {
    SP.forEach((s) => {
      if (s.h <= 0) return;
      const y0 = MODE === "car" ? (trackY(s.x + s.w / 2) ?? FLOOR) : s.y;
      cx.fillStyle = "#e8e8ff";
      for (let x = s.x; x < s.x + s.w - 1; x += 8) {
        cx.beginPath();
        cx.moveTo(x, y0);
        cx.lineTo(x + 4, y0 - s.h);
        cx.lineTo(x + 8, y0);
        cx.fill();
      }
      cx.fillStyle = "rgba(255,79,154,.6)";
      for (let x = s.x; x < s.x + s.w - 1; x += 8) cx.fillRect(x + 3, y0 - s.h, 2, 2);
    });
  }
  function drawThings() {
    if (L.water) {
      cx.fillStyle = "#1f6fd1";
      cx.fillRect(cam, FLOOR + 4, VW, 40);
      cx.fillStyle = "#7ef9ff";
      for (let x = Math.floor(cam / 20) * 20 - 20; x < cam + VW + 20; x += 20) {
        const o = (fr * 0.8) % 20;
        cx.beginPath();
        cx.arc(x + o, FLOOR + 6, 6, Math.PI, 0);
        cx.fill();
      }
    }
    /* Bäume */
    TRS.forEach((tr) => {
      const x = tr.x;
      cx.fillStyle = "#6b3e1f";
      cx.fillRect(x - 6, 130, 12, 70);
      cx.fillRect(x - 14, 150, 10, 4);
      cx.fillStyle = "#2e8b3d";
      cx.beginPath();
      cx.arc(x, 118, 34, 0, 7);
      cx.arc(x - 22, 128, 20, 0, 7);
      cx.arc(x + 22, 128, 20, 0, 7);
      cx.fill();
      cx.fillStyle = "#3fae4f";
      cx.beginPath();
      cx.arc(x - 8, 108, 18, 0, 7);
      cx.fill();
      tr.apples.forEach((a) => {
        if (a.st === 4 || a.st === 5) return;
        cx.fillStyle = a.st === 1 ? (fr % 6 < 3 ? "#ff6a6a" : "#e8323c") : "#e8323c";
        cx.beginPath();
        cx.arc(a.x, a.y, 5, 0, 7);
        cx.fill();
        cx.fillStyle = "#ffb0b0";
        cx.fillRect(a.x - 3, a.y - 3, 2, 2);
        cx.fillStyle = "#4a2a10";
        cx.fillRect(a.x - 0.5, a.y - 8, 1, 3);
        if (a.st === 2 && L.shadows !== false) {
          cx.fillStyle = "rgba(0,0,0,.3)";
          const s = Math.max(2, 7 - (FLOOR - a.y) / 20);
          cx.beginPath();
          cx.ellipse(a.x, FLOOR + 1, s, 2, 0, 0, 7);
          cx.fill();
        }
      });
    });
    SW.forEach((w) => {
      cx.save();
      cx.translate(w.x, w.y);
      if (w.kind === "fish") {
        const up = Math.cos((fr * 2 * Math.PI) / w.per + w.ph) < 0;
        cx.scale(1, up ? 1 : -1);
        cx.fillStyle = "#ff9a3c";
        cx.beginPath();
        cx.ellipse(0, 0, 7, w.r, 0, 0, 7);
        cx.fill();
        cx.beginPath();
        cx.moveTo(-6, w.r - 2);
        cx.lineTo(0, w.r - 6);
        cx.lineTo(6, w.r - 2);
        cx.lineTo(0, w.r + 6);
        cx.fill();
        cx.fillStyle = "#fff";
        cx.fillRect(-4, -5, 3, 3);
        cx.fillRect(1, -5, 3, 3);
        cx.fillStyle = "#1a0b2e";
        cx.fillRect(-3, -4, 1, 2);
        cx.fillRect(2, -4, 1, 2);
      } else {
        cx.rotate(fr * 0.25);
        cx.fillStyle = "#cfd6e6";
        cx.beginPath();
        for (let k = 0; k < 16; k++) {
          const a = (k * Math.PI) / 8,
            rr = k % 2 ? w.r - 3 : w.r + 1;
          cx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        cx.fill();
        cx.fillStyle = "#6b6f80";
        cx.beginPath();
        cx.arc(0, 0, w.r * 0.35, 0, 7);
        cx.fill();
        cx.fillStyle = "#ff4f2a";
        cx.fillRect(-1, -w.r * 0.35, 2, 3);
      }
      cx.restore();
    });
    BD.forEach((b) => {
      cx.fillStyle = "#ffd23f";
      cx.beginPath();
      cx.ellipse(b.x + b.w / 2, b.y + 4, b.w / 2, 4, 0, 0, 7);
      cx.fill();
      cx.fillStyle = "#ff4f9a";
      cx.fillRect(b.x + 6, b.y + 3, b.w - 12, 2);
      if (b.go && b.x < b.x2) {
        cx.fillStyle = "#fff";
        cx.fillRect(b.x - 6 - (fr % 4), b.y + 4, 4, 2);
      }
    });
    TK.forEach((t) => drawTank(t.x, t.y, t.w, t.face, 0, fr));
    MP.forEach((m) => {
      if (m.gone) {
        if (m.gone > 60 && m.crumble) {
          cx.fillStyle = "#e8323c";
          for (let k = 0; k < 6; k++)
            cx.fillRect(
              m.x + 12 + Math.cos(k) * (80 - m.gone) * 0.8,
              m.y + 6 + Math.sin(k * 2) * (80 - m.gone) * 0.5,
              4,
              4,
            );
        }
        return;
      }
      if (!m.crumble) {
        cx.fillStyle = "#c77dff";
        cx.fillRect(m.x, m.y, m.w, m.h);
        cx.fillStyle = T.edge;
        cx.fillRect(m.x, m.y, m.w, 3);
        cx.fillStyle = "rgba(0,0,0,.2)";
        cx.fillRect(m.x + 2, m.y + m.h - 2, m.w - 4, 2);
        return;
      }
      const sq = m.st > 22 ? 1 + (m.st - 22) / 20 : 1;
      cx.fillStyle = "#e8323c";
      cx.beginPath();
      cx.ellipse(m.x + m.w / 2, m.y + 9, (m.w / 2) * sq, 11 / sq, 0, 0, 7);
      cx.fill();
      cx.fillStyle = "#ff8a8a";
      cx.fillRect(m.x + 5, m.y + 4, 4, 3);
      cx.fillStyle = "#2e8b3d";
      cx.beginPath();
      cx.moveTo(m.x + m.w / 2 - 8, m.y);
      cx.lineTo(m.x + m.w / 2, m.y + 5);
      cx.lineTo(m.x + m.w / 2 + 8, m.y);
      cx.lineTo(m.x + m.w / 2, m.y - 3);
      cx.fill();
      cx.fillStyle = "#1a0b2e";
      cx.fillRect(m.x + 7, m.y + 9, 2, 3);
      cx.fillRect(m.x + m.w - 9, m.y + 9, 2, 3);
    });
    FL.forEach((f) => {
      const st = flameState(f),
        y0 = MODE === "car" ? (trackY(f.x + 8) ?? FLOOR) : f.y;
      if (f.dir === "up") {
        cx.fillStyle = st === 1 ? "#ff4f2a" : "#5a5a7a";
        cx.fillRect(f.x, y0 - 6, 16, 6);
        if (st === 1) {
          cx.fillStyle = "rgba(255,79,42,.35)";
          cx.fillRect(f.x - 2, y0 - 10, 20, 4);
        }
      } else if (f.dir === "down") {
        cx.fillStyle = st === 1 ? "#ff4f2a" : "#5a5a7a";
        cx.fillRect(f.x, y0 - 6, 16, 6);
      } else {
        cx.fillStyle = "#5a5a7a";
        cx.fillRect(f.x, y0 - 30, 14, 30);
        cx.fillStyle = st === 1 ? "#ff4f2a" : "#3a3a5a";
        cx.fillRect(f.x - 4, y0 - 21, 6, 10);
      }
      if (st !== 2) return;
      const b = f.dir === "up" ? { x: f.x, y: y0 - f.len, w: 16, h: f.len } : flameBox(f);
      for (let k = 0; k < 16; k++) {
        const r = Math.random();
        cx.fillStyle = ["#ffd23f", "#ff9a3c", "#ff4f2a", "#fff3b0"][k % 4];
        if (f.dir === "up") {
          const yy = y0 - 6 - r * b.h,
            ww = 16 * (1 - r * 0.6);
          cx.fillRect(f.x + 8 - ww / 2 + (Math.random() - 0.5) * 4, yy, ww, 6);
        } else if (f.dir === "down") {
          const yy = y0 + r * b.h,
            ww = 16 * (1 - r * 0.6);
          cx.fillRect(f.x + 8 - ww / 2 + (Math.random() - 0.5) * 4, yy, ww, 6);
        } else {
          const xx = f.x - 4 - r * b.w,
            hh = 12 * (1 - r * 0.5);
          cx.fillRect(xx, y0 - 16 - hh / 2 + (Math.random() - 0.5) * 3, 7, hh);
        }
      }
      if (fr % 2 === 0)
        PT.push({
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
    TH.forEach((t) => drawWilli(t.x, t.y, t.arm, 1));
    FO.forEach((o) => {
      if (o.dead > 20) return;
      const y = o.kind === "biene" ? o.yy : o.y - o.h;
      drawFoe(o, y);
    });
    (L.rspikes || []).forEach(([a, b]) => {
      cx.fillStyle = "#e8e8ff";
      for (let x = a; x < b - 1; x += 8) {
        cx.beginPath();
        cx.moveTo(x, 40);
        cx.lineTo(x + 4, 50);
        cx.lineTo(x + 8, 40);
        cx.fill();
      }
    });
    const pad = (a, b, up) => {
      cx.fillStyle = (up ? gs > 0 : gs < 0) ? "#7ef9ff" : "#3a6a7a";
      const y = up ? FLOOR : 40;
      cx.fillRect(a, up ? y - 3 : y, b - a, 3);
      cx.beginPath();
      if (up) {
        cx.moveTo(a + 2, y - 6);
        cx.lineTo((a + b) / 2, y - 16 - Math.sin(fr * 0.15) * 2);
        cx.lineTo(b - 2, y - 6);
      } else {
        cx.moveTo(a + 2, y + 6);
        cx.lineTo((a + b) / 2, y + 16 + Math.sin(fr * 0.15) * 2);
        cx.lineTo(b - 2, y + 6);
      }
      cx.fill();
    };
    if (L.gpad) pad(L.gpad[0], L.gpad[1], 1);
    (L.gpads || []).forEach(([a, b]) => pad(a, b, 1));
    (L.rpads || []).forEach(([a, b]) => pad(a, b, 0));
    if (L.ceil) {
      cx.fillStyle = "#3a2a5a";
      cx.fillRect(cam, 0, VW, L.ceil - 14);
      cx.fillStyle = "#e8e8ff";
      for (let x = Math.floor(cam / 10) * 10; x < cam + VW; x += 10) {
        cx.beginPath();
        cx.moveTo(x, L.ceil - 14);
        cx.lineTo(x + 5, L.ceil - 2);
        cx.lineTo(x + 10, L.ceil - 14);
        cx.fill();
      }
    }
    CR.forEach((c) => {
      cx.fillStyle = "#7ef9ff";
      cx.fillRect(c.x, c.y, c.w, c.h);
      cx.fillStyle = "#1a0b2e";
      cx.fillRect(c.x + 8, c.y + 8, 6, 4);
      cx.fillRect(c.x + c.w - 14, c.y + 8, 6, 4);
      cx.fillRect(c.x + 10, c.y + 17, c.w - 20, 3);
    });
    CPS.forEach((c) => {
      cx.fillStyle = "#cfd6e6";
      cx.fillRect(c.x, c.y - 40, 2, 40);
      cx.fillStyle = c.on ? "#7fd66b" : "#ff4f9a";
      cx.beginPath();
      cx.moveTo(c.x + 2, c.y - 40);
      cx.lineTo(c.x + 18 + Math.sin(fr * 0.2) * 2, c.y - 34);
      cx.lineTo(c.x + 2, c.y - 28);
      cx.fill();
      if (c.on) {
        cx.fillStyle = "#fff";
        cx.font = "bold 7px sans-serif";
        cx.fillText("✓", c.x + 4, c.y - 31);
      }
    });
    /* Teppich-Welt */
    if (MODE === "fly") {
      cx.fillStyle = L.seaColor || "#1f6fd1";
      cx.fillRect(cam, L.sea || 216, VW, 40);
      cx.fillStyle = "#7ef9ff";
      for (let x = Math.floor(cam / 24) * 24 - 24; x < cam + VW + 24; x += 24) {
        const o = (fr * 0.6) % 24;
        cx.beginPath();
        cx.arc(x + o, (L.sea || 216) + 2, 7, Math.PI, 0);
        cx.fill();
      }
      if (BS && BS.hp <= 0) {
        const sy = (L.sea || 216) - 6;
        cx.fillStyle = "#4fae5a";
        cx.fillRect(cam, sy, VW, 46);
        cx.fillStyle = "#ffd23f";
        cx.fillRect(cam, sy, VW, 3);
      } /* Boss besiegt: Wasser wird zu festem Boden */
      TW.forEach((t) => {
        if (t.x + t.w < cam - 10 || t.x > cam + VW + 10) return;
        cx.fillStyle = T.ground;
        if (t.hang) {
          cx.fillRect(t.x, 0, t.w, t.top);
          cx.fillStyle = T.edge;
          cx.fillRect(t.x, t.top - 4, t.w, 4);
          cx.fillStyle = "#e8e8ff";
          for (let x = t.x; x < t.x + t.w - 1; x += 8) {
            cx.beginPath();
            cx.moveTo(x, t.top);
            cx.lineTo(x + 4, t.top + 7);
            cx.lineTo(x + 8, t.top);
            cx.fill();
          }
        } else {
          cx.fillRect(t.x, t.top, t.w, VH - t.top);
          cx.fillStyle = T.edge;
          cx.fillRect(t.x - 3, t.top, t.w + 6, 5);
          cx.fillStyle = "rgba(0,0,0,.2)";
          for (let y = t.top + 12; y < VH; y += 14) cx.fillRect(t.x + 4, y, t.w - 8, 4);
        }
      });
      BI.forEach((b) => {
        if (!b.act || b.dead) return;
        drawBird(b);
      });
      if (!BS) {
        drawFlag(W - 40, L.sea || 216);
      }
    }
  }
  function drawBird(b) {
    const flap = Math.sin(fr * 0.4 + b.ph) > 0,
      warn = b.kind === "d" && b.st === 1;
    cx.save();
    cx.translate(b.x, b.y);
    if (b.kind === "d" && b.st === 2) cx.rotate(Math.atan2(b.vy, b.vx) + Math.PI);
    cx.fillStyle = warn
      ? fr % 4 < 2
        ? "#ff4f2a"
        : "#ffd23f"
      : b.kind === "d"
        ? "#3a2a5a"
        : b.kind === "s"
          ? "#ff4f9a"
          : b.kind === "h"
            ? "#7a5a3a"
            : "#e8e8ff";
    cx.beginPath();
    cx.ellipse(0, 0, 9, 5, 0, 0, 7);
    cx.fill();
    cx.beginPath();
    cx.moveTo(-2, -1);
    cx.lineTo(4, flap ? -10 : 6);
    cx.lineTo(7, -1);
    cx.fill();
    cx.fillStyle = "#ffd23f";
    cx.beginPath();
    cx.moveTo(-9, -1);
    cx.lineTo(-14, 1);
    cx.lineTo(-9, 2);
    cx.fill();
    cx.fillStyle = "#fff";
    cx.fillRect(-7, -3, 3, 3);
    cx.fillStyle = "#1a0b2e";
    cx.fillRect(-7, -2, 1.5, 2);
    if (b.kind === "d") {
      cx.fillStyle = "#1a0b2e";
      cx.fillRect(-8, -5, 5, 1.5);
    }
    cx.restore();
  }
  function drawFoe(o, y) {
    const x = o.x,
      sq = o.dead ? Math.max(0.15, 1 - o.dead / 10) : 1;
    cx.save();
    cx.translate(x + o.w / 2, y + o.h);
    cx.scale(o.dead ? 1 + o.dead / 20 : 1, sq);
    cx.translate(-x - o.w / 2, -y - o.h);
    if (o.kind === "zwiebel" || o.kind === "knoblauch") {
      const kn = o.kind === "knoblauch",
        w = Math.sin(fr * 0.3 + o.ph) * 1.5;
      cx.fillStyle = kn ? "#f7f1e3" : "#e9d7ff";
      cx.beginPath();
      cx.ellipse(x + 9, y + 11, 9, 8, 0, 0, 7);
      cx.fill();
      cx.fillStyle = kn ? "#e6d6b4" : "#c77dff";
      cx.beginPath();
      cx.moveTo(x + 4, y + 5);
      cx.quadraticCurveTo(x + 9, y - 6, x + 14, y + 5);
      cx.fill();
      cx.fillStyle = kn ? "#cfe3a0" : "#7fd66b";
      cx.fillRect(x + 8, y - 6, 2, 6);
      if (kn) {
        cx.strokeStyle = "rgba(170,140,100,.55)";
        cx.beginPath();
        cx.moveTo(x + 4, y + 6);
        cx.quadraticCurveTo(x + 2, y + 14, x + 6, y + 18);
        cx.moveTo(x + 14, y + 6);
        cx.quadraticCurveTo(x + 16, y + 14, x + 12, y + 18);
        cx.stroke();
      }
      cx.strokeStyle = kn ? "rgba(170,140,100,.6)" : "rgba(160,100,220,.6)";
      cx.beginPath();
      cx.moveTo(x + 9, y + 3);
      cx.lineTo(x + 9, y + 18);
      cx.stroke();
      cx.fillStyle = "#fff";
      cx.fillRect(x + (o.dir < 0 ? 3 : 8), y + 8, 4, 4);
      cx.fillRect(x + (o.dir < 0 ? 9 : 13), y + 8, 3, 4);
      cx.fillStyle = "#1a0b2e";
      cx.fillRect(x + (o.dir < 0 ? 3 : 10), y + 9, 2, 3);
      cx.fillRect(x + (o.dir < 0 ? 9 : 14), y + 9, 2, 3);
      cx.fillStyle = "#7ef9ff";
      cx.fillRect(x + (o.dir < 0 ? 4 : 11), y + 13 + (fr % 20) / 5, 1, 2);
      cx.fillStyle = "#8a5a2a";
      cx.fillRect(x + 4 + w, y + 18, 3, 2);
      cx.fillRect(x + 11 - w, y + 18, 3, 2);
    } else if (o.kind === "igel") {
      cx.fillStyle = "#5a3a2a";
      cx.beginPath();
      for (let k = 0; k <= 8; k++) {
        const a = Math.PI + (k * Math.PI) / 8,
          r = k % 2 ? 6 : 12;
        cx.lineTo(x + 9 + Math.cos(a) * r, y + 16 + Math.sin(a) * r);
      }
      cx.fill();
      cx.fillStyle = "#e8e8ff";
      for (let k = 1; k < 8; k += 2) {
        const a = Math.PI + (k * Math.PI) / 8;
        cx.fillRect(x + 9 + Math.cos(a) * 11 - 1, y + 16 + Math.sin(a) * 11 - 1, 2, 2);
      }
      cx.fillStyle = "#d9a070";
      cx.beginPath();
      cx.ellipse(x + (o.dir < 0 ? 3 : 15), y + 14, 5, 4, 0, 0, 7);
      cx.fill();
      cx.fillStyle = "#1a0b2e";
      cx.fillRect(x + (o.dir < 0 ? 0 : 17), y + 13, 2, 2);
      cx.fillRect(x + (o.dir < 0 ? 3 : 14), y + 11, 2, 2);
    } else if (o.kind === "tomatino") {
      const b = Math.abs(Math.sin(fr * 0.25 + o.ph)) * 2; /* kleine laufende Tomate */
      cx.fillStyle = "#e8323c";
      cx.beginPath();
      cx.ellipse(x + 7, y + 8 - b, 7, 6, 0, 0, 7);
      cx.fill();
      cx.fillStyle = "#ff8a8a";
      cx.fillRect(x + 3, y + 4 - b, 3, 2);
      cx.fillStyle = "#3fae4f";
      cx.fillRect(x + 5, y + 1 - b, 5, 2);
      cx.fillRect(x + 7, y - 1 - b, 1, 2);
      cx.fillStyle = "#fff";
      cx.fillRect(x + (o.dir < 0 ? 2 : 7), y + 6 - b, 3, 3);
      cx.fillStyle = "#1a0b2e";
      cx.fillRect(x + (o.dir < 0 ? 2 : 8), y + 7 - b, 2, 2);
      cx.fillStyle = "#8a1a1a";
      cx.fillRect(x + 2 + (fr % 10 < 5 ? 0 : 2), y + 13, 3, 1);
      cx.fillRect(x + 8 + (fr % 10 < 5 ? 2 : 0), y + 13, 3, 1);
    } else if (o.kind === "biene") {
      cx.fillStyle = "#ffd23f";
      cx.beginPath();
      cx.ellipse(x + 8, y + 8, 8, 6, 0, 0, 7);
      cx.fill();
      cx.fillStyle = "#1a0b2e";
      cx.fillRect(x + 6, y + 2, 2, 12);
      cx.fillRect(x + 10, y + 2, 2, 12);
      cx.fillStyle = "rgba(255,255,255,.7)";
      cx.beginPath();
      cx.ellipse(x + 6, y + (fr % 4 < 2 ? 0 : 2), 4, 3, 0, 0, 7);
      cx.ellipse(x + 11, y + (fr % 4 < 2 ? 0 : 2), 4, 3, 0, 0, 7);
      cx.fill();
      cx.fillStyle = "#1a0b2e";
      cx.fillRect(x + (o.dir < 0 ? 1 : 13), y + 6, 2, 2);
      cx.beginPath();
      cx.moveTo(x + (o.dir < 0 ? 16 : 0), y + 8);
      cx.lineTo(x + (o.dir < 0 ? 20 : -4), y + 9);
      cx.lineTo(x + (o.dir < 0 ? 16 : 0), y + 10);
      cx.fill();
    }
    cx.restore();
  }
  function drawProj() {
    PR.forEach((p) => {
      if (p.warn > 0) {
        const gy = MODE === "fly" ? L.sea || 216 : FLOOR;
        cx.fillStyle = `rgba(255,79,42,${0.25 + 0.35 * (fr % 8 < 4)})`;
        cx.beginPath();
        cx.ellipse(p.x + p.w / 2, gy + 1, 11 - p.warn * 0.1, 3, 0, 0, 7);
        cx.fill();
        cx.fillStyle = "#ffd23f";
        cx.font = "bold 12px sans-serif";
        cx.textAlign = "center";
        cx.fillText("!", p.x + p.w / 2, gy - 6);
        return;
      }
      cx.save();
      cx.translate(p.x + (p.cent ? 0 : 0), p.y);
      switch (p.kind) {
        case "wurst":
          cx.rotate(p.rot);
          cx.fillStyle = "#a0522d";
          cx.beginPath();
          cx.ellipse(0, 0, 8, 3.5, 0, 0, 7);
          cx.fill();
          cx.fillStyle = "#d9824a";
          cx.fillRect(-5, -2, 7, 1);
          break;
        case "doener": {
          const fl = p.vx > 0;
          if (fl) {
            cx.translate(p.w, 0);
            cx.scale(-1, 1);
          } /* Rollo-Döner: Fladen gerollt, Alufolie hinten, Füllung vorne */
          cx.fillStyle = "#e8c27a";
          cx.fillRect(2, 0, p.w - 4, p.h);
          cx.fillStyle = "#c9964a";
          cx.fillRect(4, 1, 2, p.h - 2);
          cx.fillRect(8, 1, 2, p.h - 2);
          cx.fillStyle = "#cfd6e0";
          cx.fillRect(p.w - 5, 0, 5, p.h);
          cx.fillStyle = "#ffffff";
          cx.fillRect(p.w - 4, 1, 1, p.h - 2);
          cx.fillStyle = "#7fd66b";
          cx.fillRect(0, 1, 3, 2);
          cx.fillStyle = "#e8323c";
          cx.fillRect(0, 3, 3, 2);
          cx.fillStyle = "#8a4a2a";
          cx.fillRect(0, 5, 3, 2);
          cx.fillStyle = "rgba(255,255,255,.35)";
          cx.fillRect(p.w + 2, 2, 6, 2);
          break;
        }
        case "kugel":
          cx.fillStyle = "#ffd23f";
          cx.fillRect(0, 0, p.w, p.h);
          cx.fillStyle = "#ff4f2a";
          cx.fillRect(p.vx < 0 ? p.w : -4, 1, 4, p.h - 2);
          cx.fillStyle = "rgba(255,255,255,.4)";
          cx.fillRect(p.vx < 0 ? p.w + 4 : -10, 2, 6, 2);
          break;
        case "shock":
          cx.fillStyle = "#ffd23f";
          cx.beginPath();
          cx.moveTo(0, 12);
          cx.lineTo(6, 0);
          cx.lineTo(12, 12);
          cx.fill();
          cx.fillStyle = "rgba(255,210,63,.4)";
          cx.fillRect(p.vx < 0 ? 12 : -8, 8, 8, 4);
          break;
        case "tomate":
        case "apfel":
          cx.translate(p.w / 2, p.h / 2);
          cx.rotate(p.rot);
          cx.fillStyle = p.kind === "apfel" ? "#7fd66b" : "#e8323c";
          cx.beginPath();
          cx.arc(0, 0, 6, 0, 7);
          cx.fill();
          cx.fillStyle = "#2e8b3d";
          cx.fillRect(-3, -7, 6, 2);
          cx.fillStyle = "rgba(255,255,255,.5)";
          cx.fillRect(-3, -3, 2, 2);
          break;
        case "banane":
          cx.translate(p.w / 2, p.h / 2);
          cx.rotate(p.rot);
          cx.strokeStyle = "#ffd23f";
          cx.lineWidth = 4;
          cx.beginPath();
          cx.arc(0, -4, 7, 0.3, Math.PI - 0.3);
          cx.stroke();
          break;
        case "loeffel":
          cx.rotate(p.rot);
          cx.fillStyle = "#c8894a";
          cx.fillRect(-8, -1.5, 11, 3);
          cx.beginPath();
          cx.ellipse(5, 0, 4, 3, 0, 0, 7);
          cx.fill();
          break;
        case "nudelholz":
          cx.rotate(p.rot);
          cx.fillStyle = "#e0b070";
          cx.fillRect(-6, -3, 12, 6);
          cx.fillStyle = "#8a5a2a";
          cx.fillRect(-10, -1.5, 4, 3);
          cx.fillRect(6, -1.5, 4, 3);
          break;
        case "rolle":
          cx.translate(p.w / 2, p.h / 2);
          cx.fillStyle = "#e0b070";
          cx.fillRect(-9, -5, 18, 10);
          cx.fillStyle = "#8a5a2a";
          cx.fillRect(-14, -2, 5, 4);
          cx.fillRect(9, -2, 5, 4);
          cx.fillStyle = "rgba(0,0,0,.2)";
          const o = (p.rot * 4) % 6;
          cx.fillRect(-9 + ((o + 6) % 6), -5, 2, 10);
          cx.fillRect(-9 + ((o + 12) % 18), -5, 2, 10);
          break;
        case "topf":
          cx.fillStyle = "#9aa3b8";
          cx.fillRect(0, 3, p.w, p.h - 3);
          cx.fillStyle = "#cfd6e6";
          cx.fillRect(-2, 2, p.w + 4, 3);
          cx.fillRect(-5, 5, 4, 2);
          cx.fillRect(p.w + 1, 5, 4, 2);
          cx.fillStyle = "#6b6f80";
          cx.fillRect(2, p.h - 3, p.w - 4, 2);
          break;
        case "pfanne":
          cx.translate(p.w / 2, p.h / 2);
          cx.rotate(p.rot);
          cx.fillStyle = "#3a3a4a";
          cx.beginPath();
          cx.ellipse(0, 0, 8, 6, 0, 0, 7);
          cx.fill();
          cx.fillStyle = "#6b6f80";
          cx.beginPath();
          cx.ellipse(0, 0, 6, 4, 0, 0, 7);
          cx.fill();
          cx.fillStyle = "#1a0b2e";
          cx.fillRect(7, -1.5, 10, 3);
          break;
        case "brett":
          cx.fillStyle = "#c8894a";
          cx.fillRect(0, 0, p.w, p.h);
          cx.fillStyle = "#a0683a";
          cx.fillRect(2, 2, p.w - 8, 1);
          cx.fillStyle = "#1a0b2e";
          cx.beginPath();
          cx.arc(p.vx < 0 ? 4 : p.w - 4, p.h / 2, 1.5, 0, 7);
          cx.fill();
          cx.fillStyle = "rgba(255,255,255,.3)";
          cx.fillRect(p.vx < 0 ? p.w + 2 : -10, 2, 8, 2);
          break;
        case "feder":
          cx.rotate(p.rot);
          cx.fillStyle = "#3a2a5a";
          cx.beginPath();
          cx.ellipse(0, 0, 7, 2.5, 0, 0, 7);
          cx.fill();
          cx.fillStyle = "#e8e8ff";
          cx.fillRect(-7, -0.5, 14, 1);
          break;
        case "becher":
          cx.translate(p.w / 2, p.h / 2);
          cx.rotate(p.rot);
          cx.fillStyle = "#b69cff";
          cx.beginPath();
          cx.moveTo(-5, -6);
          cx.lineTo(5, -6);
          cx.lineTo(4, 7);
          cx.lineTo(-4, 7);
          cx.fill();
          cx.fillStyle = "#e8e8f0";
          cx.fillRect(-5, -8, 10, 3);
          cx.fillStyle = "#ff4f9a";
          cx.fillRect(1, -12, 2, 5);
          cx.strokeStyle = "#b69cff";
          cx.lineWidth = 2;
          cx.beginPath();
          cx.arc(6, 0, 3, -1.4, 1.4);
          cx.stroke();
          break;
        case "lasso": {
          cx.translate(p.w / 2, p.h / 2);
          cx.fillStyle = "#ff4f9a";
          cx.fillRect(-8, -4, 16, 10);
          cx.fillStyle = "#ffd23f";
          cx.fillRect(-2, -1, 4, 3);
          cx.strokeStyle = "#c0397b";
          cx.lineWidth = 1.5;
          cx.beginPath();
          cx.arc(0, -4, 5, Math.PI, 0);
          cx.stroke();
          cx.strokeStyle = "#ffd23f";
          cx.beginPath();
          const sw = Math.sin(p.rot * 2) * 6;
          cx.moveTo(p.vx < 0 ? 8 : -8, 0);
          cx.quadraticCurveTo(p.vx < 0 ? 16 : -16, -10 + sw, p.vx < 0 ? 24 : -24, 2);
          cx.stroke();
          break;
        }
        case "lippenstift":
          cx.fillStyle = "#ffd23f";
          cx.fillRect(5, 4, 8, 10);
          cx.fillStyle = "#e8323c";
          cx.beginPath();
          cx.moveTo(6, 4);
          cx.lineTo(12, 4);
          cx.lineTo(12, 0);
          cx.lineTo(7, -2);
          cx.fill();
          break;
        case "puder":
          cx.fillStyle = "#ff9ac8";
          cx.beginPath();
          cx.ellipse(9, 8, 9, 5, 0, 0, 7);
          cx.fill();
          cx.fillStyle = "#ffd23f";
          cx.fillRect(1, 7, 16, 2);
          cx.fillStyle = "rgba(255,230,240,.6)";
          cx.beginPath();
          cx.arc(9 + Math.sin(fr * 0.3) * 3, 0, 4, 0, 7);
          cx.fill();
          break;
        case "parfum":
          cx.fillStyle = "rgba(191,239,255,.85)";
          cx.fillRect(3, 4, 12, 10);
          cx.fillStyle = "#b46cff";
          cx.fillRect(6, 0, 6, 4);
          cx.fillStyle = "#ff4f9a";
          cx.fillRect(5, 8, 8, 4);
          break;
        case "tasche":
          cx.translate(p.w / 2, p.h / 2);
          cx.rotate(p.rot);
          cx.fillStyle = "#c0397b";
          cx.fillRect(-8, -3, 16, 10);
          cx.strokeStyle = "#ffd23f";
          cx.lineWidth = 1.5;
          cx.beginPath();
          cx.arc(0, -3, 5, Math.PI, 0);
          cx.stroke();
          cx.fillStyle = "#ffd23f";
          cx.fillRect(-2, 0, 4, 3);
          break;
        case "herz":
          cx.fillStyle = "#ff4f9a";
          cx.beginPath();
          cx.moveTo(6, 12);
          cx.bezierCurveTo(-4, 4, 0, -2, 6, 3);
          cx.bezierCurveTo(12, -2, 16, 4, 6, 12);
          cx.fill();
          cx.fillStyle = "rgba(255,79,154,.4)";
          cx.fillRect(p.vx < 0 ? 12 : -8, 6, 8, 3);
          break;
        case "funke":
          cx.fillStyle = fr % 4 < 2 ? "#ffd23f" : "#ffffff";
          cx.beginPath();
          cx.arc(4, 4, 4, 0, 7);
          cx.fill();
          break;
        default:
          cx.fillStyle = "#fff";
          cx.fillRect(0, 0, p.w, p.h);
      }
      cx.restore();
    });
  }
  /* Hinweisschilder (Anleitung): [x, "Text"] – Holzschild auf einem Pfosten */
  function drawSigns() {
    (L.signs || []).forEach(([x, t]) => {
      if (x < cam - 120 || x > cam + VW + 40) return;
      cx.save();
      cx.font = "bold 8px Nunito, sans-serif";
      const w = Math.max(40, cx.measureText(t).width + 10),
        y = FLOOR - 46;
      cx.fillStyle = "#6b3e1f";
      cx.fillRect(x - 2, y + 14, 4, 32);
      cx.fillStyle = "#c98a4b";
      cx.fillRect(x - w / 2, y, w, 16);
      cx.fillStyle = "#8a5a2b";
      cx.fillRect(x - w / 2, y + 14, w, 2);
      cx.fillStyle = "#2a1650";
      cx.textAlign = "center";
      cx.fillText(t, x, y + 11);
      cx.restore();
    });
  }
  function drawDoor() {
    if (!D || MODE === "car") return;
    if (BS && (BS.hp > 0 || BS.dead)) return;
    const glow = 0.4 + 0.3 * Math.sin(fr * 0.1);
    cx.fillStyle = `rgba(255,210,63,${glow * 0.4})`;
    cx.fillRect(D.x - 4, D.y - 32, 28, 32);
    cx.fillStyle = "#ffd23f";
    cx.fillRect(D.x, D.y - 28, 20, 28);
    cx.fillStyle = "#1a0b2e";
    cx.fillRect(D.x + 3, D.y - 25, 14, 25);
    cx.fillStyle = "#ffd23f";
    cx.fillRect(D.x + 13, D.y - 13, 2, 2);
    if (fin) {
      cx.fillStyle = "#7fd66b";
      cx.fillRect(D.x + 3, D.y - 25, 14, 25);
    }
  }
  /* Gurke, 16 x 24 */
  function gurke(x, y, f, o) {
    o = o || {};
    if (CAPE) drawCape(cx, x, y, f, CAPE, fr, o.v == null ? 1 : o.v);
    const r = (c, a, b, w, h) => {
      cx.fillStyle = c;
      cx.fillRect(f > 0 ? x + a : x + 16 - a - w, y + b, w, h);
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
    if (dead) {
      if (dead < 66) {
        cx.save();
        cx.translate(P.dx, P.dy);
        cx.rotate(P.rot);
        cx.translate(-8, -12);
        gurke(0, 0, 1, { dead: 1 });
        cx.restore();
      }
      return;
    }
    if (MODE === "car") return drawCar();
    if (MODE === "fly") return drawCarpet();
    if (fin && D) {
      const t = Math.min(1, finT / 30);
      cx.save();
      cx.globalAlpha = 1 - t;
      cx.translate(P.x + 8, P.y + 24);
      cx.scale(1 - t * 0.6, 1 - t * 0.6);
      cx.translate(-P.x - 8, -P.y - 24);
      gurke(P.x, P.y, P.face, { happy: 1 });
      cx.restore();
      return;
    }
    const sx = P.sq > 0 ? 1 + P.sq * 0.04 : P.sq < 0 ? 1 + P.sq * 0.025 : 1,
      sy = 1 / sx;
    if (P.ground && Math.abs(P.vx) > 0.5) P.run += 0.35;
    cx.save();
    if (gs < 0) {
      cx.translate(0, 2 * P.y + P.h);
      cx.scale(1, -1);
    }
    cx.translate(P.x + 8, P.y + 24);
    cx.scale(sx, sy);
    cx.translate(-P.x - 8, -P.y - 24);
    if (megaT > 0 && !(megaT < 120 && fr % 10 < 5)) {
      cx.translate(P.x, P.y);
      cx.scale(3, 3);
      cx.translate(-P.x, -P.y);
    }
    if (P.spin > 0) {
      cx.translate(P.x + 8, P.y + 12);
      cx.rotate(((P.face * (16 - P.spin)) / 16) * Math.PI * 2);
      cx.translate(-P.x - 8, -P.y - 12);
    }
    gurke(P.x, P.y + (P.ground && Math.abs(P.vx) > 0.5 ? -Math.abs(Math.sin(P.run)) * 1.5 : 0), P.face, {
      run: P.ground && Math.abs(P.vx) > 0.5 ? P.run : 0,
      v: P.glide ? 1.6 : Math.abs(P.vx) / 2.5 + (P.ground ? 0 : 0.5),
    });
    cx.restore();
  }
  function drawCar() {
    cx.save();
    cx.translate(C.x, C.y);
    cx.rotate(C.ang);
    if (C.boost) {
      for (let k = 0; k < 3; k++) {
        cx.fillStyle = ["#7ef9ff", "#ffffff", "#ffd23f"][k];
        cx.beginPath();
        cx.moveTo(-17, -9);
        cx.lineTo(-30 - k * 6 - Math.random() * 8, -6);
        cx.lineTo(-17, -3);
        cx.fill();
      }
    }
    /* blaues, flaches Sport-Coupé der frühen 90er: lange Keilform, tiefe Nase, flache Glaskuppel, kurzes Heck mit Abrisskante */
    cx.fillStyle = "#1f4fd8";
    cx.beginPath();
    cx.moveTo(-23, -5);
    cx.lineTo(-23, -10.5);
    cx.lineTo(-22, -12.5);
    cx.lineTo(-15, -12.5);
    cx.quadraticCurveTo(-11, -18.5, -2, -18.8);
    cx.quadraticCurveTo(3, -18.8, 8, -13);
    cx.lineTo(22, -10);
    cx.quadraticCurveTo(25, -9.5, 25, -7);
    cx.lineTo(24, -5);
    cx.closePath();
    cx.fill();
    cx.fillStyle = "#4f7ff0";
    cx.fillRect(-22, -11, 44, 1.2); /* Lichtkante */
    cx.fillStyle = "#12308a";
    cx.fillRect(-22, -6.5, 46, 2); /* Schweller */
    cx.save();
    cx.beginPath();
    cx.moveTo(-14, -12.6);
    cx.quadraticCurveTo(-10.5, -17.6, -2, -17.8);
    cx.quadraticCurveTo(2.5, -17.8, 6.5, -12.8);
    cx.closePath();
    cx.clip();
    cx.fillStyle = "#1a1640";
    cx.fillRect(-15, -19, 22, 7);
    cx.save();
    cx.translate(-7, -20.5);
    cx.scale(0.62, 0.62);
    gurke(0, 0, 1, { happy: C.boost });
    cx.restore(); /* Gurke am Steuer */
    cx.fillStyle = "rgba(126,249,255,.12)";
    cx.fillRect(-15, -19, 22, 7);
    cx.fillStyle = "rgba(255,255,255,.45)";
    cx.beginPath();
    cx.moveTo(1, -17.6);
    cx.lineTo(3.5, -17.6);
    cx.lineTo(-0.5, -12.8);
    cx.lineTo(-3, -12.8);
    cx.fill();
    cx.fillStyle = "#1f4fd8";
    cx.fillRect(-9.5, -18, 1.5, 6);
    cx.restore(); /* B-Säule */
    cx.fillStyle = "#0d2470";
    cx.fillRect(-8.5, -12, 1, 6);
    cx.fillRect(-12, -10.5, 3, 0.8); /* Türfuge, Griff */
    cx.fillStyle = "#fff3b0";
    cx.fillRect(19, -9.6, 5.5, 1.3);
    cx.fillStyle = "#ff3a3a";
    cx.fillRect(-23, -10.5, 1.8, 3);
    cx.fillStyle = "#cfd6e6";
    cx.fillRect(23, -5.8, 2, 0.8);
    cx.fillRect(-23, -5.8, 2, 0.8);
    [-14, 15].forEach((wx) => {
      cx.save();
      cx.translate(wx, -4);
      cx.rotate(C.wheel);
      cx.fillStyle = "#111";
      cx.beginPath();
      cx.arc(0, 0, 4.6, 0, 7);
      cx.fill();
      cx.fillStyle = "#cfd6e6";
      cx.beginPath();
      cx.arc(0, 0, 3, 0, 7);
      cx.fill();
      cx.fillStyle = "#555";
      for (let k = 0; k < 5; k++) {
        const a2 = k * 1.2566;
        cx.fillRect(Math.cos(a2) * 1.8 - 0.6, Math.sin(a2) * 1.8 - 0.6, 1.2, 1.2);
      }
      cx.restore();
    });
    cx.restore();
  }
  function drawCarpet() {
    const x = P.x,
      y = P.y;
    cx.save();
    cx.translate(x + 17, y + 20);
    cx.rotate(P.tilt);
    cx.translate(-x - 17, -y - 20);
    cx.save();
    cx.translate(x + 9, y - 4);
    cx.scale(0.9, 0.9);
    gurke(0, 0, 1, { happy: keys.J });
    cx.restore();
    for (let i = 0; i < 34; i += 2) {
      const wy = Math.sin(fr * 0.25 - i * 0.3) * 2;
      cx.fillStyle = (i / 2) % 2 ? "#c0392b" : "#e2574c";
      cx.fillRect(x + i, y + 18 + wy, 2, 6);
      cx.fillStyle = "#ffd23f";
      cx.fillRect(x + i, y + 18 + wy, 2, 1);
      cx.fillRect(x + i, y + 23 + wy, 2, 1);
    }
    cx.fillStyle = "#ffd23f";
    const w0 = Math.sin(fr * 0.25) * 2,
      w1 = Math.sin(fr * 0.25 - 10) * 2;
    cx.fillRect(x - 3, y + 20 + w0, 3, 1);
    cx.fillRect(x - 3, y + 22 + w0, 3, 1);
    cx.fillRect(x + 34, y + 20 + w1, 3, 1);
    cx.fillRect(x + 34, y + 22 + w1, 3, 1);
    cx.restore();
  }
  function drawParticles() {
    PT.forEach((p) => {
      cx.globalAlpha = Math.max(0, p.life / p.max);
      cx.fillStyle = p.c;
      cx.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
    });
    cx.globalAlpha = 1;
  }
  function stepParticles() {
    CF.forEach((f) => {
      f.x += f.vx + Math.sin(f.a) * 0.6;
      f.y += f.vy;
      f.a += f.va;
      f.life--;
    });
    CF = CF.filter((f) => f.life > 0 && f.y < VH + 10);
    RING.forEach((r) => {
      r.r += (r.max - r.r) * 0.07 + 1.2;
    });
    RING = RING.filter((r) => r.r < r.max - 2);
    SPL.forEach((s) => s.life--);
    SPL = SPL.filter((s) => s.life > 0);
    SCR.forEach((s) => s.life--);
    SCR = SCR.filter((s) => s.life > 0);
    PT.forEach((p) => {
      p.vy += p.g;
      p.x += p.vx;
      p.y += p.vy;
      p.life--;
    });
    PT = PT.filter((p) => p.life > 0);
    if (PT.length > 500) PT.splice(0, PT.length - 500);
    FX.forEach((f) => {
      f.y -= 0.5;
      f.life--;
    });
    FX = FX.filter((f) => f.life > 0);
  }
  function drawFX() {
    FX.forEach((f) => {
      cx.globalAlpha = Math.min(1, f.life / 20);
      cx.font = `${f.big ? 18 : 12}px "Lilita One", sans-serif`;
      cx.textAlign = "center";
      cx.lineWidth = 3;
      cx.strokeStyle = "#1a0b2e";
      cx.strokeText(f.t, f.x, f.y);
      cx.fillStyle = f.c;
      cx.fillText(f.t, f.x, f.y);
    });
    cx.globalAlpha = 1;
  }
  let progMax = 0;
  function progBar(p) {
    /* Ladebalken oben rechts mit Prozentzahl */
    progMax = fin ? 1 : Math.max(p, dead ? progMax : p);
    const v = progMax,
      x = Math.round(VW / 2 - 17),
      y = 9,
      /* oben mittig: rechts liegen am Handy die Knöpfe */ w = 62,
      h = 6;
    cx.fillStyle = "rgba(26,11,46,.75)";
    cx.fillRect(x - 31, y - 4, w + 35, h + 8);
    cx.fillStyle = "#3a2a5a";
    cx.fillRect(x, y, w, h);
    const fw = Math.round((w - 2) * v);
    cx.fillStyle = "#7ef9ff";
    cx.fillRect(x + 1, y + 1, fw, h - 2);
    cx.fillStyle = "#ffd23f";
    cx.fillRect(x + 1 + Math.max(0, fw - 3), y + 1, Math.min(3, fw), h - 2);
    cx.fillStyle = "rgba(255,255,255,.35)";
    cx.fillRect(x + 1, y + 1, fw, 1);
    cx.fillStyle = "rgba(26,11,46,.55)";
    for (let k = 1; k < 10; k++) cx.fillRect(x + Math.round((k * w) / 10), y + 1, 1, h - 2);
    (L.cps || []).forEach((c) => {
      const cpx = x + Math.round(w * Math.min(1, c[0] / (MODE === "car" ? L.finish : W)));
      cx.fillStyle = "#3fae4f";
      cx.fillRect(cpx, y - 2, 1, h + 4);
    });
    cx.font = "10px 'Lilita One', sans-serif";
    cx.textAlign = "right";
    cx.fillStyle = "#ffd23f";
    cx.fillText(Math.floor(v * 100) + "%", x - 3, y + 7);
    cx.textAlign = "left";
  }
  function drawMega() {
    if (!MEGA || MEGA.got) return;
    const x = MEGA.x,
      y = MEGA.y + Math.sin(fr * 0.08) * 3;
    cx.fillStyle = `rgba(127,214,107,${0.25 + 0.15 * Math.sin(fr * 0.2)})`;
    cx.beginPath();
    cx.arc(x, y, 16, 0, 7);
    cx.fill();
    cx.save();
    cx.translate(x - 8, y - 12);
    gurke(0, 0, 1, { happy: 1 });
    cx.restore();
    cx.fillStyle = "#ffd23f";
    cx.font = "bold 9px 'Lilita One', sans-serif";
    cx.textAlign = "center";
    cx.fillText("MEGA", x, y - 16);
    cx.textAlign = "left";
  }
  function drawJar() {
    if (!JAR || jarSt !== 0) return;
    const x = JAR.x - 6,
      y = JAR.y - 8 + Math.round(Math.sin(fr * 0.08) * 2);
    cx.fillStyle = "rgba(126,249,255,.25)";
    cx.beginPath();
    cx.arc(x + 6, y + 8, 12 + Math.sin(fr * 0.1) * 1.5, 0, 7);
    cx.fill();
    cx.fillStyle = "#ffd23f";
    cx.fillRect(x + 1, y, 10, 3);
    cx.fillStyle = "#c79a1a";
    cx.fillRect(x + 1, y + 2, 10, 1);
    cx.fillStyle = "rgba(191,239,255,.85)";
    cx.fillRect(x, y + 3, 12, 13);
    cx.fillStyle = "#3fae4f";
    cx.fillRect(x + 4, y + 5, 4, 9);
    cx.fillStyle = "#7fd66b";
    cx.fillRect(x + 5, y + 6, 1, 6);
    cx.fillStyle = "rgba(255,255,255,.9)";
    cx.fillRect(x + 1, y + 4, 1, 9);
  }
  let HX = 0;
  function drawPowHUD() {
    let x = 6;
    const y = 24;
    if (megaT > 0) {
      const w = 120;
      cx.fillStyle = "rgba(26,11,46,.8)";
      cx.fillRect(HX + 140, 30, w + 4, 14);
      cx.fillStyle = "#3fae4f";
      cx.fillRect(HX + 142, 32, (w * megaT) / 300, 10);
      cx.fillStyle = "#fff";
      cx.font = "bold 9px Nunito, sans-serif";
      cx.textAlign = "center";
      cx.fillText("MEGA-GURKE " + Math.ceil(megaT / 60) + " s", HX + 202, 40);
      cx.textAlign = "left";
    }
    if (jarSt === 1) {
      cx.fillStyle = "rgba(26,11,46,.7)";
      cx.fillRect(x - 2, y - 2, 16, 18);
      cx.fillStyle = "#ffd23f";
      cx.fillRect(x + 2, y, 8, 2);
      cx.fillStyle = "rgba(191,239,255,.9)";
      cx.fillRect(x + 1, y + 2, 10, 11);
      cx.fillStyle = "#3fae4f";
      cx.fillRect(x + 4, y + 4, 4, 7);
      x += 18;
    }
    if ((MODE === "fly" && !BS) || (MODE === "fly" && BS)) {
      cx.fillStyle = "rgba(26,11,46,.7)";
      cx.fillRect(x - 2, y - 2, 34, 18);
      cx.font = "bold 10px Nunito, sans-serif";
      cx.fillStyle = btN ? "#7ef9ff" : "#6a5a8a";
      cx.textAlign = "left";
      cx.fillText("⏳×" + btN, x, y + 11);
    }
    if (bt > 0) {
      cx.fillStyle = `rgba(126,249,255,${0.1 + 0.05 * Math.sin(fr * 0.3)})`;
      cx.fillRect(0, 0, VW, VH);
      cx.strokeStyle = "rgba(126,249,255,.6)";
      cx.lineWidth = 3;
      cx.strokeRect(1.5, 1.5, VW - 3, VH - 3);
    }
  }
  function drawKORays() {
    const t = KO.t,
      al = Math.min(1, t / 10) * Math.max(0, 1 - (t - 140) / 60) * 0.35;
    if (al <= 0) return;
    cx.save();
    cx.translate(KO.x, KO.y);
    cx.rotate(t * 0.025);
    cx.globalAlpha = al;
    for (let k = 0; k < 16; k++) {
      cx.fillStyle = RAINBOW[k % 7];
      cx.beginPath();
      cx.moveTo(0, 0);
      const a = (k / 16) * Math.PI * 2;
      cx.lineTo(Math.cos(a - 0.09) * 500, Math.sin(a - 0.09) * 500);
      cx.lineTo(Math.cos(a + 0.09) * 500, Math.sin(a + 0.09) * 500);
      cx.fill();
    }
    cx.restore();
  }
  function drawKOFx() {
    RING.forEach((r) => {
      cx.globalAlpha = Math.max(0, 1 - r.r / r.max);
      cx.strokeStyle = r.c;
      cx.lineWidth = r.w;
      cx.beginPath();
      cx.arc(r.x, r.y, r.r, 0, 7);
      cx.stroke();
    });
    cx.globalAlpha = 1;
    CF.forEach((f) => {
      cx.save();
      cx.translate(f.x, f.y);
      cx.rotate(f.a);
      cx.fillStyle = f.c;
      cx.fillRect(-3, -1.5 * Math.abs(Math.cos(f.a * 1.7)) - 0.5, 6, 3 * Math.abs(Math.cos(f.a * 1.7)) + 1);
      cx.restore();
    });
  }
  function drawKOText() {
    if (!KO || KO.t > 215) return;
    const t = KO.t;
    const al = t > 185 ? Math.max(0, 1 - (t - 185) / 30) : 1,
      sc = t < 14 ? 4 - 3 * (t / 14) : 1 + 0.06 * Math.sin(t * 0.35);
    cx.save();
    cx.globalAlpha = al;
    cx.translate(VW / 2 + (t < 30 ? (Math.random() - 0.5) * 6 : 0), 92);
    cx.rotate(Math.sin(t * 0.12) * 0.06);
    cx.scale(sc, sc);
    cx.font = "bold 54px 'Lilita One', sans-serif";
    cx.textAlign = "center";
    cx.textBaseline = "middle";
    cx.lineJoin = "round";
    cx.lineWidth = 10;
    cx.strokeStyle = "#1a0b2e";
    cx.strokeText("K.O.!", 0, 0);
    const g = cx.createLinearGradient(-90, -30, 90, 30);
    for (let k = 0; k < 7; k++) g.addColorStop(k / 6, RAINBOW[(k + Math.floor(t / 4)) % 7]);
    cx.fillStyle = g;
    cx.fillText("K.O.!", 0, 0);
    cx.restore();
    if (t > 22) {
      const s2 = Math.min(1, (t - 22) / 10);
      cx.save();
      cx.globalAlpha = al;
      cx.translate(VW / 2, 132);
      cx.scale(s2, s2);
      cx.font = "bold 16px 'Lilita One', sans-serif";
      cx.textAlign = "center";
      cx.textBaseline = "middle";
      cx.lineWidth = 5;
      cx.strokeStyle = "#1a0b2e";
      const txt = KO.name + " BESIEGT!";
      cx.strokeText(txt, 0, 0);
      cx.fillStyle = fr % 10 < 5 ? "#ffd23f" : "#ffffff";
      cx.fillText(txt, 0, 0);
      cx.restore();
    }
    cx.textBaseline = "alphabetic";
    cx.globalAlpha = 1;
  }
  function drawHUD() {
    HX = (VW - 400) / 2;
    drawKOText();
    drawScreenSplats();
    drawPowHUD();
    drawBazHint();
    if (BS && BS.hp > 0) {
      const b = BS;
      cx.fillStyle = "rgba(26,11,46,.8)";
      cx.fillRect(HX + 110, 6, 180, 22);
      cx.fillStyle = "#3a2a5a";
      cx.fillRect(HX + 116, 18, 168, 6);
      cx.fillStyle = b.inv && fr % 6 < 3 ? "#ffffff" : "#ff4f2a";
      cx.fillRect(HX + 116, 18, (168 * b.hp) / b.max, 6);
      cx.fillStyle = "#fff";
      cx.font = "11px 'Lilita One', sans-serif";
      cx.textAlign = "center";
      cx.fillText(b.name, HX + 200, 16);
      if (b.sayT) {
        const bx = Math.max(60, Math.min(340, b.x + b.w / 2)),
          by = Math.max(46, b.y - 14);
        cx.font = "bold 10px Nunito, sans-serif";
        const w = cx.measureText(b.say).width + 12;
        cx.fillStyle = "#ffffff";
        cx.fillRect(bx - w / 2, by - 14, w, 16);
        cx.beginPath();
        cx.moveTo(bx - 4, by + 2);
        cx.lineTo(bx, by + 7);
        cx.lineTo(bx + 4, by + 2);
        cx.fill();
        cx.fillStyle = "#1a0b2e";
        cx.fillText(b.say, bx, by - 3);
      }
    }
    if (BS && BS.hp <= 0 && !BS.dead && !fin) {
      cx.fillStyle = "#ffd23f";
      cx.font = "20px 'Lilita One', sans-serif";
      cx.textAlign = "center";
      cx.lineWidth = 4;
      cx.strokeStyle = "#1a0b2e";
      const t = MODE === "fly" ? "BESIEGT! Flieg zur Tür!" : "BESIEGT! Ab zur Tür!";
      cx.strokeText(t, VW / 2, 70);
      cx.fillText(t, VW / 2, 70);
    }
    if (MODE === "car") {
      cx.fillStyle = "rgba(26,11,46,.7)";
      cx.fillRect(8, 8, 74, 14);
      cx.fillStyle = "#3a2a5a";
      cx.fillRect(28, 12, 50, 6);
      cx.fillStyle = C.nitro > 25 ? "#7ef9ff" : "#ff4f2a";
      cx.fillRect(28, 12, (50 * C.nitro) / 100, 6);
      cx.fillStyle = "#fff";
      cx.font = "bold 8px Nunito, sans-serif";
      cx.textAlign = "left";
      cx.fillText("N₂O", 11, 19);
      progBar(Math.min(1, C.x / L.finish));
    }
    if ((MODE === "fly" && !BS) || (MODE === "run" && W > VW && !BS)) {
      progBar(MODE === "fly" ? Math.min(1, cam / (W - VW)) : Math.min(1, P.x / (W - 40)));
    }
    if (L.tower && !BS) progBar(Math.max(0, Math.min(1, (FLOOR - P.y - 24) / (FLOOR - L.tower - 130))));
    if (banner > 0 && !dead) {
      cx.globalAlpha = Math.min(1, banner / 10);
      cx.fillStyle = "rgba(26,11,46,.75)";
      cx.fillRect(0, 92, VW, 44);
      cx.fillStyle = "#ffd23f";
      cx.font = "22px 'Lilita One', sans-serif";
      cx.textAlign = "center";
      cx.fillText(L.id + "  " + L.name, VW / 2, 120);
      cx.globalAlpha = 1;
    }
  }
  function drawIris() {
    let r = null;
    if (dead >= 50 && dead < 66) r = 260 * (1 - (dead - 50) / 16);
    else if (dead >= 66) r = 260 * ((dead - 66) / 20);
    if (r === null) return;
    const px = MODE === "car" ? C.x - cam : MODE === "fly" ? P.x + 17 - cam : P.x + 8 - cam,
      py = MODE === "car" ? C.y - 10 : P.y + 12;
    const ox = dead < 66 ? P.dx - cam : px,
      oy = dead < 66 ? P.dy : py;
    cx.fillStyle = "#0d0520";
    cx.beginPath();
    cx.rect(0, 0, VW, VH);
    cx.arc(
      Math.max(20, Math.min(VW - 20, ox)),
      Math.max(20, Math.min(220, oy)),
      Math.max(0.1, r),
      0,
      Math.PI * 2,
      true,
    );
    cx.fill("evenodd");
  }
  function draw() {
    cx.save();
    let sx = 0,
      sy = 0;
    if (shakeT > 0) {
      sx = (Math.random() - 0.5) * shakeA * 2;
      sy = (Math.random() - 0.5) * shakeA * 2;
    }
    cx.translate(sx, sy);
    drawBG();
    cx.save();
    cx.translate(
      -Math.round(cam * dpr) / dpr,
      -Math.round(camY * dpr) / dpr,
    ); /* auf Gerätepixel runden: flüssiges Scrollen ohne Ruckeln */
    if (MODE === "car") {
      drawTrack();
      drawNitroBottles();
    } else drawGround();
    drawSigns();
    drawThings();
    drawSpikes();
    drawDoor();
    drawPickles();
    drawTramps();
    if (KO && KO.t < 200) drawKORays();
    if (BS && (BS.hp > 0 || BS.dead)) BOSS[BS.kind].draw(BS);
    drawSplats();
    drawMega();
    drawJar();
    drawProj();
    drawTires();
    if (!(inv > 0 && fr % 6 < 3)) drawPlayer();
    if (BS) drawBazooka();
    drawParticles();
    drawFX();
    drawKOFx();
    cx.restore();
    drawHUD();
    if (flash > 0) {
      cx.fillStyle = `rgba(255,255,255,${flash * 0.08})`;
      cx.fillRect(0, 0, VW, VH);
    }
    if (L.chase) {
      const g = cx.createLinearGradient(0, 0, 40, 0);
      g.addColorStop(0, "rgba(255,79,42,.7)");
      g.addColorStop(1, "rgba(255,79,42,0)");
      cx.fillStyle = g;
      cx.fillRect(0, 0, 40, VH);
      (L.chaser === "evelyn" ? drawPrinzFace : drawKochFace)(6, 90 + Math.sin(fr * 0.05) * 30);
    }
    drawIris();
    cx.restore();
  }

  /* ---------- Boss-Zeichnungen (alles eigene Figuren) ---------- */
  function blink(b) {
    return b.inv && fr % 6 < 3;
  }
  function drawWilli(x, y, arm, s) {
    cx.fillStyle = "#ffffff";
    cx.fillRect(x + 2, y - 30, 14, 5);
    cx.fillRect(x + 4, y - 34, 10, 4);
    cx.fillStyle = "#ffc9a8";
    cx.fillRect(x + 3, y - 25, 12, 7);
    cx.fillStyle = "#1a0b2e";
    cx.fillRect(x + 5, y - 23, 2, 2);
    cx.fillRect(x + 6, y - 20, 5, 1);
    cx.fillStyle = "#3a7bd5";
    cx.fillRect(x + 2, y - 18, 14, 12);
    cx.fillStyle = "#ffffff";
    cx.fillRect(x + 4, y - 16, 10, 10);
    cx.fillStyle = "#ffc9a8";
    cx.fillRect(arm ? x - 6 : x - 1, arm ? y - 24 : y - 16, 5, 3);
    cx.fillStyle = "#3a3a5a";
    cx.fillRect(x + 3, y - 6, 4, 6);
    cx.fillRect(x + 11, y - 6, 4, 6);
  }
  function drawWurst(b) {
    if (blink(b)) return;
    cx.save();
    deadFx(b);
    cx.translate(b.x - 15, b.y + 46);
    cx.scale(2, 2);
    drawWilli(0, 0, b.arm, 1);
    cx.restore();
    cx.fillStyle = "#a0522d";
    cx.beginPath();
    cx.ellipse(b.x + 26, b.y + 30, 8, 3, 0.6, 0, 7);
    cx.fill();
  }
  function deadFx(b) {
    if (b.hp <= 0) {
      const t = b.dead / 90;
      cx.globalAlpha = Math.max(0, t);
      cx.translate(b.x + b.w / 2, b.y + b.h);
      cx.rotate((1 - t) * 0.6);
      cx.scale(1 + (1 - t) * 0.4, Math.max(0.05, t));
      cx.translate(-b.x - b.w / 2, -b.y - b.h);
    }
  }
  function drawTank(x, y, w, face, recoil, f) {
    cx.save();
    if (face > 0) {
      cx.translate(2 * x + w, 0);
      cx.scale(-1, 1);
    }
    cx.fillStyle = "#4f7a3a";
    cx.fillRect(x, y + 6, w, 12);
    cx.fillStyle = "#3a5a2a";
    cx.fillRect(x + w * 0.25, y - 4, w * 0.45, 12);
    cx.fillRect(x - 16 + (recoil || 0), y, 30, 5);
    cx.fillStyle = "#1a0b2e";
    for (let k = 0; k < Math.floor(w / 10); k++) {
      cx.beginPath();
      cx.arc(x + 6 + k * 10, y + 20, 4, 0, 7);
      cx.fill();
      cx.fillStyle = "#6b6f80";
      cx.fillRect(x + 5 + k * 10, y + 19 + ((f / 4 + k) % 2), 2, 2);
      cx.fillStyle = "#1a0b2e";
    }
    cx.fillStyle = "#ffd23f";
    cx.fillRect(x + w * 0.55, y - 1, 3, 3);
    cx.restore();
  }
  function drawPanzer(b) {
    if (blink(b)) return;
    cx.save();
    deadFx(b);
    let x = b.x,
      y = b.y;
    if (b.side) {
      cx.translate(b.x + b.w / 2 + [0, -3, 0, 3][b.side], b.y + b.h / 2 + (b.side === 2 ? 3 : 0));
      cx.rotate([0, -Math.PI / 2, Math.PI, Math.PI / 2][b.side]);
      x = -32;
      y = -15;
    }
    cx.save();
    if (b.face > 0) {
      cx.translate(2 * x + 64, 0);
      cx.scale(-1, 1);
    }
    cx.fillStyle = "#4f7a3a";
    cx.fillRect(x, y + 8, 64, 14);
    cx.fillStyle = "#3a5a2a";
    cx.fillRect(x + 16, y - 4, 32, 14);
    cx.fillRect(x - 18 + b.recoil, y + 1, 36, 6);
    cx.fillStyle = "#ff4f9a";
    cx.fillRect(x + 24, y - 9, 16, 5);
    cx.fillStyle = "#ffd23f";
    cx.fillRect(x + 30, y - 11, 4, 2);
    cx.fillStyle = "#1a0b2e";
    for (let k = 0; k < 6; k++) {
      cx.beginPath();
      cx.arc(x + 6 + k * 10.4, y + 25, 5, 0, 7);
      cx.fill();
    }
    cx.fillStyle = "#fff";
    cx.fillRect(x + 18, y, 6, 5);
    cx.fillStyle = "#1a0b2e";
    cx.fillRect(x + 18, y + 2, 3, 3);
    cx.fillStyle = "#1a0b2e";
    cx.fillRect(x + 17, y - 1, 8, 1);
    cx.restore();
    cx.restore();
  }
  function drawLebkuchen(b) {
    if (blink(b)) return;
    cx.save();
    deadFx(b);
    if (b.crouch) {
      const k = 1 - b.crouch / 45;
      cx.translate(b.x + b.w / 2 + (fr % 4 < 2 ? 1 : -1), b.y + b.h);
      cx.scale(1 + k * 0.15, 1 - k * 0.2);
      cx.translate(-b.x - b.w / 2, -b.y - b.h);
      cx.save();
      cx.fillStyle = fr % 8 < 4 ? "#ff4f2a" : "#ffd23f";
      cx.font = "bold 14px 'Lilita One', sans-serif";
      cx.textAlign = "center";
      cx.fillText("!", b.x + b.w / 2, b.y - 18);
      cx.restore();
    }
    cx.translate(b.x, b.y);
    cx.scale(46 / 56, 46 / 56);
    const x = 0,
      y = 0;
    cx.fillStyle = "#b5651d";
    cx.beginPath();
    cx.arc(x + 28, y + 14, 13, 0, 7);
    cx.fill();
    cx.fillRect(x + 12, y + 24, 32, 22);
    cx.fillRect(x + 2, y + 26, 12, 9);
    cx.fillRect(x + 42, y + 26, 12, 9);
    cx.fillRect(x + 12, y + 44, 12, 12);
    cx.fillRect(x + 32, y + 44, 12, 12);
    cx.fillStyle = "#ffffff";
    cx.fillRect(x + 21, y + 9, 5, 5);
    cx.fillRect(x + 31, y + 9, 5, 5);
    cx.fillRect(x + 4, y + 29, 8, 2);
    cx.fillRect(x + 44, y + 29, 8, 2);
    cx.fillRect(x + 12, y + 50, 12, 2);
    cx.fillRect(x + 32, y + 50, 12, 2);
    /* böser Blick: rot glühende Pupillen, V-Brauen, Zackenmaul */
    cx.fillStyle = fr % 40 < 20 ? "#ff1f1f" : "#ff5a2a";
    cx.fillRect(x + 23 + b.dir, y + 10, 2, 3);
    cx.fillRect(x + 32 + b.dir, y + 10, 2, 3);
    cx.fillStyle = "#1a0b2e";
    cx.beginPath();
    cx.moveTo(x + 18, y + 5);
    cx.lineTo(x + 28, y + 10);
    cx.lineTo(x + 28, y + 7);
    cx.lineTo(x + 19, y + 2);
    cx.fill();
    cx.beginPath();
    cx.moveTo(x + 38, y + 5);
    cx.lineTo(x + 28, y + 10);
    cx.lineTo(x + 28, y + 7);
    cx.lineTo(x + 37, y + 2);
    cx.fill();
    cx.fillRect(x + 20, y + 18, 16, 5);
    cx.fillStyle = "#ffffff";
    for (let k = 0; k < 4; k++) {
      cx.beginPath();
      cx.moveTo(x + 21 + k * 4, y + 18);
      cx.lineTo(x + 23 + k * 4, y + 21);
      cx.lineTo(x + 25 + k * 4, y + 18);
      cx.fill();
    }
    cx.fillStyle = "#8a4a14";
    cx.fillRect(x + 19, y + 16, 2, 2);
    cx.fillRect(x + 35, y + 16, 2, 2);
    cx.fillStyle = "#ff4f9a";
    [30, 37, 44].forEach((yy) => {
      cx.beginPath();
      cx.arc(x + 28, y + yy, 2.5, 0, 7);
      cx.fill();
    });
    cx.fillStyle = "#ffd23f";
    cx.beginPath();
    cx.moveTo(x + 16, y + 2);
    cx.lineTo(x + 18, y - 10);
    cx.lineTo(x + 23, y - 3);
    cx.lineTo(x + 28, y - 12);
    cx.lineTo(x + 33, y - 3);
    cx.lineTo(x + 38, y - 10);
    cx.lineTo(x + 40, y + 2);
    cx.fill();
    cx.restore();
  }
  function drawTomate(b) {
    if (blink(b)) return;
    cx.save();
    deadFx(b);
    const x = b.x,
      y = b.y,
      sq = b.sq ? 1 + b.sq / 30 : b.ground ? 1 : 0.9;
    cx.translate(x + 22, y + 40);
    cx.scale(sq, 1 / sq);
    cx.translate(-x - 22, -y - 40);
    cx.fillStyle = "#e8323c";
    cx.beginPath();
    cx.ellipse(x + 22, y + 22, 22, 18, 0, 0, 7);
    cx.fill();
    cx.fillStyle = "#ff8a8a";
    cx.beginPath();
    cx.ellipse(x + 12, y + 14, 5, 4, -0.5, 0, 7);
    cx.fill();
    cx.fillStyle = "#2e8b3d";
    cx.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = (k * Math.PI) / 5,
        r = k % 2 ? 4 : 12;
      cx.lineTo(x + 22 + Math.cos(a) * r, y + 5 + Math.sin(a) * r * 0.4);
    }
    cx.fill();
    cx.fillStyle = "#ffd23f";
    cx.beginPath();
    cx.moveTo(x + 10, y + 2);
    cx.lineTo(x + 12, y - 10);
    cx.lineTo(x + 17, y - 3);
    cx.lineTo(x + 22, y - 12);
    cx.lineTo(x + 27, y - 3);
    cx.lineTo(x + 32, y - 10);
    cx.lineTo(x + 34, y + 2);
    cx.fill();
    const lx = P.x + 8 > x + 22 ? 1 : -1;
    cx.fillStyle = "#fff";
    cx.fillRect(x + 12, y + 18, 7, 7);
    cx.fillRect(x + 25, y + 18, 7, 7);
    cx.fillStyle = "#1a0b2e";
    cx.fillRect(x + 14 + lx * 2, y + 20, 3, 4);
    cx.fillRect(x + 27 + lx * 2, y + 20, 3, 4);
    cx.fillRect(x + 11, y + 15, 8, 2);
    cx.fillRect(x + 25, y + 15, 8, 2);
    cx.fillRect(x + 16, y + 30, 12, 2);
    cx.restore();
  }
  function drawSaege(b) {
    if (blink(b)) return;
    cx.save();
    deadFx(b);
    const x = b.x,
      y = b.y;
    if (b.st !== "dizzy") {
      cx.save();
      cx.translate(x + b.w / 2, y - 2);
      cx.rotate(fr * (b.st === "charge" ? 0.6 : 0.3));
      cx.fillStyle = "#cfd6e6";
      cx.beginPath();
      for (let k = 0; k < 16; k++) {
        const a = (k * Math.PI) / 8,
          rr = k % 2 ? 9 : 13;
        cx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      cx.fill();
      cx.fillStyle = "#6b6f80";
      cx.beginPath();
      cx.arc(0, 0, 4, 0, 7);
      cx.fill();
      cx.restore();
    }
    cx.fillStyle = "#6b6f80";
    cx.fillRect(x, y + 4, b.w, 20);
    cx.fillStyle = "#9aa3b8";
    cx.fillRect(x + 2, y + 6, b.w - 4, 4);
    cx.fillStyle = b.st === "aim" ? (fr % 8 < 4 ? "#ff4f2a" : "#ffd23f") : b.st === "dizzy" ? "#7ef9ff" : "#ff4f2a";
    cx.fillRect(x + (b.face < 0 ? 4 : b.w - 16), y + 12, 12, 5);
    cx.fillStyle = "#1a0b2e";
    for (let k = 0; k < 4; k++) {
      cx.beginPath();
      cx.arc(x + 6 + k * 9.5, y + 26, 4, 0, 7);
      cx.fill();
    }
    if (b.st === "dizzy") {
      for (let k = 0; k < 3; k++) {
        const a = fr * 0.12 + k * 2.1;
        cx.fillStyle = "#ffd23f";
        cx.font = "10px sans-serif";
        cx.fillText("★", x + b.w / 2 + Math.cos(a) * 16 - 4, y - 6 + Math.sin(a) * 4);
      }
    }
    cx.restore();
  }
  function drawKraehe(b) {
    if (blink(b)) return;
    cx.save();
    deadFx(b);
    const x = b.x,
      y = b.y,
      flap = Math.sin(fr * (b.st === "tired" ? 0.1 : 0.35)) > 0;
    if (b.st === "tired") {
      cx.fillStyle = "#6b3e1f";
      cx.fillRect(x + 18, y + 26, 12, 40);
      cx.fillStyle = "#ff4f2a";
      cx.fillRect(x + 16, y + 26, 16, 4);
    }
    if ((b.st === "warn" || b.st === "swoop") && b.tx !== undefined) {
      cx.fillStyle = fr % 8 < 4 ? "rgba(255,79,42,.8)" : "rgba(255,230,0,.8)";
      cx.beginPath();
      cx.ellipse(b.tx + b.w / 2, FLOOR - 2, 22, 4, 0, 0, 7);
      cx.fill();
    }
    const warn = b.st === "warn" && fr % 4 < 2;
    cx.fillStyle = warn ? "#ff4f2a" : "#2a1a40";
    cx.beginPath();
    cx.ellipse(x + 24, y + 16, 22, 12, 0, 0, 7);
    cx.fill();
    cx.beginPath();
    cx.moveTo(x + 12, y + 12);
    cx.lineTo(x + 26, flap ? y - 18 : y + 34);
    cx.lineTo(x + 36, y + 12);
    cx.fill();
    cx.beginPath();
    cx.arc(x + 6, y + 8, 9, 0, 7);
    cx.fill();
    cx.fillStyle = "#ffd23f";
    cx.beginPath();
    cx.moveTo(x - 2, y + 6);
    cx.lineTo(x - 14, y + 10);
    cx.lineTo(x - 2, y + 12);
    cx.fill();
    cx.fillStyle = "#fff";
    cx.fillRect(x + 2, y + 4, 5, 5);
    cx.fillStyle = "#ff4f2a";
    cx.fillRect(x + 3, y + 5, 3, 3);
    cx.fillStyle = "#1a0b2e";
    cx.fillRect(x, y + 1, 8, 2);
    cx.fillStyle = "#2a1a40";
    cx.beginPath();
    cx.moveTo(x + 44, y + 12);
    cx.lineTo(x + 56, y + 6);
    cx.lineTo(x + 54, y + 20);
    cx.fill();
    if (b.st === "tired") {
      cx.fillStyle = "#ffd23f";
      cx.font = "11px 'Lilita One', sans-serif";
      cx.textAlign = "center";
      cx.fillText("▼ JETZT DRAUF! ▼", x + 24, y - 22 + Math.sin(fr * 0.2) * 2);
      cx.textAlign = "left";
      cx.fillStyle = "#7ef9ff";
      cx.font = "10px sans-serif";
      cx.fillText("z", x + 20, y - 4 - (fr % 30) / 4);
      cx.fillText("Z", x + 30, y - 10 - (fr % 30) / 4);
    }
    cx.restore();
  }
  function drawMixer(b) {
    if (blink(b)) return;
    cx.save();
    deadFx(b);
    const x = b.x,
      y = b.y;
    cx.fillStyle = "rgba(126,249,255,.35)";
    cx.fillRect(x + 6, y + 8, 34, 34);
    cx.strokeStyle = "#cfd6e6";
    cx.lineWidth = 2;
    cx.strokeRect(x + 6, y + 8, 34, 34);
    const fill = b.st === "suck" ? 30 : 16;
    cx.fillStyle = "#ff8a3c";
    cx.fillRect(x + 8, y + 40 - fill, 30, fill);
    cx.fillStyle = "#e8323c";
    for (let k = 0; k < 4; k++)
      cx.fillRect(x + 10 + ((fr * 0.7 + k * 9) % 26), y + 40 - fill + ((k * 7 + fr * 0.3) % fill), 4, 4);
    cx.save();
    cx.translate(x + 23, y + 36);
    cx.scale(Math.cos(b.spin), 1);
    cx.fillStyle = "#e8e8ff";
    cx.fillRect(-12, -1, 24, 2);
    cx.restore();
    cx.fillStyle = "#3a3a5a";
    cx.fillRect(x + 2, y, 42, 9);
    cx.fillStyle = "#ff4f9a";
    cx.fillRect(x + 18, y - 5, 10, 5);
    cx.fillStyle = "#6b6f80";
    cx.fillRect(x + 2, y + 42, 42, 18);
    cx.fillStyle = "#ffd23f";
    cx.fillRect(x + 8, y + 48, 6, 6);
    cx.fillStyle = "#ff4f2a";
    cx.fillRect(x + 20, y + 48, 6, 6);
    cx.fillStyle = "#7ef9ff";
    cx.fillRect(x + 32, y + 48, 6, 6);
    cx.fillStyle = "#fff";
    cx.fillRect(x + 12, y + 16, 8, 8);
    cx.fillRect(x + 26, y + 16, 8, 8);
    cx.fillStyle = "#1a0b2e";
    const lx = P.x + 8 > x + 23 ? 2 : -1;
    cx.fillRect(x + 15 + lx, y + 18, 3, 4);
    cx.fillRect(x + 29 + lx, y + 18, 3, 4);
    cx.fillRect(x + 11, y + 13, 9, 2);
    cx.fillRect(x + 26, y + 13, 9, 2);
    if (b.st === "suck") {
      cx.strokeStyle = "rgba(255,255,255,.5)";
      cx.lineWidth = 1;
      for (let k = 0; k < 5; k++) {
        const r = 30 + ((fr * 2 + k * 20) % 100);
        cx.beginPath();
        cx.arc(x + 23, y + 30, Math.max(1, 130 - r), 0, 7);
        cx.stroke();
      }
    }
    cx.restore();
  }
  /* Chefkoch Krawall: eigene Figur, großer Bauch, hohe Mütze, Schnurrbart, rote Halstuch-Schleife */
  function drawKoch(b) {
    if (blink(b)) return;
    cx.save();
    deadFx(b);
    const x = b.x,
      f = b.face,
      tired = b.st === "tired",
      angry = b.st === "angry" || b.phase === 3,
      y = FLOOR - 74 + (b.y - (FLOOR - b.h));
    cx.save();
    if (f > 0) {
      cx.translate(2 * x + b.w, 0);
      cx.scale(-1, 1);
    }
    if (tired) {
      cx.translate(0, FLOOR);
      cx.scale(1, 50 / 74);
      cx.translate(0, -FLOOR);
    }
    const bob = tired ? Math.sin(fr * 0.1) * 1.5 : 0;
    /* Beine + Schuhe */
    cx.fillStyle = "#2a2a3a";
    cx.fillRect(x + 12, y + 62, 9, 10);
    cx.fillRect(x + 28, y + 62, 9, 10);
    cx.fillStyle = "#1a0b2e";
    cx.fillRect(x + 9, y + 70, 13, 4);
    cx.fillRect(x + 27, y + 70, 13, 4);
    /* Bauch + Jacke */
    cx.fillStyle = "#ffffff";
    cx.beginPath();
    cx.ellipse(x + 24, y + 48 + bob, 22, 18, 0, 0, 7);
    cx.fill();
    cx.fillRect(x + 6, y + 32 + bob, 36, 16);
    cx.fillStyle = "#cfd6e6";
    [40, 48, 56].forEach((yy) => {
      cx.beginPath();
      cx.arc(x + 20, y + yy + bob, 1.8, 0, 7);
      cx.fill();
    });
    /* Schürze */
    cx.fillStyle = "#e8e8f0";
    cx.fillRect(x + 12, y + 50 + bob, 24, 14);
    cx.fillStyle = "#ff4f2a";
    cx.fillRect(x + 12, y + 50 + bob, 24, 2);
    /* Arme */
    const arm = b.arm > 0;
    cx.fillStyle = "#ffffff";
    cx.fillRect(x - 2, y + 34 + bob, 10, 8);
    cx.fillStyle = "#8a5a3a";
    cx.fillRect(arm ? x - 10 : x - 4, arm ? y + 22 : y + 40 + bob, 7, 7);
    cx.fillStyle = "#ffffff";
    cx.fillRect(x + 40, y + 34 + bob, 8, 8);
    cx.fillStyle = "#8a5a3a";
    cx.fillRect(x + 42, y + 42 + bob, 7, 6);
    /* Kopf */
    cx.fillStyle = "#8a5a3a";
    cx.beginPath();
    cx.arc(x + 24, y + 22 + bob, 12, 0, 7);
    cx.fill();
    cx.fillStyle = "#ff4f2a";
    cx.beginPath();
    cx.moveTo(x + 14, y + 32 + bob);
    cx.lineTo(x + 24, y + 36 + bob);
    cx.lineTo(x + 34, y + 32 + bob);
    cx.lineTo(x + 24, y + 40 + bob);
    cx.fill();
    /* Gesicht */
    cx.fillStyle = "#fff";
    cx.fillRect(x + 15, y + 17 + bob, 6, 5);
    cx.fillRect(x + 25, y + 17 + bob, 6, 5);
    cx.fillStyle = "#1a0b2e";
    cx.fillRect(x + 15, y + 18 + bob, 3, 3);
    cx.fillRect(x + 25, y + 18 + bob, 3, 3);
    cx.fillStyle = "#1a0b2e";
    if (angry) {
      cx.fillRect(x + 14, y + 13 + bob, 8, 2);
      cx.fillRect(x + 25, y + 15 + bob, 8, 2);
    } else {
      cx.fillRect(x + 14, y + 14 + bob, 8, 2);
      cx.fillRect(x + 25, y + 14 + bob, 8, 2);
    }
    cx.fillStyle = "#2a1a1a";
    cx.beginPath();
    cx.moveTo(x + 13, y + 27 + bob);
    cx.quadraticCurveTo(x + 18, y + 23 + bob, x + 23, y + 26 + bob);
    cx.quadraticCurveTo(x + 28, y + 23 + bob, x + 33, y + 27 + bob);
    cx.quadraticCurveTo(x + 23, y + 30 + bob, x + 13, y + 27 + bob);
    cx.fill();
    if (tired) {
      cx.fillStyle = "#1a0b2e";
      cx.beginPath();
      cx.ellipse(x + 23, y + 31 + bob, 3, 2, 0, 0, 7);
      cx.fill();
    }
    /* Mütze */
    cx.fillStyle = "#ffffff";
    cx.fillRect(x + 12, y + 6 + bob, 24, 6);
    cx.beginPath();
    cx.arc(x + 16, y + 2 + bob, 7, 0, 7);
    cx.arc(x + 24, y - 2 + bob, 8, 0, 7);
    cx.arc(x + 32, y + 2 + bob, 7, 0, 7);
    cx.fill();
    cx.fillStyle = "#e0e4ee";
    cx.fillRect(x + 12, y + 10 + bob, 24, 2);
    if (tired) {
      cx.fillStyle = "#7ef9ff";
      const s = b.sweat % 30;
      cx.beginPath();
      cx.arc(x + 36, y + 14 + s * 0.6 + bob, 2, 0, 7);
      cx.fill();
      cx.beginPath();
      cx.arc(x + 12, y + 18 + ((s + 15) % 30) * 0.6 + bob, 1.6, 0, 7);
      cx.fill();
    }
    cx.restore();
    if (tired) {
      cx.fillStyle = "#ffd23f";
      cx.font = "11px 'Lilita One', sans-serif";
      cx.textAlign = "center";
      cx.fillText("▼ JETZT! ▼", x + b.w / 2, b.y - 18 + Math.sin(fr * 0.2) * 2);
    }
    cx.restore();
  }
  /* Passenger Princess Evelyn: lange braune Haare, Krönchen, Sonnenbrille im Haar, rosa Kleid – eigene Figur */
  function drawPrinz(b) {
    if (blink(b)) return;
    cx.save();
    deadFx(b);
    const x = b.x,
      f = b.face,
      tired = b.st === "tired",
      angry = b.st === "angry" || b.phase === 3,
      y = FLOOR - 74 + (b.y - (FLOOR - b.h));
    cx.save();
    if (f > 0) {
      cx.translate(2 * x + b.w, 0);
      cx.scale(-1, 1);
    }
    if (tired) {
      cx.translate(0, FLOOR);
      cx.scale(1, 50 / 74);
      cx.translate(0, -FLOOR);
    }
    const bob = tired ? Math.sin(fr * 0.1) * 1.5 : Math.sin(fr * 0.08) * 1;
    const HAIR = "#6b3e1f",
      SKIN = "#f1c7a0";
    /* Haare hinten (lang) */
    cx.fillStyle = HAIR;
    cx.beginPath();
    cx.ellipse(x + 24, y + 30 + bob, 16, 22, 0, 0, 7);
    cx.fill();
    cx.fillRect(x + 9, y + 26 + bob, 30, 22);
    /* Beine + Schuhe */
    cx.fillStyle = SKIN;
    cx.fillRect(x + 16, y + 62, 5, 9);
    cx.fillRect(x + 27, y + 62, 5, 9);
    cx.fillStyle = "#ff4f9a";
    cx.fillRect(x + 13, y + 69, 10, 5);
    cx.fillRect(x + 26, y + 69, 10, 5);
    /* Kleid */
    cx.fillStyle = "#ff4f9a";
    cx.beginPath();
    cx.moveTo(x + 15, y + 36 + bob);
    cx.lineTo(x + 33, y + 36 + bob);
    cx.lineTo(x + 44, y + 64);
    cx.lineTo(x + 4, y + 64);
    cx.fill();
    cx.fillStyle = "#ff9ac8";
    cx.fillRect(x + 6, y + 60, 36, 4);
    cx.fillStyle = "#ffd23f";
    [12, 24, 36].forEach((xx) => cx.fillRect(x + xx - 1, y + 52, 2, 2));
    cx.fillStyle = "#ffd23f";
    cx.fillRect(x + 15, y + 42 + bob, 18, 2);
    /* Arme */
    const arm = b.arm > 0;
    cx.fillStyle = SKIN;
    cx.fillRect(arm ? x - 6 : x + 8, arm ? y + 26 : y + 38 + bob, 6, arm ? 12 : 14);
    cx.fillRect(x + 34, y + 38 + bob, 6, 14);
    cx.fillStyle = "#c0397b";
    cx.fillRect(x + 36, y + 50 + bob, 9, 8);
    cx.strokeStyle = "#ffd23f";
    cx.lineWidth = 1;
    cx.beginPath();
    cx.arc(x + 40.5, y + 50 + bob, 3, Math.PI, 0);
    cx.stroke(); /* Handtasche */
    /* Kopf */
    cx.fillStyle = SKIN;
    cx.beginPath();
    cx.arc(x + 24, y + 22 + bob, 11, 0, 7);
    cx.fill();
    /* Pony + Seitenhaare */
    cx.fillStyle = HAIR;
    cx.beginPath();
    cx.arc(x + 24, y + 17 + bob, 12, Math.PI, 0);
    cx.fill();
    cx.fillRect(x + 11, y + 15 + bob, 5, 20);
    cx.fillRect(x + 32, y + 15 + bob, 5, 20);
    /* Sonnenbrille im Haar */
    cx.fillStyle = "#1a0b2e";
    cx.fillRect(x + 15, y + 8 + bob, 7, 4);
    cx.fillRect(x + 26, y + 8 + bob, 7, 4);
    cx.fillRect(x + 22, y + 9 + bob, 4, 1);
    /* Krönchen */
    cx.fillStyle = "#ffd23f";
    cx.beginPath();
    cx.moveTo(x + 16, y + 6 + bob);
    cx.lineTo(x + 18, y - 2 + bob);
    cx.lineTo(x + 21, y + 3 + bob);
    cx.lineTo(x + 24, y - 4 + bob);
    cx.lineTo(x + 27, y + 3 + bob);
    cx.lineTo(x + 30, y - 2 + bob);
    cx.lineTo(x + 32, y + 6 + bob);
    cx.fill();
    cx.fillStyle = "#ff4f9a";
    cx.fillRect(x + 23, y - 1 + bob, 2, 2);
    /* Gesicht */
    cx.fillStyle = "#fff";
    cx.fillRect(x + 17, y + 19 + bob, 5, 4);
    cx.fillRect(x + 26, y + 19 + bob, 5, 4);
    cx.fillStyle = "#4a2a10";
    cx.fillRect(x + 18, y + 20 + bob, 3, 3);
    cx.fillRect(x + 27, y + 20 + bob, 3, 3);
    cx.fillStyle = "#1a0b2e";
    if (angry) {
      cx.fillRect(x + 16, y + 16 + bob, 6, 1.5);
      cx.fillRect(x + 26, y + 17 + bob, 6, 1.5);
    } else {
      cx.fillRect(x + 16, y + 18 + bob, 1, 2);
      cx.fillRect(x + 31, y + 18 + bob, 1, 2);
    } /* Wimpern */
    cx.fillStyle = "rgba(255,79,154,.45)";
    cx.fillRect(x + 15, y + 25 + bob, 4, 2);
    cx.fillRect(x + 29, y + 25 + bob, 4, 2);
    cx.fillStyle = "#e8323c";
    if (tired) {
      cx.beginPath();
      cx.ellipse(x + 24, y + 29 + bob, 2.5, 2, 0, 0, 7);
      cx.fill();
    } else {
      cx.beginPath();
      cx.arc(x + 24, y + 27 + bob, 3.5, 0, Math.PI);
      cx.fill();
    }
    if (tired) {
      cx.fillStyle = "#7ef9ff";
      const s = b.sweat % 30;
      cx.beginPath();
      cx.arc(x + 36, y + 14 + s * 0.6 + bob, 2, 0, 7);
      cx.fill();
    }
    cx.restore();
    if (tired) {
      cx.fillStyle = "#ffd23f";
      cx.font = "11px 'Lilita One', sans-serif";
      cx.textAlign = "center";
      cx.fillText("▼ JETZT! ▼", x + b.w / 2, b.y - 18 + Math.sin(fr * 0.2) * 2);
    }
    cx.restore();
  }
  function drawPrinzFace(x, y) {
    cx.fillStyle = "#6b3e1f";
    cx.beginPath();
    cx.ellipse(x + 10, y + 12, 13, 15, 0, 0, 7);
    cx.fill();
    cx.fillStyle = "#f1c7a0";
    cx.beginPath();
    cx.arc(x + 10, y + 11, 8, 0, 7);
    cx.fill();
    cx.fillStyle = "#6b3e1f";
    cx.beginPath();
    cx.arc(x + 10, y + 7, 9, Math.PI, 0);
    cx.fill();
    cx.fillStyle = "#ffd23f";
    cx.beginPath();
    cx.moveTo(x + 4, y - 1);
    cx.lineTo(x + 6, y - 6);
    cx.lineTo(x + 10, y - 2);
    cx.lineTo(x + 14, y - 6);
    cx.lineTo(x + 16, y - 1);
    cx.fill();
    cx.fillStyle = "#4a2a10";
    cx.fillRect(x + 6, y + 9, 2, 2);
    cx.fillRect(x + 12, y + 9, 2, 2);
    cx.fillStyle = "#e8323c";
    cx.beginPath();
    cx.arc(x + 10, y + 14, 2.5, 0, Math.PI);
    cx.fill();
    if (fr % 160 < 50) {
      cx.fillStyle = "#fff";
      cx.font = "bold 8px Nunito, sans-serif";
      cx.fillText("Knuddel mich! Hihi!", x + 24, y + 4);
    }
  }
  function drawKochFace(x, y) {
    cx.fillStyle = "#8a5a3a";
    cx.beginPath();
    cx.arc(x + 10, y + 10, 10, 0, 7);
    cx.fill();
    cx.fillStyle = "#fff";
    cx.beginPath();
    cx.arc(x + 6, y - 4, 6, 0, 7);
    cx.arc(x + 14, y - 6, 7, 0, 7);
    cx.fill();
    cx.fillStyle = "#fff";
    cx.fillRect(x + 11, y + 6, 4, 4);
    cx.fillStyle = "#1a0b2e";
    cx.fillRect(x + 13, y + 7, 2, 2);
    cx.fillRect(x + 10, y + 4, 6, 1);
    cx.fillStyle = "#2a1a1a";
    cx.fillRect(x + 8, y + 13, 10, 3);
  }

  /* ---------- Schleife ---------- */
  function step() {
    if (shakeT > 0) shakeT--;
    else shakeA = 0;
    if (flash > 0) flash--;
    if (banner > 0 && !dead) banner--;
    stepParticles();
    if (dead) {
      stepDead();
      return;
    }
    if (fin) {
      stepFin();
      fr++;
      return;
    }
    if (MODE === "car") stepCar();
    else if (MODE === "fly") stepFly();
    else stepRun();
  }
  let paused = false;
  function loop(t) {
    if (stopped) return;
    raf = requestAnimationFrame(loop);
    if (!last) last = t;
    acc += Math.min(100, t - last);
    last = t;
    if (paused) {
      acc = 0;
      draw();
      drawPause();
      return;
    }
    while (acc >= 1000 / 60) {
      step();
      acc -= 1000 / 60;
    }
    draw();
  }
  function drawPause() {
    cx.save();
    cx.fillStyle = "rgba(13,5,32,.86)";
    cx.fillRect(0, 0, VW, VH);
    cx.fillStyle = "#ffd23f";
    cx.textAlign = "center";
    cx.font = "bold 28px Nunito, sans-serif";
    cx.fillText("PAUSE", VW / 2, VH / 2 - 6);
    cx.fillStyle = "#fff";
    cx.font = "bold 11px Nunito, sans-serif";
    cx.fillText("Tippen oder ▶ drücken zum Weiterspielen", VW / 2, VH / 2 + 18);
    cx.restore();
  }
  load();
  if (PW.jar && MODE === "run" && !L.boss && !L.bonus && !L.roof && !L.water && !L.flip && (L.n || 0) >= 5) {
    /* Einmachglas auf sicheren Boden um 35 % des Levels legen */
    if (L.jarAt) JAR = { x: L.jarAt[0], y: L.jarAt[1] - 26 };
    const bad = (x) =>
      (L.spikes || []).some(([a, b]) => x > a - 24 && x < b + 24) ||
      (L.crush || []).some(([a, b]) => x > a - 20 && x < b + 20) ||
      (L.trees || []).some(([t]) => Math.abs(x - t) < 40);
    for (let d = 0; d < 400 && !JAR; d += 10)
      for (const x of [W * 0.35 + d, W * 0.35 - d]) {
        const f = F.find((f) => !f.t && f.y === FLOOR && x > f.x + 12 && x < f.x + f.w - 12);
        if (f && !bad(x) && x > 80) {
          JAR = { x, y: FLOOR - 26 };
          break;
        }
      }
  }
  raf = requestAnimationFrame(loop);
  const api = {
    stop() {
      removeEventListener("resize", onResize);
      stopped = true;
      cancelAnimationFrame(raf);
      AU.engineOff();
    },
    get paused() {
      return paused;
    },
    setPaused(v) {
      paused = !!v;
      if (paused) AU.engineOff();
      for (const k in ui.keys) ui.keys[k] = false;
    },
    get deaths() {
      return deaths;
    },
    debug: {
      get D() {
        return D;
      },
      get SP() {
        return SP;
      },
      get CR() {
        return CR;
      },
      get TY() {
        return TY;
      },
      get tyT() {
        return tyT;
      },
      trackY: (x) => trackY(x),
      get SW() {
        return SW;
      },
      get NB() {
        return NB;
      },
      get MEGA() {
        return MEGA;
      },
      get deaths() {
        return deaths;
      },
      get megaAt() {
        return megaAt;
      },
      get FO() {
        return FO;
      },
      get megaT() {
        return megaT;
      },
      get BD() {
        return BD;
      },
      get BZ() {
        return BZ;
      },
      get JAR() {
        return JAR;
      },
      get jarSt() {
        return jarSt;
      },
      get bt() {
        return bt;
      },
      get btN() {
        return btN;
      },
      get P() {
        return P;
      },
      get BI() {
        return BI;
      },
      get C() {
        return C;
      },
      get BS() {
        return BS;
      },
      get cam() {
        return cam;
      },
      get fr() {
        return fr;
      },
      get dead() {
        return dead;
      },
      get fin() {
        return fin;
      },
      get PR() {
        return PR;
      },
      /* nur lesen, für den Golden-Test */ get F() {
        return F;
      },
      get MP() {
        return MP;
      },
      get FL() {
        return FL;
      },
      get TH() {
        return TH;
      },
      get TRS() {
        return TRS;
      },
      get TW() {
        return TW;
      },
      get TK() {
        return TK;
      },
      get DR() {
        return DR;
      },
      get OB() {
        return OB;
      },
      get CPS() {
        return CPS;
      },
      get PK() {
        return PK;
      },
      get TRA() {
        return TRA;
      },
      get gs() {
        return gs;
      },
      get camY() {
        return camY;
      },
      get wind() {
        return wind;
      },
      get slow() {
        return slow;
      },
      step,
      draw,
      die,
      finish,
      setCp(x, y) {
        cpt = { x, y: y || FLOOR };
        load();
      },
    },
  };
  return api;
}
