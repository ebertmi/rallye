// @ts-check
// Zeichnen: Spielfiguren (Gurke, Auto, Teppich), Gegner und Vögel
import { drawCape } from "../../levels/capes.js";

/**
 * @param {Game} S
 * @param {Bird} b
 */
export function drawBird(S, b) {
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

/**
 * @param {Game} S
 * @param {Foe} o
 * @param {number} y
 */
export function drawFoe(S, o, y) {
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

/* Gurke, 16 x 24 */
/**
 * @param {Game} S
 * @param {number} x
 * @param {number} y
 * @param {number} f
 * @param {{ run?: number, v?: number, happy?: number | boolean, dead?: number | boolean }} [o]
 */
export function gurke(S, x, y, f, o) {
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

/** @param {Game} S */
export function drawPlayer(S) {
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

/** @param {Game} S */
export function drawCar(S) {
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

/** @param {Game} S */
export function drawCarpet(S) {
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
