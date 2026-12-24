// @ts-check
// Auto-Spielart: Streckenhöhe, Schanzen, Nitro und Schritt
import { emit, float, shake } from "../fx.js";
import { die, finish } from "../death.js";
import { AU } from "../../audio/index.js";
import { FLOOR } from "../constants.js";
import { clampCam, flameState, hit, shrink } from "../util.js";
import { stepTires } from "../tires.js";

/* ---------- Spielschritt: Auto ---------- */
/** @param {Game} S */
export function trackY(S, x) {
  for (const s of S.track) {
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

/** @param {Game} S */
export function stepCar(S) {
  S.frame++;
  const targ = S.keys.R ? 4.8 : S.keys.L ? 1 : 2.6;
  if (S.car.onGround) S.car.vx += (targ - S.car.vx) * (targ < S.car.vx ? 0.05 : 0.035);
  S.car.boost = false;
  if (S.keys.J && S.car.onGround && !S.car.jumpHeld) {
    S.car.vy = Math.min(S.car.vy, 0) - 5;
    S.car.onGround = false;
    S.sfx("jump");
    emit(S, S.car.x, S.car.y, 6, ["#e8d8b0", "#fff"], 1.5, 0.05, 16);
  }
  if (!S.car.onGround && S.keys.J && S.car.nitro > 0 && S.car.airTime > 6 && (S.car.airNitro || 0) < 52) {
    /* Nitro pro Sprung begrenzt: weiter springen ja, ans Ende fliegen nein */
    S.car.vx = Math.min(6.4, S.car.vx + 0.13);
    S.car.vy -= 0.25;
    S.car.nitro = Math.max(0, S.car.nitro - 1.6);
    S.car.airNitro = (S.car.airNitro || 0) + 1.6;
    S.car.boost = true;
    if (!S.car.wasBoosting) S.sfx("nitro");
    emit(S, S.car.x - 18, S.car.y - 6, 2, ["#7ef9ff", "#ffffff", "#4fa8ff", "#ffd23f"], 1.2, 0, 16, 3);
    S.particles.push({
      x: S.car.x - 20,
      y: S.car.y - 6,
      vx: -S.car.vx * 0.6 - 2,
      vy: Math.random() - 0.5,
      gravity: 0,
      life: 12,
      maxLife: 12,
      color: "#ff9a3c",
      size: 4,
    });
  }
  S.car.wasBoosting = S.car.boost;
  S.car.jumpHeld = S.keys.J;
  if (S.car.onGround) S.car.airNitro = 0;
  S.nitroBottles.forEach((b) => {
    if (!b.collected && Math.abs(b.x - S.car.x) < 22 && Math.abs(b.y - (S.car.y - 12)) < 26) {
      b.collected = true;
      S.car.nitro = Math.min(100, S.car.nitro + 55);
      S.sfx("powerup");
      emit(S, b.x, b.y, 14, ["#7ef9ff", "#4fa8ff", "#ffffff"], 2.5, 0.05, 24);
      float(S, b.x, b.y - 16, "NITRO!", "#7ef9ff", true);
    }
  });
  if (S.car.onGround) {
    const nx = S.car.x + S.car.vx,
      gy = trackY(S, nx);
    if (gy === null) {
      S.car.onGround = false;
      S.car.x = nx;
      S.car.airTime = 0;
    } else if (gy < S.car.y - 14) {
      die(S, "Gegen die Wand!");
      return;
    } else {
      const nvy = gy - S.car.y;
      if (S.car.vy < -1 && nvy > S.car.vy + 1.4) {
        S.car.onGround = false;
        S.car.x = nx;
        S.car.y += S.car.vy;
        S.car.airTime = 0;
      } else {
        S.car.vy = nvy;
        S.car.y = gy;
        S.car.x = nx;
        S.car.angle += (Math.atan2(nvy, S.car.vx) - S.car.angle) * 0.4;
      }
    }
  } else {
    S.car.airTime = (S.car.airTime || 0) + 1;
    S.car.vy += 0.32;
    S.car.x += S.car.vx;
    S.car.y += S.car.vy;
    S.car.angle += (Math.max(-0.6, Math.min(0.6, Math.atan2(S.car.vy, S.car.vx) * 0.6)) - S.car.angle) * 0.08;
    const gy = trackY(S, S.car.x);
    if (gy !== null && S.car.y >= gy) {
      if (S.car.y - S.car.vy <= gy + 12) {
        const hard = S.car.vy > 6;
        S.car.y = gy;
        S.car.onGround = true;
        S.sfx("land");
        emit(S, S.car.x, gy, hard ? 14 : 7, ["#e8d8b0", "#ffffff", "#c8b890"], hard ? 2.5 : 1.5, 0.08, 20);
        if (hard) shake(S, 4, 8);
        S.car.vy = 0;
      } else {
        die(S, "Gegen die Wand!");
        return;
      }
    }
  }
  S.car.wheelAngle += S.car.vx * 0.25;
  if (S.car.y > 300) {
    die(S, "Abgestürzt!");
    return;
  }
  if (S.car.onGround && S.car.vx > 3.5 && S.frame % 3 === 0)
    emit(S, S.car.x - 14, S.car.y - 2, 1, ["rgba(232,216,176,.8)"], 0.6, -0.02, 16, 3);
  AU.engine(S.car.vx, S.car.boost);
  /** @type {Box} */
  const cb = { x: S.car.x - 15, y: S.car.y - 17, w: 30, h: 14 };
  S.spikes.forEach((s) => {
    const y = trackY(S, s.x + s.w / 2) ?? FLOOR;
    if (hit(cb, { x: s.x + 2, y: y - 10, w: s.w - 4, h: 10 })) die(S, "Platter Reifen!");
  });
  stepTires(S, cb);
  S.obstacles.forEach((o) => {
    const y = trackY(S, o.x + 7) ?? FLOOR;
    if (hit(cb, { x: o.x + 2, y: y - 14, w: 10, h: 14 })) die(S, o.kind === "fass" ? "Fass-Crash!" : "Kegel-Crash!");
  });
  S.flames.forEach((f) => {
    if (flameState(S, f) === 2) {
      const y = trackY(S, f.x + 8) ?? FLOOR,
        /** @type {Box} */
        b = { x: f.x, y: y - f.len, w: 16, h: f.len };
      if (hit(cb, shrink(b, 2))) die(S, "Gegrillt!");
    }
  });
  S.saws.forEach((w) => {
    const a = Math.sin((S.frame * 2 * Math.PI) / w.period + w.phase);
    w.x = w.centerX + w.ampX * a;
    w.y = w.centerY + w.ampY * a;
    const nx = Math.max(cb.x, Math.min(w.x, cb.x + cb.w)),
      ny = Math.max(cb.y, Math.min(w.y, cb.y + cb.h));
    if (Math.hypot(w.x - nx, w.y - ny) < w.radius - 2) die(S, "Zersägt!");
  });
  S.checkpoints.forEach((c) => {
    if (!c.active && S.car.x > c.x) {
      c.active = true;
      S.checkpoint = { x: c.x, y: 0 };
      S.sfx("ding");
      float(S, c.x, (trackY(S, c.x) ?? FLOOR) - 44, "Checkpoint!", "#7ef9ff");
      emit(S, c.x, (trackY(S, c.x) ?? FLOOR) - 30, 14, ["#ffd23f", "#7ef9ff", "#ff4f9a"], 2.5, 0.1, 30);
    }
  });
  if (S.car.x > S.level.finish) finish(S);
  S.cameraX += (clampCam(S, S.car.x - 130 + S.car.vx * 10) - S.cameraX) * 0.12;
}
