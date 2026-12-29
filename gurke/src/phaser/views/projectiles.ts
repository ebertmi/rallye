// Ansicht Geschosse: Würste, Äpfel und Becher als Textur, Drehung per setRotation, dazu der Warnhinweis vor Fallobjekten.
// Entspricht den Fällen „wurst“, „apfel“, „becher“ und warnTimer in drawProj (src/engine/draw/projectiles.ts);
// alle anderen Arten zeichnet der vorhandene Malcode (drawProjectile) in eine Welt-Leinwand.
import type * as Phaser from "phaser";
import { floorY } from "../../engine/constants.ts";
import { drawProjectile, paintBecher } from "../../engine/draw/projectiles.ts";
import { makeTexture } from "../textures.ts";
import { createWorldCanvas } from "./canvas.ts";
import type { View } from "./index.ts";

const depth = -6.95;

export function createProjectilesView(scene: Phaser.Scene, game: Game): View {
  const dpr = game.dpr;
  const key = makeTexture(scene, "proj-wurst", 20, 10, dpr, (ctx) => {
    ctx.translate(10, 5);
    ctx.fillStyle = "#a0522d";
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 3.5, 0, 0, 7);
    ctx.fill();
    ctx.fillStyle = "#d9824a";
    ctx.fillRect(-5, -2, 7, 1);
  });
  const appleKey = makeTexture(scene, "proj-apfel", 20, 20, dpr, (ctx) => {
    ctx.translate(10, 10);
    ctx.fillStyle = "#7fd66b";
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, 7);
    ctx.fill();
    ctx.fillStyle = "#2e8b3d";
    ctx.fillRect(-3, -7, 6, 2);
    ctx.fillStyle = "rgba(255,255,255,.5)";
    ctx.fillRect(-3, -3, 2, 2);
  });
  /* Becher: Ursprung (8, 12) in Spielpunkten, Platz für −8 … +10 in x und −12 … +8 in y */
  const cupKey = makeTexture(scene, "proj-becher", 24, 24, dpr, (ctx) => {
    ctx.translate(8, 12);
    paintBecher(ctx);
  });
  /* Warnhinweis: „!“ als Textur (Grundlinie bei y = 12), der Schatten am Boden pro Bild als Graphics */
  const markKey = makeTexture(scene, "proj-warn", 12, 16, dpr, (ctx) => {
    ctx.fillStyle = "#ffd23f";
    ctx.font = "bold 12px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("!", 6, 12);
  });
  const warnGraphics = scene.add.graphics().setDepth(depth);
  const marks: Phaser.GameObjects.Image[] = [];
  const images = new Map<Projectile, Phaser.GameObjects.Image>();
  const canvas = createWorldCanvas(scene, game, "projectiles-canvas", depth + 0.001);

  return {
    sync(game) {
      const dpr = game.dpr;
      const seen = new Set<Projectile>();
      /* bewusst pro Frame */
      warnGraphics.clear();
      let markCount = 0;
      const rest: Projectile[] = []; /* Arten ohne eigene Textur: Malcode in der Welt-Leinwand */
      game.projectiles.forEach((p) => {
        if (p.warnTimer > 0) {
          const gy = game.mode === "fly" ? game.level.sea || 216 : floorY,
            cx = p.x + p.w / 2;
          warnGraphics.fillStyle(0xff4f2a, 0.25 + 0.35 * (game.frame % 8 < 4 ? 1 : 0));
          warnGraphics.fillEllipse(cx * dpr, (gy + 1) * dpr, 2 * (11 - p.warnTimer * 0.1) * dpr, 6 * dpr);
          let mark = marks[markCount];
          if (!mark) {
            mark = scene.add
              .image(0, 0, markKey)
              .setOrigin(0.5, 12 / 16)
              .setDepth(depth);
            marks.push(mark);
          }
          mark.setVisible(true).setPosition(cx * dpr, (gy - 6) * dpr);
          markCount++;
          return;
        }
        if (p.kind !== "wurst" && p.kind !== "apfel" && p.kind !== "becher") {
          rest.push(p);
          return;
        }
        seen.add(p);
        let image = images.get(p);
        if (!image) {
          image = scene.add.image(0, 0, key).setDepth(depth);
          images.set(p, image);
        }
        /* Textur und Ursprung je Art setzen */
        image.setTexture(p.kind === "wurst" ? key : p.kind === "apfel" ? appleKey : cupKey);
        if (p.kind === "becher") image.setOrigin(8 / 24, 12 / 24);
        else image.setOrigin(0.5, 0.5);
        if (p.kind === "wurst") image.setPosition(p.x * dpr, p.y * dpr).setRotation(p.rotation);
        else image.setPosition((p.x + p.w / 2) * dpr, (p.y + p.h / 2) * dpr).setRotation(p.rotation);
      });
      canvas.paint(rest.length ? (g) => rest.forEach((p) => drawProjectile(g, p)) : null);
      marks.forEach((mark, index) => mark.setVisible(index < markCount));
      images.forEach((image, p) => {
        if (seen.has(p)) return;
        image.destroy();
        images.delete(p);
      });
    },
    destroy() {
      images.forEach((image) => image.destroy());
      images.clear();
      marks.forEach((mark) => mark.destroy());
      warnGraphics.destroy();
      canvas.destroy();
    },
  };
}
