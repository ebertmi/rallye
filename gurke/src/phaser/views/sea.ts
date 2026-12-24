// Ansicht Meer (Teppich-Welt): Meer mit Wellen, fester Boden nach Boss-Sieg, Türme und Zielflagge.
// Entspricht dem Block „Teppich-Welt“ in drawThings (src/engine/draw/things.ts); Vögel bleiben im Malcode.
import * as PhaserLib from "phaser";
import type * as Phaser from "phaser";
import { viewHeight } from "../../engine/constants.ts";
import { makeTexture } from "../textures.ts";
import type { View } from "./index.ts";

const seaDepth = -7.75;
const groundDepth = -7.74;
const towerDepth = -7.6;
const flagDepth = -7.46;

export function createSeaView(scene: Phaser.Scene, game: Game): View {
  if (game.mode !== "fly") return { sync() {}, destroy() {} };
  const dpr = game.dpr,
    color = PhaserLib.Display.Color.ValueToColor,
    seaY = game.level.sea || 216,
    startX = -48 /* Vielfaches von 24 */,
    width = game.levelWidth + game.viewWidth + 96;

  /* Meer: Band über die ganze Levelbreite */
  const band = scene.add
    .rectangle(startX * dpr, seaY * dpr, width * dpr, 40 * dpr, color(game.level.seaColor || "#1f6fd1").color, 1)
    .setOrigin(0, 0)
    .setDepth(seaDepth);
  /* Wellen: 24-px-Kachel mit Halbkreis (Mitte bei x = 12), Wellenmitten im Malcode bei 24k + Versatz */
  const waveKey = makeTexture(scene, "sea-wave", 24, 7, dpr, (ctx) => {
    ctx.fillStyle = "#7ef9ff";
    ctx.beginPath();
    ctx.arc(12, 7, 7, Math.PI, 0);
    ctx.fill();
  });
  const waves = scene.add
    .tileSprite(startX * dpr, (seaY - 5) * dpr, width * dpr, 7 * dpr, waveKey)
    .setOrigin(0, 0)
    .setDepth(seaDepth);

  /* Fester Boden nach Boss-Sieg: grünes Band mit gelber Kante, folgt der Kamera */
  const solid = scene.add
    .rectangle(0, (seaY - 6) * dpr, game.viewWidth * dpr, 46 * dpr, 0x4fae5a, 1)
    .setOrigin(0, 0)
    .setDepth(groundDepth)
    .setVisible(false);
  const solidEdge = scene.add
    .rectangle(0, (seaY - 6) * dpr, game.viewWidth * dpr, 3 * dpr, 0xffd23f, 1)
    .setOrigin(0, 0)
    .setDepth(groundDepth)
    .setVisible(false);

  /* Türme: statisch, eine Textur je Turm (Maße und Farben im Schlüssel) */
  const towerImages: Phaser.GameObjects.Image[] = [];
  const towerKeys: string[] = [];
  game.towers.forEach((t, i) => {
    const ground = game.theme.ground,
      edge = game.theme.edge;
    if (t.hang) {
      const height = t.top + 7; /* Zacken ragen 7 unter t.top */
      const key = makeTexture(scene, `tower-${i}-hang-${t.w}-${t.top}-${ground}-${edge}`, t.w, height, dpr, (ctx) => {
        ctx.fillStyle = ground;
        ctx.fillRect(0, 0, t.w, t.top);
        ctx.fillStyle = edge;
        ctx.fillRect(0, t.top - 4, t.w, 4);
        ctx.fillStyle = "#e8e8ff";
        for (let x = 0; x < t.w - 1; x += 8) {
          ctx.beginPath();
          ctx.moveTo(x, t.top);
          ctx.lineTo(x + 4, t.top + 7);
          ctx.lineTo(x + 8, t.top);
          ctx.fill();
        }
      });
      towerKeys.push(key);
      towerImages.push(
        scene.add
          .image(t.x * dpr, 0, key)
          .setOrigin(0, 0)
          .setDepth(towerDepth),
      );
    } else {
      const height = viewHeight - t.top;
      const key = makeTexture(
        scene,
        `tower-${i}-stand-${t.w}-${t.top}-${ground}-${edge}`,
        t.w + 6,
        height,
        dpr,
        (ctx) => {
          ctx.translate(3, 0);
          ctx.fillStyle = ground;
          ctx.fillRect(0, 0, t.w, height);
          ctx.fillStyle = edge;
          ctx.fillRect(-3, 0, t.w + 6, 5);
          ctx.fillStyle = "rgba(0,0,0,.2)";
          for (let y = 12; y < height; y += 14) ctx.fillRect(4, y, t.w - 8, 4);
        },
      );
      towerKeys.push(key);
      towerImages.push(
        scene.add
          .image((t.x - 3) * dpr, t.top * dpr, key)
          .setOrigin(0, 0)
          .setDepth(towerDepth),
      );
    }
  });

  /* Flagge am Levelende (nur ohne Boss): verformt sich jedes Bild */
  const flag = scene.add.graphics().setDepth(flagDepth); /* bewusst pro Frame */

  return {
    sync(game) {
      const dpr = game.dpr;
      /* Wellenmitte (12) soll bei 24k + Versatz liegen; startX ist ein Vielfaches von 24 */
      waves.tilePositionX = (12 - ((game.frame * 0.6) % 24)) * dpr;
      const defeated = !!game.boss && game.boss.hp <= 0;
      solid.setVisible(defeated);
      solidEdge.setVisible(defeated);
      if (defeated) {
        solid.setX(game.cameraX * dpr);
        solidEdge.setX(game.cameraX * dpr);
      }
      flag.clear();
      if (!game.boss) {
        const x = game.levelWidth - 40,
          y = seaY;
        flag.fillStyle(color("#ffffff").color, 1);
        flag.fillRect(x * dpr, (y - 60) * dpr, 3 * dpr, 60 * dpr);
        for (let r = 0; r < 4; r++)
          for (let c = 0; c < 5; c++) {
            flag.fillStyle(color((r + c) % 2 ? "#1a0b2e" : "#ffffff").color, 1);
            flag.fillRect(
              (x + 3 + c * 5) * dpr,
              (y - 60 + r * 5 + Math.sin(game.frame * 0.15 + c) * 1.5) * dpr,
              5 * dpr,
              5 * dpr,
            );
          }
      }
    },
    destroy() {
      band.destroy();
      waves.destroy();
      solid.destroy();
      solidEdge.destroy();
      flag.destroy();
      towerImages.forEach((image) => image.destroy());
      towerKeys.forEach((key) => scene.textures.remove(key));
    },
  };
}
