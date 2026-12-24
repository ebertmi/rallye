// Ansicht Vögel (Teppich-Welt): Malcode von drawBird in einer Welt-Leinwand (Flügelschlag verformt sich jedes Bild).
// Entspricht dem Vogel-Teil im Block „Teppich-Welt“ in drawThings (src/engine/draw/things.ts).
import type * as Phaser from "phaser";
import { drawBird } from "../../engine/draw/actors.ts";
import { createWorldCanvas } from "./canvas.ts";
import type { View } from "./index.ts";

const depth = -7.5;

export function createBirdsView(scene: Phaser.Scene, game: Game): View {
  if (game.mode !== "fly") return { sync() {}, destroy() {} };
  const canvas = createWorldCanvas(scene, game, "birds-canvas", depth);
  return {
    sync(game) {
      /* nur aktive, lebende Vögel; keine in Sicht → nichts zeichnen */
      const any = game.birds.some((b) => b.active && !b.dead);
      canvas.paint(
        any
          ? (g) => {
              g.birds.forEach((b) => {
                if (!b.active || b.dead) return;
                drawBird(g, b);
              });
            }
          : null,
      );
    },
    destroy() {
      canvas.destroy();
    },
  };
}
