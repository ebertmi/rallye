// Ansicht Sägen und Fische (Art "fish"): Textur je Art und Radius, Säge dreht sich, Fisch spiegelt senkrecht.
// Entspricht dem Zweig game.saws in drawThings (src/engine/draw/things.ts), Malcode über paintSaw.
import type * as Phaser from "phaser";
import { paintSaw } from "../../engine/draw/things.ts";
import { makeTexture } from "../textures.ts";
import type { View } from "./index.ts";

const depth = -7.69;

export function createSawsView(scene: Phaser.Scene, game: Game): View {
  const images = new Map<Saw, Phaser.GameObjects.Image>();
  game.saws.forEach((w) => {
    /* Textur quadratisch um den Ursprung (Säge bis radius + 1, Fisch bis radius + 6), Mitte = Position */
    const half = w.radius + 7;
    const name = `${w.kind === "fish" ? "fish" : "saw"}-${w.radius}`;
    const key = makeTexture(scene, name, half * 2, half * 2, game.dpr, (ctx) => {
      ctx.translate(half, half);
      paintSaw(ctx, w);
    });
    images.set(w, scene.add.image(0, 0, key).setOrigin(0.5, 0.5).setDepth(depth));
  });

  return {
    sync(game) {
      const dpr = game.dpr;
      images.forEach((image, w) => {
        image.setPosition(w.x * dpr, w.y * dpr);
        if (w.kind === "fish") {
          const up = Math.cos((game.frame * 2 * Math.PI) / w.period + w.phase) < 0;
          image.setFlipY(!up);
        } else image.setRotation(game.frame * 0.25);
      });
    },
    destroy() {
      images.forEach((image) => image.destroy());
    },
  };
}
