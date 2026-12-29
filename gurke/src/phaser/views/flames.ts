// Ansicht Flammen: Sockel je Richtung und Zustand, dazu das Flackern aus game.flameFlicker.
// Entspricht dem Flammen-Abschnitt in drawThings (src/engine/draw/things.ts); gewürfelt wird dort in rollFlames, nicht hier.
import * as PhaserLib from "phaser";
import type * as Phaser from "phaser";
import type { View } from "./index.ts";

const flamesDepth = -7.58;

/* CSS-Farbe → Farbzahl und eigene Deckkraft, je Farbe nur einmal */
const colorCache = new Map<string, { color: number; alpha: number }>();
function toColor(css: string): { color: number; alpha: number } {
  let c = colorCache.get(css);
  if (c === undefined) {
    const parsed = PhaserLib.Display.Color.ValueToColor(css);
    c = { color: parsed.color, alpha: parsed.alphaGL };
    colorCache.set(css, c);
  }
  return c;
}

export function createFlamesView(scene: Phaser.Scene, game: Game): View {
  const graphics = scene.add.graphics().setDepth(flamesDepth);
  void game;

  return {
    sync(game) {
      const dpr = game.dpr;
      const fill = (css: string, x: number, y: number, w: number, h: number) => {
        const c = toColor(css);
        graphics.fillStyle(c.color, c.alpha);
        graphics.fillRect(x * dpr, y * dpr, w * dpr, h * dpr);
      };
      /* bewusst pro Frame */
      graphics.clear();
      (game.flameFlicker || []).forEach(({ flame: f, state: st, baseY: y0, rects }) => {
        if (f.dir === "up") {
          fill(st === 1 ? "#ff4f2a" : "#5a5a7a", f.x, y0 - 6, 16, 6);
          if (st === 1) fill("rgba(255,79,42,.35)", f.x - 2, y0 - 10, 20, 4);
        } else if (f.dir === "down") {
          fill(st === 1 ? "#ff4f2a" : "#5a5a7a", f.x, y0 - 6, 16, 6);
        } else {
          fill("#5a5a7a", f.x, y0 - 30, 14, 30);
          fill(st === 1 ? "#ff4f2a" : "#3a3a5a", f.x - 4, y0 - 21, 6, 10);
        }
        rects.forEach((r) => fill(r.color, r.x, r.y, r.w, r.h));
      });
    },
    destroy() {
      graphics.destroy();
    },
  };
}
