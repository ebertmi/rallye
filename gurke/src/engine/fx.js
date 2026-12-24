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
    S.particles.push({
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
  const gy = S.mode === "fly" ? y + 10 : S.gravityDir < 0 ? y : FLOOR;
  const blobs = [];
  for (let k = 0; k < (big ? 14 : 10); k++)
    blobs.push([
      (Math.random() - 0.5) * (big ? 90 : 54),
      (Math.random() - 0.5) * 3,
      3 + Math.random() * (big ? 9 : 7),
      cols[k % cols.length],
    ]);
  S.splats.push({ x, y: gy, blobs, life: big ? 360 : 240, max: big ? 360 : 240 });
  if (big) {
    for (let k = 0; k < 7; k++)
      S.screenSplats.push({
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
  S.splats.forEach((s) => {
    S.ctx.globalAlpha = Math.min(1, s.life / 60) * 0.85;
    s.blobs.forEach(([dx, dy, r, c]) => {
      S.ctx.fillStyle = c;
      S.ctx.beginPath();
      S.ctx.ellipse(s.x + dx, s.y + dy, r, r * 0.35, 0, 0, 7);
      S.ctx.fill();
    });
  });
  S.ctx.globalAlpha = 1;
}

/** @param {Game} S */
export function drawScreenSplats(S) {
  S.screenSplats.forEach((s) => {
    const t = s.life / s.max;
    S.ctx.globalAlpha = Math.min(1, t * 2) * 0.7;
    S.ctx.fillStyle = s.c;
    S.ctx.beginPath();
    S.ctx.arc(s.x, s.y + (1 - t) * 14, s.r, 0, 7);
    S.ctx.fill();
    s.dr.forEach(([dx, sp, r]) => {
      S.ctx.beginPath();
      S.ctx.arc(s.x + dx * s.r, s.y + s.r * 0.6 + (1 - t) * s.max * sp * 0.5, r, 0, 7);
      S.ctx.fill();
    });
  });
  S.ctx.globalAlpha = 1;
}

/* ---------- Effekte ---------- */
/** @param {Game} S */
export function emit(S, x, y, n, colors, spd, g, life, size) {
  for (let k = 0; k < n; k++) {
    const a = Math.random() * Math.PI * 2,
      s = (spd || 2) * (0.3 + Math.random());
    S.particles.push({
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
  S.floatTexts.push({ x, y, t, c: c || "#ffd23f", life: 60, big });
}

/** @param {Game} S */
export function shake(S, a, t) {
  S.shakeAmount = Math.max(S.shakeAmount, a);
  S.shakeTimer = Math.max(S.shakeTimer, t);
}

/** @param {Game} S */
export function drawParticles(S) {
  S.particles.forEach((p) => {
    S.ctx.globalAlpha = Math.max(0, p.life / p.max);
    S.ctx.fillStyle = p.c;
    S.ctx.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
  });
  S.ctx.globalAlpha = 1;
}

/** @param {Game} S */
export function stepParticles(S) {
  S.confetti.forEach((f) => {
    f.x += f.vx + Math.sin(f.a) * 0.6;
    f.y += f.vy;
    f.a += f.va;
    f.life--;
  });
  S.confetti = S.confetti.filter((f) => f.life > 0 && f.y < VH + 10);
  S.rings.forEach((r) => {
    r.r += (r.max - r.r) * 0.07 + 1.2;
  });
  S.rings = S.rings.filter((r) => r.r < r.max - 2);
  S.splats.forEach((s) => s.life--);
  S.splats = S.splats.filter((s) => s.life > 0);
  S.screenSplats.forEach((s) => s.life--);
  S.screenSplats = S.screenSplats.filter((s) => s.life > 0);
  S.particles.forEach((p) => {
    p.vy += p.g;
    p.x += p.vx;
    p.y += p.vy;
    p.life--;
  });
  S.particles = S.particles.filter((p) => p.life > 0);
  if (S.particles.length > 500) S.particles.splice(0, S.particles.length - 500);
  S.floatTexts.forEach((f) => {
    f.y -= 0.5;
    f.life--;
  });
  S.floatTexts = S.floatTexts.filter((f) => f.life > 0);
}

/** @param {Game} S */
export function drawFX(S) {
  S.floatTexts.forEach((f) => {
    S.ctx.globalAlpha = Math.min(1, f.life / 20);
    S.ctx.font = `${f.big ? 18 : 12}px "Lilita One", sans-serif`;
    S.ctx.textAlign = "center";
    S.ctx.lineWidth = 3;
    S.ctx.strokeStyle = "#1a0b2e";
    S.ctx.strokeText(f.t, f.x, f.y);
    S.ctx.fillStyle = f.c;
    S.ctx.fillText(f.t, f.x, f.y);
  });
  S.ctx.globalAlpha = 1;
}
