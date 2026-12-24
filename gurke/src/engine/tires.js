// @ts-check
// Alte Autoreifen: Bewegung und Zeichnung
import { FLOOR, VH } from "./constants.js";
import { hit } from "./util.js";
import { emit } from "./fx.js";
import { die } from "./death.js";
import { trackY } from "./modes/car.js";

/* Alte Autoreifen fliegen von der Seite herein (L.tires = Abstand in Frames). Vorher blinkt ein Warnzeichen am Rand. */
/** @param {Game} S */
export function stepTires(S, pb) {
  if (!S.level.tires) return;
  if (--S.tireTimer <= 0 && !S.finished) {
    S.tireTimer = S.level.tires + Math.floor(Math.random() * S.level.tires * 0.6);
    if (S.mode === "car") {
      const x = S.cameraX + S.viewWidth + 30,
        ty = trackY(S, x),
        ok = [0, 60, 120, 180].every((d) => trackY(S, x - d) != null);
      if (ty != null && ok && S.car.x > 300 && S.car.x < S.level.finish - 400)
        S.tires.push({ x, y: ty - 8, vx: -1.7, vy: 0, warnTimer: 50, rotation: 0, side: 1 });
      else S.tireTimer = 15;
    } else {
      const side = Math.random() < 0.5 ? -1 : 1,
        x = side > 0 ? S.cameraX + S.viewWidth + 20 : S.cameraX - 20,
        y = Math.max(S.cameraY + 30, Math.min(S.cameraY + VH - 40, S.player.y - 20));
      S.tires.push({ x, y, vx: -side * 2.1, vy: -2.2, warnTimer: 50, rotation: 0, side });
    }
  }
  S.tires.forEach((t) => {
    if (t.warnTimer > 0) {
      t.warnTimer--;
      if (S.mode === "car") {
        t.x = S.cameraX + S.viewWidth + 30;
        const ty = trackY(S, t.x);
        if (ty == null) {
          t.dead = 1;
          return;
        }
        t.y = ty - 8;
      } else t.x = t.side > 0 ? S.cameraX + S.viewWidth + 20 : S.cameraX - 20;
      if (t.warnTimer === 0) S.sfx("throw");
      return;
    }
    t.x += t.vx;
    t.rotation += t.vx * 0.12;
    if (S.mode === "car") {
      t.vy += 0.3;
      t.y += t.vy;
      const ty = trackY(S, t.x);
      if (ty != null && t.y + 8 >= ty && t.y + 8 - t.vy <= ty + 4) {
        t.y = ty - 8;
        t.vy = -2.6;
      }
      if (t.y > 300) t.dead = 1;
    } else {
      t.vy += 0.1;
      t.y += t.vy;
      if (!S.level.tower && t.y + 8 >= FLOOR) {
        t.y = FLOOR - 8;
        t.vy = -3.2;
      }
      if (t.y > S.cameraY + VH + 40) t.dead = 1;
    }
    if (t.x < S.cameraX - 60 || t.x > S.cameraX + S.viewWidth + 60) t.dead = 1;
    /** @type {Box} */
    const box = { x: t.x - 6, y: t.y - 6, w: 12, h: 12 };
    if (!t.dead && hit(pb, box)) {
      if (S.mode !== "car" && (S.megaTimer > 0 || (S.player.vy > 1 && S.player.y + S.player.h - box.y < 12))) {
        t.dead = 1;
        if (!S.megaTimer) {
          S.player.vy = -6.5;
          S.player.bounceTimer = 10;
        }
        S.sfx("boing");
        emit(S, t.x, t.y, 10, ["#222", "#555", "#888"], 2, 0.15, 18);
      } else die(S, "Reifen-Treffer!");
    }
  });
  S.tires = S.tires.filter((t) => !t.dead);
}

/** @param {Game} S */
export function drawTires(S) {
  S.tires.forEach((t) => {
    if (t.warnTimer > 0) {
      const ex = t.side > 0 ? S.cameraX + S.viewWidth - 10 : S.cameraX + 10;
      S.ctx.fillStyle = `rgba(255,79,42,${0.35 + 0.45 * /** @type {any} */ (S.frame % 8 < 4)})`;
      S.ctx.beginPath();
      S.ctx.arc(ex, t.y, 8, 0, 7);
      S.ctx.fill();
      S.ctx.fillStyle = "#ffd23f";
      S.ctx.font = "bold 12px sans-serif";
      S.ctx.textAlign = "center";
      S.ctx.fillText("!", ex, t.y + 4);
      S.ctx.textAlign = "left";
      return;
    }
    S.ctx.save();
    S.ctx.translate(t.x, t.y);
    S.ctx.rotate(t.rotation);
    S.ctx.fillStyle = "#1b1b1f";
    S.ctx.beginPath();
    S.ctx.arc(0, 0, 8, 0, 7);
    S.ctx.fill();
    S.ctx.strokeStyle = "#3a3a44";
    S.ctx.lineWidth = 1;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      S.ctx.beginPath();
      S.ctx.moveTo(Math.cos(a) * 6, Math.sin(a) * 6);
      S.ctx.lineTo(Math.cos(a) * 8, Math.sin(a) * 8);
      S.ctx.stroke();
    }
    S.ctx.fillStyle = "#8a8f99";
    S.ctx.beginPath();
    S.ctx.arc(0, 0, 3.5, 0, 7);
    S.ctx.fill();
    S.ctx.fillStyle = "#1b1b1f";
    S.ctx.fillRect(-1, -1, 2, 2);
    S.ctx.restore();
  });
}
