// @ts-check
// Jump'n'Run, Teil 4: Gefahren, Boss, Einsammeln, Checkpoints, Ziel
import { FLOOR, SPLC } from "../constants.js";
import { emit, float, shake, splat } from "../fx.js";
import { flameBox, flameState, hit } from "../util.js";
import { hitProj, stepBossCommon } from "../boss/common.js";
import { die, finish } from "../death.js";
import { stepTires } from "../tires.js";

/* Gefahren, Boss, Essiggürkchen, Trampoline, Checkpoints, Tür */
/** @param {Game} S */
export function stepRunHazards(S) {
  if (S.P.y > 250 || (S.P.y < -50 && !S.L.tower)) die(S, S.P.y > 250 ? "Abgestürzt!" : "Ins All!");
  if (S.L.chase && S.P.x < S.cam - 12) die(S, S.L.chaser === "evelyn" ? "Weggeknuddelt!" : "Zu langsam!");
  if (S.L.water && S.P.y + S.P.h > FLOOR + 8) die(S, "Platsch!");
  /** @type {Box} */
  const pb = { x: S.P.x + 3, y: S.P.y + 3, w: S.P.w - 6, h: S.P.h - 4 };
  S.SW.forEach((w) => {
    const nx = Math.max(S.P.x + 3, Math.min(w.x, S.P.x + S.P.w - 3)),
      ny = Math.max(S.P.y + 3, Math.min(w.y, S.P.y + S.P.h - 3));
    if (Math.hypot(w.x - nx, w.y - ny) < w.r - 3) die(S, w.kind === "fish" ? "Fischfutter!" : "Zersägt!");
  });
  S.FL.forEach((f) => {
    if (flameState(S, f) === 2) {
      const b = flameBox(f);
      if (hit(pb, { x: b.x + 2, y: b.y + 3, w: b.w - 4, h: b.h - 3 })) die(S, "Gegrillt!");
    }
  });
  (S.L.rspikes || []).forEach(({ from: a, to: b }) => {
    if (hit(S.P, { x: a + 2, y: 40, w: b - a - 4, h: 9 })) die(S);
  });
  if (S.L.ceil && S.P.y < S.L.ceil) die(S, "Kopfnuss!");
  S.SP.forEach((s) => {
    if (s.h > 3 && hit(S.P, { x: s.x + 2, y: s.y - s.h, w: s.w - 4, h: s.h })) die(S, "Pieks!");
  });
  S.TRS.forEach((tr) =>
    tr.apples.forEach((a) => {
      if (a.st === 2 && hit(pb, { x: a.x - 5, y: a.y - 5, w: 10, h: 10 })) die(S, "Apfel-Bonk!");
    }),
  );
  S.FO.forEach((o) => {
    if (o.dead) return;
    /** @type {Box} */
    const ob = { x: o.x, y: o.kind === "biene" ? o.yy : o.y - o.h, w: o.w, h: o.h };
    if (hit(pb, ob)) {
      if (S.megaT > 0 || (o.kind !== "igel" && S.P.vy > 1 && S.P.y + S.P.h - ob.y < 12)) {
        o.dead = 1;
        if (!S.megaT) {
          S.P.vy = -6.5;
          S.P.bnc = 10;
        }
        S.sfx("squish");
        splat(S, o.x + 9, ob.y + 10, SPLC[o.kind] || SPLC.zwiebel, false);
        shake(S, 2, 5);
        float(S, o.x + 9, ob.y - 6, "SPLATT!", "#fff");
      } else
        die(
          S,
          o.kind === "igel"
            ? "Stachelig!"
            : o.kind === "biene"
              ? "Gestochen!"
              : o.kind === "knoblauch"
                ? "Knoblauch-Atem!"
                : o.kind === "tomatino"
                  ? "Tomaten-Rempler!"
                  : "Zwiebel-Tränen!",
        );
    }
  });
  hitProj(S, pb);
  stepTires(S, pb);
  /* Boss */
  if (S.BS) {
    stepBossCommon(S);
  }
  /* Essiggürkchen einsammeln */
  S.PK.forEach((k) => {
    if (!k.got && hit(S.P, { x: k.x - 7, y: k.y - 9, w: 14, h: 18 })) {
      k.got = true;
      S.pickles++;
      S.sfx("ding");
      emit(S, k.x, k.y, 10, ["#7fd66b", "#3fae4f", "#ffffff", "#ffd23f"], 2, 0.05, 22);
      float(S, k.x, k.y - 14, "+2 ✨", "#7fd66b");
    }
  });
  /* Trampoline */
  S.TRA.forEach((t) => {
    if (t.sq) t.sq--;
    if (
      S.gs > 0 &&
      S.P.vy >= 0 &&
      S.P.x + S.P.w > t.x - 13 &&
      S.P.x < t.x + 13 &&
      S.P.y + S.P.h >= t.y - 8 &&
      S.P.y + S.P.h <= t.y + 6
    ) {
      S.P.y = t.y - 8 - S.P.h;
      S.P.vy = -13.2;
      S.P.ground = false;
      S.P.on = null;
      S.P.bnc = 18;
      S.P.dj = 1;
      S.P.sq = -8;
      t.sq = 12;
      S.sfx("boing");
      emit(S, t.x, t.y - 6, 8, ["#ff4f9a", "#ffffff", "#7ef9ff"], 1.8, 0.1, 18);
    }
  });
  /* Checkpoints */
  S.CPS.forEach((c) => {
    if (!c.on && (S.L.tower ? Math.abs(S.P.x + 8 - c.x) < 40 && Math.abs(S.P.y + S.P.h - c.y) < 20 : S.P.x > c.x)) {
      c.on = true;
      S.cpt = { x: c.x, y: c.y };
      S.sfx("ding");
      emit(S, c.x + 4, c.y - 30, 14, ["#ffd23f", "#7ef9ff", "#ff4f9a"], 2.5, 0.1, 30);
      float(S, c.x, c.y - 44, "Checkpoint!", "#7ef9ff");
    }
  });
  /* Tür */
  if (S.D && !(S.BS && (S.BS.hp > 0 || S.BS.dead)) && !S.D.moving && !(S.D.hops.length && S.D.hops[0][0] === "near")) {
    if (hit(S.P, { x: S.D.x, y: S.D.y - 28, w: 20, h: 28 })) finish(S);
  }
}
