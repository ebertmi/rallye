// @ts-check
// Zeichnen: Hintergrund mit vorberechneter Deko und Sternen je Level
import { FLOOR, VH } from "../constants.js";
import { rnd } from "../util.js";

/** @param {Game} S */
export function drawBG(S) {
  if (!S.SKY) {
    S.SKY = S.cx.createLinearGradient(0, 0, 0, VH);
    S.SKY.addColorStop(0, S.T.sky[0]);
    S.SKY.addColorStop(1, S.T.sky[1]);
  }
  S.cx.fillStyle = S.SKY;
  S.cx.fillRect(0, 0, S.VW, VH);
  if (S.T.deco !== "clouds") {
    S.cx.fillStyle = "#ffffff";
    S.STARS.forEach((s) => {
      S.cx.globalAlpha = 0.25 + 0.35 * Math.abs(Math.sin(S.fr * 0.02 + s.s * 9));
      S.cx.fillRect(s.x, s.y, 1.5, 1.5);
    });
    S.cx.globalAlpha = 1;
  }
  const cs = Math.round(S.cam * S.dpr) / S.dpr,
    far = -cs * 0.2,
    near = -cs * 0.45;
  S.cx.save();
  if (S.T.deco === "dunes") {
    S.cx.fillStyle = "#ffd23f";
    S.cx.globalAlpha = 0.9;
    S.cx.beginPath();
    S.cx.arc(300, 120, 34, 0, 7);
    S.cx.fill();
    S.cx.globalAlpha = 1;
    S.cx.fillStyle = S.T.sky[1];
    for (let k = 0; k < 4; k++) S.cx.fillRect(260, 112 + k * 9, 80, 3);
  }
  if (S.T.deco === "village") {
    S.cx.fillStyle = "#ffd23f";
    S.cx.globalAlpha = 0.85;
    S.cx.beginPath();
    S.cx.arc(Math.round(S.VW * 0.72), 150, 26, 0, 7);
    S.cx.fill();
    S.cx.globalAlpha = 0.25;
    S.cx.beginPath();
    S.cx.arc(Math.round(S.VW * 0.72), 150, 40, 0, 7);
    S.cx.fill();
    S.cx.globalAlpha = 1;
    S.cx.fillStyle = "#4a3a7a";
    for (let k = 0; k < 7; k++) {
      const hx = ((((k * 130 - cs * 0.08) % 910) + 910) % 910) - 130;
      S.cx.beginPath();
      S.cx.ellipse(Math.round(hx * S.dpr) / S.dpr, 175, 110, 34 + ((k * 23) % 20), 0, Math.PI, 0);
      S.cx.fill();
    }
  }
  if (S.T.deco === "city" || S.T.deco === "sea") {
    S.cx.fillStyle = "#ff4fa3";
    S.cx.globalAlpha = 0.35;
    S.cx.beginPath();
    S.cx.arc(200, 170, 70, Math.PI, 0);
    S.cx.fill();
    S.cx.globalAlpha = 1;
  }
  for (let layer = 0; layer < 2; layer++) {
    const off = layer ? near : far;
    S.cx.fillStyle = layer ? S.T.near : S.T.far;
    S.DECO.forEach((d, i) => {
      if (i % 2 !== layer) return;
      const span = Math.max(S.W, 800) * (layer ? 0.45 : 0.2) + S.VW + 200,
        x = Math.round((((((d.x * (layer ? 0.45 : 0.2) + off) % span) + span) % span) - 100) * S.dpr) / S.dpr,
        base = FLOOR + 10; /* auf Gerätepixel runden, sonst flimmert es */
      switch (S.T.deco) {
        case "hills":
          S.cx.beginPath();
          S.cx.arc(x, base, 40 + d.s * 50, Math.PI, 0);
          S.cx.fill();
          break;
        case "trees":
          S.cx.fillRect(x - 3, base - 40 - d.s * 20, 6, 50);
          S.cx.beginPath();
          S.cx.arc(x, base - 50 - d.s * 20, 16 + d.s * 10, 0, 7);
          S.cx.fill();
          break;
        case "city": {
          const h = 40 + d.s * 90,
            w = 24 + d.t * 20;
          S.cx.fillRect(x, base - h, w, h);
          if (layer) {
            S.cx.fillStyle = "rgba(126,249,255,.5)";
            for (let r = 0, wy = base - h + 6; wy < base - 10; r++, wy += 10)
              for (let c = 0, wx = x + 4; wx < x + w - 4; c++, wx += 8)
                if ((c * 7 + r * 3 + i) % 5 < 2) S.cx.fillRect(wx, wy, 3, 4);
            /* Fenstermuster hängt am Haus, nicht an der Bildschirmposition */ S.cx.fillStyle = S.T.near;
          }
          break;
        }
        case "sea":
          if (layer) {
            S.cx.fillRect(x, base - 30, 30, 12);
            S.cx.fillRect(x + 12, base - 54, 3, 24);
            S.cx.beginPath();
            S.cx.moveTo(x + 15, base - 54);
            S.cx.lineTo(x + 32, base - 34);
            S.cx.lineTo(x + 15, base - 34);
            S.cx.fill();
          } else {
            S.cx.fillRect(x, base - 20 - d.s * 30, 50, 40);
          }
          break;
        case "dunes":
          S.cx.beginPath();
          S.cx.ellipse(x, base, 70 + d.s * 40, 26 + d.s * 26, 0, Math.PI, 0);
          S.cx.fill();
          if (layer && d.t > 0.6) {
            S.cx.fillRect(x, base - 60, 5, 40);
            S.cx.fillRect(x - 8, base - 50, 8, 4);
            S.cx.fillRect(x - 8, base - 58, 4, 10);
            S.cx.fillRect(x + 5, base - 46, 8, 4);
            S.cx.fillRect(x + 9, base - 54, 4, 10);
          }
          break;
        case "clouds":
          S.cx.globalAlpha = layer ? 0.9 : 0.6;
          S.cx.fillStyle = "#ffffff";
          const cy = 30 + d.t * 120;
          S.cx.beginPath();
          S.cx.arc(x, cy, 14 + d.s * 10, 0, 7);
          S.cx.arc(x + 18, cy - 6, 18 + d.s * 10, 0, 7);
          S.cx.arc(x + 36, cy, 14 + d.s * 8, 0, 7);
          S.cx.fill();
          S.cx.globalAlpha = 1;
          break;
        case "factory": {
          const h = 50 + d.s * 70;
          S.cx.fillRect(x, base - h, 40, h);
          S.cx.fillRect(x + 8, base - h - 30, 8, 30);
          if (layer) {
            S.cx.fillStyle = "rgba(200,200,220,.25)";
            const sy = base - h - 34 - ((S.fr * 0.5 + d.t * 60) % 60);
            S.cx.beginPath();
            S.cx.arc(x + 12 + Math.sin(sy * 0.1) * 4, sy, 6 + (base - h - 34 - sy) * 0.1, 0, 7);
            S.cx.fill();
            S.cx.fillStyle = "#ff9a3c";
            S.cx.fillRect(x + 6, base - h + 10, 6, 6);
            S.cx.fillRect(x + 24, base - h + 10, 6, 6);
            S.cx.fillStyle = S.T.near;
          }
          break;
        }
        case "village":
          if (layer) {
            /* vorne: Häuschen mit Giebeldach, warme Fenster, Zaun, Laterne */
            if (d.t < 0.55) {
              const w = 30 + Math.round(d.s * 14),
                h = 22 + Math.round(d.s * 12),
                by = base - 4;
              S.cx.fillRect(x, by - h, w, h);
              S.cx.beginPath();
              S.cx.moveTo(x - 4, by - h);
              S.cx.lineTo(x + w / 2, by - h - 16 - d.s * 6);
              S.cx.lineTo(x + w + 4, by - h);
              S.cx.fill();
              S.cx.fillStyle = "#ffcf6a";
              S.cx.fillRect(x + 5, by - h + 6, 6, 6);
              if (w > 36) S.cx.fillRect(x + w - 11, by - h + 6, 6, 6);
              S.cx.fillStyle = "#1a1030";
              S.cx.fillRect(x + Math.round(w / 2) - 3, by - 11, 6, 11);
              S.cx.fillStyle = S.T.near;
              for (let k = 1; k < 4; k++) S.cx.fillRect(x + w + k * 7, by - 9, 2, 9);
              S.cx.fillRect(x + w + 5, by - 7, 24, 2);
            } else if (d.t < 0.8) {
              S.cx.fillRect(x - 2, base - 46, 5, 46);
              S.cx.beginPath();
              S.cx.arc(x, base - 54, 14 + d.s * 6, 0, 7);
              S.cx.arc(x - 8, base - 44, 10, 0, 7);
              S.cx.arc(x + 9, base - 44, 10, 0, 7);
              S.cx.fill();
            } else {
              S.cx.fillRect(x, base - 50, 3, 50);
              S.cx.fillRect(x - 3, base - 52, 9, 4);
              S.cx.fillStyle = "rgba(255,207,106,.9)";
              S.cx.fillRect(x - 1, base - 48, 5, 4);
              S.cx.fillStyle = "rgba(255,207,106,.12)";
              S.cx.beginPath();
              S.cx.arc(x + 1, base - 46, 14, 0, 7);
              S.cx.fill();
              S.cx.fillStyle = S.T.near;
            }
          } else {
            /* hinten: Dorfsilhouette mit Kirchturm und Windrad */
            if (d.t < 0.25) {
              S.cx.fillRect(x, base - 70, 14, 70);
              S.cx.beginPath();
              S.cx.moveTo(x - 2, base - 70);
              S.cx.lineTo(x + 7, base - 96);
              S.cx.lineTo(x + 16, base - 70);
              S.cx.fill();
              S.cx.fillRect(x + 14, base - 40, 34, 40);
              S.cx.fillStyle = "#ffcf6a";
              S.cx.fillRect(x + 5, base - 60, 4, 6);
              S.cx.fillStyle = S.T.far;
            } else if (d.t < 0.4) {
              S.cx.fillRect(x - 1, base - 60, 3, 60);
              S.cx.save();
              S.cx.translate(x, base - 60);
              S.cx.rotate(S.fr * 0.01 + i);
              for (let k = 0; k < 3; k++) {
                S.cx.rotate(2.094);
                S.cx.fillRect(-1, 0, 2, 20);
              }
              S.cx.restore();
            } else {
              const w = 22 + d.s * 18,
                h = 16 + d.s * 14;
              S.cx.fillRect(x, base - h, w, h);
              S.cx.beginPath();
              S.cx.moveTo(x - 3, base - h);
              S.cx.lineTo(x + w / 2, base - h - 12);
              S.cx.lineTo(x + w + 3, base - h);
              S.cx.fill();
              if (i % 3 === 0) {
                S.cx.fillStyle = "rgba(255,207,106,.6)";
                S.cx.fillRect(x + 4, base - h + 4, 4, 4);
                S.cx.fillStyle = S.T.far;
              }
            }
          }
          break;
        case "fire":
          S.cx.globalAlpha = 0.25 + 0.15 * Math.sin(S.fr * 0.1 + i);
          S.cx.fillStyle = layer ? "#ff4f2a" : "#7a1a0a";
          S.cx.beginPath();
          S.cx.moveTo(x - 12, base);
          S.cx.quadraticCurveTo(x, base - 40 - d.s * 50 - Math.sin(S.fr * 0.08 + i) * 10, x + 12, base);
          S.cx.fill();
          S.cx.globalAlpha = 1;
          break;
      }
    });
  }
  S.cx.restore();
}

/* ---------- Hintergrund: vorberechnete Deko je Level ---------- */
/** @param {Game} S */
export function initBackground(S) {
  S.rng = 7 + (S.L.seed || S.L.name.length * 31);
  S.DECO = [];
  for (let k = 0; k < 40; k++) S.DECO.push({ x: rnd(S) * Math.max(S.W, 800), y: rnd(S), s: rnd(S), t: rnd(S) });
  S.STARS = [];
  for (let k = 0; k < 40; k++) S.STARS.push({ x: rnd(S) * S.VW, y: rnd(S) * 150, s: rnd(S) });
}
