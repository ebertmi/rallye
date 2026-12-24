// Ansicht Effekte (Probe Welt 1): Bazooka, Partikel, Ringe, Konfetti als Graphics pro Bild; Schwebetexte aus einem Vorrat.
// Entspricht drawBazooka (src/engine/bazooka.ts), drawParticles, drawFX (src/engine/fx.ts) und drawKOFx (src/engine/draw/hud.ts).
import * as PhaserLib from "phaser";
import type * as Phaser from "phaser";
import { isWipeBoss } from "../../engine/bazooka.ts";
import type { View } from "./index.ts";

const bazookaDepth = -5.0,
  particlesDepth = -4.99,
  koDepth = -4.98,
  textDepth = -4.97;

/* CSS-Farbe (#rgb, #rrggbb, rgb(…), rgba(…)) → Farbzahl und eigene Deckkraft, je Farbe nur einmal */
const colorCache = new Map<string, { color: number; alpha: number }>();
function toColor(css: string): { color: number; alpha: number } {
  let c = colorCache.get(css);
  if (c === undefined) {
    const parsed = PhaserLib.Display.Color.ValueToColor(css);
    c = { color: parsed.color, alpha: parsed.alphaGL };
    colorCache.set(css, c);
  }
  return c;
}

/* fillPoints braucht nur x und y; der Typ verlangt Vector2 */
const asPoints = (pts: { x: number; y: number }[]) => pts as Phaser.Math.Vector2[];

interface PoolText {
  text: Phaser.GameObjects.Text;
  key: string;
}

export function createEffectsView(scene: Phaser.Scene, game: Game): View {
  const bazooka = scene.add.graphics().setDepth(bazookaDepth);
  const particles = scene.add.graphics().setDepth(particlesDepth);
  const ko = scene.add.graphics().setDepth(koDepth);
  const pool: PoolText[] = [];

  /* Rechteck mit möglicherweise negativer Breite (wie fillRect der Leinwand) */
  const rect = (g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, dpr: number) => {
    if (w < 0) {
      x += w;
      w = -w;
    }
    g.fillRect(x * dpr, y * dpr, w * dpr, h * dpr);
  };

  function drawBazooka(game: Game) {
    const dpr = game.dpr,
      g = bazooka;
    const tube = (x: number, y: number, f: number) => {
      g.fillStyle(0x3f6b2a, 1);
      rect(g, x, y, 22 * f, 7, dpr);
      g.fillStyle(0xffd23f, 1);
      rect(g, x + (f > 0 ? 18 : -22), y - 1, 4, 9, dpr);
      g.fillStyle(0x1a0b2e, 1);
      rect(g, x + (f > 0 ? 6 : -10), y + 7, 4, 4, dpr);
    };
    const pack = (x: number, y: number) => {
      g.fillStyle(0xff8ac8, 1);
      rect(g, x, y, 18, 10, dpr);
      g.fillStyle(0xffffff, 1);
      rect(g, x + 5, y - 3, 8, 5, dpr);
      rect(g, x + 2, y + 3, 14, 2, dpr);
    };
    const w = isWipeBoss(game);
    if (game.bazooka) {
      const y = game.bazooka.y + Math.sin(game.bazooka.timer * 0.1) * 3;
      g.fillStyle(w ? 0xffb8e0 : 0x7ef9ff, 0.35 + 0.25 * Math.sin(game.bazooka.timer * 0.2));
      g.fillEllipse((game.bazooka.x + 12) * dpr, (y + 4) * dpr, 40 * dpr, 24 * dpr);
      if (w) pack(game.bazooka.x + 3, y - 1);
      else tube(game.bazooka.x, y, 1);
    }
    if (game.player.hasBazooka && !game.dead) {
      const f = game.mode === "fly" ? 1 : game.player.facing;
      if (w) pack(game.player.x + (f > 0 ? 12 : -6), game.player.y + 10);
      else
        tube(
          game.mode === "fly" ? game.player.x + 14 : game.player.x + 8 - f * 4,
          game.mode === "fly" ? game.player.y + 9 : game.player.y + 8,
          f,
        );
    }
    game.rockets.forEach((r) => {
      if (r.w) {
        /* Abschminktuch: gedrehtes Quadrat um (r.x, r.y + 2) */
        const cos = Math.cos(r.timer * 0.35),
          sin = Math.sin(r.timer * 0.35);
        const quad = (x0: number, y0: number, x1: number, y1: number) => {
          const pts = [
            [x0, y0],
            [x1, y0],
            [x1, y1],
            [x0, y1],
          ].map(([px, py]) => ({
            x: (r.x + px * cos - py * sin) * dpr,
            y: (r.y + 2 + px * sin + py * cos) * dpr,
          }));
          g.fillPoints(asPoints(pts), true);
        };
        g.fillStyle(0xffffff, 1);
        quad(-6, -6, 6, 6);
        g.fillStyle(0xffb8e0, 1);
        quad(-6, -6, 6, -4);
        quad(-2, -1, 2, 3);
        return;
      }
      g.fillStyle(0xcfd6e6, 1);
      rect(g, r.x - 6, r.y, 12, 5, dpr);
      g.fillStyle(0xff4f2a, 1);
      rect(g, r.x + (r.direction > 0 ? 6 : -9), r.y - 1, 3, 7, dpr);
    });
  }

  return {
    sync(game) {
      const dpr = game.dpr;
      /* bewusst pro Frame */
      bazooka.clear();
      particles.clear();
      ko.clear();
      if (game.boss) drawBazooka(game);

      game.particles.forEach((p) => {
        const c = toColor(p.color);
        particles.fillStyle(c.color, c.alpha * Math.max(0, p.life / p.maxLife));
        particles.fillRect((p.x - p.size / 2) * dpr, (p.y - p.size / 2) * dpr, p.size * dpr, p.size * dpr);
      });

      game.rings.forEach((r) => {
        const c = toColor(r.color);
        ko.lineStyle(r.lineWidth * dpr, c.color, c.alpha * Math.max(0, 1 - r.radius / r.maxRadius));
        ko.strokeCircle(r.x * dpr, r.y * dpr, r.radius * dpr);
      });
      game.confetti.forEach((f) => {
        const c = Math.abs(Math.cos(f.angle * 1.7)),
          cos = Math.cos(f.angle),
          sin = Math.sin(f.angle),
          y0 = -1.5 * c - 0.5,
          y1 = y0 + 3 * c + 1;
        const fill = toColor(f.color);
        ko.fillStyle(fill.color, fill.alpha);
        ko.fillPoints(
          asPoints(
            [
              [-3, y0],
              [3, y0],
              [3, y1],
              [-3, y1],
            ].map(([px, py]) => ({
              x: (f.x + px * cos - py * sin) * dpr,
              y: (f.y + px * sin + py * cos) * dpr,
            })),
          ),
          true,
        );
      });

      /* Schwebetexte: Vorrat wiederverwenden */
      const texts = game.floatTexts;
      while (pool.length < texts.length) {
        const text = scene.add.text(0, 0, "", {}).setDepth(textDepth);
        pool.push({ text, key: "" });
      }
      pool.forEach((entry, i) => {
        const f = texts[i];
        entry.text.setVisible(!!f);
        if (!f) return;
        const key = `${f.text}|${f.color}|${f.isBig ? 1 : 0}|${dpr}`;
        if (key !== entry.key) {
          entry.key = key;
          entry.text.setText(f.text);
          entry.text.setStyle({
            fontFamily: '"Lilita One", sans-serif',
            fontSize: `${(f.isBig ? 18 : 12) * dpr}px`,
            color: f.color,
            stroke: "#1a0b2e",
            strokeThickness: 3 * dpr,
          });
          /* Ursprung auf die Grundlinie: Canvas-fillText setzt y dorthin */
          const m = entry.text.getTextMetrics();
          entry.text.setOrigin(0.5, (m.ascent + (3 * dpr) / 2) / entry.text.height);
        }
        entry.text.setPosition(f.x * dpr, f.y * dpr);
        entry.text.setAlpha(Math.min(1, f.life / 20));
      });
    },
    destroy() {
      bazooka.destroy();
      particles.destroy();
      ko.destroy();
      pool.forEach((e) => e.text.destroy());
    },
  };
}
