// @ts-check
// Boss Lebkuchen-Lord: Verhalten und Zeichnung
import { FLOOR } from "../constants.js";
import { die } from "../death.js";
import { shake } from "../fx.js";
import { say, proj, blink, deadFx } from "./common.js";

/** @type {BossType} */
export const lebkuchen = {
  name: "LEBKUCHEN-LORD",
  init: (S, o) => ({ x: 250, y: FLOOR - 46, w: 46, h: 46, jt: 0, kb: 0 }),
  /** @param {Game} S */
  upd(S, b) {
    const fast = b.max - b.hp,
      spd = 0.65 + fast * 0.35;
    if (b.kb) {
      b.x += b.kb;
      b.kb *= 0.9;
      if (Math.abs(b.kb) < 0.3) b.kb = 0;
    }
    if (b.ground) {
      b.dir = S.P.x + 8 < b.x + b.w / 2 ? -1 : 1;
      if (b.crouch) {
        /* deutlich ansagen: in die Knie gehen und wackeln, dann springen */
        if (--b.crouch <= 0) {
          b.vy = -6.2 - fast * 0.25;
          b.ground = false;
          const air = (2 * Math.abs(b.vy)) / 0.35,
            tx = S.P.x + 8 - b.dir * 60,
            want = (tx - (b.x + b.w / 2)) / air; /* landet ein Stück vor der Gurke, nicht auf ihr */
          b.jvx = b.dir > 0 ? Math.max(0, Math.min(spd * 1.3, want)) : Math.min(0, Math.max(-spd * 1.3, want));
        }
      } else {
        b.x += b.dir * spd;
        if (++b.jt > 150 - fast * 15) {
          b.jt = 0;
          b.crouch = 45;
          S.sfx("shake");
        }
      }
    } else {
      b.vy += 0.35;
      b.y += b.vy;
      b.x += b.jvx || 0;
      if (b.y >= FLOOR - b.h) {
        b.y = FLOOR - b.h;
        b.vy = 0;
        b.ground = true;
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
          gnd: "none",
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
          gnd: "none",
          life: 200,
        });
      }
    }
    b.x = Math.max(0, Math.min(S.VW - b.w, b.x));
  },
  weak: (S) => true,
  /** @param {Game} S */
  hitBy(S, b) {
    b.kb = (b.x + b.w / 2 > S.P.x + 8 ? 1 : -1) * 4;
    b.jt = -30;
    say(b, ["Mein Zuckerguss!", "Krümel-Alarm!", "Ich bröckle!"][b.max - b.hp - 1] || "Grr!");
  },
  draw: drawLebkuchen,
};

/**
 * @param {Game} S
 * @param {Boss} b
 */
function drawLebkuchen(S, b) {
  if (blink(S, b)) return;
  S.cx.save();
  deadFx(S, b);
  if (b.crouch) {
    const k = 1 - b.crouch / 45;
    S.cx.translate(b.x + b.w / 2 + (S.fr % 4 < 2 ? 1 : -1), b.y + b.h);
    S.cx.scale(1 + k * 0.15, 1 - k * 0.2);
    S.cx.translate(-b.x - b.w / 2, -b.y - b.h);
    S.cx.save();
    S.cx.fillStyle = S.fr % 8 < 4 ? "#ff4f2a" : "#ffd23f";
    S.cx.font = "bold 14px 'Lilita One', sans-serif";
    S.cx.textAlign = "center";
    S.cx.fillText("!", b.x + b.w / 2, b.y - 18);
    S.cx.restore();
  }
  S.cx.translate(b.x, b.y);
  S.cx.scale(46 / 56, 46 / 56);
  const x = 0,
    y = 0;
  S.cx.fillStyle = "#b5651d";
  S.cx.beginPath();
  S.cx.arc(x + 28, y + 14, 13, 0, 7);
  S.cx.fill();
  S.cx.fillRect(x + 12, y + 24, 32, 22);
  S.cx.fillRect(x + 2, y + 26, 12, 9);
  S.cx.fillRect(x + 42, y + 26, 12, 9);
  S.cx.fillRect(x + 12, y + 44, 12, 12);
  S.cx.fillRect(x + 32, y + 44, 12, 12);
  S.cx.fillStyle = "#ffffff";
  S.cx.fillRect(x + 21, y + 9, 5, 5);
  S.cx.fillRect(x + 31, y + 9, 5, 5);
  S.cx.fillRect(x + 4, y + 29, 8, 2);
  S.cx.fillRect(x + 44, y + 29, 8, 2);
  S.cx.fillRect(x + 12, y + 50, 12, 2);
  S.cx.fillRect(x + 32, y + 50, 12, 2);
  /* böser Blick: rot glühende Pupillen, V-Brauen, Zackenmaul */
  S.cx.fillStyle = S.fr % 40 < 20 ? "#ff1f1f" : "#ff5a2a";
  S.cx.fillRect(x + 23 + b.dir, y + 10, 2, 3);
  S.cx.fillRect(x + 32 + b.dir, y + 10, 2, 3);
  S.cx.fillStyle = "#1a0b2e";
  S.cx.beginPath();
  S.cx.moveTo(x + 18, y + 5);
  S.cx.lineTo(x + 28, y + 10);
  S.cx.lineTo(x + 28, y + 7);
  S.cx.lineTo(x + 19, y + 2);
  S.cx.fill();
  S.cx.beginPath();
  S.cx.moveTo(x + 38, y + 5);
  S.cx.lineTo(x + 28, y + 10);
  S.cx.lineTo(x + 28, y + 7);
  S.cx.lineTo(x + 37, y + 2);
  S.cx.fill();
  S.cx.fillRect(x + 20, y + 18, 16, 5);
  S.cx.fillStyle = "#ffffff";
  for (let k = 0; k < 4; k++) {
    S.cx.beginPath();
    S.cx.moveTo(x + 21 + k * 4, y + 18);
    S.cx.lineTo(x + 23 + k * 4, y + 21);
    S.cx.lineTo(x + 25 + k * 4, y + 18);
    S.cx.fill();
  }
  S.cx.fillStyle = "#8a4a14";
  S.cx.fillRect(x + 19, y + 16, 2, 2);
  S.cx.fillRect(x + 35, y + 16, 2, 2);
  S.cx.fillStyle = "#ff4f9a";
  [30, 37, 44].forEach((yy) => {
    S.cx.beginPath();
    S.cx.arc(x + 28, y + yy, 2.5, 0, 7);
    S.cx.fill();
  });
  S.cx.fillStyle = "#ffd23f";
  S.cx.beginPath();
  S.cx.moveTo(x + 16, y + 2);
  S.cx.lineTo(x + 18, y - 10);
  S.cx.lineTo(x + 23, y - 3);
  S.cx.lineTo(x + 28, y - 12);
  S.cx.lineTo(x + 33, y - 3);
  S.cx.lineTo(x + 38, y - 10);
  S.cx.lineTo(x + 40, y + 2);
  S.cx.fill();
  S.cx.restore();
}
