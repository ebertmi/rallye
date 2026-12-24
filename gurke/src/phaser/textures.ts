// Textur-Fabrik: erzeugt Phaser-Texturen einmalig aus unseren Canvas-Zeichenfunktionen.
// Gezeichnet wird in Spiel-Einheiten (400 × 240), die Textur hat Gerätepixel (dpr) für scharfe Kanten.
import type * as Phaser from "phaser";

/**
 * Liefert den Schlüssel einer Textur; legt sie beim ersten Aufruf an.
 * width/height in Spiel-Einheiten; draw malt mit Ursprung oben links, bereits auf dpr skaliert.
 */
export function makeTexture(
  scene: Phaser.Scene,
  name: string,
  width: number,
  height: number,
  dpr: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
): string {
  const key = `${name}@${dpr}`;
  if (scene.textures.exists(key)) return key;
  const texture = scene.textures.createCanvas(
    key,
    Math.max(1, Math.ceil(width * dpr)),
    Math.max(1, Math.ceil(height * dpr)),
  );
  const ctx = texture.getContext();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = false;
  draw(ctx);
  texture.refresh();
  return key;
}

/* Texturen, die nur für ein Level gelten (z. B. Auto-Strecke): überleben das Wiederbeleben,
   werden beim Levelwechsel freigegeben (releaseLevelTextures). */
const levelKeys = new Set<string>();

export function keepForLevel(key: string): string {
  levelKeys.add(key);
  return key;
}

export function releaseLevelTextures(scene: Phaser.Scene) {
  levelKeys.forEach((key) => scene.textures.remove(key));
  levelKeys.clear();
}
