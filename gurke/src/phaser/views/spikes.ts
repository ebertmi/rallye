// Ansicht Stacheln (Probe Welt 1): Textur je Größe (w, h), nur im Modus „run“.
// Entspricht drawSpikes (src/engine/draw/world.ts); im Modus „car“ zeichnet weiter die Leinwand-Schicht.
import type * as Phaser from "phaser";
import { makeTexture } from "../textures.ts";
import type { View } from "./index.ts";

const depth = -7.47;

export function createSpikesView(scene: Phaser.Scene, game: Game): View {
  const images = new Map<Spike, Phaser.GameObjects.Image>();
  game.spikes.forEach((s) => images.set(s, scene.add.image(0, 0, "__DEFAULT").setOrigin(0, 0).setDepth(depth)));

  return {
    sync(game) {
      const dpr = game.dpr;
      images.forEach((image, s) => {
        const hidden = game.mode !== "run" || s.h <= 0;
        image.setVisible(!hidden);
        if (hidden) return;
        const key = makeTexture(scene, `spikes-${s.w}-${s.h}`, s.w + 8, s.h, dpr, (ctx) => {
          ctx.fillStyle = "#e8e8ff";
          for (let x = 0; x < s.w - 1; x += 8) {
            ctx.beginPath();
            ctx.moveTo(x, s.h);
            ctx.lineTo(x + 4, 0);
            ctx.lineTo(x + 8, s.h);
            ctx.fill();
          }
          ctx.fillStyle = "rgba(255,79,154,.6)";
          for (let x = 0; x < s.w - 1; x += 8) ctx.fillRect(x + 3, 0, 2, 2);
        });
        image.setTexture(key).setPosition(s.x * dpr, (s.y - s.h) * dpr);
      });
    },
    destroy() {
      images.forEach((image) => image.destroy());
    },
  };
}
