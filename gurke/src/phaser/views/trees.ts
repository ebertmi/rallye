// Ansicht Bäume (Probe Welt 1): Stamm und Krone als Textur, Äpfel einzeln aus dem Zustand nachgeführt.
// Entspricht dem Baum-Abschnitt in drawThings (src/engine/draw/things.ts).
import type * as Phaser from "phaser";
import { floorY } from "../../engine/constants.ts";
import { makeTexture } from "../textures.ts";
import type { View } from "./index.ts";

const depth = -7.7;

export function createTreesView(scene: Phaser.Scene, game: Game): View {
  const dpr = game.dpr;
  /* Baum: x-Mitte bei 42, y beginnt bei 84 (Krone oben) und endet bei 200 (Stamm unten) */
  const treeKey = makeTexture(scene, "tree", 84, 116, dpr, (ctx) => {
    const x = 42;
    ctx.translate(0, -84);
    ctx.fillStyle = "#6b3e1f";
    ctx.fillRect(x - 6, 130, 12, 70);
    ctx.fillRect(x - 14, 150, 10, 4);
    ctx.fillStyle = "#2e8b3d";
    ctx.beginPath();
    ctx.arc(x, 118, 34, 0, 7);
    ctx.arc(x - 22, 128, 20, 0, 7);
    ctx.arc(x + 22, 128, 20, 0, 7);
    ctx.fill();
    ctx.fillStyle = "#3fae4f";
    ctx.beginPath();
    ctx.arc(x - 8, 108, 18, 0, 7);
    ctx.fill();
  });
  /* Apfel: Mittelpunkt bei (5, 8), Stiel darüber */
  const appleKey = (name: string, color: string) =>
    makeTexture(scene, name, 10, 13, dpr, (ctx) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(5, 8, 5, 0, 7);
      ctx.fill();
      ctx.fillStyle = "#ffb0b0";
      ctx.fillRect(2, 5, 2, 2);
      ctx.fillStyle = "#4a2a10";
      ctx.fillRect(4.5, 0, 1, 3);
    });
  const normalKey = appleKey("apple", "#e8323c"),
    flashKey = appleKey("apple-flash", "#ff6a6a");
  const shadowKey = makeTexture(scene, "apple-shadow", 14, 4, dpr, (ctx) => {
    ctx.fillStyle = "rgba(0,0,0,.3)";
    ctx.beginPath();
    ctx.ellipse(7, 2, 7, 2, 0, 0, 7);
    ctx.fill();
  });

  const objects: Phaser.GameObjects.Image[] = [];
  const trees = game.trees.map((tree) => {
    objects.push(
      scene.add
        .image(Math.round((tree.x - 42) * dpr), 84 * dpr, treeKey)
        .setOrigin(0, 0)
        .setDepth(depth),
    );
    const apples = tree.apples.map((apple) => {
      const image = scene.add
          .image(0, 0, normalKey)
          .setOrigin(0.5, 8 / 13)
          .setDepth(depth),
        shadow = scene.add.image(0, 0, shadowKey).setOrigin(0.5, 0.5).setDepth(depth);
      objects.push(image, shadow);
      return { apple, image, shadow };
    });
    return apples;
  });

  return {
    sync(game) {
      const dpr = game.dpr;
      for (const apples of trees)
        for (const { apple, image, shadow } of apples) {
          const hidden = apple.mode === 4 || apple.mode === 5;
          image.setVisible(!hidden);
          shadow.setVisible(false);
          if (hidden) continue;
          image.setTexture(apple.mode === 1 && game.frame % 6 < 3 ? flashKey : normalKey);
          image.setPosition(apple.x * dpr, apple.y * dpr);
          if (apple.mode === 2 && game.level.shadows !== false) {
            const size = Math.max(2, 7 - (floorY - apple.y) / 20);
            shadow
              .setVisible(true)
              .setPosition(apple.x * dpr, (floorY + 1) * dpr)
              .setScale(size / 7, 1);
          }
        }
    },
    destroy() {
      objects.forEach((object) => object.destroy());
    },
  };
}
