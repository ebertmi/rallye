// @ts-check
// Effekte: Partikel, Schwebetexte, Bildschirmwackeln, Splatter
import { floorY, viewHeight } from "./constants.js";

/* Splatter: Tropfen fliegen, Flecken bleiben ein paar Sekunden am Boden, bei Bossen auch auf dem Bildschirm */
/** @param {Game} game */
export function splat(game, x, y, cols, big) {
  const n = big ? 60 : 40;
  for (let k = 0; k < n; k++) {
    const a = Math.random() * Math.PI * 2,
      v = (big ? 2 : 1.2) + Math.random() * (big ? 5 : 3.2);
    game.particles.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - (big ? 3 : 2.5),
      gravity: 0.25,
      life: 30 + Math.random() * 30,
      maxLife: 60,
      color: cols[k % cols.length],
      size: 2.5 + Math.random() * (big ? 4 : 3),
    });
  }
  const gy = game.mode === "fly" ? y + 10 : game.gravityDir < 0 ? y : floorY;
  const blobs = [];
  for (let k = 0; k < (big ? 14 : 10); k++)
    blobs.push([
      (Math.random() - 0.5) * (big ? 90 : 54),
      (Math.random() - 0.5) * 3,
      3 + Math.random() * (big ? 9 : 7),
      cols[k % cols.length],
    ]);
  game.splats.push({ x, y: gy, blobs, life: big ? 360 : 240, maxLife: big ? 360 : 240 });
  if (big) {
    for (let k = 0; k < 7; k++)
      game.screenSplats.push({
        x: 30 + Math.random() * 340,
        y: 20 + Math.random() * 180,
        radius: 10 + Math.random() * 22,
        color: cols[k % cols.length],
        life: 120 + Math.random() * 40,
        maxLife: 160,
        drips: [...Array(4)].map(() => [Math.random() * 2 - 1, Math.random(), 2 + Math.random() * 4]),
      });
  }
}

/** @param {Game} game */
export function drawSplats(game) {
  game.splats.forEach((s) => {
    game.ctx.globalAlpha = Math.min(1, s.life / 60) * 0.85;
    s.blobs.forEach(([dx, dy, r, c]) => {
      game.ctx.fillStyle = c;
      game.ctx.beginPath();
      game.ctx.ellipse(s.x + dx, s.y + dy, r, r * 0.35, 0, 0, 7);
      game.ctx.fill();
    });
  });
  game.ctx.globalAlpha = 1;
}

/** @param {Game} game */
export function drawScreenSplats(game) {
  game.screenSplats.forEach((s) => {
    const t = s.life / s.maxLife;
    game.ctx.globalAlpha = Math.min(1, t * 2) * 0.7;
    game.ctx.fillStyle = s.color;
    game.ctx.beginPath();
    game.ctx.arc(s.x, s.y + (1 - t) * 14, s.radius, 0, 7);
    game.ctx.fill();
    s.drips.forEach(([dx, sp, r]) => {
      game.ctx.beginPath();
      game.ctx.arc(s.x + dx * s.radius, s.y + s.radius * 0.6 + (1 - t) * s.maxLife * sp * 0.5, r, 0, 7);
      game.ctx.fill();
    });
  });
  game.ctx.globalAlpha = 1;
}

/* ---------- Effekte ---------- */
/** @param {Game} game */
export function emit(game, x, y, n, colors, spd, g, life, size) {
  for (let k = 0; k < n; k++) {
    const a = Math.random() * Math.PI * 2,
      s = (spd || 2) * (0.3 + Math.random());
    game.particles.push({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s - (g ? 1 : 0),
      gravity: g ?? 0.15,
      life: (life || 30) * (0.6 + Math.random() * 0.6),
      maxLife: life || 30,
      color: colors[k % colors.length],
      size: size || 2 + Math.random() * 2,
    });
  }
}

/** @param {Game} game */
export function float(game, x, y, t, c, big) {
  game.floatTexts.push({ x, y, text: t, color: c || "#ffd23f", life: 60, isBig: big });
}

/** @param {Game} game */
export function shake(game, a, t) {
  game.shakeAmount = Math.max(game.shakeAmount, a);
  game.shakeTimer = Math.max(game.shakeTimer, t);
}

/** @param {Game} game */
export function drawParticles(game) {
  game.particles.forEach((p) => {
    game.ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    game.ctx.fillStyle = p.color;
    game.ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  });
  game.ctx.globalAlpha = 1;
}

/** @param {Game} game */
export function stepParticles(game) {
  game.confetti.forEach((f) => {
    f.x += f.vx + Math.sin(f.angle) * 0.6;
    f.y += f.vy;
    f.angle += f.spin;
    f.life--;
  });
  game.confetti = game.confetti.filter((f) => f.life > 0 && f.y < viewHeight + 10);
  game.rings.forEach((r) => {
    r.radius += (r.maxRadius - r.radius) * 0.07 + 1.2;
  });
  game.rings = game.rings.filter((r) => r.radius < r.maxRadius - 2);
  game.splats.forEach((s) => s.life--);
  game.splats = game.splats.filter((s) => s.life > 0);
  game.screenSplats.forEach((s) => s.life--);
  game.screenSplats = game.screenSplats.filter((s) => s.life > 0);
  game.particles.forEach((p) => {
    p.vy += p.gravity;
    p.x += p.vx;
    p.y += p.vy;
    p.life--;
  });
  game.particles = game.particles.filter((p) => p.life > 0);
  if (game.particles.length > 500) game.particles.splice(0, game.particles.length - 500);
  game.floatTexts.forEach((f) => {
    f.y -= 0.5;
    f.life--;
  });
  game.floatTexts = game.floatTexts.filter((f) => f.life > 0);
}

/** @param {Game} game */
export function drawFX(game) {
  game.floatTexts.forEach((f) => {
    game.ctx.globalAlpha = Math.min(1, f.life / 20);
    game.ctx.font = `${f.isBig ? 18 : 12}px "Lilita One", sans-serif`;
    game.ctx.textAlign = "center";
    game.ctx.lineWidth = 3;
    game.ctx.strokeStyle = "#1a0b2e";
    game.ctx.strokeText(f.text, f.x, f.y);
    game.ctx.fillStyle = f.color;
    game.ctx.fillText(f.text, f.x, f.y);
  });
  game.ctx.globalAlpha = 1;
}
