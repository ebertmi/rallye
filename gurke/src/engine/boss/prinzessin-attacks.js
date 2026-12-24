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
  const ph = b.hp > (b.maxHp * 2) / 3 ? 1 : b.hp > b.maxHp / 3 ? 2 : 3;
  b.phase = ph;
  if (b.armTimer) b.armTimer--;
  const E = b.isPrincess ? 1 : 0; /* Evelyn ist etwas gnädiger: weniger Würfe, längere Nagelpause */
  b.facing = S.player.x + 8 < b.x + b.w / 2 ? -1 : 1;
  const hand = () => ({ x: b.x + (b.facing < 0 ? 0 : b.w), y: b.y + 26 });
  if (!b.onGround) {
    b.vy += 0.4;
    b.y += b.vy;
    b.x += b.vx;
    if (b.y >= FLOOR - b.h) {
      b.y = FLOOR - b.h;
      b.vy = 0;
      b.onGround = true;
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
            kind: b.isPrincess ? "herz" : "shock",
            groundMode: "none",
            life: 200,
          }),
        );
      }
    }
  }
  b.x = Math.max(0, Math.min(S.viewWidth - b.w, b.x));
  b.timer--;
  if (b.mode === "intro") {
    if (b.timer === 80) say(b, b.isPrincess ? "Knuddel mich! Hihihi!" : "Wer klaut meine Gurke?!", 90);
    if (b.isPrincess) S.sfx("laugh");
    if (b.timer <= 0) {
      b.mode = "next";
    }
    return;
  }
  if (b.mode === "angry") {
    if (b.timer === 40) {
      b.vy = -9;
      b.vx = (b.x > 200 ? -1 : 1) * ((Math.abs(b.x - 200) + 120) / 45);
      b.onGround = false;
    }
    if (b.timer <= 0 && b.onGround) {
      b.mode = "next";
      b.shotCount = 0;
    }
    return;
  }
  if (b.mode === "tired") {
    b.sweat++;
    if (b.timer <= 0) {
      b.mode = "next";
      b.shotCount = 0;
      b.h = 74;
      b.y = FLOOR - 74;
      say(b, b.isPrincess ? "Weiterfahren, aber flott!" : "Pause vorbei!", 50);
    }
    return;
  }
  if (b.mode === "next") {
    const POOL =
      ph === 1
        ? ["loeffel", "nudel", "toepfe"]
        : ph === 2
          ? ["loeffel", "pfanne", "bretter", "toepfe", "nudel"]
          : ["loeffel", "pfanne", "bretter", "toepfe", "sprung", "nudel"];
    if (b.shotCount >= (ph === 1 ? 3 : 4) - E) {
      b.mode = "tired";
      b.timer = [0, 160, 135, 115][ph] + E * 45;
      b.sweat = 0;
      b.h = 50;
      b.y = FLOOR - 50;
      say(b, b.isPrincess ? "Puh… Nagelpause!" : "Puh… Pause!", 60);
      return;
    }
    let a;
    do {
      a = POOL[Math.floor(Math.random() * POOL.length)];
    } while (a === b.lastAttack && POOL.length > 1);
    b.lastAttack = a;
    b.mode = a;
    b.timer = 0;
    b.shotCount++;
    b.throwCount = 0;
    return;
  }
  const tt = -b.timer; /* Zeit im Angriff */
  if (b.mode === "loeffel") {
    const cnt = Math.max(1, 1 + ph - E),
      gap = 28 - ph * 3 + E * 8;
    if (tt === 1) say(b, b.isPrincess ? "Stanley-Becher!" : "Kochlöffel!", 40);
    if (tt > 10 && (tt - 10) % gap === 0 && b.throwCount < cnt) {
      b.throwCount++;
      b.armTimer = 10;
      const h = hand();
      if (b.isPrincess) aimed(S, h.x, h.y, 54 + Math.random() * 10, "becher", { w: 10, h: 14, spinSpeed: 0.25 });
      else aimed(S, h.x, h.y, 54 + Math.random() * 10, ["loeffel", "loeffel", "nudelholz"][b.throwCount % 3]);
    }
    if (tt > 10 + cnt * gap + 30) b.mode = "next";
  } else if (b.mode === "nudel") {
    if (tt === 1) say(b, b.isPrincess ? "Handtaschen-Lasso!" : "Nudelholz!", 40);
    const cnt = ph === 1 ? 1 : 2;
    if (tt === 20 || (cnt === 2 && tt === 70)) {
      b.armTimer = 10;
      const h = hand();
      /** @param {Game} S */
      proj(S, {
        x: h.x,
        y: FLOOR - 12,
        vx: b.facing * (2.4 + ph * 0.4),
        w: 22,
        h: 10,
        kind: b.isPrincess ? "lasso" : "rolle",
        groundMode: "none",
        life: 300,
        spinSpeed: b.facing * 0.3,
        bobs: ph >= 2,
      });
      S.sfx("throw");
    }
    if (tt > 120) b.mode = "next";
  } else if (b.mode === "toepfe") {
    if (tt === 1) say(b, b.isPrincess ? "Kosmetik-Regen!" : "Topf-Regen!", 40);
    const cnt = 2 + ph * 2 - E * 2,
      iv = 20 - ph * 2 + E * 6;
    if (tt > 10 && tt % iv === 0 && b.throwCount < cnt) {
      b.throwCount++;
      b.armTimer = 6;
      const x = Math.max(10, Math.min(380, S.player.x + 8 + (Math.random() - 0.5) * 120));
      /** @param {Game} S */
      proj(S, {
        x: x - 9,
        y: -30,
        vy: 0,
        gravity: 0,
        w: 18,
        h: 14,
        kind: b.isPrincess
          ? ["lippenstift", "puder", "parfum"][b.throwCount % 3]
          : ["topf", "pfanne", "topf"][b.throwCount % 3],
        groundMode: "die",
        warnTimer: 40,
        life: 400,
      });
    }
    if (tt > 10 + cnt * iv + 70) b.mode = "next";
  } else if (b.mode === "pfanne") {
    if (tt === 1) say(b, b.isPrincess ? "Handtaschen-Bumerang!" : "Pfannen-Bumerang!", 40);
    if (tt === 24 || (ph === 3 && tt === 64)) {
      b.armTimer = 10;
      const h = hand(),
        hi = tt === 24 ? Math.random() < 0.5 : !b.lastHigh;
      b.lastHigh = hi;
      /** @param {Game} S */
      proj(S, {
        x: h.x,
        y: hi ? FLOOR - 44 : FLOOR - 14,
        vx: b.facing * 4.2,
        accelX: -b.facing * 0.07,
        w: 20,
        h: 10,
        kind: b.isPrincess ? "tasche" : "pfanne",
        groundMode: "none",
        life: 240,
        spinSpeed: 0.4,
        explodes: 1,
      });
      S.sfx("throw");
    }
    if (tt > 150) b.mode = "next";
  } else if (b.mode === "bretter") {
    if (tt === 1)
      say(
        b,
        b.isPrincess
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
    if (tt > 16 && (tt - 16) % 34 === 0 && b.throwCount < cnt) {
      b.throwCount++;
      b.armTimer = 10;
      const hi = b.throwCount % 2 === 0;
      const h = hand();
      /** @param {Game} S */
      proj(S, {
        x: h.x,
        y: hi ? 128 : FLOOR - 14,
        vx: b.facing * 3.4,
        w: b.isPrincess ? 10 : 26,
        h: b.isPrincess ? 14 : 7,
        kind: b.isPrincess ? "becher" : "brett",
        groundMode: "none",
        life: 240,
        spinSpeed: b.isPrincess ? 0.25 : 0,
      });
      S.sfx("throw");
    }
    if (tt > 16 + cnt * 34 + 40) b.mode = "next";
  } else if (b.mode === "sprung") {
    if (tt === 1) {
      say(b, b.isPrincess ? "KNUDDEL MICH! Hihihi!" : "BAUCHPLATSCHER!", 60);
      if (b.isPrincess) S.sfx("laugh");
    }
    if (tt === 20) {
      b.vy = -9.5;
      b.vx = (S.player.x + 8 - b.x - b.w / 2) / 48;
      b.onGround = false;
      b.shock = 1;
    }
    if (tt > 30 && b.onGround) b.mode = "next";
  }
}
