// @ts-check
// Endboss: Angriffsfolgen je Phase (princessAttacks)
import { FLOOR } from "../constants.js";
import { die } from "../death.js";
import { shake } from "../fx.js";
import { say, proj, aimed } from "./common.js";

/* Endboss: Angriffsfolgen je Phase, danach erschöpft („Puh!“) und verwundbar */
/**
 * @param {Game} S
 * @param {Boss} b
 */
export function princessAttacks(S, b) {
  const ph = b.hp > (b.max * 2) / 3 ? 1 : b.hp > b.max / 3 ? 2 : 3;
  b.phase = ph;
  if (b.arm) b.arm--;
  const E = b.pr ? 1 : 0; /* Evelyn ist etwas gnädiger: weniger Würfe, längere Nagelpause */
  b.face = S.player.x + 8 < b.x + b.w / 2 ? -1 : 1;
  const hand = () => ({ x: b.x + (b.face < 0 ? 0 : b.w), y: b.y + 26 });
  if (!b.ground) {
    b.vy += 0.4;
    b.y += b.vy;
    b.x += b.vx;
    if (b.y >= FLOOR - b.h) {
      b.y = FLOOR - b.h;
      b.vy = 0;
      b.ground = true;
      shake(S, 6, 12);
      S.sfx("land");
      if (b.shock) {
        b.shock = 0;
        [-1, 1].forEach((d) =>
          /** @param {Game} S */
          proj(S, {
            x: b.x + b.w / 2 - 6 + d * 20,
            y: FLOOR - 12,
            vx: d * (3 + ph * 0.4),
            w: 12,
            h: 12,
            kind: b.pr ? "herz" : "shock",
            gnd: "none",
            life: 200,
          }),
        );
      }
    }
  }
  b.x = Math.max(0, Math.min(S.viewWidth - b.w, b.x));
  b.t--;
  if (b.st === "intro") {
    if (b.t === 80) say(b, b.pr ? "Knuddel mich! Hihihi!" : "Wer klaut meine Gurke?!", 90);
    if (b.pr) S.sfx("laugh");
    if (b.t <= 0) {
      b.st = "next";
    }
    return;
  }
  if (b.st === "angry") {
    if (b.t === 40) {
      b.vy = -9;
      b.vx = (b.x > 200 ? -1 : 1) * ((Math.abs(b.x - 200) + 120) / 45);
      b.ground = false;
    }
    if (b.t <= 0 && b.ground) {
      b.st = "next";
      b.n = 0;
    }
    return;
  }
  if (b.st === "tired") {
    b.sweat++;
    if (b.t <= 0) {
      b.st = "next";
      b.n = 0;
      b.h = 74;
      b.y = FLOOR - 74;
      say(b, b.pr ? "Weiterfahren, aber flott!" : "Pause vorbei!", 50);
    }
    return;
  }
  if (b.st === "next") {
    const POOL =
      ph === 1
        ? ["loeffel", "nudel", "toepfe"]
        : ph === 2
          ? ["loeffel", "pfanne", "bretter", "toepfe", "nudel"]
          : ["loeffel", "pfanne", "bretter", "toepfe", "sprung", "nudel"];
    if (b.n >= (ph === 1 ? 3 : 4) - E) {
      b.st = "tired";
      b.t = [0, 160, 135, 115][ph] + E * 45;
      b.sweat = 0;
      b.h = 50;
      b.y = FLOOR - 50;
      say(b, b.pr ? "Puh… Nagelpause!" : "Puh… Pause!", 60);
      return;
    }
    let a;
    do {
      a = POOL[Math.floor(Math.random() * POOL.length)];
    } while (a === b.last && POOL.length > 1);
    b.last = a;
    b.st = a;
    b.t = 0;
    b.n++;
    b.k = 0;
    return;
  }
  const tt = -b.t; /* Zeit im Angriff */
  if (b.st === "loeffel") {
    const cnt = Math.max(1, 1 + ph - E),
      gap = 28 - ph * 3 + E * 8;
    if (tt === 1) say(b, b.pr ? "Stanley-Becher!" : "Kochlöffel!", 40);
    if (tt > 10 && (tt - 10) % gap === 0 && b.k < cnt) {
      b.k++;
      b.arm = 10;
      const h = hand();
      if (b.pr) aimed(S, h.x, h.y, 54 + Math.random() * 10, "becher", { w: 10, h: 14, vr: 0.25 });
      else aimed(S, h.x, h.y, 54 + Math.random() * 10, ["loeffel", "loeffel", "nudelholz"][b.k % 3]);
    }
    if (tt > 10 + cnt * gap + 30) b.st = "next";
  } else if (b.st === "nudel") {
    if (tt === 1) say(b, b.pr ? "Handtaschen-Lasso!" : "Nudelholz!", 40);
    const cnt = ph === 1 ? 1 : 2;
    if (tt === 20 || (cnt === 2 && tt === 70)) {
      b.arm = 10;
      const h = hand();
      /** @param {Game} S */
      proj(S, {
        x: h.x,
        y: FLOOR - 12,
        vx: b.face * (2.4 + ph * 0.4),
        w: 22,
        h: 10,
        kind: b.pr ? "lasso" : "rolle",
        gnd: "none",
        life: 300,
        vr: b.face * 0.3,
        bob: ph >= 2,
      });
      S.sfx("throw");
    }
    if (tt > 120) b.st = "next";
  } else if (b.st === "toepfe") {
    if (tt === 1) say(b, b.pr ? "Kosmetik-Regen!" : "Topf-Regen!", 40);
    const cnt = 2 + ph * 2 - E * 2,
      iv = 20 - ph * 2 + E * 6;
    if (tt > 10 && tt % iv === 0 && b.k < cnt) {
      b.k++;
      b.arm = 6;
      const x = Math.max(10, Math.min(380, S.player.x + 8 + (Math.random() - 0.5) * 120));
      /** @param {Game} S */
      proj(S, {
        x: x - 9,
        y: -30,
        vy: 0,
        g: 0,
        w: 18,
        h: 14,
        kind: b.pr ? ["lippenstift", "puder", "parfum"][b.k % 3] : ["topf", "pfanne", "topf"][b.k % 3],
        gnd: "die",
        warn: 40,
        life: 400,
      });
    }
    if (tt > 10 + cnt * iv + 70) b.st = "next";
  } else if (b.st === "pfanne") {
    if (tt === 1) say(b, b.pr ? "Handtaschen-Bumerang!" : "Pfannen-Bumerang!", 40);
    if (tt === 24 || (ph === 3 && tt === 64)) {
      b.arm = 10;
      const h = hand(),
        hi = tt === 24 ? Math.random() < 0.5 : !b.lastHi;
      b.lastHi = hi;
      /** @param {Game} S */
      proj(S, {
        x: h.x,
        y: hi ? FLOOR - 44 : FLOOR - 14,
        vx: b.face * 4.2,
        ax: -b.face * 0.07,
        w: 20,
        h: 10,
        kind: b.pr ? "tasche" : "pfanne",
        gnd: "none",
        life: 240,
        vr: 0.4,
        boom: 1,
      });
      S.sfx("throw");
    }
    if (tt > 150) b.st = "next";
  } else if (b.st === "bretter") {
    if (tt === 1)
      say(
        b,
        b.pr
          ? [
              "Sonderwunsch: Sitzheizung an!",
              "Sonderwunsch: Musik lauter!",
              "Sonderwunsch: Erst zum Drive-in!",
              "Sonderwunsch: Fenster zu!",
            ][Math.floor(Math.random() * 4)]
          : "Schneidebretter!",
        60,
      );
    const cnt = 2 + ph - E;
    if (tt > 16 && (tt - 16) % 34 === 0 && b.k < cnt) {
      b.k++;
      b.arm = 10;
      const hi = b.k % 2 === 0;
      const h = hand();
      /** @param {Game} S */
      proj(S, {
        x: h.x,
        y: hi ? 128 : FLOOR - 14,
        vx: b.face * 3.4,
        w: b.pr ? 10 : 26,
        h: b.pr ? 14 : 7,
        kind: b.pr ? "becher" : "brett",
        gnd: "none",
        life: 240,
        vr: b.pr ? 0.25 : 0,
      });
      S.sfx("throw");
    }
    if (tt > 16 + cnt * 34 + 40) b.st = "next";
  } else if (b.st === "sprung") {
    if (tt === 1) {
      say(b, b.pr ? "KNUDDEL MICH! Hihihi!" : "BAUCHPLATSCHER!", 60);
      if (b.pr) S.sfx("laugh");
    }
    if (tt === 20) {
      b.vy = -9.5;
      b.vx = (S.player.x + 8 - b.x - b.w / 2) / 48;
      b.ground = false;
      b.shock = 1;
    }
    if (tt > 30 && b.ground) b.st = "next";
  }
}
