// @ts-check
// Jump'n'Run, Teil 5: Tür-Sprünge und Kamera
import { FLOOR } from "../constants.js";
import { float } from "../fx.js";
import { clampCam } from "../util.js";

/* Tür springt weg (door.hops) */
/** @param {Game} S */
export function stepRunDoor(S) {
  if (S.D && !S.D.moving && S.D.hops.length) {
    const h = S.D.hops[0];
    if (
      h[0] === ">"
        ? S.P.x > h[1]
        : Math.abs(S.P.x + S.P.w / 2 - S.D.x - 10) < h[1] && Math.abs(S.P.y + S.P.h - S.D.y) < 30
    ) {
      S.D.moving = true;
      S.D.moved++;
      S.D.tx = h[2];
      S.D.ty = h[3];
      S.D.hops.shift();
      S.sfx("laugh");
      if ((S.L.door.cp || []).includes(S.D.moved)) {
        S.cpt = { x: Math.round(S.P.x), y: FLOOR, dm: S.D.moved };
        setTimeout(() => S.sfx("ding"), 400);
        float(S, S.P.x + 8, S.P.y - 14, "Checkpoint!", "#7ef9ff");
      }
    }
  } /* Checkpoint auf dem Rückweg: Tür bleibt nach dem Tod, wo sie war */
  if (S.D && S.D.moving) {
    const dx = S.D.tx - S.D.x,
      dy = S.D.ty - S.D.y,
      dd = Math.hypot(dx, dy);
    if (dd <= 7) {
      S.D.x = S.D.tx;
      S.D.y = S.D.ty;
      S.D.moving = false;
    } else {
      S.D.x += (dx / dd) * 7;
      S.D.y += (dy / dd) * 7;
    }
  }
}

/* Kamera (auch Verfolgung und Turm) */
/** @param {Game} S */
export function stepRunCamera(S) {
  /* Kamera */
  if (S.L.chase) {
    /* gleichmäßige Kamerafahrt: Tempo ändert sich weich, statt zwischen Autoscroll und Nachziehen zu springen */
    const want = S.L.chase + Math.max(0, S.P.x + 8 - S.cam - 200) * 0.04;
    S.camV += (want - S.camV) * 0.08;
    S.cam = Math.min(S.W - S.VW, S.cam + S.camV);
  } else S.cam += (clampCam(S, S.P.x + 8 - 170) - S.cam) * 0.15;
  if (S.L.tower)
    S.camY +=
      (Math.max(S.L.tower, Math.min(0, S.P.y + 12 - 130)) - S.camY) * 0.12; /* Turm: Kamera fährt mit nach oben */
}
