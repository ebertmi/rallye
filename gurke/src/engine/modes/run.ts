// Jump'n'Run-Spielart: Kollisionsflächen und Schritt
import { stepRunPlayer } from "./run-player.ts";
import { stepRunObjects } from "./run-objects.ts";
import { stepRunMove } from "./run-move.ts";
import { stepRunHazards } from "./run-hazards.ts";
import { stepRunCamera, stepRunDoor } from "./run-camera.ts";

/* ---------- Spielschritt: Jump'n'Run ---------- */
export function solids(game: Game) {
  return (
    game.floors.map(
      (f) =>
        ({
          x: f.x,
          y: f.y,
          w: f.w,
          h: f.h,
          floor: f,
          oneWay: game.level.tower && f.h === 10 ? 1 : 0,
        }) as Solid,
    ) as Solid[]
  ) /* Turm-Plattformen: von unten durchspringbar */
    .concat(
      game.crushers.filter((c) => c.falling || c.landed).map((c) => ({ x: c.x, y: c.y, w: c.w, h: c.h }) as Solid),
    )
    .concat(game.boards.map((b) => ({ x: b.x, y: b.y, w: b.w, h: b.h, platform: b }) as Solid))
    .concat(game.tanks.map((t) => ({ x: t.x, y: t.y + 4, w: t.w, h: t.h - 4, platform: t, isTank: 1 }) as Solid))
    .concat(
      game.movingPlatforms
        .filter((m) => !m.goneTimer)
        .map((m) => ({ x: m.x, y: m.y, w: m.w, h: m.h, platform: m, oneWay: 1 }) as Solid),
    );
}

export function stepRun(game: Game) {
  /* Reihenfolge wie im ursprünglichen Ein-Funktions-Schritt */
  stepRunPlayer(game);
  stepRunObjects(game);
  stepRunDoor(game);
  stepRunMove(game);
  stepRunHazards(game);
  stepRunCamera(game);
}
