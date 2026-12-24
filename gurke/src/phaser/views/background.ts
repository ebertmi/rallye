// Ansicht Hintergrund (Probe Welt 1, Deko „hills“): Himmel, funkelnde Sterne, zwei Hügel-Ebenen mit Parallaxe.
// Entspricht drawBG in src/engine/draw/background.ts, aber mit Texturen statt Zeichnen pro Bild.
import type * as Phaser from "phaser";
import { floorY, viewHeight } from "../../engine/constants.ts";
import { makeTexture } from "../textures.ts";
import type { View } from "./index.ts";

const depth = -10; /* hinter der Leinwand-Schicht */

export function createBackgroundView(scene: Phaser.Scene, game: Game): View {
  const dpr = game.dpr,
    theme = game.theme;

  /* Himmel: senkrechter Verlauf, 1 Einheit breit, auf Bildbreite gestreckt */
  const skyKey = makeTexture(scene, `sky-${theme.sky.join("-")}`, 1, viewHeight, dpr, (ctx) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, viewHeight);
    gradient.addColorStop(0, theme.sky[0]);
    gradient.addColorStop(1, theme.sky[1]);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1, viewHeight);
  });
  const sky = scene.add.image(0, 0, skyKey).setOrigin(0, 0).setDepth(depth).setScrollFactor(0);

  /* Sterne: weißes Quadrat 1,5 × 1,5, Helligkeit pro Bild */
  const starKey = makeTexture(scene, "star", 1.5, 1.5, dpr, (ctx) => {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 1.5, 1.5);
  });
  const stars =
    theme.deco === "clouds"
      ? []
      : game.stars.map((star) =>
          scene.add
            .image(Math.round(star.x * dpr), Math.round(star.y * dpr), starKey)
            .setOrigin(0, 0)
            .setDepth(depth)
            .setScrollFactor(0),
        );

  /* Hügel: Halbkreis je Deko-Element, gerade Elemente hinten (far), ungerade vorne (near) */
  const hills = game.decorations.map((decoration, index) => {
    const layer = index % 2,
      color = layer ? theme.near : theme.far,
      radius = 40 + decoration.size * 50;
    const key = makeTexture(scene, `hill-${color}-${radius.toFixed(2)}`, radius * 2, radius, dpr, (ctx) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(radius, radius, radius, Math.PI, 0);
      ctx.fill();
    });
    return scene.add
      .image(0, Math.round((floorY + 10) * dpr), key)
      .setOrigin(0.5, 1)
      .setDepth(depth + 1 + layer)
      .setScrollFactor(0);
  });

  return {
    sync(game) {
      const dpr = game.dpr,
        shakeX = game.shakeX * dpr,
        shakeY = game.shakeY * dpr;
      sky.setPosition(shakeX, shakeY).setDisplaySize(game.viewWidth * dpr, viewHeight * dpr);
      game.stars.forEach((star, index) => {
        const image = stars[index];
        if (!image) return;
        image.setPosition(star.x * dpr + shakeX, star.y * dpr + shakeY);
        image.setAlpha(0.25 + 0.35 * Math.abs(Math.sin(game.frame * 0.02 + star.size * 9)));
      });
      const cameraX = Math.round(game.cameraX * dpr) / dpr;
      game.decorations.forEach((decoration, index) => {
        const layer = index % 2,
          factor = layer ? 0.45 : 0.2,
          span = Math.max(game.levelWidth, 800) * factor + game.viewWidth + 200,
          x = ((((decoration.x * factor - cameraX * factor) % span) + span) % span) - 100;
        hills[index].setPosition(Math.round(x * dpr) + shakeX, Math.round((floorY + 10) * dpr) + shakeY);
      });
    },
    destroy() {
      sky.destroy();
      stars.forEach((image) => image.destroy());
      hills.forEach((image) => image.destroy());
    },
  };
}
