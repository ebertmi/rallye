// @ts-check
// Boss Wurst-Willi XL: Verhalten und Zeichnung
import { FLOOR } from "../constants.js";
import { die } from "../death.js";
import { shake } from "../fx.js";
import { say, lob, blink, deadFx } from "./common.js";

/** @type {BossType} */
export const wurst = {
  name: "WURST-WILLI XL",
  init: (S, o) => ({ x: 300, y: FLOOR - 46, w: 30, h: 46, cooldown: 60, shotCount: 0, armTimer: 0 }),
  /** @param {Game} S */
  update(S, b) {
    const fast = b.maxHp - b.hp;
    if (b.armTimer) b.armTimer--;
    /* Erster Boss: gemütlich. Wirft langsam, zielt nicht voraus, springt selten */
    if (b.onGround) {
      const want = S.player.x < 200 ? 330 : 60;
      b.dir = Math.sign(want - b.x) || 1;
      b.x += b.dir * (0.4 + fast * 0.15);
      /* Nur werfen, wenn die Gurke weit genug weg ist – wer auf ihn zuspringt, wird nie beworfen */
      const far = Math.abs(S.player.x + 8 - (b.x + 15)) > 110;
      if (--b.cooldown <= 0 && far && S.frame - (b.lastShotFrame || -999) >= 120) {
        b.lastShotFrame = S.frame;
        b.cooldown = 130 - fast * 12;
        b.shotCount++;
        b.armTimer = 14;
        lob(S, b.x + 15, b.y + 4, "wurst");
        if (b.shotCount % 4 === 0) {
          b.vy = -6;
          b.onGround = false;
        }
      }
    } else {
      b.vy += 0.4;
      b.y += b.vy;
      if (b.y >= FLOOR - b.h) {
        b.y = FLOOR - b.h;
        b.vy = 0;
        b.onGround = true;
        shake(S, 2, 6);
        S.sfx("land");
      }
    }
  },
  weak: (S) => true,
  /** @param {Game} S */
  hitBy(S, b) {
    b.cooldown = Math.max(b.cooldown, 90);
    say(b, ["Aua, mein Senf!", "Na warte!", "Wurst-Alarm!"][b.maxHp - b.hp - 1] || "Aua!");
  },
  draw: drawWurst,
};

/** @param {Game} S */
export function drawWilli(S, x, y, arm, s) {
  S.ctx.fillStyle = "#ffffff";
  S.ctx.fillRect(x + 2, y - 30, 14, 5);
  S.ctx.fillRect(x + 4, y - 34, 10, 4);
  S.ctx.fillStyle = "#ffc9a8";
  S.ctx.fillRect(x + 3, y - 25, 12, 7);
  S.ctx.fillStyle = "#1a0b2e";
  S.ctx.fillRect(x + 5, y - 23, 2, 2);
  S.ctx.fillRect(x + 6, y - 20, 5, 1);
  S.ctx.fillStyle = "#3a7bd5";
  S.ctx.fillRect(x + 2, y - 18, 14, 12);
  S.ctx.fillStyle = "#ffffff";
  S.ctx.fillRect(x + 4, y - 16, 10, 10);
  S.ctx.fillStyle = "#ffc9a8";
  S.ctx.fillRect(arm ? x - 6 : x - 1, arm ? y - 24 : y - 16, 5, 3);
  S.ctx.fillStyle = "#3a3a5a";
  S.ctx.fillRect(x + 3, y - 6, 4, 6);
  S.ctx.fillRect(x + 11, y - 6, 4, 6);
}

/**
 * @param {Game} S
 * @param {Boss} b
 */
function drawWurst(S, b) {
  if (blink(S, b)) return;
  S.ctx.save();
  deadFx(S, b);
  S.ctx.translate(b.x - 15, b.y + 46);
  S.ctx.scale(2, 2);
  drawWilli(S, 0, 0, b.armTimer, 1);
  S.ctx.restore();
  S.ctx.fillStyle = "#a0522d";
  S.ctx.beginPath();
  S.ctx.ellipse(b.x + 26, b.y + 30, 8, 3, 0.6, 0, 7);
  S.ctx.fill();
}
