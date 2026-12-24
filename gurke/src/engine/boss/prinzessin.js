// @ts-check
// Endboss Passenger Princess Evelyn: Eintrag und Zeichenfunktionen
import { FLOOR } from "../constants.js";
import { shake } from "../fx.js";
import { say, blink, deadFx } from "./common.js";
import { princessAttacks } from "./prinzessin-attacks.js";

/* Endboss: Passenger Princess Evelyn – eigene Figur mit braunen Haaren und Krönchen, voller Sonderwünsche */
/** @type {BossType} */
export const prinzessin = {
  name: "PASSENGER PRINCESS EVELYN",
  init: (S, o) => ({
    x: 310,
    y: FLOOR - 74,
    w: 48,
    h: 74,
    mode: "intro",
    timer: 90,
    queue: [],
    shotCount: 0,
    facing: -1,
    armTimer: 0,
    sweat: 0,
    isPrincess: 1,
  }),
  /** @param {Game} S */
  update(S, b) {
    princessAttacks(S, b);
    if (b.mode !== "intro" && b.mode !== "tired" && !b.sayTimer && Math.random() < 0.004) {
      say(
        b,
        ["Knuddel mich! Hihihi!", "Hihihi!", "Knuddel mich!", "Hihi, fang mich doch!"][Math.floor(Math.random() * 4)],
        70,
      );
      S.sfx("laugh");
    }
  },
  weak: (S, b) => b.mode === "tired",
  bouncy: (S, b) => b.mode !== "tired",
  soft: 1,
  /** @param {Game} S */
  hitBy(S, b) {
    b.mode = "angry";
    b.timer = 50;
    b.queue = [];
    b.h = 74;
    b.y = FLOOR - 74;
    S.sfx("laugh");
    say(
      b,
      ["Meine Frisur!!", "Mein Nagellack!", "Hihi, nochmal!", "Nicht mein Make-up!", "NEEEIN!"][b.maxHp - b.hp - 1] ||
        "Hihi!",
      80,
    );
    shake(S, 6, 16);
  },
  draw: drawPrinz,
};

/* Passenger Princess Evelyn: lange braune Haare, Krönchen, Sonnenbrille im Haar, rosa Kleid – eigene Figur */
/**
 * @param {Game} S
 * @param {Boss} b
 */
function drawPrinz(S, b) {
  if (blink(S, b)) return;
  S.ctx.save();
  deadFx(S, b);
  const x = b.x,
    f = b.facing,
    tired = b.mode === "tired",
    angry = b.mode === "angry" || b.phase === 3,
    y = FLOOR - 74 + (b.y - (FLOOR - b.h));
  S.ctx.save();
  if (f > 0) {
    S.ctx.translate(2 * x + b.w, 0);
    S.ctx.scale(-1, 1);
  }
  if (tired) {
    S.ctx.translate(0, FLOOR);
    S.ctx.scale(1, 50 / 74);
    S.ctx.translate(0, -FLOOR);
  }
  const bob = tired ? Math.sin(S.frame * 0.1) * 1.5 : Math.sin(S.frame * 0.08) * 1;
  const HAIR = "#6b3e1f",
    SKIN = "#f1c7a0";
  /* Haare hinten (lang) */
  S.ctx.fillStyle = HAIR;
  S.ctx.beginPath();
  S.ctx.ellipse(x + 24, y + 30 + bob, 16, 22, 0, 0, 7);
  S.ctx.fill();
  S.ctx.fillRect(x + 9, y + 26 + bob, 30, 22);
  /* Beine + Schuhe */
  S.ctx.fillStyle = SKIN;
  S.ctx.fillRect(x + 16, y + 62, 5, 9);
  S.ctx.fillRect(x + 27, y + 62, 5, 9);
  S.ctx.fillStyle = "#ff4f9a";
  S.ctx.fillRect(x + 13, y + 69, 10, 5);
  S.ctx.fillRect(x + 26, y + 69, 10, 5);
  /* Kleid */
  S.ctx.fillStyle = "#ff4f9a";
  S.ctx.beginPath();
  S.ctx.moveTo(x + 15, y + 36 + bob);
  S.ctx.lineTo(x + 33, y + 36 + bob);
  S.ctx.lineTo(x + 44, y + 64);
  S.ctx.lineTo(x + 4, y + 64);
  S.ctx.fill();
  S.ctx.fillStyle = "#ff9ac8";
  S.ctx.fillRect(x + 6, y + 60, 36, 4);
  S.ctx.fillStyle = "#ffd23f";
  [12, 24, 36].forEach((xx) => S.ctx.fillRect(x + xx - 1, y + 52, 2, 2));
  S.ctx.fillStyle = "#ffd23f";
  S.ctx.fillRect(x + 15, y + 42 + bob, 18, 2);
  /* Arme */
  const arm = b.armTimer > 0;
  S.ctx.fillStyle = SKIN;
  S.ctx.fillRect(arm ? x - 6 : x + 8, arm ? y + 26 : y + 38 + bob, 6, arm ? 12 : 14);
  S.ctx.fillRect(x + 34, y + 38 + bob, 6, 14);
  S.ctx.fillStyle = "#c0397b";
  S.ctx.fillRect(x + 36, y + 50 + bob, 9, 8);
  S.ctx.strokeStyle = "#ffd23f";
  S.ctx.lineWidth = 1;
  S.ctx.beginPath();
  S.ctx.arc(x + 40.5, y + 50 + bob, 3, Math.PI, 0);
  S.ctx.stroke(); /* Handtasche */
  /* Kopf */
  S.ctx.fillStyle = SKIN;
  S.ctx.beginPath();
  S.ctx.arc(x + 24, y + 22 + bob, 11, 0, 7);
  S.ctx.fill();
  /* Pony + Seitenhaare */
  S.ctx.fillStyle = HAIR;
  S.ctx.beginPath();
  S.ctx.arc(x + 24, y + 17 + bob, 12, Math.PI, 0);
  S.ctx.fill();
  S.ctx.fillRect(x + 11, y + 15 + bob, 5, 20);
  S.ctx.fillRect(x + 32, y + 15 + bob, 5, 20);
  /* Sonnenbrille im Haar */
  S.ctx.fillStyle = "#1a0b2e";
  S.ctx.fillRect(x + 15, y + 8 + bob, 7, 4);
  S.ctx.fillRect(x + 26, y + 8 + bob, 7, 4);
  S.ctx.fillRect(x + 22, y + 9 + bob, 4, 1);
  /* Krönchen */
  S.ctx.fillStyle = "#ffd23f";
  S.ctx.beginPath();
  S.ctx.moveTo(x + 16, y + 6 + bob);
  S.ctx.lineTo(x + 18, y - 2 + bob);
  S.ctx.lineTo(x + 21, y + 3 + bob);
  S.ctx.lineTo(x + 24, y - 4 + bob);
  S.ctx.lineTo(x + 27, y + 3 + bob);
  S.ctx.lineTo(x + 30, y - 2 + bob);
  S.ctx.lineTo(x + 32, y + 6 + bob);
  S.ctx.fill();
  S.ctx.fillStyle = "#ff4f9a";
  S.ctx.fillRect(x + 23, y - 1 + bob, 2, 2);
  /* Gesicht */
  S.ctx.fillStyle = "#fff";
  S.ctx.fillRect(x + 17, y + 19 + bob, 5, 4);
  S.ctx.fillRect(x + 26, y + 19 + bob, 5, 4);
  S.ctx.fillStyle = "#4a2a10";
  S.ctx.fillRect(x + 18, y + 20 + bob, 3, 3);
  S.ctx.fillRect(x + 27, y + 20 + bob, 3, 3);
  S.ctx.fillStyle = "#1a0b2e";
  if (angry) {
    S.ctx.fillRect(x + 16, y + 16 + bob, 6, 1.5);
    S.ctx.fillRect(x + 26, y + 17 + bob, 6, 1.5);
  } else {
    S.ctx.fillRect(x + 16, y + 18 + bob, 1, 2);
    S.ctx.fillRect(x + 31, y + 18 + bob, 1, 2);
  } /* Wimpern */
  S.ctx.fillStyle = "rgba(255,79,154,.45)";
  S.ctx.fillRect(x + 15, y + 25 + bob, 4, 2);
  S.ctx.fillRect(x + 29, y + 25 + bob, 4, 2);
  S.ctx.fillStyle = "#e8323c";
  if (tired) {
    S.ctx.beginPath();
    S.ctx.ellipse(x + 24, y + 29 + bob, 2.5, 2, 0, 0, 7);
    S.ctx.fill();
  } else {
    S.ctx.beginPath();
    S.ctx.arc(x + 24, y + 27 + bob, 3.5, 0, Math.PI);
    S.ctx.fill();
  }
  if (tired) {
    S.ctx.fillStyle = "#7ef9ff";
    const s = b.sweat % 30;
    S.ctx.beginPath();
    S.ctx.arc(x + 36, y + 14 + s * 0.6 + bob, 2, 0, 7);
    S.ctx.fill();
  }
  S.ctx.restore();
  if (tired) {
    S.ctx.fillStyle = "#ffd23f";
    S.ctx.font = "11px 'Lilita One', sans-serif";
    S.ctx.textAlign = "center";
    S.ctx.fillText("▼ JETZT! ▼", x + b.w / 2, b.y - 18 + Math.sin(S.frame * 0.2) * 2);
  }
  S.ctx.restore();
}

/** @param {Game} S */
export function drawPrinzFace(S, x, y) {
  S.ctx.fillStyle = "#6b3e1f";
  S.ctx.beginPath();
  S.ctx.ellipse(x + 10, y + 12, 13, 15, 0, 0, 7);
  S.ctx.fill();
  S.ctx.fillStyle = "#f1c7a0";
  S.ctx.beginPath();
  S.ctx.arc(x + 10, y + 11, 8, 0, 7);
  S.ctx.fill();
  S.ctx.fillStyle = "#6b3e1f";
  S.ctx.beginPath();
  S.ctx.arc(x + 10, y + 7, 9, Math.PI, 0);
  S.ctx.fill();
  S.ctx.fillStyle = "#ffd23f";
  S.ctx.beginPath();
  S.ctx.moveTo(x + 4, y - 1);
  S.ctx.lineTo(x + 6, y - 6);
  S.ctx.lineTo(x + 10, y - 2);
  S.ctx.lineTo(x + 14, y - 6);
  S.ctx.lineTo(x + 16, y - 1);
  S.ctx.fill();
  S.ctx.fillStyle = "#4a2a10";
  S.ctx.fillRect(x + 6, y + 9, 2, 2);
  S.ctx.fillRect(x + 12, y + 9, 2, 2);
  S.ctx.fillStyle = "#e8323c";
  S.ctx.beginPath();
  S.ctx.arc(x + 10, y + 14, 2.5, 0, Math.PI);
  S.ctx.fill();
  if (S.frame % 160 < 50) {
    S.ctx.fillStyle = "#fff";
    S.ctx.font = "bold 8px Nunito, sans-serif";
    S.ctx.fillText("Knuddel mich! Hihi!", x + 24, y + 4);
  }
}

/** @param {Game} S */
export function drawKochFace(S, x, y) {
  S.ctx.fillStyle = "#8a5a3a";
  S.ctx.beginPath();
  S.ctx.arc(x + 10, y + 10, 10, 0, 7);
  S.ctx.fill();
  S.ctx.fillStyle = "#fff";
  S.ctx.beginPath();
  S.ctx.arc(x + 6, y - 4, 6, 0, 7);
  S.ctx.arc(x + 14, y - 6, 7, 0, 7);
  S.ctx.fill();
  S.ctx.fillStyle = "#fff";
  S.ctx.fillRect(x + 11, y + 6, 4, 4);
  S.ctx.fillStyle = "#1a0b2e";
  S.ctx.fillRect(x + 13, y + 7, 2, 2);
  S.ctx.fillRect(x + 10, y + 4, 6, 1);
  S.ctx.fillStyle = "#2a1a1a";
  S.ctx.fillRect(x + 8, y + 13, 10, 3);
}
