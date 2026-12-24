// @ts-check
// Zeichnen: Spielfiguren (Gurke, Auto, Teppich), Gegner und Vögel
import { drawCape } from "../../levels/capes.js";

/**
 * @param {Game} S
 * @param {Bird} b
 */
export function drawBird(S, b) {
  const flap = Math.sin(S.frame * 0.4 + b.phase) > 0,
    warn = b.kind === "d" && b.mode === 1;
  S.ctx.save();
  S.ctx.translate(b.x, b.y);
  if (b.kind === "d" && b.mode === 2) S.ctx.rotate(Math.atan2(b.vy, b.vx) + Math.PI);
  S.ctx.fillStyle = warn
    ? S.frame % 4 < 2
      ? "#ff4f2a"
      : "#ffd23f"
    : b.kind === "d"
      ? "#3a2a5a"
      : b.kind === "s"
        ? "#ff4f9a"
        : b.kind === "h"
          ? "#7a5a3a"
          : "#e8e8ff";
  S.ctx.beginPath();
  S.ctx.ellipse(0, 0, 9, 5, 0, 0, 7);
  S.ctx.fill();
  S.ctx.beginPath();
  S.ctx.moveTo(-2, -1);
  S.ctx.lineTo(4, flap ? -10 : 6);
  S.ctx.lineTo(7, -1);
  S.ctx.fill();
  S.ctx.fillStyle = "#ffd23f";
  S.ctx.beginPath();
  S.ctx.moveTo(-9, -1);
  S.ctx.lineTo(-14, 1);
  S.ctx.lineTo(-9, 2);
  S.ctx.fill();
  S.ctx.fillStyle = "#fff";
  S.ctx.fillRect(-7, -3, 3, 3);
  S.ctx.fillStyle = "#1a0b2e";
  S.ctx.fillRect(-7, -2, 1.5, 2);
  if (b.kind === "d") {
    S.ctx.fillStyle = "#1a0b2e";
    S.ctx.fillRect(-8, -5, 5, 1.5);
  }
  S.ctx.restore();
}

/**
 * @param {Game} S
 * @param {Foe} o
 * @param {number} y
 */
export function drawFoe(S, o, y) {
  const x = o.x,
    sq = o.dead ? Math.max(0.15, 1 - o.dead / 10) : 1;
  S.ctx.save();
  S.ctx.translate(x + o.w / 2, y + o.h);
  S.ctx.scale(o.dead ? 1 + o.dead / 20 : 1, sq);
  S.ctx.translate(-x - o.w / 2, -y - o.h);
  if (o.kind === "zwiebel" || o.kind === "knoblauch") {
    const kn = o.kind === "knoblauch",
      w = Math.sin(S.frame * 0.3 + o.phase) * 1.5;
    S.ctx.fillStyle = kn ? "#f7f1e3" : "#e9d7ff";
    S.ctx.beginPath();
    S.ctx.ellipse(x + 9, y + 11, 9, 8, 0, 0, 7);
    S.ctx.fill();
    S.ctx.fillStyle = kn ? "#e6d6b4" : "#c77dff";
    S.ctx.beginPath();
    S.ctx.moveTo(x + 4, y + 5);
    S.ctx.quadraticCurveTo(x + 9, y - 6, x + 14, y + 5);
    S.ctx.fill();
    S.ctx.fillStyle = kn ? "#cfe3a0" : "#7fd66b";
    S.ctx.fillRect(x + 8, y - 6, 2, 6);
    if (kn) {
      S.ctx.strokeStyle = "rgba(170,140,100,.55)";
      S.ctx.beginPath();
      S.ctx.moveTo(x + 4, y + 6);
      S.ctx.quadraticCurveTo(x + 2, y + 14, x + 6, y + 18);
      S.ctx.moveTo(x + 14, y + 6);
      S.ctx.quadraticCurveTo(x + 16, y + 14, x + 12, y + 18);
      S.ctx.stroke();
    }
    S.ctx.strokeStyle = kn ? "rgba(170,140,100,.6)" : "rgba(160,100,220,.6)";
    S.ctx.beginPath();
    S.ctx.moveTo(x + 9, y + 3);
    S.ctx.lineTo(x + 9, y + 18);
    S.ctx.stroke();
    S.ctx.fillStyle = "#fff";
    S.ctx.fillRect(x + (o.dir < 0 ? 3 : 8), y + 8, 4, 4);
    S.ctx.fillRect(x + (o.dir < 0 ? 9 : 13), y + 8, 3, 4);
    S.ctx.fillStyle = "#1a0b2e";
    S.ctx.fillRect(x + (o.dir < 0 ? 3 : 10), y + 9, 2, 3);
    S.ctx.fillRect(x + (o.dir < 0 ? 9 : 14), y + 9, 2, 3);
    S.ctx.fillStyle = "#7ef9ff";
    S.ctx.fillRect(x + (o.dir < 0 ? 4 : 11), y + 13 + (S.frame % 20) / 5, 1, 2);
    S.ctx.fillStyle = "#8a5a2a";
    S.ctx.fillRect(x + 4 + w, y + 18, 3, 2);
    S.ctx.fillRect(x + 11 - w, y + 18, 3, 2);
  } else if (o.kind === "igel") {
    S.ctx.fillStyle = "#5a3a2a";
    S.ctx.beginPath();
    for (let k = 0; k <= 8; k++) {
      const a = Math.PI + (k * Math.PI) / 8,
        r = k % 2 ? 6 : 12;
      S.ctx.lineTo(x + 9 + Math.cos(a) * r, y + 16 + Math.sin(a) * r);
    }
    S.ctx.fill();
    S.ctx.fillStyle = "#e8e8ff";
    for (let k = 1; k < 8; k += 2) {
      const a = Math.PI + (k * Math.PI) / 8;
      S.ctx.fillRect(x + 9 + Math.cos(a) * 11 - 1, y + 16 + Math.sin(a) * 11 - 1, 2, 2);
    }
    S.ctx.fillStyle = "#d9a070";
    S.ctx.beginPath();
    S.ctx.ellipse(x + (o.dir < 0 ? 3 : 15), y + 14, 5, 4, 0, 0, 7);
    S.ctx.fill();
    S.ctx.fillStyle = "#1a0b2e";
    S.ctx.fillRect(x + (o.dir < 0 ? 0 : 17), y + 13, 2, 2);
    S.ctx.fillRect(x + (o.dir < 0 ? 3 : 14), y + 11, 2, 2);
  } else if (o.kind === "tomatino") {
    const b = Math.abs(Math.sin(S.frame * 0.25 + o.phase)) * 2; /* kleine laufende Tomate */
    S.ctx.fillStyle = "#e8323c";
    S.ctx.beginPath();
    S.ctx.ellipse(x + 7, y + 8 - b, 7, 6, 0, 0, 7);
    S.ctx.fill();
    S.ctx.fillStyle = "#ff8a8a";
    S.ctx.fillRect(x + 3, y + 4 - b, 3, 2);
    S.ctx.fillStyle = "#3fae4f";
    S.ctx.fillRect(x + 5, y + 1 - b, 5, 2);
    S.ctx.fillRect(x + 7, y - 1 - b, 1, 2);
    S.ctx.fillStyle = "#fff";
    S.ctx.fillRect(x + (o.dir < 0 ? 2 : 7), y + 6 - b, 3, 3);
    S.ctx.fillStyle = "#1a0b2e";
    S.ctx.fillRect(x + (o.dir < 0 ? 2 : 8), y + 7 - b, 2, 2);
    S.ctx.fillStyle = "#8a1a1a";
    S.ctx.fillRect(x + 2 + (S.frame % 10 < 5 ? 0 : 2), y + 13, 3, 1);
    S.ctx.fillRect(x + 8 + (S.frame % 10 < 5 ? 2 : 0), y + 13, 3, 1);
  } else if (o.kind === "biene") {
    S.ctx.fillStyle = "#ffd23f";
    S.ctx.beginPath();
    S.ctx.ellipse(x + 8, y + 8, 8, 6, 0, 0, 7);
    S.ctx.fill();
    S.ctx.fillStyle = "#1a0b2e";
    S.ctx.fillRect(x + 6, y + 2, 2, 12);
    S.ctx.fillRect(x + 10, y + 2, 2, 12);
    S.ctx.fillStyle = "rgba(255,255,255,.7)";
    S.ctx.beginPath();
    S.ctx.ellipse(x + 6, y + (S.frame % 4 < 2 ? 0 : 2), 4, 3, 0, 0, 7);
    S.ctx.ellipse(x + 11, y + (S.frame % 4 < 2 ? 0 : 2), 4, 3, 0, 0, 7);
    S.ctx.fill();
    S.ctx.fillStyle = "#1a0b2e";
    S.ctx.fillRect(x + (o.dir < 0 ? 1 : 13), y + 6, 2, 2);
    S.ctx.beginPath();
    S.ctx.moveTo(x + (o.dir < 0 ? 16 : 0), y + 8);
    S.ctx.lineTo(x + (o.dir < 0 ? 20 : -4), y + 9);
    S.ctx.lineTo(x + (o.dir < 0 ? 16 : 0), y + 10);
    S.ctx.fill();
  }
  S.ctx.restore();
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
  if (S.cape) drawCape(S.ctx, x, y, f, S.cape, S.frame, o.v == null ? 1 : o.v);
  const r = (c, a, b, w, h) => {
    S.ctx.fillStyle = c;
    S.ctx.fillRect(f > 0 ? x + a : x + 16 - a - w, y + b, w, h);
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
      S.ctx.save();
      S.ctx.translate(S.player.dx, S.player.dy);
      S.ctx.rotate(S.player.rotation);
      S.ctx.translate(-8, -12);
      gurke(S, 0, 0, 1, { dead: 1 });
      S.ctx.restore();
    }
    return;
  }
  if (S.mode === "car") return drawCar(S);
  if (S.mode === "fly") return drawCarpet(S);
  if (S.finished && S.door) {
    const t = Math.min(1, S.finishTimer / 30);
    S.ctx.save();
    S.ctx.globalAlpha = 1 - t;
    S.ctx.translate(S.player.x + 8, S.player.y + 24);
    S.ctx.scale(1 - t * 0.6, 1 - t * 0.6);
    S.ctx.translate(-S.player.x - 8, -S.player.y - 24);
    gurke(S, S.player.x, S.player.y, S.player.facing, { happy: 1 });
    S.ctx.restore();
    return;
  }
  const sx = S.player.squash > 0 ? 1 + S.player.squash * 0.04 : S.player.squash < 0 ? 1 + S.player.squash * 0.025 : 1,
    sy = 1 / sx;
  if (S.player.onGround && Math.abs(S.player.vx) > 0.5) S.player.runPhase += 0.35;
  S.ctx.save();
  if (S.gravityDir < 0) {
    S.ctx.translate(0, 2 * S.player.y + S.player.h);
    S.ctx.scale(1, -1);
  }
  S.ctx.translate(S.player.x + 8, S.player.y + 24);
  S.ctx.scale(sx, sy);
  S.ctx.translate(-S.player.x - 8, -S.player.y - 24);
  if (S.megaTimer > 0 && !(S.megaTimer < 120 && S.frame % 10 < 5)) {
    S.ctx.translate(S.player.x, S.player.y);
    S.ctx.scale(3, 3);
    S.ctx.translate(-S.player.x, -S.player.y);
  }
  if (S.player.spinTimer > 0) {
    S.ctx.translate(S.player.x + 8, S.player.y + 12);
    S.ctx.rotate(((S.player.facing * (16 - S.player.spinTimer)) / 16) * Math.PI * 2);
    S.ctx.translate(-S.player.x - 8, -S.player.y - 12);
  }
  gurke(
    S,
    S.player.x,
    S.player.y + (S.player.onGround && Math.abs(S.player.vx) > 0.5 ? -Math.abs(Math.sin(S.player.runPhase)) * 1.5 : 0),
    S.player.facing,
    {
      run: S.player.onGround && Math.abs(S.player.vx) > 0.5 ? S.player.runPhase : 0,
      v: S.player.gliding ? 1.6 : Math.abs(S.player.vx) / 2.5 + (S.player.onGround ? 0 : 0.5),
    },
  );
  S.ctx.restore();
}

/** @param {Game} S */
export function drawCar(S) {
  S.ctx.save();
  S.ctx.translate(S.car.x, S.car.y);
  S.ctx.rotate(S.car.angle);
  if (S.car.boost) {
    for (let k = 0; k < 3; k++) {
      S.ctx.fillStyle = ["#7ef9ff", "#ffffff", "#ffd23f"][k];
      S.ctx.beginPath();
      S.ctx.moveTo(-17, -9);
      S.ctx.lineTo(-30 - k * 6 - Math.random() * 8, -6);
      S.ctx.lineTo(-17, -3);
      S.ctx.fill();
    }
  }
  /* blaues, flaches Sport-Coupé der frühen 90er: lange Keilform, tiefe Nase, flache Glaskuppel, kurzes Heck mit Abrisskante */
  S.ctx.fillStyle = "#1f4fd8";
  S.ctx.beginPath();
  S.ctx.moveTo(-23, -5);
  S.ctx.lineTo(-23, -10.5);
  S.ctx.lineTo(-22, -12.5);
  S.ctx.lineTo(-15, -12.5);
  S.ctx.quadraticCurveTo(-11, -18.5, -2, -18.8);
  S.ctx.quadraticCurveTo(3, -18.8, 8, -13);
  S.ctx.lineTo(22, -10);
  S.ctx.quadraticCurveTo(25, -9.5, 25, -7);
  S.ctx.lineTo(24, -5);
  S.ctx.closePath();
  S.ctx.fill();
  S.ctx.fillStyle = "#4f7ff0";
  S.ctx.fillRect(-22, -11, 44, 1.2); /* Lichtkante */
  S.ctx.fillStyle = "#12308a";
  S.ctx.fillRect(-22, -6.5, 46, 2); /* Schweller */
  S.ctx.save();
  S.ctx.beginPath();
  S.ctx.moveTo(-14, -12.6);
  S.ctx.quadraticCurveTo(-10.5, -17.6, -2, -17.8);
  S.ctx.quadraticCurveTo(2.5, -17.8, 6.5, -12.8);
  S.ctx.closePath();
  S.ctx.clip();
  S.ctx.fillStyle = "#1a1640";
  S.ctx.fillRect(-15, -19, 22, 7);
  S.ctx.save();
  S.ctx.translate(-7, -20.5);
  S.ctx.scale(0.62, 0.62);
  gurke(S, 0, 0, 1, { happy: S.car.boost });
  S.ctx.restore(); /* Gurke am Steuer */
  S.ctx.fillStyle = "rgba(126,249,255,.12)";
  S.ctx.fillRect(-15, -19, 22, 7);
  S.ctx.fillStyle = "rgba(255,255,255,.45)";
  S.ctx.beginPath();
  S.ctx.moveTo(1, -17.6);
  S.ctx.lineTo(3.5, -17.6);
  S.ctx.lineTo(-0.5, -12.8);
  S.ctx.lineTo(-3, -12.8);
  S.ctx.fill();
  S.ctx.fillStyle = "#1f4fd8";
  S.ctx.fillRect(-9.5, -18, 1.5, 6);
  S.ctx.restore(); /* B-Säule */
  S.ctx.fillStyle = "#0d2470";
  S.ctx.fillRect(-8.5, -12, 1, 6);
  S.ctx.fillRect(-12, -10.5, 3, 0.8); /* Türfuge, Griff */
  S.ctx.fillStyle = "#fff3b0";
  S.ctx.fillRect(19, -9.6, 5.5, 1.3);
  S.ctx.fillStyle = "#ff3a3a";
  S.ctx.fillRect(-23, -10.5, 1.8, 3);
  S.ctx.fillStyle = "#cfd6e6";
  S.ctx.fillRect(23, -5.8, 2, 0.8);
  S.ctx.fillRect(-23, -5.8, 2, 0.8);
  [-14, 15].forEach((wx) => {
    S.ctx.save();
    S.ctx.translate(wx, -4);
    S.ctx.rotate(S.car.wheelAngle);
    S.ctx.fillStyle = "#111";
    S.ctx.beginPath();
    S.ctx.arc(0, 0, 4.6, 0, 7);
    S.ctx.fill();
    S.ctx.fillStyle = "#cfd6e6";
    S.ctx.beginPath();
    S.ctx.arc(0, 0, 3, 0, 7);
    S.ctx.fill();
    S.ctx.fillStyle = "#555";
    for (let k = 0; k < 5; k++) {
      const a2 = k * 1.2566;
      S.ctx.fillRect(Math.cos(a2) * 1.8 - 0.6, Math.sin(a2) * 1.8 - 0.6, 1.2, 1.2);
    }
    S.ctx.restore();
  });
  S.ctx.restore();
}

/** @param {Game} S */
export function drawCarpet(S) {
  const x = S.player.x,
    y = S.player.y;
  S.ctx.save();
  S.ctx.translate(x + 17, y + 20);
  S.ctx.rotate(S.player.tilt);
  S.ctx.translate(-x - 17, -y - 20);
  S.ctx.save();
  S.ctx.translate(x + 9, y - 4);
  S.ctx.scale(0.9, 0.9);
  gurke(S, 0, 0, 1, { happy: S.keys.J });
  S.ctx.restore();
  for (let i = 0; i < 34; i += 2) {
    const wy = Math.sin(S.frame * 0.25 - i * 0.3) * 2;
    S.ctx.fillStyle = (i / 2) % 2 ? "#c0392b" : "#e2574c";
    S.ctx.fillRect(x + i, y + 18 + wy, 2, 6);
    S.ctx.fillStyle = "#ffd23f";
    S.ctx.fillRect(x + i, y + 18 + wy, 2, 1);
    S.ctx.fillRect(x + i, y + 23 + wy, 2, 1);
  }
  S.ctx.fillStyle = "#ffd23f";
  const w0 = Math.sin(S.frame * 0.25) * 2,
    w1 = Math.sin(S.frame * 0.25 - 10) * 2;
  S.ctx.fillRect(x - 3, y + 20 + w0, 3, 1);
  S.ctx.fillRect(x - 3, y + 22 + w0, 3, 1);
  S.ctx.fillRect(x + 34, y + 20 + w1, 3, 1);
  S.ctx.fillRect(x + 34, y + 22 + w1, 3, 1);
  S.ctx.restore();
}
