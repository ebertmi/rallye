// @ts-check
// Boss Sägeblatt: Verhalten und Zeichnung
import { FLOOR } from "../constants.js";
import { emit, shake } from "../fx.js";
import { say, proj, blink, deadFx } from "./common.js";

/** @type {BossType} */
export const saege = {
  name: "SÄGE-BOT 3000",
  init: (S, o) => ({ x: 320, y: FLOOR - 30, w: 40, h: 30, mode: "aim", timer: 40, facing: -1 }),
  /** @param {Game} S */
  update(S, b) {
    const fast = b.maxHp - b.hp;
    b.timer--;
    if (b.mode === "aim") {
      b.facing = S.player.x + 8 < b.x + b.w / 2 ? -1 : 1;
      if (b.timer % 8 === 0) S.sfx("saw");
      if (b.timer % 4 === 0) emit(S, b.x + b.w / 2, b.y, 2, ["#ffd23f", "#fff"], 2, 0.1, 12);
      if (fast >= 1 && b.timer === 20)
        [-1.6, 1.6].forEach((v) =>
          /** @param {Game} S */
          proj(S, {
            x: b.x + b.w / 2,
            y: b.y - 4,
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
      if (b.timer <= 0) {
        b.mode = "charge";
        b.vx = b.facing * (3.2 + fast * 0.6);
      }
    } else if (b.mode === "charge") {
      b.x += b.vx;
      if (S.frame % 6 === 0) S.sfx("saw");
      emit(S, b.x + (b.vx > 0 ? 0 : b.w), FLOOR - 2, 1, ["#ffd23f", "#ff9a3c"], 1.5, 0.1, 10);
      if (b.x <= 4 || b.x >= S.viewWidth - b.w - 4) {
        b.x = Math.max(4, Math.min(S.viewWidth - b.w - 4, b.x));
        b.mode = "dizzy";
        b.timer = 110 - fast * 15;
        shake(S, 5, 12);
        S.sfx("clang");
        emit(S, b.x + b.w / 2, b.y + 10, 14, ["#ffd23f", "#ffffff", "#cfd6e6"], 3, 0.15, 25);
      }
    } else if (b.mode === "dizzy") {
      if (b.timer <= 0) {
        b.mode = "aim";
        b.timer = 50 - fast * 8;
      }
    }
  },
  weak: (S, b) => b.mode === "dizzy",
  spiky: (S, b) => b.mode !== "dizzy",
  soft: 1,
  /** @param {Game} S */
  hitBy(S, b) {
    b.mode = "aim";
    b.timer = 60;
    say(b, ["Kurzschluss!", "Bzzzt!", "Fehler 404!"][b.maxHp - b.hp - 1] || "Bzzt!");
  },
  draw: drawSaege,
};

/**
 * @param {Game} S
 * @param {Boss} b
 */
function drawSaege(S, b) {
  if (blink(S, b)) return;
  S.ctx.save();
  deadFx(S, b);
  const x = b.x,
    y = b.y;
  if (b.mode !== "dizzy") {
    S.ctx.save();
    S.ctx.translate(x + b.w / 2, y - 2);
    S.ctx.rotate(S.frame * (b.mode === "charge" ? 0.6 : 0.3));
    S.ctx.fillStyle = "#cfd6e6";
    S.ctx.beginPath();
    for (let k = 0; k < 16; k++) {
      const a = (k * Math.PI) / 8,
        rr = k % 2 ? 9 : 13;
      S.ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    S.ctx.fill();
    S.ctx.fillStyle = "#6b6f80";
    S.ctx.beginPath();
    S.ctx.arc(0, 0, 4, 0, 7);
    S.ctx.fill();
    S.ctx.restore();
  }
  S.ctx.fillStyle = "#6b6f80";
  S.ctx.fillRect(x, y + 4, b.w, 20);
  S.ctx.fillStyle = "#9aa3b8";
  S.ctx.fillRect(x + 2, y + 6, b.w - 4, 4);
  S.ctx.fillStyle =
    b.mode === "aim" ? (S.frame % 8 < 4 ? "#ff4f2a" : "#ffd23f") : b.mode === "dizzy" ? "#7ef9ff" : "#ff4f2a";
  S.ctx.fillRect(x + (b.facing < 0 ? 4 : b.w - 16), y + 12, 12, 5);
  S.ctx.fillStyle = "#1a0b2e";
  for (let k = 0; k < 4; k++) {
    S.ctx.beginPath();
    S.ctx.arc(x + 6 + k * 9.5, y + 26, 4, 0, 7);
    S.ctx.fill();
  }
  if (b.mode === "dizzy") {
    for (let k = 0; k < 3; k++) {
      const a = S.frame * 0.12 + k * 2.1;
      S.ctx.fillStyle = "#ffd23f";
      S.ctx.font = "10px sans-serif";
      S.ctx.fillText("★", x + b.w / 2 + Math.cos(a) * 16 - 4, y - 6 + Math.sin(a) * 4);
    }
  }
  S.ctx.restore();
}
