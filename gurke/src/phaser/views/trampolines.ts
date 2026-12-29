// Ansicht Trampoline: ein Graphics pro Bild (Stauchung und Farbwechsel).
// Entspricht drawTramps (src/engine/draw/world.ts).
import * as PhaserLib from "phaser";
import type * as Phaser from "phaser";
import type { View } from "./index.ts";

const depth = -7.44;

/* CSS-Farbe → Farbzahl, je Farbe nur einmal */
const colorCache = new Map<string, number>();
function toColor(css: string): number {
  let c = colorCache.get(css);
  if (c === undefined) {
    c = PhaserLib.Display.Color.ValueToColor(css).color;
    colorCache.set(css, c);
  }
  return c;
}

export function createTrampolinesView(scene: Phaser.Scene, game: Game): View {
  const graphics = scene.add.graphics().setDepth(depth);
  void game;

  return {
    sync(game) {
      const dpr = game.dpr;
      const fill = (css: string, x: number, y: number, w: number, h: number) => {
        graphics.fillStyle(toColor(css), 1);
        graphics.fillRect(x * dpr, y * dpr, w * dpr, h * dpr);
      };
      /* bewusst pro Frame */
      graphics.clear();
      game.trampolines.forEach((t) => {
        const q = t.squash > 0 ? Math.sin((t.squash / 12) * Math.PI) * 4 : 0,
          x = t.x - 13,
          y = t.y;
        fill("#7ef9ff", x + 2, y - 7 + q, 2, 7 - q);
        fill("#7ef9ff", x + 22, y - 7 + q, 2, 7 - q);
        fill("#7ef9ff", x + 12, y - 6 + q, 2, 6 - q);
        fill("#1a0b2e", x, y - 9 + q, 26, 3);
        fill(game.frame % 20 < 10 ? "#ff4f9a" : "#ffffff", x + 1, y - 10 + q, 24, 2);
      });
    },
    destroy() {
      graphics.destroy();
    },
  };
}
