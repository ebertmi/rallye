// @ts-check
// Boss Lebkuchen-Lord: Verhalten und Zeichnung
import { floorY } from "../constants.js";
import { die } from "../death.js";
import { shake } from "../fx.js";
import { bossSay, spawnProjectile, blink, deadFx } from "./common.js";

/** @type {BossType} */
export const lebkuchen = {
  name: "LEBKUCHEN-LORD",
  init: (game, o) => ({ x: 250, y: floorY - 46, w: 46, h: 46, jumpTimer: 0, knockback: 0 }),
  /** @param {Game} game */
  update(game, boss) {
    const fast = boss.maxHp - boss.hp,
      spd = 0.65 + fast * 0.35;
    if (boss.knockback) {
      boss.x += boss.knockback;
      boss.knockback *= 0.9;
      if (Math.abs(boss.knockback) < 0.3) boss.knockback = 0;
    }
    if (boss.onGround) {
      boss.dir = game.player.x + 8 < boss.x + boss.w / 2 ? -1 : 1;
      if (boss.crouch) {
        /* deutlich ansagen: in die Knie gehen und wackeln, dann springen */
        if (--boss.crouch <= 0) {
          boss.vy = -6.2 - fast * 0.25;
          boss.onGround = false;
          const air = (2 * Math.abs(boss.vy)) / 0.35,
            tx = game.player.x + 8 - boss.dir * 60,
            want = (tx - (boss.x + boss.w / 2)) / air; /* landet ein Stück vor der Gurke, nicht auf ihr */
          boss.jumpVx = boss.dir > 0 ? Math.max(0, Math.min(spd * 1.3, want)) : Math.min(0, Math.max(-spd * 1.3, want));
        }
      } else {
        boss.x += boss.dir * spd;
        if (++boss.jumpTimer > 150 - fast * 15) {
          boss.jumpTimer = 0;
          boss.crouch = 45;
          game.sfx("shake");
        }
      }
    } else {
      boss.vy += 0.35;
      boss.y += boss.vy;
      boss.x += boss.jumpVx || 0;
      if (boss.y >= floorY - boss.h) {
        boss.y = floorY - boss.h;
        boss.vy = 0;
        boss.onGround = true;
        shake(game, 4, 10);
        game.sfx("land");
        spawnProjectile(game, {
          x: boss.x - 4,
          y: floorY - 12,
          vx: -2.6 - fast * 0.25,
          w: 12,
          h: 12,
          kind: "shock",
          groundMode: "none",
          life: 200,
        });
        spawnProjectile(game, {
          x: boss.x + boss.w - 8,
          y: floorY - 12,
          vx: 2.6 + fast * 0.25,
          w: 12,
          h: 12,
          kind: "shock",
          groundMode: "none",
          life: 200,
        });
      }
    }
    boss.x = Math.max(0, Math.min(game.viewWidth - boss.w, boss.x));
  },
  weak: (game) => true,
  /** @param {Game} game */
  hitBy(game, boss) {
    boss.knockback = (boss.x + boss.w / 2 > game.player.x + 8 ? 1 : -1) * 4;
    boss.jumpTimer = -30;
    bossSay(boss, ["Mein Zuckerguss!", "Krümel-Alarm!", "Ich bröckle!"][boss.maxHp - boss.hp - 1] || "Grr!");
  },
  draw: drawLebkuchen,
};

/**
 * @param {Game} game
 * @param {Boss} boss
 */
function drawLebkuchen(game, boss) {
  if (blink(game, boss)) return;
  game.ctx.save();
  deadFx(game, boss);
  if (boss.crouch) {
    const k = 1 - boss.crouch / 45;
    game.ctx.translate(boss.x + boss.w / 2 + (game.frame % 4 < 2 ? 1 : -1), boss.y + boss.h);
    game.ctx.scale(1 + k * 0.15, 1 - k * 0.2);
    game.ctx.translate(-boss.x - boss.w / 2, -boss.y - boss.h);
    game.ctx.save();
    game.ctx.fillStyle = game.frame % 8 < 4 ? "#ff4f2a" : "#ffd23f";
    game.ctx.font = "bold 14px 'Lilita One', sans-serif";
    game.ctx.textAlign = "center";
    game.ctx.fillText("!", boss.x + boss.w / 2, boss.y - 18);
    game.ctx.restore();
  }
  game.ctx.translate(boss.x, boss.y);
  game.ctx.scale(46 / 56, 46 / 56);
  const x = 0,
    y = 0;
  game.ctx.fillStyle = "#b5651d";
  game.ctx.beginPath();
  game.ctx.arc(x + 28, y + 14, 13, 0, 7);
  game.ctx.fill();
  game.ctx.fillRect(x + 12, y + 24, 32, 22);
  game.ctx.fillRect(x + 2, y + 26, 12, 9);
  game.ctx.fillRect(x + 42, y + 26, 12, 9);
  game.ctx.fillRect(x + 12, y + 44, 12, 12);
  game.ctx.fillRect(x + 32, y + 44, 12, 12);
  game.ctx.fillStyle = "#ffffff";
  game.ctx.fillRect(x + 21, y + 9, 5, 5);
  game.ctx.fillRect(x + 31, y + 9, 5, 5);
  game.ctx.fillRect(x + 4, y + 29, 8, 2);
  game.ctx.fillRect(x + 44, y + 29, 8, 2);
  game.ctx.fillRect(x + 12, y + 50, 12, 2);
  game.ctx.fillRect(x + 32, y + 50, 12, 2);
  /* böser Blick: rot glühende Pupillen, V-Brauen, Zackenmaul */
  game.ctx.fillStyle = game.frame % 40 < 20 ? "#ff1f1f" : "#ff5a2a";
  game.ctx.fillRect(x + 23 + boss.dir, y + 10, 2, 3);
  game.ctx.fillRect(x + 32 + boss.dir, y + 10, 2, 3);
  game.ctx.fillStyle = "#1a0b2e";
  game.ctx.beginPath();
  game.ctx.moveTo(x + 18, y + 5);
  game.ctx.lineTo(x + 28, y + 10);
  game.ctx.lineTo(x + 28, y + 7);
  game.ctx.lineTo(x + 19, y + 2);
  game.ctx.fill();
  game.ctx.beginPath();
  game.ctx.moveTo(x + 38, y + 5);
  game.ctx.lineTo(x + 28, y + 10);
  game.ctx.lineTo(x + 28, y + 7);
  game.ctx.lineTo(x + 37, y + 2);
  game.ctx.fill();
  game.ctx.fillRect(x + 20, y + 18, 16, 5);
  game.ctx.fillStyle = "#ffffff";
  for (let k = 0; k < 4; k++) {
    game.ctx.beginPath();
    game.ctx.moveTo(x + 21 + k * 4, y + 18);
    game.ctx.lineTo(x + 23 + k * 4, y + 21);
    game.ctx.lineTo(x + 25 + k * 4, y + 18);
    game.ctx.fill();
  }
  game.ctx.fillStyle = "#8a4a14";
  game.ctx.fillRect(x + 19, y + 16, 2, 2);
  game.ctx.fillRect(x + 35, y + 16, 2, 2);
  game.ctx.fillStyle = "#ff4f9a";
  [30, 37, 44].forEach((yy) => {
    game.ctx.beginPath();
    game.ctx.arc(x + 28, y + yy, 2.5, 0, 7);
    game.ctx.fill();
  });
  game.ctx.fillStyle = "#ffd23f";
  game.ctx.beginPath();
  game.ctx.moveTo(x + 16, y + 2);
  game.ctx.lineTo(x + 18, y - 10);
  game.ctx.lineTo(x + 23, y - 3);
  game.ctx.lineTo(x + 28, y - 12);
  game.ctx.lineTo(x + 33, y - 3);
  game.ctx.lineTo(x + 38, y - 10);
  game.ctx.lineTo(x + 40, y + 2);
  game.ctx.fill();
  game.ctx.restore();
}
