// Zeichnen: Spielfiguren (Gurke, Auto, Teppich), Gegner und Vögel
import { drawCape } from "../../levels/capes.ts";

export function drawBird(game: Game, b: Bird) {
  const flap = Math.sin(game.frame * 0.4 + b.phase) > 0,
    warn = b.kind === "d" && b.mode === 1;
  game.ctx.save();
  game.ctx.translate(b.x, b.y);
  if (b.kind === "d" && b.mode === 2) game.ctx.rotate(Math.atan2(b.vy, b.vx) + Math.PI);
  game.ctx.fillStyle = warn
    ? game.frame % 4 < 2
      ? "#ff4f2a"
      : "#ffd23f"
    : b.kind === "d"
      ? "#3a2a5a"
      : b.kind === "s"
        ? "#ff4f9a"
        : b.kind === "h"
          ? "#7a5a3a"
          : "#e8e8ff";
  game.ctx.beginPath();
  game.ctx.ellipse(0, 0, 9, 5, 0, 0, 7);
  game.ctx.fill();
  game.ctx.beginPath();
  game.ctx.moveTo(-2, -1);
  game.ctx.lineTo(4, flap ? -10 : 6);
  game.ctx.lineTo(7, -1);
  game.ctx.fill();
  game.ctx.fillStyle = "#ffd23f";
  game.ctx.beginPath();
  game.ctx.moveTo(-9, -1);
  game.ctx.lineTo(-14, 1);
  game.ctx.lineTo(-9, 2);
  game.ctx.fill();
  game.ctx.fillStyle = "#fff";
  game.ctx.fillRect(-7, -3, 3, 3);
  game.ctx.fillStyle = "#1a0b2e";
  game.ctx.fillRect(-7, -2, 1.5, 2);
  if (b.kind === "d") {
    game.ctx.fillStyle = "#1a0b2e";
    game.ctx.fillRect(-8, -5, 5, 1.5);
  }
  game.ctx.restore();
}

export function drawFoe(game: Game, o: Foe, y: number) {
  const x = o.x,
    sq = o.dead ? Math.max(0.15, 1 - o.dead / 10) : 1;
  game.ctx.save();
  game.ctx.translate(x + o.w / 2, y + o.h);
  game.ctx.scale(o.dead ? 1 + o.dead / 20 : 1, sq);
  game.ctx.translate(-x - o.w / 2, -y - o.h);
  if (o.kind === "zwiebel" || o.kind === "knoblauch") {
    const kn = o.kind === "knoblauch",
      w = Math.sin(game.frame * 0.3 + o.phase) * 1.5;
    game.ctx.fillStyle = kn ? "#f7f1e3" : "#e9d7ff";
    game.ctx.beginPath();
    game.ctx.ellipse(x + 9, y + 11, 9, 8, 0, 0, 7);
    game.ctx.fill();
    game.ctx.fillStyle = kn ? "#e6d6b4" : "#c77dff";
    game.ctx.beginPath();
    game.ctx.moveTo(x + 4, y + 5);
    game.ctx.quadraticCurveTo(x + 9, y - 6, x + 14, y + 5);
    game.ctx.fill();
    game.ctx.fillStyle = kn ? "#cfe3a0" : "#7fd66b";
    game.ctx.fillRect(x + 8, y - 6, 2, 6);
    if (kn) {
      game.ctx.strokeStyle = "rgba(170,140,100,.55)";
      game.ctx.beginPath();
      game.ctx.moveTo(x + 4, y + 6);
      game.ctx.quadraticCurveTo(x + 2, y + 14, x + 6, y + 18);
      game.ctx.moveTo(x + 14, y + 6);
      game.ctx.quadraticCurveTo(x + 16, y + 14, x + 12, y + 18);
      game.ctx.stroke();
    }
    game.ctx.strokeStyle = kn ? "rgba(170,140,100,.6)" : "rgba(160,100,220,.6)";
    game.ctx.beginPath();
    game.ctx.moveTo(x + 9, y + 3);
    game.ctx.lineTo(x + 9, y + 18);
    game.ctx.stroke();
    game.ctx.fillStyle = "#fff";
    game.ctx.fillRect(x + (o.dir < 0 ? 3 : 8), y + 8, 4, 4);
    game.ctx.fillRect(x + (o.dir < 0 ? 9 : 13), y + 8, 3, 4);
    game.ctx.fillStyle = "#1a0b2e";
    game.ctx.fillRect(x + (o.dir < 0 ? 3 : 10), y + 9, 2, 3);
    game.ctx.fillRect(x + (o.dir < 0 ? 9 : 14), y + 9, 2, 3);
    game.ctx.fillStyle = "#7ef9ff";
    game.ctx.fillRect(x + (o.dir < 0 ? 4 : 11), y + 13 + (game.frame % 20) / 5, 1, 2);
    game.ctx.fillStyle = "#8a5a2a";
    game.ctx.fillRect(x + 4 + w, y + 18, 3, 2);
    game.ctx.fillRect(x + 11 - w, y + 18, 3, 2);
  } else if (o.kind === "igel") {
    game.ctx.fillStyle = "#5a3a2a";
    game.ctx.beginPath();
    for (let k = 0; k <= 8; k++) {
      const a = Math.PI + (k * Math.PI) / 8,
        r = k % 2 ? 6 : 12;
      game.ctx.lineTo(x + 9 + Math.cos(a) * r, y + 16 + Math.sin(a) * r);
    }
    game.ctx.fill();
    game.ctx.fillStyle = "#e8e8ff";
    for (let k = 1; k < 8; k += 2) {
      const a = Math.PI + (k * Math.PI) / 8;
      game.ctx.fillRect(x + 9 + Math.cos(a) * 11 - 1, y + 16 + Math.sin(a) * 11 - 1, 2, 2);
    }
    game.ctx.fillStyle = "#d9a070";
    game.ctx.beginPath();
    game.ctx.ellipse(x + (o.dir < 0 ? 3 : 15), y + 14, 5, 4, 0, 0, 7);
    game.ctx.fill();
    game.ctx.fillStyle = "#1a0b2e";
    game.ctx.fillRect(x + (o.dir < 0 ? 0 : 17), y + 13, 2, 2);
    game.ctx.fillRect(x + (o.dir < 0 ? 3 : 14), y + 11, 2, 2);
  } else if (o.kind === "tomatino") {
    const b = Math.abs(Math.sin(game.frame * 0.25 + o.phase)) * 2; /* kleine laufende Tomate */
    game.ctx.fillStyle = "#e8323c";
    game.ctx.beginPath();
    game.ctx.ellipse(x + 7, y + 8 - b, 7, 6, 0, 0, 7);
    game.ctx.fill();
    game.ctx.fillStyle = "#ff8a8a";
    game.ctx.fillRect(x + 3, y + 4 - b, 3, 2);
    game.ctx.fillStyle = "#3fae4f";
    game.ctx.fillRect(x + 5, y + 1 - b, 5, 2);
    game.ctx.fillRect(x + 7, y - 1 - b, 1, 2);
    game.ctx.fillStyle = "#fff";
    game.ctx.fillRect(x + (o.dir < 0 ? 2 : 7), y + 6 - b, 3, 3);
    game.ctx.fillStyle = "#1a0b2e";
    game.ctx.fillRect(x + (o.dir < 0 ? 2 : 8), y + 7 - b, 2, 2);
    game.ctx.fillStyle = "#8a1a1a";
    game.ctx.fillRect(x + 2 + (game.frame % 10 < 5 ? 0 : 2), y + 13, 3, 1);
    game.ctx.fillRect(x + 8 + (game.frame % 10 < 5 ? 2 : 0), y + 13, 3, 1);
  } else if (o.kind === "biene") {
    game.ctx.fillStyle = "#ffd23f";
    game.ctx.beginPath();
    game.ctx.ellipse(x + 8, y + 8, 8, 6, 0, 0, 7);
    game.ctx.fill();
    game.ctx.fillStyle = "#1a0b2e";
    game.ctx.fillRect(x + 6, y + 2, 2, 12);
    game.ctx.fillRect(x + 10, y + 2, 2, 12);
    game.ctx.fillStyle = "rgba(255,255,255,.7)";
    game.ctx.beginPath();
    game.ctx.ellipse(x + 6, y + (game.frame % 4 < 2 ? 0 : 2), 4, 3, 0, 0, 7);
    game.ctx.ellipse(x + 11, y + (game.frame % 4 < 2 ? 0 : 2), 4, 3, 0, 0, 7);
    game.ctx.fill();
    game.ctx.fillStyle = "#1a0b2e";
    game.ctx.fillRect(x + (o.dir < 0 ? 1 : 13), y + 6, 2, 2);
    game.ctx.beginPath();
    game.ctx.moveTo(x + (o.dir < 0 ? 16 : 0), y + 8);
    game.ctx.lineTo(x + (o.dir < 0 ? 20 : -4), y + 9);
    game.ctx.lineTo(x + (o.dir < 0 ? 16 : 0), y + 10);
    game.ctx.fill();
  }
  game.ctx.restore();
}

/* Gurke, 16 x 24 */
export function gurke(
  game: Game,
  x: number,
  y: number,
  f: number,
  o: { run?: number; v?: number; happy?: number | boolean; dead?: number | boolean },
) {
  o = o || {};
  if (game.cape) drawCape(game.ctx, x, y, f, game.cape, game.frame, o.v == null ? 1 : o.v);
  const r = (c, a, b, w, h) => {
    game.ctx.fillStyle = c;
    game.ctx.fillRect(f > 0 ? x + a : x + 16 - a - w, y + b, w, h);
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

/* Laufphase weiterzählen (früher in drawPlayer; steht im Zustand, daher unabhängig davon, wer zeichnet) */
export function advanceRunPhase(game: Game) {
  if (game.dead) return;
  if (game.mode === "car" || game.mode === "fly") return;
  if (game.finished && game.door) return;
  if (game.player.onGround && Math.abs(game.player.vx) > 0.5) game.player.runPhase += 0.35;
}

export function drawPlayer(game: Game) {
  if (game.dead) {
    if (game.dead < 66) {
      game.ctx.save();
      game.ctx.translate(game.player.dx, game.player.dy);
      game.ctx.rotate(game.player.rotation);
      game.ctx.translate(-8, -12);
      gurke(game, 0, 0, 1, { dead: 1 });
      game.ctx.restore();
    }
    return;
  }
  if (game.mode === "car") return drawCar(game);
  if (game.mode === "fly") return drawCarpet(game);
  if (game.finished && game.door) {
    const t = Math.min(1, game.finishTimer / 30);
    game.ctx.save();
    game.ctx.globalAlpha = 1 - t;
    game.ctx.translate(game.player.x + 8, game.player.y + 24);
    game.ctx.scale(1 - t * 0.6, 1 - t * 0.6);
    game.ctx.translate(-game.player.x - 8, -game.player.y - 24);
    gurke(game, game.player.x, game.player.y, game.player.facing, { happy: 1 });
    game.ctx.restore();
    return;
  }
  const sx =
      game.player.squash > 0
        ? 1 + game.player.squash * 0.04
        : game.player.squash < 0
          ? 1 + game.player.squash * 0.025
          : 1,
    sy = 1 / sx;
  game.ctx.save();
  if (game.gravityDir < 0) {
    game.ctx.translate(0, 2 * game.player.y + game.player.h);
    game.ctx.scale(1, -1);
  }
  game.ctx.translate(game.player.x + 8, game.player.y + 24);
  game.ctx.scale(sx, sy);
  game.ctx.translate(-game.player.x - 8, -game.player.y - 24);
  if (game.megaTimer > 0 && !(game.megaTimer < 120 && game.frame % 10 < 5)) {
    game.ctx.translate(game.player.x, game.player.y);
    game.ctx.scale(3, 3);
    game.ctx.translate(-game.player.x, -game.player.y);
  }
  if (game.player.spinTimer > 0) {
    game.ctx.translate(game.player.x + 8, game.player.y + 12);
    game.ctx.rotate(((game.player.facing * (16 - game.player.spinTimer)) / 16) * Math.PI * 2);
    game.ctx.translate(-game.player.x - 8, -game.player.y - 12);
  }
  gurke(
    game,
    game.player.x,
    game.player.y +
      (game.player.onGround && Math.abs(game.player.vx) > 0.5 ? -Math.abs(Math.sin(game.player.runPhase)) * 1.5 : 0),
    game.player.facing,
    {
      run: game.player.onGround && Math.abs(game.player.vx) > 0.5 ? game.player.runPhase : 0,
      v: game.player.gliding ? 1.6 : Math.abs(game.player.vx) / 2.5 + (game.player.onGround ? 0 : 0.5),
    },
  );
  game.ctx.restore();
}

export function drawCar(game: Game) {
  game.ctx.save();
  game.ctx.translate(game.car.x, game.car.y);
  game.ctx.rotate(game.car.angle);
  if (game.car.boost) {
    for (let k = 0; k < 3; k++) {
      game.ctx.fillStyle = ["#7ef9ff", "#ffffff", "#ffd23f"][k];
      game.ctx.beginPath();
      game.ctx.moveTo(-17, -9);
      game.ctx.lineTo(-30 - k * 6 - Math.random() * 8, -6);
      game.ctx.lineTo(-17, -3);
      game.ctx.fill();
    }
  }
  /* blaues, flaches Sport-Coupé der frühen 90er: lange Keilform, tiefe Nase, flache Glaskuppel, kurzes Heck mit Abrisskante */
  game.ctx.fillStyle = "#1f4fd8";
  game.ctx.beginPath();
  game.ctx.moveTo(-23, -5);
  game.ctx.lineTo(-23, -10.5);
  game.ctx.lineTo(-22, -12.5);
  game.ctx.lineTo(-15, -12.5);
  game.ctx.quadraticCurveTo(-11, -18.5, -2, -18.8);
  game.ctx.quadraticCurveTo(3, -18.8, 8, -13);
  game.ctx.lineTo(22, -10);
  game.ctx.quadraticCurveTo(25, -9.5, 25, -7);
  game.ctx.lineTo(24, -5);
  game.ctx.closePath();
  game.ctx.fill();
  game.ctx.fillStyle = "#4f7ff0";
  game.ctx.fillRect(-22, -11, 44, 1.2); /* Lichtkante */
  game.ctx.fillStyle = "#12308a";
  game.ctx.fillRect(-22, -6.5, 46, 2); /* Schweller */
  game.ctx.save();
  game.ctx.beginPath();
  game.ctx.moveTo(-14, -12.6);
  game.ctx.quadraticCurveTo(-10.5, -17.6, -2, -17.8);
  game.ctx.quadraticCurveTo(2.5, -17.8, 6.5, -12.8);
  game.ctx.closePath();
  game.ctx.clip();
  game.ctx.fillStyle = "#1a1640";
  game.ctx.fillRect(-15, -19, 22, 7);
  game.ctx.save();
  game.ctx.translate(-7, -20.5);
  game.ctx.scale(0.62, 0.62);
  gurke(game, 0, 0, 1, { happy: game.car.boost });
  game.ctx.restore(); /* Gurke am Steuer */
  game.ctx.fillStyle = "rgba(126,249,255,.12)";
  game.ctx.fillRect(-15, -19, 22, 7);
  game.ctx.fillStyle = "rgba(255,255,255,.45)";
  game.ctx.beginPath();
  game.ctx.moveTo(1, -17.6);
  game.ctx.lineTo(3.5, -17.6);
  game.ctx.lineTo(-0.5, -12.8);
  game.ctx.lineTo(-3, -12.8);
  game.ctx.fill();
  game.ctx.fillStyle = "#1f4fd8";
  game.ctx.fillRect(-9.5, -18, 1.5, 6);
  game.ctx.restore(); /* B-Säule */
  game.ctx.fillStyle = "#0d2470";
  game.ctx.fillRect(-8.5, -12, 1, 6);
  game.ctx.fillRect(-12, -10.5, 3, 0.8); /* Türfuge, Griff */
  game.ctx.fillStyle = "#fff3b0";
  game.ctx.fillRect(19, -9.6, 5.5, 1.3);
  game.ctx.fillStyle = "#ff3a3a";
  game.ctx.fillRect(-23, -10.5, 1.8, 3);
  game.ctx.fillStyle = "#cfd6e6";
  game.ctx.fillRect(23, -5.8, 2, 0.8);
  game.ctx.fillRect(-23, -5.8, 2, 0.8);
  [-14, 15].forEach((wx) => {
    game.ctx.save();
    game.ctx.translate(wx, -4);
    game.ctx.rotate(game.car.wheelAngle);
    game.ctx.fillStyle = "#111";
    game.ctx.beginPath();
    game.ctx.arc(0, 0, 4.6, 0, 7);
    game.ctx.fill();
    game.ctx.fillStyle = "#cfd6e6";
    game.ctx.beginPath();
    game.ctx.arc(0, 0, 3, 0, 7);
    game.ctx.fill();
    game.ctx.fillStyle = "#555";
    for (let k = 0; k < 5; k++) {
      const a2 = k * 1.2566;
      game.ctx.fillRect(Math.cos(a2) * 1.8 - 0.6, Math.sin(a2) * 1.8 - 0.6, 1.2, 1.2);
    }
    game.ctx.restore();
  });
  game.ctx.restore();
}

export function drawCarpet(game: Game) {
  const x = game.player.x,
    y = game.player.y;
  game.ctx.save();
  game.ctx.translate(x + 17, y + 20);
  game.ctx.rotate(game.player.tilt);
  game.ctx.translate(-x - 17, -y - 20);
  game.ctx.save();
  game.ctx.translate(x + 9, y - 4);
  game.ctx.scale(0.9, 0.9);
  gurke(game, 0, 0, 1, { happy: game.keys.J });
  game.ctx.restore();
  for (let i = 0; i < 34; i += 2) {
    const wy = Math.sin(game.frame * 0.25 - i * 0.3) * 2;
    game.ctx.fillStyle = (i / 2) % 2 ? "#c0392b" : "#e2574c";
    game.ctx.fillRect(x + i, y + 18 + wy, 2, 6);
    game.ctx.fillStyle = "#ffd23f";
    game.ctx.fillRect(x + i, y + 18 + wy, 2, 1);
    game.ctx.fillRect(x + i, y + 23 + wy, 2, 1);
  }
  game.ctx.fillStyle = "#ffd23f";
  const w0 = Math.sin(game.frame * 0.25) * 2,
    w1 = Math.sin(game.frame * 0.25 - 10) * 2;
  game.ctx.fillRect(x - 3, y + 20 + w0, 3, 1);
  game.ctx.fillRect(x - 3, y + 22 + w0, 3, 1);
  game.ctx.fillRect(x + 34, y + 20 + w1, 3, 1);
  game.ctx.fillRect(x + 34, y + 22 + w1, 3, 1);
  game.ctx.restore();
}
