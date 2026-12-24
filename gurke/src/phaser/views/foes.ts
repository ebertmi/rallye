// Ansicht Gegner (Probe Welt 1): je Art und Animationsphase eine Textur, Blickrichtung per flipX.
// Entspricht drawFoe (src/engine/draw/actors.ts); gezeichnet wird mit Blick nach links (dir < 0).
import type * as Phaser from "phaser";
import { makeTexture } from "../textures.ts";
import type { View } from "./index.ts";

const depth = -7.5,
  size = 40 /* Texturgröße in Spiel-Einheiten */,
  margin = 10; /* Abstand der Gegner-Box zum Texturrand */

/* Animationsphase aus dem Zustand: wenige Stufen statt stetiger Werte (jede Stufe ist eine Textur) */
function phaseOf(game: Game, o: Foe): number[] {
  if (o.kind === "zwiebel" || o.kind === "knoblauch")
    return [Math.round(Math.sin(game.frame * 0.3 + o.phase) * 2), Math.floor((game.frame % 20) / 5)];
  if (o.kind === "tomatino")
    return [
      Math.round(Math.abs(Math.sin(game.frame * 0.25 + o.phase)) * 4),
      game.frame % 10 < 5 ? 0 : 1,
      o.dir < 0 ? 0 : 1,
    ];
  if (o.kind === "biene") return [game.frame % 4 < 2 ? 0 : 1];
  return [];
}

/* Malt einen Gegner mit Box-Ecke oben links bei (0, 0), Blick nach links */
function paintFoe(ctx: CanvasRenderingContext2D, kind: string, phase: number[]) {
  const x = 0,
    y = 0;
  if (kind === "zwiebel" || kind === "knoblauch") {
    const kn = kind === "knoblauch",
      w = phase[0] * 0.75;
    ctx.fillStyle = kn ? "#f7f1e3" : "#e9d7ff";
    ctx.beginPath();
    ctx.ellipse(x + 9, y + 11, 9, 8, 0, 0, 7);
    ctx.fill();
    ctx.fillStyle = kn ? "#e6d6b4" : "#c77dff";
    ctx.beginPath();
    ctx.moveTo(x + 4, y + 5);
    ctx.quadraticCurveTo(x + 9, y - 6, x + 14, y + 5);
    ctx.fill();
    ctx.fillStyle = kn ? "#cfe3a0" : "#7fd66b";
    ctx.fillRect(x + 8, y - 6, 2, 6);
    if (kn) {
      ctx.strokeStyle = "rgba(170,140,100,.55)";
      ctx.beginPath();
      ctx.moveTo(x + 4, y + 6);
      ctx.quadraticCurveTo(x + 2, y + 14, x + 6, y + 18);
      ctx.moveTo(x + 14, y + 6);
      ctx.quadraticCurveTo(x + 16, y + 14, x + 12, y + 18);
      ctx.stroke();
    }
    ctx.strokeStyle = kn ? "rgba(170,140,100,.6)" : "rgba(160,100,220,.6)";
    ctx.beginPath();
    ctx.moveTo(x + 9, y + 3);
    ctx.lineTo(x + 9, y + 18);
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.fillRect(x + 3, y + 8, 4, 4);
    ctx.fillRect(x + 9, y + 8, 3, 4);
    ctx.fillStyle = "#1a0b2e";
    ctx.fillRect(x + 3, y + 9, 2, 3);
    ctx.fillRect(x + 9, y + 9, 2, 3);
    ctx.fillStyle = "#7ef9ff";
    ctx.fillRect(x + 4, y + 13 + phase[1] * 0.8, 1, 2);
    ctx.fillStyle = "#8a5a2a";
    ctx.fillRect(x + 4 + w, y + 18, 3, 2);
    ctx.fillRect(x + 11 - w, y + 18, 3, 2);
  } else if (kind === "igel") {
    ctx.fillStyle = "#5a3a2a";
    ctx.beginPath();
    for (let k = 0; k <= 8; k++) {
      const a = Math.PI + (k * Math.PI) / 8,
        r = k % 2 ? 6 : 12;
      ctx.lineTo(x + 9 + Math.cos(a) * r, y + 16 + Math.sin(a) * r);
    }
    ctx.fill();
    ctx.fillStyle = "#e8e8ff";
    for (let k = 1; k < 8; k += 2) {
      const a = Math.PI + (k * Math.PI) / 8;
      ctx.fillRect(x + 9 + Math.cos(a) * 11 - 1, y + 16 + Math.sin(a) * 11 - 1, 2, 2);
    }
    ctx.fillStyle = "#d9a070";
    ctx.beginPath();
    ctx.ellipse(x + 3, y + 14, 5, 4, 0, 0, 7);
    ctx.fill();
    ctx.fillStyle = "#1a0b2e";
    ctx.fillRect(x + 0, y + 13, 2, 2);
    ctx.fillRect(x + 3, y + 11, 2, 2);
  } else if (kind === "tomatino") {
    const b = phase[0] / 2;
    ctx.fillStyle = "#e8323c";
    ctx.beginPath();
    ctx.ellipse(x + 7, y + 8 - b, 7, 6, 0, 0, 7);
    ctx.fill();
    ctx.fillStyle = "#ff8a8a";
    ctx.fillRect(x + 3, y + 4 - b, 3, 2);
    ctx.fillStyle = "#3fae4f";
    ctx.fillRect(x + 5, y + 1 - b, 5, 2);
    ctx.fillRect(x + 7, y - 1 - b, 1, 2);
    ctx.fillStyle = "#fff";
    ctx.fillRect(x + (phase[2] ? 7 : 2), y + 6 - b, 3, 3);
    ctx.fillStyle = "#1a0b2e";
    ctx.fillRect(x + (phase[2] ? 8 : 2), y + 7 - b, 2, 2);
    ctx.fillStyle = "#8a1a1a";
    ctx.fillRect(x + 2 + (phase[1] ? 2 : 0), y + 13, 3, 1);
    ctx.fillRect(x + 8 + (phase[1] ? 0 : 2), y + 13, 3, 1);
  } else if (kind === "biene") {
    ctx.fillStyle = "#ffd23f";
    ctx.beginPath();
    ctx.ellipse(x + 8, y + 8, 8, 6, 0, 0, 7);
    ctx.fill();
    ctx.fillStyle = "#1a0b2e";
    ctx.fillRect(x + 6, y + 2, 2, 12);
    ctx.fillRect(x + 10, y + 2, 2, 12);
    ctx.fillStyle = "rgba(255,255,255,.7)";
    ctx.beginPath();
    ctx.ellipse(x + 6, y + (phase[0] ? 2 : 0), 4, 3, 0, 0, 7);
    ctx.ellipse(x + 11, y + (phase[0] ? 2 : 0), 4, 3, 0, 0, 7);
    ctx.fill();
    ctx.fillStyle = "#1a0b2e";
    ctx.fillRect(x + 1, y + 6, 2, 2);
    ctx.beginPath();
    ctx.moveTo(x + 16, y + 8);
    ctx.lineTo(x + 20, y + 9);
    ctx.lineTo(x + 16, y + 10);
    ctx.fill();
  }
}

export function createFoesView(scene: Phaser.Scene, game: Game): View {
  const images = new Map<Foe, Phaser.GameObjects.Image>();
  game.foes.forEach((o) => {
    const image = scene.add.image(0, 0, "__DEFAULT").setDepth(depth).setVisible(false);
    image.setOrigin((margin + o.w / 2) / size, (margin + o.h) / size);
    images.set(o, image);
  });

  return {
    sync(game) {
      const dpr = game.dpr;
      images.forEach((image, o) => {
        if (o.dead > 20) return image.setVisible(false);
        const phase = phaseOf(game, o),
          key = makeTexture(scene, `foe-${o.kind}-${phase.join("-")}`, size, size, dpr, (ctx) => {
            ctx.translate(margin, margin);
            paintFoe(ctx, o.kind, phase);
          });
        const y = o.kind === "biene" ? o.hoverY : o.y - o.h;
        image
          .setVisible(true)
          .setTexture(key)
          .setFlipX(o.kind !== "tomatino" && o.dir >= 0) /* Tomatino malt die Blickrichtung selbst */
          .setPosition(Math.round((o.x + o.w / 2) * dpr), Math.round((y + o.h) * dpr))
          .setScale(o.dead ? 1 + o.dead / 20 : 1, o.dead ? Math.max(0.15, 1 - o.dead / 10) : 1);
      });
    },
    destroy() {
      images.forEach((image) => image.destroy());
    },
  };
}
