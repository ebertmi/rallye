// Ansicht Plattformen (Probe Welt 1): nicht bröckelnde bewegte Plattformen (mps/plats) als Bild.
// Bröckelnde (crumbles) zeichnet weiter die Leinwand-Schicht (drawThings in src/engine/draw/things.ts).
import type * as Phaser from "phaser";
import { makeTexture } from "../textures.ts";
import type { View } from "./index.ts";

const depth = -7.6;

export function createPlatformsView(scene: Phaser.Scene, game: Game): View {
  const dpr = game.dpr,
    edge = game.theme.edge;
  const images = new Map<MovingPlatform, Phaser.GameObjects.Image>();
  game.movingPlatforms.forEach((m) => {
    if (m.crumbles) return;
    const key = makeTexture(scene, `platform-${m.w}-${m.h}-${edge}`, m.w, m.h, dpr, (ctx) => {
      ctx.fillStyle = "#c77dff";
      ctx.fillRect(0, 0, m.w, m.h);
      ctx.fillStyle = edge;
      ctx.fillRect(0, 0, m.w, 3);
      ctx.fillStyle = "rgba(0,0,0,.2)";
      ctx.fillRect(2, m.h - 2, m.w - 4, 2);
    });
    images.set(m, scene.add.image(0, 0, key).setOrigin(0, 0).setDepth(depth));
  });

  return {
    sync(game) {
      const dpr = game.dpr;
      images.forEach((image, m) => {
        image.setVisible(!m.goneTimer);
        image.setPosition(m.x * dpr, m.y * dpr);
      });
    },
    destroy() {
      images.forEach((image) => image.destroy());
    },
  };
}
