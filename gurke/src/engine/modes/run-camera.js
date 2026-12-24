// @ts-check
// Jump'n'Run, Teil 5: Tür-Sprünge und Kamera
import { FLOOR } from "../constants.js";
import { float } from "../fx.js";
import { clampCam } from "../util.js";

/* Tür springt weg (door.hops) */
/** @param {Game} S */
export function stepRunDoor(S) {
  if (S.door && !S.door.moving && S.door.hops.length) {
    const h = S.door.hops[0];
    if (
      h[0] === ">"
        ? S.player.x > h[1]
        : Math.abs(S.player.x + S.player.w / 2 - S.door.x - 10) < h[1] &&
          Math.abs(S.player.y + S.player.h - S.door.y) < 30
    ) {
      S.door.moving = true;
      S.door.moved++;
      S.door.targetX = h[2];
      S.door.targetY = h[3];
      S.door.hops.shift();
      S.sfx("laugh");
      if ((S.level.door.cp || []).includes(S.door.moved)) {
        S.checkpoint = { x: Math.round(S.player.x), y: FLOOR, doorMoves: S.door.moved };
        setTimeout(() => S.sfx("ding"), 400);
        float(S, S.player.x + 8, S.player.y - 14, "Checkpoint!", "#7ef9ff");
      }
    }
  } /* Checkpoint auf dem Rückweg: Tür bleibt nach dem Tod, wo sie war */
  if (S.door && S.door.moving) {
    const dx = S.door.targetX - S.door.x,
      dy = S.door.targetY - S.door.y,
      dd = Math.hypot(dx, dy);
    if (dd <= 7) {
      S.door.x = S.door.targetX;
      S.door.y = S.door.targetY;
      S.door.moving = false;
    } else {
      S.door.x += (dx / dd) * 7;
      S.door.y += (dy / dd) * 7;
    }
  }
}

/* Kamera (auch Verfolgung und Turm) */
/** @param {Game} S */
export function stepRunCamera(S) {
  /* Kamera */
  if (S.level.chase) {
    /* gleichmäßige Kamerafahrt: Tempo ändert sich weich, statt zwischen Autoscroll und Nachziehen zu springen */
    const want = S.level.chase + Math.max(0, S.player.x + 8 - S.cameraX - 200) * 0.04;
    S.cameraSpeed += (want - S.cameraSpeed) * 0.08;
    S.cameraX = Math.min(S.levelWidth - S.viewWidth, S.cameraX + S.cameraSpeed);
  } else S.cameraX += (clampCam(S, S.player.x + 8 - 170) - S.cameraX) * 0.15;
  if (S.level.tower)
    S.cameraY +=
      (Math.max(S.level.tower, Math.min(0, S.player.y + 12 - 130)) - S.cameraY) *
      0.12; /* Turm: Kamera fährt mit nach oben */
}
