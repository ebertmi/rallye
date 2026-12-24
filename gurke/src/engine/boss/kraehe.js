// @ts-check
// Boss Krähe: Verhalten und Zeichnung
import { FLOOR } from "../constants.js";
import { shake } from "../fx.js";
import { say, proj, blink, deadFx } from "./common.js";

/** @type {BossType} */
export const kraehe = {
  name: "RIESEN-KRÄHE",
  init: (S, o) => ({ x: 280, y: 50, w: 48, h: 30, st: "circle", t: 200, a: 0, tx: 0, ty: 0 }),
  /** @param {Game} S */
  upd(S, b) {
    const fast = b.max - b.hp;
    b.t--;
    b.a += 0.022;
    /* Deutlich entschärft: einzelne langsame Federn, lange Warnung, langsamer Sturzflug, der immer unten endet, lange Pause */
    if (b.st === "circle") {
      const tx = 200 + Math.cos(b.a) * 140 - b.w / 2,
        ty = 45 + Math.sin(b.a * 2) * 20;
      b.x += (tx - b.x) * 0.05;
      b.y += (ty - b.y) * 0.05;
      if (b.t % 95 === 0 && b.t < 170) {
        S.sfx("caw");
        const dx = S.P.x + 17 - (b.x + b.w / 2),
          dy = S.P.y + 12 - (b.y + b.h / 2),
          a = Math.atan2(dy, dx);
        /** @param {Game} S */
        proj(S, {
          x: b.x + b.w / 2,
          y: b.y + b.h / 2,
          vx: Math.cos(a) * 1.6,
          vy: Math.sin(a) * 1.6,
          w: 10,
          h: 5,
          kind: "feder",
          gnd: "none",
          life: 260,
          rot: a,
        });
      }
      if (b.t <= 0) {
        b.st = "warn";
        b.t = 55;
        S.sfx("caw");
        const px = S.P.x + 8;
        b.tx = px < S.VW / 2 ? Math.min(S.VW - b.w - 6, px + 150) : Math.max(6, px - 150 - b.w);
      }
    } else if (b.st === "warn") {
      if (b.t <= 0) {
        b.st = "swoop";
        const px = S.P.x + 8;
        if (Math.abs(b.tx + b.w / 2 - px) < 110) b.tx = px < S.VW / 2 ? S.VW - b.w - 6 : 6;
        /* landet nie bei der Gurke */ const dx = b.tx - b.x,
          dy = 172 - b.y,
          d = Math.hypot(dx, dy) || 1;
        b.vx = (dx / d) * 2.8;
        b.vy = (dy / d) * 2.8;
      }
    } else if (b.st === "swoop") {
      b.x += b.vx;
      b.y += b.vy;
      if (b.y >= 172 || b.x < -10 || b.x > S.VW - b.w + 10) {
        b.y = Math.min(172, b.y);
        b.x = Math.max(0, Math.min(S.VW - b.w, b.x));
        b.st = "tired";
        b.t = 220 - fast * 20;
        shake(S, 3, 8);
      }
    } else if (b.st === "tired") {
      b.y += (176 - b.y) * 0.2;
      if (b.t <= 0) {
        b.st = "up";
        b.t = 60;
      }
    } else if (b.st === "up") {
      b.y -= 2;
      if (b.y < 50 || b.t <= 0) {
        b.st = "circle";
        b.t = 200;
      }
    }
  },
  weak: (S, b) => b.st === "tired",
  soft: 1,
  /** @param {Game} S */
  hitBy(S, b) {
    b.st = "up";
    b.t = 60;
    say(b, ["KRAAH!", "Meine Federn!", "Ich geb auf…"][b.max - b.hp - 1] || "Kraah!");
  },
  draw: drawKraehe,
};

/**
 * @param {Game} S
 * @param {Boss} b
 */
function drawKraehe(S, b) {
  if (blink(S, b)) return;
  S.cx.save();
  deadFx(S, b);
  const x = b.x,
    y = b.y,
    flap = Math.sin(S.fr * (b.st === "tired" ? 0.1 : 0.35)) > 0;
  if (b.st === "tired") {
    S.cx.fillStyle = "#6b3e1f";
    S.cx.fillRect(x + 18, y + 26, 12, 40);
    S.cx.fillStyle = "#ff4f2a";
    S.cx.fillRect(x + 16, y + 26, 16, 4);
  }
  if ((b.st === "warn" || b.st === "swoop") && b.tx !== undefined) {
    S.cx.fillStyle = S.fr % 8 < 4 ? "rgba(255,79,42,.8)" : "rgba(255,230,0,.8)";
    S.cx.beginPath();
    S.cx.ellipse(b.tx + b.w / 2, FLOOR - 2, 22, 4, 0, 0, 7);
    S.cx.fill();
  }
  const warn = b.st === "warn" && S.fr % 4 < 2;
  S.cx.fillStyle = warn ? "#ff4f2a" : "#2a1a40";
  S.cx.beginPath();
  S.cx.ellipse(x + 24, y + 16, 22, 12, 0, 0, 7);
  S.cx.fill();
  S.cx.beginPath();
  S.cx.moveTo(x + 12, y + 12);
  S.cx.lineTo(x + 26, flap ? y - 18 : y + 34);
  S.cx.lineTo(x + 36, y + 12);
  S.cx.fill();
  S.cx.beginPath();
  S.cx.arc(x + 6, y + 8, 9, 0, 7);
  S.cx.fill();
  S.cx.fillStyle = "#ffd23f";
  S.cx.beginPath();
  S.cx.moveTo(x - 2, y + 6);
  S.cx.lineTo(x - 14, y + 10);
  S.cx.lineTo(x - 2, y + 12);
  S.cx.fill();
  S.cx.fillStyle = "#fff";
  S.cx.fillRect(x + 2, y + 4, 5, 5);
  S.cx.fillStyle = "#ff4f2a";
  S.cx.fillRect(x + 3, y + 5, 3, 3);
  S.cx.fillStyle = "#1a0b2e";
  S.cx.fillRect(x, y + 1, 8, 2);
  S.cx.fillStyle = "#2a1a40";
  S.cx.beginPath();
  S.cx.moveTo(x + 44, y + 12);
  S.cx.lineTo(x + 56, y + 6);
  S.cx.lineTo(x + 54, y + 20);
  S.cx.fill();
  if (b.st === "tired") {
    S.cx.fillStyle = "#ffd23f";
    S.cx.font = "11px 'Lilita One', sans-serif";
    S.cx.textAlign = "center";
    S.cx.fillText("▼ JETZT DRAUF! ▼", x + 24, y - 22 + Math.sin(S.fr * 0.2) * 2);
    S.cx.textAlign = "left";
    S.cx.fillStyle = "#7ef9ff";
    S.cx.font = "10px sans-serif";
    S.cx.fillText("z", x + 20, y - 4 - (S.fr % 30) / 4);
    S.cx.fillText("Z", x + 30, y - 10 - (S.fr % 30) / 4);
  }
  S.cx.restore();
}
