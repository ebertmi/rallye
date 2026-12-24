// Ansicht Gefahren der Schwerkraft-Welt: rote Stacheln an der Decke, Schwerkraft-Pads, Decke mit Zacken.
// Entspricht den Abschnitten rspikes, pad und ceil in drawThings (src/engine/draw/things.ts).
import type * as Phaser from "phaser";
import { floorY } from "../../engine/constants.ts";
import { makeTexture } from "../textures.ts";
import type { View } from "./index.ts";

const spikeDepth = -7.498,
  padDepth = -7.497,
  ceilDepth = -7.496;

export function createHazardsView(scene: Phaser.Scene, game: Game): View {
  const dpr = game.dpr,
    level = game.level;
  const objects: Phaser.GameObjects.GameObject[] = [];

  /* Rote Stacheln: je Abschnitt ein TileSprite aus einer 8 × 10-Kachel */
  const spikeKey = makeTexture(scene, "hazard-rspike", 8, 10, dpr, (ctx) => {
    ctx.fillStyle = "#e8e8ff";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(4, 10);
    ctx.lineTo(8, 0);
    ctx.fill();
  });
  (level.rspikes || []).forEach(({ from: a, to: b }) => {
    const count = Math.ceil((b - 1 - a) / 8); /* Zacken bei x = a; x < b - 1; x += 8 */
    if (count <= 0) return;
    objects.push(
      scene.add
        .tileSprite(a * dpr, 40 * dpr, count * 8 * dpr, 10 * dpr, spikeKey)
        .setOrigin(0, 0)
        .setDepth(spikeDepth),
    );
  });

  /* Schwerkraft-Pads: Farbe und Spitze ändern sich je Bild */
  const pads: { from: number; to: number; up: boolean }[] = [];
  if (level.gpad) pads.push({ from: level.gpad.from, to: level.gpad.to, up: true });
  (level.gpads || []).forEach(({ from, to }) => pads.push({ from, to, up: true }));
  (level.rpads || []).forEach(({ from, to }) => pads.push({ from, to, up: false }));
  const padGraphics = pads.length ? scene.add.graphics().setDepth(padDepth) : undefined;
  if (padGraphics) objects.push(padGraphics);

  /* Decke: dunkles Band und Zacken über die ganze Levelbreite (Zacken an Vielfachen von 10) */
  if (level.ceil) {
    const ceil = level.ceil,
      startX = -20,
      width = game.levelWidth + game.viewWidth + 40;
    const ceilKey = makeTexture(scene, "hazard-ceil", 10, 12, dpr, (ctx) => {
      ctx.fillStyle = "#e8e8ff";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(5, 12);
      ctx.lineTo(10, 0);
      ctx.fill();
    });
    objects.push(
      scene.add
        .rectangle(startX * dpr, 0, width * dpr, (ceil - 14) * dpr, 0x3a2a5a, 1)
        .setOrigin(0, 0)
        .setDepth(ceilDepth),
      scene.add
        .tileSprite(startX * dpr, (ceil - 14) * dpr, width * dpr, 12 * dpr, ceilKey)
        .setOrigin(0, 0)
        .setDepth(ceilDepth),
    );
  }

  return {
    sync(game) {
      if (!padGraphics) return;
      const dpr = game.dpr;
      /* bewusst pro Frame */
      padGraphics.clear();
      pads.forEach(({ from: a, to: b, up }) => {
        padGraphics.fillStyle((up ? game.gravityDir > 0 : game.gravityDir < 0) ? 0x7ef9ff : 0x3a6a7a, 1);
        const y = up ? floorY : 40,
          wobble = Math.sin(game.frame * 0.15) * 2;
        padGraphics.fillRect(a * dpr, (up ? y - 3 : y) * dpr, (b - a) * dpr, 3 * dpr);
        if (up)
          padGraphics.fillTriangle(
            (a + 2) * dpr,
            (y - 6) * dpr,
            ((a + b) / 2) * dpr,
            (y - 16 - wobble) * dpr,
            (b - 2) * dpr,
            (y - 6) * dpr,
          );
        else
          padGraphics.fillTriangle(
            (a + 2) * dpr,
            (y + 6) * dpr,
            ((a + b) / 2) * dpr,
            (y + 16 + wobble) * dpr,
            (b - 2) * dpr,
            (y + 6) * dpr,
          );
      });
    },
    destroy() {
      objects.forEach((object) => object.destroy());
    },
  };
}
