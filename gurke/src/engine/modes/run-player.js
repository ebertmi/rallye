// @ts-check
// Jump'n'Run, Teil 1: Eingabe, Sprung, Gleiten, Extras (MEGA, Einmachglas)
import { JV, SPD } from "../constants.js";
import { emit, float, shake } from "../fx.js";
import { hit } from "../util.js";

/* Eingabe, Sprung, Doppelsprung, Gleiten, Extras */
/** @param {Game} S */
export function stepRunPlayer(S) {
  S.fr++;
  const flip = S.L.flip ? -1 : 1,
    dir = ((S.keys.R ? 1 : 0) - (S.keys.L ? 1 : 0)) * flip;
  S.P.vx += (dir * SPD - S.P.vx) * 0.55;
  if (Math.abs(S.P.vx) < 0.05) S.P.vx = 0;
  if (dir) S.P.face = dir;
  if (S.wind) S.P.vx += S.wind;
  if (S.P.ground) S.P.coy = 6;
  else if (S.P.coy > 0) S.P.coy--;
  if (S.L.gpad && S.gs > 0 && S.P.ground && S.P.x + S.P.w > S.L.gpad.from + 4 && S.P.x < S.L.gpad.to) {
    S.gs = -1;
    S.P.ground = false;
    S.P.vy = -2;
    S.sfx("flip");
    emit(S, S.P.x + 8, S.P.y + 24, 10, ["#7ef9ff", "#fff"], 2, 0, 20);
  }
  (S.L.rpads || []).forEach(({ from: a, to: b }) => {
    if (S.gs < 0 && S.P.ground && S.P.x + S.P.w > a + 4 && S.P.x < b) {
      S.gs = 1;
      S.P.ground = false;
      S.P.vy = 2;
      S.sfx("flip");
      emit(S, S.P.x + 8, S.P.y, 10, ["#7ef9ff", "#fff"], 2, 0, 20);
    }
  });
  (S.L.gpads || []).forEach(({ from: a, to: b }) => {
    if (S.gs > 0 && S.P.ground && S.P.x + S.P.w > a + 4 && S.P.x < b) {
      S.gs = -1;
      S.P.ground = false;
      S.P.vy = -2;
      S.sfx("flip");
      emit(S, S.P.x + 8, S.P.y + 24, 10, ["#7ef9ff", "#fff"], 2, 0, 20);
    }
  });
  if (S.keys.J && (S.P.ground || S.P.coy > 0) && !S.P.jl) {
    S.P.vy = JV * S.gs;
    S.P.ground = false;
    S.P.coy = 0;
    S.P.carry =
      S.P.on && /** @type {Board} */ (S.P.on).go && S.P.on.x < /** @type {Board} */ (S.P.on).x2
        ? /** @type {Board} */ (S.P.on).sp
        : S.P.on && S.TK.includes(/** @type {Tank} */ (S.P.on))
          ? /** @type {Tank} */ (S.P.on).dx
          : 0;
    S.P.on = null;
    S.P.sq = -6;
    S.sfx("jump");
    S.P.jl = 1;
    if (S.fr - (S.P.pupsT ?? -9999) > 600 && Math.random() < 0.07) {
      S.P.pupsT = S.fr;
      S.sfx("pups"); /* ab und zu ein kleiner Pups beim Springen */
      for (let k = 0; k < 14; k++)
        S.PT.push({
          x: S.P.x + 8 - S.P.face * 7 + (Math.random() - 0.5) * 6,
          y: (S.gs > 0 ? S.P.y + 21 : S.P.y + 3) + (Math.random() - 0.5) * 4,
          vx: -S.P.face * (0.2 + Math.random() * 0.6) + (Math.random() - 0.5) * 0.4,
          vy: (Math.random() - 0.5) * 0.4 + 0.2 * S.gs,
          g: -0.01 * S.gs,
          life: 50 + Math.random() * 30,
          max: 80,
          c: ["#b8e07a", "#9acd5a", "#d8f0a0", "#c8e890"][k % 4],
          s: 3 + Math.random() * 3,
        });
      float(
        S,
        Math.max(S.cam + 75, Math.min(S.cam + S.VW - 75, S.P.x + 8)),
        S.P.y - 16,
        "Upsi! Gurkenduft für euch",
        "#c8f08a",
      );
    }
  } else if (S.PW.dj && S.keys.J && !S.P.jl && !S.P.ground && S.P.dj) {
    S.P.dj = 0;
    S.P.vy = S.gs * Math.max(-15, Math.min(JV * 0.88, S.P.vy * S.gs + JV * 0.45));
    /* schnell nach oben (z. B. vom Trampolin): Doppelsprung legt noch etwas drauf statt zu bremsen */ S.P.sq = -6;
    S.P.bnc = S.P.vy * S.gs < -10 ? 12 : 0;
    S.sfx("jump");
    S.P.jl = 1;
    S.P.spin = 16;
    emit(S, S.P.x + 8, S.gs > 0 ? S.P.y + 24 : S.P.y, 10, ["#ffffff", "#7ef9ff", "#ffd23f"], 2, 0.05, 18);
  }
  if (S.P.ground) S.P.dj = 1;
  if (!S.keys.J) S.P.jl = 0;
  if (S.keys.J && S.P.ground) S.P.jl = 0;
  if (!S.P.ground && S.P.carry) S.P.x += S.P.carry;
  if (S.P.bnc) S.P.bnc--;
  else if (!S.keys.J && S.P.vy * S.gs < -3) S.P.vy = -3 * S.gs;
  S.P.vy = Math.max(
    -16,
    Math.min(S.P.vy + S.G * S.gs, 10),
  ); /* nach oben bis 16 (Trampolin + Doppelsprung), nach unten höchstens 10 */
  S.P.glide = S.PW.glide && S.keys.J && !S.P.ground && S.P.vy * S.gs > 1.1 && !S.P.bnc;
  if (S.P.glide) {
    S.P.vy = 1.1 * S.gs;
    if (S.fr % 4 === 0)
      S.PT.push({
        x: S.P.x + 8 - S.P.face * 6,
        y: S.P.y + (S.gs > 0 ? 4 : 20),
        vx: -S.P.face * 0.4,
        vy: -0.3 * S.gs,
        g: 0,
        life: 16,
        max: 16,
        c: "rgba(255,255,255,.7)",
        s: 2,
      });
  }
  if (S.inv > 0) S.inv--;
  if (S.P.spin > 0) S.P.spin--;
  if (S.MEGA && !S.MEGA.got && hit(S.P, { x: S.MEGA.x - 10, y: S.MEGA.y - 12, w: 20, h: 24 })) {
    S.MEGA.got = true;
    S.megaT = 300;
    S.P.y -= 48;
    S.P.w = 48;
    S.P.h = 72;
    S.P.vy = -4;
    S.P.ground = false;
    S.sfx("win");
    shake(S, 6, 20);
    S.flash = 8;
    emit(S, S.P.x + 24, S.P.y + 36, 40, ["#3fae4f", "#7fd66b", "#ffd23f", "#ffffff"], 4, 0.1, 40);
    float(S, S.P.x + 24, S.P.y - 10, "MEGA-GURKE!", "#7fd66b", true);
  }
  if (S.megaT > 0 && --S.megaT === 0) {
    S.P.w = 16;
    S.P.h = 24;
    S.P.y += 48;
    S.sfx("flip");
    emit(S, S.P.x + 8, S.P.y + 12, 20, ["#3fae4f", "#ffffff"], 2.5, 0.05, 24);
    float(S, S.P.x + 8, S.P.y - 10, "Wieder klein!", "#fff");
  }
  if (S.JAR && S.jarSt === 0 && hit(S.P, { x: S.JAR.x - 7, y: S.JAR.y - 9, w: 14, h: 18 })) {
    S.jarSt = 1;
    S.sfx("jar");
    float(S, S.JAR.x, S.JAR.y - 14, "EINMACHGLAS!", "#7ef9ff", true);
    emit(S, S.JAR.x, S.JAR.y, 12, ["#bfefff", "#ffffff"], 2, 0.05, 24);
    if (S.ui.jar) S.ui.jar(1);
  }
  if (S.P.sq < 0) S.P.sq++;
  else if (S.P.sq > 0) S.P.sq--;
}
