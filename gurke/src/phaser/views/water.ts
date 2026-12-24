// Ansicht Wasser: blaues Band mit laufenden Wellen unter dem Boden.
// Entspricht dem Abschnitt level.water in drawThings (src/engine/draw/things.ts).
import type * as Phaser from "phaser";
import { floorY } from "../../engine/constants.ts";
import { makeTexture } from "../textures.ts";
import type { View } from "./index.ts";

const depth = -7.75;

export function createWaterView(scene: Phaser.Scene, game: Game): View {
  if (!game.level.water) return { sync() {}, destroy() {} };
  const dpr = game.dpr,
    startX = -40,
    width = game.levelWidth + game.viewWidth + 80;
  /* Band über die ganze Levelbreite */
  const band = scene.add
    .rectangle(startX * dpr, (floorY + 4) * dpr, width * dpr, 40 * dpr, 0x1f6fd1, 1)
    .setOrigin(0, 0)
    .setDepth(depth);
  /* Wellen: 20-px-Kachel mit Halbkreis (Mitte bei x = 10), Wellenmitten im Malcode bei 20k + Versatz */
  const waveKey = makeTexture(scene, "water-wave", 20, 6, dpr, (ctx) => {
    ctx.fillStyle = "#7ef9ff";
    ctx.beginPath();
    ctx.arc(10, 6, 6, Math.PI, 0);
    ctx.fill();
  });
  const waves = scene.add
    .tileSprite(startX * dpr, floorY * dpr, width * dpr, 6 * dpr, waveKey)
    .setOrigin(0, 0)
    .setDepth(depth);
  return {
    sync(game) {
      const offset = (game.frame * 0.8) % 20;
      /* Kachelmitte (10) soll bei 20k + offset liegen; startX ist ein Vielfaches von 20 */
      waves.tilePositionX = (10 - offset) * game.dpr;
    },
    destroy() {
      band.destroy();
      waves.destroy();
    },
  };
}
