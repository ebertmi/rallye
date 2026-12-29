// Ansicht Checkpoints (Probe Welt 1): Stange als Textur, Fahne flattert (Graphics), Haken als Textur.
// Entspricht dem Checkpoint-Abschnitt in drawThings (src/engine/draw/things.ts).
import type * as Phaser from "phaser";
import { makeTexture } from "../textures.ts";
import type { View } from "./index.ts";

const depth = -7.48;

export function createCheckpointsView(scene: Phaser.Scene, game: Game): View {
  const dpr = game.dpr;
  const poleKey = makeTexture(scene, "checkpoint-pole", 2, 40, dpr, (ctx) => {
    ctx.fillStyle = "#cfd6e6";
    ctx.fillRect(0, 0, 2, 40);
  });
  const checkKey = makeTexture(scene, "checkpoint-check", 10, 10, dpr, (ctx) => {
    ctx.fillStyle = "#fff";
    ctx.font = "bold 7px sans-serif";
    ctx.fillText("✓", 0, 7);
  });
  const items = game.checkpoints.map((c) => ({
    checkpoint: c,
    pole: scene.add.image(0, 0, poleKey).setOrigin(0, 0).setDepth(depth),
    flag: scene.add.graphics().setDepth(depth),
    check: scene.add.image(0, 0, checkKey).setOrigin(0, 0).setDepth(depth),
  }));

  return {
    sync(game) {
      const dpr = game.dpr;
      items.forEach(({ checkpoint: c, pole, flag, check }) => {
        pole.setPosition(c.x * dpr, (c.y - 40) * dpr);
        /* bewusst pro Frame */
        flag.clear();
        flag.fillStyle(c.active ? 0x7fd66b : 0xff4f9a, 1);
        flag.fillTriangle(
          (c.x + 2) * dpr,
          (c.y - 40) * dpr,
          (c.x + 18 + Math.sin(game.frame * 0.2) * 2) * dpr,
          (c.y - 34) * dpr,
          (c.x + 2) * dpr,
          (c.y - 28) * dpr,
        );
        check.setVisible(c.active).setPosition((c.x + 4) * dpr, (c.y - 38) * dpr);
      });
    },
    destroy() {
      items.forEach(({ pole, flag, check }) => {
        pole.destroy();
        flag.destroy();
        check.destroy();
      });
    },
  };
}
