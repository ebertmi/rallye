// @ts-check
// Boss Tomate: Verhalten und Zeichnung
import { floorY } from "../constants.js";
import { splat, shake } from "../fx.js";
import { bossSay, spawnProjectile, blink, deadFx } from "./common.js";

/** @type {BossType} */
export const tomate = {
  name: "TOMATEN-KÖNIG",
  init: (game, o) => ({ x: 300, y: floorY - 40, w: 44, h: 40, waitTimer: 70, squash: 0 }),
  /** @param {Game} game */
  update(game, boss) {
    const fast = boss.maxHp - boss.hp;
    if (boss.squash) boss.squash--;
    /* Gemütlicher: lange Pausen, landet nie direkt auf der Gurke, nur eine kleine Tomate pro Seite, langsam */
    if (boss.onGround) {
      if (--boss.waitTimer <= 0) {
        const t = 56,
          side = boss.x + 22 > game.player.x + 8 ? 1 : -1,
          tx = Math.max(10, Math.min(game.viewWidth - 54, game.player.x + 8 - 22 + side * 75));
        boss.vx = (tx - boss.x) / t;
        boss.vy = -0.5 * 0.35 * t;
        boss.onGround = false;
        game.sfx("spring");
      }
    } else {
      boss.vy += 0.35;
      boss.y += boss.vy;
      boss.x += boss.vx;
      if (boss.y >= floorY - boss.h) {
        boss.y = floorY - boss.h;
        boss.onGround = true;
        boss.vy = 0;
        boss.squash = 14;
        boss.waitTimer = 95 - fast * 10;
        shake(game, 3, 8);
        game.sfx("splat");
        [-1, 1].forEach((d) =>
          spawnProjectile(game, {
            x: boss.x + boss.w / 2 - 6 + d * 16,
            y: floorY - 12,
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
    boss.x = Math.max(0, Math.min(game.viewWidth - boss.w, boss.x));
  },
  weak: (game) => true,
  /** @param {Game} game */
  hitBy(game, boss) {
    bossSay(boss, ["Matsch!", "Meine Krone!", "Ketchup!", "Nein!"][boss.maxHp - boss.hp - 1] || "Matsch!");
    boss.waitTimer = 80;
  },
  draw: drawTomate,
};

/**
 * @param {Game} game
 * @param {Boss} boss
 */
function drawTomate(game, boss) {
  if (blink(game, boss)) return;
  game.ctx.save();
  deadFx(game, boss);
  const x = boss.x,
    y = boss.y,
    sq = boss.squash ? 1 + boss.squash / 30 : boss.onGround ? 1 : 0.9;
  game.ctx.translate(x + 22, y + 40);
  game.ctx.scale(sq, 1 / sq);
  game.ctx.translate(-x - 22, -y - 40);
  game.ctx.fillStyle = "#e8323c";
  game.ctx.beginPath();
  game.ctx.ellipse(x + 22, y + 22, 22, 18, 0, 0, 7);
  game.ctx.fill();
  game.ctx.fillStyle = "#ff8a8a";
  game.ctx.beginPath();
  game.ctx.ellipse(x + 12, y + 14, 5, 4, -0.5, 0, 7);
  game.ctx.fill();
  game.ctx.fillStyle = "#2e8b3d";
  game.ctx.beginPath();
  for (let k = 0; k < 10; k++) {
    const a = (k * Math.PI) / 5,
      r = k % 2 ? 4 : 12;
    game.ctx.lineTo(x + 22 + Math.cos(a) * r, y + 5 + Math.sin(a) * r * 0.4);
  }
  game.ctx.fill();
  game.ctx.fillStyle = "#ffd23f";
  game.ctx.beginPath();
  game.ctx.moveTo(x + 10, y + 2);
  game.ctx.lineTo(x + 12, y - 10);
  game.ctx.lineTo(x + 17, y - 3);
  game.ctx.lineTo(x + 22, y - 12);
  game.ctx.lineTo(x + 27, y - 3);
  game.ctx.lineTo(x + 32, y - 10);
  game.ctx.lineTo(x + 34, y + 2);
  game.ctx.fill();
  const lx = game.player.x + 8 > x + 22 ? 1 : -1;
  game.ctx.fillStyle = "#fff";
  game.ctx.fillRect(x + 12, y + 18, 7, 7);
  game.ctx.fillRect(x + 25, y + 18, 7, 7);
  game.ctx.fillStyle = "#1a0b2e";
  game.ctx.fillRect(x + 14 + lx * 2, y + 20, 3, 4);
  game.ctx.fillRect(x + 27 + lx * 2, y + 20, 3, 4);
  game.ctx.fillRect(x + 11, y + 15, 8, 2);
  game.ctx.fillRect(x + 25, y + 15, 8, 2);
  game.ctx.fillRect(x + 16, y + 30, 12, 2);
  game.ctx.restore();
}
