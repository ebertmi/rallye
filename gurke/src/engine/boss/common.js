// @ts-check
// Gemeinsame Boss-Grundlagen: Erzeugen, Sprechblasen, Geschosse, Treffer, Blinken, Todeseffekte
import { FLOOR, EASE, RAINBOW } from "../constants.js";
import { hit } from "../util.js";
import { emit, shake } from "../fx.js";
import { die } from "../death.js";
import { BOSS } from "./index.js";
import { stepBazooka, bossDown } from "../bazooka.js";

/* ---------- Bosse ---------- */
/**
 * @param {Game} S
 * @param {LevelBoss} o
 */
export function makeBoss(S, o) {
  const b = /** @type {Boss} */ ({
    kind: o.kind,
    hp: o.hp,
    maxHp: o.hp,
    invincibleTimer: 0,
    dead: 0,
    timer: 0,
    mode: "start",
    vx: 0,
    vy: 0,
    dir: -1,
    onGround: true,
    sayText: "",
    sayTimer: 0,
    phase: 1,
    ...BOSS[o.kind].init(S, o),
  });
  b.name = BOSS[o.kind].name;
  return b;
}

/**
 * @param {Boss} b
 * @param {string} t
 * @param {number} [n]
 */
export function say(b, t, n) {
  b.sayText = t;
  b.sayTimer = n || 70;
}

/**
 * @param {Game} S
 * @param {Partial<Projectile>} o
 */
export function proj(S, o) {
  const p = /** @type {Projectile} */ (
    Object.assign(
      /** @type {Projectile} */ ({
        vx: 0,
        vy: 0,
        gravity: 0,
        rotation: 0,
        spinSpeed: 0,
        w: 10,
        h: 10,
        life: 400,
        groundMode: "die",
        kind: "ball",
      }),
      o,
    )
  );
  p.vx *= EASE;
  p.vy *= EASE;
  p.gravity *= EASE * EASE;
  p.life = Math.round(p.life / EASE);
  S.projectiles.push(p);
}

/* alles 10 % langsamer, gleiche Flugbahn */
/**
 * @param {Game} S
 * @param {number} sx
 * @param {number} sy
 * @param {number} t
 * @param {string} kind
 * @param {Partial<Projectile>} [extra]
 * @param {number} [lead]
 */
export function aimed(S, sx, sy, t, kind, extra, lead) {
  const tx = S.player.x + 8 + S.player.vx * t * (lead ?? 0.8),
    ty = FLOOR - 10,
    g = 0.2;
  proj(
    S,
    Object.assign(
      /** @type {Partial<Projectile>} */ ({
        x: sx,
        y: sy,
        vx: (tx - sx) / t,
        vy: (ty - sy - 0.5 * g * t * t) / t,
        gravity: g,
        kind,
        spinSpeed: 0.3,
        w: 12,
        h: 8,
      }),
      extra || {},
    ),
  );
  S.sfx("throw");
}

/* Hoher, langsamer Bogenwurf auf die aktuelle Position (nie flach) */
/** @param {Game} S */
export function lob(S, sx, sy, kind) {
  const g = 0.18,
    vy = -5.2,
    ty = FLOOR - 10,
    t = (-vy + Math.sqrt(vy * vy + 2 * g * (ty - sy))) / g;
  const vx = Math.max(-2.2, Math.min(2.2, (S.player.x + 8 - sx) / t));
  proj(S, { x: sx, y: sy, vx, vy, gravity: g, kind, spinSpeed: 0.25, w: 12, h: 7 });
  S.sfx("throw");
}

/** @param {Game} S */
export function stepBossCommon(S) {
  const b = S.boss;
  stepBazooka(S);
  if (b.sayTimer) b.sayTimer--;
  if (b.hp > 0) {
    if (b.invincibleTimer) b.invincibleTimer--;
    BOSS[b.kind].update(S, b);
    /** @type {Box} */
    const bb = { x: b.x + 3, y: b.y, w: b.w - 6, h: b.h };
    /** @type {Box} */
    const pb = S.mode === "fly" ? { x: S.player.x + 6, y: S.player.y + 2, w: 22, h: 22 } : S.player;
    if (hit(pb, bb)) {
      const feet = pb.y + pb.h,
        above =
          b.side === 2
            ? b.y + b.h - pb.y < 16 && S.player.vy < -1
            : feet - b.y < 16 && S.player.vy > (S.mode === "fly" ? 0.2 : 1);
      const B = BOSS[b.kind];
      if (above && B.weak(S, b) && !b.invincibleTimer) {
        S.player.vy = S.mode === "fly" ? -4 : -8;
        S.player.bounceTimer = 14;
        if (b.side === 2) {
          S.player.y = b.y + b.h;
          S.player.vy = 3;
          S.player.bounceTimer = 0;
        } else if (S.mode !== "fly") S.player.y = b.y - S.player.h;
        emit(S, S.player.x + 8, b.y, 20, ["#ffd23f", "#ffffff", "#ff4f9a"], 3, 0.15, 30);
        bossDown(S, b);
      } else if (
        above &&
        (b.invincibleTimer ||
          (B.bouncy && B.bouncy(S, b)) ||
          (!B.weak(S, b) && !(B.spiky && B.spiky(S, b)) && S.mode !== "fly"))
      ) {
        S.player.vy = S.mode === "fly" ? -3 : -6;
        S.player.bounceTimer = 10;
        S.player.onGround = false;
        S.player.carryVx = S.player.x + 8 < b.x + b.w / 2 ? -3 : 3;
        S.sfx("stomp");
      } else if (!b.invincibleTimer && !(B.weak(S, b) && B.soft))
        die(S, b.kind === "prinzessin" ? "Totgeknuddelt!" : b.kind === "saege" ? "Zersägt!" : undefined);
    }
  } else if (b.dead) {
    b.dead--;
    if (S.knockout) {
      const t = ++S.knockout.timer;
      if (t === 18 || t === 36) {
        S.rings.push({
          x: S.knockout.x,
          y: S.knockout.y,
          radius: 4,
          maxRadius: 300,
          color: RAINBOW[t % 7],
          lineWidth: 5,
        });
        shake(S, 10, 24);
        S.flash = 6;
        S.sfx("boom");
        emit(S, S.knockout.x, S.knockout.y, 40, S.knockout.color.concat(RAINBOW), 7, 0.15, 70, 4);
      }
      if (t % 13 === 0 && t < 180) {
        const fx = S.cameraX + 40 + Math.random() * (S.viewWidth - 80),
          fy = 50 + Math.random() * 90,
          c1 = RAINBOW[Math.floor(Math.random() * 7)],
          c2 = RAINBOW[Math.floor(Math.random() * 7)];
        for (let k = 0; k < 40; k++) {
          const a = (k / 40) * Math.PI * 2,
            v = 2.6 + (k % 2) * 1.1;
          S.particles.push({
            x: fx,
            y: fy,
            vx: Math.cos(a) * v,
            vy: Math.sin(a) * v,
            gravity: 0.05,
            life: 55 + Math.random() * 20,
            maxLife: 75,
            color: k % 2 ? c1 : c2,
            size: 3,
          });
        }
        S.rings.push({ x: fx, y: fy, radius: 2, maxRadius: 46, color: c1, lineWidth: 2 });
        S.sfx(t % 26 ? "pop" : "boom");
      }
      if (t < 170)
        for (let k = 0; k < 3; k++)
          S.confetti.push({
            x: S.cameraX + Math.random() * S.viewWidth,
            y: -8 - Math.random() * 20,
            vx: (Math.random() - 0.5) * 0.8,
            vy: 1 + Math.random() * 1.6,
            angle: Math.random() * 6,
            spin: (Math.random() - 0.5) * 0.35,
            color: RAINBOW[Math.floor(Math.random() * 7)],
            life: 260,
          });
      if (t === 50) S.sfx("win");
    }
    if (b.dead % 8 === 0) {
      emit(
        S,
        b.x + Math.random() * b.w,
        b.y + Math.random() * b.h,
        14,
        ["#ffd23f", "#ff4f2a", "#ffffff", "#ff4f9a", "#7ef9ff"],
        3.5,
        0.05,
        40,
      );
      S.sfx("pop");
      shake(S, 3, 6);
    }
    if (b.dead === 0) {
      S.sfx("door");
      if (S.door) emit(S, S.door.x + 10, S.door.y - 14, 24, ["#ffd23f", "#ffffff"], 3, 0.05, 40);
    }
  }
}

/* Wurfgeschosse und Kugeln */
/** @param {Game} S */
export function stepProj(S) {
  const ground = S.mode === "fly" ? 250 : FLOOR;
  S.projectiles.forEach((p) => {
    if (p.warnTimer > 0) {
      p.warnTimer--;
      return;
    }
    if (p.accelX) p.vx += p.accelX;
    p.vy += p.gravity || (p.warnTimer === 0 ? 0.35 : 0);
    p.x += p.vx;
    p.y += p.vy;
    p.rotation += p.spinSpeed;
    p.life--;
    if (p.bobs) p.y = FLOOR - 12 - Math.abs(Math.sin(S.frame * 0.12)) * 26;
    if (p.explodes && Math.sign(p.vx) !== Math.sign(p.vx - p.accelX) && !p.returns) {
      p.returns = 1;
      p.y = p.y < FLOOR - 30 ? FLOOR - 14 : FLOOR - 44;
    }
    /* Plattformen schützen: fallende Geschosse zerschellen oben auf Plattformen statt durchzufallen */
    if (p.groundMode !== "none" && p.vy > 0 && S.mode !== "fly") {
      const ctr = p.kind === "wurst" || p.kind === "loeffel" || p.kind === "nudelholz",
        px = ctr ? p.x : p.x + p.w / 2,
        bot = ctr ? p.y + 3 : p.y + p.h;
      for (const m of S.movingPlatforms) {
        if (m.goneTimer || px < m.x - 2 || px > m.x + m.w + 2) continue;
        if (bot >= m.y && bot - p.vy <= m.y + 2) {
          p.life = 0;
          if (p.kind === "topf" || p.kind === "pfanne") S.sfx("clang");
          emit(S, px, m.y - 2, 6, ["#ffffff", "#cfd6e6", "#ffd23f"], 1.5, 0.15, 14);
          break;
        }
      }
      if (p.life <= 0) return;
    }
    if (p.groundMode !== "none" && p.y + p.h / 2 >= ground) {
      if (p.groundMode === "bounce" && Math.abs(p.vy) > 1.5) {
        p.y = ground - p.h / 2;
        p.vy = -p.vy * 0.6;
      } else {
        p.life = 0;
        if (p.kind === "topf" || p.kind === "pfanne") {
          S.sfx("clang");
          shake(S, 2, 6);
          emit(S, p.x + p.w / 2, ground - 4, 8, ["#cfd6e6", "#ffffff", "#ffd23f"], 2, 0.15, 18);
        } else
          emit(
            S,
            p.x,
            ground - 4,
            6,
            p.kind === "wurst"
              ? ["#a0522d", "#d9824a"]
              : p.kind === "tomate"
                ? ["#e8323c", "#ff8a8a"]
                : ["#ffffff", "#cfd6e6"],
            1.5,
            0.15,
            16,
          );
      }
    }
  });
  S.projectiles = S.projectiles.filter(
    (p) => p.life > 0 && p.x > S.cameraX - 80 && p.x < S.cameraX + S.viewWidth + 80 && p.y < 300,
  );
}

/**
 * @param {Game} S
 * @param {Box} pb
 */
export function hitProj(S, pb) {
  pb = { x: pb.x + 1, y: pb.y + 1, w: pb.w - 2, h: pb.h - 2 };
  S.projectiles.forEach((p) => {
    if (p.warnTimer > 0) return;
    /** @type {Box} */
    const box =
      p.kind === "wurst" || p.kind === "loeffel" || p.kind === "nudelholz"
        ? { x: p.x - 6, y: p.y - 3, w: 12, h: 6 }
        : { x: p.x + 1, y: p.y + 1, w: p.w - 2, h: p.h - 2 };
    if (hit(pb, box))
      die(
        S,
        {
          wurst: "Wurst-Treffer!",
          kugel: "Bumm!",
          doener: "Döner-Treffer!",
          shock: "Erdbeben!",
          tomate: "Ketchup!",
          loeffel: "Löffel-Bonk!",
          nudelholz: "Platt gerollt!",
          rolle: "Platt gerollt!",
          topf: "Topf auf den Kopf!",
          pfanne: "PFANNE!",
          brett: "Brett vorm Kopf!",
          becher: "Becher-Bonk!",
          lasso: "Eingefangen!",
          lippenstift: "Lippenstift-Treffer!",
          puder: "Puder-Wolke!",
          parfum: "Parfüm-Attacke!",
          tasche: "Handtaschen-Hieb!",
          herz: "Totgeknuddelt!",
          feder: "Federleicht… tot.",
          funke: "Funkenflug!",
          banane: "Bananen-Bonk!",
          apfel: "Apfel-Bonk!",
        }[p.kind],
      );
  });
}

/**
 * @param {Game} S
 * @param {Boss} b
 */
export function blink(S, b) {
  return b.invincibleTimer && S.frame % 6 < 3;
}

/**
 * @param {Game} S
 * @param {Boss} b
 */
export function deadFx(S, b) {
  if (b.hp <= 0) {
    const t = b.dead / 90;
    S.ctx.globalAlpha = Math.max(0, t);
    S.ctx.translate(b.x + b.w / 2, b.y + b.h);
    S.ctx.rotate((1 - t) * 0.6);
    S.ctx.scale(1 + (1 - t) * 0.4, Math.max(0.05, t));
    S.ctx.translate(-b.x - b.w / 2, -b.y - b.h);
  }
}
