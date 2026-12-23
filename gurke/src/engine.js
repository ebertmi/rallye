/* Rette die Gurke – Spiel-Engine.
   Drei Spielarten: "run" (Jump'n'Run, scrollt), "car" (Auto mit Schanzen und Nitro), "fly" (fliegender Teppich).
   Alles selbst gezeichnet auf einem 400 x 240 Canvas. */
import { AU } from "./audio.js";
import { drawCape } from "./levels.js";
import { VH, FLOOR, EASE, SPD, JV, DEATH_WORDS, RAINBOW, SPLC } from "./engine/constants.js";
import { THEMES } from "./engine/themes.js";
import { rnd, clampCam, focusX, hit, shrink, flameState, flameBox } from "./engine/util.js";
import {
  splat,
  drawSplats,
  drawScreenSplats,
  emit,
  float,
  shake,
  drawParticles,
  stepParticles,
  drawFX,
} from "./engine/fx.js";
import { die, stepDead, finish, stepFin } from "./engine/death.js";
import { load, placeJar } from "./engine/load.js";
import { say, proj, aimed, lob, stepProj, hitProj, stepBossCommon, blink, deadFx } from "./engine/boss/common.js";
import { drawBazHint, drawBazooka } from "./engine/bazooka.js";
import { stepTires, drawTires } from "./engine/tires.js";
import { drawWilli } from "./engine/boss/wurst.js";
import { drawTank } from "./engine/boss/panzer.js";
import { drawPrinzFace, drawKochFace } from "./engine/boss/prinzessin.js";
import { BOSS } from "./engine/boss/index.js";
import { trackY, stepCar } from "./engine/modes/car.js";
import { stepFly } from "./engine/modes/fly.js";
import { stepRun } from "./engine/modes/run.js";
export { BOSS };

function fitView(S) {
  const r = S.cv.getBoundingClientRect(),
    asp = r.width > 50 && r.height > 50 ? r.width / r.height : 400 / 240;
  const nv = S.ARENA ? 400 : Math.max(400, Math.min(680, Math.round(VH * asp)));
  S.VW = nv;
  S.cv.width = Math.round(S.VW * S.dpr);
  S.cv.height = VH * S.dpr;
  S.cx.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
  S.cx.imageSmoothingEnabled = false;
}

function drawBG(S) {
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

function drawPickles(S) {
  S.PK.forEach((k) => {
    if (k.got) return;
    const y = k.y + Math.sin(S.fr * 0.08 + k.x) * 2;
    S.cx.save();
    S.cx.translate(k.x, y);
    S.cx.rotate(0.35);
    S.cx.fillStyle = "rgba(127,214,107,.25)";
    S.cx.beginPath();
    S.cx.arc(0, 0, 10 + Math.sin(S.fr * 0.15) * 1.5, 0, 7);
    S.cx.fill();
    S.cx.fillStyle = "#3f8a2f";
    S.cx.beginPath();
    S.cx.ellipse(0, 0, 4.5, 8, 0, 0, 7);
    S.cx.fill();
    S.cx.fillStyle = "#6fbf4a";
    S.cx.beginPath();
    S.cx.ellipse(-1, -1, 3, 6.5, 0, 0, 7);
    S.cx.fill();
    S.cx.fillStyle = "#2a5f20";
    S.cx.fillRect(-1, -5, 1, 1);
    S.cx.fillRect(1, -1, 1, 1);
    S.cx.fillRect(-1, 3, 1, 1);
    S.cx.fillStyle = "rgba(255,255,255,.6)";
    S.cx.fillRect(-2, -5, 1, 4);
    S.cx.restore();
  });
}

function drawTramps(S) {
  S.TRA.forEach((t) => {
    const q = t.sq > 0 ? Math.sin((t.sq / 12) * Math.PI) * 4 : 0,
      x = t.x - 13,
      y = t.y;
    S.cx.fillStyle = "#7ef9ff";
    S.cx.fillRect(x + 2, y - 7 + q, 2, 7 - q);
    S.cx.fillRect(x + 22, y - 7 + q, 2, 7 - q);
    S.cx.fillRect(x + 12, y - 6 + q, 2, 6 - q);
    S.cx.fillStyle = "#1a0b2e";
    S.cx.fillRect(x, y - 9 + q, 26, 3);
    S.cx.fillStyle = S.fr % 20 < 10 ? "#ff4f9a" : "#ffffff";
    S.cx.fillRect(x + 1, y - 10 + q, 24, 2);
  });
}

function drawGround(S) {
  S.F.forEach((f) => {
    if (f.x + f.w < S.cam - 10 || f.x > S.cam + S.VW + 10) return;
    S.cx.fillStyle = f.t === -1 ? "#c77dff" : S.T.ground;
    S.cx.fillRect(f.x, f.y, f.w, f.h);
    S.cx.fillStyle = "rgba(0,0,0,.12)";
    if (f.h > 20)
      for (let x = f.x + 6; x < f.x + f.w - 4; x += 18) S.cx.fillRect(x, f.y + 12 + (((x / 18) | 0) % 2) * 14, 8, 4);
    S.cx.fillStyle = S.T.edge;
    if (f.roof) S.cx.fillRect(f.x, f.y + f.h - 4, f.w, 4);
    else S.cx.fillRect(f.x, f.y, f.w, 4);
    if (f.t === -1 && f.st) {
      S.cx.fillStyle = "rgba(255,255,255,.5)";
      S.cx.fillRect(f.x + (S.fr % 4), f.y, f.w - 3, 2);
    }
  });
}

function drawNitroBottles(S) {
  S.NB.forEach((b) => {
    if (b.got || b.x < S.cam - 20 || b.x > S.cam + S.VW + 20) return;
    const y = b.y + Math.sin(S.fr * 0.1 + b.x) * 2;
    S.cx.fillStyle = `rgba(126,249,255,${0.18 + 0.1 * Math.sin(S.fr * 0.2)})`;
    S.cx.beginPath();
    S.cx.arc(b.x, y, 12, 0, 7);
    S.cx.fill();
    S.cx.fillStyle = "#1a5fd0";
    S.cx.fillRect(b.x - 5, y - 7, 10, 15);
    S.cx.fillStyle = "#4fa8ff";
    S.cx.fillRect(b.x - 4, y - 6, 3, 13);
    S.cx.fillStyle = "#cfd6e0";
    S.cx.fillRect(b.x - 2, y - 11, 4, 4);
    S.cx.fillStyle = "#ff4f2a";
    S.cx.fillRect(b.x - 3, y - 12, 6, 2);
    S.cx.fillStyle = "#ffffff";
    S.cx.font = "bold 7px Nunito, sans-serif";
    S.cx.textAlign = "center";
    S.cx.fillText("N", b.x + 1, y + 4);
    S.cx.textAlign = "left";
  });
}

function drawTrack(S) {
  S.TRK.forEach((s) => {
    S.cx.fillStyle = S.T.ground;
    S.cx.beginPath();
    S.cx.moveTo(s[0][0], 260);
    s.forEach((p) => S.cx.lineTo(p[0], p[1]));
    S.cx.lineTo(s[s.length - 1][0], 260);
    S.cx.closePath();
    S.cx.fill();
    S.cx.strokeStyle = S.T.edge;
    S.cx.lineWidth = 4;
    S.cx.beginPath();
    s.forEach((p, i) => (i ? S.cx.lineTo(p[0], p[1] + 2) : S.cx.moveTo(p[0], p[1] + 2)));
    S.cx.stroke();
    S.cx.strokeStyle = "rgba(255,255,255,.35)";
    S.cx.lineWidth = 1;
    S.cx.setLineDash([8, 10]);
    S.cx.beginPath();
    s.forEach((p, i) => (i ? S.cx.lineTo(p[0], p[1] + 12) : S.cx.moveTo(p[0], p[1] + 12)));
    S.cx.stroke();
    S.cx.setLineDash([]);
    for (let i = 0; i < s.length - 1; i++) {
      const a = s[i],
        b = s[i + 1];
      if (b[1] < a[1] - 10 && b[0] > a[0]) {
        /* Schanze */ S.cx.fillStyle = "#ffd23f";
        for (let k = 0; k < 3; k++) {
          const t = (k + 0.5) / 3,
            x = a[0] + (b[0] - a[0]) * t,
            y = a[1] + (b[1] - a[1]) * t;
          S.cx.beginPath();
          S.cx.moveTo(x - 4, y + 12);
          S.cx.lineTo(x + 2, y + 7);
          S.cx.lineTo(x - 4, y + 2);
          S.cx.fill();
        }
      }
    }
  });
  S.OB.forEach((o) => {
    const y = trackY(S, o.x + 7) ?? FLOOR;
    if (o.kind === "fass") {
      S.cx.fillStyle = "#c0392b";
      S.cx.fillRect(o.x, y - 16, 14, 16);
      S.cx.fillStyle = "#ffd23f";
      S.cx.fillRect(o.x, y - 12, 14, 2);
      S.cx.fillRect(o.x, y - 6, 14, 2);
      S.cx.fillStyle = "#1a0b2e";
      S.cx.font = "bold 7px sans-serif";
      S.cx.fillText("☠", o.x + 3, y - 7);
    } else {
      S.cx.fillStyle = "#ff7a1a";
      S.cx.beginPath();
      S.cx.moveTo(o.x, y);
      S.cx.lineTo(o.x + 7, y - 16);
      S.cx.lineTo(o.x + 14, y);
      S.cx.fill();
      S.cx.fillStyle = "#fff";
      S.cx.fillRect(o.x + 4, y - 9, 6, 3);
    }
  });
  if (S.L.finish) {
    const fy = trackY(S, S.L.finish) ?? FLOOR;
    drawFlag(S, S.L.finish, fy);
  }
}

function drawFlag(S, x, y) {
  S.cx.fillStyle = "#fff";
  S.cx.fillRect(x, y - 60, 3, 60);
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 5; c++) {
      S.cx.fillStyle = (r + c) % 2 ? "#1a0b2e" : "#ffffff";
      S.cx.fillRect(x + 3 + c * 5, y - 60 + r * 5 + Math.sin(S.fr * 0.15 + c) * 1.5, 5, 5);
    }
}

function drawSpikes(S) {
  S.SP.forEach((s) => {
    if (s.h <= 0) return;
    const y0 = S.MODE === "car" ? (trackY(S, s.x + s.w / 2) ?? FLOOR) : s.y;
    S.cx.fillStyle = "#e8e8ff";
    for (let x = s.x; x < s.x + s.w - 1; x += 8) {
      S.cx.beginPath();
      S.cx.moveTo(x, y0);
      S.cx.lineTo(x + 4, y0 - s.h);
      S.cx.lineTo(x + 8, y0);
      S.cx.fill();
    }
    S.cx.fillStyle = "rgba(255,79,154,.6)";
    for (let x = s.x; x < s.x + s.w - 1; x += 8) S.cx.fillRect(x + 3, y0 - s.h, 2, 2);
  });
}

function drawThings(S) {
  if (S.L.water) {
    S.cx.fillStyle = "#1f6fd1";
    S.cx.fillRect(S.cam, FLOOR + 4, S.VW, 40);
    S.cx.fillStyle = "#7ef9ff";
    for (let x = Math.floor(S.cam / 20) * 20 - 20; x < S.cam + S.VW + 20; x += 20) {
      const o = (S.fr * 0.8) % 20;
      S.cx.beginPath();
      S.cx.arc(x + o, FLOOR + 6, 6, Math.PI, 0);
      S.cx.fill();
    }
  }
  /* Bäume */
  S.TRS.forEach((tr) => {
    const x = tr.x;
    S.cx.fillStyle = "#6b3e1f";
    S.cx.fillRect(x - 6, 130, 12, 70);
    S.cx.fillRect(x - 14, 150, 10, 4);
    S.cx.fillStyle = "#2e8b3d";
    S.cx.beginPath();
    S.cx.arc(x, 118, 34, 0, 7);
    S.cx.arc(x - 22, 128, 20, 0, 7);
    S.cx.arc(x + 22, 128, 20, 0, 7);
    S.cx.fill();
    S.cx.fillStyle = "#3fae4f";
    S.cx.beginPath();
    S.cx.arc(x - 8, 108, 18, 0, 7);
    S.cx.fill();
    tr.apples.forEach((a) => {
      if (a.st === 4 || a.st === 5) return;
      S.cx.fillStyle = a.st === 1 ? (S.fr % 6 < 3 ? "#ff6a6a" : "#e8323c") : "#e8323c";
      S.cx.beginPath();
      S.cx.arc(a.x, a.y, 5, 0, 7);
      S.cx.fill();
      S.cx.fillStyle = "#ffb0b0";
      S.cx.fillRect(a.x - 3, a.y - 3, 2, 2);
      S.cx.fillStyle = "#4a2a10";
      S.cx.fillRect(a.x - 0.5, a.y - 8, 1, 3);
      if (a.st === 2 && S.L.shadows !== false) {
        S.cx.fillStyle = "rgba(0,0,0,.3)";
        const s = Math.max(2, 7 - (FLOOR - a.y) / 20);
        S.cx.beginPath();
        S.cx.ellipse(a.x, FLOOR + 1, s, 2, 0, 0, 7);
        S.cx.fill();
      }
    });
  });
  S.SW.forEach((w) => {
    S.cx.save();
    S.cx.translate(w.x, w.y);
    if (w.kind === "fish") {
      const up = Math.cos((S.fr * 2 * Math.PI) / w.per + w.ph) < 0;
      S.cx.scale(1, up ? 1 : -1);
      S.cx.fillStyle = "#ff9a3c";
      S.cx.beginPath();
      S.cx.ellipse(0, 0, 7, w.r, 0, 0, 7);
      S.cx.fill();
      S.cx.beginPath();
      S.cx.moveTo(-6, w.r - 2);
      S.cx.lineTo(0, w.r - 6);
      S.cx.lineTo(6, w.r - 2);
      S.cx.lineTo(0, w.r + 6);
      S.cx.fill();
      S.cx.fillStyle = "#fff";
      S.cx.fillRect(-4, -5, 3, 3);
      S.cx.fillRect(1, -5, 3, 3);
      S.cx.fillStyle = "#1a0b2e";
      S.cx.fillRect(-3, -4, 1, 2);
      S.cx.fillRect(2, -4, 1, 2);
    } else {
      S.cx.rotate(S.fr * 0.25);
      S.cx.fillStyle = "#cfd6e6";
      S.cx.beginPath();
      for (let k = 0; k < 16; k++) {
        const a = (k * Math.PI) / 8,
          rr = k % 2 ? w.r - 3 : w.r + 1;
        S.cx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      S.cx.fill();
      S.cx.fillStyle = "#6b6f80";
      S.cx.beginPath();
      S.cx.arc(0, 0, w.r * 0.35, 0, 7);
      S.cx.fill();
      S.cx.fillStyle = "#ff4f2a";
      S.cx.fillRect(-1, -w.r * 0.35, 2, 3);
    }
    S.cx.restore();
  });
  S.BD.forEach((b) => {
    S.cx.fillStyle = "#ffd23f";
    S.cx.beginPath();
    S.cx.ellipse(b.x + b.w / 2, b.y + 4, b.w / 2, 4, 0, 0, 7);
    S.cx.fill();
    S.cx.fillStyle = "#ff4f9a";
    S.cx.fillRect(b.x + 6, b.y + 3, b.w - 12, 2);
    if (b.go && b.x < b.x2) {
      S.cx.fillStyle = "#fff";
      S.cx.fillRect(b.x - 6 - (S.fr % 4), b.y + 4, 4, 2);
    }
  });
  S.TK.forEach((t) => drawTank(S, t.x, t.y, t.w, t.face, 0, S.fr));
  S.MP.forEach((m) => {
    if (m.gone) {
      if (m.gone > 60 && m.crumble) {
        S.cx.fillStyle = "#e8323c";
        for (let k = 0; k < 6; k++)
          S.cx.fillRect(
            m.x + 12 + Math.cos(k) * (80 - m.gone) * 0.8,
            m.y + 6 + Math.sin(k * 2) * (80 - m.gone) * 0.5,
            4,
            4,
          );
      }
      return;
    }
    if (!m.crumble) {
      S.cx.fillStyle = "#c77dff";
      S.cx.fillRect(m.x, m.y, m.w, m.h);
      S.cx.fillStyle = S.T.edge;
      S.cx.fillRect(m.x, m.y, m.w, 3);
      S.cx.fillStyle = "rgba(0,0,0,.2)";
      S.cx.fillRect(m.x + 2, m.y + m.h - 2, m.w - 4, 2);
      return;
    }
    const sq = m.st > 22 ? 1 + (m.st - 22) / 20 : 1;
    S.cx.fillStyle = "#e8323c";
    S.cx.beginPath();
    S.cx.ellipse(m.x + m.w / 2, m.y + 9, (m.w / 2) * sq, 11 / sq, 0, 0, 7);
    S.cx.fill();
    S.cx.fillStyle = "#ff8a8a";
    S.cx.fillRect(m.x + 5, m.y + 4, 4, 3);
    S.cx.fillStyle = "#2e8b3d";
    S.cx.beginPath();
    S.cx.moveTo(m.x + m.w / 2 - 8, m.y);
    S.cx.lineTo(m.x + m.w / 2, m.y + 5);
    S.cx.lineTo(m.x + m.w / 2 + 8, m.y);
    S.cx.lineTo(m.x + m.w / 2, m.y - 3);
    S.cx.fill();
    S.cx.fillStyle = "#1a0b2e";
    S.cx.fillRect(m.x + 7, m.y + 9, 2, 3);
    S.cx.fillRect(m.x + m.w - 9, m.y + 9, 2, 3);
  });
  S.FL.forEach((f) => {
    const st = flameState(S, f),
      y0 = S.MODE === "car" ? (trackY(S, f.x + 8) ?? FLOOR) : f.y;
    if (f.dir === "up") {
      S.cx.fillStyle = st === 1 ? "#ff4f2a" : "#5a5a7a";
      S.cx.fillRect(f.x, y0 - 6, 16, 6);
      if (st === 1) {
        S.cx.fillStyle = "rgba(255,79,42,.35)";
        S.cx.fillRect(f.x - 2, y0 - 10, 20, 4);
      }
    } else if (f.dir === "down") {
      S.cx.fillStyle = st === 1 ? "#ff4f2a" : "#5a5a7a";
      S.cx.fillRect(f.x, y0 - 6, 16, 6);
    } else {
      S.cx.fillStyle = "#5a5a7a";
      S.cx.fillRect(f.x, y0 - 30, 14, 30);
      S.cx.fillStyle = st === 1 ? "#ff4f2a" : "#3a3a5a";
      S.cx.fillRect(f.x - 4, y0 - 21, 6, 10);
    }
    if (st !== 2) return;
    const b = f.dir === "up" ? { x: f.x, y: y0 - f.len, w: 16, h: f.len } : flameBox(f);
    for (let k = 0; k < 16; k++) {
      const r = Math.random();
      S.cx.fillStyle = ["#ffd23f", "#ff9a3c", "#ff4f2a", "#fff3b0"][k % 4];
      if (f.dir === "up") {
        const yy = y0 - 6 - r * b.h,
          ww = 16 * (1 - r * 0.6);
        S.cx.fillRect(f.x + 8 - ww / 2 + (Math.random() - 0.5) * 4, yy, ww, 6);
      } else if (f.dir === "down") {
        const yy = y0 + r * b.h,
          ww = 16 * (1 - r * 0.6);
        S.cx.fillRect(f.x + 8 - ww / 2 + (Math.random() - 0.5) * 4, yy, ww, 6);
      } else {
        const xx = f.x - 4 - r * b.w,
          hh = 12 * (1 - r * 0.5);
        S.cx.fillRect(xx, y0 - 16 - hh / 2 + (Math.random() - 0.5) * 3, 7, hh);
      }
    }
    if (S.fr % 2 === 0)
      S.PT.push({
        x: b.x + Math.random() * b.w,
        y: b.y + Math.random() * 8,
        vx: 0,
        vy: -1,
        g: -0.02,
        life: 16,
        max: 16,
        c: "rgba(255,200,80,.7)",
        s: 2,
      });
  });
  S.TH.forEach((t) => drawWilli(S, t.x, t.y, t.arm, 1));
  S.FO.forEach((o) => {
    if (o.dead > 20) return;
    const y = o.kind === "biene" ? o.yy : o.y - o.h;
    drawFoe(S, o, y);
  });
  (S.L.rspikes || []).forEach(([a, b]) => {
    S.cx.fillStyle = "#e8e8ff";
    for (let x = a; x < b - 1; x += 8) {
      S.cx.beginPath();
      S.cx.moveTo(x, 40);
      S.cx.lineTo(x + 4, 50);
      S.cx.lineTo(x + 8, 40);
      S.cx.fill();
    }
  });
  const pad = (a, b, up) => {
    S.cx.fillStyle = (up ? S.gs > 0 : S.gs < 0) ? "#7ef9ff" : "#3a6a7a";
    const y = up ? FLOOR : 40;
    S.cx.fillRect(a, up ? y - 3 : y, b - a, 3);
    S.cx.beginPath();
    if (up) {
      S.cx.moveTo(a + 2, y - 6);
      S.cx.lineTo((a + b) / 2, y - 16 - Math.sin(S.fr * 0.15) * 2);
      S.cx.lineTo(b - 2, y - 6);
    } else {
      S.cx.moveTo(a + 2, y + 6);
      S.cx.lineTo((a + b) / 2, y + 16 + Math.sin(S.fr * 0.15) * 2);
      S.cx.lineTo(b - 2, y + 6);
    }
    S.cx.fill();
  };
  if (S.L.gpad) pad(S.L.gpad[0], S.L.gpad[1], 1);
  (S.L.gpads || []).forEach(([a, b]) => pad(a, b, 1));
  (S.L.rpads || []).forEach(([a, b]) => pad(a, b, 0));
  if (S.L.ceil) {
    S.cx.fillStyle = "#3a2a5a";
    S.cx.fillRect(S.cam, 0, S.VW, S.L.ceil - 14);
    S.cx.fillStyle = "#e8e8ff";
    for (let x = Math.floor(S.cam / 10) * 10; x < S.cam + S.VW; x += 10) {
      S.cx.beginPath();
      S.cx.moveTo(x, S.L.ceil - 14);
      S.cx.lineTo(x + 5, S.L.ceil - 2);
      S.cx.lineTo(x + 10, S.L.ceil - 14);
      S.cx.fill();
    }
  }
  S.CR.forEach((c) => {
    S.cx.fillStyle = "#7ef9ff";
    S.cx.fillRect(c.x, c.y, c.w, c.h);
    S.cx.fillStyle = "#1a0b2e";
    S.cx.fillRect(c.x + 8, c.y + 8, 6, 4);
    S.cx.fillRect(c.x + c.w - 14, c.y + 8, 6, 4);
    S.cx.fillRect(c.x + 10, c.y + 17, c.w - 20, 3);
  });
  S.CPS.forEach((c) => {
    S.cx.fillStyle = "#cfd6e6";
    S.cx.fillRect(c.x, c.y - 40, 2, 40);
    S.cx.fillStyle = c.on ? "#7fd66b" : "#ff4f9a";
    S.cx.beginPath();
    S.cx.moveTo(c.x + 2, c.y - 40);
    S.cx.lineTo(c.x + 18 + Math.sin(S.fr * 0.2) * 2, c.y - 34);
    S.cx.lineTo(c.x + 2, c.y - 28);
    S.cx.fill();
    if (c.on) {
      S.cx.fillStyle = "#fff";
      S.cx.font = "bold 7px sans-serif";
      S.cx.fillText("✓", c.x + 4, c.y - 31);
    }
  });
  /* Teppich-Welt */
  if (S.MODE === "fly") {
    S.cx.fillStyle = S.L.seaColor || "#1f6fd1";
    S.cx.fillRect(S.cam, S.L.sea || 216, S.VW, 40);
    S.cx.fillStyle = "#7ef9ff";
    for (let x = Math.floor(S.cam / 24) * 24 - 24; x < S.cam + S.VW + 24; x += 24) {
      const o = (S.fr * 0.6) % 24;
      S.cx.beginPath();
      S.cx.arc(x + o, (S.L.sea || 216) + 2, 7, Math.PI, 0);
      S.cx.fill();
    }
    if (S.BS && S.BS.hp <= 0) {
      const sy = (S.L.sea || 216) - 6;
      S.cx.fillStyle = "#4fae5a";
      S.cx.fillRect(S.cam, sy, S.VW, 46);
      S.cx.fillStyle = "#ffd23f";
      S.cx.fillRect(S.cam, sy, S.VW, 3);
    } /* Boss besiegt: Wasser wird zu festem Boden */
    S.TW.forEach((t) => {
      if (t.x + t.w < S.cam - 10 || t.x > S.cam + S.VW + 10) return;
      S.cx.fillStyle = S.T.ground;
      if (t.hang) {
        S.cx.fillRect(t.x, 0, t.w, t.top);
        S.cx.fillStyle = S.T.edge;
        S.cx.fillRect(t.x, t.top - 4, t.w, 4);
        S.cx.fillStyle = "#e8e8ff";
        for (let x = t.x; x < t.x + t.w - 1; x += 8) {
          S.cx.beginPath();
          S.cx.moveTo(x, t.top);
          S.cx.lineTo(x + 4, t.top + 7);
          S.cx.lineTo(x + 8, t.top);
          S.cx.fill();
        }
      } else {
        S.cx.fillRect(t.x, t.top, t.w, VH - t.top);
        S.cx.fillStyle = S.T.edge;
        S.cx.fillRect(t.x - 3, t.top, t.w + 6, 5);
        S.cx.fillStyle = "rgba(0,0,0,.2)";
        for (let y = t.top + 12; y < VH; y += 14) S.cx.fillRect(t.x + 4, y, t.w - 8, 4);
      }
    });
    S.BI.forEach((b) => {
      if (!b.act || b.dead) return;
      drawBird(S, b);
    });
    if (!S.BS) {
      drawFlag(S, S.W - 40, S.L.sea || 216);
    }
  }
}

function drawBird(S, b) {
  const flap = Math.sin(S.fr * 0.4 + b.ph) > 0,
    warn = b.kind === "d" && b.st === 1;
  S.cx.save();
  S.cx.translate(b.x, b.y);
  if (b.kind === "d" && b.st === 2) S.cx.rotate(Math.atan2(b.vy, b.vx) + Math.PI);
  S.cx.fillStyle = warn
    ? S.fr % 4 < 2
      ? "#ff4f2a"
      : "#ffd23f"
    : b.kind === "d"
      ? "#3a2a5a"
      : b.kind === "s"
        ? "#ff4f9a"
        : b.kind === "h"
          ? "#7a5a3a"
          : "#e8e8ff";
  S.cx.beginPath();
  S.cx.ellipse(0, 0, 9, 5, 0, 0, 7);
  S.cx.fill();
  S.cx.beginPath();
  S.cx.moveTo(-2, -1);
  S.cx.lineTo(4, flap ? -10 : 6);
  S.cx.lineTo(7, -1);
  S.cx.fill();
  S.cx.fillStyle = "#ffd23f";
  S.cx.beginPath();
  S.cx.moveTo(-9, -1);
  S.cx.lineTo(-14, 1);
  S.cx.lineTo(-9, 2);
  S.cx.fill();
  S.cx.fillStyle = "#fff";
  S.cx.fillRect(-7, -3, 3, 3);
  S.cx.fillStyle = "#1a0b2e";
  S.cx.fillRect(-7, -2, 1.5, 2);
  if (b.kind === "d") {
    S.cx.fillStyle = "#1a0b2e";
    S.cx.fillRect(-8, -5, 5, 1.5);
  }
  S.cx.restore();
}

function drawFoe(S, o, y) {
  const x = o.x,
    sq = o.dead ? Math.max(0.15, 1 - o.dead / 10) : 1;
  S.cx.save();
  S.cx.translate(x + o.w / 2, y + o.h);
  S.cx.scale(o.dead ? 1 + o.dead / 20 : 1, sq);
  S.cx.translate(-x - o.w / 2, -y - o.h);
  if (o.kind === "zwiebel" || o.kind === "knoblauch") {
    const kn = o.kind === "knoblauch",
      w = Math.sin(S.fr * 0.3 + o.ph) * 1.5;
    S.cx.fillStyle = kn ? "#f7f1e3" : "#e9d7ff";
    S.cx.beginPath();
    S.cx.ellipse(x + 9, y + 11, 9, 8, 0, 0, 7);
    S.cx.fill();
    S.cx.fillStyle = kn ? "#e6d6b4" : "#c77dff";
    S.cx.beginPath();
    S.cx.moveTo(x + 4, y + 5);
    S.cx.quadraticCurveTo(x + 9, y - 6, x + 14, y + 5);
    S.cx.fill();
    S.cx.fillStyle = kn ? "#cfe3a0" : "#7fd66b";
    S.cx.fillRect(x + 8, y - 6, 2, 6);
    if (kn) {
      S.cx.strokeStyle = "rgba(170,140,100,.55)";
      S.cx.beginPath();
      S.cx.moveTo(x + 4, y + 6);
      S.cx.quadraticCurveTo(x + 2, y + 14, x + 6, y + 18);
      S.cx.moveTo(x + 14, y + 6);
      S.cx.quadraticCurveTo(x + 16, y + 14, x + 12, y + 18);
      S.cx.stroke();
    }
    S.cx.strokeStyle = kn ? "rgba(170,140,100,.6)" : "rgba(160,100,220,.6)";
    S.cx.beginPath();
    S.cx.moveTo(x + 9, y + 3);
    S.cx.lineTo(x + 9, y + 18);
    S.cx.stroke();
    S.cx.fillStyle = "#fff";
    S.cx.fillRect(x + (o.dir < 0 ? 3 : 8), y + 8, 4, 4);
    S.cx.fillRect(x + (o.dir < 0 ? 9 : 13), y + 8, 3, 4);
    S.cx.fillStyle = "#1a0b2e";
    S.cx.fillRect(x + (o.dir < 0 ? 3 : 10), y + 9, 2, 3);
    S.cx.fillRect(x + (o.dir < 0 ? 9 : 14), y + 9, 2, 3);
    S.cx.fillStyle = "#7ef9ff";
    S.cx.fillRect(x + (o.dir < 0 ? 4 : 11), y + 13 + (S.fr % 20) / 5, 1, 2);
    S.cx.fillStyle = "#8a5a2a";
    S.cx.fillRect(x + 4 + w, y + 18, 3, 2);
    S.cx.fillRect(x + 11 - w, y + 18, 3, 2);
  } else if (o.kind === "igel") {
    S.cx.fillStyle = "#5a3a2a";
    S.cx.beginPath();
    for (let k = 0; k <= 8; k++) {
      const a = Math.PI + (k * Math.PI) / 8,
        r = k % 2 ? 6 : 12;
      S.cx.lineTo(x + 9 + Math.cos(a) * r, y + 16 + Math.sin(a) * r);
    }
    S.cx.fill();
    S.cx.fillStyle = "#e8e8ff";
    for (let k = 1; k < 8; k += 2) {
      const a = Math.PI + (k * Math.PI) / 8;
      S.cx.fillRect(x + 9 + Math.cos(a) * 11 - 1, y + 16 + Math.sin(a) * 11 - 1, 2, 2);
    }
    S.cx.fillStyle = "#d9a070";
    S.cx.beginPath();
    S.cx.ellipse(x + (o.dir < 0 ? 3 : 15), y + 14, 5, 4, 0, 0, 7);
    S.cx.fill();
    S.cx.fillStyle = "#1a0b2e";
    S.cx.fillRect(x + (o.dir < 0 ? 0 : 17), y + 13, 2, 2);
    S.cx.fillRect(x + (o.dir < 0 ? 3 : 14), y + 11, 2, 2);
  } else if (o.kind === "tomatino") {
    const b = Math.abs(Math.sin(S.fr * 0.25 + o.ph)) * 2; /* kleine laufende Tomate */
    S.cx.fillStyle = "#e8323c";
    S.cx.beginPath();
    S.cx.ellipse(x + 7, y + 8 - b, 7, 6, 0, 0, 7);
    S.cx.fill();
    S.cx.fillStyle = "#ff8a8a";
    S.cx.fillRect(x + 3, y + 4 - b, 3, 2);
    S.cx.fillStyle = "#3fae4f";
    S.cx.fillRect(x + 5, y + 1 - b, 5, 2);
    S.cx.fillRect(x + 7, y - 1 - b, 1, 2);
    S.cx.fillStyle = "#fff";
    S.cx.fillRect(x + (o.dir < 0 ? 2 : 7), y + 6 - b, 3, 3);
    S.cx.fillStyle = "#1a0b2e";
    S.cx.fillRect(x + (o.dir < 0 ? 2 : 8), y + 7 - b, 2, 2);
    S.cx.fillStyle = "#8a1a1a";
    S.cx.fillRect(x + 2 + (S.fr % 10 < 5 ? 0 : 2), y + 13, 3, 1);
    S.cx.fillRect(x + 8 + (S.fr % 10 < 5 ? 2 : 0), y + 13, 3, 1);
  } else if (o.kind === "biene") {
    S.cx.fillStyle = "#ffd23f";
    S.cx.beginPath();
    S.cx.ellipse(x + 8, y + 8, 8, 6, 0, 0, 7);
    S.cx.fill();
    S.cx.fillStyle = "#1a0b2e";
    S.cx.fillRect(x + 6, y + 2, 2, 12);
    S.cx.fillRect(x + 10, y + 2, 2, 12);
    S.cx.fillStyle = "rgba(255,255,255,.7)";
    S.cx.beginPath();
    S.cx.ellipse(x + 6, y + (S.fr % 4 < 2 ? 0 : 2), 4, 3, 0, 0, 7);
    S.cx.ellipse(x + 11, y + (S.fr % 4 < 2 ? 0 : 2), 4, 3, 0, 0, 7);
    S.cx.fill();
    S.cx.fillStyle = "#1a0b2e";
    S.cx.fillRect(x + (o.dir < 0 ? 1 : 13), y + 6, 2, 2);
    S.cx.beginPath();
    S.cx.moveTo(x + (o.dir < 0 ? 16 : 0), y + 8);
    S.cx.lineTo(x + (o.dir < 0 ? 20 : -4), y + 9);
    S.cx.lineTo(x + (o.dir < 0 ? 16 : 0), y + 10);
    S.cx.fill();
  }
  S.cx.restore();
}

function drawProj(S) {
  S.PR.forEach((p) => {
    if (p.warn > 0) {
      const gy = S.MODE === "fly" ? S.L.sea || 216 : FLOOR;
      S.cx.fillStyle = `rgba(255,79,42,${0.25 + 0.35 * (S.fr % 8 < 4)})`;
      S.cx.beginPath();
      S.cx.ellipse(p.x + p.w / 2, gy + 1, 11 - p.warn * 0.1, 3, 0, 0, 7);
      S.cx.fill();
      S.cx.fillStyle = "#ffd23f";
      S.cx.font = "bold 12px sans-serif";
      S.cx.textAlign = "center";
      S.cx.fillText("!", p.x + p.w / 2, gy - 6);
      return;
    }
    S.cx.save();
    S.cx.translate(p.x + (p.cent ? 0 : 0), p.y);
    switch (p.kind) {
      case "wurst":
        S.cx.rotate(p.rot);
        S.cx.fillStyle = "#a0522d";
        S.cx.beginPath();
        S.cx.ellipse(0, 0, 8, 3.5, 0, 0, 7);
        S.cx.fill();
        S.cx.fillStyle = "#d9824a";
        S.cx.fillRect(-5, -2, 7, 1);
        break;
      case "doener": {
        const fl = p.vx > 0;
        if (fl) {
          S.cx.translate(p.w, 0);
          S.cx.scale(-1, 1);
        } /* Rollo-Döner: Fladen gerollt, Alufolie hinten, Füllung vorne */
        S.cx.fillStyle = "#e8c27a";
        S.cx.fillRect(2, 0, p.w - 4, p.h);
        S.cx.fillStyle = "#c9964a";
        S.cx.fillRect(4, 1, 2, p.h - 2);
        S.cx.fillRect(8, 1, 2, p.h - 2);
        S.cx.fillStyle = "#cfd6e0";
        S.cx.fillRect(p.w - 5, 0, 5, p.h);
        S.cx.fillStyle = "#ffffff";
        S.cx.fillRect(p.w - 4, 1, 1, p.h - 2);
        S.cx.fillStyle = "#7fd66b";
        S.cx.fillRect(0, 1, 3, 2);
        S.cx.fillStyle = "#e8323c";
        S.cx.fillRect(0, 3, 3, 2);
        S.cx.fillStyle = "#8a4a2a";
        S.cx.fillRect(0, 5, 3, 2);
        S.cx.fillStyle = "rgba(255,255,255,.35)";
        S.cx.fillRect(p.w + 2, 2, 6, 2);
        break;
      }
      case "kugel":
        S.cx.fillStyle = "#ffd23f";
        S.cx.fillRect(0, 0, p.w, p.h);
        S.cx.fillStyle = "#ff4f2a";
        S.cx.fillRect(p.vx < 0 ? p.w : -4, 1, 4, p.h - 2);
        S.cx.fillStyle = "rgba(255,255,255,.4)";
        S.cx.fillRect(p.vx < 0 ? p.w + 4 : -10, 2, 6, 2);
        break;
      case "shock":
        S.cx.fillStyle = "#ffd23f";
        S.cx.beginPath();
        S.cx.moveTo(0, 12);
        S.cx.lineTo(6, 0);
        S.cx.lineTo(12, 12);
        S.cx.fill();
        S.cx.fillStyle = "rgba(255,210,63,.4)";
        S.cx.fillRect(p.vx < 0 ? 12 : -8, 8, 8, 4);
        break;
      case "tomate":
      case "apfel":
        S.cx.translate(p.w / 2, p.h / 2);
        S.cx.rotate(p.rot);
        S.cx.fillStyle = p.kind === "apfel" ? "#7fd66b" : "#e8323c";
        S.cx.beginPath();
        S.cx.arc(0, 0, 6, 0, 7);
        S.cx.fill();
        S.cx.fillStyle = "#2e8b3d";
        S.cx.fillRect(-3, -7, 6, 2);
        S.cx.fillStyle = "rgba(255,255,255,.5)";
        S.cx.fillRect(-3, -3, 2, 2);
        break;
      case "banane":
        S.cx.translate(p.w / 2, p.h / 2);
        S.cx.rotate(p.rot);
        S.cx.strokeStyle = "#ffd23f";
        S.cx.lineWidth = 4;
        S.cx.beginPath();
        S.cx.arc(0, -4, 7, 0.3, Math.PI - 0.3);
        S.cx.stroke();
        break;
      case "loeffel":
        S.cx.rotate(p.rot);
        S.cx.fillStyle = "#c8894a";
        S.cx.fillRect(-8, -1.5, 11, 3);
        S.cx.beginPath();
        S.cx.ellipse(5, 0, 4, 3, 0, 0, 7);
        S.cx.fill();
        break;
      case "nudelholz":
        S.cx.rotate(p.rot);
        S.cx.fillStyle = "#e0b070";
        S.cx.fillRect(-6, -3, 12, 6);
        S.cx.fillStyle = "#8a5a2a";
        S.cx.fillRect(-10, -1.5, 4, 3);
        S.cx.fillRect(6, -1.5, 4, 3);
        break;
      case "rolle":
        S.cx.translate(p.w / 2, p.h / 2);
        S.cx.fillStyle = "#e0b070";
        S.cx.fillRect(-9, -5, 18, 10);
        S.cx.fillStyle = "#8a5a2a";
        S.cx.fillRect(-14, -2, 5, 4);
        S.cx.fillRect(9, -2, 5, 4);
        S.cx.fillStyle = "rgba(0,0,0,.2)";
        const o = (p.rot * 4) % 6;
        S.cx.fillRect(-9 + ((o + 6) % 6), -5, 2, 10);
        S.cx.fillRect(-9 + ((o + 12) % 18), -5, 2, 10);
        break;
      case "topf":
        S.cx.fillStyle = "#9aa3b8";
        S.cx.fillRect(0, 3, p.w, p.h - 3);
        S.cx.fillStyle = "#cfd6e6";
        S.cx.fillRect(-2, 2, p.w + 4, 3);
        S.cx.fillRect(-5, 5, 4, 2);
        S.cx.fillRect(p.w + 1, 5, 4, 2);
        S.cx.fillStyle = "#6b6f80";
        S.cx.fillRect(2, p.h - 3, p.w - 4, 2);
        break;
      case "pfanne":
        S.cx.translate(p.w / 2, p.h / 2);
        S.cx.rotate(p.rot);
        S.cx.fillStyle = "#3a3a4a";
        S.cx.beginPath();
        S.cx.ellipse(0, 0, 8, 6, 0, 0, 7);
        S.cx.fill();
        S.cx.fillStyle = "#6b6f80";
        S.cx.beginPath();
        S.cx.ellipse(0, 0, 6, 4, 0, 0, 7);
        S.cx.fill();
        S.cx.fillStyle = "#1a0b2e";
        S.cx.fillRect(7, -1.5, 10, 3);
        break;
      case "brett":
        S.cx.fillStyle = "#c8894a";
        S.cx.fillRect(0, 0, p.w, p.h);
        S.cx.fillStyle = "#a0683a";
        S.cx.fillRect(2, 2, p.w - 8, 1);
        S.cx.fillStyle = "#1a0b2e";
        S.cx.beginPath();
        S.cx.arc(p.vx < 0 ? 4 : p.w - 4, p.h / 2, 1.5, 0, 7);
        S.cx.fill();
        S.cx.fillStyle = "rgba(255,255,255,.3)";
        S.cx.fillRect(p.vx < 0 ? p.w + 2 : -10, 2, 8, 2);
        break;
      case "feder":
        S.cx.rotate(p.rot);
        S.cx.fillStyle = "#3a2a5a";
        S.cx.beginPath();
        S.cx.ellipse(0, 0, 7, 2.5, 0, 0, 7);
        S.cx.fill();
        S.cx.fillStyle = "#e8e8ff";
        S.cx.fillRect(-7, -0.5, 14, 1);
        break;
      case "becher":
        S.cx.translate(p.w / 2, p.h / 2);
        S.cx.rotate(p.rot);
        S.cx.fillStyle = "#b69cff";
        S.cx.beginPath();
        S.cx.moveTo(-5, -6);
        S.cx.lineTo(5, -6);
        S.cx.lineTo(4, 7);
        S.cx.lineTo(-4, 7);
        S.cx.fill();
        S.cx.fillStyle = "#e8e8f0";
        S.cx.fillRect(-5, -8, 10, 3);
        S.cx.fillStyle = "#ff4f9a";
        S.cx.fillRect(1, -12, 2, 5);
        S.cx.strokeStyle = "#b69cff";
        S.cx.lineWidth = 2;
        S.cx.beginPath();
        S.cx.arc(6, 0, 3, -1.4, 1.4);
        S.cx.stroke();
        break;
      case "lasso": {
        S.cx.translate(p.w / 2, p.h / 2);
        S.cx.fillStyle = "#ff4f9a";
        S.cx.fillRect(-8, -4, 16, 10);
        S.cx.fillStyle = "#ffd23f";
        S.cx.fillRect(-2, -1, 4, 3);
        S.cx.strokeStyle = "#c0397b";
        S.cx.lineWidth = 1.5;
        S.cx.beginPath();
        S.cx.arc(0, -4, 5, Math.PI, 0);
        S.cx.stroke();
        S.cx.strokeStyle = "#ffd23f";
        S.cx.beginPath();
        const sw = Math.sin(p.rot * 2) * 6;
        S.cx.moveTo(p.vx < 0 ? 8 : -8, 0);
        S.cx.quadraticCurveTo(p.vx < 0 ? 16 : -16, -10 + sw, p.vx < 0 ? 24 : -24, 2);
        S.cx.stroke();
        break;
      }
      case "lippenstift":
        S.cx.fillStyle = "#ffd23f";
        S.cx.fillRect(5, 4, 8, 10);
        S.cx.fillStyle = "#e8323c";
        S.cx.beginPath();
        S.cx.moveTo(6, 4);
        S.cx.lineTo(12, 4);
        S.cx.lineTo(12, 0);
        S.cx.lineTo(7, -2);
        S.cx.fill();
        break;
      case "puder":
        S.cx.fillStyle = "#ff9ac8";
        S.cx.beginPath();
        S.cx.ellipse(9, 8, 9, 5, 0, 0, 7);
        S.cx.fill();
        S.cx.fillStyle = "#ffd23f";
        S.cx.fillRect(1, 7, 16, 2);
        S.cx.fillStyle = "rgba(255,230,240,.6)";
        S.cx.beginPath();
        S.cx.arc(9 + Math.sin(S.fr * 0.3) * 3, 0, 4, 0, 7);
        S.cx.fill();
        break;
      case "parfum":
        S.cx.fillStyle = "rgba(191,239,255,.85)";
        S.cx.fillRect(3, 4, 12, 10);
        S.cx.fillStyle = "#b46cff";
        S.cx.fillRect(6, 0, 6, 4);
        S.cx.fillStyle = "#ff4f9a";
        S.cx.fillRect(5, 8, 8, 4);
        break;
      case "tasche":
        S.cx.translate(p.w / 2, p.h / 2);
        S.cx.rotate(p.rot);
        S.cx.fillStyle = "#c0397b";
        S.cx.fillRect(-8, -3, 16, 10);
        S.cx.strokeStyle = "#ffd23f";
        S.cx.lineWidth = 1.5;
        S.cx.beginPath();
        S.cx.arc(0, -3, 5, Math.PI, 0);
        S.cx.stroke();
        S.cx.fillStyle = "#ffd23f";
        S.cx.fillRect(-2, 0, 4, 3);
        break;
      case "herz":
        S.cx.fillStyle = "#ff4f9a";
        S.cx.beginPath();
        S.cx.moveTo(6, 12);
        S.cx.bezierCurveTo(-4, 4, 0, -2, 6, 3);
        S.cx.bezierCurveTo(12, -2, 16, 4, 6, 12);
        S.cx.fill();
        S.cx.fillStyle = "rgba(255,79,154,.4)";
        S.cx.fillRect(p.vx < 0 ? 12 : -8, 6, 8, 3);
        break;
      case "funke":
        S.cx.fillStyle = S.fr % 4 < 2 ? "#ffd23f" : "#ffffff";
        S.cx.beginPath();
        S.cx.arc(4, 4, 4, 0, 7);
        S.cx.fill();
        break;
      default:
        S.cx.fillStyle = "#fff";
        S.cx.fillRect(0, 0, p.w, p.h);
    }
    S.cx.restore();
  });
}

/* Hinweisschilder (Anleitung): [x, "Text"] – Holzschild auf einem Pfosten */
function drawSigns(S) {
  (S.L.signs || []).forEach(([x, t]) => {
    if (x < S.cam - 120 || x > S.cam + S.VW + 40) return;
    S.cx.save();
    S.cx.font = "bold 8px Nunito, sans-serif";
    const w = Math.max(40, S.cx.measureText(t).width + 10),
      y = FLOOR - 46;
    S.cx.fillStyle = "#6b3e1f";
    S.cx.fillRect(x - 2, y + 14, 4, 32);
    S.cx.fillStyle = "#c98a4b";
    S.cx.fillRect(x - w / 2, y, w, 16);
    S.cx.fillStyle = "#8a5a2b";
    S.cx.fillRect(x - w / 2, y + 14, w, 2);
    S.cx.fillStyle = "#2a1650";
    S.cx.textAlign = "center";
    S.cx.fillText(t, x, y + 11);
    S.cx.restore();
  });
}

function drawDoor(S) {
  if (!S.D || S.MODE === "car") return;
  if (S.BS && (S.BS.hp > 0 || S.BS.dead)) return;
  const glow = 0.4 + 0.3 * Math.sin(S.fr * 0.1);
  S.cx.fillStyle = `rgba(255,210,63,${glow * 0.4})`;
  S.cx.fillRect(S.D.x - 4, S.D.y - 32, 28, 32);
  S.cx.fillStyle = "#ffd23f";
  S.cx.fillRect(S.D.x, S.D.y - 28, 20, 28);
  S.cx.fillStyle = "#1a0b2e";
  S.cx.fillRect(S.D.x + 3, S.D.y - 25, 14, 25);
  S.cx.fillStyle = "#ffd23f";
  S.cx.fillRect(S.D.x + 13, S.D.y - 13, 2, 2);
  if (S.fin) {
    S.cx.fillStyle = "#7fd66b";
    S.cx.fillRect(S.D.x + 3, S.D.y - 25, 14, 25);
  }
}

/* Gurke, 16 x 24 */
function gurke(S, x, y, f, o) {
  o = o || {};
  if (S.CAPE) drawCape(S.cx, x, y, f, S.CAPE, S.fr, o.v == null ? 1 : o.v);
  const r = (c, a, b, w, h) => {
    S.cx.fillStyle = c;
    S.cx.fillRect(f > 0 ? x + a : x + 16 - a - w, y + b, w, h);
  };
  r("#2e8b3d", 5, 0, 6, 1);
  r("#2e8b3d", 4, 1, 8, 2);
  r("#3fae4f", 3, 3, 10, 17);
  r("#2e8b3d", 4, 20, 8, 1);
  r("#7fd66b", 5, 4, 2, 14);
  r("#1f6b2c", 11, 6, 1, 1);
  r("#1f6b2c", 4, 11, 1, 1);
  r("#1f6b2c", 11, 14, 1, 1);
  r("#1f6b2c", 6, 17, 1, 1);
  if (o.dead) {
    r("#1a0b2e", 7, 6, 3, 1);
    r("#1a0b2e", 8, 5, 1, 3);
    r("#1a0b2e", 11, 6, 3, 1);
    r("#1a0b2e", 12, 5, 1, 3);
    r("#1a0b2e", 9, 12, 4, 2);
  } else {
    r("#ffffff", 7, 6, 3, 3);
    r("#ffffff", 11, 6, 3, 3);
    r("#1a0b2e", 9, 7, 1, 2);
    r("#1a0b2e", 13, 7, 1, 2);
    if (o.happy) {
      r("#1a0b2e", 9, 11, 4, 1);
      r("#1a0b2e", 8, 10, 1, 1);
      r("#1a0b2e", 13, 10, 1, 1);
    } else r("#1a0b2e", 9, 11, 4, 1);
  }
  r("#ff4f9a", 2, 2, 12, 2);
  r("#ff4f9a", 1, 3, 2, 3); /* Stirnband */
  const step = o.run ? Math.sin(o.run) * 1.5 : 0;
  r("#1f6b2c", 5, 21 + (step > 0 ? -1 : 0), 2, 3);
  r("#1f6b2c", 10, 21 + (step < 0 ? -1 : 0), 2, 3);
}

function drawPlayer(S) {
  if (S.dead) {
    if (S.dead < 66) {
      S.cx.save();
      S.cx.translate(S.P.dx, S.P.dy);
      S.cx.rotate(S.P.rot);
      S.cx.translate(-8, -12);
      gurke(S, 0, 0, 1, { dead: 1 });
      S.cx.restore();
    }
    return;
  }
  if (S.MODE === "car") return drawCar(S);
  if (S.MODE === "fly") return drawCarpet(S);
  if (S.fin && S.D) {
    const t = Math.min(1, S.finT / 30);
    S.cx.save();
    S.cx.globalAlpha = 1 - t;
    S.cx.translate(S.P.x + 8, S.P.y + 24);
    S.cx.scale(1 - t * 0.6, 1 - t * 0.6);
    S.cx.translate(-S.P.x - 8, -S.P.y - 24);
    gurke(S, S.P.x, S.P.y, S.P.face, { happy: 1 });
    S.cx.restore();
    return;
  }
  const sx = S.P.sq > 0 ? 1 + S.P.sq * 0.04 : S.P.sq < 0 ? 1 + S.P.sq * 0.025 : 1,
    sy = 1 / sx;
  if (S.P.ground && Math.abs(S.P.vx) > 0.5) S.P.run += 0.35;
  S.cx.save();
  if (S.gs < 0) {
    S.cx.translate(0, 2 * S.P.y + S.P.h);
    S.cx.scale(1, -1);
  }
  S.cx.translate(S.P.x + 8, S.P.y + 24);
  S.cx.scale(sx, sy);
  S.cx.translate(-S.P.x - 8, -S.P.y - 24);
  if (S.megaT > 0 && !(S.megaT < 120 && S.fr % 10 < 5)) {
    S.cx.translate(S.P.x, S.P.y);
    S.cx.scale(3, 3);
    S.cx.translate(-S.P.x, -S.P.y);
  }
  if (S.P.spin > 0) {
    S.cx.translate(S.P.x + 8, S.P.y + 12);
    S.cx.rotate(((S.P.face * (16 - S.P.spin)) / 16) * Math.PI * 2);
    S.cx.translate(-S.P.x - 8, -S.P.y - 12);
  }
  gurke(S, S.P.x, S.P.y + (S.P.ground && Math.abs(S.P.vx) > 0.5 ? -Math.abs(Math.sin(S.P.run)) * 1.5 : 0), S.P.face, {
    run: S.P.ground && Math.abs(S.P.vx) > 0.5 ? S.P.run : 0,
    v: S.P.glide ? 1.6 : Math.abs(S.P.vx) / 2.5 + (S.P.ground ? 0 : 0.5),
  });
  S.cx.restore();
}

function drawCar(S) {
  S.cx.save();
  S.cx.translate(S.C.x, S.C.y);
  S.cx.rotate(S.C.ang);
  if (S.C.boost) {
    for (let k = 0; k < 3; k++) {
      S.cx.fillStyle = ["#7ef9ff", "#ffffff", "#ffd23f"][k];
      S.cx.beginPath();
      S.cx.moveTo(-17, -9);
      S.cx.lineTo(-30 - k * 6 - Math.random() * 8, -6);
      S.cx.lineTo(-17, -3);
      S.cx.fill();
    }
  }
  /* blaues, flaches Sport-Coupé der frühen 90er: lange Keilform, tiefe Nase, flache Glaskuppel, kurzes Heck mit Abrisskante */
  S.cx.fillStyle = "#1f4fd8";
  S.cx.beginPath();
  S.cx.moveTo(-23, -5);
  S.cx.lineTo(-23, -10.5);
  S.cx.lineTo(-22, -12.5);
  S.cx.lineTo(-15, -12.5);
  S.cx.quadraticCurveTo(-11, -18.5, -2, -18.8);
  S.cx.quadraticCurveTo(3, -18.8, 8, -13);
  S.cx.lineTo(22, -10);
  S.cx.quadraticCurveTo(25, -9.5, 25, -7);
  S.cx.lineTo(24, -5);
  S.cx.closePath();
  S.cx.fill();
  S.cx.fillStyle = "#4f7ff0";
  S.cx.fillRect(-22, -11, 44, 1.2); /* Lichtkante */
  S.cx.fillStyle = "#12308a";
  S.cx.fillRect(-22, -6.5, 46, 2); /* Schweller */
  S.cx.save();
  S.cx.beginPath();
  S.cx.moveTo(-14, -12.6);
  S.cx.quadraticCurveTo(-10.5, -17.6, -2, -17.8);
  S.cx.quadraticCurveTo(2.5, -17.8, 6.5, -12.8);
  S.cx.closePath();
  S.cx.clip();
  S.cx.fillStyle = "#1a1640";
  S.cx.fillRect(-15, -19, 22, 7);
  S.cx.save();
  S.cx.translate(-7, -20.5);
  S.cx.scale(0.62, 0.62);
  gurke(S, 0, 0, 1, { happy: S.C.boost });
  S.cx.restore(); /* Gurke am Steuer */
  S.cx.fillStyle = "rgba(126,249,255,.12)";
  S.cx.fillRect(-15, -19, 22, 7);
  S.cx.fillStyle = "rgba(255,255,255,.45)";
  S.cx.beginPath();
  S.cx.moveTo(1, -17.6);
  S.cx.lineTo(3.5, -17.6);
  S.cx.lineTo(-0.5, -12.8);
  S.cx.lineTo(-3, -12.8);
  S.cx.fill();
  S.cx.fillStyle = "#1f4fd8";
  S.cx.fillRect(-9.5, -18, 1.5, 6);
  S.cx.restore(); /* B-Säule */
  S.cx.fillStyle = "#0d2470";
  S.cx.fillRect(-8.5, -12, 1, 6);
  S.cx.fillRect(-12, -10.5, 3, 0.8); /* Türfuge, Griff */
  S.cx.fillStyle = "#fff3b0";
  S.cx.fillRect(19, -9.6, 5.5, 1.3);
  S.cx.fillStyle = "#ff3a3a";
  S.cx.fillRect(-23, -10.5, 1.8, 3);
  S.cx.fillStyle = "#cfd6e6";
  S.cx.fillRect(23, -5.8, 2, 0.8);
  S.cx.fillRect(-23, -5.8, 2, 0.8);
  [-14, 15].forEach((wx) => {
    S.cx.save();
    S.cx.translate(wx, -4);
    S.cx.rotate(S.C.wheel);
    S.cx.fillStyle = "#111";
    S.cx.beginPath();
    S.cx.arc(0, 0, 4.6, 0, 7);
    S.cx.fill();
    S.cx.fillStyle = "#cfd6e6";
    S.cx.beginPath();
    S.cx.arc(0, 0, 3, 0, 7);
    S.cx.fill();
    S.cx.fillStyle = "#555";
    for (let k = 0; k < 5; k++) {
      const a2 = k * 1.2566;
      S.cx.fillRect(Math.cos(a2) * 1.8 - 0.6, Math.sin(a2) * 1.8 - 0.6, 1.2, 1.2);
    }
    S.cx.restore();
  });
  S.cx.restore();
}

function drawCarpet(S) {
  const x = S.P.x,
    y = S.P.y;
  S.cx.save();
  S.cx.translate(x + 17, y + 20);
  S.cx.rotate(S.P.tilt);
  S.cx.translate(-x - 17, -y - 20);
  S.cx.save();
  S.cx.translate(x + 9, y - 4);
  S.cx.scale(0.9, 0.9);
  gurke(S, 0, 0, 1, { happy: S.keys.J });
  S.cx.restore();
  for (let i = 0; i < 34; i += 2) {
    const wy = Math.sin(S.fr * 0.25 - i * 0.3) * 2;
    S.cx.fillStyle = (i / 2) % 2 ? "#c0392b" : "#e2574c";
    S.cx.fillRect(x + i, y + 18 + wy, 2, 6);
    S.cx.fillStyle = "#ffd23f";
    S.cx.fillRect(x + i, y + 18 + wy, 2, 1);
    S.cx.fillRect(x + i, y + 23 + wy, 2, 1);
  }
  S.cx.fillStyle = "#ffd23f";
  const w0 = Math.sin(S.fr * 0.25) * 2,
    w1 = Math.sin(S.fr * 0.25 - 10) * 2;
  S.cx.fillRect(x - 3, y + 20 + w0, 3, 1);
  S.cx.fillRect(x - 3, y + 22 + w0, 3, 1);
  S.cx.fillRect(x + 34, y + 20 + w1, 3, 1);
  S.cx.fillRect(x + 34, y + 22 + w1, 3, 1);
  S.cx.restore();
}

function progBar(S, p) {
  /* Ladebalken oben rechts mit Prozentzahl */
  S.progMax = S.fin ? 1 : Math.max(p, S.dead ? S.progMax : p);
  const v = S.progMax,
    x = Math.round(S.VW / 2 - 17),
    y = 9,
    /* oben mittig: rechts liegen am Handy die Knöpfe */ w = 62,
    h = 6;
  S.cx.fillStyle = "rgba(26,11,46,.75)";
  S.cx.fillRect(x - 31, y - 4, w + 35, h + 8);
  S.cx.fillStyle = "#3a2a5a";
  S.cx.fillRect(x, y, w, h);
  const fw = Math.round((w - 2) * v);
  S.cx.fillStyle = "#7ef9ff";
  S.cx.fillRect(x + 1, y + 1, fw, h - 2);
  S.cx.fillStyle = "#ffd23f";
  S.cx.fillRect(x + 1 + Math.max(0, fw - 3), y + 1, Math.min(3, fw), h - 2);
  S.cx.fillStyle = "rgba(255,255,255,.35)";
  S.cx.fillRect(x + 1, y + 1, fw, 1);
  S.cx.fillStyle = "rgba(26,11,46,.55)";
  for (let k = 1; k < 10; k++) S.cx.fillRect(x + Math.round((k * w) / 10), y + 1, 1, h - 2);
  (S.L.cps || []).forEach((c) => {
    const cpx = x + Math.round(w * Math.min(1, c[0] / (S.MODE === "car" ? S.L.finish : S.W)));
    S.cx.fillStyle = "#3fae4f";
    S.cx.fillRect(cpx, y - 2, 1, h + 4);
  });
  S.cx.font = "10px 'Lilita One', sans-serif";
  S.cx.textAlign = "right";
  S.cx.fillStyle = "#ffd23f";
  S.cx.fillText(Math.floor(v * 100) + "%", x - 3, y + 7);
  S.cx.textAlign = "left";
}

function drawMega(S) {
  if (!S.MEGA || S.MEGA.got) return;
  const x = S.MEGA.x,
    y = S.MEGA.y + Math.sin(S.fr * 0.08) * 3;
  S.cx.fillStyle = `rgba(127,214,107,${0.25 + 0.15 * Math.sin(S.fr * 0.2)})`;
  S.cx.beginPath();
  S.cx.arc(x, y, 16, 0, 7);
  S.cx.fill();
  S.cx.save();
  S.cx.translate(x - 8, y - 12);
  gurke(S, 0, 0, 1, { happy: 1 });
  S.cx.restore();
  S.cx.fillStyle = "#ffd23f";
  S.cx.font = "bold 9px 'Lilita One', sans-serif";
  S.cx.textAlign = "center";
  S.cx.fillText("MEGA", x, y - 16);
  S.cx.textAlign = "left";
}

function drawJar(S) {
  if (!S.JAR || S.jarSt !== 0) return;
  const x = S.JAR.x - 6,
    y = S.JAR.y - 8 + Math.round(Math.sin(S.fr * 0.08) * 2);
  S.cx.fillStyle = "rgba(126,249,255,.25)";
  S.cx.beginPath();
  S.cx.arc(x + 6, y + 8, 12 + Math.sin(S.fr * 0.1) * 1.5, 0, 7);
  S.cx.fill();
  S.cx.fillStyle = "#ffd23f";
  S.cx.fillRect(x + 1, y, 10, 3);
  S.cx.fillStyle = "#c79a1a";
  S.cx.fillRect(x + 1, y + 2, 10, 1);
  S.cx.fillStyle = "rgba(191,239,255,.85)";
  S.cx.fillRect(x, y + 3, 12, 13);
  S.cx.fillStyle = "#3fae4f";
  S.cx.fillRect(x + 4, y + 5, 4, 9);
  S.cx.fillStyle = "#7fd66b";
  S.cx.fillRect(x + 5, y + 6, 1, 6);
  S.cx.fillStyle = "rgba(255,255,255,.9)";
  S.cx.fillRect(x + 1, y + 4, 1, 9);
}

function drawPowHUD(S) {
  let x = 6;
  const y = 24;
  if (S.megaT > 0) {
    const w = 120;
    S.cx.fillStyle = "rgba(26,11,46,.8)";
    S.cx.fillRect(S.HX + 140, 30, w + 4, 14);
    S.cx.fillStyle = "#3fae4f";
    S.cx.fillRect(S.HX + 142, 32, (w * S.megaT) / 300, 10);
    S.cx.fillStyle = "#fff";
    S.cx.font = "bold 9px Nunito, sans-serif";
    S.cx.textAlign = "center";
    S.cx.fillText("MEGA-GURKE " + Math.ceil(S.megaT / 60) + " s", S.HX + 202, 40);
    S.cx.textAlign = "left";
  }
  if (S.jarSt === 1) {
    S.cx.fillStyle = "rgba(26,11,46,.7)";
    S.cx.fillRect(x - 2, y - 2, 16, 18);
    S.cx.fillStyle = "#ffd23f";
    S.cx.fillRect(x + 2, y, 8, 2);
    S.cx.fillStyle = "rgba(191,239,255,.9)";
    S.cx.fillRect(x + 1, y + 2, 10, 11);
    S.cx.fillStyle = "#3fae4f";
    S.cx.fillRect(x + 4, y + 4, 4, 7);
    x += 18;
  }
  if ((S.MODE === "fly" && !S.BS) || (S.MODE === "fly" && S.BS)) {
    S.cx.fillStyle = "rgba(26,11,46,.7)";
    S.cx.fillRect(x - 2, y - 2, 34, 18);
    S.cx.font = "bold 10px Nunito, sans-serif";
    S.cx.fillStyle = S.btN ? "#7ef9ff" : "#6a5a8a";
    S.cx.textAlign = "left";
    S.cx.fillText("⏳×" + S.btN, x, y + 11);
  }
  if (S.bt > 0) {
    S.cx.fillStyle = `rgba(126,249,255,${0.1 + 0.05 * Math.sin(S.fr * 0.3)})`;
    S.cx.fillRect(0, 0, S.VW, VH);
    S.cx.strokeStyle = "rgba(126,249,255,.6)";
    S.cx.lineWidth = 3;
    S.cx.strokeRect(1.5, 1.5, S.VW - 3, VH - 3);
  }
}

function drawKORays(S) {
  const t = S.KO.t,
    al = Math.min(1, t / 10) * Math.max(0, 1 - (t - 140) / 60) * 0.35;
  if (al <= 0) return;
  S.cx.save();
  S.cx.translate(S.KO.x, S.KO.y);
  S.cx.rotate(t * 0.025);
  S.cx.globalAlpha = al;
  for (let k = 0; k < 16; k++) {
    S.cx.fillStyle = RAINBOW[k % 7];
    S.cx.beginPath();
    S.cx.moveTo(0, 0);
    const a = (k / 16) * Math.PI * 2;
    S.cx.lineTo(Math.cos(a - 0.09) * 500, Math.sin(a - 0.09) * 500);
    S.cx.lineTo(Math.cos(a + 0.09) * 500, Math.sin(a + 0.09) * 500);
    S.cx.fill();
  }
  S.cx.restore();
}

function drawKOFx(S) {
  S.RING.forEach((r) => {
    S.cx.globalAlpha = Math.max(0, 1 - r.r / r.max);
    S.cx.strokeStyle = r.c;
    S.cx.lineWidth = r.w;
    S.cx.beginPath();
    S.cx.arc(r.x, r.y, r.r, 0, 7);
    S.cx.stroke();
  });
  S.cx.globalAlpha = 1;
  S.CF.forEach((f) => {
    S.cx.save();
    S.cx.translate(f.x, f.y);
    S.cx.rotate(f.a);
    S.cx.fillStyle = f.c;
    S.cx.fillRect(-3, -1.5 * Math.abs(Math.cos(f.a * 1.7)) - 0.5, 6, 3 * Math.abs(Math.cos(f.a * 1.7)) + 1);
    S.cx.restore();
  });
}

function drawKOText(S) {
  if (!S.KO || S.KO.t > 215) return;
  const t = S.KO.t;
  const al = t > 185 ? Math.max(0, 1 - (t - 185) / 30) : 1,
    sc = t < 14 ? 4 - 3 * (t / 14) : 1 + 0.06 * Math.sin(t * 0.35);
  S.cx.save();
  S.cx.globalAlpha = al;
  S.cx.translate(S.VW / 2 + (t < 30 ? (Math.random() - 0.5) * 6 : 0), 92);
  S.cx.rotate(Math.sin(t * 0.12) * 0.06);
  S.cx.scale(sc, sc);
  S.cx.font = "bold 54px 'Lilita One', sans-serif";
  S.cx.textAlign = "center";
  S.cx.textBaseline = "middle";
  S.cx.lineJoin = "round";
  S.cx.lineWidth = 10;
  S.cx.strokeStyle = "#1a0b2e";
  S.cx.strokeText("K.O.!", 0, 0);
  const g = S.cx.createLinearGradient(-90, -30, 90, 30);
  for (let k = 0; k < 7; k++) g.addColorStop(k / 6, RAINBOW[(k + Math.floor(t / 4)) % 7]);
  S.cx.fillStyle = g;
  S.cx.fillText("K.O.!", 0, 0);
  S.cx.restore();
  if (t > 22) {
    const s2 = Math.min(1, (t - 22) / 10);
    S.cx.save();
    S.cx.globalAlpha = al;
    S.cx.translate(S.VW / 2, 132);
    S.cx.scale(s2, s2);
    S.cx.font = "bold 16px 'Lilita One', sans-serif";
    S.cx.textAlign = "center";
    S.cx.textBaseline = "middle";
    S.cx.lineWidth = 5;
    S.cx.strokeStyle = "#1a0b2e";
    const txt = S.KO.name + " BESIEGT!";
    S.cx.strokeText(txt, 0, 0);
    S.cx.fillStyle = S.fr % 10 < 5 ? "#ffd23f" : "#ffffff";
    S.cx.fillText(txt, 0, 0);
    S.cx.restore();
  }
  S.cx.textBaseline = "alphabetic";
  S.cx.globalAlpha = 1;
}

function drawHUD(S) {
  S.HX = (S.VW - 400) / 2;
  drawKOText(S);
  drawScreenSplats(S);
  drawPowHUD(S);
  drawBazHint(S);
  if (S.BS && S.BS.hp > 0) {
    const b = S.BS;
    S.cx.fillStyle = "rgba(26,11,46,.8)";
    S.cx.fillRect(S.HX + 110, 6, 180, 22);
    S.cx.fillStyle = "#3a2a5a";
    S.cx.fillRect(S.HX + 116, 18, 168, 6);
    S.cx.fillStyle = b.inv && S.fr % 6 < 3 ? "#ffffff" : "#ff4f2a";
    S.cx.fillRect(S.HX + 116, 18, (168 * b.hp) / b.max, 6);
    S.cx.fillStyle = "#fff";
    S.cx.font = "11px 'Lilita One', sans-serif";
    S.cx.textAlign = "center";
    S.cx.fillText(b.name, S.HX + 200, 16);
    if (b.sayT) {
      const bx = Math.max(60, Math.min(340, b.x + b.w / 2)),
        by = Math.max(46, b.y - 14);
      S.cx.font = "bold 10px Nunito, sans-serif";
      const w = S.cx.measureText(b.say).width + 12;
      S.cx.fillStyle = "#ffffff";
      S.cx.fillRect(bx - w / 2, by - 14, w, 16);
      S.cx.beginPath();
      S.cx.moveTo(bx - 4, by + 2);
      S.cx.lineTo(bx, by + 7);
      S.cx.lineTo(bx + 4, by + 2);
      S.cx.fill();
      S.cx.fillStyle = "#1a0b2e";
      S.cx.fillText(b.say, bx, by - 3);
    }
  }
  if (S.BS && S.BS.hp <= 0 && !S.BS.dead && !S.fin) {
    S.cx.fillStyle = "#ffd23f";
    S.cx.font = "20px 'Lilita One', sans-serif";
    S.cx.textAlign = "center";
    S.cx.lineWidth = 4;
    S.cx.strokeStyle = "#1a0b2e";
    const t = S.MODE === "fly" ? "BESIEGT! Flieg zur Tür!" : "BESIEGT! Ab zur Tür!";
    S.cx.strokeText(t, S.VW / 2, 70);
    S.cx.fillText(t, S.VW / 2, 70);
  }
  if (S.MODE === "car") {
    S.cx.fillStyle = "rgba(26,11,46,.7)";
    S.cx.fillRect(8, 8, 74, 14);
    S.cx.fillStyle = "#3a2a5a";
    S.cx.fillRect(28, 12, 50, 6);
    S.cx.fillStyle = S.C.nitro > 25 ? "#7ef9ff" : "#ff4f2a";
    S.cx.fillRect(28, 12, (50 * S.C.nitro) / 100, 6);
    S.cx.fillStyle = "#fff";
    S.cx.font = "bold 8px Nunito, sans-serif";
    S.cx.textAlign = "left";
    S.cx.fillText("N₂O", 11, 19);
    progBar(S, Math.min(1, S.C.x / S.L.finish));
  }
  if ((S.MODE === "fly" && !S.BS) || (S.MODE === "run" && S.W > S.VW && !S.BS)) {
    progBar(S, S.MODE === "fly" ? Math.min(1, S.cam / (S.W - S.VW)) : Math.min(1, S.P.x / (S.W - 40)));
  }
  if (S.L.tower && !S.BS) progBar(S, Math.max(0, Math.min(1, (FLOOR - S.P.y - 24) / (FLOOR - S.L.tower - 130))));
  if (S.banner > 0 && !S.dead) {
    S.cx.globalAlpha = Math.min(1, S.banner / 10);
    S.cx.fillStyle = "rgba(26,11,46,.75)";
    S.cx.fillRect(0, 92, S.VW, 44);
    S.cx.fillStyle = "#ffd23f";
    S.cx.font = "22px 'Lilita One', sans-serif";
    S.cx.textAlign = "center";
    S.cx.fillText(S.L.id + "  " + S.L.name, S.VW / 2, 120);
    S.cx.globalAlpha = 1;
  }
}

function drawIris(S) {
  let r = null;
  if (S.dead >= 50 && S.dead < 66) r = 260 * (1 - (S.dead - 50) / 16);
  else if (S.dead >= 66) r = 260 * ((S.dead - 66) / 20);
  if (r === null) return;
  const px = S.MODE === "car" ? S.C.x - S.cam : S.MODE === "fly" ? S.P.x + 17 - S.cam : S.P.x + 8 - S.cam,
    py = S.MODE === "car" ? S.C.y - 10 : S.P.y + 12;
  const ox = S.dead < 66 ? S.P.dx - S.cam : px,
    oy = S.dead < 66 ? S.P.dy : py;
  S.cx.fillStyle = "#0d0520";
  S.cx.beginPath();
  S.cx.rect(0, 0, S.VW, VH);
  S.cx.arc(
    Math.max(20, Math.min(S.VW - 20, ox)),
    Math.max(20, Math.min(220, oy)),
    Math.max(0.1, r),
    0,
    Math.PI * 2,
    true,
  );
  S.cx.fill("evenodd");
}

function draw(S) {
  S.cx.save();
  let sx = 0,
    sy = 0;
  if (S.shakeT > 0) {
    sx = (Math.random() - 0.5) * S.shakeA * 2;
    sy = (Math.random() - 0.5) * S.shakeA * 2;
  }
  S.cx.translate(sx, sy);
  drawBG(S);
  S.cx.save();
  S.cx.translate(
    -Math.round(S.cam * S.dpr) / S.dpr,
    -Math.round(S.camY * S.dpr) / S.dpr,
  ); /* auf Gerätepixel runden: flüssiges Scrollen ohne Ruckeln */
  if (S.MODE === "car") {
    drawTrack(S);
    drawNitroBottles(S);
  } else drawGround(S);
  drawSigns(S);
  drawThings(S);
  drawSpikes(S);
  drawDoor(S);
  drawPickles(S);
  drawTramps(S);
  if (S.KO && S.KO.t < 200) drawKORays(S);
  if (S.BS && (S.BS.hp > 0 || S.BS.dead)) BOSS[S.BS.kind].draw(S, S.BS);
  drawSplats(S);
  drawMega(S);
  drawJar(S);
  drawProj(S);
  drawTires(S);
  if (!(S.inv > 0 && S.fr % 6 < 3)) drawPlayer(S);
  if (S.BS) drawBazooka(S);
  drawParticles(S);
  drawFX(S);
  drawKOFx(S);
  S.cx.restore();
  drawHUD(S);
  if (S.flash > 0) {
    S.cx.fillStyle = `rgba(255,255,255,${S.flash * 0.08})`;
    S.cx.fillRect(0, 0, S.VW, VH);
  }
  if (S.L.chase) {
    const g = S.cx.createLinearGradient(0, 0, 40, 0);
    g.addColorStop(0, "rgba(255,79,42,.7)");
    g.addColorStop(1, "rgba(255,79,42,0)");
    S.cx.fillStyle = g;
    S.cx.fillRect(0, 0, 40, VH);
    (S.L.chaser === "evelyn" ? (...a) => drawPrinzFace(S, ...a) : (...a) => drawKochFace(S, ...a))(
      6,
      90 + Math.sin(S.fr * 0.05) * 30,
    );
  }
  drawIris(S);
  S.cx.restore();
}

/* ---------- Schleife ---------- */
function step(S) {
  if (S.shakeT > 0) S.shakeT--;
  else S.shakeA = 0;
  if (S.flash > 0) S.flash--;
  if (S.banner > 0 && !S.dead) S.banner--;
  stepParticles(S);
  if (S.dead) {
    stepDead(S);
    return;
  }
  if (S.fin) {
    stepFin(S);
    S.fr++;
    return;
  }
  if (S.MODE === "car") stepCar(S);
  else if (S.MODE === "fly") stepFly(S);
  else stepRun(S);
}

function drawPause(S) {
  S.cx.save();
  S.cx.fillStyle = "rgba(13,5,32,.86)";
  S.cx.fillRect(0, 0, S.VW, VH);
  S.cx.fillStyle = "#ffd23f";
  S.cx.textAlign = "center";
  S.cx.font = "bold 28px Nunito, sans-serif";
  S.cx.fillText("PAUSE", S.VW / 2, VH / 2 - 6);
  S.cx.fillStyle = "#fff";
  S.cx.font = "bold 11px Nunito, sans-serif";
  S.cx.fillText("Tippen oder ▶ drücken zum Weiterspielen", S.VW / 2, VH / 2 + 18);
  S.cx.restore();
}

/* ---------- Hintergrund: vorberechnete Deko je Level ---------- */
function initBackground(S) {
  S.rng = 7 + (S.L.seed || S.L.name.length * 31);
  S.DECO = [];
  for (let k = 0; k < 40; k++) S.DECO.push({ x: rnd(S) * Math.max(S.W, 800), y: rnd(S), s: rnd(S), t: rnd(S) });
  S.STARS = [];
  for (let k = 0; k < 40; k++) S.STARS.push({ x: rnd(S) * S.VW, y: rnd(S) * 150, s: rnd(S) });
}

export function runLevel(cv, L, ui) {
  /** @type {import("./engine/types.js").State} */
  const S = { cv, L, ui };
  S.cx = S.cv.getContext("2d");
  S.dpr = Math.min(
    2,
    window.devicePixelRatio || 1,
  ); /* Pixel-Art braucht nicht mehr, spart auf Handys viel Füllarbeit */
  /* Spielbild füllt die Fläche: bei breitem Bildschirm sieht man mehr von der Welt (Boss-Arenen bleiben 400 breit) */
  S.ARENA = (S.L.w || 400) <= 400;
  S.VW = 400;
  fitView(S);
  const onResize = () => {
    if (!S.stopped) fitView(S);
  };
  addEventListener("resize", onResize);
  setTimeout(onResize, 60);
  S.keys = S.ui.keys;
  S.sfx = S.ui.sfx;
  S.CAPE = S.ui.cape || 0;
  S.T = THEMES[S.L.theme] || THEMES[0];
  S.W = S.L.w || 400;
  S.MODE = S.L.mode || "run";

  /* Superkräfte: Doppelsprung (ab 1-4), Gleiter (mit Cape), Zeitlupe (Teppich), Einmachglas (Extra-Leben) */
  S.PW = S.ui.powers || {};
  S.JAR = null;
  S.jarSt = 0;
  S.inv = 0;
  S.bt = 0;
  S.btN = 3;
  S.btCd = 0;
  S.MEGA = null;
  S.megaT = 0;
  S.megaAt =
    8 +
    Math.floor(
      Math.random() * 5,
    ); /* nach 8–12 Toden taucht die MEGA-GURKE als Hilfe auf */ /* MEGA-GURKE: 3x so groß für 15 s */
  S.deaths = 0;
  S.fr = 0;
  S.dead = 0;
  S.fin = 0;
  S.finT = 0;
  S.raf = 0;
  S.last = 0;
  S.acc = 0;
  S.stopped = false;
  S.TY = [];
  S.tyT = 0;
  S.NB = [];
  S.camY = 0;
  S.PK = (S.L.pickles || []).map(([x, y]) => ({ x, y, got: false }));
  S.pickles = 0;
  S.TRA = (S.L.tramps || []).map(([x, y]) => ({ x, y, sq: 0 }));
  S.cam = 0;
  S.camV = 0;
  S.shakeT = 0;
  S.shakeA = 0;
  S.irisT = 0;
  S.cpt = null;
  S.flash = 0;
  S.banner = 40;
  S.P = undefined;
  S.F = undefined;
  S.SP = undefined;
  S.CR = undefined;
  S.SW = undefined;
  S.BD = undefined;
  S.MP = undefined;
  S.FL = undefined;
  S.TH = undefined;
  S.PR = undefined;
  S.FO = undefined;
  S.TRS = undefined;
  S.BI = undefined;
  S.TW = undefined;
  S.TK = undefined;
  S.BS = undefined;
  S.D = undefined;
  S.CPS = undefined;
  S.DR = undefined;
  S.TRK = undefined;
  S.OB = undefined;
  S.C = undefined;
  S.G = undefined;
  S.gs = undefined;
  S.wind = undefined;
  S.slow = undefined;
  S.PT = [];
  S.FX = [];
  S.SPL = [];
  S.SCR = [];
  S.KO = null;
  S.CF = [];
  S.RING = [];

  S.rng = 1;

  initBackground(S);
  /* Bazooka: erscheint, wenn der Boss nur noch ein Leben hat. Aufheben, dann mit 💥 (Taste F) feuern. */
  S.BZ = null;
  S.ROCK = [];
  S.TOUCH = matchMedia("(hover: none)").matches;

  /* ---------- Zeichnen ---------- */
  S.SKY = null;
  S.progMax = 0;
  S.HX = 0;
  S.paused = false;
  function loop(t) {
    if (S.stopped) return;
    S.raf = requestAnimationFrame(loop);
    if (!S.last) S.last = t;
    S.acc += Math.min(100, t - S.last);
    S.last = t;
    if (S.paused) {
      S.acc = 0;
      draw(S);
      drawPause(S);
      return;
    }
    while (S.acc >= 1000 / 60) {
      step(S);
      S.acc -= 1000 / 60;
    }
    draw(S);
  }
  load(S);
  placeJar(S);
  S.raf = requestAnimationFrame(loop);
  S.api = {
    stop() {
      removeEventListener("resize", onResize);
      S.stopped = true;
      cancelAnimationFrame(S.raf);
      AU.engineOff();
    },
    get paused() {
      return S.paused;
    },
    setPaused(v) {
      S.paused = !!v;
      if (S.paused) AU.engineOff();
      for (const k in S.ui.keys) S.ui.keys[k] = false;
    },
    get deaths() {
      return S.deaths;
    },
    debug: {
      get D() {
        return S.D;
      },
      get SP() {
        return S.SP;
      },
      get CR() {
        return S.CR;
      },
      get TY() {
        return S.TY;
      },
      get tyT() {
        return S.tyT;
      },
      trackY: (x) => trackY(S, x),
      get SW() {
        return S.SW;
      },
      get NB() {
        return S.NB;
      },
      get MEGA() {
        return S.MEGA;
      },
      get deaths() {
        return S.deaths;
      },
      get megaAt() {
        return S.megaAt;
      },
      get FO() {
        return S.FO;
      },
      get megaT() {
        return S.megaT;
      },
      get BD() {
        return S.BD;
      },
      get BZ() {
        return S.BZ;
      },
      get JAR() {
        return S.JAR;
      },
      get jarSt() {
        return S.jarSt;
      },
      get bt() {
        return S.bt;
      },
      get btN() {
        return S.btN;
      },
      get P() {
        return S.P;
      },
      get BI() {
        return S.BI;
      },
      get C() {
        return S.C;
      },
      get BS() {
        return S.BS;
      },
      get cam() {
        return S.cam;
      },
      get fr() {
        return S.fr;
      },
      get dead() {
        return S.dead;
      },
      get fin() {
        return S.fin;
      },
      get PR() {
        return S.PR;
      },
      /* nur lesen, für den Golden-Test */ get F() {
        return S.F;
      },
      get MP() {
        return S.MP;
      },
      get FL() {
        return S.FL;
      },
      get TH() {
        return S.TH;
      },
      get TRS() {
        return S.TRS;
      },
      get TW() {
        return S.TW;
      },
      get TK() {
        return S.TK;
      },
      get DR() {
        return S.DR;
      },
      get OB() {
        return S.OB;
      },
      get CPS() {
        return S.CPS;
      },
      get PK() {
        return S.PK;
      },
      get TRA() {
        return S.TRA;
      },
      get gs() {
        return S.gs;
      },
      get camY() {
        return S.camY;
      },
      get wind() {
        return S.wind;
      },
      get slow() {
        return S.slow;
      },
      step: (...a) => step(S, ...a),
      draw: (...a) => draw(S, ...a),
      die: (...a) => die(S, ...a),
      finish: (...a) => finish(S, ...a),
      setCp(x, y) {
        S.cpt = { x, y: y || FLOOR };
        load(S);
      },
    },
  };
  return S.api;
}
