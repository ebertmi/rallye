// Ansicht Mega-Gurke und Glas (Probe Welt 1): Texturen, Leuchten über Alpha/Skalierung.
// Entspricht drawMega und drawJar (src/engine/draw/hud.ts). Der Umhang ist ein eigenes Bild (capeKey aus player.ts).
import type * as Phaser from "phaser";
import { gurke } from "../../engine/draw/actors.ts";
import { makeTexture } from "../textures.ts";
import { capeKey } from "./player.ts";
import type { View } from "./index.ts";

const megaDepth = -6.97,
  jarDepth = -6.96;

export function createJarView(scene: Phaser.Scene, game: Game): View {
  const dpr = game.dpr;
  const megaGlowKey = makeTexture(scene, "mega-glow", 32, 32, dpr, (ctx) => {
    ctx.fillStyle = "#7fd66b";
    ctx.beginPath();
    ctx.arc(16, 16, 16, 0, 7);
    ctx.fill();
  });
  const megaGlow = scene.add.image(0, 0, megaGlowKey).setDepth(megaDepth);
  const megaCape = scene.add.image(0, 0, "__DEFAULT").setDepth(megaDepth); /* Umhang hinter der Gurke */
  const mega = scene.add.image(0, 0, "__DEFAULT").setDepth(megaDepth);
  const jarGlowKey = makeTexture(scene, "jar-glow", 28, 28, dpr, (ctx) => {
    ctx.fillStyle = "rgba(126,249,255,.25)";
    ctx.beginPath();
    ctx.arc(14, 14, 13.5, 0, 7);
    ctx.fill();
  });
  const jarGlow = scene.add.image(0, 0, jarGlowKey).setDepth(jarDepth);
  const jarKey = makeTexture(scene, "jar", 12, 16, dpr, (ctx) => {
    ctx.fillStyle = "#ffd23f";
    ctx.fillRect(1, 0, 10, 3);
    ctx.fillStyle = "#c79a1a";
    ctx.fillRect(1, 2, 10, 1);
    ctx.fillStyle = "rgba(191,239,255,.85)";
    ctx.fillRect(0, 3, 12, 13);
    ctx.fillStyle = "#3fae4f";
    ctx.fillRect(4, 5, 4, 9);
    ctx.fillStyle = "#7fd66b";
    ctx.fillRect(5, 6, 1, 6);
    ctx.fillStyle = "rgba(255,255,255,.9)";
    ctx.fillRect(1, 4, 1, 9);
  });
  const jarBody = scene.add.image(0, 0, jarKey).setOrigin(0, 0).setDepth(jarDepth);

  return {
    sync(game) {
      const dpr = game.dpr;
      /* Mega-Gurke (Textur: Mitte bei (20, 24)) */
      const showMega = !!game.megaPickup && !game.megaPickup.collected;
      megaGlow.setVisible(showMega);
      mega.setVisible(showMega);
      megaCape.setVisible(showMega && !!game.cape);
      if (showMega) {
        const x = game.megaPickup.x,
          y = game.megaPickup.y + Math.sin(game.frame * 0.08) * 3;
        const key = makeTexture(scene, "mega", 40, 40, dpr, (ctx) => {
          gurke({ ctx } as Game, 12, 12, 1, { happy: 1 });
          ctx.fillStyle = "#ffd23f";
          ctx.font = "bold 9px 'Lilita One', sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("MEGA", 20, 8);
        });
        megaGlow.setPosition(x * dpr, y * dpr).setAlpha((0.25 + 0.15 * Math.sin(game.frame * 0.2)) / 1);
        if (game.cape) megaCape.setTexture(capeKey(scene, game, 1)).setPosition(x * dpr, y * dpr);
        mega
          .setTexture(key)
          .setOrigin(0.5, 24 / 40)
          .setPosition(x * dpr, y * dpr);
      }
      /* Glas */
      const showJar = !!game.jar && game.jarState === 0;
      jarGlow.setVisible(showJar);
      jarBody.setVisible(showJar);
      if (showJar) {
        const x = game.jar.x - 6,
          y = game.jar.y - 8 + Math.round(Math.sin(game.frame * 0.08) * 2);
        jarGlow.setPosition((x + 6) * dpr, (y + 8) * dpr).setScale((12 + Math.sin(game.frame * 0.1) * 1.5) / 13.5);
        jarBody.setPosition(x * dpr, y * dpr);
      }
    },
    destroy() {
      megaGlow.destroy();
      megaCape.destroy();
      mega.destroy();
      jarGlow.destroy();
      jarBody.destroy();
    },
  };
}
