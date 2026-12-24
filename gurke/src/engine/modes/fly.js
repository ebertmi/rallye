// @ts-check
// Teppich-Spielart: Schritt mit Scroll und Boss-Finale
import { die, finish } from "../death.js";
import { float } from "../fx.js";
import { EASE, VH } from "../constants.js";
import { hit, shrink } from "../util.js";
import { hitProj, proj, stepBossCommon, stepProj } from "../boss/common.js";

/* ---------- Spielschritt: Teppich ---------- */
/** @param {Game} S */
export function stepFly(S) {
  S.frame++;
  if (!S.boss) S.cameraX = Math.min(S.levelWidth - S.viewWidth, S.cameraX + (S.level.scroll || 1.2) * 0.9);
  const dx = (S.keys.R ? 1 : 0) - (S.keys.L ? 1 : 0);
  S.player.vx += (dx * 2.2 - S.player.vx) * 0.25;
  S.player.x +=
    S.player.vx + (S.boss ? 0 : (S.level.scroll || 1.2) * 0.9); /* am Ende treibt der Teppich von selbst zur Flagge */
  if (S.keys.J) S.player.vy = Math.max(-2.8, S.player.vy - 0.32);
  else S.player.vy = Math.min(S.level.sink || 2.4, S.player.vy + (S.level.sink ? 0.1 : 0.15));
  S.player.y += S.player.vy;
  if (S.player.y < 6) {
    S.player.y = 6;
    S.player.vy = 0;
  }
  S.player.tilt += (S.player.vy * 0.06 + S.player.vx * 0.03 - S.player.tilt) * 0.2;
  S.player.x = Math.max(S.cameraX + 2, Math.min(S.cameraX + S.viewWidth - 36, S.player.x));
  if (S.frame % 3 === 0)
    S.particles.push({
      x: S.player.x + 2,
      y: S.player.y + 24,
      vx: -1,
      vy: (Math.random() - 0.5) * 0.4,
      gravity: 0,
      life: 18,
      maxLife: 18,
      color: ["#ffd23f", "#ff4f9a", "#7ef9ff"][S.frame % 3],
      size: 2,
    });
  /** @type {Box} */
  const pb = { x: S.player.x + 9, y: S.player.y + 5, w: 17, h: 17 }; /* großzügige Trefferbox */
  if (S.boss && S.boss.hp <= 0 && S.player.y + 30 > (S.level.sea || 216)) {
    S.player.y = (S.level.sea || 216) - 30;
    if (S.player.vy > 0) S.player.vy = 0;
  } else if (S.player.y + 24 > (S.level.sea || 216)) die(S, "Platsch!"); /* Boss besiegt: Boden wird fest */
  if (S.bulletTime > 0) S.bulletTime--;
  if (S.bulletTimeCooldown > 0) S.bulletTimeCooldown--;
  if (S.keys.F && !S.player.lastFireKey && !S.player.hasBazooka && !S.bulletTime && S.bulletTimeLeft > 0) {
    S.bulletTimeLeft--;
    S.bulletTime = 90;
    S.bulletTimeCooldown = 60;
    S.sfx("flip");
    float(S, S.player.x + 17, S.player.y - 8, "ZEITLUPE! (" + S.bulletTimeLeft + " übrig)", "#7ef9ff", true);
    if (S.ui.arm) S.ui.arm(S.bulletTimeLeft, "⏳");
  } /* von Hand: F, ↓ oder ⏳-Knopf */
  S.player.lastFireKey = S.keys.F;
  const tf = (S.bulletTime > 0 ? 0.35 : 1) * (S.level.boss ? 1 : 0.8); /* Teppich-Level: Vögel 20 % langsamer */
  if (
    !S.bulletTime &&
    !S.bulletTimeCooldown &&
    S.bulletTimeLeft > 0 &&
    S.birds.some(
      (b) =>
        b.active &&
        !b.dead &&
        ((b.kind === "d" && b.mode === 2) || b.kind === "s") &&
        b.x > S.player.x - 10 &&
        Math.hypot(b.x - S.player.x - 17, b.y - S.player.y - 12) < 95,
    )
  ) {
    S.bulletTimeLeft--;
    S.bulletTime = 80;
    S.bulletTimeCooldown = 150;
    S.sfx("flip");
    float(S, S.player.x + 17, S.player.y - 8, "ZEITLUPE! (" + S.bulletTimeLeft + " übrig)", "#7ef9ff", true);
    if (S.ui.arm) S.ui.arm(S.bulletTimeLeft, "⏳");
  }
  S.birds.forEach((b) => {
    if (b.dead) return;
    const ox = b.x,
      oy = b.y;
    if (!b.active && b.x < S.cameraX + S.viewWidth + 30) {
      b.active = true;
      if (Math.random() < 0.5) S.sfx("bird");
    }
    if (!b.active) return;
    if (b.kind === "w") {
      b.x -= b.speed * EASE;
      b.y = b.baseY + Math.sin(S.frame * 0.05 + b.phase) * 24;
    } else if (b.kind === "s") {
      b.x -= b.speed * 1.8 * EASE;
    } else if (b.kind === "d") {
      if (b.mode === 0) {
        b.x -= b.speed;
        b.y = b.baseY + Math.sin(S.frame * 0.08 + b.phase) * 6;
        if (b.x - S.player.x < 150) {
          b.mode = 1;
          b.timer = 22;
          S.sfx("caw");
        }
      } else if (b.mode === 1) {
        b.x -= b.speed * 0.3;
        if (--b.timer <= 0) {
          b.mode = 2;
          const ddx = S.player.x + 17 - b.x,
            ddy = S.player.y + 12 - b.y,
            d = Math.hypot(ddx, ddy) || 1;
          const ds = S.level.boss ? 4.2 : 3.6;
          b.vx = (ddx / d) * ds;
          b.vy = (ddy / d) * ds;
        }
      } else {
        b.x += b.vx;
        b.y += b.vy;
      }
    } else if (b.kind === "h") {
      b.x -= b.speed * 0.5;
      b.y += (S.player.y + 6 - b.y) * 0.02;
    }
    if (tf < 1 && b.active) {
      b.x = ox + (b.x - ox) * tf;
      b.y = oy + (b.y - oy) * tf;
      if (b.kind === "w") b.phase -= 0.05 * (1 - tf);
    }
    if (hit(pb, S.boss ? { x: b.x - 6, y: b.y - 4, w: 12, h: 8 } : { x: b.x - 5, y: b.y - 3, w: 10, h: 6 }))
      die(S, "Vogel-Attacke!");
    if (b.x < S.cameraX - 50 || b.y > 280 || b.y < -60) b.dead = true;
  });
  S.towers.forEach((t) => {
    /** @type {Box} */
    const box = t.hang ? { x: t.x, y: 0, w: t.w, h: t.top } : { x: t.x, y: t.top, w: t.w, h: VH - t.top };
    if (hit(pb, shrink(box, 1))) die(S, "Bonk!");
  });
  S.droppers.forEach((d) => {
    if ((S.frame + d.phase) % d.every === 0 && d.x > S.cameraX - 20 && d.x < S.cameraX + S.viewWidth + 60)
      /** @param {Game} S */
      proj(S, {
        x: d.x - 9,
        y: -30,
        gravity: 0,
        w: 18,
        h: 14,
        kind: S.level.dropKind || "topf",
        groundMode: "none",
        warnTimer: 30,
        life: 300,
      });
  });
  stepProj(S);
  hitProj(S, pb);
  if (S.boss) stepBossCommon(S);
  S.checkpoints.forEach((c) => {
    if (!c.active && S.player.x > c.x) {
      c.active = true;
      S.checkpoint = { x: c.x, y: 90 };
      S.sfx("ding");
      float(S, S.player.x + 17, S.player.y - 10, "Checkpoint!", "#7ef9ff");
    }
  });
  if (!S.boss && S.cameraX >= S.levelWidth - S.viewWidth - 1 && S.player.x > S.levelWidth - 70) finish(S);
  if (
    S.boss &&
    S.boss.hp <= 0 &&
    !S.boss.dead &&
    S.door &&
    hit(pb, { x: S.door.x - 6, y: S.door.y - 40, w: 32, h: 40 })
  )
    finish(S);
}
