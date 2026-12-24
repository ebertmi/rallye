// @ts-check
// Jump'n'Run-Spielart: Kollisionsflächen und Schritt
import { stepRunPlayer } from "./run-player.js";
import { stepRunObjects } from "./run-objects.js";
import { stepRunMove } from "./run-move.js";
import { stepRunHazards } from "./run-hazards.js";
import { stepRunCamera, stepRunDoor } from "./run-camera.js";

/* ---------- Spielschritt: Jump'n'Run ---------- */
/** @param {Game} game */
export function solids(game) {
  return /** @type {Solid[]} */ (
    game.floors.map(
      (f) =>
        /** @type {Solid} */ ({
          x: f.x,
          y: f.y,
          w: f.w,
          h: f.h,
          floor: f,
          oneWay: game.level.tower && f.h === 10 ? 1 : 0,
        }),
    )
  ) /* Turm-Plattformen: von unten durchspringbar */
    .concat(
      game.crushers
        .filter((c) => c.falling || c.landed)
        .map((c) => /** @type {Solid} */ ({ x: c.x, y: c.y, w: c.w, h: c.h })),
    )
    .concat(game.boards.map((b) => /** @type {Solid} */ ({ x: b.x, y: b.y, w: b.w, h: b.h, platform: b })))
    .concat(
      game.tanks.map((t) => /** @type {Solid} */ ({ x: t.x, y: t.y + 4, w: t.w, h: t.h - 4, platform: t, isTank: 1 })),
    )
    .concat(
      game.movingPlatforms
        .filter((m) => !m.goneTimer)
        .map((m) => /** @type {Solid} */ ({ x: m.x, y: m.y, w: m.w, h: m.h, platform: m, oneWay: 1 })),
    );
}

/** @param {Game} game */
export function stepRun(game) {
  /* Reihenfolge wie im ursprünglichen Ein-Funktions-Schritt */
  stepRunPlayer(game);
  stepRunObjects(game);
  stepRunDoor(game);
  stepRunMove(game);
  stepRunHazards(game);
  stepRunCamera(game);
}
