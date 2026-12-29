// Zeichnen: Gegenstände und Gegner der Welt
import { floorY, viewHeight } from "../constants.ts";
import { drawBird, drawFoe } from "./actors.ts";
import { drawFlag } from "./world.ts";
import { drawTank } from "../boss/panzer.ts";
import { drawWilli } from "../boss/wurst.ts";
import { flameBox, flameState } from "../util.ts";
import { trackY } from "../modes/car.ts";

/* Würfelt die Flammen eines Bildes (Flacker-Rechtecke und Partikel) in der Reihenfolge der Schicht.
   Je Flamme erst die 16 Rechtecke, dann ihr Partikel. Schicht und Ansicht „flames“ zeigen dasselbe Ergebnis. */
export function rollFlames(game: Game): FlameFlicker[] {
  return game.flames.map((f) => {
    const st = flameState(game, f),
      y0 = game.mode === "car" ? (trackY(game, f.x + 8) ?? floorY) : f.y;
    const rects: FlameFlicker["rects"] = [];
    if (st === 2) {
      const b: Box = f.dir === "up" ? { x: f.x, y: y0 - f.len, w: 16, h: f.len } : flameBox(f);
      for (let k = 0; k < 16; k++) {
        const r = Math.random();
        const color = ["#ffd23f", "#ff9a3c", "#ff4f2a", "#fff3b0"][k % 4];
        if (f.dir === "up") {
          const yy = y0 - 6 - r * b.h,
            ww = 16 * (1 - r * 0.6);
          rects.push({ x: f.x + 8 - ww / 2 + (Math.random() - 0.5) * 4, y: yy, w: ww, h: 6, color });
        } else if (f.dir === "down") {
          const yy = y0 + r * b.h,
            ww = 16 * (1 - r * 0.6);
          rects.push({ x: f.x + 8 - ww / 2 + (Math.random() - 0.5) * 4, y: yy, w: ww, h: 6, color });
        } else {
          const xx = f.x - 4 - r * b.w,
            hh = 12 * (1 - r * 0.5);
          rects.push({ x: xx, y: y0 - 16 - hh / 2 + (Math.random() - 0.5) * 3, w: 7, h: hh, color });
        }
      }
      if (game.frame % 2 === 0)
        game.particles.push({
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
    }
    return { flame: f, state: st, baseY: y0, rects };
  });
}

export function drawThings(game: Game) {
  if (game.level.water && !game.nativeViews.has("water")) {
    game.ctx.fillStyle = "#1f6fd1";
    game.ctx.fillRect(game.cameraX, floorY + 4, game.viewWidth, 40);
    game.ctx.fillStyle = "#7ef9ff";
    for (let x = Math.floor(game.cameraX / 20) * 20 - 20; x < game.cameraX + game.viewWidth + 20; x += 20) {
      const o = (game.frame * 0.8) % 20;
      game.ctx.beginPath();
      game.ctx.arc(x + o, floorY + 6, 6, Math.PI, 0);
      game.ctx.fill();
    }
  }
  /* Bäume */
  if (!game.nativeViews.has("trees"))
    game.trees.forEach((tr) => {
      const x = tr.x;
      game.ctx.fillStyle = "#6b3e1f";
      game.ctx.fillRect(x - 6, 130, 12, 70);
      game.ctx.fillRect(x - 14, 150, 10, 4);
      game.ctx.fillStyle = "#2e8b3d";
      game.ctx.beginPath();
      game.ctx.arc(x, 118, 34, 0, 7);
      game.ctx.arc(x - 22, 128, 20, 0, 7);
      game.ctx.arc(x + 22, 128, 20, 0, 7);
      game.ctx.fill();
      game.ctx.fillStyle = "#3fae4f";
      game.ctx.beginPath();
      game.ctx.arc(x - 8, 108, 18, 0, 7);
      game.ctx.fill();
      tr.apples.forEach((a) => {
        if (a.mode === 4 || a.mode === 5) return;
        game.ctx.fillStyle = a.mode === 1 ? (game.frame % 6 < 3 ? "#ff6a6a" : "#e8323c") : "#e8323c";
        game.ctx.beginPath();
        game.ctx.arc(a.x, a.y, 5, 0, 7);
        game.ctx.fill();
        game.ctx.fillStyle = "#ffb0b0";
        game.ctx.fillRect(a.x - 3, a.y - 3, 2, 2);
        game.ctx.fillStyle = "#4a2a10";
        game.ctx.fillRect(a.x - 0.5, a.y - 8, 1, 3);
        if (a.mode === 2 && game.level.shadows !== false) {
          game.ctx.fillStyle = "rgba(0,0,0,.3)";
          const s = Math.max(2, 7 - (floorY - a.y) / 20);
          game.ctx.beginPath();
          game.ctx.ellipse(a.x, floorY + 1, s, 2, 0, 0, 7);
          game.ctx.fill();
        }
      });
    });
  if (!game.nativeViews.has("saws"))
    game.saws.forEach((w) => {
      game.ctx.save();
      game.ctx.translate(w.x, w.y);
      if (w.kind === "fish") {
        const up = Math.cos((game.frame * 2 * Math.PI) / w.period + w.phase) < 0;
        game.ctx.scale(1, up ? 1 : -1);
      } else game.ctx.rotate(game.frame * 0.25);
      paintSaw(game.ctx, w);
      game.ctx.restore();
    });
  if (!game.nativeViews.has("boards"))
    game.boards.forEach((b) => {
      game.ctx.fillStyle = "#ffd23f";
      game.ctx.beginPath();
      game.ctx.ellipse(b.x + b.w / 2, b.y + 4, b.w / 2, 4, 0, 0, 7);
      game.ctx.fill();
      game.ctx.fillStyle = "#ff4f9a";
      game.ctx.fillRect(b.x + 6, b.y + 3, b.w - 12, 2);
      if (b.moving && b.x < b.toX) {
        game.ctx.fillStyle = "#fff";
        game.ctx.fillRect(b.x - 6 - (game.frame % 4), b.y + 4, 4, 2);
      }
    });
  game.tanks.forEach((t) => drawTank(game, t.x, t.y, t.w, t.facing, 0, game.frame));
  game.movingPlatforms.forEach((m) => {
    if (game.nativeViews.has("platforms")) return; /* die Ansicht „platforms“ zeigt alle */
    if (m.goneTimer) {
      if (m.goneTimer > 60 && m.crumbles) {
        game.ctx.fillStyle = "#e8323c";
        for (let k = 0; k < 6; k++)
          game.ctx.fillRect(
            m.x + 12 + Math.cos(k) * (80 - m.goneTimer) * 0.8,
            m.y + 6 + Math.sin(k * 2) * (80 - m.goneTimer) * 0.5,
            4,
            4,
          );
      }
      return;
    }
    if (!m.crumbles) {
      game.ctx.fillStyle = "#c77dff";
      game.ctx.fillRect(m.x, m.y, m.w, m.h);
      game.ctx.fillStyle = game.theme.edge;
      game.ctx.fillRect(m.x, m.y, m.w, 3);
      game.ctx.fillStyle = "rgba(0,0,0,.2)";
      game.ctx.fillRect(m.x + 2, m.y + m.h - 2, m.w - 4, 2);
      return;
    }
    const sq = m.crumbleTimer > 22 ? 1 + (m.crumbleTimer - 22) / 20 : 1;
    game.ctx.fillStyle = "#e8323c";
    game.ctx.beginPath();
    game.ctx.ellipse(m.x + m.w / 2, m.y + 9, (m.w / 2) * sq, 11 / sq, 0, 0, 7);
    game.ctx.fill();
    game.ctx.fillStyle = "#ff8a8a";
    game.ctx.fillRect(m.x + 5, m.y + 4, 4, 3);
    game.ctx.fillStyle = "#2e8b3d";
    game.ctx.beginPath();
    game.ctx.moveTo(m.x + m.w / 2 - 8, m.y);
    game.ctx.lineTo(m.x + m.w / 2, m.y + 5);
    game.ctx.lineTo(m.x + m.w / 2 + 8, m.y);
    game.ctx.lineTo(m.x + m.w / 2, m.y - 3);
    game.ctx.fill();
    game.ctx.fillStyle = "#1a0b2e";
    game.ctx.fillRect(m.x + 7, m.y + 9, 2, 3);
    game.ctx.fillRect(m.x + m.w - 9, m.y + 9, 2, 3);
  });
  const flicker = rollFlames(game);
  game.flameFlicker = flicker;
  flicker.forEach(({ flame: f, state: st, baseY: y0, rects }) => {
    if (f.dir === "up") {
      game.ctx.fillStyle = st === 1 ? "#ff4f2a" : "#5a5a7a";
      game.ctx.fillRect(f.x, y0 - 6, 16, 6);
      if (st === 1) {
        game.ctx.fillStyle = "rgba(255,79,42,.35)";
        game.ctx.fillRect(f.x - 2, y0 - 10, 20, 4);
      }
    } else if (f.dir === "down") {
      game.ctx.fillStyle = st === 1 ? "#ff4f2a" : "#5a5a7a";
      game.ctx.fillRect(f.x, y0 - 6, 16, 6);
    } else {
      game.ctx.fillStyle = "#5a5a7a";
      game.ctx.fillRect(f.x, y0 - 30, 14, 30);
      game.ctx.fillStyle = st === 1 ? "#ff4f2a" : "#3a3a5a";
      game.ctx.fillRect(f.x - 4, y0 - 21, 6, 10);
    }
    rects.forEach((r) => {
      game.ctx.fillStyle = r.color;
      game.ctx.fillRect(r.x, r.y, r.w, r.h);
    });
  });
  if (!game.nativeViews.has("throwers")) game.throwers.forEach((t) => drawWilli(game, t.x, t.y, t.armTimer, 1));
  if (!game.nativeViews.has("foes"))
    game.foes.forEach((o) => {
      if (o.dead > 20) return;
      const y = o.kind === "biene" ? o.hoverY : o.y - o.h;
      drawFoe(game, o, y);
    });
  if (!game.nativeViews.has("hazards")) {
    (game.level.rspikes || []).forEach(({ from: a, to: b }) => {
      game.ctx.fillStyle = "#e8e8ff";
      for (let x = a; x < b - 1; x += 8) {
        game.ctx.beginPath();
        game.ctx.moveTo(x, 40);
        game.ctx.lineTo(x + 4, 50);
        game.ctx.lineTo(x + 8, 40);
        game.ctx.fill();
      }
    });
    const pad = (a, b, up) => {
      game.ctx.fillStyle = (up ? game.gravityDir > 0 : game.gravityDir < 0) ? "#7ef9ff" : "#3a6a7a";
      const y = up ? floorY : 40;
      game.ctx.fillRect(a, up ? y - 3 : y, b - a, 3);
      game.ctx.beginPath();
      if (up) {
        game.ctx.moveTo(a + 2, y - 6);
        game.ctx.lineTo((a + b) / 2, y - 16 - Math.sin(game.frame * 0.15) * 2);
        game.ctx.lineTo(b - 2, y - 6);
      } else {
        game.ctx.moveTo(a + 2, y + 6);
        game.ctx.lineTo((a + b) / 2, y + 16 + Math.sin(game.frame * 0.15) * 2);
        game.ctx.lineTo(b - 2, y + 6);
      }
      game.ctx.fill();
    };
    if (game.level.gpad) pad(game.level.gpad.from, game.level.gpad.to, 1);
    (game.level.gpads || []).forEach(({ from: a, to: b }) => pad(a, b, 1));
    (game.level.rpads || []).forEach(({ from: a, to: b }) => pad(a, b, 0));
    if (game.level.ceil) {
      game.ctx.fillStyle = "#3a2a5a";
      game.ctx.fillRect(game.cameraX, 0, game.viewWidth, game.level.ceil - 14);
      game.ctx.fillStyle = "#e8e8ff";
      for (let x = Math.floor(game.cameraX / 10) * 10; x < game.cameraX + game.viewWidth; x += 10) {
        game.ctx.beginPath();
        game.ctx.moveTo(x, game.level.ceil - 14);
        game.ctx.lineTo(x + 5, game.level.ceil - 2);
        game.ctx.lineTo(x + 10, game.level.ceil - 14);
        game.ctx.fill();
      }
    }
  }
  if (!game.nativeViews.has("crushers"))
    game.crushers.forEach((c) => {
      game.ctx.fillStyle = "#7ef9ff";
      game.ctx.fillRect(c.x, c.y, c.w, c.h);
      game.ctx.fillStyle = "#1a0b2e";
      game.ctx.fillRect(c.x + 8, c.y + 8, 6, 4);
      game.ctx.fillRect(c.x + c.w - 14, c.y + 8, 6, 4);
      game.ctx.fillRect(c.x + 10, c.y + 17, c.w - 20, 3);
    });
  if (!game.nativeViews.has("checkpoints"))
    game.checkpoints.forEach((c) => {
      game.ctx.fillStyle = "#cfd6e6";
      game.ctx.fillRect(c.x, c.y - 40, 2, 40);
      game.ctx.fillStyle = c.active ? "#7fd66b" : "#ff4f9a";
      game.ctx.beginPath();
      game.ctx.moveTo(c.x + 2, c.y - 40);
      game.ctx.lineTo(c.x + 18 + Math.sin(game.frame * 0.2) * 2, c.y - 34);
      game.ctx.lineTo(c.x + 2, c.y - 28);
      game.ctx.fill();
      if (c.active) {
        game.ctx.fillStyle = "#fff";
        game.ctx.font = "bold 7px sans-serif";
        game.ctx.fillText("✓", c.x + 4, c.y - 31);
      }
    });
  /* Teppich-Welt */
  if (game.mode === "fly") {
    if (!game.nativeViews.has("sea")) {
      game.ctx.fillStyle = game.level.seaColor || "#1f6fd1";
      game.ctx.fillRect(game.cameraX, game.level.sea || 216, game.viewWidth, 40);
      game.ctx.fillStyle = "#7ef9ff";
      for (let x = Math.floor(game.cameraX / 24) * 24 - 24; x < game.cameraX + game.viewWidth + 24; x += 24) {
        const o = (game.frame * 0.6) % 24;
        game.ctx.beginPath();
        game.ctx.arc(x + o, (game.level.sea || 216) + 2, 7, Math.PI, 0);
        game.ctx.fill();
      }
      if (game.boss && game.boss.hp <= 0) {
        const sy = (game.level.sea || 216) - 6;
        game.ctx.fillStyle = "#4fae5a";
        game.ctx.fillRect(game.cameraX, sy, game.viewWidth, 46);
        game.ctx.fillStyle = "#ffd23f";
        game.ctx.fillRect(game.cameraX, sy, game.viewWidth, 3);
      } /* Boss besiegt: Wasser wird zu festem Boden */
      game.towers.forEach((t) => {
        if (t.x + t.w < game.cameraX - 10 || t.x > game.cameraX + game.viewWidth + 10) return;
        game.ctx.fillStyle = game.theme.ground;
        if (t.hang) {
          game.ctx.fillRect(t.x, 0, t.w, t.top);
          game.ctx.fillStyle = game.theme.edge;
          game.ctx.fillRect(t.x, t.top - 4, t.w, 4);
          game.ctx.fillStyle = "#e8e8ff";
          for (let x = t.x; x < t.x + t.w - 1; x += 8) {
            game.ctx.beginPath();
            game.ctx.moveTo(x, t.top);
            game.ctx.lineTo(x + 4, t.top + 7);
            game.ctx.lineTo(x + 8, t.top);
            game.ctx.fill();
          }
        } else {
          game.ctx.fillRect(t.x, t.top, t.w, viewHeight - t.top);
          game.ctx.fillStyle = game.theme.edge;
          game.ctx.fillRect(t.x - 3, t.top, t.w + 6, 5);
          game.ctx.fillStyle = "rgba(0,0,0,.2)";
          for (let y = t.top + 12; y < viewHeight; y += 14) game.ctx.fillRect(t.x + 4, y, t.w - 8, 4);
        }
      });
    }
    if (!game.nativeViews.has("birds"))
      game.birds.forEach((b) => {
        if (!b.active || b.dead) return;
        drawBird(game, b);
      });
    if (!game.boss && !game.nativeViews.has("sea")) {
      drawFlag(game, game.levelWidth - 40, game.level.sea || 216);
    }
  }
}

/* Malt eine Säge bzw. einen Fisch um den Ursprung (ohne Drehung/Spiegelung); Schicht und Ansicht „saws“ nutzen es */
export function paintSaw(ctx: CanvasRenderingContext2D, saw: Saw) {
  if (saw.kind === "fish") {
    ctx.fillStyle = "#ff9a3c";
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, saw.radius, 0, 0, 7);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-6, saw.radius - 2);
    ctx.lineTo(0, saw.radius - 6);
    ctx.lineTo(6, saw.radius - 2);
    ctx.lineTo(0, saw.radius + 6);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.fillRect(-4, -5, 3, 3);
    ctx.fillRect(1, -5, 3, 3);
    ctx.fillStyle = "#1a0b2e";
    ctx.fillRect(-3, -4, 1, 2);
    ctx.fillRect(2, -4, 1, 2);
  } else {
    ctx.fillStyle = "#cfd6e6";
    ctx.beginPath();
    for (let k = 0; k < 16; k++) {
      const a = (k * Math.PI) / 8,
        rr = k % 2 ? saw.radius - 3 : saw.radius + 1;
      ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.fill();
    ctx.fillStyle = "#6b6f80";
    ctx.beginPath();
    ctx.arc(0, 0, saw.radius * 0.35, 0, 7);
    ctx.fill();
    ctx.fillStyle = "#ff4f2a";
    ctx.fillRect(-1, -saw.radius * 0.35, 2, 3);
  }
}
