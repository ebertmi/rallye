// Ansicht Stampfer (Probe Welt 1): Textur je Größe (w, h), Position aus dem Zustand.
// Entspricht dem Stampfer-Abschnitt in drawThings (src/engine/draw/things.ts).
import type * as Phaser from "phaser";
import { makeTexture } from "../textures.ts";
import type { View } from "./index.ts";

const depth = -7.49;

export function createCrushersView(scene: Phaser.Scene, game: Game): View {
  const dpr = game.dpr;
  const images = new Map<Crusher, Phaser.GameObjects.Image>();
  game.crushers.forEach((c) => {
    const key = makeTexture(scene, `crusher-${c.w}-${c.h}`, c.w, c.h, dpr, (ctx) => {
      ctx.fillStyle = "#7ef9ff";
      ctx.fillRect(0, 0, c.w, c.h);
      ctx.fillStyle = "#1a0b2e";
      ctx.fillRect(8, 8, 6, 4);
      ctx.fillRect(c.w - 14, 8, 6, 4);
      ctx.fillRect(10, 17, c.w - 20, 3);
    });
    images.set(c, scene.add.image(0, 0, key).setOrigin(0, 0).setDepth(depth));
  });

  return {
    sync(game) {
      const dpr = game.dpr;
      images.forEach((image, c) => image.setPosition(c.x * dpr, c.y * dpr));
    },
    destroy() {
      images.forEach((image) => image.destroy());
    },
  };
}
