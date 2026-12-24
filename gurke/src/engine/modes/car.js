// @ts-check
// Auto-Spielart: Streckenhöhe, Schanzen, Nitro und Schritt
import { emit, float, shake } from "../fx.js";
import { die, finish } from "../death.js";
import { sound } from "../../audio/index.js";
import { floorY } from "../constants.js";
import { clampCam, flameState, overlaps, shrink } from "../util.js";
import { stepTires } from "../tires.js";

/* ---------- Spielschritt: Auto ---------- */
/** @param {Game} game */
export function trackY(game, x) {
  for (const s of game.track) {
    if (x >= s[0][0] && x <= s[s.length - 1][0]) {
      for (let i = 0; i < s.length - 1; i++) {
        const a = s[i],
          b = s[i + 1];
        if (x >= a[0] && x <= b[0]) {
          if (b[0] === a[0]) return Math.min(a[1], b[1]);
          return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
        }
      }
    }
  }
  return null;
}

/** @param {Game} game */
export function stepCar(game) {
  game.frame++;
  const targ = game.keys.R ? 4.8 : game.keys.L ? 1 : 2.6;
  if (game.car.onGround) game.car.vx += (targ - game.car.vx) * (targ < game.car.vx ? 0.05 : 0.035);
  game.car.boost = false;
  if (game.keys.J && game.car.onGround && !game.car.jumpHeld) {
    game.car.vy = Math.min(game.car.vy, 0) - 5;
    game.car.onGround = false;
    game.sfx("jump");
    emit(game, game.car.x, game.car.y, 6, ["#e8d8b0", "#fff"], 1.5, 0.05, 16);
  }
  if (
    !game.car.onGround &&
    game.keys.J &&
    game.car.nitro > 0 &&
    game.car.airTime > 6 &&
    (game.car.airNitro || 0) < 52
  ) {
    /* Nitro pro Sprung begrenzt: weiter springen ja, ans Ende fliegen nein */
    game.car.vx = Math.min(6.4, game.car.vx + 0.13);
    game.car.vy -= 0.25;
    game.car.nitro = Math.max(0, game.car.nitro - 1.6);
    game.car.airNitro = (game.car.airNitro || 0) + 1.6;
    game.car.boost = true;
    if (!game.car.wasBoosting) game.sfx("nitro");
    emit(game, game.car.x - 18, game.car.y - 6, 2, ["#7ef9ff", "#ffffff", "#4fa8ff", "#ffd23f"], 1.2, 0, 16, 3);
    game.particles.push({
      x: game.car.x - 20,
      y: game.car.y - 6,
      vx: -game.car.vx * 0.6 - 2,
      vy: Math.random() - 0.5,
      gravity: 0,
      life: 12,
      maxLife: 12,
      color: "#ff9a3c",
      size: 4,
    });
  }
  game.car.wasBoosting = game.car.boost;
  game.car.jumpHeld = game.keys.J;
  if (game.car.onGround) game.car.airNitro = 0;
  game.nitroBottles.forEach((b) => {
    if (!b.collected && Math.abs(b.x - game.car.x) < 22 && Math.abs(b.y - (game.car.y - 12)) < 26) {
      b.collected = true;
      game.car.nitro = Math.min(100, game.car.nitro + 55);
      game.sfx("powerup");
      emit(game, b.x, b.y, 14, ["#7ef9ff", "#4fa8ff", "#ffffff"], 2.5, 0.05, 24);
      float(game, b.x, b.y - 16, "NITRO!", "#7ef9ff", true);
    }
  });
  if (game.car.onGround) {
    const nx = game.car.x + game.car.vx,
      gy = trackY(game, nx);
    if (gy === null) {
      game.car.onGround = false;
      game.car.x = nx;
      game.car.airTime = 0;
    } else if (gy < game.car.y - 14) {
      die(game, "Gegen die Wand!");
      return;
    } else {
      const nvy = gy - game.car.y;
      if (game.car.vy < -1 && nvy > game.car.vy + 1.4) {
        game.car.onGround = false;
        game.car.x = nx;
        game.car.y += game.car.vy;
        game.car.airTime = 0;
      } else {
        game.car.vy = nvy;
        game.car.y = gy;
        game.car.x = nx;
        game.car.angle += (Math.atan2(nvy, game.car.vx) - game.car.angle) * 0.4;
      }
    }
  } else {
    game.car.airTime = (game.car.airTime || 0) + 1;
    game.car.vy += 0.32;
    game.car.x += game.car.vx;
    game.car.y += game.car.vy;
    game.car.angle +=
      (Math.max(-0.6, Math.min(0.6, Math.atan2(game.car.vy, game.car.vx) * 0.6)) - game.car.angle) * 0.08;
    const gy = trackY(game, game.car.x);
    if (gy !== null && game.car.y >= gy) {
      if (game.car.y - game.car.vy <= gy + 12) {
        const hard = game.car.vy > 6;
        game.car.y = gy;
        game.car.onGround = true;
        game.sfx("land");
        emit(game, game.car.x, gy, hard ? 14 : 7, ["#e8d8b0", "#ffffff", "#c8b890"], hard ? 2.5 : 1.5, 0.08, 20);
        if (hard) shake(game, 4, 8);
        game.car.vy = 0;
      } else {
        die(game, "Gegen die Wand!");
        return;
      }
    }
  }
  game.car.wheelAngle += game.car.vx * 0.25;
  if (game.car.y > 300) {
    die(game, "Abgestürzt!");
    return;
  }
  if (game.car.onGround && game.car.vx > 3.5 && game.frame % 3 === 0)
    emit(game, game.car.x - 14, game.car.y - 2, 1, ["rgba(232,216,176,.8)"], 0.6, -0.02, 16, 3);
  sound.engine(game.car.vx, game.car.boost);
  /** @type {Box} */
  const cb = { x: game.car.x - 15, y: game.car.y - 17, w: 30, h: 14 };
  game.spikes.forEach((s) => {
    const y = trackY(game, s.x + s.w / 2) ?? floorY;
    if (overlaps(cb, { x: s.x + 2, y: y - 10, w: s.w - 4, h: 10 })) die(game, "Platter Reifen!");
  });
  stepTires(game, cb);
  game.obstacles.forEach((o) => {
    const y = trackY(game, o.x + 7) ?? floorY;
    if (overlaps(cb, { x: o.x + 2, y: y - 14, w: 10, h: 14 }))
      die(game, o.kind === "fass" ? "Fass-Crash!" : "Kegel-Crash!");
  });
  game.flames.forEach((f) => {
    if (flameState(game, f) === 2) {
      const y = trackY(game, f.x + 8) ?? floorY,
        /** @type {Box} */
        b = { x: f.x, y: y - f.len, w: 16, h: f.len };
      if (overlaps(cb, shrink(b, 2))) die(game, "Gegrillt!");
    }
  });
  game.saws.forEach((w) => {
    const a = Math.sin((game.frame * 2 * Math.PI) / w.period + w.phase);
    w.x = w.centerX + w.ampX * a;
    w.y = w.centerY + w.ampY * a;
    const nx = Math.max(cb.x, Math.min(w.x, cb.x + cb.w)),
      ny = Math.max(cb.y, Math.min(w.y, cb.y + cb.h));
    if (Math.hypot(w.x - nx, w.y - ny) < w.radius - 2) die(game, "Zersägt!");
  });
  game.checkpoints.forEach((c) => {
    if (!c.active && game.car.x > c.x) {
      c.active = true;
      game.checkpoint = { x: c.x, y: 0 };
      game.sfx("ding");
      float(game, c.x, (trackY(game, c.x) ?? floorY) - 44, "Checkpoint!", "#7ef9ff");
      emit(game, c.x, (trackY(game, c.x) ?? floorY) - 30, 14, ["#ffd23f", "#7ef9ff", "#ff4f9a"], 2.5, 0.1, 30);
    }
  });
  if (game.car.x > game.level.finish) finish(game);
  game.cameraX += (clampCam(game, game.car.x - 130 + game.car.vx * 10) - game.cameraX) * 0.12;
}
