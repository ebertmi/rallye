// Ansicht Boss: K.O.-Strahlen (Graphics pro Bild), Wurst-Willi (Textur je Arm-Stellung)
// und alle anderen Bosse über eine Welt-Leinwand (der vorhandene Malcode bossTypes[art].draw).
// Entspricht drawKORays (src/engine/draw/hud.ts) und bossTypes[art].draw (src/engine/boss/).
import type * as Phaser from "phaser";
import { bossTypes } from "../../engine/boss/index.ts";
import { drawWilli } from "../../engine/boss/wurst.ts";
import { rainbowColors } from "../../engine/constants.ts";
import { makeTexture } from "../textures.ts";
import { createWorldCanvas } from "./canvas.ts";
import type { View } from "./index.ts";

const raysDepth = -7.0,
  bossDepth = -6.99,
  texW = 50 /* Willi-Textur in Spiel-Einheiten; Fuß-Ursprung bei (14, 70), Maßstab 2 */,
  texH = 70,
  originX = 14,
  originY = 70;

function hexColor(css: string): number {
  return parseInt(css.slice(1), 16);
}

export function createBossView(scene: Phaser.Scene, game: Game): View {
  const rays = scene.add.graphics().setDepth(raysDepth);
  const willi = scene.add.image(0, 0, "__DEFAULT").setDepth(bossDepth).setVisible(false);
  const sausageKey = makeTexture(scene, "willi-sausage", 20, 12, game.dpr, (ctx) => {
    ctx.fillStyle = "#a0522d";
    ctx.beginPath();
    ctx.translate(10, 6);
    ctx.ellipse(0, 0, 8, 3, 0.6, 0, 7);
    ctx.fill();
  });
  const sausage = scene.add.image(0, 0, sausageKey).setDepth(bossDepth).setVisible(false);
  const canvas = createWorldCanvas(scene, game, "boss-canvas", bossDepth);

  return {
    sync(game) {
      const dpr = game.dpr;
      /* K.O.-Strahlen */
      rays.clear(); /* bewusst pro Frame */
      const ko = game.knockout;
      if (ko && ko.timer < 200) {
        const t = ko.timer,
          alpha = Math.min(1, t / 10) * Math.max(0, 1 - (t - 140) / 60) * 0.35;
        if (alpha > 0) {
          rays
            .setPosition(ko.x * dpr, ko.y * dpr)
            .setRotation(t * 0.025)
            .setAlpha(alpha);
          for (let k = 0; k < 16; k++) {
            const a = (k / 16) * Math.PI * 2;
            rays.fillStyle(hexColor(rainbowColors[k % 7]), 1);
            rays.fillTriangle(
              0,
              0,
              Math.cos(a - 0.09) * 500 * dpr,
              Math.sin(a - 0.09) * 500 * dpr,
              Math.cos(a + 0.09) * 500 * dpr,
              Math.sin(a + 0.09) * 500 * dpr,
            );
          }
        }
      }
      /* Wurst-Willi */
      const boss = game.boss;
      /* andere Bosse: Malcode in die Welt-Leinwand */
      const other = boss && boss.kind !== "wurst" && (boss.hp > 0 || boss.dead) ? boss : null;
      canvas.paint(other ? (g) => bossTypes[other.kind].draw(g, other) : null);
      const show =
        boss && boss.kind === "wurst" && (boss.hp > 0 || boss.dead) && !(boss.invincibleTimer && game.frame % 6 < 3);
      willi.setVisible(!!show);
      sausage.setVisible(!!show);
      if (!show) return;
      const arm = boss.armTimer ? 1 : 0,
        key = makeTexture(scene, `willi-${arm}`, texW, texH, dpr, (ctx) => {
          ctx.translate(originX, originY);
          ctx.scale(2, 2);
          drawWilli({ ctx } as Game, 0, 0, arm, 1);
        });
      /* Drehpunkt (Fuß-Mitte der Box) wie in deadFx; Zeichen-Ursprung ist (x - 15, y + 46) */
      const px = boss.w / 2 + 15,
        py = boss.h - 46;
      willi
        .setTexture(key)
        .setOrigin((originX + px) / texW, (originY + py) / texH)
        .setPosition((boss.x + boss.w / 2) * dpr, (boss.y + boss.h) * dpr);
      if (boss.hp <= 0) {
        const t = boss.dead / 90;
        willi
          .setAlpha(Math.max(0, t))
          .setRotation((1 - t) * 0.6)
          .setScale(1 + (1 - t) * 0.4, Math.max(0.05, t));
      } else willi.setAlpha(1).setRotation(0).setScale(1, 1);
      sausage.setPosition((boss.x + 26) * dpr, (boss.y + 30) * dpr);
    },
    destroy() {
      rays.destroy();
      willi.destroy();
      sausage.destroy();
      canvas.destroy();
    },
  };
}
