// Ansicht Gurke (Probe Welt 1): Körper (Laufphase, Variante) und Umhang als eigene Bilder in zwei verschachtelten Containern.
// Entspricht drawPlayer im Modus „run“ (src/engine/draw/actors.ts); Auto und Teppich liegen in einer Welt-Leinwand.
import type * as Phaser from "phaser";
import { drawPlayer, gurke } from "../../engine/draw/actors.ts";
import { drawCape } from "../../levels/capes.ts";
import { makeTexture } from "../textures.ts";
import { createWorldCanvas } from "./canvas.ts";
import type { View } from "./index.ts";

const depth = -6.0,
  runSteps = 8 /* Laufzyklus in 8 Phasen */,
  capeSize = 48; /* Umhang-Textur: Gurken-Kasten (16 × 24) liegt bei (16, 12), Mitte bei (24, 24) */

/* Textur des Umhangs (Blick nach rechts, Umhang links); Flattern in Stufen von 3 Frames, Tempo in 3 Stufen */
export function capeKey(scene: Phaser.Scene, game: Game, speed: number): string {
  const level = Math.round(Math.min(1, speed) * 2) / 2,
    time = (Math.floor(game.frame / 3) * 3) % 150;
  return makeTexture(scene, `cape-${game.cape}-${level}-${time}`, capeSize, capeSize, game.dpr, (ctx) => {
    drawCape(ctx, 16, 12, 1, game.cape, time, level);
  });
}

type Variant = "normal" | "dead" | "happy";

/* Textur des Körpers (16 × 24, Blick nach rechts); Laufphase k = 0 … 7 (Mitte der Stufe) */
function bodyKey(scene: Phaser.Scene, dpr: number, variant: Variant, step: number): string {
  return makeTexture(scene, `player-${variant}-${step}`, 16, 24, dpr, (ctx) => {
    const run = step < 0 ? 0 : ((step + 0.5) * Math.PI * 2) / runSteps;
    gurke({ ctx, cape: 0, frame: 0 } as Game, 0, 0, 1, { run, dead: variant === "dead", happy: variant === "happy" });
  });
}

export function createPlayerView(scene: Phaser.Scene, game: Game): View {
  const cape = scene.add.image(0, 0, "__DEFAULT");
  const body = scene.add.image(0, 0, "__DEFAULT");
  const spin = scene.add.container(0, 0, [cape, body]); /* dreht um die Mitte des Gurken-Kastens */
  const root = scene.add.container(0, 0, [spin]).setDepth(depth); /* Quetschen, Spiegeln, Mega */
  root.setVisible(false);
  /* Auto und Teppich: bleiben Malcode in einer Welt-Leinwand (Boost-Flammen würfeln mit dem Spielzufall) */
  const car =
    game.mode === "car" || game.mode === "fly"
      ? createWorldCanvas(scene, game, `${game.mode}-canvas`, depth, { gameRandom: true })
      : null;

  return {
    sync(game) {
      const dpr = game.dpr,
        player = game.player;
      /* wie im Original: nicht bei Auto/Teppich, nicht nach dem Tod-Wirbel, nicht im Blink-Aus */
      const blink = game.invincibleTimer > 0 && game.frame % 6 < 3;
      car?.paint(
        blink ? null : drawPlayer,
      ); /* im Modus car/fly: drawCar bzw. drawCarpet, beim Tod die Gurke wie bisher */
      const hidden = game.mode === "car" || game.mode === "fly" || blink || (game.dead && game.dead >= 66);
      root.setVisible(!hidden);
      if (hidden) return;
      const finishing = !game.dead && game.finished && game.door;
      const running = !game.dead && !finishing && player.onGround && Math.abs(player.vx) > 0.5;
      const phase = running ? Math.floor((player.runPhase / (Math.PI * 2)) * runSteps) : -1,
        step = running ? ((phase % runSteps) + runSteps) % runSteps : -1,
        run = step < 0 ? 0 : ((step + 0.5) * Math.PI * 2) / runSteps;
      const variant: Variant = game.dead ? "dead" : finishing ? "happy" : "normal";
      let facing = player.facing,
        speed = 1; /* Umhang-Tempo wie das v von gurke() */
      let bob = 0;
      root.setAlpha(1);
      if (game.dead) {
        facing = 1;
        root.setPosition(player.dx * dpr, player.dy * dpr).setScale(1, 1);
        spin.setPosition(0, 0).setRotation(player.rotation);
      } else if (finishing) {
        const t = Math.min(1, game.finishTimer / 30),
          s = 1 - t * 0.6;
        root.setAlpha(1 - t);
        root.setPosition((player.x + 8 - 8 * s) * dpr, (player.y + 24 - 24 * s) * dpr).setScale(s, s);
        spin.setPosition(8 * dpr, 12 * dpr).setRotation(0);
      } else {
        const sx = player.squash > 0 ? 1 + player.squash * 0.04 : player.squash < 0 ? 1 + player.squash * 0.025 : 1,
          sy = 1 / sx,
          grav = game.gravityDir < 0 ? -1 : 1,
          mega = game.megaTimer > 0 && !(game.megaTimer < 120 && game.frame % 10 < 5) ? 3 : 1,
          offsetX = 8 - sx * 8,
          offsetY = 24 - sy * 24;
        root
          .setPosition(
            (player.x + offsetX) * dpr,
            (grav < 0 ? player.y + player.h - offsetY : player.y + offsetY) * dpr,
          )
          .setScale(sx * mega, grav * sy * mega);
        spin.setPosition(8 * dpr, 12 * dpr);
        spin.setRotation(player.spinTimer > 0 ? ((player.facing * (16 - player.spinTimer)) / 16) * Math.PI * 2 : 0);
        speed = player.gliding ? 1.6 : Math.abs(player.vx) / 2.5 + (player.onGround ? 0 : 0.5);
        bob = running ? -Math.abs(Math.sin(run)) * 1.5 : 0;
      }
      body
        .setTexture(bodyKey(scene, dpr, variant, step))
        .setFlipX(facing < 0)
        .setPosition(0, bob * dpr);
      if (game.cape) {
        cape
          .setTexture(capeKey(scene, game, speed))
          .setFlipX(facing < 0)
          .setPosition(0, bob * dpr)
          .setVisible(true);
      } else cape.setVisible(false);
    },
    destroy() {
      car?.destroy();
      root.destroy(); /* Container zerstört seine Bilder mit */
    },
  };
}
