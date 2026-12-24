// @ts-check
// Boss Lebkuchen-Lord: Verhalten und Zeichnung
import { FLOOR } from "../constants.js";
import { die } from "../death.js";
import { shake } from "../fx.js";
import { say, proj, blink, deadFx } from "./common.js";

/** @type {BossType} */
export const lebkuchen = {
  name: "LEBKUCHEN-LORD",
  init: (S, o) => ({ x: 250, y: FLOOR - 46, w: 46, h: 46, jumpTimer: 0, knockback: 0 }),
  /** @param {Game} S */
  update(S, b) {
    const fast = b.maxHp - b.hp,
      spd = 0.65 + fast * 0.35;
    if (b.knockback) {
      b.x += b.knockback;
      b.knockback *= 0.9;
      if (Math.abs(b.knockback) < 0.3) b.knockback = 0;
    }
    if (b.onGround) {
      b.dir = S.player.x + 8 < b.x + b.w / 2 ? -1 : 1;
      if (b.crouch) {
        /* deutlich ansagen: in die Knie gehen und wackeln, dann springen */
        if (--b.crouch <= 0) {
          b.vy = -6.2 - fast * 0.25;
          b.onGround = false;
          const air = (2 * Math.abs(b.vy)) / 0.35,
            tx = S.player.x + 8 - b.dir * 60,
            want = (tx - (b.x + b.w / 2)) / air; /* landet ein Stück vor der Gurke, nicht auf ihr */
          b.jumpVx = b.dir > 0 ? Math.max(0, Math.min(spd * 1.3, want)) : Math.min(0, Math.max(-spd * 1.3, want));
        }
      } else {
        b.x += b.dir * spd;
        if (++b.jumpTimer > 150 - fast * 15) {
          b.jumpTimer = 0;
          b.crouch = 45;
          S.sfx("shake");
        }
      }
    } else {
      b.vy += 0.35;
      b.y += b.vy;
      b.x += b.jumpVx || 0;
      if (b.y >= FLOOR - b.h) {
        b.y = FLOOR - b.h;
        b.vy = 0;
        b.onGround = true;
        shake(S, 4, 10);
        S.sfx("land");
        /** @param {Game} S */
        proj(S, {
          x: b.x - 4,
          y: FLOOR - 12,
          vx: -2.6 - fast * 0.25,
          w: 12,
          h: 12,
          kind: "shock",
          groundMode: "none",
          life: 200,
        });
        /** @param {Game} S */
        proj(S, {
          x: b.x + b.w - 8,
          y: FLOOR - 12,
          vx: 2.6 + fast * 0.25,
          w: 12,
          h: 12,
          kind: "shock",
          groundMode: "none",
          life: 200,
        });
      }
    }
    b.x = Math.max(0, Math.min(S.viewWidth - b.w, b.x));
  },
  weak: (S) => true,
  /** @param {Game} S */
  hitBy(S, b) {
    b.knockback = (b.x + b.w / 2 > S.player.x + 8 ? 1 : -1) * 4;
    b.jumpTimer = -30;
    say(b, ["Mein Zuckerguss!", "Krümel-Alarm!", "Ich bröckle!"][b.maxHp - b.hp - 1] || "Grr!");
  },
  draw: drawLebkuchen,
};

/**
 * @param {Game} S
 * @param {Boss} b
 */
function drawLebkuchen(S, b) {
  if (blink(S, b)) return;
  S.ctx.save();
  deadFx(S, b);
  if (b.crouch) {
    const k = 1 - b.crouch / 45;
    S.ctx.translate(b.x + b.w / 2 + (S.frame % 4 < 2 ? 1 : -1), b.y + b.h);
    S.ctx.scale(1 + k * 0.15, 1 - k * 0.2);
    S.ctx.translate(-b.x - b.w / 2, -b.y - b.h);
    S.ctx.save();
    S.ctx.fillStyle = S.frame % 8 < 4 ? "#ff4f2a" : "#ffd23f";
    S.ctx.font = "bold 14px 'Lilita One', sans-serif";
    S.ctx.textAlign = "center";
    S.ctx.fillText("!", b.x + b.w / 2, b.y - 18);
    S.ctx.restore();
  }
  S.ctx.translate(b.x, b.y);
  S.ctx.scale(46 / 56, 46 / 56);
  const x = 0,
    y = 0;
  S.ctx.fillStyle = "#b5651d";
  S.ctx.beginPath();
  S.ctx.arc(x + 28, y + 14, 13, 0, 7);
  S.ctx.fill();
  S.ctx.fillRect(x + 12, y + 24, 32, 22);
  S.ctx.fillRect(x + 2, y + 26, 12, 9);
  S.ctx.fillRect(x + 42, y + 26, 12, 9);
  S.ctx.fillRect(x + 12, y + 44, 12, 12);
  S.ctx.fillRect(x + 32, y + 44, 12, 12);
  S.ctx.fillStyle = "#ffffff";
  S.ctx.fillRect(x + 21, y + 9, 5, 5);
  S.ctx.fillRect(x + 31, y + 9, 5, 5);
  S.ctx.fillRect(x + 4, y + 29, 8, 2);
  S.ctx.fillRect(x + 44, y + 29, 8, 2);
  S.ctx.fillRect(x + 12, y + 50, 12, 2);
  S.ctx.fillRect(x + 32, y + 50, 12, 2);
  /* böser Blick: rot glühende Pupillen, V-Brauen, Zackenmaul */
  S.ctx.fillStyle = S.frame % 40 < 20 ? "#ff1f1f" : "#ff5a2a";
  S.ctx.fillRect(x + 23 + b.dir, y + 10, 2, 3);
  S.ctx.fillRect(x + 32 + b.dir, y + 10, 2, 3);
  S.ctx.fillStyle = "#1a0b2e";
  S.ctx.beginPath();
  S.ctx.moveTo(x + 18, y + 5);
  S.ctx.lineTo(x + 28, y + 10);
  S.ctx.lineTo(x + 28, y + 7);
  S.ctx.lineTo(x + 19, y + 2);
  S.ctx.fill();
  S.ctx.beginPath();
  S.ctx.moveTo(x + 38, y + 5);
  S.ctx.lineTo(x + 28, y + 10);
  S.ctx.lineTo(x + 28, y + 7);
  S.ctx.lineTo(x + 37, y + 2);
  S.ctx.fill();
  S.ctx.fillRect(x + 20, y + 18, 16, 5);
  S.ctx.fillStyle = "#ffffff";
  for (let k = 0; k < 4; k++) {
    S.ctx.beginPath();
    S.ctx.moveTo(x + 21 + k * 4, y + 18);
    S.ctx.lineTo(x + 23 + k * 4, y + 21);
    S.ctx.lineTo(x + 25 + k * 4, y + 18);
    S.ctx.fill();
  }
  S.ctx.fillStyle = "#8a4a14";
  S.ctx.fillRect(x + 19, y + 16, 2, 2);
  S.ctx.fillRect(x + 35, y + 16, 2, 2);
  S.ctx.fillStyle = "#ff4f9a";
  [30, 37, 44].forEach((yy) => {
    S.ctx.beginPath();
    S.ctx.arc(x + 28, y + yy, 2.5, 0, 7);
    S.ctx.fill();
  });
  S.ctx.fillStyle = "#ffd23f";
  S.ctx.beginPath();
  S.ctx.moveTo(x + 16, y + 2);
  S.ctx.lineTo(x + 18, y - 10);
  S.ctx.lineTo(x + 23, y - 3);
  S.ctx.lineTo(x + 28, y - 12);
  S.ctx.lineTo(x + 33, y - 3);
  S.ctx.lineTo(x + 38, y - 10);
  S.ctx.lineTo(x + 40, y + 2);
  S.ctx.fill();
  S.ctx.restore();
}
