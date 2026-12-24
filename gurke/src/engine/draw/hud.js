// @ts-check
// Zeichnen: Anzeigen über dem Spiel (HUD, Fortschritt, Power-Anzeige, Krug, K.O.-Effekte, Iris, Pause)
import { FLOOR, RAINBOW, VH } from "../constants.js";
import { drawBazHint } from "../bazooka.js";
import { drawScreenSplats } from "../fx.js";
import { gurke } from "./actors.js";

/** @param {Game} S */
export function progBar(S, p) {
  /* Ladebalken oben rechts mit Prozentzahl */
  S.progMax = S.fin ? 1 : Math.max(p, S.dead ? S.progMax : p);
  const v = S.progMax,
    x = Math.round(S.VW / 2 - 17),
    y = 9,
    /* oben mittig: rechts liegen am Handy die Knöpfe */ w = 62,
    h = 6;
  S.cx.fillStyle = "rgba(26,11,46,.75)";
  S.cx.fillRect(x - 31, y - 4, w + 35, h + 8);
  S.cx.fillStyle = "#3a2a5a";
  S.cx.fillRect(x, y, w, h);
  const fw = Math.round((w - 2) * v);
  S.cx.fillStyle = "#7ef9ff";
  S.cx.fillRect(x + 1, y + 1, fw, h - 2);
  S.cx.fillStyle = "#ffd23f";
  S.cx.fillRect(x + 1 + Math.max(0, fw - 3), y + 1, Math.min(3, fw), h - 2);
  S.cx.fillStyle = "rgba(255,255,255,.35)";
  S.cx.fillRect(x + 1, y + 1, fw, 1);
  S.cx.fillStyle = "rgba(26,11,46,.55)";
  for (let k = 1; k < 10; k++) S.cx.fillRect(x + Math.round((k * w) / 10), y + 1, 1, h - 2);
  (S.L.cps || []).forEach((c) => {
    const cpx = x + Math.round(w * Math.min(1, c.x / (S.MODE === "car" ? S.L.finish : S.W)));
    S.cx.fillStyle = "#3fae4f";
    S.cx.fillRect(cpx, y - 2, 1, h + 4);
  });
  S.cx.font = "10px 'Lilita One', sans-serif";
  S.cx.textAlign = "right";
  S.cx.fillStyle = "#ffd23f";
  S.cx.fillText(Math.floor(v * 100) + "%", x - 3, y + 7);
  S.cx.textAlign = "left";
}

/** @param {Game} S */
export function drawMega(S) {
  if (!S.MEGA || S.MEGA.got) return;
  const x = S.MEGA.x,
    y = S.MEGA.y + Math.sin(S.fr * 0.08) * 3;
  S.cx.fillStyle = `rgba(127,214,107,${0.25 + 0.15 * Math.sin(S.fr * 0.2)})`;
  S.cx.beginPath();
  S.cx.arc(x, y, 16, 0, 7);
  S.cx.fill();
  S.cx.save();
  S.cx.translate(x - 8, y - 12);
  gurke(S, 0, 0, 1, { happy: 1 });
  S.cx.restore();
  S.cx.fillStyle = "#ffd23f";
  S.cx.font = "bold 9px 'Lilita One', sans-serif";
  S.cx.textAlign = "center";
  S.cx.fillText("MEGA", x, y - 16);
  S.cx.textAlign = "left";
}

/** @param {Game} S */
export function drawJar(S) {
  if (!S.JAR || S.jarSt !== 0) return;
  const x = S.JAR.x - 6,
    y = S.JAR.y - 8 + Math.round(Math.sin(S.fr * 0.08) * 2);
  S.cx.fillStyle = "rgba(126,249,255,.25)";
  S.cx.beginPath();
  S.cx.arc(x + 6, y + 8, 12 + Math.sin(S.fr * 0.1) * 1.5, 0, 7);
  S.cx.fill();
  S.cx.fillStyle = "#ffd23f";
  S.cx.fillRect(x + 1, y, 10, 3);
  S.cx.fillStyle = "#c79a1a";
  S.cx.fillRect(x + 1, y + 2, 10, 1);
  S.cx.fillStyle = "rgba(191,239,255,.85)";
  S.cx.fillRect(x, y + 3, 12, 13);
  S.cx.fillStyle = "#3fae4f";
  S.cx.fillRect(x + 4, y + 5, 4, 9);
  S.cx.fillStyle = "#7fd66b";
  S.cx.fillRect(x + 5, y + 6, 1, 6);
  S.cx.fillStyle = "rgba(255,255,255,.9)";
  S.cx.fillRect(x + 1, y + 4, 1, 9);
}

/** @param {Game} S */
export function drawPowHUD(S) {
  let x = 6;
  const y = 24;
  if (S.megaT > 0) {
    const w = 120;
    S.cx.fillStyle = "rgba(26,11,46,.8)";
    S.cx.fillRect(S.HX + 140, 30, w + 4, 14);
    S.cx.fillStyle = "#3fae4f";
    S.cx.fillRect(S.HX + 142, 32, (w * S.megaT) / 300, 10);
    S.cx.fillStyle = "#fff";
    S.cx.font = "bold 9px Nunito, sans-serif";
    S.cx.textAlign = "center";
    S.cx.fillText("MEGA-GURKE " + Math.ceil(S.megaT / 60) + " s", S.HX + 202, 40);
    S.cx.textAlign = "left";
  }
  if (S.jarSt === 1) {
    S.cx.fillStyle = "rgba(26,11,46,.7)";
    S.cx.fillRect(x - 2, y - 2, 16, 18);
    S.cx.fillStyle = "#ffd23f";
    S.cx.fillRect(x + 2, y, 8, 2);
    S.cx.fillStyle = "rgba(191,239,255,.9)";
    S.cx.fillRect(x + 1, y + 2, 10, 11);
    S.cx.fillStyle = "#3fae4f";
    S.cx.fillRect(x + 4, y + 4, 4, 7);
    x += 18;
  }
  if ((S.MODE === "fly" && !S.BS) || (S.MODE === "fly" && S.BS)) {
    S.cx.fillStyle = "rgba(26,11,46,.7)";
    S.cx.fillRect(x - 2, y - 2, 34, 18);
    S.cx.font = "bold 10px Nunito, sans-serif";
    S.cx.fillStyle = S.btN ? "#7ef9ff" : "#6a5a8a";
    S.cx.textAlign = "left";
    S.cx.fillText("⏳×" + S.btN, x, y + 11);
  }
  if (S.bt > 0) {
    S.cx.fillStyle = `rgba(126,249,255,${0.1 + 0.05 * Math.sin(S.fr * 0.3)})`;
    S.cx.fillRect(0, 0, S.VW, VH);
    S.cx.strokeStyle = "rgba(126,249,255,.6)";
    S.cx.lineWidth = 3;
    S.cx.strokeRect(1.5, 1.5, S.VW - 3, VH - 3);
  }
}

/** @param {Game} S */
export function drawKORays(S) {
  const t = S.KO.t,
    al = Math.min(1, t / 10) * Math.max(0, 1 - (t - 140) / 60) * 0.35;
  if (al <= 0) return;
  S.cx.save();
  S.cx.translate(S.KO.x, S.KO.y);
  S.cx.rotate(t * 0.025);
  S.cx.globalAlpha = al;
  for (let k = 0; k < 16; k++) {
    S.cx.fillStyle = RAINBOW[k % 7];
    S.cx.beginPath();
    S.cx.moveTo(0, 0);
    const a = (k / 16) * Math.PI * 2;
    S.cx.lineTo(Math.cos(a - 0.09) * 500, Math.sin(a - 0.09) * 500);
    S.cx.lineTo(Math.cos(a + 0.09) * 500, Math.sin(a + 0.09) * 500);
    S.cx.fill();
  }
  S.cx.restore();
}

/** @param {Game} S */
export function drawKOFx(S) {
  S.RING.forEach((r) => {
    S.cx.globalAlpha = Math.max(0, 1 - r.r / r.max);
    S.cx.strokeStyle = r.c;
    S.cx.lineWidth = r.w;
    S.cx.beginPath();
    S.cx.arc(r.x, r.y, r.r, 0, 7);
    S.cx.stroke();
  });
  S.cx.globalAlpha = 1;
  S.CF.forEach((f) => {
    S.cx.save();
    S.cx.translate(f.x, f.y);
    S.cx.rotate(f.a);
    S.cx.fillStyle = f.c;
    S.cx.fillRect(-3, -1.5 * Math.abs(Math.cos(f.a * 1.7)) - 0.5, 6, 3 * Math.abs(Math.cos(f.a * 1.7)) + 1);
    S.cx.restore();
  });
}

/** @param {Game} S */
export function drawKOText(S) {
  if (!S.KO || S.KO.t > 215) return;
  const t = S.KO.t;
  const al = t > 185 ? Math.max(0, 1 - (t - 185) / 30) : 1,
    sc = t < 14 ? 4 - 3 * (t / 14) : 1 + 0.06 * Math.sin(t * 0.35);
  S.cx.save();
  S.cx.globalAlpha = al;
  S.cx.translate(S.VW / 2 + (t < 30 ? (Math.random() - 0.5) * 6 : 0), 92);
  S.cx.rotate(Math.sin(t * 0.12) * 0.06);
  S.cx.scale(sc, sc);
  S.cx.font = "bold 54px 'Lilita One', sans-serif";
  S.cx.textAlign = "center";
  S.cx.textBaseline = "middle";
  S.cx.lineJoin = "round";
  S.cx.lineWidth = 10;
  S.cx.strokeStyle = "#1a0b2e";
  S.cx.strokeText("K.O.!", 0, 0);
  const g = S.cx.createLinearGradient(-90, -30, 90, 30);
  for (let k = 0; k < 7; k++) g.addColorStop(k / 6, RAINBOW[(k + Math.floor(t / 4)) % 7]);
  S.cx.fillStyle = g;
  S.cx.fillText("K.O.!", 0, 0);
  S.cx.restore();
  if (t > 22) {
    const s2 = Math.min(1, (t - 22) / 10);
    S.cx.save();
    S.cx.globalAlpha = al;
    S.cx.translate(S.VW / 2, 132);
    S.cx.scale(s2, s2);
    S.cx.font = "bold 16px 'Lilita One', sans-serif";
    S.cx.textAlign = "center";
    S.cx.textBaseline = "middle";
    S.cx.lineWidth = 5;
    S.cx.strokeStyle = "#1a0b2e";
    const txt = S.KO.name + " BESIEGT!";
    S.cx.strokeText(txt, 0, 0);
    S.cx.fillStyle = S.fr % 10 < 5 ? "#ffd23f" : "#ffffff";
    S.cx.fillText(txt, 0, 0);
    S.cx.restore();
  }
  S.cx.textBaseline = "alphabetic";
  S.cx.globalAlpha = 1;
}

/** @param {Game} S */
export function drawHUD(S) {
  S.HX = (S.VW - 400) / 2;
  drawKOText(S);
  drawScreenSplats(S);
  drawPowHUD(S);
  drawBazHint(S);
  if (S.BS && S.BS.hp > 0) {
    const b = S.BS;
    S.cx.fillStyle = "rgba(26,11,46,.8)";
    S.cx.fillRect(S.HX + 110, 6, 180, 22);
    S.cx.fillStyle = "#3a2a5a";
    S.cx.fillRect(S.HX + 116, 18, 168, 6);
    S.cx.fillStyle = b.inv && S.fr % 6 < 3 ? "#ffffff" : "#ff4f2a";
    S.cx.fillRect(S.HX + 116, 18, (168 * b.hp) / b.max, 6);
    S.cx.fillStyle = "#fff";
    S.cx.font = "11px 'Lilita One', sans-serif";
    S.cx.textAlign = "center";
    S.cx.fillText(b.name, S.HX + 200, 16);
    if (b.sayT) {
      const bx = Math.max(60, Math.min(340, b.x + b.w / 2)),
        by = Math.max(46, b.y - 14);
      S.cx.font = "bold 10px Nunito, sans-serif";
      const w = S.cx.measureText(b.say).width + 12;
      S.cx.fillStyle = "#ffffff";
      S.cx.fillRect(bx - w / 2, by - 14, w, 16);
      S.cx.beginPath();
      S.cx.moveTo(bx - 4, by + 2);
      S.cx.lineTo(bx, by + 7);
      S.cx.lineTo(bx + 4, by + 2);
      S.cx.fill();
      S.cx.fillStyle = "#1a0b2e";
      S.cx.fillText(b.say, bx, by - 3);
    }
  }
  if (S.BS && S.BS.hp <= 0 && !S.BS.dead && !S.fin) {
    S.cx.fillStyle = "#ffd23f";
    S.cx.font = "20px 'Lilita One', sans-serif";
    S.cx.textAlign = "center";
    S.cx.lineWidth = 4;
    S.cx.strokeStyle = "#1a0b2e";
    const t = S.MODE === "fly" ? "BESIEGT! Flieg zur Tür!" : "BESIEGT! Ab zur Tür!";
    S.cx.strokeText(t, S.VW / 2, 70);
    S.cx.fillText(t, S.VW / 2, 70);
  }
  if (S.MODE === "car") {
    S.cx.fillStyle = "rgba(26,11,46,.7)";
    S.cx.fillRect(8, 8, 74, 14);
    S.cx.fillStyle = "#3a2a5a";
    S.cx.fillRect(28, 12, 50, 6);
    S.cx.fillStyle = S.C.nitro > 25 ? "#7ef9ff" : "#ff4f2a";
    S.cx.fillRect(28, 12, (50 * S.C.nitro) / 100, 6);
    S.cx.fillStyle = "#fff";
    S.cx.font = "bold 8px Nunito, sans-serif";
    S.cx.textAlign = "left";
    S.cx.fillText("N₂O", 11, 19);
    progBar(S, Math.min(1, S.C.x / S.L.finish));
  }
  if ((S.MODE === "fly" && !S.BS) || (S.MODE === "run" && S.W > S.VW && !S.BS)) {
    progBar(S, S.MODE === "fly" ? Math.min(1, S.cam / (S.W - S.VW)) : Math.min(1, S.P.x / (S.W - 40)));
  }
  if (S.L.tower && !S.BS) progBar(S, Math.max(0, Math.min(1, (FLOOR - S.P.y - 24) / (FLOOR - S.L.tower - 130))));
  if (S.banner > 0 && !S.dead) {
    S.cx.globalAlpha = Math.min(1, S.banner / 10);
    S.cx.fillStyle = "rgba(26,11,46,.75)";
    S.cx.fillRect(0, 92, S.VW, 44);
    S.cx.fillStyle = "#ffd23f";
    S.cx.font = "22px 'Lilita One', sans-serif";
    S.cx.textAlign = "center";
    S.cx.fillText(S.L.id + "  " + S.L.name, S.VW / 2, 120);
    S.cx.globalAlpha = 1;
  }
}

/** @param {Game} S */
export function drawIris(S) {
  let r = null;
  if (S.dead >= 50 && S.dead < 66) r = 260 * (1 - (S.dead - 50) / 16);
  else if (S.dead >= 66) r = 260 * ((S.dead - 66) / 20);
  if (r === null) return;
  const px = S.MODE === "car" ? S.C.x - S.cam : S.MODE === "fly" ? S.P.x + 17 - S.cam : S.P.x + 8 - S.cam,
    py = S.MODE === "car" ? S.C.y - 10 : S.P.y + 12;
  const ox = S.dead < 66 ? S.P.dx - S.cam : px,
    oy = S.dead < 66 ? S.P.dy : py;
  S.cx.fillStyle = "#0d0520";
  S.cx.beginPath();
  S.cx.rect(0, 0, S.VW, VH);
  S.cx.arc(
    Math.max(20, Math.min(S.VW - 20, ox)),
    Math.max(20, Math.min(220, oy)),
    Math.max(0.1, r),
    0,
    Math.PI * 2,
    true,
  );
  S.cx.fill("evenodd");
}

/** @param {Game} S */
export function drawPause(S) {
  S.cx.save();
  S.cx.fillStyle = "rgba(13,5,32,.86)";
  S.cx.fillRect(0, 0, S.VW, VH);
  S.cx.fillStyle = "#ffd23f";
  S.cx.textAlign = "center";
  S.cx.font = "bold 28px Nunito, sans-serif";
  S.cx.fillText("PAUSE", S.VW / 2, VH / 2 - 6);
  S.cx.fillStyle = "#fff";
  S.cx.font = "bold 11px Nunito, sans-serif";
  S.cx.fillText("Tippen oder ▶ drücken zum Weiterspielen", S.VW / 2, VH / 2 + 18);
  S.cx.restore();
}
