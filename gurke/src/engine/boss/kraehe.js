// @ts-check
// Boss Krähe: Verhalten und Zeichnung
import { floorY } from "../constants.js";
import { shake } from "../fx.js";
import { bossSay, spawnProjectile, blink, deadFx } from "./common.js";

/** @type {BossType} */
export const kraehe = {
  name: "RIESEN-KRÄHE",
  init: (game, o) => ({ x: 280, y: 50, w: 48, h: 30, mode: "circle", timer: 200, angle: 0, targetX: 0, targetY: 0 }),
  /** @param {Game} game */
  update(game, boss) {
    const fast = boss.maxHp - boss.hp;
    boss.timer--;
    boss.angle += 0.022;
    /* Deutlich entschärft: einzelne langsame Federn, lange Warnung, langsamer Sturzflug, der immer unten endet, lange Pause */
    if (boss.mode === "circle") {
      const tx = 200 + Math.cos(boss.angle) * 140 - boss.w / 2,
        ty = 45 + Math.sin(boss.angle * 2) * 20;
      boss.x += (tx - boss.x) * 0.05;
      boss.y += (ty - boss.y) * 0.05;
      if (boss.timer % 95 === 0 && boss.timer < 170) {
        game.sfx("caw");
        const dx = game.player.x + 17 - (boss.x + boss.w / 2),
          dy = game.player.y + 12 - (boss.y + boss.h / 2),
          a = Math.atan2(dy, dx);
        spawnProjectile(game, {
          x: boss.x + boss.w / 2,
          y: boss.y + boss.h / 2,
          vx: Math.cos(a) * 1.6,
          vy: Math.sin(a) * 1.6,
          w: 10,
          h: 5,
          kind: "feder",
          groundMode: "none",
          life: 260,
          rotation: a,
        });
      }
      if (boss.timer <= 0) {
        boss.mode = "warn";
        boss.timer = 55;
        game.sfx("caw");
        const px = game.player.x + 8;
        boss.targetX =
          px < game.viewWidth / 2 ? Math.min(game.viewWidth - boss.w - 6, px + 150) : Math.max(6, px - 150 - boss.w);
      }
    } else if (boss.mode === "warn") {
      if (boss.timer <= 0) {
        boss.mode = "swoop";
        const px = game.player.x + 8;
        if (Math.abs(boss.targetX + boss.w / 2 - px) < 110)
          boss.targetX = px < game.viewWidth / 2 ? game.viewWidth - boss.w - 6 : 6;
        /* landet nie bei der Gurke */ const dx = boss.targetX - boss.x,
          dy = 172 - boss.y,
          d = Math.hypot(dx, dy) || 1;
        boss.vx = (dx / d) * 2.8;
        boss.vy = (dy / d) * 2.8;
      }
    } else if (boss.mode === "swoop") {
      boss.x += boss.vx;
      boss.y += boss.vy;
      if (boss.y >= 172 || boss.x < -10 || boss.x > game.viewWidth - boss.w + 10) {
        boss.y = Math.min(172, boss.y);
        boss.x = Math.max(0, Math.min(game.viewWidth - boss.w, boss.x));
        boss.mode = "tired";
        boss.timer = 220 - fast * 20;
        shake(game, 3, 8);
      }
    } else if (boss.mode === "tired") {
      boss.y += (176 - boss.y) * 0.2;
      if (boss.timer <= 0) {
        boss.mode = "up";
        boss.timer = 60;
      }
    } else if (boss.mode === "up") {
      boss.y -= 2;
      if (boss.y < 50 || boss.timer <= 0) {
        boss.mode = "circle";
        boss.timer = 200;
      }
    }
  },
  weak: (game, boss) => boss.mode === "tired",
  soft: 1,
  /** @param {Game} game */
  hitBy(game, boss) {
    boss.mode = "up";
    boss.timer = 60;
    bossSay(boss, ["KRAAH!", "Meine Federn!", "Ich geb auf…"][boss.maxHp - boss.hp - 1] || "Kraah!");
  },
  draw: drawKraehe,
};

/**
 * @param {Game} game
 * @param {Boss} boss
 */
function drawKraehe(game, boss) {
  if (blink(game, boss)) return;
  game.ctx.save();
  deadFx(game, boss);
  const x = boss.x,
    y = boss.y,
    flap = Math.sin(game.frame * (boss.mode === "tired" ? 0.1 : 0.35)) > 0;
  if (boss.mode === "tired") {
    game.ctx.fillStyle = "#6b3e1f";
    game.ctx.fillRect(x + 18, y + 26, 12, 40);
    game.ctx.fillStyle = "#ff4f2a";
    game.ctx.fillRect(x + 16, y + 26, 16, 4);
  }
  if ((boss.mode === "warn" || boss.mode === "swoop") && boss.targetX !== undefined) {
    game.ctx.fillStyle = game.frame % 8 < 4 ? "rgba(255,79,42,.8)" : "rgba(255,230,0,.8)";
    game.ctx.beginPath();
    game.ctx.ellipse(boss.targetX + boss.w / 2, floorY - 2, 22, 4, 0, 0, 7);
    game.ctx.fill();
  }
  const warn = boss.mode === "warn" && game.frame % 4 < 2;
  game.ctx.fillStyle = warn ? "#ff4f2a" : "#2a1a40";
  game.ctx.beginPath();
  game.ctx.ellipse(x + 24, y + 16, 22, 12, 0, 0, 7);
  game.ctx.fill();
  game.ctx.beginPath();
  game.ctx.moveTo(x + 12, y + 12);
  game.ctx.lineTo(x + 26, flap ? y - 18 : y + 34);
  game.ctx.lineTo(x + 36, y + 12);
  game.ctx.fill();
  game.ctx.beginPath();
  game.ctx.arc(x + 6, y + 8, 9, 0, 7);
  game.ctx.fill();
  game.ctx.fillStyle = "#ffd23f";
  game.ctx.beginPath();
  game.ctx.moveTo(x - 2, y + 6);
  game.ctx.lineTo(x - 14, y + 10);
  game.ctx.lineTo(x - 2, y + 12);
  game.ctx.fill();
  game.ctx.fillStyle = "#fff";
  game.ctx.fillRect(x + 2, y + 4, 5, 5);
  game.ctx.fillStyle = "#ff4f2a";
  game.ctx.fillRect(x + 3, y + 5, 3, 3);
  game.ctx.fillStyle = "#1a0b2e";
  game.ctx.fillRect(x, y + 1, 8, 2);
  game.ctx.fillStyle = "#2a1a40";
  game.ctx.beginPath();
  game.ctx.moveTo(x + 44, y + 12);
  game.ctx.lineTo(x + 56, y + 6);
  game.ctx.lineTo(x + 54, y + 20);
  game.ctx.fill();
  if (boss.mode === "tired") {
    game.ctx.fillStyle = "#ffd23f";
    game.ctx.font = "11px 'Lilita One', sans-serif";
    game.ctx.textAlign = "center";
    game.ctx.fillText("▼ JETZT DRAUF! ▼", x + 24, y - 22 + Math.sin(game.frame * 0.2) * 2);
    game.ctx.textAlign = "left";
    game.ctx.fillStyle = "#7ef9ff";
    game.ctx.font = "10px sans-serif";
    game.ctx.fillText("z", x + 20, y - 4 - (game.frame % 30) / 4);
    game.ctx.fillText("Z", x + 30, y - 10 - (game.frame % 30) / 4);
  }
  game.ctx.restore();
}
