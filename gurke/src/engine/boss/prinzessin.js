// @ts-check
// Endboss Passenger Princess Evelyn: Eintrag und Zeichenfunktionen
import { floorY } from "../constants.js";
import { shake } from "../fx.js";
import { bossSay, blink, deadFx } from "./common.js";
import { princessAttacks } from "./prinzessin-attacks.js";

/* Endboss: Passenger Princess Evelyn – eigene Figur mit braunen Haaren und Krönchen, voller Sonderwünsche */
/** @type {BossType} */
export const prinzessin = {
  name: "PASSENGER PRINCESS EVELYN",
  init: (game, o) => ({
    x: 310,
    y: floorY - 74,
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
  /** @param {Game} game */
  update(game, boss) {
    princessAttacks(game, boss);
    if (boss.mode !== "intro" && boss.mode !== "tired" && !boss.sayTimer && Math.random() < 0.004) {
      bossSay(
        boss,
        ["Knuddel mich! Hihihi!", "Hihihi!", "Knuddel mich!", "Hihi, fang mich doch!"][Math.floor(Math.random() * 4)],
        70,
      );
      game.sfx("laugh");
    }
  },
  weak: (game, boss) => boss.mode === "tired",
  bouncy: (game, boss) => boss.mode !== "tired",
  soft: 1,
  /** @param {Game} game */
  hitBy(game, boss) {
    boss.mode = "angry";
    boss.timer = 50;
    boss.queue = [];
    boss.h = 74;
    boss.y = floorY - 74;
    game.sfx("laugh");
    bossSay(
      boss,
      ["Meine Frisur!!", "Mein Nagellack!", "Hihi, nochmal!", "Nicht mein Make-up!", "NEEEIN!"][
        boss.maxHp - boss.hp - 1
      ] || "Hihi!",
      80,
    );
    shake(game, 6, 16);
  },
  draw: drawPrinz,
};

/* Passenger Princess Evelyn: lange braune Haare, Krönchen, Sonnenbrille im Haar, rosa Kleid – eigene Figur */
/**
 * @param {Game} game
 * @param {Boss} boss
 */
function drawPrinz(game, boss) {
  if (blink(game, boss)) return;
  game.ctx.save();
  deadFx(game, boss);
  const x = boss.x,
    f = boss.facing,
    tired = boss.mode === "tired",
    angry = boss.mode === "angry" || boss.phase === 3,
    y = floorY - 74 + (boss.y - (floorY - boss.h));
  game.ctx.save();
  if (f > 0) {
    game.ctx.translate(2 * x + boss.w, 0);
    game.ctx.scale(-1, 1);
  }
  if (tired) {
    game.ctx.translate(0, floorY);
    game.ctx.scale(1, 50 / 74);
    game.ctx.translate(0, -floorY);
  }
  const bob = tired ? Math.sin(game.frame * 0.1) * 1.5 : Math.sin(game.frame * 0.08) * 1;
  const HAIR = "#6b3e1f",
    SKIN = "#f1c7a0";
  /* Haare hinten (lang) */
  game.ctx.fillStyle = HAIR;
  game.ctx.beginPath();
  game.ctx.ellipse(x + 24, y + 30 + bob, 16, 22, 0, 0, 7);
  game.ctx.fill();
  game.ctx.fillRect(x + 9, y + 26 + bob, 30, 22);
  /* Beine + Schuhe */
  game.ctx.fillStyle = SKIN;
  game.ctx.fillRect(x + 16, y + 62, 5, 9);
  game.ctx.fillRect(x + 27, y + 62, 5, 9);
  game.ctx.fillStyle = "#ff4f9a";
  game.ctx.fillRect(x + 13, y + 69, 10, 5);
  game.ctx.fillRect(x + 26, y + 69, 10, 5);
  /* Kleid */
  game.ctx.fillStyle = "#ff4f9a";
  game.ctx.beginPath();
  game.ctx.moveTo(x + 15, y + 36 + bob);
  game.ctx.lineTo(x + 33, y + 36 + bob);
  game.ctx.lineTo(x + 44, y + 64);
  game.ctx.lineTo(x + 4, y + 64);
  game.ctx.fill();
  game.ctx.fillStyle = "#ff9ac8";
  game.ctx.fillRect(x + 6, y + 60, 36, 4);
  game.ctx.fillStyle = "#ffd23f";
  [12, 24, 36].forEach((xx) => game.ctx.fillRect(x + xx - 1, y + 52, 2, 2));
  game.ctx.fillStyle = "#ffd23f";
  game.ctx.fillRect(x + 15, y + 42 + bob, 18, 2);
  /* Arme */
  const arm = boss.armTimer > 0;
  game.ctx.fillStyle = SKIN;
  game.ctx.fillRect(arm ? x - 6 : x + 8, arm ? y + 26 : y + 38 + bob, 6, arm ? 12 : 14);
  game.ctx.fillRect(x + 34, y + 38 + bob, 6, 14);
  game.ctx.fillStyle = "#c0397b";
  game.ctx.fillRect(x + 36, y + 50 + bob, 9, 8);
  game.ctx.strokeStyle = "#ffd23f";
  game.ctx.lineWidth = 1;
  game.ctx.beginPath();
  game.ctx.arc(x + 40.5, y + 50 + bob, 3, Math.PI, 0);
  game.ctx.stroke(); /* Handtasche */
  /* Kopf */
  game.ctx.fillStyle = SKIN;
  game.ctx.beginPath();
  game.ctx.arc(x + 24, y + 22 + bob, 11, 0, 7);
  game.ctx.fill();
  /* Pony + Seitenhaare */
  game.ctx.fillStyle = HAIR;
  game.ctx.beginPath();
  game.ctx.arc(x + 24, y + 17 + bob, 12, Math.PI, 0);
  game.ctx.fill();
  game.ctx.fillRect(x + 11, y + 15 + bob, 5, 20);
  game.ctx.fillRect(x + 32, y + 15 + bob, 5, 20);
  /* Sonnenbrille im Haar */
  game.ctx.fillStyle = "#1a0b2e";
  game.ctx.fillRect(x + 15, y + 8 + bob, 7, 4);
  game.ctx.fillRect(x + 26, y + 8 + bob, 7, 4);
  game.ctx.fillRect(x + 22, y + 9 + bob, 4, 1);
  /* Krönchen */
  game.ctx.fillStyle = "#ffd23f";
  game.ctx.beginPath();
  game.ctx.moveTo(x + 16, y + 6 + bob);
  game.ctx.lineTo(x + 18, y - 2 + bob);
  game.ctx.lineTo(x + 21, y + 3 + bob);
  game.ctx.lineTo(x + 24, y - 4 + bob);
  game.ctx.lineTo(x + 27, y + 3 + bob);
  game.ctx.lineTo(x + 30, y - 2 + bob);
  game.ctx.lineTo(x + 32, y + 6 + bob);
  game.ctx.fill();
  game.ctx.fillStyle = "#ff4f9a";
  game.ctx.fillRect(x + 23, y - 1 + bob, 2, 2);
  /* Gesicht */
  game.ctx.fillStyle = "#fff";
  game.ctx.fillRect(x + 17, y + 19 + bob, 5, 4);
  game.ctx.fillRect(x + 26, y + 19 + bob, 5, 4);
  game.ctx.fillStyle = "#4a2a10";
  game.ctx.fillRect(x + 18, y + 20 + bob, 3, 3);
  game.ctx.fillRect(x + 27, y + 20 + bob, 3, 3);
  game.ctx.fillStyle = "#1a0b2e";
  if (angry) {
    game.ctx.fillRect(x + 16, y + 16 + bob, 6, 1.5);
    game.ctx.fillRect(x + 26, y + 17 + bob, 6, 1.5);
  } else {
    game.ctx.fillRect(x + 16, y + 18 + bob, 1, 2);
    game.ctx.fillRect(x + 31, y + 18 + bob, 1, 2);
  } /* Wimpern */
  game.ctx.fillStyle = "rgba(255,79,154,.45)";
  game.ctx.fillRect(x + 15, y + 25 + bob, 4, 2);
  game.ctx.fillRect(x + 29, y + 25 + bob, 4, 2);
  game.ctx.fillStyle = "#e8323c";
  if (tired) {
    game.ctx.beginPath();
    game.ctx.ellipse(x + 24, y + 29 + bob, 2.5, 2, 0, 0, 7);
    game.ctx.fill();
  } else {
    game.ctx.beginPath();
    game.ctx.arc(x + 24, y + 27 + bob, 3.5, 0, Math.PI);
    game.ctx.fill();
  }
  if (tired) {
    game.ctx.fillStyle = "#7ef9ff";
    const s = boss.sweat % 30;
    game.ctx.beginPath();
    game.ctx.arc(x + 36, y + 14 + s * 0.6 + bob, 2, 0, 7);
    game.ctx.fill();
  }
  game.ctx.restore();
  if (tired) {
    game.ctx.fillStyle = "#ffd23f";
    game.ctx.font = "11px 'Lilita One', sans-serif";
    game.ctx.textAlign = "center";
    game.ctx.fillText("▼ JETZT! ▼", x + boss.w / 2, boss.y - 18 + Math.sin(game.frame * 0.2) * 2);
  }
  game.ctx.restore();
}

/** @param {Game} game */
export function drawPrinzFace(game, x, y) {
  game.ctx.fillStyle = "#6b3e1f";
  game.ctx.beginPath();
  game.ctx.ellipse(x + 10, y + 12, 13, 15, 0, 0, 7);
  game.ctx.fill();
  game.ctx.fillStyle = "#f1c7a0";
  game.ctx.beginPath();
  game.ctx.arc(x + 10, y + 11, 8, 0, 7);
  game.ctx.fill();
  game.ctx.fillStyle = "#6b3e1f";
  game.ctx.beginPath();
  game.ctx.arc(x + 10, y + 7, 9, Math.PI, 0);
  game.ctx.fill();
  game.ctx.fillStyle = "#ffd23f";
  game.ctx.beginPath();
  game.ctx.moveTo(x + 4, y - 1);
  game.ctx.lineTo(x + 6, y - 6);
  game.ctx.lineTo(x + 10, y - 2);
  game.ctx.lineTo(x + 14, y - 6);
  game.ctx.lineTo(x + 16, y - 1);
  game.ctx.fill();
  game.ctx.fillStyle = "#4a2a10";
  game.ctx.fillRect(x + 6, y + 9, 2, 2);
  game.ctx.fillRect(x + 12, y + 9, 2, 2);
  game.ctx.fillStyle = "#e8323c";
  game.ctx.beginPath();
  game.ctx.arc(x + 10, y + 14, 2.5, 0, Math.PI);
  game.ctx.fill();
  if (game.frame % 160 < 50) {
    game.ctx.fillStyle = "#fff";
    game.ctx.font = "bold 8px Nunito, sans-serif";
    game.ctx.fillText("Knuddel mich! Hihi!", x + 24, y + 4);
  }
}

/** @param {Game} game */
export function drawKochFace(game, x, y) {
  game.ctx.fillStyle = "#8a5a3a";
  game.ctx.beginPath();
  game.ctx.arc(x + 10, y + 10, 10, 0, 7);
  game.ctx.fill();
  game.ctx.fillStyle = "#fff";
  game.ctx.beginPath();
  game.ctx.arc(x + 6, y - 4, 6, 0, 7);
  game.ctx.arc(x + 14, y - 6, 7, 0, 7);
  game.ctx.fill();
  game.ctx.fillStyle = "#fff";
  game.ctx.fillRect(x + 11, y + 6, 4, 4);
  game.ctx.fillStyle = "#1a0b2e";
  game.ctx.fillRect(x + 13, y + 7, 2, 2);
  game.ctx.fillRect(x + 10, y + 4, 6, 1);
  game.ctx.fillStyle = "#2a1a1a";
  game.ctx.fillRect(x + 8, y + 13, 10, 3);
}
