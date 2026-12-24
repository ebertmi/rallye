// Ansicht Schilder (Probe Welt 1): Brett, Pfosten und Text je Schild einmal als Textur.
// Entspricht drawSigns in src/engine/draw/world.ts.
import type * as Phaser from "phaser";
import { floorY } from "../../engine/constants.ts";
import { makeTexture } from "../textures.ts";
import type { View } from "./index.ts";

const depth = -7.8;
const font = "bold 8px Nunito, sans-serif";

export function createSignsView(scene: Phaser.Scene, game: Game): View {
  const dpr = game.dpr,
    measure = document.createElement("canvas").getContext("2d");
  measure.font = font;
  const images = (game.level.signs || []).map(({ x, text }) => {
    const w = Math.max(40, measure.measureText(text).width + 10),
      y = floorY - 46;
    const key = makeTexture(scene, `sign-${text}`, w, 46, dpr, (ctx) => {
      ctx.font = font;
      ctx.fillStyle = "#6b3e1f";
      ctx.fillRect(w / 2 - 2, 14, 4, 32);
      ctx.fillStyle = "#c98a4b";
      ctx.fillRect(0, 0, w, 16);
      ctx.fillStyle = "#8a5a2b";
      ctx.fillRect(0, 14, w, 2);
      ctx.fillStyle = "#2a1650";
      ctx.textAlign = "center";
      ctx.fillText(text, w / 2, 11);
    });
    return scene.add
      .image(Math.round((x - w / 2) * dpr), y * dpr, key)
      .setOrigin(0, 0)
      .setDepth(depth);
  });

  return {
    sync() {},
    destroy() {
      images.forEach((image) => image.destroy());
    },
  };
}
