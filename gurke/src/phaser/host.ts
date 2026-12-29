// Phaser-Rahmen: eine Phaser-Instanz für die ganze App auf dem Spiel-Canvas (#cv).
// Phase 2, Schritt „Leinwand-Schicht“: der bisherige Zeichencode malt in eine Canvas-Textur (layer),
// Phaser zeigt sie 1:1 an. Die Spielschleife hängt an Phasers Szenen-Update; Tests rendern von Hand.
import * as Phaser from "phaser";
import { withPhaserRandom } from "./random.ts";

type FrameCallback = (delta: number) => void;

let phaserGame: Phaser.Game | null = null;
let levelScene: LevelScene | null = null;
let layerTexture: Phaser.Textures.CanvasTexture | null = null;
let layerImage: Phaser.GameObjects.Image | null = null;
let frameCallback: FrameCallback | null = null;
let bootDone: Promise<void> | null = null;

class LevelScene extends Phaser.Scene {
  constructor() {
    super({ key: "level", active: true });
  }
  create() {
    levelScene = this;
  }
  update(_time: number, delta: number) {
    if (frameCallback) frameCallback(delta);
  }
}

/* Im Test (window.__phaserCanvas) der Canvas-Renderer: gleiche Bilder auf jeder Maschine.
   Sonst WebGL, falls vorhanden. Bei eigenem Canvas muss der Renderer fest gewählt werden (AUTO wirft). */
function rendererType(): number {
  if ((window as any).__phaserCanvas) return Phaser.CANVAS; /* Test-Schalter aus test/harness/init.js */
  const probe = document.createElement("canvas");
  return probe.getContext("webgl2") || probe.getContext("webgl") ? Phaser.WEBGL : Phaser.CANVAS;
}

/* Startet Phaser auf dem Canvas; erfüllt sich, sobald die Szene bereit ist (auch ohne laufende Schleife). */
export function bootPhaser(canvas: HTMLCanvasElement): Promise<void> {
  bootDone = new Promise((resolve) => {
    phaserGame = new Phaser.Game({
      type: rendererType(),
      canvas,
      width: canvas.width || 400,
      height: canvas.height || 240,
      transparent: true /* Leinwand-Schicht deckt alles ab; durchsichtige Stellen bleiben wie bisher durchsichtig */,
      pixelArt: true,
      banner: false,
      input: false /* Tastatur und Touch verdrahtet die App selbst */,
      audio: { noAudio: true } /* Ton macht unser WebAudio */,
      scene: [LevelScene],
      callbacks: {
        postBoot: () => {
          /* Phaser setzt beim Start eine feste CSS-Größe; die Größe regelt unser Stylesheet */
          canvas.style.width = "";
          canvas.style.height = "";
          resolve();
        },
      },
    });
  });
  return bootDone;
}

/* Ruft fn sofort, wenn Phaser bereit ist, sonst nach dem Start (Level-Kacheln sind schon vorher antippbar). */
export function whenPhaserReady(fn: () => void) {
  if (levelScene) fn();
  else if (bootDone) bootDone.then(fn);
}

/* Leinwand-Schicht in Gerätepixeln anlegen bzw. anpassen; liefert den 2D-Kontext für den Zeichencode. */
export function sizeLayer(width: number, height: number): CanvasRenderingContext2D {
  return withPhaserRandom(() => {
    phaserGame.scale.resize(width, height);
    if (!layerTexture) {
      /* eigener Canvas: Phasers createCanvas fordert willReadFrequently an, das hält den Canvas auf der CPU.
         Der zuerst angelegte Kontext gilt; die CanvasTexture übernimmt ihn. */
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      canvas.getContext("2d");
      layerTexture = phaserGame.textures.addCanvas("layer", canvas);
      layerImage = levelScene.add.image(0, 0, "layer").setOrigin(0, 0).setScrollFactor(0);
    } else layerTexture.setSize(width, height);
    layerImage.setSize(width, height);
    return layerTexture.getContext();
  });
}

/* Leinwand-Schicht über (HUD) oder unter den Ansichten: Tiefe 10 bzw. 0 (Ansichten haben negative Tiefen). */
export function setLayerOnTop(onTop: boolean) {
  if (layerImage) layerImage.setDepth(onTop ? 10 : 0);
}

/* Die Schleife: Phaser ruft pro Bildschirm-Frame mit der vergangenen Zeit in ms. null meldet ab. */
export function setFrameCallback(callback: FrameCallback | null) {
  frameCallback = callback;
}

/* Meldet nur den eigenen Rückruf ab (ein neues Level hat evtl. schon einen anderen gesetzt). */
export function clearFrameCallback(callback: FrameCallback) {
  if (frameCallback === callback) frameCallback = null;
}

/* Nach dem Zeichnen: Textur übernehmen (WebGL lädt sie hoch). */
export function presentLayer() {
  layerTexture.refresh();
}

/* Die Szene, in der die Ansichten ihre Objekte anlegen. */
export function getLevelScene(): Phaser.Scene {
  return levelScene;
}

/* Ein Bild von Hand rendern, ohne Szenen-Update (für Tests: keine Logik, kein zusätzliches Zeichnen). */
export function renderNow() {
  const renderer = phaserGame.renderer;
  withPhaserRandom(() => {
    renderer.preRender();
    phaserGame.scene.render(renderer);
    renderer.postRender();
  });
}
