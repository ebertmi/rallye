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
  for (const s of S.TRK) {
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
  S.fr++;
  const targ = S.keys.R ? 4.8 : S.keys.L ? 1 : 2.6;
  if (S.C.ground) S.C.vx += (targ - S.C.vx) * (targ < S.C.vx ? 0.05 : 0.035);
  S.C.boost = false;
  if (S.keys.J && S.C.ground && !S.C.jheld) {
    S.C.vy = Math.min(S.C.vy, 0) - 5;
    S.C.ground = false;
    S.sfx("jump");
    emit(S, S.C.x, S.C.y, 6, ["#e8d8b0", "#fff"], 1.5, 0.05, 16);
  }
  if (!S.C.ground && S.keys.J && S.C.nitro > 0 && S.C.air > 6 && (S.C.airNit || 0) < 52) {
    /* Nitro pro Sprung begrenzt: weiter springen ja, ans Ende fliegen nein */
    S.C.vx = Math.min(6.4, S.C.vx + 0.13);
    S.C.vy -= 0.25;
    S.C.nitro = Math.max(0, S.C.nitro - 1.6);
    S.C.airNit = (S.C.airNit || 0) + 1.6;
    S.C.boost = true;
    if (!S.C.wasBoost) S.sfx("nitro");
    emit(S, S.C.x - 18, S.C.y - 6, 2, ["#7ef9ff", "#ffffff", "#4fa8ff", "#ffd23f"], 1.2, 0, 16, 3);
    S.PT.push({
      x: S.C.x - 20,
      y: S.C.y - 6,
      vx: -S.C.vx * 0.6 - 2,
      vy: Math.random() - 0.5,
      g: 0,
      life: 12,
      max: 12,
      c: "#ff9a3c",
      s: 4,
    });
  }
  S.C.wasBoost = S.C.boost;
  S.C.jheld = S.keys.J;
  if (S.C.ground) S.C.airNit = 0;
  S.NB.forEach((b) => {
    if (!b.got && Math.abs(b.x - S.C.x) < 22 && Math.abs(b.y - (S.C.y - 12)) < 26) {
      b.got = true;
      S.C.nitro = Math.min(100, S.C.nitro + 55);
      S.sfx("powerup");
      emit(S, b.x, b.y, 14, ["#7ef9ff", "#4fa8ff", "#ffffff"], 2.5, 0.05, 24);
      float(S, b.x, b.y - 16, "NITRO!", "#7ef9ff", true);
    }
  });
  if (S.C.ground) {
    const nx = S.C.x + S.C.vx,
      gy = trackY(S, nx);
    if (gy === null) {
      S.C.ground = false;
      S.C.x = nx;
      S.C.air = 0;
    } else if (gy < S.C.y - 14) {
      die(S, "Gegen die Wand!");
      return;
    } else {
      const nvy = gy - S.C.y;
      if (S.C.vy < -1 && nvy > S.C.vy + 1.4) {
        S.C.ground = false;
        S.C.x = nx;
        S.C.y += S.C.vy;
        S.C.air = 0;
      } else {
        S.C.vy = nvy;
        S.C.y = gy;
        S.C.x = nx;
        S.C.ang += (Math.atan2(nvy, S.C.vx) - S.C.ang) * 0.4;
      }
    }
  } else {
    S.C.air = (S.C.air || 0) + 1;
    S.C.vy += 0.32;
    S.C.x += S.C.vx;
    S.C.y += S.C.vy;
    S.C.ang += (Math.max(-0.6, Math.min(0.6, Math.atan2(S.C.vy, S.C.vx) * 0.6)) - S.C.ang) * 0.08;
    const gy = trackY(S, S.C.x);
    if (gy !== null && S.C.y >= gy) {
      if (S.C.y - S.C.vy <= gy + 12) {
        const hard = S.C.vy > 6;
        S.C.y = gy;
        S.C.ground = true;
        S.sfx("land");
        emit(S, S.C.x, gy, hard ? 14 : 7, ["#e8d8b0", "#ffffff", "#c8b890"], hard ? 2.5 : 1.5, 0.08, 20);
        if (hard) shake(S, 4, 8);
        S.C.vy = 0;
      } else {
        die(S, "Gegen die Wand!");
        return;
      }
    }
  }
  S.C.wheel += S.C.vx * 0.25;
  if (S.C.y > 300) {
    die(S, "Abgestürzt!");
    return;
  }
  if (S.C.ground && S.C.vx > 3.5 && S.fr % 3 === 0)
    emit(S, S.C.x - 14, S.C.y - 2, 1, ["rgba(232,216,176,.8)"], 0.6, -0.02, 16, 3);
  AU.engine(S.C.vx, S.C.boost);
  /** @type {Box} */
  const cb = { x: S.C.x - 15, y: S.C.y - 17, w: 30, h: 14 };
  S.SP.forEach((s) => {
    const y = trackY(S, s.x + s.w / 2) ?? FLOOR;
    if (hit(cb, { x: s.x + 2, y: y - 10, w: s.w - 4, h: 10 })) die(S, "Platter Reifen!");
  });
  stepTires(S, cb);
  S.OB.forEach((o) => {
    const y = trackY(S, o.x + 7) ?? FLOOR;
    if (hit(cb, { x: o.x + 2, y: y - 14, w: 10, h: 14 })) die(S, o.kind === "fass" ? "Fass-Crash!" : "Kegel-Crash!");
  });
  S.FL.forEach((f) => {
    if (flameState(S, f) === 2) {
      const y = trackY(S, f.x + 8) ?? FLOOR,
        /** @type {Box} */
        b = { x: f.x, y: y - f.len, w: 16, h: f.len };
      if (hit(cb, shrink(b, 2))) die(S, "Gegrillt!");
    }
  });
  S.SW.forEach((w) => {
    const a = Math.sin((S.fr * 2 * Math.PI) / w.per + w.ph);
    w.x = w.cx + w.ax * a;
    w.y = w.cy + w.ay * a;
    const nx = Math.max(cb.x, Math.min(w.x, cb.x + cb.w)),
      ny = Math.max(cb.y, Math.min(w.y, cb.y + cb.h));
    if (Math.hypot(w.x - nx, w.y - ny) < w.r - 2) die(S, "Zersägt!");
  });
  S.CPS.forEach((c) => {
    if (!c.on && S.C.x > c.x) {
      c.on = true;
      S.cpt = { x: c.x, y: 0 };
      S.sfx("ding");
      float(S, c.x, (trackY(S, c.x) ?? FLOOR) - 44, "Checkpoint!", "#7ef9ff");
      emit(S, c.x, (trackY(S, c.x) ?? FLOOR) - 30, 14, ["#ffd23f", "#7ef9ff", "#ff4f9a"], 2.5, 0.1, 30);
    }
  });
  if (S.C.x > S.L.finish) finish(S);
  S.cam += (clampCam(S, S.C.x - 130 + S.C.vx * 10) - S.cam) * 0.12;
}
