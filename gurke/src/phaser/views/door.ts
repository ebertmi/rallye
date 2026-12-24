// Ansicht Tür (Probe Welt 1): Glühen (Alpha pro Bild), Tür, grüne Füllung nach dem Ziel.
// Entspricht drawDoor (src/engine/draw/world.ts).
import type * as Phaser from "phaser";
import { makeTexture } from "../textures.ts";
import type { View } from "./index.ts";

const depth = -7.46;

export function createDoorView(scene: Phaser.Scene, game: Game): View {
  const dpr = game.dpr;
  const glowKey = makeTexture(scene, "door-glow", 28, 32, dpr, (ctx) => {
    ctx.fillStyle = "#ffd23f";
    ctx.fillRect(0, 0, 28, 32);
  });
  const doorKey = makeTexture(scene, "door", 20, 28, dpr, (ctx) => {
    ctx.fillStyle = "#ffd23f";
    ctx.fillRect(0, 0, 20, 28);
    ctx.fillStyle = "#1a0b2e";
    ctx.fillRect(3, 3, 14, 25);
    ctx.fillStyle = "#ffd23f";
    ctx.fillRect(13, 15, 2, 2);
  });
  const openKey = makeTexture(scene, "door-open", 14, 25, dpr, (ctx) => {
    ctx.fillStyle = "#7fd66b";
    ctx.fillRect(0, 0, 14, 25);
  });
  const glow = scene.add.image(0, 0, glowKey).setOrigin(0, 0).setDepth(depth),
    body = scene.add.image(0, 0, doorKey).setOrigin(0, 0).setDepth(depth),
    open = scene.add.image(0, 0, openKey).setOrigin(0, 0).setDepth(depth);
  const parts = [glow, body, open];

  return {
    sync(game) {
      const dpr = game.dpr,
        door = game.door,
        shown = door && game.mode !== "car" && !(game.boss && (game.boss.hp > 0 || game.boss.dead));
      parts.forEach((part) => part.setVisible(!!shown));
      if (!door || !shown) return;
      glow
        .setPosition((door.x - 4) * dpr, (door.y - 32) * dpr)
        .setAlpha((0.4 + 0.3 * Math.sin(game.frame * 0.1)) * 0.4);
      body.setPosition(door.x * dpr, (door.y - 28) * dpr);
      open.setPosition((door.x + 3) * dpr, (door.y - 25) * dpr).setVisible(!!game.finished);
    },
    destroy() {
      parts.forEach((part) => part.destroy());
    },
  };
}
