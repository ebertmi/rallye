// Ansicht Werfer: Wurst-Willi am Rand (Textur mit und ohne erhobenen Arm).
// Entspricht dem drawWilli-Aufruf in drawThings (src/engine/draw/things.ts); die Würste zeigt „projectiles“.
import type * as Phaser from "phaser";
import { drawWilli } from "../../engine/boss/wurst.ts";
import { makeTexture } from "../textures.ts";
import type { View } from "./index.ts";

const depth = -7.57,
  texW = 24 /* Zeichenbereich x - 6 … x + 18 */,
  texH = 36 /* y - 34 … y + 2 */,
  originX = 6,
  originY = 34;

export function createThrowersView(scene: Phaser.Scene, game: Game): View {
  const keys = [0, 1].map((arm) =>
    makeTexture(scene, `thrower-${arm}`, texW, texH, game.dpr, (ctx) => {
      ctx.translate(originX, originY);
      drawWilli({ ctx } as Game, 0, 0, arm, 1);
    }),
  );
  const images = game.throwers.map(() =>
    scene.add
      .image(0, 0, keys[0])
      .setDepth(depth)
      .setOrigin(originX / texW, originY / texH),
  );

  return {
    sync(game) {
      const dpr = game.dpr;
      game.throwers.forEach((t, i) => {
        images[i].setTexture(keys[t.armTimer ? 1 : 0]).setPosition(t.x * dpr, t.y * dpr);
      });
    },
    destroy() {
      images.forEach((img) => img.destroy());
    },
  };
}
