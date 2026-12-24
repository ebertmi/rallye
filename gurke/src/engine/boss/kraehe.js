// @ts-check
// Boss Krähe: Verhalten und Zeichnung
import { FLOOR } from "../constants.js";
import { shake } from "../fx.js";
import { say, proj, blink, deadFx } from "./common.js";

/** @type {BossType} */
export const kraehe = {
  name: "RIESEN-KRÄHE",
  init: (S, o) => ({ x: 280, y: 50, w: 48, h: 30, mode: "circle", timer: 200, angle: 0, targetX: 0, ty: 0 }),
  /** @param {Game} S */
  update(S, b) {
    const fast = b.maxHp - b.hp;
    b.timer--;
    b.angle += 0.022;
    /* Deutlich entschärft: einzelne langsame Federn, lange Warnung, langsamer Sturzflug, der immer unten endet, lange Pause */
    if (b.mode === "circle") {
      const tx = 200 + Math.cos(b.angle) * 140 - b.w / 2,
        ty = 45 + Math.sin(b.angle * 2) * 20;
      b.x += (tx - b.x) * 0.05;
      b.y += (ty - b.y) * 0.05;
      if (b.timer % 95 === 0 && b.timer < 170) {
        S.sfx("caw");
        const dx = S.player.x + 17 - (b.x + b.w / 2),
          dy = S.player.y + 12 - (b.y + b.h / 2),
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
          groundMode: "none",
          life: 260,
          rotation: a,
        });
      }
      if (b.timer <= 0) {
        b.mode = "warn";
        b.timer = 55;
        S.sfx("caw");
        const px = S.player.x + 8;
        b.targetX = px < S.viewWidth / 2 ? Math.min(S.viewWidth - b.w - 6, px + 150) : Math.max(6, px - 150 - b.w);
      }
    } else if (b.mode === "warn") {
      if (b.timer <= 0) {
        b.mode = "swoop";
        const px = S.player.x + 8;
        if (Math.abs(b.targetX + b.w / 2 - px) < 110) b.targetX = px < S.viewWidth / 2 ? S.viewWidth - b.w - 6 : 6;
        /* landet nie bei der Gurke */ const dx = b.targetX - b.x,
          dy = 172 - b.y,
          d = Math.hypot(dx, dy) || 1;
        b.vx = (dx / d) * 2.8;
        b.vy = (dy / d) * 2.8;
      }
    } else if (b.mode === "swoop") {
      b.x += b.vx;
      b.y += b.vy;
      if (b.y >= 172 || b.x < -10 || b.x > S.viewWidth - b.w + 10) {
        b.y = Math.min(172, b.y);
        b.x = Math.max(0, Math.min(S.viewWidth - b.w, b.x));
        b.mode = "tired";
        b.timer = 220 - fast * 20;
        shake(S, 3, 8);
      }
    } else if (b.mode === "tired") {
      b.y += (176 - b.y) * 0.2;
      if (b.timer <= 0) {
        b.mode = "up";
        b.timer = 60;
      }
    } else if (b.mode === "up") {
      b.y -= 2;
      if (b.y < 50 || b.timer <= 0) {
        b.mode = "circle";
        b.timer = 200;
      }
    }
  },
  weak: (S, b) => b.mode === "tired",
  soft: 1,
  /** @param {Game} S */
  hitBy(S, b) {
    b.mode = "up";
    b.timer = 60;
    say(b, ["KRAAH!", "Meine Federn!", "Ich geb auf…"][b.maxHp - b.hp - 1] || "Kraah!");
  },
  draw: drawKraehe,
};

/**
 * @param {Game} S
 * @param {Boss} b
 */
function drawKraehe(S, b) {
  if (blink(S, b)) return;
  S.ctx.save();
  deadFx(S, b);
  const x = b.x,
    y = b.y,
    flap = Math.sin(S.frame * (b.mode === "tired" ? 0.1 : 0.35)) > 0;
  if (b.mode === "tired") {
    S.ctx.fillStyle = "#6b3e1f";
    S.ctx.fillRect(x + 18, y + 26, 12, 40);
    S.ctx.fillStyle = "#ff4f2a";
    S.ctx.fillRect(x + 16, y + 26, 16, 4);
  }
  if ((b.mode === "warn" || b.mode === "swoop") && b.targetX !== undefined) {
    S.ctx.fillStyle = S.frame % 8 < 4 ? "rgba(255,79,42,.8)" : "rgba(255,230,0,.8)";
    S.ctx.beginPath();
    S.ctx.ellipse(b.targetX + b.w / 2, FLOOR - 2, 22, 4, 0, 0, 7);
    S.ctx.fill();
  }
  const warn = b.mode === "warn" && S.frame % 4 < 2;
  S.ctx.fillStyle = warn ? "#ff4f2a" : "#2a1a40";
  S.ctx.beginPath();
  S.ctx.ellipse(x + 24, y + 16, 22, 12, 0, 0, 7);
  S.ctx.fill();
  S.ctx.beginPath();
  S.ctx.moveTo(x + 12, y + 12);
  S.ctx.lineTo(x + 26, flap ? y - 18 : y + 34);
  S.ctx.lineTo(x + 36, y + 12);
  S.ctx.fill();
  S.ctx.beginPath();
  S.ctx.arc(x + 6, y + 8, 9, 0, 7);
  S.ctx.fill();
  S.ctx.fillStyle = "#ffd23f";
  S.ctx.beginPath();
  S.ctx.moveTo(x - 2, y + 6);
  S.ctx.lineTo(x - 14, y + 10);
  S.ctx.lineTo(x - 2, y + 12);
  S.ctx.fill();
  S.ctx.fillStyle = "#fff";
  S.ctx.fillRect(x + 2, y + 4, 5, 5);
  S.ctx.fillStyle = "#ff4f2a";
  S.ctx.fillRect(x + 3, y + 5, 3, 3);
  S.ctx.fillStyle = "#1a0b2e";
  S.ctx.fillRect(x, y + 1, 8, 2);
  S.ctx.fillStyle = "#2a1a40";
  S.ctx.beginPath();
  S.ctx.moveTo(x + 44, y + 12);
  S.ctx.lineTo(x + 56, y + 6);
  S.ctx.lineTo(x + 54, y + 20);
  S.ctx.fill();
  if (b.mode === "tired") {
    S.ctx.fillStyle = "#ffd23f";
    S.ctx.font = "11px 'Lilita One', sans-serif";
    S.ctx.textAlign = "center";
    S.ctx.fillText("▼ JETZT DRAUF! ▼", x + 24, y - 22 + Math.sin(S.frame * 0.2) * 2);
    S.ctx.textAlign = "left";
    S.ctx.fillStyle = "#7ef9ff";
    S.ctx.font = "10px sans-serif";
    S.ctx.fillText("z", x + 20, y - 4 - (S.frame % 30) / 4);
    S.ctx.fillText("Z", x + 30, y - 10 - (S.frame % 30) / 4);
  }
  S.ctx.restore();
}
