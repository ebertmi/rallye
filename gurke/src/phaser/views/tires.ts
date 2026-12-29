// Ansicht Reifen: Bild aus Textur mit Drehung, dazu der Warnhinweis am Bildrand (Kreis pro Bild, „!“ als Textur).
// Entspricht drawTires (src/engine/tires.ts); Reifen entstehen und verschwinden, daher ein Bilder-Pool.
import type * as Phaser from "phaser";
import { paintTire } from "../../engine/tires.ts";
import { makeTexture } from "../textures.ts";
import type { View } from "./index.ts";

const depth = -6.9;

export function createTiresView(scene: Phaser.Scene, game: Game): View {
  const dpr = game.dpr;
  const key = makeTexture(scene, "tire", 16, 16, dpr, (ctx) => {
    ctx.translate(8, 8);
    paintTire(ctx);
  });
  /* „!“ wie bei den Geschossen (Grundlinie bei y = 12) */
  const markKey = makeTexture(scene, "proj-warn", 12, 16, dpr, (ctx) => {
    ctx.fillStyle = "#ffd23f";
    ctx.font = "bold 12px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("!", 6, 12);
  });
  const warnGraphics = scene.add.graphics().setDepth(depth);
  const marks: Phaser.GameObjects.Image[] = [];
  const images = new Map<Tire, Phaser.GameObjects.Image>();

  return {
    sync(game) {
      const dpr = game.dpr;
      const seen = new Set<Tire>();
      /* bewusst pro Frame */
      warnGraphics.clear();
      let markCount = 0;
      game.tires.forEach((t) => {
        if (t.warnTimer > 0) {
          const ex = t.side > 0 ? game.cameraX + game.viewWidth - 10 : game.cameraX + 10;
          warnGraphics.fillStyle(0xff4f2a, 0.35 + 0.45 * (game.frame % 8 < 4 ? 1 : 0));
          warnGraphics.fillCircle(ex * dpr, t.y * dpr, 8 * dpr);
          let mark = marks[markCount];
          if (!mark) {
            mark = scene.add
              .image(0, 0, markKey)
              .setOrigin(0.5, 12 / 16)
              .setDepth(depth);
            marks.push(mark);
          }
          mark.setVisible(true).setPosition(ex * dpr, (t.y + 4) * dpr);
          markCount++;
          return;
        }
        seen.add(t);
        let image = images.get(t);
        if (!image) {
          image = scene.add.image(0, 0, key).setDepth(depth);
          images.set(t, image);
        }
        image.setPosition(t.x * dpr, t.y * dpr).setRotation(t.rotation);
      });
      marks.forEach((mark, index) => mark.setVisible(index < markCount));
      images.forEach((image, t) => {
        if (seen.has(t)) return;
        image.destroy();
        images.delete(t);
      });
    },
    destroy() {
      images.forEach((image) => image.destroy());
      images.clear();
      marks.forEach((mark) => mark.destroy());
      warnGraphics.destroy();
    },
  };
}
