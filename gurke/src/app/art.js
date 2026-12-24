// @ts-check
// Kleine Zeichnungen und Szenen: Cape-Vorschau, Gurke, Prinzessin, Titel- und Endszene, Konfetti
import { drawCape } from "../levels/capes.js";
import { byId } from "./dom.js";
import { wornCape } from "./progress.js";
export function capeLoop(cv, id, scale) {
  /* kleine Vorschau: Gurke mit Cape im Wind */
  const cx = cv.getContext("2d");
  let t = 0,
    on = true;
  const f = () => {
    if (!on || !cv.isConnected) return;
    t++;
    cx.clearRect(0, 0, cv.width, cv.height);
    cx.save();
    cx.translate(cv.width / 2 - 8 * scale + 4 * scale, cv.height - 26 * scale);
    cx.scale(scale, scale);
    if (id) drawCape(cx, 0, 0, 1, id, t, 0.8);
    pixGurke(cx, 0, 0, 1, true, true);
    cx.restore();
    requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
  return () => {
    on = false;
  };
}
/* ---------- Kleine Szenen (Titel und Ende) ---------- */
export function pixGurke(cx, x, y, f, happy, noCape) {
  if (!noCape && wornCape()) drawCape(cx, x, y, f, wornCape(), performance.now() / 16, 1);
  const r = (c, a, b, w, h) => {
    cx.fillStyle = c;
    cx.fillRect(f > 0 ? x + a : x + 16 - a - w, y + b, w, h);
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
  r("#ffffff", 7, 6, 3, 3);
  r("#ffffff", 11, 6, 3, 3);
  r("#1a0b2e", 9, 7, 1, 2);
  r("#1a0b2e", 13, 7, 1, 2);
  r("#1a0b2e", 9, 11, 4, 1);
  if (happy) {
    r("#1a0b2e", 8, 10, 1, 1);
    r("#1a0b2e", 13, 10, 1, 1);
  }
  r("#ff4f9a", 2, 2, 12, 2);
  r("#ff4f9a", 1, 3, 2, 3);
  r("#1f6b2c", 5, 21, 2, 3);
  r("#1f6b2c", 10, 21, 2, 3);
}
export function pixPrinz(cx, x, y, t) {
  /* Passenger Princess Evelyn (eigene Figur) */
  const H = "#6b3e1f",
    S = "#f1c7a0";
  cx.fillStyle = H;
  cx.beginPath();
  cx.ellipse(x + 24, y + 30, 16, 22, 0, 0, 7);
  cx.fill();
  cx.fillStyle = S;
  cx.fillRect(x + 16, y + 62, 5, 9);
  cx.fillRect(x + 27, y + 62, 5, 9);
  cx.fillStyle = "#ff4f9a";
  cx.fillRect(x + 13, y + 69, 10, 5);
  cx.fillRect(x + 26, y + 69, 10, 5);
  cx.beginPath();
  cx.moveTo(x + 15, y + 36);
  cx.lineTo(x + 33, y + 36);
  cx.lineTo(x + 44, y + 64);
  cx.lineTo(x + 4, y + 64);
  cx.fill();
  cx.fillStyle = S;
  cx.beginPath();
  cx.arc(x + 24, y + 22, 11, 0, 7);
  cx.fill();
  cx.fillRect(x + 36, y + 30 + Math.sin(t * 0.3) * 4, 6, 10);
  cx.fillStyle = H;
  cx.beginPath();
  cx.arc(x + 24, y + 17, 12, Math.PI, 0);
  cx.fill();
  cx.fillRect(x + 11, y + 15, 5, 20);
  cx.fillRect(x + 32, y + 15, 5, 20);
  cx.fillStyle = "#ffd23f";
  cx.beginPath();
  cx.moveTo(x + 16, y + 6);
  cx.lineTo(x + 18, y - 2);
  cx.lineTo(x + 21, y + 3);
  cx.lineTo(x + 24, y - 4);
  cx.lineTo(x + 27, y + 3);
  cx.lineTo(x + 30, y - 2);
  cx.lineTo(x + 32, y + 6);
  cx.fill();
  cx.fillStyle = "#4a2a10";
  cx.fillRect(x + 18, y + 20, 3, 3);
  cx.fillRect(x + 27, y + 20, 3, 3);
  cx.fillStyle = "#e8323c";
  cx.beginPath();
  cx.arc(x + 24, y + 27, 3.5, 0, Math.PI);
  cx.fill();
}
export const hero = (() => {
  const cv = /** @type {HTMLCanvasElement} */ (byId("heroCv")),
    cx = cv.getContext("2d"),
    d = Math.min(3, devicePixelRatio || 1);
  cv.width = 400 * d;
  cv.height = 150 * d;
  cx.scale(d, d);
  let raf = 0,
    t = 0;
  const spoons = [];
  function frame() {
    t++;
    const g = cx.createLinearGradient(0, 0, 0, 150);
    g.addColorStop(0, "#1a0b2e");
    g.addColorStop(1, "#6a2a7a");
    cx.fillStyle = g;
    cx.fillRect(0, 0, 400, 150);
    cx.fillStyle = "rgba(255,79,163,.35)";
    cx.beginPath();
    cx.arc(200, 120, 60, Math.PI, 0);
    cx.fill();
    cx.fillStyle = "#3a1a70";
    for (let k = 0; k < 9; k++) {
      const x = ((((k * 61 - t * 0.8) % 480) + 480) % 480) - 40,
        h = 30 + ((k * 37) % 50);
      cx.fillRect(x, 120 - h, 34, h);
    }
    cx.fillStyle = "#ff4f9a";
    cx.fillRect(0, 120, 400, 30);
    cx.fillStyle = "#ffd23f";
    cx.fillRect(0, 120, 400, 4);
    cx.fillStyle = "rgba(0,0,0,.15)";
    for (let x = -((t * 2) % 36); x < 400; x += 36) cx.fillRect(x, 132, 14, 4);
    const gx = 250 + Math.sin(t * 0.03) * 20,
      jump = Math.abs(Math.sin(t * 0.12)) * 10;
    cx.save();
    cx.translate(gx, 96 - jump);
    cx.scale(1.4, 1.4);
    pixGurke(cx, 0, 0, 1, false);
    cx.restore();
    cx.fillStyle = "#fff";
    cx.font = "bold 9px Nunito";
    if (t % 120 < 60) cx.fillText("Hilfe!", gx + 2, 84 - jump);
    const kx = 70 + Math.sin(t * 0.03 + 1) * 14;
    cx.save();
    cx.translate(kx, 46);
    pixPrinz(cx, 0, 0, t);
    cx.restore();
    if (t % 240 < 90) {
      cx.fillStyle = "#fff";
      cx.font = "bold 9px Nunito";
      cx.fillText(t % 480 < 240 ? "Knuddel mich! Hihi!" : "Sitzheizung an!", kx - 4, 40);
    }
    if (t % 70 === 0)
      spoons.push({ x: kx + 44, y: 76, vx: 3 + Math.random() * 1.5, vy: -3, r: 0, k: t % 140 === 0 ? 1 : 0 });
    spoons.forEach((s) => {
      s.vy += 0.12;
      s.x += s.vx;
      s.y += s.vy;
      s.r += 0.3;
      cx.save();
      cx.translate(s.x, s.y);
      cx.rotate(s.r);
      if (s.k) {
        cx.fillStyle = "#e8323c";
        cx.fillRect(-2, -6, 4, 9);
        cx.fillStyle = "#ffd23f";
        cx.fillRect(-2, 3, 4, 4);
      } else {
        cx.fillStyle = "#5dc8b0";
        cx.fillRect(-4, -6, 8, 12);
        cx.fillStyle = "#e8e8f0";
        cx.fillRect(-5, -8, 10, 3);
        cx.fillRect(4, -3, 3, 6);
      }
      cx.restore();
    });
    for (let i = spoons.length - 1; i >= 0; i--) if (spoons[i].y > 160) spoons.splice(i, 1);
    raf = requestAnimationFrame(frame);
  }
  return {
    start() {
      if (!raf) raf = requestAnimationFrame(frame);
    },
    stop() {
      cancelAnimationFrame(raf);
      raf = 0;
    },
  };
})();
export function endScene() {
  const cv = /** @type {HTMLCanvasElement} */ (byId("endCv")),
    cx = cv.getContext("2d"),
    d = Math.min(3, devicePixelRatio || 1);
  cv.width = 400 * d;
  cv.height = 150 * d;
  cx.scale(d, d);
  let t = 0,
    raf = 0;
  const f = () => {
    t++;
    const g = cx.createLinearGradient(0, 0, 0, 150);
    g.addColorStop(0, "#0f1f3a");
    g.addColorStop(1, "#2b4a6e");
    cx.fillStyle = g;
    cx.fillRect(0, 0, 400, 150);
    for (let k = 0; k < 6; k++) {
      const a = (t * 0.02 + k) * 1.3,
        x = 60 + k * 60,
        y = 40 + Math.sin(a) * 10;
      cx.fillStyle = ["#ffd23f", "#ff4f9a", "#7ef9ff", "#5dffb0", "#ff9a3c", "#b69cff"][k];
      for (let j = 0; j < 8; j++) {
        const r = (t * 1.5 + k * 20) % 40;
        cx.fillRect(x + Math.cos(j * 0.8) * r, y + Math.sin(j * 0.8) * r, 3, 3);
      }
    }
    cx.fillStyle = "#4fae5a";
    cx.fillRect(0, 120, 400, 30);
    cx.fillStyle = "#ffd23f";
    cx.fillRect(0, 120, 400, 4);
    const j = Math.abs(Math.sin(t * 0.15)) * 18;
    cx.save();
    cx.translate(184, 86 - j);
    cx.scale(1.5, 1.5);
    pixGurke(cx, 0, 0, 1, true);
    cx.restore();
    cx.save();
    cx.translate(330, 96);
    cx.scale(0.6, 0.6);
    cx.globalAlpha = 0.9;
    pixPrinz(cx, 0, 0, 0);
    cx.restore();
    cx.fillStyle = "#fff";
    cx.font = "bold 9px Nunito";
    cx.fillText("Menno… knuddeln?", 300, 88);
    cx.fillStyle = "#ffd23f";
    cx.font = "16px 'Lilita One'";
    cx.textAlign = "center";
    cx.fillText("CUCUMBER SAVED!", 200, 24);
    cx.textAlign = "left";
    raf = requestAnimationFrame(f);
  };
  f();
  /** @type {any} */ (endScene).stop = () => cancelAnimationFrame(raf);
}
export function confetti(ms) {
  const cv = /** @type {HTMLCanvasElement} */ (byId("conf")),
    cx = cv.getContext("2d");
  cv.hidden = false;
  cv.width = innerWidth;
  cv.height = innerHeight;
  const P = [];
  for (let k = 0; k < 140; k++)
    P.push({
      x: Math.random() * cv.width,
      y: -Math.random() * cv.height,
      vy: 2 + Math.random() * 3,
      vx: (Math.random() - 0.5) * 2,
      r: Math.random() * 6,
      c: ["#ffd23f", "#ff4fa3", "#7ef9ff", "#5dffb0", "#fff"][k % 5],
    });
  const end = performance.now() + ms;
  const f = (t) => {
    cx.clearRect(0, 0, cv.width, cv.height);
    P.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.r += 0.1;
      if (p.y > cv.height && t < end - 1000) p.y = -10;
      cx.save();
      cx.translate(p.x, p.y);
      cx.rotate(p.r);
      cx.fillStyle = p.c;
      cx.fillRect(-4, -2, 8, 4);
      cx.restore();
    });
    if (t < end) requestAnimationFrame(f);
    else cv.hidden = true;
  };
  requestAnimationFrame(f);
}
