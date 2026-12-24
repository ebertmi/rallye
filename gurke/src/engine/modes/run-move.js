// @ts-check
// Jump'n'Run, Teil 3: Bewegung und Kollision der Gurke
import { FLOOR } from "../constants.js";
import { emit, shake } from "../fx.js";
import { hit } from "../util.js";
import { die } from "../death.js";
import { solids } from "./run.js";

/* Bewegung + Kollision (inkl. Klettern, Panzer überrollt) */
/** @param {Game} S */
export function stepRunMove(S) {
  const flip = S.L.flip ? -1 : 1;
  /* Bewegung + Kollision */
  if (S.P.drop > 0) S.P.drop--;
  if (
    S.L.tower &&
    S.keys.F &&
    S.P.ground &&
    S.gs > 0 &&
    S.F.some((f) => f.h === 10 && Math.abs(f.y - S.P.y - S.P.h) < 1.5 && S.P.x + S.P.w > f.x && S.P.x < f.x + f.w)
  ) {
    S.P.drop = 12;
    S.P.ground = false;
    S.P.y += 2;
    S.P.vy = 1;
  }
  const S2 = solids(S),
    wasGround = S.P.ground,
    vyBefore = S.P.vy;
  S.P.x += S.P.vx;
  S.P.x = Math.max(S.L.chase ? S.cam - 30 : 0, Math.min(S.W - S.P.w, S.P.x));
  if (S.BS) S.P.x = Math.max(0, Math.min(S.VW - S.P.w, S.P.x));
  if (S.L.climb) {
    /* an den Seiten hochklettern: gegen die Wand drücken; oben geht es kopfüber an der Decke weiter */
    const push = (S.P.x <= 0.5 && S.keys.L) || (S.P.x >= S.VW - S.P.w - 0.5 && S.keys.R);
    if (!push) S.P.clk = 0; /* nach dem Umklappen erst Taste loslassen, sonst klettert man gleich wieder zurück */
    S.P.climb = push && !S.P.clk;
    if (S.P.climb) {
      S.P.vy = -2.2 * S.gs;
      S.P.dj = 1;
      S.P.bnc = 0;
      if (S.fr % 10 === 0)
        emit(S, S.P.x < 10 ? S.P.x + 2 : S.P.x + S.P.w - 2, S.P.y + 12, 2, ["#ffffff", "#e8e8ff"], 0.6, 0, 12, 2);
      if (S.gs > 0 && S.P.y <= (S.L.roofY || 40) + 1) {
        S.gs = -1;
        S.P.y = S.L.roofY || 40;
        S.P.vy = 0;
        S.P.clk = 1;
        S.sfx("flip");
      } else if (S.gs < 0 && S.P.y + S.P.h >= FLOOR - 1) {
        S.gs = 1;
        S.P.y = FLOOR - S.P.h;
        S.P.vy = 0;
        S.P.clk = 1;
        S.sfx("flip");
      }
    }
  }
  S2.forEach((s) => {
    if (!s.mp && hit(S.P, s)) {
      if (S.P.x + S.P.w / 2 < s.x + s.w / 2) S.P.x = s.x - S.P.w;
      else S.P.x = s.x + s.w;
    }
  });
  S.P.y += S.P.vy;
  S.P.ground = false;
  S.P.on = null;
  S2.forEach((s) => {
    if (s.mp) {
      if (s.f && S.P.drop > 0)
        return; /* Turm: mit ↓ durch die Plattform fallen */ /* Tomaten-Plattformen: nur von oben betretbar, schieben nie zur Seite */
      if (!hit(S.P, s)) return;
      const ok =
        S.gs > 0 ? S.P.vy >= 0 && S.P.y + S.P.h - S.P.vy <= s.y + 8 : S.P.vy <= 0 && S.P.y - S.P.vy >= s.y + s.h - 8;
      if (!ok) return;
    }
    if (hit(S.P, s)) {
      if (S.P.vy * S.gs > 0 || (S.gs > 0 ? S.P.vy > 0 : S.P.vy < 0)) {
        if (S.gs > 0) {
          S.P.y = s.y - S.P.h;
        } else {
          S.P.y = s.y + s.h;
        }
        S.P.vy = 0;
        S.P.ground = true;
        S.P.carry = 0;
        S.P.on = s.b || null;
        if (s.f && s.f.t === -1 && !s.f.st) {
          s.f.st = 1;
          S.sfx("shake");
        }
      } else {
        if (S.gs > 0) S.P.y = s.y + s.h;
        else S.P.y = s.y - S.P.h;
        S.P.vy = 0;
      }
    }
  });
  if (S.P.ground && !wasGround && Math.abs(vyBefore) > 3) {
    S.P.sq = 6;
    S.sfx("land");
    emit(S, S.P.x + 8, S.gs > 0 ? S.P.y + 24 : S.P.y, 5, ["#ffffff", "#e8e8ff"], 1, 0.05, 12, 2);
  }
  if (S.P.ground && Math.abs(S.P.vx) > 1 && S.fr % 8 === 0)
    emit(
      S,
      S.P.x + 8 - S.P.face * 6,
      S.gs > 0 ? S.P.y + 23 : S.P.y + 1,
      1,
      ["rgba(255,255,255,.6)"],
      0.5,
      -0.02,
      14,
      2,
    );
  /* Panzer überrollt */
  S.TK.forEach((t) => {
    if (t.dx && S.P.y + S.P.h > t.y + 6 && S.P.y < t.y + t.h) {
      const side =
        t.dx > 0
          ? S.P.x >= t.x + t.w - 1 && S.P.x <= t.x + t.w + 2
          : S.P.x + S.P.w <= t.x + 1 && S.P.x + S.P.w >= t.x - 2;
      if (side) die(S, "Überrollt!");
    }
  });
}
