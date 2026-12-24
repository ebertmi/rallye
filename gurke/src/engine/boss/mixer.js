// @ts-check
// Boss Mixer: Verhalten und Zeichnung
import { floorY } from "../constants.js";
import { die } from "../death.js";
import { shake } from "../fx.js";
import { bossSay, spawnProjectile, blink, deadFx } from "./common.js";

/** @type {BossType} */
export const mixer = {
  name: "MIXER-MAX",
  init: (game, o) => ({ x: 300, y: floorY - 60, w: 46, h: 60, jumpTimer: 0, mode: "walk", timer: 200, spin: 0 }),
  /** @param {Game} game */
  update(game, boss) {
    const fast = boss.maxHp - boss.hp;
    boss.timer--;
    boss.spin += boss.mode === "suck" ? 0.6 : 0.15;
    if (boss.mode === "walk") {
      game.wind = 0;
      if (boss.onGround) {
        boss.dir = game.player.x + 8 < boss.x + boss.w / 2 ? -1 : 1;
        boss.x += boss.dir * (0.7 + fast * 0.3);
        if (++boss.jumpTimer > 90 - fast * 12) {
          boss.jumpTimer = 0;
          boss.vy = -7;
          boss.onGround = false;
        }
      } else {
        boss.vy += 0.35;
        boss.y += boss.vy;
        boss.x += boss.dir * 1.6;
        if (boss.y >= floorY - boss.h) {
          boss.y = floorY - boss.h;
          boss.vy = 0;
          boss.onGround = true;
          shake(game, 4, 10);
          game.sfx("land");
          spawnProjectile(game, {
            x: boss.x - 4,
            y: floorY - 12,
            vx: -3.2,
            w: 12,
            h: 12,
            kind: "shock",
            groundMode: "none",
            life: 200,
          });
          spawnProjectile(game, {
            x: boss.x + boss.w - 8,
            y: floorY - 12,
            vx: 3.2,
            w: 12,
            h: 12,
            kind: "shock",
            groundMode: "none",
            life: 200,
          });
        }
      }
      if (boss.timer <= 0 && boss.onGround) {
        boss.mode = "suck";
        boss.timer = 120;
        game.sfx("whirl");
        bossSay(boss, "SCHLÜRF!", 50);
      }
    } else if (boss.mode === "suck") {
      game.wind = Math.sign(boss.x + boss.w / 2 - (game.player.x + 8)) * (0.9 + fast * 0.2);
      if (boss.timer % (24 - fast * 4) === 0)
        spawnProjectile(game, {
          x: boss.x + boss.w / 2,
          y: boss.y + 4,
          vx: (Math.random() - 0.5) * 5,
          vy: -6 - Math.random() * 2,
          gravity: 0.25,
          w: 10,
          h: 10,
          kind: ["banane", "tomate", "apfel"][boss.timer % 3],
          groundMode: "die",
          spinSpeed: 0.2,
        });
      if (boss.timer <= 0) {
        boss.mode = "walk";
        boss.timer = 220 - fast * 30;
        game.wind = 0;
      }
    }
    boss.x = Math.max(0, Math.min(game.viewWidth - boss.w, boss.x));
  },
  weak: (game) => true,
  /** @param {Game} game */
  hitBy(game, boss) {
    boss.mode = "walk";
    boss.timer = 160;
    game.wind = 0;
    boss.jumpTimer = -20;
    bossSay(boss, ["Mein Deckel!", "Püree!", "Kurzschluss!", "Aus!"][boss.maxHp - boss.hp - 1] || "Bzzt!");
  },
  draw: drawMixer,
};

/**
 * @param {Game} game
 * @param {Boss} boss
 */
function drawMixer(game, boss) {
  if (blink(game, boss)) return;
  game.ctx.save();
  deadFx(game, boss);
  const x = boss.x,
    y = boss.y;
  game.ctx.fillStyle = "rgba(126,249,255,.35)";
  game.ctx.fillRect(x + 6, y + 8, 34, 34);
  game.ctx.strokeStyle = "#cfd6e6";
  game.ctx.lineWidth = 2;
  game.ctx.strokeRect(x + 6, y + 8, 34, 34);
  const fill = boss.mode === "suck" ? 30 : 16;
  game.ctx.fillStyle = "#ff8a3c";
  game.ctx.fillRect(x + 8, y + 40 - fill, 30, fill);
  game.ctx.fillStyle = "#e8323c";
  for (let k = 0; k < 4; k++)
    game.ctx.fillRect(
      x + 10 + ((game.frame * 0.7 + k * 9) % 26),
      y + 40 - fill + ((k * 7 + game.frame * 0.3) % fill),
      4,
      4,
    );
  game.ctx.save();
  game.ctx.translate(x + 23, y + 36);
  game.ctx.scale(Math.cos(boss.spin), 1);
  game.ctx.fillStyle = "#e8e8ff";
  game.ctx.fillRect(-12, -1, 24, 2);
  game.ctx.restore();
  game.ctx.fillStyle = "#3a3a5a";
  game.ctx.fillRect(x + 2, y, 42, 9);
  game.ctx.fillStyle = "#ff4f9a";
  game.ctx.fillRect(x + 18, y - 5, 10, 5);
  game.ctx.fillStyle = "#6b6f80";
  game.ctx.fillRect(x + 2, y + 42, 42, 18);
  game.ctx.fillStyle = "#ffd23f";
  game.ctx.fillRect(x + 8, y + 48, 6, 6);
  game.ctx.fillStyle = "#ff4f2a";
  game.ctx.fillRect(x + 20, y + 48, 6, 6);
  game.ctx.fillStyle = "#7ef9ff";
  game.ctx.fillRect(x + 32, y + 48, 6, 6);
  game.ctx.fillStyle = "#fff";
  game.ctx.fillRect(x + 12, y + 16, 8, 8);
  game.ctx.fillRect(x + 26, y + 16, 8, 8);
  game.ctx.fillStyle = "#1a0b2e";
  const lx = game.player.x + 8 > x + 23 ? 2 : -1;
  game.ctx.fillRect(x + 15 + lx, y + 18, 3, 4);
  game.ctx.fillRect(x + 29 + lx, y + 18, 3, 4);
  game.ctx.fillRect(x + 11, y + 13, 9, 2);
  game.ctx.fillRect(x + 26, y + 13, 9, 2);
  if (boss.mode === "suck") {
    game.ctx.strokeStyle = "rgba(255,255,255,.5)";
    game.ctx.lineWidth = 1;
    for (let k = 0; k < 5; k++) {
      const r = 30 + ((game.frame * 2 + k * 20) % 100);
      game.ctx.beginPath();
      game.ctx.arc(x + 23, y + 30, Math.max(1, 130 - r), 0, 7);
      game.ctx.stroke();
    }
  }
  game.ctx.restore();
}
