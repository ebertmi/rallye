// @ts-check
// Effekte: Partikel, Schwebetexte, Bildschirmwackeln, Splatter
import { FLOOR, VH } from "./constants.js";

/* Splatter: Tropfen fliegen, Flecken bleiben ein paar Sekunden am Boden, bei Bossen auch auf dem Bildschirm */
/** @param {Game} S */
export function splat(S, x, y, cols, big) {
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

/** @param {Game} S */
export function drawSplats(S) {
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

/** @param {Game} S */
export function drawScreenSplats(S) {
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

/* ---------- Effekte ---------- */
/** @param {Game} S */
export function emit(S, x, y, n, colors, spd, g, life, size) {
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

/** @param {Game} S */
export function float(S, x, y, t, c, big) {
  S.FX.push({ x, y, t, c: c || "#ffd23f", life: 60, big });
}

/** @param {Game} S */
export function shake(S, a, t) {
  S.shakeA = Math.max(S.shakeA, a);
  S.shakeT = Math.max(S.shakeT, t);
}

/** @param {Game} S */
export function drawParticles(S) {
  S.PT.forEach((p) => {
    S.cx.globalAlpha = Math.max(0, p.life / p.max);
    S.cx.fillStyle = p.c;
    S.cx.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
  });
  S.cx.globalAlpha = 1;
}

/** @param {Game} S */
export function stepParticles(S) {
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

/** @param {Game} S */
export function drawFX(S) {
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
