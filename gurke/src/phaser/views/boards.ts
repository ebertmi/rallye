// Ansicht Bretter (Wasser-Welt): gelbe Ellipse mit rosa Streifen, bei Fahrt ein weißer Streifen dahinter.
// Entspricht dem Zweig game.boards in drawThings (src/engine/draw/things.ts).
import type * as Phaser from "phaser";
import { makeTexture } from "../textures.ts";
import type { View } from "./index.ts";

const depth = -7.68;

export function createBoardsView(scene: Phaser.Scene, game: Game): View {
  const entries = new Map<Board, { image: Phaser.GameObjects.Image; trail: Phaser.GameObjects.Rectangle }>();
  game.boards.forEach((b) => {
    const key = makeTexture(scene, `board-${b.w}`, b.w, 8, game.dpr, (ctx) => {
      ctx.fillStyle = "#ffd23f";
      ctx.beginPath();
      ctx.ellipse(b.w / 2, 4, b.w / 2, 4, 0, 0, 7);
      ctx.fill();
      ctx.fillStyle = "#ff4f9a";
      ctx.fillRect(6, 3, b.w - 12, 2);
    });
    entries.set(b, {
      image: scene.add.image(0, 0, key).setOrigin(0, 0).setDepth(depth),
      trail: scene.add
        .rectangle(0, 0, 4 * game.dpr, 2 * game.dpr, 0xffffff, 1)
        .setOrigin(0, 0)
        .setDepth(depth),
    });
  });

  return {
    sync(game) {
      const dpr = game.dpr;
      entries.forEach(({ image, trail }, b) => {
        image.setPosition(b.x * dpr, b.y * dpr);
        const driving = b.moving && b.x < b.toX;
        trail.setVisible(!!driving);
        if (driving) trail.setPosition((b.x - 6 - (game.frame % 4)) * dpr, (b.y + 4) * dpr);
      });
    },
    destroy() {
      entries.forEach(({ image, trail }) => {
        image.destroy();
        trail.destroy();
      });
    },
  };
}
