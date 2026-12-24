// Ansicht Boden (Probe Welt 1): je Boden ein TileSprite mit Kachel 36 × Höhe.
// Entspricht drawGround in src/engine/draw/world.ts (außer Bröckel-Böden, die zeichnet weiter die Leinwand-Schicht).
import type * as Phaser from "phaser";
import { makeTexture } from "../textures.ts";
import type { View } from "./index.ts";

const depth = -7.9;

export function createGroundView(scene: Phaser.Scene, game: Game): View {
  const dpr = game.dpr,
    theme = game.theme;
  const tiles = new Map<Floor, Phaser.GameObjects.TileSprite>();
  game.floors.forEach((f) => {
    if (f.trigger === -1) return;
    const key = makeTexture(
      scene,
      `ground-${f.h}-${f.isRoof ? 1 : 0}-${theme.ground}-${theme.edge}`,
      36,
      f.h,
      dpr,
      (ctx) => {
        ctx.fillStyle = theme.ground;
        ctx.fillRect(0, 0, 36, f.h);
        ctx.fillStyle = "rgba(0,0,0,.12)";
        if (f.h > 20) {
          ctx.fillRect(6, 12, 8, 4);
          ctx.fillRect(24, 26, 8, 4);
        }
        ctx.fillStyle = theme.edge;
        if (f.isRoof) ctx.fillRect(0, f.h - 4, 36, 4);
        else ctx.fillRect(0, 0, 36, 4);
      },
    );
    const tile = scene.add.tileSprite(f.x * dpr, f.y * dpr, f.w * dpr, f.h * dpr, key);
    tile.setOrigin(0, 0).setDepth(depth);
    /* Ziegel-Versatz wie im Original: bei ungeradem q ist die Reihenfolge der beiden Ziegel vertauscht */
    if (Math.floor((f.x + 6) / 18) % 2) tile.tilePositionX = 18 * dpr;
    tiles.set(f, tile);
  });

  return {
    sync(game) {
      const dpr = game.dpr;
      tiles.forEach((tile, f) => tile.setPosition(f.x * dpr, f.y * dpr));
    },
    destroy() {
      tiles.forEach((tile) => tile.destroy());
    },
  };
}
