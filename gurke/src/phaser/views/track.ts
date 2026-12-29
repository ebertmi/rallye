// Ansicht Auto-Strecke: Strecke (Streifen-Texturen), Hindernisse, Zielflagge, Nitro-Flaschen.
// Entspricht drawTrack, drawFlag und drawNitroBottles (src/engine/draw/world.ts); legt nur im Modus „car“ etwas an.
import * as PhaserLib from "phaser";
import type * as Phaser from "phaser";
import { floorY } from "../../engine/constants.ts";
import { trackY } from "../../engine/modes/car.ts";
import { paintObstacle, paintTrack } from "../../engine/draw/world.ts";
import { keepForLevel, makeTexture } from "../textures.ts";
import type { View } from "./index.ts";

const stripWidth = 1024;
const trackDepth = -7.9;
const obstacleDepth = -7.89;
const flagDepth = -7.88;
const nitroDepth = -7.87;

export function createTrackView(scene: Phaser.Scene, game: Game): View {
  const dpr = game.dpr;
  const images: Phaser.GameObjects.Image[] = [];
  if (game.mode !== "car") return { sync() {}, destroy() {} };

  /* Strecke: gleicher Pfad in jedem Streifen, damit Strichmuster und Kanten an den Nahtstellen passen */
  let endX = 0;
  game.track.forEach((s) => s.forEach((p) => (endX = Math.max(endX, p[0]))));
  const strips = Math.max(1, Math.ceil((endX + 4) / stripWidth));
  for (let i = 0; i < strips; i++) {
    /* Schlüssel je Level: nach einem Tod sind die Streifen schon da (Neurendern kostete ~40 ms auf dem Handy) */
    const key = keepForLevel(
      makeTexture(scene, `track-${game.level.id}-${i}`, stripWidth, 260, dpr, (ctx) => {
        ctx.translate(-i * stripWidth, 0);
        paintTrack(ctx, game.track, game.theme);
      }),
    );
    images.push(
      scene.add
        .image(i * stripWidth * dpr, 0, key)
        .setOrigin(0, 0)
        .setDepth(trackDepth),
    );
  }

  /* Hindernisse: eine Textur je Art, Position statisch */
  game.obstacles.forEach((o) => {
    const key = makeTexture(scene, `obstacle-${o.kind}`, 14, 16, dpr, (ctx) => {
      ctx.translate(0, 16);
      paintObstacle(ctx, o.kind);
    });
    const y = trackY(game, o.x + 7) ?? floorY;
    images.push(
      scene.add
        .image(o.x * dpr, (y - 16) * dpr, key)
        .setOrigin(0, 0)
        .setDepth(obstacleDepth),
    );
  });

  /* Zielflagge: verformt sich jedes Bild */
  const flag = scene.add.graphics().setDepth(flagDepth); /* bewusst pro Frame */

  /* Nitro-Flaschen: Flasche mit „N“ (Mitte bei (6, 13)), Glühen gemeinsam als Graphics */
  const bottleKey = makeTexture(scene, "nitro-bottle", 12, 24, dpr, (ctx) => {
    ctx.translate(6, 13);
    ctx.fillStyle = "#1a5fd0";
    ctx.fillRect(-5, -7, 10, 15);
    ctx.fillStyle = "#4fa8ff";
    ctx.fillRect(-4, -6, 3, 13);
    ctx.fillStyle = "#cfd6e0";
    ctx.fillRect(-2, -11, 4, 4);
    ctx.fillStyle = "#ff4f2a";
    ctx.fillRect(-3, -12, 6, 2);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 7px Nunito, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("N", 1, 4);
  });
  const glow = scene.add.graphics().setDepth(nitroDepth); /* bewusst pro Frame */
  const bottles = new Map<Pickup, Phaser.GameObjects.Image>();
  game.nitroBottles.forEach((b) =>
    bottles.set(
      b,
      scene.add
        .image(0, 0, bottleKey)
        .setOrigin(6 / 12, 13 / 24)
        .setDepth(nitroDepth),
    ),
  );

  return {
    sync(game) {
      const dpr = game.dpr,
        color = PhaserLib.Display.Color.ValueToColor;
      /* Flagge */
      flag.clear();
      if (game.level.finish) {
        const x = game.level.finish,
          y = trackY(game, x) ?? floorY;
        flag.fillStyle(color("#ffffff").color, 1);
        flag.fillRect(x * dpr, (y - 60) * dpr, 3 * dpr, 60 * dpr);
        for (let r = 0; r < 4; r++)
          for (let c = 0; c < 5; c++) {
            flag.fillStyle(color((r + c) % 2 ? "#1a0b2e" : "#ffffff").color, 1);
            flag.fillRect(
              (x + 3 + c * 5) * dpr,
              (y - 60 + r * 5 + Math.sin(game.frame * 0.15 + c) * 1.5) * dpr,
              5 * dpr,
              5 * dpr,
            );
          }
      }
      /* Nitro-Flaschen */
      glow.clear();
      bottles.forEach((image, b) => {
        image.setVisible(!b.collected);
        if (b.collected) return;
        const y = b.y + Math.sin(game.frame * 0.1 + b.x) * 2;
        image.setPosition(b.x * dpr, y * dpr);
        glow.fillStyle(color("#7ef9ff").color, 0.18 + 0.1 * Math.sin(game.frame * 0.2));
        glow.fillCircle(b.x * dpr, y * dpr, 12 * dpr);
      });
    },
    destroy() {
      flag.destroy();
      glow.destroy();
      bottles.forEach((image) => image.destroy());
      images.forEach((image) => image.destroy());
    },
  };
}
