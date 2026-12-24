// @ts-check
// Zeichnen: Welt und Hindernisse (Boden, Strecke, Stacheln, Federn, Pickles, Schilder, Tür, Flagge, Nitro)
import { FLOOR } from "../constants.js";
import { trackY } from "../modes/car.js";

/** @param {Game} S */
export function drawPickles(S) {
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

/** @param {Game} S */
export function drawTramps(S) {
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

/** @param {Game} S */
export function drawGround(S) {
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

/** @param {Game} S */
export function drawNitroBottles(S) {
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

/** @param {Game} S */
export function drawTrack(S) {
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

/** @param {Game} S */
export function drawFlag(S, x, y) {
  S.cx.fillStyle = "#fff";
  S.cx.fillRect(x, y - 60, 3, 60);
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 5; c++) {
      S.cx.fillStyle = (r + c) % 2 ? "#1a0b2e" : "#ffffff";
      S.cx.fillRect(x + 3 + c * 5, y - 60 + r * 5 + Math.sin(S.fr * 0.15 + c) * 1.5, 5, 5);
    }
}

/** @param {Game} S */
export function drawSpikes(S) {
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

/* Hinweisschilder (Anleitung): [x, "Text"] – Holzschild auf einem Pfosten */
/** @param {Game} S */
export function drawSigns(S) {
  (S.L.signs || []).forEach(({ x, text: t }) => {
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

/** @param {Game} S */
export function drawDoor(S) {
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
