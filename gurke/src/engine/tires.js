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
  if (!S.L.tires) return;
  if (--S.tyT <= 0 && !S.fin) {
    S.tyT = S.L.tires + Math.floor(Math.random() * S.L.tires * 0.6);
    if (S.MODE === "car") {
      const x = S.cam + S.VW + 30,
        ty = trackY(S, x),
        ok = [0, 60, 120, 180].every((d) => trackY(S, x - d) != null);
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
        const ty = trackY(S, t.x);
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
      const ty = trackY(S, t.x);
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
    /** @type {Box} */
    const box = { x: t.x - 6, y: t.y - 6, w: 12, h: 12 };
    if (!t.dead && hit(pb, box)) {
      if (S.MODE !== "car" && (S.megaT > 0 || (S.P.vy > 1 && S.P.y + S.P.h - box.y < 12))) {
        t.dead = 1;
        if (!S.megaT) {
          S.P.vy = -6.5;
          S.P.bnc = 10;
        }
        S.sfx("boing");
        emit(S, t.x, t.y, 10, ["#222", "#555", "#888"], 2, 0.15, 18);
      } else die(S, "Reifen-Treffer!");
    }
  });
  S.TY = S.TY.filter((t) => !t.dead);
}

/** @param {Game} S */
export function drawTires(S) {
  S.TY.forEach((t) => {
    if (t.warn > 0) {
      const ex = t.side > 0 ? S.cam + S.VW - 10 : S.cam + 10;
      S.cx.fillStyle = `rgba(255,79,42,${0.35 + 0.45 * /** @type {any} */ (S.fr % 8 < 4)})`;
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
