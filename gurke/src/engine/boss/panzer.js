// @ts-check
// Boss Döner-Panzer: Verhalten und Zeichnung
import { floorY } from "../constants.js";
import { die } from "../death.js";
import { emit, shake } from "../fx.js";
import { bossSay, spawnProjectile, blink, deadFx } from "./common.js";

/** @type {BossType} */
export const panzer = {
  name: "DÖNER-PANZER",
  init: (game, o) => ({
    x: 300,
    y: floorY - 30,
    w: 64,
    h: 30,
    cooldown: 90,
    shotCount: 0,
    pauseTimer: 0,
    facing: -1,
    recoil: 0,
    lastShotFrame: -999,
    side: 0,
    lapTimer: 420,
    edgeDir: 0,
    ceilingTimer: 0,
    frenzyTimer: 0,
    frenzyCooldown: 300,
  }),
  /** @param {Game} game */
  update(game, boss) {
    const fast = boss.maxHp - boss.hp;
    if (boss.recoil) boss.recoil--;
    const sp = 0.65 + fast * 0.22;
    /* Tollwut: ab und zu springt er 3 Sekunden lang wild zwischen Boden und Decke hin und her (vorher zittert er kurz) */
    if (boss.frenzyTimer) {
      boss.frenzyTimer--;
      boss.dx = 0;
      const ry = game.level.roofY || 40,
        fy = floorY - 30;
      if (boss.frenzyTimer > 180) {
        boss.x = Math.max(0, Math.min(game.viewWidth - 64, boss.x + (boss.frenzyTimer % 4 < 2 ? 1.5 : -1.5)));
        if (boss.frenzyTimer === 219) {
          bossSay(boss, "TOLLWUT!!", 70);
          game.sfx("flip");
          shake(game, 2, 30);
        }
        return;
      }
      const t = 180 - boss.frenzyTimer,
        up = Math.floor(t / 18) % 2 === 0,
        ty = up ? ry : fy;
      if (t % 18 === 0) {
        boss.thud = 0;
        game.sfx("boing");
      }
      boss.y += (ty - boss.y) * 0.5;
      boss.side = boss.y < (ry + fy) / 2 ? 2 : 0;
      boss.facing = game.player.x + 8 < boss.x + boss.w / 2 ? -1 : 1;
      if (!boss.thud && Math.abs(ty - boss.y) < 3) {
        boss.thud = 1;
        shake(game, 4, 8);
        game.sfx("land");
        emit(game, boss.x + 32, up ? ry + 2 : floorY - 2, 10, ["#ffd23f", "#ffffff", "#6b7f3a"], 2, 0.1, 16);
      }
      if (boss.frenzyTimer === 0) {
        boss.y = fy;
        boss.side = 0;
        boss.pauseTimer = 60;
        boss.cooldown = Math.max(boss.cooldown, 90);
        boss.frenzyCooldown = 360 + Math.floor(Math.random() * 240);
        boss.lapTimer = Math.max(boss.lapTimer, 200);
      }
      return;
    }
    /* Rundfahrt: Boden → Wand hoch → Decke → Wand runter (side 0 Boden, 1 rechte Wand, 2 Decke, 3 linke Wand) */
    if (boss.side === 1 || boss.side === 3) {
      boss.dx = 0;
      if (boss.down) {
        boss.y += sp * 1.6;
        if (boss.y >= floorY - 64) {
          const r = boss.side === 1;
          boss.side = 0;
          boss.down = false;
          boss.w = 64;
          boss.h = 30;
          boss.y = floorY - 30;
          boss.x = r ? game.viewWidth - 64 : 0;
          boss.dir = r ? -1 : 1;
          boss.pauseTimer = 40;
          boss.lapTimer = 420;
          shake(game, 3, 8);
          game.sfx("land");
        }
      } else {
        boss.y -= sp * 1.6;
        if (boss.y <= (game.level.roofY || 40)) {
          const r = boss.side === 1;
          boss.side = 2;
          boss.w = 64;
          boss.h = 30;
          boss.y = game.level.roofY || 40;
          boss.x = r ? game.viewWidth - 64 : 0;
          boss.dir = r ? -1 : 1;
          boss.ceilingTimer = 360;
          boss.pauseTimer = 30;
          bossSay(boss, "Huiii!");
        }
      }
      return;
    }
    if (boss.side === 2) {
      boss.facing = game.player.x + 8 < boss.x + boss.w / 2 ? -1 : 1;
      if (boss.pauseTimer > 0) {
        boss.pauseTimer--;
        boss.dx = 0;
        return;
      }
      boss.ceilingTimer--;
      boss.x += boss.dir * sp;
      boss.dx = boss.dir * sp;
      if (boss.x <= 0 || boss.x >= game.viewWidth - 64) {
        const r = boss.x >= game.viewWidth - 64;
        boss.x = r ? game.viewWidth - 64 : 0;
        if (boss.ceilingTimer <= 0) {
          boss.side = r ? 1 : 3;
          boss.down = true;
          boss.w = 30;
          boss.h = 64;
          boss.x = r ? game.viewWidth - 30 : 0;
          boss.y = game.level.roofY || 40;
        } else {
          boss.dir = r ? -1 : 1;
          boss.pauseTimer = 40;
        }
      }
      return;
    }
    if (boss.edgeDir) {
      boss.dx = boss.edgeDir * sp * 1.5;
      boss.x += boss.dx;
      boss.facing = boss.edgeDir;
      if (boss.x <= 0 || boss.x >= game.viewWidth - 64) {
        const r = boss.edgeDir > 0;
        boss.edgeDir = 0;
        boss.side = r ? 1 : 3;
        boss.w = 30;
        boss.h = 64;
        boss.x = r ? game.viewWidth - 30 : 0;
        boss.y = floorY - 64;
        game.sfx("flip");
      }
      return;
    }
    if (!boss.pauseTimer && --boss.frenzyCooldown <= 0) {
      boss.frenzyTimer = 220;
      return;
    }
    if (--boss.lapTimer <= 0 && !boss.pauseTimer) {
      boss.edgeDir = game.player.x + 8 < game.viewWidth / 2 ? 1 : -1;
      bossSay(boss, "Ab an die Wand!");
      return;
    }
    /* Zweiter Boss: fährt gemächlich, schießt selten und langsam, nie aus nächster Nähe */
    boss.facing = game.player.x + 8 < boss.x + boss.w / 2 ? -1 : 1;
    if (boss.pauseTimer > 0) {
      boss.pauseTimer--;
      boss.dx = 0;
    } else {
      boss.x += boss.dir * sp;
      boss.dx = boss.dir * sp;
      if (boss.x < 30) {
        boss.x = 30;
        boss.dir = 1;
        boss.pauseTimer = 50;
      }
      if (boss.x > 312) {
        boss.x = 312;
        boss.dir = -1;
        boss.pauseTimer = 50;
      }
      if (Math.random() < 0.004) {
        boss.dir *= -1;
        boss.pauseTimer = 50;
      }
    }
    const gap = Math.abs(game.player.x + 8 - (boss.x + boss.w / 2));
    if (--boss.cooldown <= 0 && gap > 110 && game.frame - boss.lastShotFrame >= 120) {
      boss.shotCount++;
      boss.lastShotFrame = game.frame;
      const hi = boss.shotCount % 4 === 0;
      boss.cooldown = 110 - fast * 12;
      boss.recoil = 8;
      const mx = boss.facing < 0 ? boss.x - 12 : boss.x + boss.w + 2;
      spawnProjectile(game, {
        x: mx,
        y: hi ? floorY - 40 : floorY - 12,
        vx: boss.facing * (2.2 + fast * 0.2),
        w: 16,
        h: 7,
        kind: "doener",
        groundMode: "none",
      });
      game.sfx("shoot");
      emit(game, mx, hi ? floorY - 37 : floorY - 9, 6, ["#ffd23f", "#ff9a3c", "#888"], 1.5, 0, 14);
    }
  },
  weak: (game, boss) => !boss.frenzyTimer && (boss.side === 0 || boss.side === 2),
  /** @param {Game} game */
  hitBy(game, boss) {
    if (boss.side === 0) boss.lapTimer = Math.max(boss.lapTimer, 240);
    boss.dir = game.player.x < boss.x ? 1 : -1;
    boss.pauseTimer = 30;
    boss.cooldown = Math.max(boss.cooldown, 90);
    bossSay(boss, ["Klonk!", "Meine Luke!", "GRRR!"][boss.maxHp - boss.hp - 1] || "Klonk!");
  },
  draw: drawPanzer,
};

/** @param {Game} game */
export function drawTank(game, x, y, w, face, recoil, f) {
  game.ctx.save();
  if (face > 0) {
    game.ctx.translate(2 * x + w, 0);
    game.ctx.scale(-1, 1);
  }
  game.ctx.fillStyle = "#4f7a3a";
  game.ctx.fillRect(x, y + 6, w, 12);
  game.ctx.fillStyle = "#3a5a2a";
  game.ctx.fillRect(x + w * 0.25, y - 4, w * 0.45, 12);
  game.ctx.fillRect(x - 16 + (recoil || 0), y, 30, 5);
  game.ctx.fillStyle = "#1a0b2e";
  for (let k = 0; k < Math.floor(w / 10); k++) {
    game.ctx.beginPath();
    game.ctx.arc(x + 6 + k * 10, y + 20, 4, 0, 7);
    game.ctx.fill();
    game.ctx.fillStyle = "#6b6f80";
    game.ctx.fillRect(x + 5 + k * 10, y + 19 + ((f / 4 + k) % 2), 2, 2);
    game.ctx.fillStyle = "#1a0b2e";
  }
  game.ctx.fillStyle = "#ffd23f";
  game.ctx.fillRect(x + w * 0.55, y - 1, 3, 3);
  game.ctx.restore();
}

/**
 * @param {Game} game
 * @param {Boss} boss
 */
function drawPanzer(game, boss) {
  if (blink(game, boss)) return;
  game.ctx.save();
  deadFx(game, boss);
  let x = boss.x,
    y = boss.y;
  if (boss.side) {
    game.ctx.translate(boss.x + boss.w / 2 + [0, -3, 0, 3][boss.side], boss.y + boss.h / 2 + (boss.side === 2 ? 3 : 0));
    game.ctx.rotate([0, -Math.PI / 2, Math.PI, Math.PI / 2][boss.side]);
    x = -32;
    y = -15;
  }
  game.ctx.save();
  if (boss.facing > 0) {
    game.ctx.translate(2 * x + 64, 0);
    game.ctx.scale(-1, 1);
  }
  game.ctx.fillStyle = "#4f7a3a";
  game.ctx.fillRect(x, y + 8, 64, 14);
  game.ctx.fillStyle = "#3a5a2a";
  game.ctx.fillRect(x + 16, y - 4, 32, 14);
  game.ctx.fillRect(x - 18 + boss.recoil, y + 1, 36, 6);
  game.ctx.fillStyle = "#ff4f9a";
  game.ctx.fillRect(x + 24, y - 9, 16, 5);
  game.ctx.fillStyle = "#ffd23f";
  game.ctx.fillRect(x + 30, y - 11, 4, 2);
  game.ctx.fillStyle = "#1a0b2e";
  for (let k = 0; k < 6; k++) {
    game.ctx.beginPath();
    game.ctx.arc(x + 6 + k * 10.4, y + 25, 5, 0, 7);
    game.ctx.fill();
  }
  game.ctx.fillStyle = "#fff";
  game.ctx.fillRect(x + 18, y, 6, 5);
  game.ctx.fillStyle = "#1a0b2e";
  game.ctx.fillRect(x + 18, y + 2, 3, 3);
  game.ctx.fillStyle = "#1a0b2e";
  game.ctx.fillRect(x + 17, y - 1, 8, 1);
  game.ctx.restore();
  game.ctx.restore();
}
