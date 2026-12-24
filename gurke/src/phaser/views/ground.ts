// Ansicht Boden (Probe Welt 1): je Boden ein TileSprite mit Kachel 36 × Höhe.
// Entspricht drawGround in src/engine/draw/world.ts; Bröckel-Böden (trigger -1) lila mit Flimmerstreifen, solange sie bröckeln.
import type * as Phaser from "phaser";
import { makeTexture } from "../textures.ts";
import type { View } from "./index.ts";

const depth = -7.9;

export function createGroundView(scene: Phaser.Scene, game: Game): View {
  const dpr = game.dpr,
    theme = game.theme;
  const tiles = new Map<Floor, Phaser.GameObjects.TileSprite>(),
    shimmers = new Map<Floor, Phaser.GameObjects.Rectangle>();
  game.floors.forEach((f) => {
    const fill = f.trigger === -1 ? "#c77dff" : theme.ground;
    const key = makeTexture(scene, `ground-${f.h}-${f.isRoof ? 1 : 0}-${fill}-${theme.edge}`, 36, f.h, dpr, (ctx) => {
      ctx.fillStyle = fill;
      ctx.fillRect(0, 0, 36, f.h);
      ctx.fillStyle = "rgba(0,0,0,.12)";
      if (f.h > 20) {
        ctx.fillRect(6, 12, 8, 4);
        ctx.fillRect(24, 26, 8, 4);
      }
      ctx.fillStyle = theme.edge;
      if (f.isRoof) ctx.fillRect(0, f.h - 4, 36, 4);
      else ctx.fillRect(0, 0, 36, 4);
    });
    const tile = scene.add.tileSprite(f.x * dpr, f.y * dpr, f.w * dpr, f.h * dpr, key);
    tile.setOrigin(0, 0).setDepth(depth);
    /* Ziegel-Versatz wie im Original: bei ungeradem q ist die Reihenfolge der beiden Ziegel vertauscht */
    if (Math.floor((f.x + 6) / 18) % 2) tile.tilePositionX = 18 * dpr;
    tiles.set(f, tile);
    if (f.trigger === -1)
      shimmers.set(
        f,
        scene.add
          .rectangle(0, 0, (f.w - 3) * dpr, 2 * dpr, 0xffffff, 0.5)
          .setOrigin(0, 0)
          .setDepth(depth),
      );
  });

  return {
    sync(game) {
      const dpr = game.dpr;
      tiles.forEach((tile, f) => tile.setPosition(f.x * dpr, f.y * dpr));
      shimmers.forEach((shimmer, f) =>
        shimmer.setVisible(!!f.crumbleTimer).setPosition((f.x + (game.frame % 4)) * dpr, f.y * dpr),
      );
    },
    destroy() {
      tiles.forEach((tile) => tile.destroy());
      shimmers.forEach((shimmer) => shimmer.destroy());
    },
  };
}
