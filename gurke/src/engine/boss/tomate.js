// @ts-check
// Boss Tomate: Verhalten und Zeichnung
import { FLOOR } from "../constants.js";
import { splat, shake } from "../fx.js";
import { say, proj, blink, deadFx } from "./common.js";

/** @type {BossType} */
export const tomate = {
  name: "TOMATEN-KÖNIG",
  init: (S, o) => ({ x: 300, y: FLOOR - 40, w: 44, h: 40, waitTimer: 70, squash: 0 }),
  /** @param {Game} S */
  update(S, b) {
    const fast = b.maxHp - b.hp;
    if (b.squash) b.squash--;
    /* Gemütlicher: lange Pausen, landet nie direkt auf der Gurke, nur eine kleine Tomate pro Seite, langsam */
    if (b.onGround) {
      if (--b.waitTimer <= 0) {
        const t = 56,
          side = b.x + 22 > S.player.x + 8 ? 1 : -1,
          tx = Math.max(10, Math.min(S.viewWidth - 54, S.player.x + 8 - 22 + side * 75));
        b.vx = (tx - b.x) / t;
        b.vy = -0.5 * 0.35 * t;
        b.onGround = false;
        S.sfx("spring");
      }
    } else {
      b.vy += 0.35;
      b.y += b.vy;
      b.x += b.vx;
      if (b.y >= FLOOR - b.h) {
        b.y = FLOOR - b.h;
        b.onGround = true;
        b.vy = 0;
        b.squash = 14;
        b.waitTimer = 95 - fast * 10;
        shake(S, 3, 8);
        S.sfx("splat");
        [-1, 1].forEach((d) =>
          /** @param {Game} S */
          proj(S, {
            x: b.x + b.w / 2 - 6 + d * 16,
            y: FLOOR - 12,
            vx: d * 1.3,
            w: 12,
            h: 12,
            kind: "tomate",
            groundMode: "none",
            life: 150,
            spinSpeed: d * 0.15,
          }),
        );
      }
    }
    b.x = Math.max(0, Math.min(S.viewWidth - b.w, b.x));
  },
  weak: (S) => true,
  /** @param {Game} S */
  hitBy(S, b) {
    say(b, ["Matsch!", "Meine Krone!", "Ketchup!", "Nein!"][b.maxHp - b.hp - 1] || "Matsch!");
    b.waitTimer = 80;
  },
  draw: drawTomate,
};

/**
 * @param {Game} S
 * @param {Boss} b
 */
function drawTomate(S, b) {
  if (blink(S, b)) return;
  S.ctx.save();
  deadFx(S, b);
  const x = b.x,
    y = b.y,
    sq = b.squash ? 1 + b.squash / 30 : b.onGround ? 1 : 0.9;
  S.ctx.translate(x + 22, y + 40);
  S.ctx.scale(sq, 1 / sq);
  S.ctx.translate(-x - 22, -y - 40);
  S.ctx.fillStyle = "#e8323c";
  S.ctx.beginPath();
  S.ctx.ellipse(x + 22, y + 22, 22, 18, 0, 0, 7);
  S.ctx.fill();
  S.ctx.fillStyle = "#ff8a8a";
  S.ctx.beginPath();
  S.ctx.ellipse(x + 12, y + 14, 5, 4, -0.5, 0, 7);
  S.ctx.fill();
  S.ctx.fillStyle = "#2e8b3d";
  S.ctx.beginPath();
  for (let k = 0; k < 10; k++) {
    const a = (k * Math.PI) / 5,
      r = k % 2 ? 4 : 12;
    S.ctx.lineTo(x + 22 + Math.cos(a) * r, y + 5 + Math.sin(a) * r * 0.4);
  }
  S.ctx.fill();
  S.ctx.fillStyle = "#ffd23f";
  S.ctx.beginPath();
  S.ctx.moveTo(x + 10, y + 2);
  S.ctx.lineTo(x + 12, y - 10);
  S.ctx.lineTo(x + 17, y - 3);
  S.ctx.lineTo(x + 22, y - 12);
  S.ctx.lineTo(x + 27, y - 3);
  S.ctx.lineTo(x + 32, y - 10);
  S.ctx.lineTo(x + 34, y + 2);
  S.ctx.fill();
  const lx = S.player.x + 8 > x + 22 ? 1 : -1;
  S.ctx.fillStyle = "#fff";
  S.ctx.fillRect(x + 12, y + 18, 7, 7);
  S.ctx.fillRect(x + 25, y + 18, 7, 7);
  S.ctx.fillStyle = "#1a0b2e";
  S.ctx.fillRect(x + 14 + lx * 2, y + 20, 3, 4);
  S.ctx.fillRect(x + 27 + lx * 2, y + 20, 3, 4);
  S.ctx.fillRect(x + 11, y + 15, 8, 2);
  S.ctx.fillRect(x + 25, y + 15, 8, 2);
  S.ctx.fillRect(x + 16, y + 30, 12, 2);
  S.ctx.restore();
}
