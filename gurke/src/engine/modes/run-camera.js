// @ts-check
// Jump'n'Run, Teil 5: Tür-Sprünge und Kamera
import { floorY } from "../constants.js";
import { float } from "../fx.js";
import { clampCam } from "../util.js";

/* Tür springt weg (door.hops) */
/** @param {Game} game */
export function stepRunDoor(game) {
  if (game.door && !game.door.moving && game.door.hops.length) {
    const h = game.door.hops[0];
    if (
      h[0] === ">"
        ? game.player.x > h[1]
        : Math.abs(game.player.x + game.player.w / 2 - game.door.x - 10) < h[1] &&
          Math.abs(game.player.y + game.player.h - game.door.y) < 30
    ) {
      game.door.moving = true;
      game.door.moved++;
      game.door.targetX = h[2];
      game.door.targetY = h[3];
      game.door.hops.shift();
      game.sfx("laugh");
      if ((game.level.door.cp || []).includes(game.door.moved)) {
        game.checkpoint = { x: Math.round(game.player.x), y: floorY, doorMoves: game.door.moved };
        setTimeout(() => game.sfx("ding"), 400);
        float(game, game.player.x + 8, game.player.y - 14, "Checkpoint!", "#7ef9ff");
      }
    }
  } /* Checkpoint auf dem Rückweg: Tür bleibt nach dem Tod, wo sie war */
  if (game.door && game.door.moving) {
    const dx = game.door.targetX - game.door.x,
      dy = game.door.targetY - game.door.y,
      dd = Math.hypot(dx, dy);
    if (dd <= 7) {
      game.door.x = game.door.targetX;
      game.door.y = game.door.targetY;
      game.door.moving = false;
    } else {
      game.door.x += (dx / dd) * 7;
      game.door.y += (dy / dd) * 7;
    }
  }
}

/* Kamera (auch Verfolgung und Turm) */
/** @param {Game} game */
export function stepRunCamera(game) {
  /* Kamera */
  if (game.level.chase) {
    /* gleichmäßige Kamerafahrt: Tempo ändert sich weich, statt zwischen Autoscroll und Nachziehen zu springen */
    const want = game.level.chase + Math.max(0, game.player.x + 8 - game.cameraX - 200) * 0.04;
    game.cameraSpeed += (want - game.cameraSpeed) * 0.08;
    game.cameraX = Math.min(game.levelWidth - game.viewWidth, game.cameraX + game.cameraSpeed);
  } else game.cameraX += (clampCam(game, game.player.x + 8 - 170) - game.cameraX) * 0.15;
  if (game.level.tower)
    game.cameraY +=
      (Math.max(game.level.tower, Math.min(0, game.player.y + 12 - 130)) - game.cameraY) *
      0.12; /* Turm: Kamera fährt mit nach oben */
}
