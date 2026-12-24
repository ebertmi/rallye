// Welt-Leinwand: eine Canvas-Textur in Bildgröße an fester Tiefe, in die der vorhandene Malcode unverändert zeichnet.
// Für Teile, die sich fast jedes Bild verformen (Bosse, Geschosse) und noch keine eigenen Phaser-Objekte haben.
import type * as Phaser from "phaser";
import { viewHeight } from "../../engine/constants.ts";
import { withGameRandom } from "../random.ts";

export interface WorldCanvas {
  /* fn zeichnet mit game.ctx in Weltkoordinaten; null = in diesem Bild nichts zu zeichnen */
  paint(fn: ((game: Game) => void) | null): void;
  destroy(): void;
}

export function createWorldCanvas(
  scene: Phaser.Scene,
  game: Game,
  key: string,
  depth: number,
  options: { gameRandom?: boolean } = {},
): WorldCanvas {
  /* eigener Canvas wie in sizeLayer (host.ts): zuerst der Kontext, damit der Canvas nicht auf der CPU gehalten wird */
  const canvas = document.createElement("canvas");
  let width = Math.ceil(game.viewWidth * game.dpr);
  canvas.width = width;
  canvas.height = Math.ceil(viewHeight * game.dpr);
  canvas.getContext("2d");
  const fullKey = `${key}@${game.dpr}`;
  const texture = scene.textures.addCanvas(fullKey, canvas);
  const image = scene.add.image(0, 0, fullKey).setOrigin(0, 0).setScrollFactor(0).setDepth(depth);
  let dirty = false; /* Merker: im letzten Bild wurde etwas gezeichnet */

  return {
    paint(fn) {
      if (!fn && !dirty) return; /* im letzten und in diesem Bild nichts: weder Löschen noch Hochladen */
      const dpr = game.dpr;
      const wanted = Math.ceil(game.viewWidth * dpr);
      if (wanted !== width) {
        width = wanted;
        texture.setSize(width, canvas.height);
        image.setSize(width, canvas.height);
      }
      const ctx = texture.getContext();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      dirty = !!fn;
      if (fn) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.translate(game.shakeX, game.shakeY);
        ctx.translate(-Math.round(game.cameraX * dpr) / dpr, -Math.round(game.cameraY * dpr) / dpr);
        const before = game.ctx;
        game.ctx = ctx;
        try {
          if (options.gameRandom) withGameRandom(() => fn(game)); /* würfelt wie die Schicht mit dem Spielzufall */
          else fn(game);
        } finally {
          game.ctx = before;
        }
      }
      texture.refresh();
    },
    destroy() {
      image.destroy();
      scene.textures.remove(fullKey);
    },
  };
}
