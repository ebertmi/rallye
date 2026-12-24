// Phaser-Ansichten: Teile des Bildes, die Phaser statt der Leinwand-Schicht zeigt.
// Jede Ansicht liest nur den Zustand `game` (nie schreiben) und gleicht ihre Objekte pro Bild ab.
// Ein Level nutzt die Ansichten nur, wenn nativeViewGaps leer ist; sonst bleibt es ganz in der Leinwand-Schicht.
import type * as Phaser from "phaser";
import { getLevelScene, setLayerOnTop } from "../host.ts";
import { withPhaserRandom } from "../random.ts";
import { releaseLevelTextures } from "../textures.ts";
import { releaseWorldCanvases } from "./canvas.ts";
import { createBackgroundView } from "./background.ts";
import { createGroundView } from "./ground.ts";
import { createSignsView } from "./signs.ts";
import { createTreesView } from "./trees.ts";
import { createPlatformsView } from "./platforms.ts";
import { createFoesView } from "./foes.ts";
import { createCrushersView } from "./crushers.ts";
import { createCheckpointsView } from "./checkpoints.ts";
import { createSpikesView } from "./spikes.ts";
import { createDoorView } from "./door.ts";
import { createPicklesView } from "./pickles.ts";
import { createBossView } from "./boss.ts";
import { createSplatsView } from "./splats.ts";
import { createJarView } from "./jar.ts";
import { createProjectilesView } from "./projectiles.ts";
import { createPlayerView } from "./player.ts";
import { createSawsView } from "./saws.ts";
import { createEffectsView } from "./effects.ts";
import { createHazardsView } from "./hazards.ts";
import { createWaterView } from "./water.ts";
import { createBoardsView } from "./boards.ts";
import { createThrowersView } from "./throwers.ts";
import { createFlamesView } from "./flames.ts";
import { createTrampolinesView } from "./trampolines.ts";
import { createTiresView } from "./tires.ts";
import { createTrackView } from "./track.ts";
import { createSeaView } from "./sea.ts";
import { createBirdsView } from "./birds.ts";

export interface View {
  sync(game: Game): void;
  destroy(): void;
}

/* Deko-Arten, die die Hintergrund-Ansicht malen kann */
const supportedDecos = ["hills", "trees", "city", "sea", "dunes", "clouds", "factory", "village", "fire"];

/* Name → Fabrik. Der Name steht in game.nativeViews; die Leinwand-Schicht überspringt diesen Teil. */
const factories: [string, (scene: Phaser.Scene, game: Game) => View][] = [
  ["background", createBackgroundView],
  ["ground", createGroundView],
  ["signs", createSignsView],
  ["trees", createTreesView],
  ["platforms", createPlatformsView],
  ["foes", createFoesView],
  ["crushers", createCrushersView],
  ["checkpoints", createCheckpointsView],
  ["spikes", createSpikesView],
  ["door", createDoorView],
  ["pickles", createPicklesView],
  ["boss", createBossView],
  ["splats", createSplatsView],
  ["jar", createJarView],
  ["projectiles", createProjectilesView],
  ["player", createPlayerView],
  ["saws", createSawsView],
  ["effects", createEffectsView],
  ["hazards", createHazardsView],
  ["water", createWaterView],
  ["boards", createBoardsView],
  ["throwers", createThrowersView],
  ["flames", createFlamesView],
  ["trampolines", createTrampolinesView],
  ["tires", createTiresView],
  ["track", createTrackView],
  ["sea", createSeaView],
  ["birds", createBirdsView],
];

let openViews: View[] = [];
let openedLoad = -1; /* game.loadCount beim letzten Aufbau */
let openedLevel: Level | undefined; /* Level des letzten Aufbaus: gleich = Wiederbeleben */

/* Namen aller Level-Inhalte, die keine Ansicht abdeckt (nach loadLevel auszuwerten). Leer = Level ganz in Phaser. */
export function nativeViewGaps(game: Game): string[] {
  const gaps: string[] = [];
  const lists: [string, unknown[] | undefined][] = [["tanks", game.tanks]];
  for (const [name, list] of lists) if (list && list.length) gaps.push(name);
  if (!supportedDecos.includes(game.theme.deco)) gaps.push("deco:" + game.theme.deco);
  return [...new Set(gaps)];
}

export function usesNativeViews(game: Game): boolean {
  return nativeViewGaps(game).length === 0;
}

/* Legt die Ansichten für ein Level an und trägt sie in game.nativeViews ein. */
export function openLevelViews(scene: Phaser.Scene, game: Game) {
  closeLevelViews(openedLevel !== game.level); /* gleiches Level (Wiederbeleben): Texturen und Leinwände behalten */
  openedLevel = game.level;
  openedLoad = game.loadCount;
  game.nativeViews = new Set();
  if ((window as any).__logViews) console.log("views", game.level.id, JSON.stringify(nativeViewGaps(game)));
  setLayerOnTop(usesNativeViews(game)); /* HUD-Schicht über den Ansichten, sonst wie bisher darunter */
  if (!usesNativeViews(game)) return;
  withPhaserRandom(() => {
    for (const [name, create] of factories) {
      openViews.push(create(scene, game));
      game.nativeViews.add(name);
    }
  });
}

export function syncLevelViews(game: Game) {
  /* loadLevel lief erneut (Wiederbeleben, Checkpoint): die Ansichten halten noch die alten Listen und Objekte */
  if (game.nativeViews.size && game.loadCount !== openedLoad) openLevelViews(getLevelScene(), game);
  /* Kamera: Welt-Objekte stehen bei (x * dpr, y * dpr); Scroll wie in der Leinwand-Schicht (gerundet, mit Wackeln) */
  const scene = getLevelScene();
  if (scene)
    scene.cameras.main.setScroll(
      Math.round(game.cameraX * game.dpr) - game.shakeX * game.dpr,
      Math.round(game.cameraY * game.dpr) - game.shakeY * game.dpr,
    );
  withPhaserRandom(() => {
    for (const view of openViews) view.sync(game);
  });
}

/* final: das Level endet bzw. wechselt; dann auch Level-Texturen und Welt-Leinwände freigeben */
export function closeLevelViews(final = true) {
  withPhaserRandom(() => {
    for (const view of openViews) view.destroy();
    const scene = getLevelScene();
    if (final && scene) {
      releaseLevelTextures(scene);
      releaseWorldCanvases(scene);
    }
  });
  openViews = [];
  if (final) openedLevel = undefined;
}
