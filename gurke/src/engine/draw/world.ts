// Zeichnen: Welt und Hindernisse (Boden, Strecke, Stacheln, Federn, Pickles, Schilder, Tür, Flagge, Nitro)
import { floorY } from "../constants.ts";
import { trackY } from "../modes/car.ts";

export function drawPickles(game: Game) {
  if (game.nativeViews.has("pickles")) return;
  game.pickles.forEach((k) => {
    if (k.collected) return;
    const y = k.y + Math.sin(game.frame * 0.08 + k.x) * 2;
    game.ctx.save();
    game.ctx.translate(k.x, y);
    game.ctx.rotate(0.35);
    game.ctx.fillStyle = "rgba(127,214,107,.25)";
    game.ctx.beginPath();
    game.ctx.arc(0, 0, 10 + Math.sin(game.frame * 0.15) * 1.5, 0, 7);
    game.ctx.fill();
    game.ctx.fillStyle = "#3f8a2f";
    game.ctx.beginPath();
    game.ctx.ellipse(0, 0, 4.5, 8, 0, 0, 7);
    game.ctx.fill();
    game.ctx.fillStyle = "#6fbf4a";
    game.ctx.beginPath();
    game.ctx.ellipse(-1, -1, 3, 6.5, 0, 0, 7);
    game.ctx.fill();
    game.ctx.fillStyle = "#2a5f20";
    game.ctx.fillRect(-1, -5, 1, 1);
    game.ctx.fillRect(1, -1, 1, 1);
    game.ctx.fillRect(-1, 3, 1, 1);
    game.ctx.fillStyle = "rgba(255,255,255,.6)";
    game.ctx.fillRect(-2, -5, 1, 4);
    game.ctx.restore();
  });
}

export function drawTramps(game: Game) {
  if (game.nativeViews.has("trampolines")) return; /* die Ansicht „trampolines“ zeigt alle */
  game.trampolines.forEach((t) => {
    const q = t.squash > 0 ? Math.sin((t.squash / 12) * Math.PI) * 4 : 0,
      x = t.x - 13,
      y = t.y;
    game.ctx.fillStyle = "#7ef9ff";
    game.ctx.fillRect(x + 2, y - 7 + q, 2, 7 - q);
    game.ctx.fillRect(x + 22, y - 7 + q, 2, 7 - q);
    game.ctx.fillRect(x + 12, y - 6 + q, 2, 6 - q);
    game.ctx.fillStyle = "#1a0b2e";
    game.ctx.fillRect(x, y - 9 + q, 26, 3);
    game.ctx.fillStyle = game.frame % 20 < 10 ? "#ff4f9a" : "#ffffff";
    game.ctx.fillRect(x + 1, y - 10 + q, 24, 2);
  });
}

export function drawGround(game: Game) {
  game.floors.forEach((f) => {
    if (game.nativeViews.has("ground")) return; /* die Ansicht „ground“ zeigt alle Böden */
    if (f.x + f.w < game.cameraX - 10 || f.x > game.cameraX + game.viewWidth + 10) return;
    game.ctx.fillStyle = f.trigger === -1 ? "#c77dff" : game.theme.ground;
    game.ctx.fillRect(f.x, f.y, f.w, f.h);
    game.ctx.fillStyle = "rgba(0,0,0,.12)";
    if (f.h > 20)
      for (let x = f.x + 6; x < f.x + f.w - 4; x += 18)
        game.ctx.fillRect(x, f.y + 12 + (((x / 18) | 0) % 2) * 14, 8, 4);
    game.ctx.fillStyle = game.theme.edge;
    if (f.isRoof) game.ctx.fillRect(f.x, f.y + f.h - 4, f.w, 4);
    else game.ctx.fillRect(f.x, f.y, f.w, 4);
    if (f.trigger === -1 && f.crumbleTimer) {
      game.ctx.fillStyle = "rgba(255,255,255,.5)";
      game.ctx.fillRect(f.x + (game.frame % 4), f.y, f.w - 3, 2);
    }
  });
}

export function drawNitroBottles(game: Game) {
  game.nitroBottles.forEach((b) => {
    if (b.collected || b.x < game.cameraX - 20 || b.x > game.cameraX + game.viewWidth + 20) return;
    const y = b.y + Math.sin(game.frame * 0.1 + b.x) * 2;
    game.ctx.fillStyle = `rgba(126,249,255,${0.18 + 0.1 * Math.sin(game.frame * 0.2)})`;
    game.ctx.beginPath();
    game.ctx.arc(b.x, y, 12, 0, 7);
    game.ctx.fill();
    game.ctx.fillStyle = "#1a5fd0";
    game.ctx.fillRect(b.x - 5, y - 7, 10, 15);
    game.ctx.fillStyle = "#4fa8ff";
    game.ctx.fillRect(b.x - 4, y - 6, 3, 13);
    game.ctx.fillStyle = "#cfd6e0";
    game.ctx.fillRect(b.x - 2, y - 11, 4, 4);
    game.ctx.fillStyle = "#ff4f2a";
    game.ctx.fillRect(b.x - 3, y - 12, 6, 2);
    game.ctx.fillStyle = "#ffffff";
    game.ctx.font = "bold 7px Nunito, sans-serif";
    game.ctx.textAlign = "center";
    game.ctx.fillText("N", b.x + 1, y + 4);
    game.ctx.textAlign = "left";
  });
}

export function drawTrack(game: Game) {
  game.track.forEach((s) => {
    game.ctx.fillStyle = game.theme.ground;
    game.ctx.beginPath();
    game.ctx.moveTo(s[0][0], 260);
    s.forEach((p) => game.ctx.lineTo(p[0], p[1]));
    game.ctx.lineTo(s[s.length - 1][0], 260);
    game.ctx.closePath();
    game.ctx.fill();
    game.ctx.strokeStyle = game.theme.edge;
    game.ctx.lineWidth = 4;
    game.ctx.beginPath();
    s.forEach((p, i) => (i ? game.ctx.lineTo(p[0], p[1] + 2) : game.ctx.moveTo(p[0], p[1] + 2)));
    game.ctx.stroke();
    game.ctx.strokeStyle = "rgba(255,255,255,.35)";
    game.ctx.lineWidth = 1;
    game.ctx.setLineDash([8, 10]);
    game.ctx.beginPath();
    s.forEach((p, i) => (i ? game.ctx.lineTo(p[0], p[1] + 12) : game.ctx.moveTo(p[0], p[1] + 12)));
    game.ctx.stroke();
    game.ctx.setLineDash([]);
    for (let i = 0; i < s.length - 1; i++) {
      const a = s[i],
        b = s[i + 1];
      if (b[1] < a[1] - 10 && b[0] > a[0]) {
        /* Schanze */ game.ctx.fillStyle = "#ffd23f";
        for (let k = 0; k < 3; k++) {
          const t = (k + 0.5) / 3,
            x = a[0] + (b[0] - a[0]) * t,
            y = a[1] + (b[1] - a[1]) * t;
          game.ctx.beginPath();
          game.ctx.moveTo(x - 4, y + 12);
          game.ctx.lineTo(x + 2, y + 7);
          game.ctx.lineTo(x - 4, y + 2);
          game.ctx.fill();
        }
      }
    }
  });
  game.obstacles.forEach((o) => {
    const y = trackY(game, o.x + 7) ?? floorY;
    if (o.kind === "fass") {
      game.ctx.fillStyle = "#c0392b";
      game.ctx.fillRect(o.x, y - 16, 14, 16);
      game.ctx.fillStyle = "#ffd23f";
      game.ctx.fillRect(o.x, y - 12, 14, 2);
      game.ctx.fillRect(o.x, y - 6, 14, 2);
      game.ctx.fillStyle = "#1a0b2e";
      game.ctx.font = "bold 7px sans-serif";
      game.ctx.fillText("☠", o.x + 3, y - 7);
    } else {
      game.ctx.fillStyle = "#ff7a1a";
      game.ctx.beginPath();
      game.ctx.moveTo(o.x, y);
      game.ctx.lineTo(o.x + 7, y - 16);
      game.ctx.lineTo(o.x + 14, y);
      game.ctx.fill();
      game.ctx.fillStyle = "#fff";
      game.ctx.fillRect(o.x + 4, y - 9, 6, 3);
    }
  });
  if (game.level.finish) {
    const fy = trackY(game, game.level.finish) ?? floorY;
    drawFlag(game, game.level.finish, fy);
  }
}

export function drawFlag(game: Game, x, y) {
  game.ctx.fillStyle = "#fff";
  game.ctx.fillRect(x, y - 60, 3, 60);
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 5; c++) {
      game.ctx.fillStyle = (r + c) % 2 ? "#1a0b2e" : "#ffffff";
      game.ctx.fillRect(x + 3 + c * 5, y - 60 + r * 5 + Math.sin(game.frame * 0.15 + c) * 1.5, 5, 5);
    }
}

export function drawSpikes(game: Game) {
  if (game.nativeViews.has("spikes") && game.mode === "run") return; /* die Ansicht „spikes“ zeigt sie im Modus „run“ */
  game.spikes.forEach((s) => {
    if (s.h <= 0) return;
    const y0 = game.mode === "car" ? (trackY(game, s.x + s.w / 2) ?? floorY) : s.y;
    game.ctx.fillStyle = "#e8e8ff";
    for (let x = s.x; x < s.x + s.w - 1; x += 8) {
      game.ctx.beginPath();
      game.ctx.moveTo(x, y0);
      game.ctx.lineTo(x + 4, y0 - s.h);
      game.ctx.lineTo(x + 8, y0);
      game.ctx.fill();
    }
    game.ctx.fillStyle = "rgba(255,79,154,.6)";
    for (let x = s.x; x < s.x + s.w - 1; x += 8) game.ctx.fillRect(x + 3, y0 - s.h, 2, 2);
  });
}

/* Hinweisschilder (Anleitung): [x, "Text"] – Holzschild auf einem Pfosten */
export function drawSigns(game: Game) {
  (game.level.signs || []).forEach(({ x, text: t }) => {
    if (x < game.cameraX - 120 || x > game.cameraX + game.viewWidth + 40) return;
    game.ctx.save();
    game.ctx.font = "bold 8px Nunito, sans-serif";
    const w = Math.max(40, game.ctx.measureText(t).width + 10),
      y = floorY - 46;
    game.ctx.fillStyle = "#6b3e1f";
    game.ctx.fillRect(x - 2, y + 14, 4, 32);
    game.ctx.fillStyle = "#c98a4b";
    game.ctx.fillRect(x - w / 2, y, w, 16);
    game.ctx.fillStyle = "#8a5a2b";
    game.ctx.fillRect(x - w / 2, y + 14, w, 2);
    game.ctx.fillStyle = "#2a1650";
    game.ctx.textAlign = "center";
    game.ctx.fillText(t, x, y + 11);
    game.ctx.restore();
  });
}

export function drawDoor(game: Game) {
  if (game.nativeViews.has("door")) return;
  if (!game.door || game.mode === "car") return;
  if (game.boss && (game.boss.hp > 0 || game.boss.dead)) return;
  const glow = 0.4 + 0.3 * Math.sin(game.frame * 0.1);
  game.ctx.fillStyle = `rgba(255,210,63,${glow * 0.4})`;
  game.ctx.fillRect(game.door.x - 4, game.door.y - 32, 28, 32);
  game.ctx.fillStyle = "#ffd23f";
  game.ctx.fillRect(game.door.x, game.door.y - 28, 20, 28);
  game.ctx.fillStyle = "#1a0b2e";
  game.ctx.fillRect(game.door.x + 3, game.door.y - 25, 14, 25);
  game.ctx.fillStyle = "#ffd23f";
  game.ctx.fillRect(game.door.x + 13, game.door.y - 13, 2, 2);
  if (game.finished) {
    game.ctx.fillStyle = "#7fd66b";
    game.ctx.fillRect(game.door.x + 3, game.door.y - 25, 14, 25);
  }
}
