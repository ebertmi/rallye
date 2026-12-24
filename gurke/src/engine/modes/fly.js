// @ts-check
// Teppich-Spielart: Schritt mit Scroll und Boss-Finale
import { die, finish } from "../death.js";
import { float } from "../fx.js";
import { ease, viewHeight } from "../constants.js";
import { overlaps, shrink } from "../util.js";
import { hitProj, spawnProjectile, stepBossCommon, stepProj } from "../boss/common.js";

/* ---------- Spielschritt: Teppich ---------- */
/** @param {Game} game */
export function stepFly(game) {
  game.frame++;
  if (!game.boss)
    game.cameraX = Math.min(game.levelWidth - game.viewWidth, game.cameraX + (game.level.scroll || 1.2) * 0.9);
  const dx = (game.keys.R ? 1 : 0) - (game.keys.L ? 1 : 0);
  game.player.vx += (dx * 2.2 - game.player.vx) * 0.25;
  game.player.x +=
    game.player.vx +
    (game.boss ? 0 : (game.level.scroll || 1.2) * 0.9); /* am Ende treibt der Teppich von selbst zur Flagge */
  if (game.keys.J) game.player.vy = Math.max(-2.8, game.player.vy - 0.32);
  else game.player.vy = Math.min(game.level.sink || 2.4, game.player.vy + (game.level.sink ? 0.1 : 0.15));
  game.player.y += game.player.vy;
  if (game.player.y < 6) {
    game.player.y = 6;
    game.player.vy = 0;
  }
  game.player.tilt += (game.player.vy * 0.06 + game.player.vx * 0.03 - game.player.tilt) * 0.2;
  game.player.x = Math.max(game.cameraX + 2, Math.min(game.cameraX + game.viewWidth - 36, game.player.x));
  if (game.frame % 3 === 0)
    game.particles.push({
      x: game.player.x + 2,
      y: game.player.y + 24,
      vx: -1,
      vy: (Math.random() - 0.5) * 0.4,
      gravity: 0,
      life: 18,
      maxLife: 18,
      color: ["#ffd23f", "#ff4f9a", "#7ef9ff"][game.frame % 3],
      size: 2,
    });
  /** @type {Box} */
  const pb = { x: game.player.x + 9, y: game.player.y + 5, w: 17, h: 17 }; /* großzügige Trefferbox */
  if (game.boss && game.boss.hp <= 0 && game.player.y + 30 > (game.level.sea || 216)) {
    game.player.y = (game.level.sea || 216) - 30;
    if (game.player.vy > 0) game.player.vy = 0;
  } else if (game.player.y + 24 > (game.level.sea || 216)) die(game, "Platsch!"); /* Boss besiegt: Boden wird fest */
  if (game.bulletTime > 0) game.bulletTime--;
  if (game.bulletTimeCooldown > 0) game.bulletTimeCooldown--;
  if (
    game.keys.F &&
    !game.player.lastFireKey &&
    !game.player.hasBazooka &&
    !game.bulletTime &&
    game.bulletTimeLeft > 0
  ) {
    game.bulletTimeLeft--;
    game.bulletTime = 90;
    game.bulletTimeCooldown = 60;
    game.sfx("flip");
    float(
      game,
      game.player.x + 17,
      game.player.y - 8,
      "ZEITLUPE! (" + game.bulletTimeLeft + " übrig)",
      "#7ef9ff",
      true,
    );
    if (game.ui.arm) game.ui.arm(game.bulletTimeLeft, "⏳");
  } /* von Hand: F, ↓ oder ⏳-Knopf */
  game.player.lastFireKey = game.keys.F;
  const tf = (game.bulletTime > 0 ? 0.35 : 1) * (game.level.boss ? 1 : 0.8); /* Teppich-Level: Vögel 20 % langsamer */
  if (
    !game.bulletTime &&
    !game.bulletTimeCooldown &&
    game.bulletTimeLeft > 0 &&
    game.birds.some(
      (b) =>
        b.active &&
        !b.dead &&
        ((b.kind === "d" && b.mode === 2) || b.kind === "s") &&
        b.x > game.player.x - 10 &&
        Math.hypot(b.x - game.player.x - 17, b.y - game.player.y - 12) < 95,
    )
  ) {
    game.bulletTimeLeft--;
    game.bulletTime = 80;
    game.bulletTimeCooldown = 150;
    game.sfx("flip");
    float(
      game,
      game.player.x + 17,
      game.player.y - 8,
      "ZEITLUPE! (" + game.bulletTimeLeft + " übrig)",
      "#7ef9ff",
      true,
    );
    if (game.ui.arm) game.ui.arm(game.bulletTimeLeft, "⏳");
  }
  game.birds.forEach((b) => {
    if (b.dead) return;
    const ox = b.x,
      oy = b.y;
    if (!b.active && b.x < game.cameraX + game.viewWidth + 30) {
      b.active = true;
      if (Math.random() < 0.5) game.sfx("bird");
    }
    if (!b.active) return;
    if (b.kind === "w") {
      b.x -= b.speed * ease;
      b.y = b.baseY + Math.sin(game.frame * 0.05 + b.phase) * 24;
    } else if (b.kind === "s") {
      b.x -= b.speed * 1.8 * ease;
    } else if (b.kind === "d") {
      if (b.mode === 0) {
        b.x -= b.speed;
        b.y = b.baseY + Math.sin(game.frame * 0.08 + b.phase) * 6;
        if (b.x - game.player.x < 150) {
          b.mode = 1;
          b.timer = 22;
          game.sfx("caw");
        }
      } else if (b.mode === 1) {
        b.x -= b.speed * 0.3;
        if (--b.timer <= 0) {
          b.mode = 2;
          const ddx = game.player.x + 17 - b.x,
            ddy = game.player.y + 12 - b.y,
            d = Math.hypot(ddx, ddy) || 1;
          const ds = game.level.boss ? 4.2 : 3.6;
          b.vx = (ddx / d) * ds;
          b.vy = (ddy / d) * ds;
        }
      } else {
        b.x += b.vx;
        b.y += b.vy;
      }
    } else if (b.kind === "h") {
      b.x -= b.speed * 0.5;
      b.y += (game.player.y + 6 - b.y) * 0.02;
    }
    if (tf < 1 && b.active) {
      b.x = ox + (b.x - ox) * tf;
      b.y = oy + (b.y - oy) * tf;
      if (b.kind === "w") b.phase -= 0.05 * (1 - tf);
    }
    if (overlaps(pb, game.boss ? { x: b.x - 6, y: b.y - 4, w: 12, h: 8 } : { x: b.x - 5, y: b.y - 3, w: 10, h: 6 }))
      die(game, "Vogel-Attacke!");
    if (b.x < game.cameraX - 50 || b.y > 280 || b.y < -60) b.dead = true;
  });
  game.towers.forEach((t) => {
    /** @type {Box} */
    const box = t.hang ? { x: t.x, y: 0, w: t.w, h: t.top } : { x: t.x, y: t.top, w: t.w, h: viewHeight - t.top };
    if (overlaps(pb, shrink(box, 1))) die(game, "Bonk!");
  });
  game.droppers.forEach((d) => {
    if ((game.frame + d.phase) % d.every === 0 && d.x > game.cameraX - 20 && d.x < game.cameraX + game.viewWidth + 60)
      spawnProjectile(game, {
        x: d.x - 9,
        y: -30,
        gravity: 0,
        w: 18,
        h: 14,
        kind: game.level.dropKind || "topf",
        groundMode: "none",
        warnTimer: 30,
        life: 300,
      });
  });
  stepProj(game);
  hitProj(game, pb);
  if (game.boss) stepBossCommon(game);
  game.checkpoints.forEach((c) => {
    if (!c.active && game.player.x > c.x) {
      c.active = true;
      game.checkpoint = { x: c.x, y: 90 };
      game.sfx("ding");
      float(game, game.player.x + 17, game.player.y - 10, "Checkpoint!", "#7ef9ff");
    }
  });
  if (!game.boss && game.cameraX >= game.levelWidth - game.viewWidth - 1 && game.player.x > game.levelWidth - 70)
    finish(game);
  if (
    game.boss &&
    game.boss.hp <= 0 &&
    !game.boss.dead &&
    game.door &&
    overlaps(pb, { x: game.door.x - 6, y: game.door.y - 40, w: 32, h: 40 })
  )
    finish(game);
}
