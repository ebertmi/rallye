// @ts-check
// Teppich-Spielart: Schritt mit Scroll und Boss-Finale
import { die, finish } from "../death.js";
import { float } from "../fx.js";
import { EASE, VH } from "../constants.js";
import { hit, shrink } from "../util.js";
import { hitProj, proj, stepBossCommon, stepProj } from "../boss/common.js";

/* ---------- Spielschritt: Teppich ---------- */
/** @param {Game} S */
export function stepFly(S) {
  S.fr++;
  if (!S.BS) S.cam = Math.min(S.W - S.VW, S.cam + (S.L.scroll || 1.2) * 0.9);
  const dx = (S.keys.R ? 1 : 0) - (S.keys.L ? 1 : 0);
  S.P.vx += (dx * 2.2 - S.P.vx) * 0.25;
  S.P.x += S.P.vx + (S.BS ? 0 : (S.L.scroll || 1.2) * 0.9); /* am Ende treibt der Teppich von selbst zur Flagge */
  if (S.keys.J) S.P.vy = Math.max(-2.8, S.P.vy - 0.32);
  else S.P.vy = Math.min(S.L.sink || 2.4, S.P.vy + (S.L.sink ? 0.1 : 0.15));
  S.P.y += S.P.vy;
  if (S.P.y < 6) {
    S.P.y = 6;
    S.P.vy = 0;
  }
  S.P.tilt += (S.P.vy * 0.06 + S.P.vx * 0.03 - S.P.tilt) * 0.2;
  S.P.x = Math.max(S.cam + 2, Math.min(S.cam + S.VW - 36, S.P.x));
  if (S.fr % 3 === 0)
    S.PT.push({
      x: S.P.x + 2,
      y: S.P.y + 24,
      vx: -1,
      vy: (Math.random() - 0.5) * 0.4,
      g: 0,
      life: 18,
      max: 18,
      c: ["#ffd23f", "#ff4f9a", "#7ef9ff"][S.fr % 3],
      s: 2,
    });
  /** @type {Box} */
  const pb = { x: S.P.x + 9, y: S.P.y + 5, w: 17, h: 17 }; /* großzügige Trefferbox */
  if (S.BS && S.BS.hp <= 0 && S.P.y + 30 > (S.L.sea || 216)) {
    S.P.y = (S.L.sea || 216) - 30;
    if (S.P.vy > 0) S.P.vy = 0;
  } else if (S.P.y + 24 > (S.L.sea || 216)) die(S, "Platsch!"); /* Boss besiegt: Boden wird fest */
  if (S.bt > 0) S.bt--;
  if (S.btCd > 0) S.btCd--;
  if (S.keys.F && !S.P.fk && !S.P.baz && !S.bt && S.btN > 0) {
    S.btN--;
    S.bt = 90;
    S.btCd = 60;
    S.sfx("flip");
    float(S, S.P.x + 17, S.P.y - 8, "ZEITLUPE! (" + S.btN + " übrig)", "#7ef9ff", true);
    if (S.ui.arm) S.ui.arm(S.btN, "⏳");
  } /* von Hand: F, ↓ oder ⏳-Knopf */
  S.P.fk = S.keys.F;
  const tf = (S.bt > 0 ? 0.35 : 1) * (S.L.boss ? 1 : 0.8); /* Teppich-Level: Vögel 20 % langsamer */
  if (
    !S.bt &&
    !S.btCd &&
    S.btN > 0 &&
    S.BI.some(
      (b) =>
        b.act &&
        !b.dead &&
        ((b.kind === "d" && b.st === 2) || b.kind === "s") &&
        b.x > S.P.x - 10 &&
        Math.hypot(b.x - S.P.x - 17, b.y - S.P.y - 12) < 95,
    )
  ) {
    S.btN--;
    S.bt = 80;
    S.btCd = 150;
    S.sfx("flip");
    float(S, S.P.x + 17, S.P.y - 8, "ZEITLUPE! (" + S.btN + " übrig)", "#7ef9ff", true);
    if (S.ui.arm) S.ui.arm(S.btN, "⏳");
  }
  S.BI.forEach((b) => {
    if (b.dead) return;
    const ox = b.x,
      oy = b.y;
    if (!b.act && b.x < S.cam + S.VW + 30) {
      b.act = true;
      if (Math.random() < 0.5) S.sfx("bird");
    }
    if (!b.act) return;
    if (b.kind === "w") {
      b.x -= b.sp * EASE;
      b.y = b.y0 + Math.sin(S.fr * 0.05 + b.ph) * 24;
    } else if (b.kind === "s") {
      b.x -= b.sp * 1.8 * EASE;
    } else if (b.kind === "d") {
      if (b.st === 0) {
        b.x -= b.sp;
        b.y = b.y0 + Math.sin(S.fr * 0.08 + b.ph) * 6;
        if (b.x - S.P.x < 150) {
          b.st = 1;
          b.t = 22;
          S.sfx("caw");
        }
      } else if (b.st === 1) {
        b.x -= b.sp * 0.3;
        if (--b.t <= 0) {
          b.st = 2;
          const ddx = S.P.x + 17 - b.x,
            ddy = S.P.y + 12 - b.y,
            d = Math.hypot(ddx, ddy) || 1;
          const ds = S.L.boss ? 4.2 : 3.6;
          b.vx = (ddx / d) * ds;
          b.vy = (ddy / d) * ds;
        }
      } else {
        b.x += b.vx;
        b.y += b.vy;
      }
    } else if (b.kind === "h") {
      b.x -= b.sp * 0.5;
      b.y += (S.P.y + 6 - b.y) * 0.02;
    }
    if (tf < 1 && b.act) {
      b.x = ox + (b.x - ox) * tf;
      b.y = oy + (b.y - oy) * tf;
      if (b.kind === "w") b.ph -= 0.05 * (1 - tf);
    }
    if (hit(pb, S.BS ? { x: b.x - 6, y: b.y - 4, w: 12, h: 8 } : { x: b.x - 5, y: b.y - 3, w: 10, h: 6 }))
      die(S, "Vogel-Attacke!");
    if (b.x < S.cam - 50 || b.y > 280 || b.y < -60) b.dead = true;
  });
  S.TW.forEach((t) => {
    /** @type {Box} */
    const box = t.hang ? { x: t.x, y: 0, w: t.w, h: t.top } : { x: t.x, y: t.top, w: t.w, h: VH - t.top };
    if (hit(pb, shrink(box, 1))) die(S, "Bonk!");
  });
  S.DR.forEach((d) => {
    if ((S.fr + d.ph) % d.every === 0 && d.x > S.cam - 20 && d.x < S.cam + S.VW + 60)
      /** @param {Game} S */
      proj(S, {
        x: d.x - 9,
        y: -30,
        g: 0,
        w: 18,
        h: 14,
        kind: S.L.dropKind || "topf",
        gnd: "none",
        warn: 30,
        life: 300,
      });
  });
  stepProj(S);
  hitProj(S, pb);
  if (S.BS) stepBossCommon(S);
  S.CPS.forEach((c) => {
    if (!c.on && S.P.x > c.x) {
      c.on = true;
      S.cpt = { x: c.x, y: 90 };
      S.sfx("ding");
      float(S, S.P.x + 17, S.P.y - 10, "Checkpoint!", "#7ef9ff");
    }
  });
  if (!S.BS && S.cam >= S.W - S.VW - 1 && S.P.x > S.W - 70) finish(S);
  if (S.BS && S.BS.hp <= 0 && !S.BS.dead && S.D && hit(pb, { x: S.D.x - 6, y: S.D.y - 40, w: 32, h: 40 })) finish(S);
}
