// @ts-check
// Alte Autoreifen: Bewegung und Zeichnung
import { floorY, viewHeight } from "./constants.js";
import { overlaps } from "./util.js";
import { emit } from "./fx.js";
import { die } from "./death.js";
import { trackY } from "./modes/car.js";

/* Alte Autoreifen fliegen von der Seite herein (L.tires = Abstand in Frames). Vorher blinkt ein Warnzeichen am Rand. */
/** @param {Game} game */
export function stepTires(game, pb) {
  if (!game.level.tires) return;
  if (--game.tireTimer <= 0 && !game.finished) {
    game.tireTimer = game.level.tires + Math.floor(Math.random() * game.level.tires * 0.6);
    if (game.mode === "car") {
      const x = game.cameraX + game.viewWidth + 30,
        ty = trackY(game, x),
        ok = [0, 60, 120, 180].every((d) => trackY(game, x - d) != null);
      if (ty != null && ok && game.car.x > 300 && game.car.x < game.level.finish - 400)
        game.tires.push({ x, y: ty - 8, vx: -1.7, vy: 0, warnTimer: 50, rotation: 0, side: 1 });
      else game.tireTimer = 15;
    } else {
      const side = Math.random() < 0.5 ? -1 : 1,
        x = side > 0 ? game.cameraX + game.viewWidth + 20 : game.cameraX - 20,
        y = Math.max(game.cameraY + 30, Math.min(game.cameraY + viewHeight - 40, game.player.y - 20));
      game.tires.push({ x, y, vx: -side * 2.1, vy: -2.2, warnTimer: 50, rotation: 0, side });
    }
  }
  game.tires.forEach((t) => {
    if (t.warnTimer > 0) {
      t.warnTimer--;
      if (game.mode === "car") {
        t.x = game.cameraX + game.viewWidth + 30;
        const ty = trackY(game, t.x);
        if (ty == null) {
          t.dead = 1;
          return;
        }
        t.y = ty - 8;
      } else t.x = t.side > 0 ? game.cameraX + game.viewWidth + 20 : game.cameraX - 20;
      if (t.warnTimer === 0) game.sfx("throw");
      return;
    }
    t.x += t.vx;
    t.rotation += t.vx * 0.12;
    if (game.mode === "car") {
      t.vy += 0.3;
      t.y += t.vy;
      const ty = trackY(game, t.x);
      if (ty != null && t.y + 8 >= ty && t.y + 8 - t.vy <= ty + 4) {
        t.y = ty - 8;
        t.vy = -2.6;
      }
      if (t.y > 300) t.dead = 1;
    } else {
      t.vy += 0.1;
      t.y += t.vy;
      if (!game.level.tower && t.y + 8 >= floorY) {
        t.y = floorY - 8;
        t.vy = -3.2;
      }
      if (t.y > game.cameraY + viewHeight + 40) t.dead = 1;
    }
    if (t.x < game.cameraX - 60 || t.x > game.cameraX + game.viewWidth + 60) t.dead = 1;
    /** @type {Box} */
    const box = { x: t.x - 6, y: t.y - 6, w: 12, h: 12 };
    if (!t.dead && overlaps(pb, box)) {
      if (
        game.mode !== "car" &&
        (game.megaTimer > 0 || (game.player.vy > 1 && game.player.y + game.player.h - box.y < 12))
      ) {
        t.dead = 1;
        if (!game.megaTimer) {
          game.player.vy = -6.5;
          game.player.bounceTimer = 10;
        }
        game.sfx("boing");
        emit(game, t.x, t.y, 10, ["#222", "#555", "#888"], 2, 0.15, 18);
      } else die(game, "Reifen-Treffer!");
    }
  });
  game.tires = game.tires.filter((t) => !t.dead);
}

/** @param {Game} game */
export function drawTires(game) {
  game.tires.forEach((t) => {
    if (t.warnTimer > 0) {
      const ex = t.side > 0 ? game.cameraX + game.viewWidth - 10 : game.cameraX + 10;
      game.ctx.fillStyle = `rgba(255,79,42,${0.35 + 0.45 * /** @type {any} */ (game.frame % 8 < 4)})`;
      game.ctx.beginPath();
      game.ctx.arc(ex, t.y, 8, 0, 7);
      game.ctx.fill();
      game.ctx.fillStyle = "#ffd23f";
      game.ctx.font = "bold 12px sans-serif";
      game.ctx.textAlign = "center";
      game.ctx.fillText("!", ex, t.y + 4);
      game.ctx.textAlign = "left";
      return;
    }
    game.ctx.save();
    game.ctx.translate(t.x, t.y);
    game.ctx.rotate(t.rotation);
    game.ctx.fillStyle = "#1b1b1f";
    game.ctx.beginPath();
    game.ctx.arc(0, 0, 8, 0, 7);
    game.ctx.fill();
    game.ctx.strokeStyle = "#3a3a44";
    game.ctx.lineWidth = 1;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      game.ctx.beginPath();
      game.ctx.moveTo(Math.cos(a) * 6, Math.sin(a) * 6);
      game.ctx.lineTo(Math.cos(a) * 8, Math.sin(a) * 8);
      game.ctx.stroke();
    }
    game.ctx.fillStyle = "#8a8f99";
    game.ctx.beginPath();
    game.ctx.arc(0, 0, 3.5, 0, 7);
    game.ctx.fill();
    game.ctx.fillStyle = "#1b1b1f";
    game.ctx.fillRect(-1, -1, 2, 2);
    game.ctx.restore();
  });
}
