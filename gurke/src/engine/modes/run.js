// @ts-check
// Jump'n'Run-Spielart: Kollisionsflächen und Schritt
import { stepRunPlayer } from "./run-player.js";
import { stepRunObjects } from "./run-objects.js";
import { stepRunMove } from "./run-move.js";
import { stepRunHazards } from "./run-hazards.js";
import { stepRunCamera, stepRunDoor } from "./run-camera.js";

/* ---------- Spielschritt: Jump'n'Run ---------- */
/** @param {Game} S */
export function solids(S) {
  return /** @type {Solid[]} */ (
    S.floors.map(
      (f) =>
        /** @type {Solid} */ ({
          x: f.x,
          y: f.y,
          w: f.w,
          h: f.h,
          f,
          mp: S.level.tower && f.h === 10 ? 1 : 0,
        }),
    )
  ) /* Turm-Plattformen: von unten durchspringbar */
    .concat(
      S.crushers
        .filter((c) => c.falling || c.landed)
        .map((c) => /** @type {Solid} */ ({ x: c.x, y: c.y, w: c.w, h: c.h })),
    )
    .concat(S.boards.map((b) => /** @type {Solid} */ ({ x: b.x, y: b.y, w: b.w, h: b.h, b })))
    .concat(S.tanks.map((t) => /** @type {Solid} */ ({ x: t.x, y: t.y + 4, w: t.w, h: t.h - 4, b: t, tank: 1 })))
    .concat(
      S.movingPlatforms
        .filter((m) => !m.goneTimer)
        .map((m) => /** @type {Solid} */ ({ x: m.x, y: m.y, w: m.w, h: m.h, b: m, mp: 1 })),
    );
}

/** @param {Game} S */
export function stepRun(S) {
  /* Reihenfolge wie im ursprünglichen Ein-Funktions-Schritt */
  stepRunPlayer(S);
  stepRunObjects(S);
  stepRunDoor(S);
  stepRunMove(S);
  stepRunHazards(S);
  stepRunCamera(S);
}
