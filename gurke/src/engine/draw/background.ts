// Zeichnen: Hintergrund mit vorberechneter Deko und Sternen je Level
import { floorY, viewHeight } from "../constants.ts";
import { seededRandom } from "../util.ts";

/* Malt ein Deko-Element (x = linker/mittlerer Bezugspunkt, base = Boden); fillStyle muss die Ebenenfarbe haben */
export function paintDecoration(
  ctx: CanvasRenderingContext2D,
  deco: string,
  decoration: Decoration,
  index: number,
  layer: number,
  x: number,
  base: number,
  frame: number,
  theme: Theme,
  withMotion = true /* false: bewegte Teile weglassen (Rauch, Windrad-Flügel, Feuer), die zeichnet die Phaser-Ansicht */,
) {
  switch (deco) {
    case "hills":
      ctx.beginPath();
      ctx.arc(x, base, 40 + decoration.size * 50, Math.PI, 0);
      ctx.fill();
      break;
    case "trees":
      ctx.fillRect(x - 3, base - 40 - decoration.size * 20, 6, 50);
      ctx.beginPath();
      ctx.arc(x, base - 50 - decoration.size * 20, 16 + decoration.size * 10, 0, 7);
      ctx.fill();
      break;
    case "city": {
      const h = 40 + decoration.size * 90,
        w = 24 + decoration.depth * 20;
      ctx.fillRect(x, base - h, w, h);
      if (layer) {
        ctx.fillStyle = "rgba(126,249,255,.5)";
        for (let r = 0, wy = base - h + 6; wy < base - 10; r++, wy += 10)
          for (let c = 0, wx = x + 4; wx < x + w - 4; c++, wx += 8)
            if ((c * 7 + r * 3 + index) % 5 < 2) ctx.fillRect(wx, wy, 3, 4);
        /* Fenstermuster hängt am Haus, nicht an der Bildschirmposition */ ctx.fillStyle = theme.near;
      }
      break;
    }
    case "sea":
      if (layer) {
        ctx.fillRect(x, base - 30, 30, 12);
        ctx.fillRect(x + 12, base - 54, 3, 24);
        ctx.beginPath();
        ctx.moveTo(x + 15, base - 54);
        ctx.lineTo(x + 32, base - 34);
        ctx.lineTo(x + 15, base - 34);
        ctx.fill();
      } else {
        ctx.fillRect(x, base - 20 - decoration.size * 30, 50, 40);
      }
      break;
    case "dunes":
      ctx.beginPath();
      ctx.ellipse(x, base, 70 + decoration.size * 40, 26 + decoration.size * 26, 0, Math.PI, 0);
      ctx.fill();
      if (layer && decoration.depth > 0.6) {
        ctx.fillRect(x, base - 60, 5, 40);
        ctx.fillRect(x - 8, base - 50, 8, 4);
        ctx.fillRect(x - 8, base - 58, 4, 10);
        ctx.fillRect(x + 5, base - 46, 8, 4);
        ctx.fillRect(x + 9, base - 54, 4, 10);
      }
      break;
    case "clouds":
      ctx.globalAlpha = layer ? 0.9 : 0.6;
      ctx.fillStyle = "#ffffff";
      const cy = 30 + decoration.depth * 120;
      ctx.beginPath();
      ctx.arc(x, cy, 14 + decoration.size * 10, 0, 7);
      ctx.arc(x + 18, cy - 6, 18 + decoration.size * 10, 0, 7);
      ctx.arc(x + 36, cy, 14 + decoration.size * 8, 0, 7);
      ctx.fill();
      ctx.globalAlpha = 1;
      break;
    case "factory": {
      const h = 50 + decoration.size * 70;
      ctx.fillRect(x, base - h, 40, h);
      ctx.fillRect(x + 8, base - h - 30, 8, 30);
      if (layer) {
        if (withMotion) {
          ctx.fillStyle = "rgba(200,200,220,.25)";
          const sy = base - h - 34 - ((frame * 0.5 + decoration.depth * 60) % 60);
          ctx.beginPath();
          ctx.arc(x + 12 + Math.sin(sy * 0.1) * 4, sy, 6 + (base - h - 34 - sy) * 0.1, 0, 7);
          ctx.fill();
        }
        ctx.fillStyle = "#ff9a3c";
        ctx.fillRect(x + 6, base - h + 10, 6, 6);
        ctx.fillRect(x + 24, base - h + 10, 6, 6);
        ctx.fillStyle = theme.near;
      }
      break;
    }
    case "village":
      if (layer) {
        /* vorne: Häuschen mit Giebeldach, warme Fenster, Zaun, Laterne */
        if (decoration.depth < 0.55) {
          const w = 30 + Math.round(decoration.size * 14),
            h = 22 + Math.round(decoration.size * 12),
            by = base - 4;
          ctx.fillRect(x, by - h, w, h);
          ctx.beginPath();
          ctx.moveTo(x - 4, by - h);
          ctx.lineTo(x + w / 2, by - h - 16 - decoration.size * 6);
          ctx.lineTo(x + w + 4, by - h);
          ctx.fill();
          ctx.fillStyle = "#ffcf6a";
          ctx.fillRect(x + 5, by - h + 6, 6, 6);
          if (w > 36) ctx.fillRect(x + w - 11, by - h + 6, 6, 6);
          ctx.fillStyle = "#1a1030";
          ctx.fillRect(x + Math.round(w / 2) - 3, by - 11, 6, 11);
          ctx.fillStyle = theme.near;
          for (let k = 1; k < 4; k++) ctx.fillRect(x + w + k * 7, by - 9, 2, 9);
          ctx.fillRect(x + w + 5, by - 7, 24, 2);
        } else if (decoration.depth < 0.8) {
          ctx.fillRect(x - 2, base - 46, 5, 46);
          ctx.beginPath();
          ctx.arc(x, base - 54, 14 + decoration.size * 6, 0, 7);
          ctx.arc(x - 8, base - 44, 10, 0, 7);
          ctx.arc(x + 9, base - 44, 10, 0, 7);
          ctx.fill();
        } else {
          ctx.fillRect(x, base - 50, 3, 50);
          ctx.fillRect(x - 3, base - 52, 9, 4);
          ctx.fillStyle = "rgba(255,207,106,.9)";
          ctx.fillRect(x - 1, base - 48, 5, 4);
          ctx.fillStyle = "rgba(255,207,106,.12)";
          ctx.beginPath();
          ctx.arc(x + 1, base - 46, 14, 0, 7);
          ctx.fill();
          ctx.fillStyle = theme.near;
        }
      } else {
        /* hinten: Dorfsilhouette mit Kirchturm und Windrad */
        if (decoration.depth < 0.25) {
          ctx.fillRect(x, base - 70, 14, 70);
          ctx.beginPath();
          ctx.moveTo(x - 2, base - 70);
          ctx.lineTo(x + 7, base - 96);
          ctx.lineTo(x + 16, base - 70);
          ctx.fill();
          ctx.fillRect(x + 14, base - 40, 34, 40);
          ctx.fillStyle = "#ffcf6a";
          ctx.fillRect(x + 5, base - 60, 4, 6);
          ctx.fillStyle = theme.far;
        } else if (decoration.depth < 0.4) {
          ctx.fillRect(x - 1, base - 60, 3, 60);
          if (withMotion) {
            ctx.save();
            ctx.translate(x, base - 60);
            ctx.rotate(frame * 0.01 + index);
            for (let k = 0; k < 3; k++) {
              ctx.rotate(2.094);
              ctx.fillRect(-1, 0, 2, 20);
            }
            ctx.restore();
          }
        } else {
          const w = 22 + decoration.size * 18,
            h = 16 + decoration.size * 14;
          ctx.fillRect(x, base - h, w, h);
          ctx.beginPath();
          ctx.moveTo(x - 3, base - h);
          ctx.lineTo(x + w / 2, base - h - 12);
          ctx.lineTo(x + w + 3, base - h);
          ctx.fill();
          if (index % 3 === 0) {
            ctx.fillStyle = "rgba(255,207,106,.6)";
            ctx.fillRect(x + 4, base - h + 4, 4, 4);
            ctx.fillStyle = theme.far;
          }
        }
      }
      break;
    case "fire":
      if (!withMotion) break;
      ctx.globalAlpha = 0.25 + 0.15 * Math.sin(frame * 0.1 + index);
      ctx.fillStyle = layer ? "#ff4f2a" : "#7a1a0a";
      ctx.beginPath();
      ctx.moveTo(x - 12, base);
      ctx.quadraticCurveTo(x, base - 40 - decoration.size * 50 - Math.sin(frame * 0.08 + index) * 10, x + 12, base);
      ctx.fill();
      ctx.globalAlpha = 1;
      break;
  }
}

export function drawBG(game: Game) {
  if (!game.skyGradient) {
    game.skyGradient = game.ctx.createLinearGradient(0, 0, 0, viewHeight);
    game.skyGradient.addColorStop(0, game.theme.sky[0]);
    game.skyGradient.addColorStop(1, game.theme.sky[1]);
  }
  game.ctx.fillStyle = game.skyGradient;
  game.ctx.fillRect(0, 0, game.viewWidth, viewHeight);
  if (game.theme.deco !== "clouds") {
    game.ctx.fillStyle = "#ffffff";
    game.stars.forEach((s) => {
      game.ctx.globalAlpha = 0.25 + 0.35 * Math.abs(Math.sin(game.frame * 0.02 + s.size * 9));
      game.ctx.fillRect(s.x, s.y, 1.5, 1.5);
    });
    game.ctx.globalAlpha = 1;
  }
  const cs = Math.round(game.cameraX * game.dpr) / game.dpr,
    far = -cs * 0.2,
    near = -cs * 0.45;
  game.ctx.save();
  if (game.theme.deco === "dunes") {
    game.ctx.fillStyle = "#ffd23f";
    game.ctx.globalAlpha = 0.9;
    game.ctx.beginPath();
    game.ctx.arc(300, 120, 34, 0, 7);
    game.ctx.fill();
    game.ctx.globalAlpha = 1;
    game.ctx.fillStyle = game.theme.sky[1];
    for (let k = 0; k < 4; k++) game.ctx.fillRect(260, 112 + k * 9, 80, 3);
  }
  if (game.theme.deco === "village") {
    game.ctx.fillStyle = "#ffd23f";
    game.ctx.globalAlpha = 0.85;
    game.ctx.beginPath();
    game.ctx.arc(Math.round(game.viewWidth * 0.72), 150, 26, 0, 7);
    game.ctx.fill();
    game.ctx.globalAlpha = 0.25;
    game.ctx.beginPath();
    game.ctx.arc(Math.round(game.viewWidth * 0.72), 150, 40, 0, 7);
    game.ctx.fill();
    game.ctx.globalAlpha = 1;
    game.ctx.fillStyle = "#4a3a7a";
    for (let k = 0; k < 7; k++) {
      const hx = ((((k * 130 - cs * 0.08) % 910) + 910) % 910) - 130;
      game.ctx.beginPath();
      game.ctx.ellipse(Math.round(hx * game.dpr) / game.dpr, 175, 110, 34 + ((k * 23) % 20), 0, Math.PI, 0);
      game.ctx.fill();
    }
  }
  if (game.theme.deco === "city" || game.theme.deco === "sea") {
    game.ctx.fillStyle = "#ff4fa3";
    game.ctx.globalAlpha = 0.35;
    game.ctx.beginPath();
    game.ctx.arc(200, 170, 70, Math.PI, 0);
    game.ctx.fill();
    game.ctx.globalAlpha = 1;
  }
  for (let layer = 0; layer < 2; layer++) {
    const off = layer ? near : far;
    game.ctx.fillStyle = layer ? game.theme.near : game.theme.far;
    game.decorations.forEach((d, i) => {
      if (i % 2 !== layer) return;
      const span = Math.max(game.levelWidth, 800) * (layer ? 0.45 : 0.2) + game.viewWidth + 200,
        x = Math.round((((((d.x * (layer ? 0.45 : 0.2) + off) % span) + span) % span) - 100) * game.dpr) / game.dpr,
        base = floorY + 10; /* auf Gerätepixel runden, sonst flimmert es */
      paintDecoration(game.ctx, game.theme.deco, d, i, layer, x, base, game.frame, game.theme);
    });
  }
  game.ctx.restore();
}

/* ---------- Hintergrund: vorberechnete Deko je Level ---------- */
export function initBackground(game: Game) {
  game.rng = 7 + (game.level.seed || game.level.name.length * 31);
  game.decorations = [];
  for (let k = 0; k < 40; k++)
    game.decorations.push({
      x: seededRandom(game) * Math.max(game.levelWidth, 800),
      y: seededRandom(game),
      size: seededRandom(game),
      depth: seededRandom(game),
    });
  game.stars = [];
  for (let k = 0; k < 40; k++)
    game.stars.push({ x: seededRandom(game) * game.viewWidth, y: seededRandom(game) * 150, size: seededRandom(game) });
}
