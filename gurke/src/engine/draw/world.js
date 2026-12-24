// @ts-check
// Zeichnen: Welt und Hindernisse (Boden, Strecke, Stacheln, Federn, Pickles, Schilder, Tür, Flagge, Nitro)
import { FLOOR } from "../constants.js";
import { trackY } from "../modes/car.js";

/** @param {Game} S */
export function drawPickles(S) {
  S.pickles.forEach((k) => {
    if (k.collected) return;
    const y = k.y + Math.sin(S.frame * 0.08 + k.x) * 2;
    S.ctx.save();
    S.ctx.translate(k.x, y);
    S.ctx.rotate(0.35);
    S.ctx.fillStyle = "rgba(127,214,107,.25)";
    S.ctx.beginPath();
    S.ctx.arc(0, 0, 10 + Math.sin(S.frame * 0.15) * 1.5, 0, 7);
    S.ctx.fill();
    S.ctx.fillStyle = "#3f8a2f";
    S.ctx.beginPath();
    S.ctx.ellipse(0, 0, 4.5, 8, 0, 0, 7);
    S.ctx.fill();
    S.ctx.fillStyle = "#6fbf4a";
    S.ctx.beginPath();
    S.ctx.ellipse(-1, -1, 3, 6.5, 0, 0, 7);
    S.ctx.fill();
    S.ctx.fillStyle = "#2a5f20";
    S.ctx.fillRect(-1, -5, 1, 1);
    S.ctx.fillRect(1, -1, 1, 1);
    S.ctx.fillRect(-1, 3, 1, 1);
    S.ctx.fillStyle = "rgba(255,255,255,.6)";
    S.ctx.fillRect(-2, -5, 1, 4);
    S.ctx.restore();
  });
}

/** @param {Game} S */
export function drawTramps(S) {
  S.trampolines.forEach((t) => {
    const q = t.squash > 0 ? Math.sin((t.squash / 12) * Math.PI) * 4 : 0,
      x = t.x - 13,
      y = t.y;
    S.ctx.fillStyle = "#7ef9ff";
    S.ctx.fillRect(x + 2, y - 7 + q, 2, 7 - q);
    S.ctx.fillRect(x + 22, y - 7 + q, 2, 7 - q);
    S.ctx.fillRect(x + 12, y - 6 + q, 2, 6 - q);
    S.ctx.fillStyle = "#1a0b2e";
    S.ctx.fillRect(x, y - 9 + q, 26, 3);
    S.ctx.fillStyle = S.frame % 20 < 10 ? "#ff4f9a" : "#ffffff";
    S.ctx.fillRect(x + 1, y - 10 + q, 24, 2);
  });
}

/** @param {Game} S */
export function drawGround(S) {
  S.floors.forEach((f) => {
    if (f.x + f.w < S.cameraX - 10 || f.x > S.cameraX + S.viewWidth + 10) return;
    S.ctx.fillStyle = f.trigger === -1 ? "#c77dff" : S.theme.ground;
    S.ctx.fillRect(f.x, f.y, f.w, f.h);
    S.ctx.fillStyle = "rgba(0,0,0,.12)";
    if (f.h > 20)
      for (let x = f.x + 6; x < f.x + f.w - 4; x += 18) S.ctx.fillRect(x, f.y + 12 + (((x / 18) | 0) % 2) * 14, 8, 4);
    S.ctx.fillStyle = S.theme.edge;
    if (f.isRoof) S.ctx.fillRect(f.x, f.y + f.h - 4, f.w, 4);
    else S.ctx.fillRect(f.x, f.y, f.w, 4);
    if (f.trigger === -1 && f.crumbleTimer) {
      S.ctx.fillStyle = "rgba(255,255,255,.5)";
      S.ctx.fillRect(f.x + (S.frame % 4), f.y, f.w - 3, 2);
    }
  });
}

/** @param {Game} S */
export function drawNitroBottles(S) {
  S.nitroBottles.forEach((b) => {
    if (b.collected || b.x < S.cameraX - 20 || b.x > S.cameraX + S.viewWidth + 20) return;
    const y = b.y + Math.sin(S.frame * 0.1 + b.x) * 2;
    S.ctx.fillStyle = `rgba(126,249,255,${0.18 + 0.1 * Math.sin(S.frame * 0.2)})`;
    S.ctx.beginPath();
    S.ctx.arc(b.x, y, 12, 0, 7);
    S.ctx.fill();
    S.ctx.fillStyle = "#1a5fd0";
    S.ctx.fillRect(b.x - 5, y - 7, 10, 15);
    S.ctx.fillStyle = "#4fa8ff";
    S.ctx.fillRect(b.x - 4, y - 6, 3, 13);
    S.ctx.fillStyle = "#cfd6e0";
    S.ctx.fillRect(b.x - 2, y - 11, 4, 4);
    S.ctx.fillStyle = "#ff4f2a";
    S.ctx.fillRect(b.x - 3, y - 12, 6, 2);
    S.ctx.fillStyle = "#ffffff";
    S.ctx.font = "bold 7px Nunito, sans-serif";
    S.ctx.textAlign = "center";
    S.ctx.fillText("N", b.x + 1, y + 4);
    S.ctx.textAlign = "left";
  });
}

/** @param {Game} S */
export function drawTrack(S) {
  S.track.forEach((s) => {
    S.ctx.fillStyle = S.theme.ground;
    S.ctx.beginPath();
    S.ctx.moveTo(s[0][0], 260);
    s.forEach((p) => S.ctx.lineTo(p[0], p[1]));
    S.ctx.lineTo(s[s.length - 1][0], 260);
    S.ctx.closePath();
    S.ctx.fill();
    S.ctx.strokeStyle = S.theme.edge;
    S.ctx.lineWidth = 4;
    S.ctx.beginPath();
    s.forEach((p, i) => (i ? S.ctx.lineTo(p[0], p[1] + 2) : S.ctx.moveTo(p[0], p[1] + 2)));
    S.ctx.stroke();
    S.ctx.strokeStyle = "rgba(255,255,255,.35)";
    S.ctx.lineWidth = 1;
    S.ctx.setLineDash([8, 10]);
    S.ctx.beginPath();
    s.forEach((p, i) => (i ? S.ctx.lineTo(p[0], p[1] + 12) : S.ctx.moveTo(p[0], p[1] + 12)));
    S.ctx.stroke();
    S.ctx.setLineDash([]);
    for (let i = 0; i < s.length - 1; i++) {
      const a = s[i],
        b = s[i + 1];
      if (b[1] < a[1] - 10 && b[0] > a[0]) {
        /* Schanze */ S.ctx.fillStyle = "#ffd23f";
        for (let k = 0; k < 3; k++) {
          const t = (k + 0.5) / 3,
            x = a[0] + (b[0] - a[0]) * t,
            y = a[1] + (b[1] - a[1]) * t;
          S.ctx.beginPath();
          S.ctx.moveTo(x - 4, y + 12);
          S.ctx.lineTo(x + 2, y + 7);
          S.ctx.lineTo(x - 4, y + 2);
          S.ctx.fill();
        }
      }
    }
  });
  S.obstacles.forEach((o) => {
    const y = trackY(S, o.x + 7) ?? FLOOR;
    if (o.kind === "fass") {
      S.ctx.fillStyle = "#c0392b";
      S.ctx.fillRect(o.x, y - 16, 14, 16);
      S.ctx.fillStyle = "#ffd23f";
      S.ctx.fillRect(o.x, y - 12, 14, 2);
      S.ctx.fillRect(o.x, y - 6, 14, 2);
      S.ctx.fillStyle = "#1a0b2e";
      S.ctx.font = "bold 7px sans-serif";
      S.ctx.fillText("☠", o.x + 3, y - 7);
    } else {
      S.ctx.fillStyle = "#ff7a1a";
      S.ctx.beginPath();
      S.ctx.moveTo(o.x, y);
      S.ctx.lineTo(o.x + 7, y - 16);
      S.ctx.lineTo(o.x + 14, y);
      S.ctx.fill();
      S.ctx.fillStyle = "#fff";
      S.ctx.fillRect(o.x + 4, y - 9, 6, 3);
    }
  });
  if (S.level.finish) {
    const fy = trackY(S, S.level.finish) ?? FLOOR;
    drawFlag(S, S.level.finish, fy);
  }
}

/** @param {Game} S */
export function drawFlag(S, x, y) {
  S.ctx.fillStyle = "#fff";
  S.ctx.fillRect(x, y - 60, 3, 60);
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 5; c++) {
      S.ctx.fillStyle = (r + c) % 2 ? "#1a0b2e" : "#ffffff";
      S.ctx.fillRect(x + 3 + c * 5, y - 60 + r * 5 + Math.sin(S.frame * 0.15 + c) * 1.5, 5, 5);
    }
}

/** @param {Game} S */
export function drawSpikes(S) {
  S.spikes.forEach((s) => {
    if (s.h <= 0) return;
    const y0 = S.mode === "car" ? (trackY(S, s.x + s.w / 2) ?? FLOOR) : s.y;
    S.ctx.fillStyle = "#e8e8ff";
    for (let x = s.x; x < s.x + s.w - 1; x += 8) {
      S.ctx.beginPath();
      S.ctx.moveTo(x, y0);
      S.ctx.lineTo(x + 4, y0 - s.h);
      S.ctx.lineTo(x + 8, y0);
      S.ctx.fill();
    }
    S.ctx.fillStyle = "rgba(255,79,154,.6)";
    for (let x = s.x; x < s.x + s.w - 1; x += 8) S.ctx.fillRect(x + 3, y0 - s.h, 2, 2);
  });
}

/* Hinweisschilder (Anleitung): [x, "Text"] – Holzschild auf einem Pfosten */
/** @param {Game} S */
export function drawSigns(S) {
  (S.level.signs || []).forEach(({ x, text: t }) => {
    if (x < S.cameraX - 120 || x > S.cameraX + S.viewWidth + 40) return;
    S.ctx.save();
    S.ctx.font = "bold 8px Nunito, sans-serif";
    const w = Math.max(40, S.ctx.measureText(t).width + 10),
      y = FLOOR - 46;
    S.ctx.fillStyle = "#6b3e1f";
    S.ctx.fillRect(x - 2, y + 14, 4, 32);
    S.ctx.fillStyle = "#c98a4b";
    S.ctx.fillRect(x - w / 2, y, w, 16);
    S.ctx.fillStyle = "#8a5a2b";
    S.ctx.fillRect(x - w / 2, y + 14, w, 2);
    S.ctx.fillStyle = "#2a1650";
    S.ctx.textAlign = "center";
    S.ctx.fillText(t, x, y + 11);
    S.ctx.restore();
  });
}

/** @param {Game} S */
export function drawDoor(S) {
  if (!S.door || S.mode === "car") return;
  if (S.boss && (S.boss.hp > 0 || S.boss.dead)) return;
  const glow = 0.4 + 0.3 * Math.sin(S.frame * 0.1);
  S.ctx.fillStyle = `rgba(255,210,63,${glow * 0.4})`;
  S.ctx.fillRect(S.door.x - 4, S.door.y - 32, 28, 32);
  S.ctx.fillStyle = "#ffd23f";
  S.ctx.fillRect(S.door.x, S.door.y - 28, 20, 28);
  S.ctx.fillStyle = "#1a0b2e";
  S.ctx.fillRect(S.door.x + 3, S.door.y - 25, 14, 25);
  S.ctx.fillStyle = "#ffd23f";
  S.ctx.fillRect(S.door.x + 13, S.door.y - 13, 2, 2);
  if (S.finished) {
    S.ctx.fillStyle = "#7fd66b";
    S.ctx.fillRect(S.door.x + 3, S.door.y - 25, 14, 25);
  }
}
