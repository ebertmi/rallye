// Ansicht Flecken (Probe Welt 1): Farbflecken am Boden, pro Bild als Graphics.
// Entspricht drawSplats (src/engine/fx.ts).
import type * as Phaser from "phaser";
import type { View } from "./index.ts";

const depth = -6.98;

export function createSplatsView(scene: Phaser.Scene, game: Game): View {
  const graphics = scene.add.graphics().setDepth(depth);
  return {
    sync(game) {
      const dpr = game.dpr;
      graphics.clear(); /* bewusst pro Frame */
      game.splats.forEach((s) => {
        const alpha = Math.min(1, s.life / 60) * 0.85;
        s.blobs.forEach(([dx, dy, r, c]) => {
          graphics.fillStyle(parseInt(String(c).slice(1), 16), alpha);
          graphics.fillEllipse((s.x + dx) * dpr, (s.y + dy) * dpr, r * 2 * dpr, r * 0.7 * dpr);
        });
      });
    },
    destroy() {
      graphics.destroy();
    },
  };
}
