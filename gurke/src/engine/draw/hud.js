// @ts-check
// Zeichnen: Anzeigen über dem Spiel (HUD, Fortschritt, Power-Anzeige, Krug, K.O.-Effekte, Iris, Pause)
import { FLOOR, RAINBOW, VH } from "../constants.js";
import { drawBazHint } from "../bazooka.js";
import { drawScreenSplats } from "../fx.js";
import { gurke } from "./actors.js";

/** @param {Game} S */
export function progBar(S, p) {
  /* Ladebalken oben rechts mit Prozentzahl */
  S.maxProgress = S.finished ? 1 : Math.max(p, S.dead ? S.maxProgress : p);
  const v = S.maxProgress,
    x = Math.round(S.viewWidth / 2 - 17),
    y = 9,
    /* oben mittig: rechts liegen am Handy die Knöpfe */ w = 62,
    h = 6;
  S.ctx.fillStyle = "rgba(26,11,46,.75)";
  S.ctx.fillRect(x - 31, y - 4, w + 35, h + 8);
  S.ctx.fillStyle = "#3a2a5a";
  S.ctx.fillRect(x, y, w, h);
  const fw = Math.round((w - 2) * v);
  S.ctx.fillStyle = "#7ef9ff";
  S.ctx.fillRect(x + 1, y + 1, fw, h - 2);
  S.ctx.fillStyle = "#ffd23f";
  S.ctx.fillRect(x + 1 + Math.max(0, fw - 3), y + 1, Math.min(3, fw), h - 2);
  S.ctx.fillStyle = "rgba(255,255,255,.35)";
  S.ctx.fillRect(x + 1, y + 1, fw, 1);
  S.ctx.fillStyle = "rgba(26,11,46,.55)";
  for (let k = 1; k < 10; k++) S.ctx.fillRect(x + Math.round((k * w) / 10), y + 1, 1, h - 2);
  (S.level.cps || []).forEach((c) => {
    const cpx = x + Math.round(w * Math.min(1, c.x / (S.mode === "car" ? S.level.finish : S.levelWidth)));
    S.ctx.fillStyle = "#3fae4f";
    S.ctx.fillRect(cpx, y - 2, 1, h + 4);
  });
  S.ctx.font = "10px 'Lilita One', sans-serif";
  S.ctx.textAlign = "right";
  S.ctx.fillStyle = "#ffd23f";
  S.ctx.fillText(Math.floor(v * 100) + "%", x - 3, y + 7);
  S.ctx.textAlign = "left";
}

/** @param {Game} S */
export function drawMega(S) {
  if (!S.megaPickup || S.megaPickup.collected) return;
  const x = S.megaPickup.x,
    y = S.megaPickup.y + Math.sin(S.frame * 0.08) * 3;
  S.ctx.fillStyle = `rgba(127,214,107,${0.25 + 0.15 * Math.sin(S.frame * 0.2)})`;
  S.ctx.beginPath();
  S.ctx.arc(x, y, 16, 0, 7);
  S.ctx.fill();
  S.ctx.save();
  S.ctx.translate(x - 8, y - 12);
  gurke(S, 0, 0, 1, { happy: 1 });
  S.ctx.restore();
  S.ctx.fillStyle = "#ffd23f";
  S.ctx.font = "bold 9px 'Lilita One', sans-serif";
  S.ctx.textAlign = "center";
  S.ctx.fillText("MEGA", x, y - 16);
  S.ctx.textAlign = "left";
}

/** @param {Game} S */
export function drawJar(S) {
  if (!S.jar || S.jarState !== 0) return;
  const x = S.jar.x - 6,
    y = S.jar.y - 8 + Math.round(Math.sin(S.frame * 0.08) * 2);
  S.ctx.fillStyle = "rgba(126,249,255,.25)";
  S.ctx.beginPath();
  S.ctx.arc(x + 6, y + 8, 12 + Math.sin(S.frame * 0.1) * 1.5, 0, 7);
  S.ctx.fill();
  S.ctx.fillStyle = "#ffd23f";
  S.ctx.fillRect(x + 1, y, 10, 3);
  S.ctx.fillStyle = "#c79a1a";
  S.ctx.fillRect(x + 1, y + 2, 10, 1);
  S.ctx.fillStyle = "rgba(191,239,255,.85)";
  S.ctx.fillRect(x, y + 3, 12, 13);
  S.ctx.fillStyle = "#3fae4f";
  S.ctx.fillRect(x + 4, y + 5, 4, 9);
  S.ctx.fillStyle = "#7fd66b";
  S.ctx.fillRect(x + 5, y + 6, 1, 6);
  S.ctx.fillStyle = "rgba(255,255,255,.9)";
  S.ctx.fillRect(x + 1, y + 4, 1, 9);
}

/** @param {Game} S */
export function drawPowHUD(S) {
  let x = 6;
  const y = 24;
  if (S.megaTimer > 0) {
    const w = 120;
    S.ctx.fillStyle = "rgba(26,11,46,.8)";
    S.ctx.fillRect(S.hudX + 140, 30, w + 4, 14);
    S.ctx.fillStyle = "#3fae4f";
    S.ctx.fillRect(S.hudX + 142, 32, (w * S.megaTimer) / 300, 10);
    S.ctx.fillStyle = "#fff";
    S.ctx.font = "bold 9px Nunito, sans-serif";
    S.ctx.textAlign = "center";
    S.ctx.fillText("MEGA-GURKE " + Math.ceil(S.megaTimer / 60) + " s", S.hudX + 202, 40);
    S.ctx.textAlign = "left";
  }
  if (S.jarState === 1) {
    S.ctx.fillStyle = "rgba(26,11,46,.7)";
    S.ctx.fillRect(x - 2, y - 2, 16, 18);
    S.ctx.fillStyle = "#ffd23f";
    S.ctx.fillRect(x + 2, y, 8, 2);
    S.ctx.fillStyle = "rgba(191,239,255,.9)";
    S.ctx.fillRect(x + 1, y + 2, 10, 11);
    S.ctx.fillStyle = "#3fae4f";
    S.ctx.fillRect(x + 4, y + 4, 4, 7);
    x += 18;
  }
  if ((S.mode === "fly" && !S.boss) || (S.mode === "fly" && S.boss)) {
    S.ctx.fillStyle = "rgba(26,11,46,.7)";
    S.ctx.fillRect(x - 2, y - 2, 34, 18);
    S.ctx.font = "bold 10px Nunito, sans-serif";
    S.ctx.fillStyle = S.bulletTimeLeft ? "#7ef9ff" : "#6a5a8a";
    S.ctx.textAlign = "left";
    S.ctx.fillText("⏳×" + S.bulletTimeLeft, x, y + 11);
  }
  if (S.bulletTime > 0) {
    S.ctx.fillStyle = `rgba(126,249,255,${0.1 + 0.05 * Math.sin(S.frame * 0.3)})`;
    S.ctx.fillRect(0, 0, S.viewWidth, VH);
    S.ctx.strokeStyle = "rgba(126,249,255,.6)";
    S.ctx.lineWidth = 3;
    S.ctx.strokeRect(1.5, 1.5, S.viewWidth - 3, VH - 3);
  }
}

/** @param {Game} S */
export function drawKORays(S) {
  const t = S.knockout.timer,
    al = Math.min(1, t / 10) * Math.max(0, 1 - (t - 140) / 60) * 0.35;
  if (al <= 0) return;
  S.ctx.save();
  S.ctx.translate(S.knockout.x, S.knockout.y);
  S.ctx.rotate(t * 0.025);
  S.ctx.globalAlpha = al;
  for (let k = 0; k < 16; k++) {
    S.ctx.fillStyle = RAINBOW[k % 7];
    S.ctx.beginPath();
    S.ctx.moveTo(0, 0);
    const a = (k / 16) * Math.PI * 2;
    S.ctx.lineTo(Math.cos(a - 0.09) * 500, Math.sin(a - 0.09) * 500);
    S.ctx.lineTo(Math.cos(a + 0.09) * 500, Math.sin(a + 0.09) * 500);
    S.ctx.fill();
  }
  S.ctx.restore();
}

/** @param {Game} S */
export function drawKOFx(S) {
  S.rings.forEach((r) => {
    S.ctx.globalAlpha = Math.max(0, 1 - r.radius / r.maxRadius);
    S.ctx.strokeStyle = r.color;
    S.ctx.lineWidth = r.lineWidth;
    S.ctx.beginPath();
    S.ctx.arc(r.x, r.y, r.radius, 0, 7);
    S.ctx.stroke();
  });
  S.ctx.globalAlpha = 1;
  S.confetti.forEach((f) => {
    S.ctx.save();
    S.ctx.translate(f.x, f.y);
    S.ctx.rotate(f.angle);
    S.ctx.fillStyle = f.color;
    S.ctx.fillRect(-3, -1.5 * Math.abs(Math.cos(f.angle * 1.7)) - 0.5, 6, 3 * Math.abs(Math.cos(f.angle * 1.7)) + 1);
    S.ctx.restore();
  });
}

/** @param {Game} S */
export function drawKOText(S) {
  if (!S.knockout || S.knockout.timer > 215) return;
  const t = S.knockout.timer;
  const al = t > 185 ? Math.max(0, 1 - (t - 185) / 30) : 1,
    sc = t < 14 ? 4 - 3 * (t / 14) : 1 + 0.06 * Math.sin(t * 0.35);
  S.ctx.save();
  S.ctx.globalAlpha = al;
  S.ctx.translate(S.viewWidth / 2 + (t < 30 ? (Math.random() - 0.5) * 6 : 0), 92);
  S.ctx.rotate(Math.sin(t * 0.12) * 0.06);
  S.ctx.scale(sc, sc);
  S.ctx.font = "bold 54px 'Lilita One', sans-serif";
  S.ctx.textAlign = "center";
  S.ctx.textBaseline = "middle";
  S.ctx.lineJoin = "round";
  S.ctx.lineWidth = 10;
  S.ctx.strokeStyle = "#1a0b2e";
  S.ctx.strokeText("K.O.!", 0, 0);
  const g = S.ctx.createLinearGradient(-90, -30, 90, 30);
  for (let k = 0; k < 7; k++) g.addColorStop(k / 6, RAINBOW[(k + Math.floor(t / 4)) % 7]);
  S.ctx.fillStyle = g;
  S.ctx.fillText("K.O.!", 0, 0);
  S.ctx.restore();
  if (t > 22) {
    const s2 = Math.min(1, (t - 22) / 10);
    S.ctx.save();
    S.ctx.globalAlpha = al;
    S.ctx.translate(S.viewWidth / 2, 132);
    S.ctx.scale(s2, s2);
    S.ctx.font = "bold 16px 'Lilita One', sans-serif";
    S.ctx.textAlign = "center";
    S.ctx.textBaseline = "middle";
    S.ctx.lineWidth = 5;
    S.ctx.strokeStyle = "#1a0b2e";
    const txt = S.knockout.name + " BESIEGT!";
    S.ctx.strokeText(txt, 0, 0);
    S.ctx.fillStyle = S.frame % 10 < 5 ? "#ffd23f" : "#ffffff";
    S.ctx.fillText(txt, 0, 0);
    S.ctx.restore();
  }
  S.ctx.textBaseline = "alphabetic";
  S.ctx.globalAlpha = 1;
}

/** @param {Game} S */
export function drawHUD(S) {
  S.hudX = (S.viewWidth - 400) / 2;
  drawKOText(S);
  drawScreenSplats(S);
  drawPowHUD(S);
  drawBazHint(S);
  if (S.boss && S.boss.hp > 0) {
    const b = S.boss;
    S.ctx.fillStyle = "rgba(26,11,46,.8)";
    S.ctx.fillRect(S.hudX + 110, 6, 180, 22);
    S.ctx.fillStyle = "#3a2a5a";
    S.ctx.fillRect(S.hudX + 116, 18, 168, 6);
    S.ctx.fillStyle = b.invincibleTimer && S.frame % 6 < 3 ? "#ffffff" : "#ff4f2a";
    S.ctx.fillRect(S.hudX + 116, 18, (168 * b.hp) / b.maxHp, 6);
    S.ctx.fillStyle = "#fff";
    S.ctx.font = "11px 'Lilita One', sans-serif";
    S.ctx.textAlign = "center";
    S.ctx.fillText(b.name, S.hudX + 200, 16);
    if (b.sayTimer) {
      const bx = Math.max(60, Math.min(340, b.x + b.w / 2)),
        by = Math.max(46, b.y - 14);
      S.ctx.font = "bold 10px Nunito, sans-serif";
      const w = S.ctx.measureText(b.sayText).width + 12;
      S.ctx.fillStyle = "#ffffff";
      S.ctx.fillRect(bx - w / 2, by - 14, w, 16);
      S.ctx.beginPath();
      S.ctx.moveTo(bx - 4, by + 2);
      S.ctx.lineTo(bx, by + 7);
      S.ctx.lineTo(bx + 4, by + 2);
      S.ctx.fill();
      S.ctx.fillStyle = "#1a0b2e";
      S.ctx.fillText(b.sayText, bx, by - 3);
    }
  }
  if (S.boss && S.boss.hp <= 0 && !S.boss.dead && !S.finished) {
    S.ctx.fillStyle = "#ffd23f";
    S.ctx.font = "20px 'Lilita One', sans-serif";
    S.ctx.textAlign = "center";
    S.ctx.lineWidth = 4;
    S.ctx.strokeStyle = "#1a0b2e";
    const t = S.mode === "fly" ? "BESIEGT! Flieg zur Tür!" : "BESIEGT! Ab zur Tür!";
    S.ctx.strokeText(t, S.viewWidth / 2, 70);
    S.ctx.fillText(t, S.viewWidth / 2, 70);
  }
  if (S.mode === "car") {
    S.ctx.fillStyle = "rgba(26,11,46,.7)";
    S.ctx.fillRect(8, 8, 74, 14);
    S.ctx.fillStyle = "#3a2a5a";
    S.ctx.fillRect(28, 12, 50, 6);
    S.ctx.fillStyle = S.car.nitro > 25 ? "#7ef9ff" : "#ff4f2a";
    S.ctx.fillRect(28, 12, (50 * S.car.nitro) / 100, 6);
    S.ctx.fillStyle = "#fff";
    S.ctx.font = "bold 8px Nunito, sans-serif";
    S.ctx.textAlign = "left";
    S.ctx.fillText("N₂O", 11, 19);
    progBar(S, Math.min(1, S.car.x / S.level.finish));
  }
  if ((S.mode === "fly" && !S.boss) || (S.mode === "run" && S.levelWidth > S.viewWidth && !S.boss)) {
    progBar(
      S,
      S.mode === "fly"
        ? Math.min(1, S.cameraX / (S.levelWidth - S.viewWidth))
        : Math.min(1, S.player.x / (S.levelWidth - 40)),
    );
  }
  if (S.level.tower && !S.boss)
    progBar(S, Math.max(0, Math.min(1, (FLOOR - S.player.y - 24) / (FLOOR - S.level.tower - 130))));
  if (S.bannerTimer > 0 && !S.dead) {
    S.ctx.globalAlpha = Math.min(1, S.bannerTimer / 10);
    S.ctx.fillStyle = "rgba(26,11,46,.75)";
    S.ctx.fillRect(0, 92, S.viewWidth, 44);
    S.ctx.fillStyle = "#ffd23f";
    S.ctx.font = "22px 'Lilita One', sans-serif";
    S.ctx.textAlign = "center";
    S.ctx.fillText(S.level.id + "  " + S.level.name, S.viewWidth / 2, 120);
    S.ctx.globalAlpha = 1;
  }
}

/** @param {Game} S */
export function drawIris(S) {
  let r = null;
  if (S.dead >= 50 && S.dead < 66) r = 260 * (1 - (S.dead - 50) / 16);
  else if (S.dead >= 66) r = 260 * ((S.dead - 66) / 20);
  if (r === null) return;
  const px =
      S.mode === "car"
        ? S.car.x - S.cameraX
        : S.mode === "fly"
          ? S.player.x + 17 - S.cameraX
          : S.player.x + 8 - S.cameraX,
    py = S.mode === "car" ? S.car.y - 10 : S.player.y + 12;
  const ox = S.dead < 66 ? S.player.dx - S.cameraX : px,
    oy = S.dead < 66 ? S.player.dy : py;
  S.ctx.fillStyle = "#0d0520";
  S.ctx.beginPath();
  S.ctx.rect(0, 0, S.viewWidth, VH);
  S.ctx.arc(
    Math.max(20, Math.min(S.viewWidth - 20, ox)),
    Math.max(20, Math.min(220, oy)),
    Math.max(0.1, r),
    0,
    Math.PI * 2,
    true,
  );
  S.ctx.fill("evenodd");
}

/** @param {Game} S */
export function drawPause(S) {
  S.ctx.save();
  S.ctx.fillStyle = "rgba(13,5,32,.86)";
  S.ctx.fillRect(0, 0, S.viewWidth, VH);
  S.ctx.fillStyle = "#ffd23f";
  S.ctx.textAlign = "center";
  S.ctx.font = "bold 28px Nunito, sans-serif";
  S.ctx.fillText("PAUSE", S.viewWidth / 2, VH / 2 - 6);
  S.ctx.fillStyle = "#fff";
  S.ctx.font = "bold 11px Nunito, sans-serif";
  S.ctx.fillText("Tippen oder ▶ drücken zum Weiterspielen", S.viewWidth / 2, VH / 2 + 18);
  S.ctx.restore();
}
