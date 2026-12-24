// @ts-check
// Boss Mixer: Verhalten und Zeichnung
import { FLOOR } from "../constants.js";
import { die } from "../death.js";
import { shake } from "../fx.js";
import { say, proj, blink, deadFx } from "./common.js";

/** @type {BossType} */
export const mixer = {
  name: "MIXER-MAX",
  init: (S, o) => ({ x: 300, y: FLOOR - 60, w: 46, h: 60, jt: 0, st: "walk", t: 200, spin: 0 }),
  /** @param {Game} S */
  upd(S, b) {
    const fast = b.max - b.hp;
    b.t--;
    b.spin += b.st === "suck" ? 0.6 : 0.15;
    if (b.st === "walk") {
      S.wind = 0;
      if (b.ground) {
        b.dir = S.player.x + 8 < b.x + b.w / 2 ? -1 : 1;
        b.x += b.dir * (0.7 + fast * 0.3);
        if (++b.jt > 90 - fast * 12) {
          b.jt = 0;
          b.vy = -7;
          b.ground = false;
        }
      } else {
        b.vy += 0.35;
        b.y += b.vy;
        b.x += b.dir * 1.6;
        if (b.y >= FLOOR - b.h) {
          b.y = FLOOR - b.h;
          b.vy = 0;
          b.ground = true;
          shake(S, 4, 10);
          S.sfx("land");
          proj(S, { x: b.x - 4, y: FLOOR - 12, vx: -3.2, w: 12, h: 12, kind: "shock", gnd: "none", life: 200 });
          proj(S, { x: b.x + b.w - 8, y: FLOOR - 12, vx: 3.2, w: 12, h: 12, kind: "shock", gnd: "none", life: 200 });
        }
      }
      if (b.t <= 0 && b.ground) {
        b.st = "suck";
        b.t = 120;
        S.sfx("whirl");
        say(b, "SCHLÜRF!", 50);
      }
    } else if (b.st === "suck") {
      S.wind = Math.sign(b.x + b.w / 2 - (S.player.x + 8)) * (0.9 + fast * 0.2);
      if (b.t % (24 - fast * 4) === 0)
        /** @param {Game} S */
        proj(S, {
          x: b.x + b.w / 2,
          y: b.y + 4,
          vx: (Math.random() - 0.5) * 5,
          vy: -6 - Math.random() * 2,
          g: 0.25,
          w: 10,
          h: 10,
          kind: ["banane", "tomate", "apfel"][b.t % 3],
          gnd: "die",
          vr: 0.2,
        });
      if (b.t <= 0) {
        b.st = "walk";
        b.t = 220 - fast * 30;
        S.wind = 0;
      }
    }
    b.x = Math.max(0, Math.min(S.viewWidth - b.w, b.x));
  },
  weak: (S) => true,
  /** @param {Game} S */
  hitBy(S, b) {
    b.st = "walk";
    b.t = 160;
    S.wind = 0;
    b.jt = -20;
    say(b, ["Mein Deckel!", "Püree!", "Kurzschluss!", "Aus!"][b.max - b.hp - 1] || "Bzzt!");
  },
  draw: drawMixer,
};

/**
 * @param {Game} S
 * @param {Boss} b
 */
function drawMixer(S, b) {
  if (blink(S, b)) return;
  S.ctx.save();
  deadFx(S, b);
  const x = b.x,
    y = b.y;
  S.ctx.fillStyle = "rgba(126,249,255,.35)";
  S.ctx.fillRect(x + 6, y + 8, 34, 34);
  S.ctx.strokeStyle = "#cfd6e6";
  S.ctx.lineWidth = 2;
  S.ctx.strokeRect(x + 6, y + 8, 34, 34);
  const fill = b.st === "suck" ? 30 : 16;
  S.ctx.fillStyle = "#ff8a3c";
  S.ctx.fillRect(x + 8, y + 40 - fill, 30, fill);
  S.ctx.fillStyle = "#e8323c";
  for (let k = 0; k < 4; k++)
    S.ctx.fillRect(x + 10 + ((S.frame * 0.7 + k * 9) % 26), y + 40 - fill + ((k * 7 + S.frame * 0.3) % fill), 4, 4);
  S.ctx.save();
  S.ctx.translate(x + 23, y + 36);
  S.ctx.scale(Math.cos(b.spin), 1);
  S.ctx.fillStyle = "#e8e8ff";
  S.ctx.fillRect(-12, -1, 24, 2);
  S.ctx.restore();
  S.ctx.fillStyle = "#3a3a5a";
  S.ctx.fillRect(x + 2, y, 42, 9);
  S.ctx.fillStyle = "#ff4f9a";
  S.ctx.fillRect(x + 18, y - 5, 10, 5);
  S.ctx.fillStyle = "#6b6f80";
  S.ctx.fillRect(x + 2, y + 42, 42, 18);
  S.ctx.fillStyle = "#ffd23f";
  S.ctx.fillRect(x + 8, y + 48, 6, 6);
  S.ctx.fillStyle = "#ff4f2a";
  S.ctx.fillRect(x + 20, y + 48, 6, 6);
  S.ctx.fillStyle = "#7ef9ff";
  S.ctx.fillRect(x + 32, y + 48, 6, 6);
  S.ctx.fillStyle = "#fff";
  S.ctx.fillRect(x + 12, y + 16, 8, 8);
  S.ctx.fillRect(x + 26, y + 16, 8, 8);
  S.ctx.fillStyle = "#1a0b2e";
  const lx = S.player.x + 8 > x + 23 ? 2 : -1;
  S.ctx.fillRect(x + 15 + lx, y + 18, 3, 4);
  S.ctx.fillRect(x + 29 + lx, y + 18, 3, 4);
  S.ctx.fillRect(x + 11, y + 13, 9, 2);
  S.ctx.fillRect(x + 26, y + 13, 9, 2);
  if (b.st === "suck") {
    S.ctx.strokeStyle = "rgba(255,255,255,.5)";
    S.ctx.lineWidth = 1;
    for (let k = 0; k < 5; k++) {
      const r = 30 + ((S.frame * 2 + k * 20) % 100);
      S.ctx.beginPath();
      S.ctx.arc(x + 23, y + 30, Math.max(1, 130 - r), 0, 7);
      S.ctx.stroke();
    }
  }
  S.ctx.restore();
}
