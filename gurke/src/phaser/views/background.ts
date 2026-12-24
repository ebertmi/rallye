// Ansicht Hintergrund (Deko hills, trees, city, sea, dunes, clouds, factory, village, fire): Himmel, funkelnde Sterne, zwei Hügel-Ebenen mit Parallaxe.
// Entspricht drawBG in src/engine/draw/background.ts, aber mit Texturen statt Zeichnen pro Bild.
import * as PhaserLib from "phaser";
import type * as Phaser from "phaser";
import { floorY, viewHeight } from "../../engine/constants.ts";
import { paintDecoration } from "../../engine/draw/background.ts";
import { makeTexture } from "../textures.ts";
import type { View } from "./index.ts";

const depth = -10; /* hinter der Leinwand-Schicht */

/* CSS-Farbe (#rgb, #rrggbb) → Farbzahl */
const toColor = (css: string) => PhaserLib.Display.Color.ValueToColor(css).color;
/* fillPoints braucht nur x und y; der Typ verlangt Vector2 */
const asPoints = (pts: { x: number; y: number }[]) => pts as Phaser.Math.Vector2[];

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

  /* Dorf-Himmel: Mond (Ort hängt an der Bildbreite) und sieben Hügel mit Parallaxe, vor den Sternen, hinter den Elementen */
  let moon: Phaser.GameObjects.Image | undefined;
  const hills: { image: Phaser.GameObjects.Image; index: number }[] = [];
  if (theme.deco === "village") {
    const moonKey = makeTexture(scene, "village-moon", 84, 84, dpr, (ctx) => {
      ctx.fillStyle = "#ffd23f";
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(42, 42, 26, 0, 7);
      ctx.fill();
      ctx.globalAlpha = 0.25;
      ctx.beginPath();
      ctx.arc(42, 42, 40, 0, 7);
      ctx.fill();
    });
    moon = scene.add
      .image(0, 150 * dpr, moonKey)
      .setOrigin(0.5, 0.5)
      .setDepth(depth + 0.5)
      .setScrollFactor(0);
    for (let k = 0; k < 7; k++) {
      const height = 34 + ((k * 23) % 20),
        hillKey = makeTexture(scene, `village-hill-${height}`, 222, height + 2, dpr, (ctx) => {
          ctx.fillStyle = "#4a3a7a";
          ctx.beginPath();
          ctx.ellipse(111, height, 110, height, 0, Math.PI, 0);
          ctx.fill();
        });
      hills.push({
        image: scene.add
          .image(0, 175 * dpr, hillKey)
          .setOrigin(0.5, height / (height + 2))
          .setDepth(depth + 0.5)
          .setScrollFactor(0),
        index: k,
      });
    }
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
      case "clouds": {
        /* Wolken hängen am Himmel (y absolut), hier relativ zu base */
        const cy = 30 + decoration.depth * 120 - (floorY + 10);
        return [-26, 60, Math.floor(cy - 36), Math.ceil(cy + 26)];
      }
      case "factory":
        return [-2, 42, -Math.ceil(50 + decoration.size * 70) - 32, 2];
      case "village":
        return [-22, 76, -100, 4];
      case "dunes":
        return [-112, 112, -64, 2];
      default: {
        /* hills */
        const radius = Math.ceil(40 + decoration.size * 50) + 2;
        return [-radius, radius, -radius, 2];
      }
    }
  };
  const baseY = floorY + 10;
  /* Windräder (village, hinten, 0.25 ≤ depth < 0.4): Flügel als eigene Textur, drehen sich um die Nabe */
  const bladeKey =
    theme.deco === "village"
      ? makeTexture(scene, `village-blades-${theme.far}`, 44, 44, dpr, (ctx) => {
          ctx.fillStyle = theme.far;
          ctx.translate(22, 22);
          for (let k = 0; k < 3; k++) {
            ctx.fillRect(-1, 0, 2, 20);
            ctx.rotate(2.094);
          }
        })
      : "";
  const blades: (Phaser.GameObjects.Image | undefined)[] = [];
  const decos = game.decorations.map((decoration, index) => {
    const layer = index % 2,
      color = layer ? theme.near : theme.far,
      [left, right, top, bottom] = extent(decoration, layer);
    /* Feuer ist ganz bewegt (Graphics unten), kein Bild */
    if (theme.deco === "fire") {
      blades.push(undefined);
      return undefined;
    }
    const key = makeTexture(
      scene,
      `deco-${theme.deco}-${index}-${color}-${decoration.size.toFixed(3)}-${decoration.depth.toFixed(3)}`,
      right - left,
      bottom - top,
      dpr,
      (ctx) => {
        ctx.translate(-left, -top);
        if (theme.deco === "clouds") {
          /* weiß, Deckkraft setzt das Bild (0.9 vorne, 0.6 hinten) */
          const cy = 30 + decoration.depth * 120 - baseY;
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(0, cy, 14 + decoration.size * 10, 0, 7);
          ctx.arc(18, cy - 6, 18 + decoration.size * 10, 0, 7);
          ctx.arc(36, cy, 14 + decoration.size * 8, 0, 7);
          ctx.fill();
          return;
        }
        ctx.fillStyle = color;
        paintDecoration(ctx, theme.deco, decoration, index, layer, 0, 0, game.frame, theme, false);
      },
    );
    const image = scene.add
      .image(0, Math.round(baseY * dpr), key)
      .setOrigin(-left / (right - left), -top / (bottom - top))
      .setDepth(depth + 1 + layer)
      .setScrollFactor(0);
    if (theme.deco === "clouds") image.setAlpha(layer ? 0.9 : 0.6);
    const windmill = theme.deco === "village" && !layer && decoration.depth >= 0.25 && decoration.depth < 0.4;
    blades.push(
      windmill
        ? scene.add
            .image(0, 0, bladeKey)
            .setOrigin(0.5, 0.5)
            .setDepth(depth + 1)
            .setScrollFactor(0)
        : undefined,
    );
    return image;
  });

  /* Bewegtes pro Bild: Rauch (Fabrik, vorne) und Flammen (Feuer), je Ebene ein Graphics */
  const motion = [0, 1].map((layer) =>
    scene.add
      .graphics()
      .setDepth(depth + 1 + layer)
      .setScrollFactor(0),
  );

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
        const px = Math.round(x * dpr) + shakeX;
        decos[index]?.setPosition(px, Math.round(baseY * dpr) + shakeY);
        blades[index]
          ?.setPosition(px, Math.round((baseY - 60) * dpr) + shakeY)
          .setRotation(game.frame * 0.01 + index + 2.094);
      });
      moon?.setPosition(Math.round(game.viewWidth * 0.72) * dpr + shakeX, 150 * dpr + shakeY);
      hills.forEach(({ image, index }) => {
        const hx = ((((index * 130 - cameraX * 0.08) % 910) + 910) % 910) - 130;
        image.setPosition(Math.round(hx * dpr) + shakeX, 175 * dpr + shakeY);
      });
      motion.forEach((graphics) => graphics.clear()); /* bewusst pro Frame */
      if (theme.deco === "factory" || theme.deco === "fire")
        game.decorations.forEach((decoration, index) => {
          const layer = index % 2,
            factor = layer ? 0.45 : 0.2,
            span = Math.max(game.levelWidth, 800) * factor + game.viewWidth + 200,
            x = Math.round((((((decoration.x * factor - cameraX * factor) % span) + span) % span) - 100) * dpr) / dpr,
            base = floorY + 10,
            graphics = motion[layer];
          if (theme.deco === "factory" && layer) {
            const h = 50 + decoration.size * 70,
              sy = base - h - 34 - ((game.frame * 0.5 + decoration.depth * 60) % 60);
            graphics.fillStyle(0xc8c8dc, 0.25);
            graphics.fillCircle(
              (x + 12 + Math.sin(sy * 0.1) * 4) * dpr + shakeX,
              sy * dpr + shakeY,
              (6 + (base - h - 34 - sy) * 0.1) * dpr,
            );
          } else if (theme.deco === "fire") {
            const sway = Math.sin(game.frame * 0.08 + index) * 10,
              tipY = base - 40 - decoration.size * 50 - sway,
              points: { x: number; y: number }[] = [];
            /* quadratische Bézierkurve (x-12, base) – (x, tipY) – (x+12, base) als Vieleck */
            for (let step = 0; step <= 12; step++) {
              const t = step / 12,
                u = 1 - t;
              points.push({
                x: (u * u * (x - 12) + 2 * u * t * x + t * t * (x + 12)) * dpr + shakeX,
                y: (u * u * base + 2 * u * t * tipY + t * t * base) * dpr + shakeY,
              });
            }
            graphics.fillStyle(
              toColor(layer ? "#ff4f2a" : "#7a1a0a"),
              0.25 + 0.15 * Math.sin(game.frame * 0.1 + index),
            );
            graphics.fillPoints(asPoints(points), true);
          }
        });
    },
    destroy() {
      sky.destroy();
      stars.forEach((image) => image.destroy());
      skyExtras.forEach((extra) => extra.image.destroy());
      decos.forEach((image) => image?.destroy());
      blades.forEach((image) => image?.destroy());
      moon?.destroy();
      hills.forEach(({ image }) => image.destroy());
      motion.forEach((graphics) => graphics.destroy());
    },
  };
}
