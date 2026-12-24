// @ts-check
// Zeichnen: Hintergrund mit vorberechneter Deko und Sternen je Level
import { floorY, viewHeight } from "../constants.js";
import { seededRandom } from "../util.js";

/** @param {Game} game */
export function drawBG(game) {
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
      switch (game.theme.deco) {
        case "hills":
          game.ctx.beginPath();
          game.ctx.arc(x, base, 40 + d.size * 50, Math.PI, 0);
          game.ctx.fill();
          break;
        case "trees":
          game.ctx.fillRect(x - 3, base - 40 - d.size * 20, 6, 50);
          game.ctx.beginPath();
          game.ctx.arc(x, base - 50 - d.size * 20, 16 + d.size * 10, 0, 7);
          game.ctx.fill();
          break;
        case "city": {
          const h = 40 + d.size * 90,
            w = 24 + d.depth * 20;
          game.ctx.fillRect(x, base - h, w, h);
          if (layer) {
            game.ctx.fillStyle = "rgba(126,249,255,.5)";
            for (let r = 0, wy = base - h + 6; wy < base - 10; r++, wy += 10)
              for (let c = 0, wx = x + 4; wx < x + w - 4; c++, wx += 8)
                if ((c * 7 + r * 3 + i) % 5 < 2) game.ctx.fillRect(wx, wy, 3, 4);
            /* Fenstermuster hängt am Haus, nicht an der Bildschirmposition */ game.ctx.fillStyle = game.theme.near;
          }
          break;
        }
        case "sea":
          if (layer) {
            game.ctx.fillRect(x, base - 30, 30, 12);
            game.ctx.fillRect(x + 12, base - 54, 3, 24);
            game.ctx.beginPath();
            game.ctx.moveTo(x + 15, base - 54);
            game.ctx.lineTo(x + 32, base - 34);
            game.ctx.lineTo(x + 15, base - 34);
            game.ctx.fill();
          } else {
            game.ctx.fillRect(x, base - 20 - d.size * 30, 50, 40);
          }
          break;
        case "dunes":
          game.ctx.beginPath();
          game.ctx.ellipse(x, base, 70 + d.size * 40, 26 + d.size * 26, 0, Math.PI, 0);
          game.ctx.fill();
          if (layer && d.depth > 0.6) {
            game.ctx.fillRect(x, base - 60, 5, 40);
            game.ctx.fillRect(x - 8, base - 50, 8, 4);
            game.ctx.fillRect(x - 8, base - 58, 4, 10);
            game.ctx.fillRect(x + 5, base - 46, 8, 4);
            game.ctx.fillRect(x + 9, base - 54, 4, 10);
          }
          break;
        case "clouds":
          game.ctx.globalAlpha = layer ? 0.9 : 0.6;
          game.ctx.fillStyle = "#ffffff";
          const cy = 30 + d.depth * 120;
          game.ctx.beginPath();
          game.ctx.arc(x, cy, 14 + d.size * 10, 0, 7);
          game.ctx.arc(x + 18, cy - 6, 18 + d.size * 10, 0, 7);
          game.ctx.arc(x + 36, cy, 14 + d.size * 8, 0, 7);
          game.ctx.fill();
          game.ctx.globalAlpha = 1;
          break;
        case "factory": {
          const h = 50 + d.size * 70;
          game.ctx.fillRect(x, base - h, 40, h);
          game.ctx.fillRect(x + 8, base - h - 30, 8, 30);
          if (layer) {
            game.ctx.fillStyle = "rgba(200,200,220,.25)";
            const sy = base - h - 34 - ((game.frame * 0.5 + d.depth * 60) % 60);
            game.ctx.beginPath();
            game.ctx.arc(x + 12 + Math.sin(sy * 0.1) * 4, sy, 6 + (base - h - 34 - sy) * 0.1, 0, 7);
            game.ctx.fill();
            game.ctx.fillStyle = "#ff9a3c";
            game.ctx.fillRect(x + 6, base - h + 10, 6, 6);
            game.ctx.fillRect(x + 24, base - h + 10, 6, 6);
            game.ctx.fillStyle = game.theme.near;
          }
          break;
        }
        case "village":
          if (layer) {
            /* vorne: Häuschen mit Giebeldach, warme Fenster, Zaun, Laterne */
            if (d.depth < 0.55) {
              const w = 30 + Math.round(d.size * 14),
                h = 22 + Math.round(d.size * 12),
                by = base - 4;
              game.ctx.fillRect(x, by - h, w, h);
              game.ctx.beginPath();
              game.ctx.moveTo(x - 4, by - h);
              game.ctx.lineTo(x + w / 2, by - h - 16 - d.size * 6);
              game.ctx.lineTo(x + w + 4, by - h);
              game.ctx.fill();
              game.ctx.fillStyle = "#ffcf6a";
              game.ctx.fillRect(x + 5, by - h + 6, 6, 6);
              if (w > 36) game.ctx.fillRect(x + w - 11, by - h + 6, 6, 6);
              game.ctx.fillStyle = "#1a1030";
              game.ctx.fillRect(x + Math.round(w / 2) - 3, by - 11, 6, 11);
              game.ctx.fillStyle = game.theme.near;
              for (let k = 1; k < 4; k++) game.ctx.fillRect(x + w + k * 7, by - 9, 2, 9);
              game.ctx.fillRect(x + w + 5, by - 7, 24, 2);
            } else if (d.depth < 0.8) {
              game.ctx.fillRect(x - 2, base - 46, 5, 46);
              game.ctx.beginPath();
              game.ctx.arc(x, base - 54, 14 + d.size * 6, 0, 7);
              game.ctx.arc(x - 8, base - 44, 10, 0, 7);
              game.ctx.arc(x + 9, base - 44, 10, 0, 7);
              game.ctx.fill();
            } else {
              game.ctx.fillRect(x, base - 50, 3, 50);
              game.ctx.fillRect(x - 3, base - 52, 9, 4);
              game.ctx.fillStyle = "rgba(255,207,106,.9)";
              game.ctx.fillRect(x - 1, base - 48, 5, 4);
              game.ctx.fillStyle = "rgba(255,207,106,.12)";
              game.ctx.beginPath();
              game.ctx.arc(x + 1, base - 46, 14, 0, 7);
              game.ctx.fill();
              game.ctx.fillStyle = game.theme.near;
            }
          } else {
            /* hinten: Dorfsilhouette mit Kirchturm und Windrad */
            if (d.depth < 0.25) {
              game.ctx.fillRect(x, base - 70, 14, 70);
              game.ctx.beginPath();
              game.ctx.moveTo(x - 2, base - 70);
              game.ctx.lineTo(x + 7, base - 96);
              game.ctx.lineTo(x + 16, base - 70);
              game.ctx.fill();
              game.ctx.fillRect(x + 14, base - 40, 34, 40);
              game.ctx.fillStyle = "#ffcf6a";
              game.ctx.fillRect(x + 5, base - 60, 4, 6);
              game.ctx.fillStyle = game.theme.far;
            } else if (d.depth < 0.4) {
              game.ctx.fillRect(x - 1, base - 60, 3, 60);
              game.ctx.save();
              game.ctx.translate(x, base - 60);
              game.ctx.rotate(game.frame * 0.01 + i);
              for (let k = 0; k < 3; k++) {
                game.ctx.rotate(2.094);
                game.ctx.fillRect(-1, 0, 2, 20);
              }
              game.ctx.restore();
            } else {
              const w = 22 + d.size * 18,
                h = 16 + d.size * 14;
              game.ctx.fillRect(x, base - h, w, h);
              game.ctx.beginPath();
              game.ctx.moveTo(x - 3, base - h);
              game.ctx.lineTo(x + w / 2, base - h - 12);
              game.ctx.lineTo(x + w + 3, base - h);
              game.ctx.fill();
              if (i % 3 === 0) {
                game.ctx.fillStyle = "rgba(255,207,106,.6)";
                game.ctx.fillRect(x + 4, base - h + 4, 4, 4);
                game.ctx.fillStyle = game.theme.far;
              }
            }
          }
          break;
        case "fire":
          game.ctx.globalAlpha = 0.25 + 0.15 * Math.sin(game.frame * 0.1 + i);
          game.ctx.fillStyle = layer ? "#ff4f2a" : "#7a1a0a";
          game.ctx.beginPath();
          game.ctx.moveTo(x - 12, base);
          game.ctx.quadraticCurveTo(x, base - 40 - d.size * 50 - Math.sin(game.frame * 0.08 + i) * 10, x + 12, base);
          game.ctx.fill();
          game.ctx.globalAlpha = 1;
          break;
      }
    });
  }
  game.ctx.restore();
}

/* ---------- Hintergrund: vorberechnete Deko je Level ---------- */
/** @param {Game} game */
export function initBackground(game) {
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
