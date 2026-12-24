// Phaser-Ansichten: Teile des Bildes, die Phaser statt der Leinwand-Schicht zeigt.
// Jede Ansicht liest nur den Zustand `game` (nie schreiben) und gleicht ihre Objekte pro Bild ab.
// Probe Phase 2: nur in Welt 1 (Level-ID „1-…“); alle anderen Level bleiben ganz in der Leinwand-Schicht.
import type * as Phaser from "phaser";
import { createBackgroundView } from "./background.ts";

export interface View {
  sync(game: Game): void;
  destroy(): void;
}

/* Name → Fabrik. Der Name steht in game.nativeViews; die Leinwand-Schicht überspringt diesen Teil. */
const factories: [string, (scene: Phaser.Scene, game: Game) => View][] = [["background", createBackgroundView]];

let openViews: View[] = [];

export function usesNativeViews(game: Game): boolean {
  return /^1-/.test(game.level.id || "");
}

/* Legt die Ansichten für ein Level an und trägt sie in game.nativeViews ein. */
export function openLevelViews(scene: Phaser.Scene, game: Game) {
  closeLevelViews();
  game.nativeViews = new Set();
  if (!usesNativeViews(game)) return;
  for (const [name, create] of factories) {
    openViews.push(create(scene, game));
    game.nativeViews.add(name);
  }
}

export function syncLevelViews(game: Game) {
  for (const view of openViews) view.sync(game);
}

export function closeLevelViews() {
  for (const view of openViews) view.destroy();
  openViews = [];
}
