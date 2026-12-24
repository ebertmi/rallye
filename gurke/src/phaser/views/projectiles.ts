// Ansicht Geschosse (Probe Welt 1): Würste als Textur, Drehung per setRotation.
// Entspricht dem Fall „wurst“ in drawProj (src/engine/draw/projectiles.ts); Warnhinweise und andere Arten
// zeichnet weiter die Leinwand-Schicht.
import type * as Phaser from "phaser";
import { makeTexture } from "../textures.ts";
import type { View } from "./index.ts";

const depth = -6.95;

export function createProjectilesView(scene: Phaser.Scene, game: Game): View {
  const dpr = game.dpr;
  const key = makeTexture(scene, "proj-wurst", 20, 10, dpr, (ctx) => {
    ctx.translate(10, 5);
    ctx.fillStyle = "#a0522d";
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 3.5, 0, 0, 7);
    ctx.fill();
    ctx.fillStyle = "#d9824a";
    ctx.fillRect(-5, -2, 7, 1);
  });
  const images = new Map<Projectile, Phaser.GameObjects.Image>();

  return {
    sync(game) {
      const dpr = game.dpr;
      const seen = new Set<Projectile>();
      game.projectiles.forEach((p) => {
        if (p.kind !== "wurst" || p.warnTimer > 0) return;
        seen.add(p);
        let image = images.get(p);
        if (!image) {
          image = scene.add.image(0, 0, key).setDepth(depth);
          images.set(p, image);
        }
        image.setPosition(p.x * dpr, p.y * dpr).setRotation(p.rotation);
      });
      images.forEach((image, p) => {
        if (seen.has(p)) return;
        image.destroy();
        images.delete(p);
      });
    },
    destroy() {
      images.forEach((image) => image.destroy());
      images.clear();
    },
  };
}
