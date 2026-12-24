// @ts-check
// Boss Wurst-Willi XL: Verhalten und Zeichnung
import { floorY } from "../constants.js";
import { die } from "../death.js";
import { shake } from "../fx.js";
import { bossSay, lob, blink, deadFx } from "./common.js";

/** @type {BossType} */
export const wurst = {
  name: "WURST-WILLI XL",
  init: (game, o) => ({ x: 300, y: floorY - 46, w: 30, h: 46, cooldown: 60, shotCount: 0, armTimer: 0 }),
  /** @param {Game} game */
  update(game, boss) {
    const fast = boss.maxHp - boss.hp;
    if (boss.armTimer) boss.armTimer--;
    /* Erster Boss: gemütlich. Wirft langsam, zielt nicht voraus, springt selten */
    if (boss.onGround) {
      const want = game.player.x < 200 ? 330 : 60;
      boss.dir = Math.sign(want - boss.x) || 1;
      boss.x += boss.dir * (0.4 + fast * 0.15);
      /* Nur werfen, wenn die Gurke weit genug weg ist – wer auf ihn zuspringt, wird nie beworfen */
      const far = Math.abs(game.player.x + 8 - (boss.x + 15)) > 110;
      if (--boss.cooldown <= 0 && far && game.frame - (boss.lastShotFrame || -999) >= 120) {
        boss.lastShotFrame = game.frame;
        boss.cooldown = 130 - fast * 12;
        boss.shotCount++;
        boss.armTimer = 14;
        lob(game, boss.x + 15, boss.y + 4, "wurst");
        if (boss.shotCount % 4 === 0) {
          boss.vy = -6;
          boss.onGround = false;
        }
      }
    } else {
      boss.vy += 0.4;
      boss.y += boss.vy;
      if (boss.y >= floorY - boss.h) {
        boss.y = floorY - boss.h;
        boss.vy = 0;
        boss.onGround = true;
        shake(game, 2, 6);
        game.sfx("land");
      }
    }
  },
  weak: (game) => true,
  /** @param {Game} game */
  hitBy(game, boss) {
    boss.cooldown = Math.max(boss.cooldown, 90);
    bossSay(boss, ["Aua, mein Senf!", "Na warte!", "Wurst-Alarm!"][boss.maxHp - boss.hp - 1] || "Aua!");
  },
  draw: drawWurst,
};

/** @param {Game} game */
export function drawWilli(game, x, y, arm, s) {
  game.ctx.fillStyle = "#ffffff";
  game.ctx.fillRect(x + 2, y - 30, 14, 5);
  game.ctx.fillRect(x + 4, y - 34, 10, 4);
  game.ctx.fillStyle = "#ffc9a8";
  game.ctx.fillRect(x + 3, y - 25, 12, 7);
  game.ctx.fillStyle = "#1a0b2e";
  game.ctx.fillRect(x + 5, y - 23, 2, 2);
  game.ctx.fillRect(x + 6, y - 20, 5, 1);
  game.ctx.fillStyle = "#3a7bd5";
  game.ctx.fillRect(x + 2, y - 18, 14, 12);
  game.ctx.fillStyle = "#ffffff";
  game.ctx.fillRect(x + 4, y - 16, 10, 10);
  game.ctx.fillStyle = "#ffc9a8";
  game.ctx.fillRect(arm ? x - 6 : x - 1, arm ? y - 24 : y - 16, 5, 3);
  game.ctx.fillStyle = "#3a3a5a";
  game.ctx.fillRect(x + 3, y - 6, 4, 6);
  game.ctx.fillRect(x + 11, y - 6, 4, 6);
}

/**
 * @param {Game} game
 * @param {Boss} boss
 */
function drawWurst(game, boss) {
  if (blink(game, boss)) return;
  game.ctx.save();
  deadFx(game, boss);
  game.ctx.translate(boss.x - 15, boss.y + 46);
  game.ctx.scale(2, 2);
  drawWilli(game, 0, 0, boss.armTimer, 1);
  game.ctx.restore();
  game.ctx.fillStyle = "#a0522d";
  game.ctx.beginPath();
  game.ctx.ellipse(boss.x + 26, boss.y + 30, 8, 3, 0.6, 0, 7);
  game.ctx.fill();
}
