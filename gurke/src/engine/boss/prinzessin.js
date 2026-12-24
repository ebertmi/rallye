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
    st: "intro",
    t: 90,
    q: [],
    n: 0,
    face: -1,
    arm: 0,
    sweat: 0,
    pr: 1,
  }),
  /** @param {Game} S */
  upd(S, b) {
    princessAttacks(S, b);
    if (b.st !== "intro" && b.st !== "tired" && !b.sayT && Math.random() < 0.004) {
      say(
        b,
        ["Knuddel mich! Hihihi!", "Hihihi!", "Knuddel mich!", "Hihi, fang mich doch!"][Math.floor(Math.random() * 4)],
        70,
      );
      S.sfx("laugh");
    }
  },
  weak: (S, b) => b.st === "tired",
  bouncy: (S, b) => b.st !== "tired",
  soft: 1,
  /** @param {Game} S */
  hitBy(S, b) {
    b.st = "angry";
    b.t = 50;
    b.q = [];
    b.h = 74;
    b.y = FLOOR - 74;
    S.sfx("laugh");
    say(
      b,
      ["Meine Frisur!!", "Mein Nagellack!", "Hihi, nochmal!", "Nicht mein Make-up!", "NEEEIN!"][b.max - b.hp - 1] ||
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
  S.cx.save();
  deadFx(S, b);
  const x = b.x,
    f = b.face,
    tired = b.st === "tired",
    angry = b.st === "angry" || b.phase === 3,
    y = FLOOR - 74 + (b.y - (FLOOR - b.h));
  S.cx.save();
  if (f > 0) {
    S.cx.translate(2 * x + b.w, 0);
    S.cx.scale(-1, 1);
  }
  if (tired) {
    S.cx.translate(0, FLOOR);
    S.cx.scale(1, 50 / 74);
    S.cx.translate(0, -FLOOR);
  }
  const bob = tired ? Math.sin(S.fr * 0.1) * 1.5 : Math.sin(S.fr * 0.08) * 1;
  const HAIR = "#6b3e1f",
    SKIN = "#f1c7a0";
  /* Haare hinten (lang) */
  S.cx.fillStyle = HAIR;
  S.cx.beginPath();
  S.cx.ellipse(x + 24, y + 30 + bob, 16, 22, 0, 0, 7);
  S.cx.fill();
  S.cx.fillRect(x + 9, y + 26 + bob, 30, 22);
  /* Beine + Schuhe */
  S.cx.fillStyle = SKIN;
  S.cx.fillRect(x + 16, y + 62, 5, 9);
  S.cx.fillRect(x + 27, y + 62, 5, 9);
  S.cx.fillStyle = "#ff4f9a";
  S.cx.fillRect(x + 13, y + 69, 10, 5);
  S.cx.fillRect(x + 26, y + 69, 10, 5);
  /* Kleid */
  S.cx.fillStyle = "#ff4f9a";
  S.cx.beginPath();
  S.cx.moveTo(x + 15, y + 36 + bob);
  S.cx.lineTo(x + 33, y + 36 + bob);
  S.cx.lineTo(x + 44, y + 64);
  S.cx.lineTo(x + 4, y + 64);
  S.cx.fill();
  S.cx.fillStyle = "#ff9ac8";
  S.cx.fillRect(x + 6, y + 60, 36, 4);
  S.cx.fillStyle = "#ffd23f";
  [12, 24, 36].forEach((xx) => S.cx.fillRect(x + xx - 1, y + 52, 2, 2));
  S.cx.fillStyle = "#ffd23f";
  S.cx.fillRect(x + 15, y + 42 + bob, 18, 2);
  /* Arme */
  const arm = b.arm > 0;
  S.cx.fillStyle = SKIN;
  S.cx.fillRect(arm ? x - 6 : x + 8, arm ? y + 26 : y + 38 + bob, 6, arm ? 12 : 14);
  S.cx.fillRect(x + 34, y + 38 + bob, 6, 14);
  S.cx.fillStyle = "#c0397b";
  S.cx.fillRect(x + 36, y + 50 + bob, 9, 8);
  S.cx.strokeStyle = "#ffd23f";
  S.cx.lineWidth = 1;
  S.cx.beginPath();
  S.cx.arc(x + 40.5, y + 50 + bob, 3, Math.PI, 0);
  S.cx.stroke(); /* Handtasche */
  /* Kopf */
  S.cx.fillStyle = SKIN;
  S.cx.beginPath();
  S.cx.arc(x + 24, y + 22 + bob, 11, 0, 7);
  S.cx.fill();
  /* Pony + Seitenhaare */
  S.cx.fillStyle = HAIR;
  S.cx.beginPath();
  S.cx.arc(x + 24, y + 17 + bob, 12, Math.PI, 0);
  S.cx.fill();
  S.cx.fillRect(x + 11, y + 15 + bob, 5, 20);
  S.cx.fillRect(x + 32, y + 15 + bob, 5, 20);
  /* Sonnenbrille im Haar */
  S.cx.fillStyle = "#1a0b2e";
  S.cx.fillRect(x + 15, y + 8 + bob, 7, 4);
  S.cx.fillRect(x + 26, y + 8 + bob, 7, 4);
  S.cx.fillRect(x + 22, y + 9 + bob, 4, 1);
  /* Krönchen */
  S.cx.fillStyle = "#ffd23f";
  S.cx.beginPath();
  S.cx.moveTo(x + 16, y + 6 + bob);
  S.cx.lineTo(x + 18, y - 2 + bob);
  S.cx.lineTo(x + 21, y + 3 + bob);
  S.cx.lineTo(x + 24, y - 4 + bob);
  S.cx.lineTo(x + 27, y + 3 + bob);
  S.cx.lineTo(x + 30, y - 2 + bob);
  S.cx.lineTo(x + 32, y + 6 + bob);
  S.cx.fill();
  S.cx.fillStyle = "#ff4f9a";
  S.cx.fillRect(x + 23, y - 1 + bob, 2, 2);
  /* Gesicht */
  S.cx.fillStyle = "#fff";
  S.cx.fillRect(x + 17, y + 19 + bob, 5, 4);
  S.cx.fillRect(x + 26, y + 19 + bob, 5, 4);
  S.cx.fillStyle = "#4a2a10";
  S.cx.fillRect(x + 18, y + 20 + bob, 3, 3);
  S.cx.fillRect(x + 27, y + 20 + bob, 3, 3);
  S.cx.fillStyle = "#1a0b2e";
  if (angry) {
    S.cx.fillRect(x + 16, y + 16 + bob, 6, 1.5);
    S.cx.fillRect(x + 26, y + 17 + bob, 6, 1.5);
  } else {
    S.cx.fillRect(x + 16, y + 18 + bob, 1, 2);
    S.cx.fillRect(x + 31, y + 18 + bob, 1, 2);
  } /* Wimpern */
  S.cx.fillStyle = "rgba(255,79,154,.45)";
  S.cx.fillRect(x + 15, y + 25 + bob, 4, 2);
  S.cx.fillRect(x + 29, y + 25 + bob, 4, 2);
  S.cx.fillStyle = "#e8323c";
  if (tired) {
    S.cx.beginPath();
    S.cx.ellipse(x + 24, y + 29 + bob, 2.5, 2, 0, 0, 7);
    S.cx.fill();
  } else {
    S.cx.beginPath();
    S.cx.arc(x + 24, y + 27 + bob, 3.5, 0, Math.PI);
    S.cx.fill();
  }
  if (tired) {
    S.cx.fillStyle = "#7ef9ff";
    const s = b.sweat % 30;
    S.cx.beginPath();
    S.cx.arc(x + 36, y + 14 + s * 0.6 + bob, 2, 0, 7);
    S.cx.fill();
  }
  S.cx.restore();
  if (tired) {
    S.cx.fillStyle = "#ffd23f";
    S.cx.font = "11px 'Lilita One', sans-serif";
    S.cx.textAlign = "center";
    S.cx.fillText("▼ JETZT! ▼", x + b.w / 2, b.y - 18 + Math.sin(S.fr * 0.2) * 2);
  }
  S.cx.restore();
}

/** @param {Game} S */
export function drawPrinzFace(S, x, y) {
  S.cx.fillStyle = "#6b3e1f";
  S.cx.beginPath();
  S.cx.ellipse(x + 10, y + 12, 13, 15, 0, 0, 7);
  S.cx.fill();
  S.cx.fillStyle = "#f1c7a0";
  S.cx.beginPath();
  S.cx.arc(x + 10, y + 11, 8, 0, 7);
  S.cx.fill();
  S.cx.fillStyle = "#6b3e1f";
  S.cx.beginPath();
  S.cx.arc(x + 10, y + 7, 9, Math.PI, 0);
  S.cx.fill();
  S.cx.fillStyle = "#ffd23f";
  S.cx.beginPath();
  S.cx.moveTo(x + 4, y - 1);
  S.cx.lineTo(x + 6, y - 6);
  S.cx.lineTo(x + 10, y - 2);
  S.cx.lineTo(x + 14, y - 6);
  S.cx.lineTo(x + 16, y - 1);
  S.cx.fill();
  S.cx.fillStyle = "#4a2a10";
  S.cx.fillRect(x + 6, y + 9, 2, 2);
  S.cx.fillRect(x + 12, y + 9, 2, 2);
  S.cx.fillStyle = "#e8323c";
  S.cx.beginPath();
  S.cx.arc(x + 10, y + 14, 2.5, 0, Math.PI);
  S.cx.fill();
  if (S.fr % 160 < 50) {
    S.cx.fillStyle = "#fff";
    S.cx.font = "bold 8px Nunito, sans-serif";
    S.cx.fillText("Knuddel mich! Hihi!", x + 24, y + 4);
  }
}

/** @param {Game} S */
export function drawKochFace(S, x, y) {
  S.cx.fillStyle = "#8a5a3a";
  S.cx.beginPath();
  S.cx.arc(x + 10, y + 10, 10, 0, 7);
  S.cx.fill();
  S.cx.fillStyle = "#fff";
  S.cx.beginPath();
  S.cx.arc(x + 6, y - 4, 6, 0, 7);
  S.cx.arc(x + 14, y - 6, 7, 0, 7);
  S.cx.fill();
  S.cx.fillStyle = "#fff";
  S.cx.fillRect(x + 11, y + 6, 4, 4);
  S.cx.fillStyle = "#1a0b2e";
  S.cx.fillRect(x + 13, y + 7, 2, 2);
  S.cx.fillRect(x + 10, y + 4, 6, 1);
  S.cx.fillStyle = "#2a1a1a";
  S.cx.fillRect(x + 8, y + 13, 10, 3);
}
