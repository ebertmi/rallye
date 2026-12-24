// @ts-check
// Endboss: Angriffsfolgen je Phase (princessAttacks)
import { floorY } from "../constants.js";
import { die } from "../death.js";
import { shake } from "../fx.js";
import { bossSay, spawnProjectile, aimed } from "./common.js";

/* Endboss: Angriffsfolgen je Phase, danach erschöpft („Puh!“) und verwundbar */
/**
 * @param {Game} game
 * @param {Boss} boss
 */
export function princessAttacks(game, boss) {
  const ph = boss.hp > (boss.maxHp * 2) / 3 ? 1 : boss.hp > boss.maxHp / 3 ? 2 : 3;
  boss.phase = ph;
  if (boss.armTimer) boss.armTimer--;
  const E = boss.isPrincess ? 1 : 0; /* Evelyn ist etwas gnädiger: weniger Würfe, längere Nagelpause */
  boss.facing = game.player.x + 8 < boss.x + boss.w / 2 ? -1 : 1;
  const hand = () => ({ x: boss.x + (boss.facing < 0 ? 0 : boss.w), y: boss.y + 26 });
  if (!boss.onGround) {
    boss.vy += 0.4;
    boss.y += boss.vy;
    boss.x += boss.vx;
    if (boss.y >= floorY - boss.h) {
      boss.y = floorY - boss.h;
      boss.vy = 0;
      boss.onGround = true;
      shake(game, 6, 12);
      game.sfx("land");
      if (boss.shock) {
        boss.shock = 0;
        [-1, 1].forEach((d) =>
          spawnProjectile(game, {
            x: boss.x + boss.w / 2 - 6 + d * 20,
            y: floorY - 12,
            vx: d * (3 + ph * 0.4),
            w: 12,
            h: 12,
            kind: boss.isPrincess ? "herz" : "shock",
            groundMode: "none",
            life: 200,
          }),
        );
      }
    }
  }
  boss.x = Math.max(0, Math.min(game.viewWidth - boss.w, boss.x));
  boss.timer--;
  if (boss.mode === "intro") {
    if (boss.timer === 80) bossSay(boss, boss.isPrincess ? "Knuddel mich! Hihihi!" : "Wer klaut meine Gurke?!", 90);
    if (boss.isPrincess) game.sfx("laugh");
    if (boss.timer <= 0) {
      boss.mode = "next";
    }
    return;
  }
  if (boss.mode === "angry") {
    if (boss.timer === 40) {
      boss.vy = -9;
      boss.vx = (boss.x > 200 ? -1 : 1) * ((Math.abs(boss.x - 200) + 120) / 45);
      boss.onGround = false;
    }
    if (boss.timer <= 0 && boss.onGround) {
      boss.mode = "next";
      boss.shotCount = 0;
    }
    return;
  }
  if (boss.mode === "tired") {
    boss.sweat++;
    if (boss.timer <= 0) {
      boss.mode = "next";
      boss.shotCount = 0;
      boss.h = 74;
      boss.y = floorY - 74;
      bossSay(boss, boss.isPrincess ? "Weiterfahren, aber flott!" : "Pause vorbei!", 50);
    }
    return;
  }
  if (boss.mode === "next") {
    const POOL =
      ph === 1
        ? ["loeffel", "nudel", "toepfe"]
        : ph === 2
          ? ["loeffel", "pfanne", "bretter", "toepfe", "nudel"]
          : ["loeffel", "pfanne", "bretter", "toepfe", "sprung", "nudel"];
    if (boss.shotCount >= (ph === 1 ? 3 : 4) - E) {
      boss.mode = "tired";
      boss.timer = [0, 160, 135, 115][ph] + E * 45;
      boss.sweat = 0;
      boss.h = 50;
      boss.y = floorY - 50;
      bossSay(boss, boss.isPrincess ? "Puh… Nagelpause!" : "Puh… Pause!", 60);
      return;
    }
    let a;
    do {
      a = POOL[Math.floor(Math.random() * POOL.length)];
    } while (a === boss.lastAttack && POOL.length > 1);
    boss.lastAttack = a;
    boss.mode = a;
    boss.timer = 0;
    boss.shotCount++;
    boss.throwCount = 0;
    return;
  }
  const tt = -boss.timer; /* Zeit im Angriff */
  if (boss.mode === "loeffel") {
    const cnt = Math.max(1, 1 + ph - E),
      gap = 28 - ph * 3 + E * 8;
    if (tt === 1) bossSay(boss, boss.isPrincess ? "Stanley-Becher!" : "Kochlöffel!", 40);
    if (tt > 10 && (tt - 10) % gap === 0 && boss.throwCount < cnt) {
      boss.throwCount++;
      boss.armTimer = 10;
      const h = hand();
      if (boss.isPrincess) aimed(game, h.x, h.y, 54 + Math.random() * 10, "becher", { w: 10, h: 14, spinSpeed: 0.25 });
      else aimed(game, h.x, h.y, 54 + Math.random() * 10, ["loeffel", "loeffel", "nudelholz"][boss.throwCount % 3]);
    }
    if (tt > 10 + cnt * gap + 30) boss.mode = "next";
  } else if (boss.mode === "nudel") {
    if (tt === 1) bossSay(boss, boss.isPrincess ? "Handtaschen-Lasso!" : "Nudelholz!", 40);
    const cnt = ph === 1 ? 1 : 2;
    if (tt === 20 || (cnt === 2 && tt === 70)) {
      boss.armTimer = 10;
      const h = hand();
      spawnProjectile(game, {
        x: h.x,
        y: floorY - 12,
        vx: boss.facing * (2.4 + ph * 0.4),
        w: 22,
        h: 10,
        kind: boss.isPrincess ? "lasso" : "rolle",
        groundMode: "none",
        life: 300,
        spinSpeed: boss.facing * 0.3,
        bobs: ph >= 2,
      });
      game.sfx("throw");
    }
    if (tt > 120) boss.mode = "next";
  } else if (boss.mode === "toepfe") {
    if (tt === 1) bossSay(boss, boss.isPrincess ? "Kosmetik-Regen!" : "Topf-Regen!", 40);
    const cnt = 2 + ph * 2 - E * 2,
      iv = 20 - ph * 2 + E * 6;
    if (tt > 10 && tt % iv === 0 && boss.throwCount < cnt) {
      boss.throwCount++;
      boss.armTimer = 6;
      const x = Math.max(10, Math.min(380, game.player.x + 8 + (Math.random() - 0.5) * 120));
      spawnProjectile(game, {
        x: x - 9,
        y: -30,
        vy: 0,
        gravity: 0,
        w: 18,
        h: 14,
        kind: boss.isPrincess
          ? ["lippenstift", "puder", "parfum"][boss.throwCount % 3]
          : ["topf", "pfanne", "topf"][boss.throwCount % 3],
        groundMode: "die",
        warnTimer: 40,
        life: 400,
      });
    }
    if (tt > 10 + cnt * iv + 70) boss.mode = "next";
  } else if (boss.mode === "pfanne") {
    if (tt === 1) bossSay(boss, boss.isPrincess ? "Handtaschen-Bumerang!" : "Pfannen-Bumerang!", 40);
    if (tt === 24 || (ph === 3 && tt === 64)) {
      boss.armTimer = 10;
      const h = hand(),
        hi = tt === 24 ? Math.random() < 0.5 : !boss.lastHigh;
      boss.lastHigh = hi;
      spawnProjectile(game, {
        x: h.x,
        y: hi ? floorY - 44 : floorY - 14,
        vx: boss.facing * 4.2,
        accelX: -boss.facing * 0.07,
        w: 20,
        h: 10,
        kind: boss.isPrincess ? "tasche" : "pfanne",
        groundMode: "none",
        life: 240,
        spinSpeed: 0.4,
        explodes: 1,
      });
      game.sfx("throw");
    }
    if (tt > 150) boss.mode = "next";
  } else if (boss.mode === "bretter") {
    if (tt === 1)
      bossSay(
        boss,
        boss.isPrincess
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
    if (tt > 16 && (tt - 16) % 34 === 0 && boss.throwCount < cnt) {
      boss.throwCount++;
      boss.armTimer = 10;
      const hi = boss.throwCount % 2 === 0;
      const h = hand();
      spawnProjectile(game, {
        x: h.x,
        y: hi ? 128 : floorY - 14,
        vx: boss.facing * 3.4,
        w: boss.isPrincess ? 10 : 26,
        h: boss.isPrincess ? 14 : 7,
        kind: boss.isPrincess ? "becher" : "brett",
        groundMode: "none",
        life: 240,
        spinSpeed: boss.isPrincess ? 0.25 : 0,
      });
      game.sfx("throw");
    }
    if (tt > 16 + cnt * 34 + 40) boss.mode = "next";
  } else if (boss.mode === "sprung") {
    if (tt === 1) {
      bossSay(boss, boss.isPrincess ? "KNUDDEL MICH! Hihihi!" : "BAUCHPLATSCHER!", 60);
      if (boss.isPrincess) game.sfx("laugh");
    }
    if (tt === 20) {
      boss.vy = -9.5;
      boss.vx = (game.player.x + 8 - boss.x - boss.w / 2) / 48;
      boss.onGround = false;
      boss.shock = 1;
    }
    if (tt > 30 && boss.onGround) boss.mode = "next";
  }
}
