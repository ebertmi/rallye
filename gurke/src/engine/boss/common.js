// @ts-check
// Gemeinsame Boss-Grundlagen: Erzeugen, Sprechblasen, Geschosse, Treffer, Blinken, Todeseffekte
import { floorY, ease, rainbowColors } from "../constants.js";
import { overlaps } from "../util.js";
import { emit, shake } from "../fx.js";
import { die } from "../death.js";
import { bossTypes } from "./index.js";
import { stepBazooka, bossDown } from "../bazooka.js";

/* ---------- Bosse ---------- */
/**
 * @param {Game} game
 * @param {LevelBoss} o
 */
export function makeBoss(game, o) {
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
    ...bossTypes[o.kind].init(game, o),
  });
  b.name = bossTypes[o.kind].name;
  return b;
}

/**
 * @param {Boss} boss
 * @param {string} t
 * @param {number} [n]
 */
export function bossSay(boss, t, n) {
  boss.sayText = t;
  boss.sayTimer = n || 70;
}

/**
 * @param {Game} game
 * @param {Partial<Projectile>} o
 */
export function spawnProjectile(game, o) {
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
  p.vx *= ease;
  p.vy *= ease;
  p.gravity *= ease * ease;
  p.life = Math.round(p.life / ease);
  game.projectiles.push(p);
}

/* alles 10 % langsamer, gleiche Flugbahn */
/**
 * @param {Game} game
 * @param {number} sx
 * @param {number} sy
 * @param {number} t
 * @param {string} kind
 * @param {Partial<Projectile>} [extra]
 * @param {number} [lead]
 */
export function aimed(game, sx, sy, t, kind, extra, lead) {
  const tx = game.player.x + 8 + game.player.vx * t * (lead ?? 0.8),
    ty = floorY - 10,
    g = 0.2;
  spawnProjectile(
    game,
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
  game.sfx("throw");
}

/* Hoher, langsamer Bogenwurf auf die aktuelle Position (nie flach) */
/** @param {Game} game */
export function lob(game, sx, sy, kind) {
  const g = 0.18,
    vy = -5.2,
    ty = floorY - 10,
    t = (-vy + Math.sqrt(vy * vy + 2 * g * (ty - sy))) / g;
  const vx = Math.max(-2.2, Math.min(2.2, (game.player.x + 8 - sx) / t));
  spawnProjectile(game, { x: sx, y: sy, vx, vy, gravity: g, kind, spinSpeed: 0.25, w: 12, h: 7 });
  game.sfx("throw");
}

/** @param {Game} game */
export function stepBossCommon(game) {
  const b = game.boss;
  stepBazooka(game);
  if (b.sayTimer) b.sayTimer--;
  if (b.hp > 0) {
    if (b.invincibleTimer) b.invincibleTimer--;
    bossTypes[b.kind].update(game, b);
    /** @type {Box} */
    const bb = { x: b.x + 3, y: b.y, w: b.w - 6, h: b.h };
    /** @type {Box} */
    const pb = game.mode === "fly" ? { x: game.player.x + 6, y: game.player.y + 2, w: 22, h: 22 } : game.player;
    if (overlaps(pb, bb)) {
      const feet = pb.y + pb.h,
        above =
          b.side === 2
            ? b.y + b.h - pb.y < 16 && game.player.vy < -1
            : feet - b.y < 16 && game.player.vy > (game.mode === "fly" ? 0.2 : 1);
      const bossType = bossTypes[b.kind];
      if (above && bossType.weak(game, b) && !b.invincibleTimer) {
        game.player.vy = game.mode === "fly" ? -4 : -8;
        game.player.bounceTimer = 14;
        if (b.side === 2) {
          game.player.y = b.y + b.h;
          game.player.vy = 3;
          game.player.bounceTimer = 0;
        } else if (game.mode !== "fly") game.player.y = b.y - game.player.h;
        emit(game, game.player.x + 8, b.y, 20, ["#ffd23f", "#ffffff", "#ff4f9a"], 3, 0.15, 30);
        bossDown(game, b);
      } else if (
        above &&
        (b.invincibleTimer ||
          (bossType.bouncy && bossType.bouncy(game, b)) ||
          (!bossType.weak(game, b) && !(bossType.spiky && bossType.spiky(game, b)) && game.mode !== "fly"))
      ) {
        game.player.vy = game.mode === "fly" ? -3 : -6;
        game.player.bounceTimer = 10;
        game.player.onGround = false;
        game.player.carryVx = game.player.x + 8 < b.x + b.w / 2 ? -3 : 3;
        game.sfx("stomp");
      } else if (!b.invincibleTimer && !(bossType.weak(game, b) && bossType.soft))
        die(game, b.kind === "prinzessin" ? "Totgeknuddelt!" : b.kind === "saege" ? "Zersägt!" : undefined);
    }
  } else if (b.dead) {
    b.dead--;
    if (game.knockout) {
      const t = ++game.knockout.timer;
      if (t === 18 || t === 36) {
        game.rings.push({
          x: game.knockout.x,
          y: game.knockout.y,
          radius: 4,
          maxRadius: 300,
          color: rainbowColors[t % 7],
          lineWidth: 5,
        });
        shake(game, 10, 24);
        game.flash = 6;
        game.sfx("boom");
        emit(game, game.knockout.x, game.knockout.y, 40, game.knockout.color.concat(rainbowColors), 7, 0.15, 70, 4);
      }
      if (t % 13 === 0 && t < 180) {
        const fx = game.cameraX + 40 + Math.random() * (game.viewWidth - 80),
          fy = 50 + Math.random() * 90,
          c1 = rainbowColors[Math.floor(Math.random() * 7)],
          c2 = rainbowColors[Math.floor(Math.random() * 7)];
        for (let k = 0; k < 40; k++) {
          const a = (k / 40) * Math.PI * 2,
            v = 2.6 + (k % 2) * 1.1;
          game.particles.push({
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
        game.rings.push({ x: fx, y: fy, radius: 2, maxRadius: 46, color: c1, lineWidth: 2 });
        game.sfx(t % 26 ? "pop" : "boom");
      }
      if (t < 170)
        for (let k = 0; k < 3; k++)
          game.confetti.push({
            x: game.cameraX + Math.random() * game.viewWidth,
            y: -8 - Math.random() * 20,
            vx: (Math.random() - 0.5) * 0.8,
            vy: 1 + Math.random() * 1.6,
            angle: Math.random() * 6,
            spin: (Math.random() - 0.5) * 0.35,
            color: rainbowColors[Math.floor(Math.random() * 7)],
            life: 260,
          });
      if (t === 50) game.sfx("win");
    }
    if (b.dead % 8 === 0) {
      emit(
        game,
        b.x + Math.random() * b.w,
        b.y + Math.random() * b.h,
        14,
        ["#ffd23f", "#ff4f2a", "#ffffff", "#ff4f9a", "#7ef9ff"],
        3.5,
        0.05,
        40,
      );
      game.sfx("pop");
      shake(game, 3, 6);
    }
    if (b.dead === 0) {
      game.sfx("door");
      if (game.door) emit(game, game.door.x + 10, game.door.y - 14, 24, ["#ffd23f", "#ffffff"], 3, 0.05, 40);
    }
  }
}

/* Wurfgeschosse und Kugeln */
/** @param {Game} game */
export function stepProj(game) {
  const ground = game.mode === "fly" ? 250 : floorY;
  game.projectiles.forEach((p) => {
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
    if (p.bobs) p.y = floorY - 12 - Math.abs(Math.sin(game.frame * 0.12)) * 26;
    if (p.explodes && Math.sign(p.vx) !== Math.sign(p.vx - p.accelX) && !p.returns) {
      p.returns = 1;
      p.y = p.y < floorY - 30 ? floorY - 14 : floorY - 44;
    }
    /* Plattformen schützen: fallende Geschosse zerschellen oben auf Plattformen statt durchzufallen */
    if (p.groundMode !== "none" && p.vy > 0 && game.mode !== "fly") {
      const ctr = p.kind === "wurst" || p.kind === "loeffel" || p.kind === "nudelholz",
        px = ctr ? p.x : p.x + p.w / 2,
        bot = ctr ? p.y + 3 : p.y + p.h;
      for (const m of game.movingPlatforms) {
        if (m.goneTimer || px < m.x - 2 || px > m.x + m.w + 2) continue;
        if (bot >= m.y && bot - p.vy <= m.y + 2) {
          p.life = 0;
          if (p.kind === "topf" || p.kind === "pfanne") game.sfx("clang");
          emit(game, px, m.y - 2, 6, ["#ffffff", "#cfd6e6", "#ffd23f"], 1.5, 0.15, 14);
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
          game.sfx("clang");
          shake(game, 2, 6);
          emit(game, p.x + p.w / 2, ground - 4, 8, ["#cfd6e6", "#ffffff", "#ffd23f"], 2, 0.15, 18);
        } else
          emit(
            game,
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
  game.projectiles = game.projectiles.filter(
    (p) => p.life > 0 && p.x > game.cameraX - 80 && p.x < game.cameraX + game.viewWidth + 80 && p.y < 300,
  );
}

/**
 * @param {Game} game
 * @param {Box} pb
 */
export function hitProj(game, pb) {
  pb = { x: pb.x + 1, y: pb.y + 1, w: pb.w - 2, h: pb.h - 2 };
  game.projectiles.forEach((p) => {
    if (p.warnTimer > 0) return;
    /** @type {Box} */
    const box =
      p.kind === "wurst" || p.kind === "loeffel" || p.kind === "nudelholz"
        ? { x: p.x - 6, y: p.y - 3, w: 12, h: 6 }
        : { x: p.x + 1, y: p.y + 1, w: p.w - 2, h: p.h - 2 };
    if (overlaps(pb, box))
      die(
        game,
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
 * @param {Game} game
 * @param {Boss} boss
 */
export function blink(game, boss) {
  return boss.invincibleTimer && game.frame % 6 < 3;
}

/**
 * @param {Game} game
 * @param {Boss} boss
 */
export function deadFx(game, boss) {
  if (boss.hp <= 0) {
    const t = boss.dead / 90;
    game.ctx.globalAlpha = Math.max(0, t);
    game.ctx.translate(boss.x + boss.w / 2, boss.y + boss.h);
    game.ctx.rotate((1 - t) * 0.6);
    game.ctx.scale(1 + (1 - t) * 0.4, Math.max(0.05, t));
    game.ctx.translate(-boss.x - boss.w / 2, -boss.y - boss.h);
  }
}
