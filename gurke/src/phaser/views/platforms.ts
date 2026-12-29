// Ansicht Plattformen: bewegte Plattformen (mps/plats). Nicht bröckelnde als Bild,
// bröckelnde (crumbles) als Graphics pro Bild (Plattform-Schleife in drawThings, src/engine/draw/things.ts).
import * as PhaserLib from "phaser";
import type * as Phaser from "phaser";
import { makeTexture } from "../textures.ts";
import type { View } from "./index.ts";

const depth = -7.6;

/* CSS-Farbe → Farbzahl und eigene Deckkraft, je Farbe nur einmal */
const colorCache = new Map<string, { color: number; alpha: number }>();
function toColor(css: string): { color: number; alpha: number } {
  let c = colorCache.get(css);
  if (c === undefined) {
    const parsed = PhaserLib.Display.Color.ValueToColor(css);
    c = { color: parsed.color, alpha: parsed.alphaGL };
    colorCache.set(css, c);
  }
  return c;
}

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

  const crumbling = game.movingPlatforms.filter((m) => m.crumbles);
  const graphics = scene.add.graphics().setDepth(depth);

  return {
    sync(game) {
      const dpr = game.dpr;
      const fill = (css: string, x: number, y: number, w: number, h: number) => {
        const c = toColor(css);
        graphics.fillStyle(c.color, c.alpha);
        graphics.fillRect(x * dpr, y * dpr, w * dpr, h * dpr);
      };
      /* bewusst pro Frame */
      graphics.clear();
      crumbling.forEach((m) => {
        if (m.goneTimer) {
          if (m.goneTimer > 60)
            for (let k = 0; k < 6; k++)
              fill(
                "#e8323c",
                m.x + 12 + Math.cos(k) * (80 - m.goneTimer) * 0.8,
                m.y + 6 + Math.sin(k * 2) * (80 - m.goneTimer) * 0.5,
                4,
                4,
              );
          return;
        }
        const sq = m.crumbleTimer > 22 ? 1 + (m.crumbleTimer - 22) / 20 : 1,
          cx = m.x + m.w / 2;
        const red = toColor("#e8323c");
        graphics.fillStyle(red.color, red.alpha);
        graphics.fillEllipse(cx * dpr, (m.y + 9) * dpr, m.w * sq * dpr, (22 / sq) * dpr);
        fill("#ff8a8a", m.x + 5, m.y + 4, 4, 3);
        const green = toColor("#2e8b3d");
        graphics.fillStyle(green.color, green.alpha);
        graphics.fillPoints(
          [
            new PhaserLib.Math.Vector2((cx - 8) * dpr, m.y * dpr),
            new PhaserLib.Math.Vector2(cx * dpr, (m.y + 5) * dpr),
            new PhaserLib.Math.Vector2((cx + 8) * dpr, m.y * dpr),
            new PhaserLib.Math.Vector2(cx * dpr, (m.y - 3) * dpr),
          ],
          true,
        );
        fill("#1a0b2e", m.x + 7, m.y + 9, 2, 3);
        fill("#1a0b2e", m.x + m.w - 9, m.y + 9, 2, 3);
      });
      images.forEach((image, m) => {
        image.setVisible(!m.goneTimer);
        image.setPosition(m.x * dpr, m.y * dpr);
      });
    },
    destroy() {
      images.forEach((image) => image.destroy());
      graphics.destroy();
    },
  };
}
