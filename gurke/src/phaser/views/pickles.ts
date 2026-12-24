// Ansicht Gurken (Probe Welt 1): Gurke gedreht als Textur, Leuchten per Skalierung, Schweben pro Bild.
// Entspricht drawPickles (src/engine/draw/world.ts).
import type * as Phaser from "phaser";
import { makeTexture } from "../textures.ts";
import type { View } from "./index.ts";

const depth = -7.45;

export function createPicklesView(scene: Phaser.Scene, game: Game): View {
  const dpr = game.dpr;
  const glowKey = makeTexture(scene, "pickle-glow", 24, 24, dpr, (ctx) => {
    ctx.fillStyle = "rgba(127,214,107,.25)";
    ctx.beginPath();
    ctx.arc(12, 12, 11.5, 0, 7);
    ctx.fill();
  });
  const bodyKey = makeTexture(scene, "pickle", 24, 24, dpr, (ctx) => {
    ctx.translate(12, 12);
    ctx.rotate(0.35);
    ctx.fillStyle = "#3f8a2f";
    ctx.beginPath();
    ctx.ellipse(0, 0, 4.5, 8, 0, 0, 7);
    ctx.fill();
    ctx.fillStyle = "#6fbf4a";
    ctx.beginPath();
    ctx.ellipse(-1, -1, 3, 6.5, 0, 0, 7);
    ctx.fill();
    ctx.fillStyle = "#2a5f20";
    ctx.fillRect(-1, -5, 1, 1);
    ctx.fillRect(1, -1, 1, 1);
    ctx.fillRect(-1, 3, 1, 1);
    ctx.fillStyle = "rgba(255,255,255,.6)";
    ctx.fillRect(-2, -5, 1, 4);
  });
  const items = game.pickles.map((pickle) => ({
    pickle,
    glow: scene.add.image(0, 0, glowKey).setDepth(depth),
    body: scene.add.image(0, 0, bodyKey).setDepth(depth),
  }));

  return {
    sync(game) {
      const dpr = game.dpr;
      items.forEach(({ pickle: k, glow, body }) => {
        glow.setVisible(!k.collected);
        body.setVisible(!k.collected);
        if (k.collected) return;
        const y = k.y + Math.sin(game.frame * 0.08 + k.x) * 2;
        glow.setPosition(k.x * dpr, y * dpr).setScale((10 + Math.sin(game.frame * 0.15) * 1.5) / 11.5);
        body.setPosition(k.x * dpr, y * dpr);
      });
    },
    destroy() {
      items.forEach(({ glow, body }) => {
        glow.destroy();
        body.destroy();
      });
    },
  };
}
