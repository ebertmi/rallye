// @ts-check
// Boss Sägeblatt: Verhalten und Zeichnung
import { FLOOR } from "../constants.js";
import { emit, shake } from "../fx.js";
import { say, proj, blink, deadFx } from "./common.js";

/** @type {BossType} */
export const saege = {
  name: "SÄGE-BOT 3000",
  init: (S, o) => ({ x: 320, y: FLOOR - 30, w: 40, h: 30, st: "aim", t: 40, face: -1 }),
  /** @param {Game} S */
  upd(S, b) {
    const fast = b.max - b.hp;
    b.t--;
    if (b.st === "aim") {
      b.face = S.P.x + 8 < b.x + b.w / 2 ? -1 : 1;
      if (b.t % 8 === 0) S.sfx("saw");
      if (b.t % 4 === 0) emit(S, b.x + b.w / 2, b.y, 2, ["#ffd23f", "#fff"], 2, 0.1, 12);
      if (fast >= 1 && b.t === 20)
        [-1.6, 1.6].forEach((v) =>
          /** @param {Game} S */
          proj(S, {
            x: b.x + b.w / 2,
            y: b.y - 4,
            vx: v,
            vy: -5,
            g: 0.25,
            w: 8,
            h: 8,
            kind: "funke",
            gnd: "bounce",
            life: 150,
          }),
        );
      if (b.t <= 0) {
        b.st = "charge";
        b.vx = b.face * (3.2 + fast * 0.6);
      }
    } else if (b.st === "charge") {
      b.x += b.vx;
      if (S.fr % 6 === 0) S.sfx("saw");
      emit(S, b.x + (b.vx > 0 ? 0 : b.w), FLOOR - 2, 1, ["#ffd23f", "#ff9a3c"], 1.5, 0.1, 10);
      if (b.x <= 4 || b.x >= S.VW - b.w - 4) {
        b.x = Math.max(4, Math.min(S.VW - b.w - 4, b.x));
        b.st = "dizzy";
        b.t = 110 - fast * 15;
        shake(S, 5, 12);
        S.sfx("clang");
        emit(S, b.x + b.w / 2, b.y + 10, 14, ["#ffd23f", "#ffffff", "#cfd6e6"], 3, 0.15, 25);
      }
    } else if (b.st === "dizzy") {
      if (b.t <= 0) {
        b.st = "aim";
        b.t = 50 - fast * 8;
      }
    }
  },
  weak: (S, b) => b.st === "dizzy",
  spiky: (S, b) => b.st !== "dizzy",
  soft: 1,
  /** @param {Game} S */
  hitBy(S, b) {
    b.st = "aim";
    b.t = 60;
    say(b, ["Kurzschluss!", "Bzzzt!", "Fehler 404!"][b.max - b.hp - 1] || "Bzzt!");
  },
  draw: drawSaege,
};

/**
 * @param {Game} S
 * @param {Boss} b
 */
function drawSaege(S, b) {
  if (blink(S, b)) return;
  S.cx.save();
  deadFx(S, b);
  const x = b.x,
    y = b.y;
  if (b.st !== "dizzy") {
    S.cx.save();
    S.cx.translate(x + b.w / 2, y - 2);
    S.cx.rotate(S.fr * (b.st === "charge" ? 0.6 : 0.3));
    S.cx.fillStyle = "#cfd6e6";
    S.cx.beginPath();
    for (let k = 0; k < 16; k++) {
      const a = (k * Math.PI) / 8,
        rr = k % 2 ? 9 : 13;
      S.cx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    S.cx.fill();
    S.cx.fillStyle = "#6b6f80";
    S.cx.beginPath();
    S.cx.arc(0, 0, 4, 0, 7);
    S.cx.fill();
    S.cx.restore();
  }
  S.cx.fillStyle = "#6b6f80";
  S.cx.fillRect(x, y + 4, b.w, 20);
  S.cx.fillStyle = "#9aa3b8";
  S.cx.fillRect(x + 2, y + 6, b.w - 4, 4);
  S.cx.fillStyle = b.st === "aim" ? (S.fr % 8 < 4 ? "#ff4f2a" : "#ffd23f") : b.st === "dizzy" ? "#7ef9ff" : "#ff4f2a";
  S.cx.fillRect(x + (b.face < 0 ? 4 : b.w - 16), y + 12, 12, 5);
  S.cx.fillStyle = "#1a0b2e";
  for (let k = 0; k < 4; k++) {
    S.cx.beginPath();
    S.cx.arc(x + 6 + k * 9.5, y + 26, 4, 0, 7);
    S.cx.fill();
  }
  if (b.st === "dizzy") {
    for (let k = 0; k < 3; k++) {
      const a = S.fr * 0.12 + k * 2.1;
      S.cx.fillStyle = "#ffd23f";
      S.cx.font = "10px sans-serif";
      S.cx.fillText("★", x + b.w / 2 + Math.cos(a) * 16 - 4, y - 6 + Math.sin(a) * 4);
    }
  }
  S.cx.restore();
}
