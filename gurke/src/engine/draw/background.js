// @ts-check
// Zeichnen: Hintergrund mit vorberechneter Deko und Sternen je Level
import { FLOOR, VH } from "../constants.js";
import { rnd } from "../util.js";

/** @param {Game} S */
export function drawBG(S) {
  if (!S.skyGradient) {
    S.skyGradient = S.ctx.createLinearGradient(0, 0, 0, VH);
    S.skyGradient.addColorStop(0, S.theme.sky[0]);
    S.skyGradient.addColorStop(1, S.theme.sky[1]);
  }
  S.ctx.fillStyle = S.skyGradient;
  S.ctx.fillRect(0, 0, S.viewWidth, VH);
  if (S.theme.deco !== "clouds") {
    S.ctx.fillStyle = "#ffffff";
    S.stars.forEach((s) => {
      S.ctx.globalAlpha = 0.25 + 0.35 * Math.abs(Math.sin(S.frame * 0.02 + s.size * 9));
      S.ctx.fillRect(s.x, s.y, 1.5, 1.5);
    });
    S.ctx.globalAlpha = 1;
  }
  const cs = Math.round(S.cameraX * S.dpr) / S.dpr,
    far = -cs * 0.2,
    near = -cs * 0.45;
  S.ctx.save();
  if (S.theme.deco === "dunes") {
    S.ctx.fillStyle = "#ffd23f";
    S.ctx.globalAlpha = 0.9;
    S.ctx.beginPath();
    S.ctx.arc(300, 120, 34, 0, 7);
    S.ctx.fill();
    S.ctx.globalAlpha = 1;
    S.ctx.fillStyle = S.theme.sky[1];
    for (let k = 0; k < 4; k++) S.ctx.fillRect(260, 112 + k * 9, 80, 3);
  }
  if (S.theme.deco === "village") {
    S.ctx.fillStyle = "#ffd23f";
    S.ctx.globalAlpha = 0.85;
    S.ctx.beginPath();
    S.ctx.arc(Math.round(S.viewWidth * 0.72), 150, 26, 0, 7);
    S.ctx.fill();
    S.ctx.globalAlpha = 0.25;
    S.ctx.beginPath();
    S.ctx.arc(Math.round(S.viewWidth * 0.72), 150, 40, 0, 7);
    S.ctx.fill();
    S.ctx.globalAlpha = 1;
    S.ctx.fillStyle = "#4a3a7a";
    for (let k = 0; k < 7; k++) {
      const hx = ((((k * 130 - cs * 0.08) % 910) + 910) % 910) - 130;
      S.ctx.beginPath();
      S.ctx.ellipse(Math.round(hx * S.dpr) / S.dpr, 175, 110, 34 + ((k * 23) % 20), 0, Math.PI, 0);
      S.ctx.fill();
    }
  }
  if (S.theme.deco === "city" || S.theme.deco === "sea") {
    S.ctx.fillStyle = "#ff4fa3";
    S.ctx.globalAlpha = 0.35;
    S.ctx.beginPath();
    S.ctx.arc(200, 170, 70, Math.PI, 0);
    S.ctx.fill();
    S.ctx.globalAlpha = 1;
  }
  for (let layer = 0; layer < 2; layer++) {
    const off = layer ? near : far;
    S.ctx.fillStyle = layer ? S.theme.near : S.theme.far;
    S.decorations.forEach((d, i) => {
      if (i % 2 !== layer) return;
      const span = Math.max(S.levelWidth, 800) * (layer ? 0.45 : 0.2) + S.viewWidth + 200,
        x = Math.round((((((d.x * (layer ? 0.45 : 0.2) + off) % span) + span) % span) - 100) * S.dpr) / S.dpr,
        base = FLOOR + 10; /* auf Gerätepixel runden, sonst flimmert es */
      switch (S.theme.deco) {
        case "hills":
          S.ctx.beginPath();
          S.ctx.arc(x, base, 40 + d.size * 50, Math.PI, 0);
          S.ctx.fill();
          break;
        case "trees":
          S.ctx.fillRect(x - 3, base - 40 - d.size * 20, 6, 50);
          S.ctx.beginPath();
          S.ctx.arc(x, base - 50 - d.size * 20, 16 + d.size * 10, 0, 7);
          S.ctx.fill();
          break;
        case "city": {
          const h = 40 + d.size * 90,
            w = 24 + d.depth * 20;
          S.ctx.fillRect(x, base - h, w, h);
          if (layer) {
            S.ctx.fillStyle = "rgba(126,249,255,.5)";
            for (let r = 0, wy = base - h + 6; wy < base - 10; r++, wy += 10)
              for (let c = 0, wx = x + 4; wx < x + w - 4; c++, wx += 8)
                if ((c * 7 + r * 3 + i) % 5 < 2) S.ctx.fillRect(wx, wy, 3, 4);
            /* Fenstermuster hängt am Haus, nicht an der Bildschirmposition */ S.ctx.fillStyle = S.theme.near;
          }
          break;
        }
        case "sea":
          if (layer) {
            S.ctx.fillRect(x, base - 30, 30, 12);
            S.ctx.fillRect(x + 12, base - 54, 3, 24);
            S.ctx.beginPath();
            S.ctx.moveTo(x + 15, base - 54);
            S.ctx.lineTo(x + 32, base - 34);
            S.ctx.lineTo(x + 15, base - 34);
            S.ctx.fill();
          } else {
            S.ctx.fillRect(x, base - 20 - d.size * 30, 50, 40);
          }
          break;
        case "dunes":
          S.ctx.beginPath();
          S.ctx.ellipse(x, base, 70 + d.size * 40, 26 + d.size * 26, 0, Math.PI, 0);
          S.ctx.fill();
          if (layer && d.depth > 0.6) {
            S.ctx.fillRect(x, base - 60, 5, 40);
            S.ctx.fillRect(x - 8, base - 50, 8, 4);
            S.ctx.fillRect(x - 8, base - 58, 4, 10);
            S.ctx.fillRect(x + 5, base - 46, 8, 4);
            S.ctx.fillRect(x + 9, base - 54, 4, 10);
          }
          break;
        case "clouds":
          S.ctx.globalAlpha = layer ? 0.9 : 0.6;
          S.ctx.fillStyle = "#ffffff";
          const cy = 30 + d.depth * 120;
          S.ctx.beginPath();
          S.ctx.arc(x, cy, 14 + d.size * 10, 0, 7);
          S.ctx.arc(x + 18, cy - 6, 18 + d.size * 10, 0, 7);
          S.ctx.arc(x + 36, cy, 14 + d.size * 8, 0, 7);
          S.ctx.fill();
          S.ctx.globalAlpha = 1;
          break;
        case "factory": {
          const h = 50 + d.size * 70;
          S.ctx.fillRect(x, base - h, 40, h);
          S.ctx.fillRect(x + 8, base - h - 30, 8, 30);
          if (layer) {
            S.ctx.fillStyle = "rgba(200,200,220,.25)";
            const sy = base - h - 34 - ((S.frame * 0.5 + d.depth * 60) % 60);
            S.ctx.beginPath();
            S.ctx.arc(x + 12 + Math.sin(sy * 0.1) * 4, sy, 6 + (base - h - 34 - sy) * 0.1, 0, 7);
            S.ctx.fill();
            S.ctx.fillStyle = "#ff9a3c";
            S.ctx.fillRect(x + 6, base - h + 10, 6, 6);
            S.ctx.fillRect(x + 24, base - h + 10, 6, 6);
            S.ctx.fillStyle = S.theme.near;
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
              S.ctx.fillRect(x, by - h, w, h);
              S.ctx.beginPath();
              S.ctx.moveTo(x - 4, by - h);
              S.ctx.lineTo(x + w / 2, by - h - 16 - d.size * 6);
              S.ctx.lineTo(x + w + 4, by - h);
              S.ctx.fill();
              S.ctx.fillStyle = "#ffcf6a";
              S.ctx.fillRect(x + 5, by - h + 6, 6, 6);
              if (w > 36) S.ctx.fillRect(x + w - 11, by - h + 6, 6, 6);
              S.ctx.fillStyle = "#1a1030";
              S.ctx.fillRect(x + Math.round(w / 2) - 3, by - 11, 6, 11);
              S.ctx.fillStyle = S.theme.near;
              for (let k = 1; k < 4; k++) S.ctx.fillRect(x + w + k * 7, by - 9, 2, 9);
              S.ctx.fillRect(x + w + 5, by - 7, 24, 2);
            } else if (d.depth < 0.8) {
              S.ctx.fillRect(x - 2, base - 46, 5, 46);
              S.ctx.beginPath();
              S.ctx.arc(x, base - 54, 14 + d.size * 6, 0, 7);
              S.ctx.arc(x - 8, base - 44, 10, 0, 7);
              S.ctx.arc(x + 9, base - 44, 10, 0, 7);
              S.ctx.fill();
            } else {
              S.ctx.fillRect(x, base - 50, 3, 50);
              S.ctx.fillRect(x - 3, base - 52, 9, 4);
              S.ctx.fillStyle = "rgba(255,207,106,.9)";
              S.ctx.fillRect(x - 1, base - 48, 5, 4);
              S.ctx.fillStyle = "rgba(255,207,106,.12)";
              S.ctx.beginPath();
              S.ctx.arc(x + 1, base - 46, 14, 0, 7);
              S.ctx.fill();
              S.ctx.fillStyle = S.theme.near;
            }
          } else {
            /* hinten: Dorfsilhouette mit Kirchturm und Windrad */
            if (d.depth < 0.25) {
              S.ctx.fillRect(x, base - 70, 14, 70);
              S.ctx.beginPath();
              S.ctx.moveTo(x - 2, base - 70);
              S.ctx.lineTo(x + 7, base - 96);
              S.ctx.lineTo(x + 16, base - 70);
              S.ctx.fill();
              S.ctx.fillRect(x + 14, base - 40, 34, 40);
              S.ctx.fillStyle = "#ffcf6a";
              S.ctx.fillRect(x + 5, base - 60, 4, 6);
              S.ctx.fillStyle = S.theme.far;
            } else if (d.depth < 0.4) {
              S.ctx.fillRect(x - 1, base - 60, 3, 60);
              S.ctx.save();
              S.ctx.translate(x, base - 60);
              S.ctx.rotate(S.frame * 0.01 + i);
              for (let k = 0; k < 3; k++) {
                S.ctx.rotate(2.094);
                S.ctx.fillRect(-1, 0, 2, 20);
              }
              S.ctx.restore();
            } else {
              const w = 22 + d.size * 18,
                h = 16 + d.size * 14;
              S.ctx.fillRect(x, base - h, w, h);
              S.ctx.beginPath();
              S.ctx.moveTo(x - 3, base - h);
              S.ctx.lineTo(x + w / 2, base - h - 12);
              S.ctx.lineTo(x + w + 3, base - h);
              S.ctx.fill();
              if (i % 3 === 0) {
                S.ctx.fillStyle = "rgba(255,207,106,.6)";
                S.ctx.fillRect(x + 4, base - h + 4, 4, 4);
                S.ctx.fillStyle = S.theme.far;
              }
            }
          }
          break;
        case "fire":
          S.ctx.globalAlpha = 0.25 + 0.15 * Math.sin(S.frame * 0.1 + i);
          S.ctx.fillStyle = layer ? "#ff4f2a" : "#7a1a0a";
          S.ctx.beginPath();
          S.ctx.moveTo(x - 12, base);
          S.ctx.quadraticCurveTo(x, base - 40 - d.size * 50 - Math.sin(S.frame * 0.08 + i) * 10, x + 12, base);
          S.ctx.fill();
          S.ctx.globalAlpha = 1;
          break;
      }
    });
  }
  S.ctx.restore();
}

/* ---------- Hintergrund: vorberechnete Deko je Level ---------- */
/** @param {Game} S */
export function initBackground(S) {
  S.rng = 7 + (S.level.seed || S.level.name.length * 31);
  S.decorations = [];
  for (let k = 0; k < 40; k++)
    S.decorations.push({ x: rnd(S) * Math.max(S.levelWidth, 800), y: rnd(S), size: rnd(S), depth: rnd(S) });
  S.stars = [];
  for (let k = 0; k < 40; k++) S.stars.push({ x: rnd(S) * S.viewWidth, y: rnd(S) * 150, size: rnd(S) });
}
