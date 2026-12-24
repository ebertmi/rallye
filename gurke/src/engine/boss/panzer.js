// @ts-check
// Boss Döner-Panzer: Verhalten und Zeichnung
import { FLOOR } from "../constants.js";
import { die } from "../death.js";
import { emit, shake } from "../fx.js";
import { say, proj, blink, deadFx } from "./common.js";

/** @type {BossType} */
export const panzer = {
  name: "DÖNER-PANZER",
  init: (S, o) => ({
    x: 300,
    y: FLOOR - 30,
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
  /** @param {Game} S */
  update(S, b) {
    const fast = b.maxHp - b.hp;
    if (b.recoil) b.recoil--;
    const sp = 0.65 + fast * 0.22;
    /* Tollwut: ab und zu springt er 3 Sekunden lang wild zwischen Boden und Decke hin und her (vorher zittert er kurz) */
    if (b.frenzyTimer) {
      b.frenzyTimer--;
      b.dx = 0;
      const ry = S.level.roofY || 40,
        fy = FLOOR - 30;
      if (b.frenzyTimer > 180) {
        b.x = Math.max(0, Math.min(S.viewWidth - 64, b.x + (b.frenzyTimer % 4 < 2 ? 1.5 : -1.5)));
        if (b.frenzyTimer === 219) {
          say(b, "TOLLWUT!!", 70);
          S.sfx("flip");
          shake(S, 2, 30);
        }
        return;
      }
      const t = 180 - b.frenzyTimer,
        up = Math.floor(t / 18) % 2 === 0,
        ty = up ? ry : fy;
      if (t % 18 === 0) {
        b.thud = 0;
        S.sfx("boing");
      }
      b.y += (ty - b.y) * 0.5;
      b.side = b.y < (ry + fy) / 2 ? 2 : 0;
      b.facing = S.player.x + 8 < b.x + b.w / 2 ? -1 : 1;
      if (!b.thud && Math.abs(ty - b.y) < 3) {
        b.thud = 1;
        shake(S, 4, 8);
        S.sfx("land");
        emit(S, b.x + 32, up ? ry + 2 : FLOOR - 2, 10, ["#ffd23f", "#ffffff", "#6b7f3a"], 2, 0.1, 16);
      }
      if (b.frenzyTimer === 0) {
        b.y = fy;
        b.side = 0;
        b.pauseTimer = 60;
        b.cooldown = Math.max(b.cooldown, 90);
        b.frenzyCooldown = 360 + Math.floor(Math.random() * 240);
        b.lapTimer = Math.max(b.lapTimer, 200);
      }
      return;
    }
    /* Rundfahrt: Boden → Wand hoch → Decke → Wand runter (side 0 Boden, 1 rechte Wand, 2 Decke, 3 linke Wand) */
    if (b.side === 1 || b.side === 3) {
      b.dx = 0;
      if (b.down) {
        b.y += sp * 1.6;
        if (b.y >= FLOOR - 64) {
          const r = b.side === 1;
          b.side = 0;
          b.down = false;
          b.w = 64;
          b.h = 30;
          b.y = FLOOR - 30;
          b.x = r ? S.viewWidth - 64 : 0;
          b.dir = r ? -1 : 1;
          b.pauseTimer = 40;
          b.lapTimer = 420;
          shake(S, 3, 8);
          S.sfx("land");
        }
      } else {
        b.y -= sp * 1.6;
        if (b.y <= (S.level.roofY || 40)) {
          const r = b.side === 1;
          b.side = 2;
          b.w = 64;
          b.h = 30;
          b.y = S.level.roofY || 40;
          b.x = r ? S.viewWidth - 64 : 0;
          b.dir = r ? -1 : 1;
          b.ceilingTimer = 360;
          b.pauseTimer = 30;
          say(b, "Huiii!");
        }
      }
      return;
    }
    if (b.side === 2) {
      b.facing = S.player.x + 8 < b.x + b.w / 2 ? -1 : 1;
      if (b.pauseTimer > 0) {
        b.pauseTimer--;
        b.dx = 0;
        return;
      }
      b.ceilingTimer--;
      b.x += b.dir * sp;
      b.dx = b.dir * sp;
      if (b.x <= 0 || b.x >= S.viewWidth - 64) {
        const r = b.x >= S.viewWidth - 64;
        b.x = r ? S.viewWidth - 64 : 0;
        if (b.ceilingTimer <= 0) {
          b.side = r ? 1 : 3;
          b.down = true;
          b.w = 30;
          b.h = 64;
          b.x = r ? S.viewWidth - 30 : 0;
          b.y = S.level.roofY || 40;
        } else {
          b.dir = r ? -1 : 1;
          b.pauseTimer = 40;
        }
      }
      return;
    }
    if (b.edgeDir) {
      b.dx = b.edgeDir * sp * 1.5;
      b.x += b.dx;
      b.facing = b.edgeDir;
      if (b.x <= 0 || b.x >= S.viewWidth - 64) {
        const r = b.edgeDir > 0;
        b.edgeDir = 0;
        b.side = r ? 1 : 3;
        b.w = 30;
        b.h = 64;
        b.x = r ? S.viewWidth - 30 : 0;
        b.y = FLOOR - 64;
        S.sfx("flip");
      }
      return;
    }
    if (!b.pauseTimer && --b.frenzyCooldown <= 0) {
      b.frenzyTimer = 220;
      return;
    }
    if (--b.lapTimer <= 0 && !b.pauseTimer) {
      b.edgeDir = S.player.x + 8 < S.viewWidth / 2 ? 1 : -1;
      say(b, "Ab an die Wand!");
      return;
    }
    /* Zweiter Boss: fährt gemächlich, schießt selten und langsam, nie aus nächster Nähe */
    b.facing = S.player.x + 8 < b.x + b.w / 2 ? -1 : 1;
    if (b.pauseTimer > 0) {
      b.pauseTimer--;
      b.dx = 0;
    } else {
      b.x += b.dir * sp;
      b.dx = b.dir * sp;
      if (b.x < 30) {
        b.x = 30;
        b.dir = 1;
        b.pauseTimer = 50;
      }
      if (b.x > 312) {
        b.x = 312;
        b.dir = -1;
        b.pauseTimer = 50;
      }
      if (Math.random() < 0.004) {
        b.dir *= -1;
        b.pauseTimer = 50;
      }
    }
    const gap = Math.abs(S.player.x + 8 - (b.x + b.w / 2));
    if (--b.cooldown <= 0 && gap > 110 && S.frame - b.lastShotFrame >= 120) {
      b.shotCount++;
      b.lastShotFrame = S.frame;
      const hi = b.shotCount % 4 === 0;
      b.cooldown = 110 - fast * 12;
      b.recoil = 8;
      const mx = b.facing < 0 ? b.x - 12 : b.x + b.w + 2;
      /** @param {Game} S */
      proj(S, {
        x: mx,
        y: hi ? FLOOR - 40 : FLOOR - 12,
        vx: b.facing * (2.2 + fast * 0.2),
        w: 16,
        h: 7,
        kind: "doener",
        groundMode: "none",
      });
      S.sfx("shoot");
      emit(S, mx, hi ? FLOOR - 37 : FLOOR - 9, 6, ["#ffd23f", "#ff9a3c", "#888"], 1.5, 0, 14);
    }
  },
  weak: (S, b) => !b.frenzyTimer && (b.side === 0 || b.side === 2),
  /** @param {Game} S */
  hitBy(S, b) {
    if (b.side === 0) b.lapTimer = Math.max(b.lapTimer, 240);
    b.dir = S.player.x < b.x ? 1 : -1;
    b.pauseTimer = 30;
    b.cooldown = Math.max(b.cooldown, 90);
    say(b, ["Klonk!", "Meine Luke!", "GRRR!"][b.maxHp - b.hp - 1] || "Klonk!");
  },
  draw: drawPanzer,
};

/** @param {Game} S */
export function drawTank(S, x, y, w, face, recoil, f) {
  S.ctx.save();
  if (face > 0) {
    S.ctx.translate(2 * x + w, 0);
    S.ctx.scale(-1, 1);
  }
  S.ctx.fillStyle = "#4f7a3a";
  S.ctx.fillRect(x, y + 6, w, 12);
  S.ctx.fillStyle = "#3a5a2a";
  S.ctx.fillRect(x + w * 0.25, y - 4, w * 0.45, 12);
  S.ctx.fillRect(x - 16 + (recoil || 0), y, 30, 5);
  S.ctx.fillStyle = "#1a0b2e";
  for (let k = 0; k < Math.floor(w / 10); k++) {
    S.ctx.beginPath();
    S.ctx.arc(x + 6 + k * 10, y + 20, 4, 0, 7);
    S.ctx.fill();
    S.ctx.fillStyle = "#6b6f80";
    S.ctx.fillRect(x + 5 + k * 10, y + 19 + ((f / 4 + k) % 2), 2, 2);
    S.ctx.fillStyle = "#1a0b2e";
  }
  S.ctx.fillStyle = "#ffd23f";
  S.ctx.fillRect(x + w * 0.55, y - 1, 3, 3);
  S.ctx.restore();
}

/**
 * @param {Game} S
 * @param {Boss} b
 */
function drawPanzer(S, b) {
  if (blink(S, b)) return;
  S.ctx.save();
  deadFx(S, b);
  let x = b.x,
    y = b.y;
  if (b.side) {
    S.ctx.translate(b.x + b.w / 2 + [0, -3, 0, 3][b.side], b.y + b.h / 2 + (b.side === 2 ? 3 : 0));
    S.ctx.rotate([0, -Math.PI / 2, Math.PI, Math.PI / 2][b.side]);
    x = -32;
    y = -15;
  }
  S.ctx.save();
  if (b.facing > 0) {
    S.ctx.translate(2 * x + 64, 0);
    S.ctx.scale(-1, 1);
  }
  S.ctx.fillStyle = "#4f7a3a";
  S.ctx.fillRect(x, y + 8, 64, 14);
  S.ctx.fillStyle = "#3a5a2a";
  S.ctx.fillRect(x + 16, y - 4, 32, 14);
  S.ctx.fillRect(x - 18 + b.recoil, y + 1, 36, 6);
  S.ctx.fillStyle = "#ff4f9a";
  S.ctx.fillRect(x + 24, y - 9, 16, 5);
  S.ctx.fillStyle = "#ffd23f";
  S.ctx.fillRect(x + 30, y - 11, 4, 2);
  S.ctx.fillStyle = "#1a0b2e";
  for (let k = 0; k < 6; k++) {
    S.ctx.beginPath();
    S.ctx.arc(x + 6 + k * 10.4, y + 25, 5, 0, 7);
    S.ctx.fill();
  }
  S.ctx.fillStyle = "#fff";
  S.ctx.fillRect(x + 18, y, 6, 5);
  S.ctx.fillStyle = "#1a0b2e";
  S.ctx.fillRect(x + 18, y + 2, 3, 3);
  S.ctx.fillStyle = "#1a0b2e";
  S.ctx.fillRect(x + 17, y - 1, 8, 1);
  S.ctx.restore();
  S.ctx.restore();
}
