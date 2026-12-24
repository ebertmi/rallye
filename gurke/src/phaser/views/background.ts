// Ansicht Hintergrund (Deko hills, trees, city, sea, dunes): Himmel, funkelnde Sterne, zwei Hügel-Ebenen mit Parallaxe.
// Entspricht drawBG in src/engine/draw/background.ts, aber mit Texturen statt Zeichnen pro Bild.
import type * as Phaser from "phaser";
import { floorY, viewHeight } from "../../engine/constants.ts";
import { paintDecoration } from "../../engine/draw/background.ts";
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

  /* Himmels-Zusätze (feste Orte, wackeln mit): Sonne mit Streifen (Dünen), rosa Halbkreis (Stadt, Meer) */
  const skyExtras: { image: Phaser.GameObjects.Image; x: number; y: number }[] = [];
  if (theme.deco === "dunes") {
    const sunKey = makeTexture(scene, `sun-dunes-${theme.sky[1]}`, 84, 72, dpr, (ctx) => {
      ctx.translate(-258, -84);
      ctx.fillStyle = "#ffd23f";
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.arc(300, 120, 34, 0, 7);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = theme.sky[1];
      for (let k = 0; k < 4; k++) ctx.fillRect(260, 112 + k * 9, 80, 3);
    });
    skyExtras.push({
      image: scene.add
        .image(258 * dpr, 84 * dpr, sunKey)
        .setOrigin(0, 0)
        .setDepth(depth + 0.5)
        .setScrollFactor(0),
      x: 258,
      y: 84,
    });
  }
  if (theme.deco === "city" || theme.deco === "sea") {
    const arcKey = makeTexture(scene, "pink-arc", 144, 74, dpr, (ctx) => {
      ctx.translate(-128, -98);
      ctx.fillStyle = "#ff4fa3";
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.arc(200, 170, 70, Math.PI, 0);
      ctx.fill();
    });
    skyExtras.push({
      image: scene.add
        .image(128 * dpr, 98 * dpr, arcKey)
        .setOrigin(0, 0)
        .setDepth(depth + 0.5)
        .setScrollFactor(0),
      x: 128,
      y: 98,
    });
  }

  /* Deko-Elemente: je eines eine Textur aus paintDecoration; gerade Elemente hinten (far), ungerade vorne (near).
     Ausmaß relativ zum Bezugspunkt (x, base): [links, rechts, oben, unten], ganzzahlig und großzügig. */
  const extent = (decoration: Decoration, layer: number): [number, number, number, number] => {
    switch (theme.deco) {
      case "trees":
        return [-30, 30, -100, 14];
      case "city":
        return [-2, Math.ceil(24 + decoration.depth * 20) + 2, -Math.ceil(40 + decoration.size * 90) - 2, 2];
      case "sea":
        return layer ? [-2, 36, -60, 4] : [-2, 54, -60, 24];
      case "dunes":
        return [-112, 112, -64, 2];
      default: {
        /* hills */
        const radius = Math.ceil(40 + decoration.size * 50) + 2;
        return [-radius, radius, -radius, 2];
      }
    }
  };
  const decos = game.decorations.map((decoration, index) => {
    const layer = index % 2,
      color = layer ? theme.near : theme.far,
      [left, right, top, bottom] = extent(decoration, layer),
      key = makeTexture(
        scene,
        `deco-${theme.deco}-${index}-${color}-${decoration.size.toFixed(3)}-${decoration.depth.toFixed(3)}`,
        right - left,
        bottom - top,
        dpr,
        (ctx) => {
          ctx.translate(-left, -top);
          ctx.fillStyle = color;
          paintDecoration(ctx, theme.deco, decoration, index, layer, 0, 0, game.frame, theme);
        },
      );
    return scene.add
      .image(0, Math.round((floorY + 10) * dpr), key)
      .setOrigin(-left / (right - left), -top / (bottom - top))
      .setDepth(depth + 1 + layer)
      .setScrollFactor(0);
  });

  return {
    sync(game) {
      const dpr = game.dpr,
        shakeX = game.shakeX * dpr,
        shakeY = game.shakeY * dpr;
      skyExtras.forEach((extra) => extra.image.setPosition(extra.x * dpr + shakeX, extra.y * dpr + shakeY));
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
        decos[index].setPosition(Math.round(x * dpr) + shakeX, Math.round((floorY + 10) * dpr) + shakeY);
      });
    },
    destroy() {
      sky.destroy();
      stars.forEach((image) => image.destroy());
      skyExtras.forEach((extra) => extra.image.destroy());
      decos.forEach((image) => image.destroy());
    },
  };
}
