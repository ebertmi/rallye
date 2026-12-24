// @ts-check
// Boss Sägeblatt: Verhalten und Zeichnung
import { floorY } from "../constants.js";
import { emit, shake } from "../fx.js";
import { bossSay, spawnProjectile, blink, deadFx } from "./common.js";

/** @type {BossType} */
export const saege = {
  name: "SÄGE-BOT 3000",
  init: (game, o) => ({ x: 320, y: floorY - 30, w: 40, h: 30, mode: "aim", timer: 40, facing: -1 }),
  /** @param {Game} game */
  update(game, boss) {
    const fast = boss.maxHp - boss.hp;
    boss.timer--;
    if (boss.mode === "aim") {
      boss.facing = game.player.x + 8 < boss.x + boss.w / 2 ? -1 : 1;
      if (boss.timer % 8 === 0) game.sfx("saw");
      if (boss.timer % 4 === 0) emit(game, boss.x + boss.w / 2, boss.y, 2, ["#ffd23f", "#fff"], 2, 0.1, 12);
      if (fast >= 1 && boss.timer === 20)
        [-1.6, 1.6].forEach((v) =>
          spawnProjectile(game, {
            x: boss.x + boss.w / 2,
            y: boss.y - 4,
            vx: v,
            vy: -5,
            gravity: 0.25,
            w: 8,
            h: 8,
            kind: "funke",
            groundMode: "bounce",
            life: 150,
          }),
        );
      if (boss.timer <= 0) {
        boss.mode = "charge";
        boss.vx = boss.facing * (3.2 + fast * 0.6);
      }
    } else if (boss.mode === "charge") {
      boss.x += boss.vx;
      if (game.frame % 6 === 0) game.sfx("saw");
      emit(game, boss.x + (boss.vx > 0 ? 0 : boss.w), floorY - 2, 1, ["#ffd23f", "#ff9a3c"], 1.5, 0.1, 10);
      if (boss.x <= 4 || boss.x >= game.viewWidth - boss.w - 4) {
        boss.x = Math.max(4, Math.min(game.viewWidth - boss.w - 4, boss.x));
        boss.mode = "dizzy";
        boss.timer = 110 - fast * 15;
        shake(game, 5, 12);
        game.sfx("clang");
        emit(game, boss.x + boss.w / 2, boss.y + 10, 14, ["#ffd23f", "#ffffff", "#cfd6e6"], 3, 0.15, 25);
      }
    } else if (boss.mode === "dizzy") {
      if (boss.timer <= 0) {
        boss.mode = "aim";
        boss.timer = 50 - fast * 8;
      }
    }
  },
  weak: (game, boss) => boss.mode === "dizzy",
  spiky: (game, boss) => boss.mode !== "dizzy",
  soft: 1,
  /** @param {Game} game */
  hitBy(game, boss) {
    boss.mode = "aim";
    boss.timer = 60;
    bossSay(boss, ["Kurzschluss!", "Bzzzt!", "Fehler 404!"][boss.maxHp - boss.hp - 1] || "Bzzt!");
  },
  draw: drawSaege,
};

/**
 * @param {Game} game
 * @param {Boss} boss
 */
function drawSaege(game, boss) {
  if (blink(game, boss)) return;
  game.ctx.save();
  deadFx(game, boss);
  const x = boss.x,
    y = boss.y;
  if (boss.mode !== "dizzy") {
    game.ctx.save();
    game.ctx.translate(x + boss.w / 2, y - 2);
    game.ctx.rotate(game.frame * (boss.mode === "charge" ? 0.6 : 0.3));
    game.ctx.fillStyle = "#cfd6e6";
    game.ctx.beginPath();
    for (let k = 0; k < 16; k++) {
      const a = (k * Math.PI) / 8,
        rr = k % 2 ? 9 : 13;
      game.ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    game.ctx.fill();
    game.ctx.fillStyle = "#6b6f80";
    game.ctx.beginPath();
    game.ctx.arc(0, 0, 4, 0, 7);
    game.ctx.fill();
    game.ctx.restore();
  }
  game.ctx.fillStyle = "#6b6f80";
  game.ctx.fillRect(x, y + 4, boss.w, 20);
  game.ctx.fillStyle = "#9aa3b8";
  game.ctx.fillRect(x + 2, y + 6, boss.w - 4, 4);
  game.ctx.fillStyle =
    boss.mode === "aim" ? (game.frame % 8 < 4 ? "#ff4f2a" : "#ffd23f") : boss.mode === "dizzy" ? "#7ef9ff" : "#ff4f2a";
  game.ctx.fillRect(x + (boss.facing < 0 ? 4 : boss.w - 16), y + 12, 12, 5);
  game.ctx.fillStyle = "#1a0b2e";
  for (let k = 0; k < 4; k++) {
    game.ctx.beginPath();
    game.ctx.arc(x + 6 + k * 9.5, y + 26, 4, 0, 7);
    game.ctx.fill();
  }
  if (boss.mode === "dizzy") {
    for (let k = 0; k < 3; k++) {
      const a = game.frame * 0.12 + k * 2.1;
      game.ctx.fillStyle = "#ffd23f";
      game.ctx.font = "10px sans-serif";
      game.ctx.fillText("★", x + boss.w / 2 + Math.cos(a) * 16 - 4, y - 6 + Math.sin(a) * 4);
    }
  }
  game.ctx.restore();
}
