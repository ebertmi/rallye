// @ts-check
// Zeichnen: Anzeigen über dem Spiel (HUD, Fortschritt, Power-Anzeige, Krug, K.O.-Effekte, Iris, Pause)
import { floorY, rainbowColors, viewHeight } from "../constants.js";
import { drawBazHint } from "../bazooka.js";
import { drawScreenSplats } from "../fx.js";
import { gurke } from "./actors.js";

/** @param {Game} game */
export function progBar(game, p) {
  /* Ladebalken oben rechts mit Prozentzahl */
  game.maxProgress = game.finished ? 1 : Math.max(p, game.dead ? game.maxProgress : p);
  const v = game.maxProgress,
    x = Math.round(game.viewWidth / 2 - 17),
    y = 9,
    /* oben mittig: rechts liegen am Handy die Knöpfe */ w = 62,
    h = 6;
  game.ctx.fillStyle = "rgba(26,11,46,.75)";
  game.ctx.fillRect(x - 31, y - 4, w + 35, h + 8);
  game.ctx.fillStyle = "#3a2a5a";
  game.ctx.fillRect(x, y, w, h);
  const fw = Math.round((w - 2) * v);
  game.ctx.fillStyle = "#7ef9ff";
  game.ctx.fillRect(x + 1, y + 1, fw, h - 2);
  game.ctx.fillStyle = "#ffd23f";
  game.ctx.fillRect(x + 1 + Math.max(0, fw - 3), y + 1, Math.min(3, fw), h - 2);
  game.ctx.fillStyle = "rgba(255,255,255,.35)";
  game.ctx.fillRect(x + 1, y + 1, fw, 1);
  game.ctx.fillStyle = "rgba(26,11,46,.55)";
  for (let k = 1; k < 10; k++) game.ctx.fillRect(x + Math.round((k * w) / 10), y + 1, 1, h - 2);
  (game.level.cps || []).forEach((c) => {
    const cpx = x + Math.round(w * Math.min(1, c.x / (game.mode === "car" ? game.level.finish : game.levelWidth)));
    game.ctx.fillStyle = "#3fae4f";
    game.ctx.fillRect(cpx, y - 2, 1, h + 4);
  });
  game.ctx.font = "10px 'Lilita One', sans-serif";
  game.ctx.textAlign = "right";
  game.ctx.fillStyle = "#ffd23f";
  game.ctx.fillText(Math.floor(v * 100) + "%", x - 3, y + 7);
  game.ctx.textAlign = "left";
}

/** @param {Game} game */
export function drawMega(game) {
  if (!game.megaPickup || game.megaPickup.collected) return;
  const x = game.megaPickup.x,
    y = game.megaPickup.y + Math.sin(game.frame * 0.08) * 3;
  game.ctx.fillStyle = `rgba(127,214,107,${0.25 + 0.15 * Math.sin(game.frame * 0.2)})`;
  game.ctx.beginPath();
  game.ctx.arc(x, y, 16, 0, 7);
  game.ctx.fill();
  game.ctx.save();
  game.ctx.translate(x - 8, y - 12);
  gurke(game, 0, 0, 1, { happy: 1 });
  game.ctx.restore();
  game.ctx.fillStyle = "#ffd23f";
  game.ctx.font = "bold 9px 'Lilita One', sans-serif";
  game.ctx.textAlign = "center";
  game.ctx.fillText("MEGA", x, y - 16);
  game.ctx.textAlign = "left";
}

/** @param {Game} game */
export function drawJar(game) {
  if (!game.jar || game.jarState !== 0) return;
  const x = game.jar.x - 6,
    y = game.jar.y - 8 + Math.round(Math.sin(game.frame * 0.08) * 2);
  game.ctx.fillStyle = "rgba(126,249,255,.25)";
  game.ctx.beginPath();
  game.ctx.arc(x + 6, y + 8, 12 + Math.sin(game.frame * 0.1) * 1.5, 0, 7);
  game.ctx.fill();
  game.ctx.fillStyle = "#ffd23f";
  game.ctx.fillRect(x + 1, y, 10, 3);
  game.ctx.fillStyle = "#c79a1a";
  game.ctx.fillRect(x + 1, y + 2, 10, 1);
  game.ctx.fillStyle = "rgba(191,239,255,.85)";
  game.ctx.fillRect(x, y + 3, 12, 13);
  game.ctx.fillStyle = "#3fae4f";
  game.ctx.fillRect(x + 4, y + 5, 4, 9);
  game.ctx.fillStyle = "#7fd66b";
  game.ctx.fillRect(x + 5, y + 6, 1, 6);
  game.ctx.fillStyle = "rgba(255,255,255,.9)";
  game.ctx.fillRect(x + 1, y + 4, 1, 9);
}

/** @param {Game} game */
export function drawPowHUD(game) {
  let x = 6;
  const y = 24;
  if (game.megaTimer > 0) {
    const w = 120;
    game.ctx.fillStyle = "rgba(26,11,46,.8)";
    game.ctx.fillRect(game.hudX + 140, 30, w + 4, 14);
    game.ctx.fillStyle = "#3fae4f";
    game.ctx.fillRect(game.hudX + 142, 32, (w * game.megaTimer) / 300, 10);
    game.ctx.fillStyle = "#fff";
    game.ctx.font = "bold 9px Nunito, sans-serif";
    game.ctx.textAlign = "center";
    game.ctx.fillText("MEGA-GURKE " + Math.ceil(game.megaTimer / 60) + " s", game.hudX + 202, 40);
    game.ctx.textAlign = "left";
  }
  if (game.jarState === 1) {
    game.ctx.fillStyle = "rgba(26,11,46,.7)";
    game.ctx.fillRect(x - 2, y - 2, 16, 18);
    game.ctx.fillStyle = "#ffd23f";
    game.ctx.fillRect(x + 2, y, 8, 2);
    game.ctx.fillStyle = "rgba(191,239,255,.9)";
    game.ctx.fillRect(x + 1, y + 2, 10, 11);
    game.ctx.fillStyle = "#3fae4f";
    game.ctx.fillRect(x + 4, y + 4, 4, 7);
    x += 18;
  }
  if ((game.mode === "fly" && !game.boss) || (game.mode === "fly" && game.boss)) {
    game.ctx.fillStyle = "rgba(26,11,46,.7)";
    game.ctx.fillRect(x - 2, y - 2, 34, 18);
    game.ctx.font = "bold 10px Nunito, sans-serif";
    game.ctx.fillStyle = game.bulletTimeLeft ? "#7ef9ff" : "#6a5a8a";
    game.ctx.textAlign = "left";
    game.ctx.fillText("⏳×" + game.bulletTimeLeft, x, y + 11);
  }
  if (game.bulletTime > 0) {
    game.ctx.fillStyle = `rgba(126,249,255,${0.1 + 0.05 * Math.sin(game.frame * 0.3)})`;
    game.ctx.fillRect(0, 0, game.viewWidth, viewHeight);
    game.ctx.strokeStyle = "rgba(126,249,255,.6)";
    game.ctx.lineWidth = 3;
    game.ctx.strokeRect(1.5, 1.5, game.viewWidth - 3, viewHeight - 3);
  }
}

/** @param {Game} game */
export function drawKORays(game) {
  const t = game.knockout.timer,
    al = Math.min(1, t / 10) * Math.max(0, 1 - (t - 140) / 60) * 0.35;
  if (al <= 0) return;
  game.ctx.save();
  game.ctx.translate(game.knockout.x, game.knockout.y);
  game.ctx.rotate(t * 0.025);
  game.ctx.globalAlpha = al;
  for (let k = 0; k < 16; k++) {
    game.ctx.fillStyle = rainbowColors[k % 7];
    game.ctx.beginPath();
    game.ctx.moveTo(0, 0);
    const a = (k / 16) * Math.PI * 2;
    game.ctx.lineTo(Math.cos(a - 0.09) * 500, Math.sin(a - 0.09) * 500);
    game.ctx.lineTo(Math.cos(a + 0.09) * 500, Math.sin(a + 0.09) * 500);
    game.ctx.fill();
  }
  game.ctx.restore();
}

/** @param {Game} game */
export function drawKOFx(game) {
  game.rings.forEach((r) => {
    game.ctx.globalAlpha = Math.max(0, 1 - r.radius / r.maxRadius);
    game.ctx.strokeStyle = r.color;
    game.ctx.lineWidth = r.lineWidth;
    game.ctx.beginPath();
    game.ctx.arc(r.x, r.y, r.radius, 0, 7);
    game.ctx.stroke();
  });
  game.ctx.globalAlpha = 1;
  game.confetti.forEach((f) => {
    game.ctx.save();
    game.ctx.translate(f.x, f.y);
    game.ctx.rotate(f.angle);
    game.ctx.fillStyle = f.color;
    game.ctx.fillRect(-3, -1.5 * Math.abs(Math.cos(f.angle * 1.7)) - 0.5, 6, 3 * Math.abs(Math.cos(f.angle * 1.7)) + 1);
    game.ctx.restore();
  });
}

/** @param {Game} game */
export function drawKOText(game) {
  if (!game.knockout || game.knockout.timer > 215) return;
  const t = game.knockout.timer;
  const al = t > 185 ? Math.max(0, 1 - (t - 185) / 30) : 1,
    sc = t < 14 ? 4 - 3 * (t / 14) : 1 + 0.06 * Math.sin(t * 0.35);
  game.ctx.save();
  game.ctx.globalAlpha = al;
  game.ctx.translate(game.viewWidth / 2 + (t < 30 ? (Math.random() - 0.5) * 6 : 0), 92);
  game.ctx.rotate(Math.sin(t * 0.12) * 0.06);
  game.ctx.scale(sc, sc);
  game.ctx.font = "bold 54px 'Lilita One', sans-serif";
  game.ctx.textAlign = "center";
  game.ctx.textBaseline = "middle";
  game.ctx.lineJoin = "round";
  game.ctx.lineWidth = 10;
  game.ctx.strokeStyle = "#1a0b2e";
  game.ctx.strokeText("K.O.!", 0, 0);
  const g = game.ctx.createLinearGradient(-90, -30, 90, 30);
  for (let k = 0; k < 7; k++) g.addColorStop(k / 6, rainbowColors[(k + Math.floor(t / 4)) % 7]);
  game.ctx.fillStyle = g;
  game.ctx.fillText("K.O.!", 0, 0);
  game.ctx.restore();
  if (t > 22) {
    const s2 = Math.min(1, (t - 22) / 10);
    game.ctx.save();
    game.ctx.globalAlpha = al;
    game.ctx.translate(game.viewWidth / 2, 132);
    game.ctx.scale(s2, s2);
    game.ctx.font = "bold 16px 'Lilita One', sans-serif";
    game.ctx.textAlign = "center";
    game.ctx.textBaseline = "middle";
    game.ctx.lineWidth = 5;
    game.ctx.strokeStyle = "#1a0b2e";
    const txt = game.knockout.name + " BESIEGT!";
    game.ctx.strokeText(txt, 0, 0);
    game.ctx.fillStyle = game.frame % 10 < 5 ? "#ffd23f" : "#ffffff";
    game.ctx.fillText(txt, 0, 0);
    game.ctx.restore();
  }
  game.ctx.textBaseline = "alphabetic";
  game.ctx.globalAlpha = 1;
}

/** @param {Game} game */
export function drawHUD(game) {
  game.hudX = (game.viewWidth - 400) / 2;
  drawKOText(game);
  drawScreenSplats(game);
  drawPowHUD(game);
  drawBazHint(game);
  if (game.boss && game.boss.hp > 0) {
    const b = game.boss;
    game.ctx.fillStyle = "rgba(26,11,46,.8)";
    game.ctx.fillRect(game.hudX + 110, 6, 180, 22);
    game.ctx.fillStyle = "#3a2a5a";
    game.ctx.fillRect(game.hudX + 116, 18, 168, 6);
    game.ctx.fillStyle = b.invincibleTimer && game.frame % 6 < 3 ? "#ffffff" : "#ff4f2a";
    game.ctx.fillRect(game.hudX + 116, 18, (168 * b.hp) / b.maxHp, 6);
    game.ctx.fillStyle = "#fff";
    game.ctx.font = "11px 'Lilita One', sans-serif";
    game.ctx.textAlign = "center";
    game.ctx.fillText(b.name, game.hudX + 200, 16);
    if (b.sayTimer) {
      const bx = Math.max(60, Math.min(340, b.x + b.w / 2)),
        by = Math.max(46, b.y - 14);
      game.ctx.font = "bold 10px Nunito, sans-serif";
      const w = game.ctx.measureText(b.sayText).width + 12;
      game.ctx.fillStyle = "#ffffff";
      game.ctx.fillRect(bx - w / 2, by - 14, w, 16);
      game.ctx.beginPath();
      game.ctx.moveTo(bx - 4, by + 2);
      game.ctx.lineTo(bx, by + 7);
      game.ctx.lineTo(bx + 4, by + 2);
      game.ctx.fill();
      game.ctx.fillStyle = "#1a0b2e";
      game.ctx.fillText(b.sayText, bx, by - 3);
    }
  }
  if (game.boss && game.boss.hp <= 0 && !game.boss.dead && !game.finished) {
    game.ctx.fillStyle = "#ffd23f";
    game.ctx.font = "20px 'Lilita One', sans-serif";
    game.ctx.textAlign = "center";
    game.ctx.lineWidth = 4;
    game.ctx.strokeStyle = "#1a0b2e";
    const t = game.mode === "fly" ? "BESIEGT! Flieg zur Tür!" : "BESIEGT! Ab zur Tür!";
    game.ctx.strokeText(t, game.viewWidth / 2, 70);
    game.ctx.fillText(t, game.viewWidth / 2, 70);
  }
  if (game.mode === "car") {
    game.ctx.fillStyle = "rgba(26,11,46,.7)";
    game.ctx.fillRect(8, 8, 74, 14);
    game.ctx.fillStyle = "#3a2a5a";
    game.ctx.fillRect(28, 12, 50, 6);
    game.ctx.fillStyle = game.car.nitro > 25 ? "#7ef9ff" : "#ff4f2a";
    game.ctx.fillRect(28, 12, (50 * game.car.nitro) / 100, 6);
    game.ctx.fillStyle = "#fff";
    game.ctx.font = "bold 8px Nunito, sans-serif";
    game.ctx.textAlign = "left";
    game.ctx.fillText("N₂O", 11, 19);
    progBar(game, Math.min(1, game.car.x / game.level.finish));
  }
  if ((game.mode === "fly" && !game.boss) || (game.mode === "run" && game.levelWidth > game.viewWidth && !game.boss)) {
    progBar(
      game,
      game.mode === "fly"
        ? Math.min(1, game.cameraX / (game.levelWidth - game.viewWidth))
        : Math.min(1, game.player.x / (game.levelWidth - 40)),
    );
  }
  if (game.level.tower && !game.boss)
    progBar(game, Math.max(0, Math.min(1, (floorY - game.player.y - 24) / (floorY - game.level.tower - 130))));
  if (game.bannerTimer > 0 && !game.dead) {
    game.ctx.globalAlpha = Math.min(1, game.bannerTimer / 10);
    game.ctx.fillStyle = "rgba(26,11,46,.75)";
    game.ctx.fillRect(0, 92, game.viewWidth, 44);
    game.ctx.fillStyle = "#ffd23f";
    game.ctx.font = "22px 'Lilita One', sans-serif";
    game.ctx.textAlign = "center";
    game.ctx.fillText(game.level.id + "  " + game.level.name, game.viewWidth / 2, 120);
    game.ctx.globalAlpha = 1;
  }
}

/** @param {Game} game */
export function drawIris(game) {
  let r = null;
  if (game.dead >= 50 && game.dead < 66) r = 260 * (1 - (game.dead - 50) / 16);
  else if (game.dead >= 66) r = 260 * ((game.dead - 66) / 20);
  if (r === null) return;
  const px =
      game.mode === "car"
        ? game.car.x - game.cameraX
        : game.mode === "fly"
          ? game.player.x + 17 - game.cameraX
          : game.player.x + 8 - game.cameraX,
    py = game.mode === "car" ? game.car.y - 10 : game.player.y + 12;
  const ox = game.dead < 66 ? game.player.dx - game.cameraX : px,
    oy = game.dead < 66 ? game.player.dy : py;
  game.ctx.fillStyle = "#0d0520";
  game.ctx.beginPath();
  game.ctx.rect(0, 0, game.viewWidth, viewHeight);
  game.ctx.arc(
    Math.max(20, Math.min(game.viewWidth - 20, ox)),
    Math.max(20, Math.min(220, oy)),
    Math.max(0.1, r),
    0,
    Math.PI * 2,
    true,
  );
  game.ctx.fill("evenodd");
}

/** @param {Game} game */
export function drawPause(game) {
  game.ctx.save();
  game.ctx.fillStyle = "rgba(13,5,32,.86)";
  game.ctx.fillRect(0, 0, game.viewWidth, viewHeight);
  game.ctx.fillStyle = "#ffd23f";
  game.ctx.textAlign = "center";
  game.ctx.font = "bold 28px Nunito, sans-serif";
  game.ctx.fillText("PAUSE", game.viewWidth / 2, viewHeight / 2 - 6);
  game.ctx.fillStyle = "#fff";
  game.ctx.font = "bold 11px Nunito, sans-serif";
  game.ctx.fillText("Tippen oder ▶ drücken zum Weiterspielen", game.viewWidth / 2, viewHeight / 2 + 18);
  game.ctx.restore();
}
