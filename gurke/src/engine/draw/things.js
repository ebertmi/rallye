// @ts-check
// Zeichnen: Gegenstände und Gegner der Welt
import { FLOOR, VH } from "../constants.js";
import { drawBird, drawFoe } from "./actors.js";
import { drawFlag } from "./world.js";
import { drawTank } from "../boss/panzer.js";
import { drawWilli } from "../boss/wurst.js";
import { flameBox, flameState } from "../util.js";
import { trackY } from "../modes/car.js";

/** @param {Game} S */
export function drawThings(S) {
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
    /** @type {Box} */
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
  (S.L.rspikes || []).forEach(({ from: a, to: b }) => {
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
  if (S.L.gpad) pad(S.L.gpad.from, S.L.gpad.to, 1);
  (S.L.gpads || []).forEach(({ from: a, to: b }) => pad(a, b, 1));
  (S.L.rpads || []).forEach(({ from: a, to: b }) => pad(a, b, 0));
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
