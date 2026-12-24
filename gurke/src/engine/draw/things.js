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
  if (S.level.water) {
    S.ctx.fillStyle = "#1f6fd1";
    S.ctx.fillRect(S.cameraX, FLOOR + 4, S.viewWidth, 40);
    S.ctx.fillStyle = "#7ef9ff";
    for (let x = Math.floor(S.cameraX / 20) * 20 - 20; x < S.cameraX + S.viewWidth + 20; x += 20) {
      const o = (S.frame * 0.8) % 20;
      S.ctx.beginPath();
      S.ctx.arc(x + o, FLOOR + 6, 6, Math.PI, 0);
      S.ctx.fill();
    }
  }
  /* Bäume */
  S.trees.forEach((tr) => {
    const x = tr.x;
    S.ctx.fillStyle = "#6b3e1f";
    S.ctx.fillRect(x - 6, 130, 12, 70);
    S.ctx.fillRect(x - 14, 150, 10, 4);
    S.ctx.fillStyle = "#2e8b3d";
    S.ctx.beginPath();
    S.ctx.arc(x, 118, 34, 0, 7);
    S.ctx.arc(x - 22, 128, 20, 0, 7);
    S.ctx.arc(x + 22, 128, 20, 0, 7);
    S.ctx.fill();
    S.ctx.fillStyle = "#3fae4f";
    S.ctx.beginPath();
    S.ctx.arc(x - 8, 108, 18, 0, 7);
    S.ctx.fill();
    tr.apples.forEach((a) => {
      if (a.mode === 4 || a.mode === 5) return;
      S.ctx.fillStyle = a.mode === 1 ? (S.frame % 6 < 3 ? "#ff6a6a" : "#e8323c") : "#e8323c";
      S.ctx.beginPath();
      S.ctx.arc(a.x, a.y, 5, 0, 7);
      S.ctx.fill();
      S.ctx.fillStyle = "#ffb0b0";
      S.ctx.fillRect(a.x - 3, a.y - 3, 2, 2);
      S.ctx.fillStyle = "#4a2a10";
      S.ctx.fillRect(a.x - 0.5, a.y - 8, 1, 3);
      if (a.mode === 2 && S.level.shadows !== false) {
        S.ctx.fillStyle = "rgba(0,0,0,.3)";
        const s = Math.max(2, 7 - (FLOOR - a.y) / 20);
        S.ctx.beginPath();
        S.ctx.ellipse(a.x, FLOOR + 1, s, 2, 0, 0, 7);
        S.ctx.fill();
      }
    });
  });
  S.saws.forEach((w) => {
    S.ctx.save();
    S.ctx.translate(w.x, w.y);
    if (w.kind === "fish") {
      const up = Math.cos((S.frame * 2 * Math.PI) / w.period + w.phase) < 0;
      S.ctx.scale(1, up ? 1 : -1);
      S.ctx.fillStyle = "#ff9a3c";
      S.ctx.beginPath();
      S.ctx.ellipse(0, 0, 7, w.radius, 0, 0, 7);
      S.ctx.fill();
      S.ctx.beginPath();
      S.ctx.moveTo(-6, w.radius - 2);
      S.ctx.lineTo(0, w.radius - 6);
      S.ctx.lineTo(6, w.radius - 2);
      S.ctx.lineTo(0, w.radius + 6);
      S.ctx.fill();
      S.ctx.fillStyle = "#fff";
      S.ctx.fillRect(-4, -5, 3, 3);
      S.ctx.fillRect(1, -5, 3, 3);
      S.ctx.fillStyle = "#1a0b2e";
      S.ctx.fillRect(-3, -4, 1, 2);
      S.ctx.fillRect(2, -4, 1, 2);
    } else {
      S.ctx.rotate(S.frame * 0.25);
      S.ctx.fillStyle = "#cfd6e6";
      S.ctx.beginPath();
      for (let k = 0; k < 16; k++) {
        const a = (k * Math.PI) / 8,
          rr = k % 2 ? w.radius - 3 : w.radius + 1;
        S.ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      S.ctx.fill();
      S.ctx.fillStyle = "#6b6f80";
      S.ctx.beginPath();
      S.ctx.arc(0, 0, w.radius * 0.35, 0, 7);
      S.ctx.fill();
      S.ctx.fillStyle = "#ff4f2a";
      S.ctx.fillRect(-1, -w.radius * 0.35, 2, 3);
    }
    S.ctx.restore();
  });
  S.boards.forEach((b) => {
    S.ctx.fillStyle = "#ffd23f";
    S.ctx.beginPath();
    S.ctx.ellipse(b.x + b.w / 2, b.y + 4, b.w / 2, 4, 0, 0, 7);
    S.ctx.fill();
    S.ctx.fillStyle = "#ff4f9a";
    S.ctx.fillRect(b.x + 6, b.y + 3, b.w - 12, 2);
    if (b.moving && b.x < b.toX) {
      S.ctx.fillStyle = "#fff";
      S.ctx.fillRect(b.x - 6 - (S.frame % 4), b.y + 4, 4, 2);
    }
  });
  S.tanks.forEach((t) => drawTank(S, t.x, t.y, t.w, t.facing, 0, S.frame));
  S.movingPlatforms.forEach((m) => {
    if (m.goneTimer) {
      if (m.goneTimer > 60 && m.crumbles) {
        S.ctx.fillStyle = "#e8323c";
        for (let k = 0; k < 6; k++)
          S.ctx.fillRect(
            m.x + 12 + Math.cos(k) * (80 - m.goneTimer) * 0.8,
            m.y + 6 + Math.sin(k * 2) * (80 - m.goneTimer) * 0.5,
            4,
            4,
          );
      }
      return;
    }
    if (!m.crumbles) {
      S.ctx.fillStyle = "#c77dff";
      S.ctx.fillRect(m.x, m.y, m.w, m.h);
      S.ctx.fillStyle = S.theme.edge;
      S.ctx.fillRect(m.x, m.y, m.w, 3);
      S.ctx.fillStyle = "rgba(0,0,0,.2)";
      S.ctx.fillRect(m.x + 2, m.y + m.h - 2, m.w - 4, 2);
      return;
    }
    const sq = m.crumbleTimer > 22 ? 1 + (m.crumbleTimer - 22) / 20 : 1;
    S.ctx.fillStyle = "#e8323c";
    S.ctx.beginPath();
    S.ctx.ellipse(m.x + m.w / 2, m.y + 9, (m.w / 2) * sq, 11 / sq, 0, 0, 7);
    S.ctx.fill();
    S.ctx.fillStyle = "#ff8a8a";
    S.ctx.fillRect(m.x + 5, m.y + 4, 4, 3);
    S.ctx.fillStyle = "#2e8b3d";
    S.ctx.beginPath();
    S.ctx.moveTo(m.x + m.w / 2 - 8, m.y);
    S.ctx.lineTo(m.x + m.w / 2, m.y + 5);
    S.ctx.lineTo(m.x + m.w / 2 + 8, m.y);
    S.ctx.lineTo(m.x + m.w / 2, m.y - 3);
    S.ctx.fill();
    S.ctx.fillStyle = "#1a0b2e";
    S.ctx.fillRect(m.x + 7, m.y + 9, 2, 3);
    S.ctx.fillRect(m.x + m.w - 9, m.y + 9, 2, 3);
  });
  S.flames.forEach((f) => {
    const st = flameState(S, f),
      y0 = S.mode === "car" ? (trackY(S, f.x + 8) ?? FLOOR) : f.y;
    if (f.dir === "up") {
      S.ctx.fillStyle = st === 1 ? "#ff4f2a" : "#5a5a7a";
      S.ctx.fillRect(f.x, y0 - 6, 16, 6);
      if (st === 1) {
        S.ctx.fillStyle = "rgba(255,79,42,.35)";
        S.ctx.fillRect(f.x - 2, y0 - 10, 20, 4);
      }
    } else if (f.dir === "down") {
      S.ctx.fillStyle = st === 1 ? "#ff4f2a" : "#5a5a7a";
      S.ctx.fillRect(f.x, y0 - 6, 16, 6);
    } else {
      S.ctx.fillStyle = "#5a5a7a";
      S.ctx.fillRect(f.x, y0 - 30, 14, 30);
      S.ctx.fillStyle = st === 1 ? "#ff4f2a" : "#3a3a5a";
      S.ctx.fillRect(f.x - 4, y0 - 21, 6, 10);
    }
    if (st !== 2) return;
    /** @type {Box} */
    const b = f.dir === "up" ? { x: f.x, y: y0 - f.len, w: 16, h: f.len } : flameBox(f);
    for (let k = 0; k < 16; k++) {
      const r = Math.random();
      S.ctx.fillStyle = ["#ffd23f", "#ff9a3c", "#ff4f2a", "#fff3b0"][k % 4];
      if (f.dir === "up") {
        const yy = y0 - 6 - r * b.h,
          ww = 16 * (1 - r * 0.6);
        S.ctx.fillRect(f.x + 8 - ww / 2 + (Math.random() - 0.5) * 4, yy, ww, 6);
      } else if (f.dir === "down") {
        const yy = y0 + r * b.h,
          ww = 16 * (1 - r * 0.6);
        S.ctx.fillRect(f.x + 8 - ww / 2 + (Math.random() - 0.5) * 4, yy, ww, 6);
      } else {
        const xx = f.x - 4 - r * b.w,
          hh = 12 * (1 - r * 0.5);
        S.ctx.fillRect(xx, y0 - 16 - hh / 2 + (Math.random() - 0.5) * 3, 7, hh);
      }
    }
    if (S.frame % 2 === 0)
      S.particles.push({
        x: b.x + Math.random() * b.w,
        y: b.y + Math.random() * 8,
        vx: 0,
        vy: -1,
        gravity: -0.02,
        life: 16,
        maxLife: 16,
        color: "rgba(255,200,80,.7)",
        size: 2,
      });
  });
  S.throwers.forEach((t) => drawWilli(S, t.x, t.y, t.armTimer, 1));
  S.foes.forEach((o) => {
    if (o.dead > 20) return;
    const y = o.kind === "biene" ? o.yy : o.y - o.h;
    drawFoe(S, o, y);
  });
  (S.level.rspikes || []).forEach(({ from: a, to: b }) => {
    S.ctx.fillStyle = "#e8e8ff";
    for (let x = a; x < b - 1; x += 8) {
      S.ctx.beginPath();
      S.ctx.moveTo(x, 40);
      S.ctx.lineTo(x + 4, 50);
      S.ctx.lineTo(x + 8, 40);
      S.ctx.fill();
    }
  });
  const pad = (a, b, up) => {
    S.ctx.fillStyle = (up ? S.gravityDir > 0 : S.gravityDir < 0) ? "#7ef9ff" : "#3a6a7a";
    const y = up ? FLOOR : 40;
    S.ctx.fillRect(a, up ? y - 3 : y, b - a, 3);
    S.ctx.beginPath();
    if (up) {
      S.ctx.moveTo(a + 2, y - 6);
      S.ctx.lineTo((a + b) / 2, y - 16 - Math.sin(S.frame * 0.15) * 2);
      S.ctx.lineTo(b - 2, y - 6);
    } else {
      S.ctx.moveTo(a + 2, y + 6);
      S.ctx.lineTo((a + b) / 2, y + 16 + Math.sin(S.frame * 0.15) * 2);
      S.ctx.lineTo(b - 2, y + 6);
    }
    S.ctx.fill();
  };
  if (S.level.gpad) pad(S.level.gpad.from, S.level.gpad.to, 1);
  (S.level.gpads || []).forEach(({ from: a, to: b }) => pad(a, b, 1));
  (S.level.rpads || []).forEach(({ from: a, to: b }) => pad(a, b, 0));
  if (S.level.ceil) {
    S.ctx.fillStyle = "#3a2a5a";
    S.ctx.fillRect(S.cameraX, 0, S.viewWidth, S.level.ceil - 14);
    S.ctx.fillStyle = "#e8e8ff";
    for (let x = Math.floor(S.cameraX / 10) * 10; x < S.cameraX + S.viewWidth; x += 10) {
      S.ctx.beginPath();
      S.ctx.moveTo(x, S.level.ceil - 14);
      S.ctx.lineTo(x + 5, S.level.ceil - 2);
      S.ctx.lineTo(x + 10, S.level.ceil - 14);
      S.ctx.fill();
    }
  }
  S.crushers.forEach((c) => {
    S.ctx.fillStyle = "#7ef9ff";
    S.ctx.fillRect(c.x, c.y, c.w, c.h);
    S.ctx.fillStyle = "#1a0b2e";
    S.ctx.fillRect(c.x + 8, c.y + 8, 6, 4);
    S.ctx.fillRect(c.x + c.w - 14, c.y + 8, 6, 4);
    S.ctx.fillRect(c.x + 10, c.y + 17, c.w - 20, 3);
  });
  S.checkpoints.forEach((c) => {
    S.ctx.fillStyle = "#cfd6e6";
    S.ctx.fillRect(c.x, c.y - 40, 2, 40);
    S.ctx.fillStyle = c.active ? "#7fd66b" : "#ff4f9a";
    S.ctx.beginPath();
    S.ctx.moveTo(c.x + 2, c.y - 40);
    S.ctx.lineTo(c.x + 18 + Math.sin(S.frame * 0.2) * 2, c.y - 34);
    S.ctx.lineTo(c.x + 2, c.y - 28);
    S.ctx.fill();
    if (c.active) {
      S.ctx.fillStyle = "#fff";
      S.ctx.font = "bold 7px sans-serif";
      S.ctx.fillText("✓", c.x + 4, c.y - 31);
    }
  });
  /* Teppich-Welt */
  if (S.mode === "fly") {
    S.ctx.fillStyle = S.level.seaColor || "#1f6fd1";
    S.ctx.fillRect(S.cameraX, S.level.sea || 216, S.viewWidth, 40);
    S.ctx.fillStyle = "#7ef9ff";
    for (let x = Math.floor(S.cameraX / 24) * 24 - 24; x < S.cameraX + S.viewWidth + 24; x += 24) {
      const o = (S.frame * 0.6) % 24;
      S.ctx.beginPath();
      S.ctx.arc(x + o, (S.level.sea || 216) + 2, 7, Math.PI, 0);
      S.ctx.fill();
    }
    if (S.boss && S.boss.hp <= 0) {
      const sy = (S.level.sea || 216) - 6;
      S.ctx.fillStyle = "#4fae5a";
      S.ctx.fillRect(S.cameraX, sy, S.viewWidth, 46);
      S.ctx.fillStyle = "#ffd23f";
      S.ctx.fillRect(S.cameraX, sy, S.viewWidth, 3);
    } /* Boss besiegt: Wasser wird zu festem Boden */
    S.towers.forEach((t) => {
      if (t.x + t.w < S.cameraX - 10 || t.x > S.cameraX + S.viewWidth + 10) return;
      S.ctx.fillStyle = S.theme.ground;
      if (t.hang) {
        S.ctx.fillRect(t.x, 0, t.w, t.top);
        S.ctx.fillStyle = S.theme.edge;
        S.ctx.fillRect(t.x, t.top - 4, t.w, 4);
        S.ctx.fillStyle = "#e8e8ff";
        for (let x = t.x; x < t.x + t.w - 1; x += 8) {
          S.ctx.beginPath();
          S.ctx.moveTo(x, t.top);
          S.ctx.lineTo(x + 4, t.top + 7);
          S.ctx.lineTo(x + 8, t.top);
          S.ctx.fill();
        }
      } else {
        S.ctx.fillRect(t.x, t.top, t.w, VH - t.top);
        S.ctx.fillStyle = S.theme.edge;
        S.ctx.fillRect(t.x - 3, t.top, t.w + 6, 5);
        S.ctx.fillStyle = "rgba(0,0,0,.2)";
        for (let y = t.top + 12; y < VH; y += 14) S.ctx.fillRect(t.x + 4, y, t.w - 8, 4);
      }
    });
    S.birds.forEach((b) => {
      if (!b.active || b.dead) return;
      drawBird(S, b);
    });
    if (!S.boss) {
      drawFlag(S, S.levelWidth - 40, S.level.sea || 216);
    }
  }
}
