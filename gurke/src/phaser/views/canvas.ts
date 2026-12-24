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

/* Leinwände bleiben beim Wiederbeleben erhalten (Neuanlegen kostet auf dem Handy mehrere ms);
   freigegeben werden sie erst beim Levelwechsel (releaseWorldCanvases). */
const pool = new Map<string, { canvas: HTMLCanvasElement; texture: Phaser.Textures.CanvasTexture }>();

export function releaseWorldCanvases(scene: Phaser.Scene) {
  pool.forEach((_, key) => scene.textures.remove(key));
  pool.clear();
}

export function createWorldCanvas(
  scene: Phaser.Scene,
  game: Game,
  key: string,
  depth: number,
  options: { gameRandom?: boolean } = {},
): WorldCanvas {
  const fullKey = `${key}@${game.dpr}`;
  let entry: { canvas: HTMLCanvasElement; texture: Phaser.Textures.CanvasTexture } | undefined;
  let image: Phaser.GameObjects.Image | undefined;
  let dirty = false; /* Merker: im letzten Bild wurde etwas gezeichnet */

  /* erst beim ersten Zeichnen anlegen: viele Level brauchen manche Leinwände nie */
  const ensure = () => {
    entry = pool.get(fullKey);
    if (!entry) {
      /* eigener Canvas wie in sizeLayer (host.ts): zuerst der Kontext, damit der Canvas nicht auf der CPU gehalten wird */
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(game.viewWidth * game.dpr);
      canvas.height = Math.ceil(viewHeight * game.dpr);
      canvas.getContext("2d");
      entry = { canvas, texture: scene.textures.addCanvas(fullKey, canvas) };
      pool.set(fullKey, entry);
    }
    image = scene.add.image(0, 0, fullKey).setOrigin(0, 0).setScrollFactor(0).setDepth(depth);
  };

  return {
    paint(fn) {
      if (!fn && !dirty) return; /* im letzten und in diesem Bild nichts: weder Löschen noch Hochladen */
      if (!image) ensure();
      const { canvas, texture } = entry!;
      const dpr = game.dpr;
      const wanted = Math.ceil(game.viewWidth * dpr);
      if (wanted !== canvas.width) {
        texture.setSize(wanted, canvas.height);
        image!.setSize(wanted, canvas.height);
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
      image?.destroy(); /* die Leinwand selbst bleibt im Vorrat bis zum Levelwechsel */
    },
  };
}
