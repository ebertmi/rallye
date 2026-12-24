// @ts-check
// Zeichnen: Geschosse
import { FLOOR } from "../constants.js";

/** @param {Game} S */
export function drawProj(S) {
  S.projectiles.forEach((p) => {
    if (p.warnTimer > 0) {
      const gy = S.mode === "fly" ? S.level.sea || 216 : FLOOR;
      S.ctx.fillStyle = `rgba(255,79,42,${0.25 + 0.35 * /** @type {any} */ (S.frame % 8 < 4)})`;
      S.ctx.beginPath();
      S.ctx.ellipse(p.x + p.w / 2, gy + 1, 11 - p.warnTimer * 0.1, 3, 0, 0, 7);
      S.ctx.fill();
      S.ctx.fillStyle = "#ffd23f";
      S.ctx.font = "bold 12px sans-serif";
      S.ctx.textAlign = "center";
      S.ctx.fillText("!", p.x + p.w / 2, gy - 6);
      return;
    }
    S.ctx.save();
    S.ctx.translate(p.x + (p.centered ? 0 : 0), p.y);
    switch (p.kind) {
      case "wurst":
        S.ctx.rotate(p.rotation);
        S.ctx.fillStyle = "#a0522d";
        S.ctx.beginPath();
        S.ctx.ellipse(0, 0, 8, 3.5, 0, 0, 7);
        S.ctx.fill();
        S.ctx.fillStyle = "#d9824a";
        S.ctx.fillRect(-5, -2, 7, 1);
        break;
      case "doener": {
        const fl = p.vx > 0;
        if (fl) {
          S.ctx.translate(p.w, 0);
          S.ctx.scale(-1, 1);
        } /* Rollo-Döner: Fladen gerollt, Alufolie hinten, Füllung vorne */
        S.ctx.fillStyle = "#e8c27a";
        S.ctx.fillRect(2, 0, p.w - 4, p.h);
        S.ctx.fillStyle = "#c9964a";
        S.ctx.fillRect(4, 1, 2, p.h - 2);
        S.ctx.fillRect(8, 1, 2, p.h - 2);
        S.ctx.fillStyle = "#cfd6e0";
        S.ctx.fillRect(p.w - 5, 0, 5, p.h);
        S.ctx.fillStyle = "#ffffff";
        S.ctx.fillRect(p.w - 4, 1, 1, p.h - 2);
        S.ctx.fillStyle = "#7fd66b";
        S.ctx.fillRect(0, 1, 3, 2);
        S.ctx.fillStyle = "#e8323c";
        S.ctx.fillRect(0, 3, 3, 2);
        S.ctx.fillStyle = "#8a4a2a";
        S.ctx.fillRect(0, 5, 3, 2);
        S.ctx.fillStyle = "rgba(255,255,255,.35)";
        S.ctx.fillRect(p.w + 2, 2, 6, 2);
        break;
      }
      case "kugel":
        S.ctx.fillStyle = "#ffd23f";
        S.ctx.fillRect(0, 0, p.w, p.h);
        S.ctx.fillStyle = "#ff4f2a";
        S.ctx.fillRect(p.vx < 0 ? p.w : -4, 1, 4, p.h - 2);
        S.ctx.fillStyle = "rgba(255,255,255,.4)";
        S.ctx.fillRect(p.vx < 0 ? p.w + 4 : -10, 2, 6, 2);
        break;
      case "shock":
        S.ctx.fillStyle = "#ffd23f";
        S.ctx.beginPath();
        S.ctx.moveTo(0, 12);
        S.ctx.lineTo(6, 0);
        S.ctx.lineTo(12, 12);
        S.ctx.fill();
        S.ctx.fillStyle = "rgba(255,210,63,.4)";
        S.ctx.fillRect(p.vx < 0 ? 12 : -8, 8, 8, 4);
        break;
      case "tomate":
      case "apfel":
        S.ctx.translate(p.w / 2, p.h / 2);
        S.ctx.rotate(p.rotation);
        S.ctx.fillStyle = p.kind === "apfel" ? "#7fd66b" : "#e8323c";
        S.ctx.beginPath();
        S.ctx.arc(0, 0, 6, 0, 7);
        S.ctx.fill();
        S.ctx.fillStyle = "#2e8b3d";
        S.ctx.fillRect(-3, -7, 6, 2);
        S.ctx.fillStyle = "rgba(255,255,255,.5)";
        S.ctx.fillRect(-3, -3, 2, 2);
        break;
      case "banane":
        S.ctx.translate(p.w / 2, p.h / 2);
        S.ctx.rotate(p.rotation);
        S.ctx.strokeStyle = "#ffd23f";
        S.ctx.lineWidth = 4;
        S.ctx.beginPath();
        S.ctx.arc(0, -4, 7, 0.3, Math.PI - 0.3);
        S.ctx.stroke();
        break;
      case "loeffel":
        S.ctx.rotate(p.rotation);
        S.ctx.fillStyle = "#c8894a";
        S.ctx.fillRect(-8, -1.5, 11, 3);
        S.ctx.beginPath();
        S.ctx.ellipse(5, 0, 4, 3, 0, 0, 7);
        S.ctx.fill();
        break;
      case "nudelholz":
        S.ctx.rotate(p.rotation);
        S.ctx.fillStyle = "#e0b070";
        S.ctx.fillRect(-6, -3, 12, 6);
        S.ctx.fillStyle = "#8a5a2a";
        S.ctx.fillRect(-10, -1.5, 4, 3);
        S.ctx.fillRect(6, -1.5, 4, 3);
        break;
      case "rolle":
        S.ctx.translate(p.w / 2, p.h / 2);
        S.ctx.fillStyle = "#e0b070";
        S.ctx.fillRect(-9, -5, 18, 10);
        S.ctx.fillStyle = "#8a5a2a";
        S.ctx.fillRect(-14, -2, 5, 4);
        S.ctx.fillRect(9, -2, 5, 4);
        S.ctx.fillStyle = "rgba(0,0,0,.2)";
        const o = (p.rotation * 4) % 6;
        S.ctx.fillRect(-9 + ((o + 6) % 6), -5, 2, 10);
        S.ctx.fillRect(-9 + ((o + 12) % 18), -5, 2, 10);
        break;
      case "topf":
        S.ctx.fillStyle = "#9aa3b8";
        S.ctx.fillRect(0, 3, p.w, p.h - 3);
        S.ctx.fillStyle = "#cfd6e6";
        S.ctx.fillRect(-2, 2, p.w + 4, 3);
        S.ctx.fillRect(-5, 5, 4, 2);
        S.ctx.fillRect(p.w + 1, 5, 4, 2);
        S.ctx.fillStyle = "#6b6f80";
        S.ctx.fillRect(2, p.h - 3, p.w - 4, 2);
        break;
      case "pfanne":
        S.ctx.translate(p.w / 2, p.h / 2);
        S.ctx.rotate(p.rotation);
        S.ctx.fillStyle = "#3a3a4a";
        S.ctx.beginPath();
        S.ctx.ellipse(0, 0, 8, 6, 0, 0, 7);
        S.ctx.fill();
        S.ctx.fillStyle = "#6b6f80";
        S.ctx.beginPath();
        S.ctx.ellipse(0, 0, 6, 4, 0, 0, 7);
        S.ctx.fill();
        S.ctx.fillStyle = "#1a0b2e";
        S.ctx.fillRect(7, -1.5, 10, 3);
        break;
      case "brett":
        S.ctx.fillStyle = "#c8894a";
        S.ctx.fillRect(0, 0, p.w, p.h);
        S.ctx.fillStyle = "#a0683a";
        S.ctx.fillRect(2, 2, p.w - 8, 1);
        S.ctx.fillStyle = "#1a0b2e";
        S.ctx.beginPath();
        S.ctx.arc(p.vx < 0 ? 4 : p.w - 4, p.h / 2, 1.5, 0, 7);
        S.ctx.fill();
        S.ctx.fillStyle = "rgba(255,255,255,.3)";
        S.ctx.fillRect(p.vx < 0 ? p.w + 2 : -10, 2, 8, 2);
        break;
      case "feder":
        S.ctx.rotate(p.rotation);
        S.ctx.fillStyle = "#3a2a5a";
        S.ctx.beginPath();
        S.ctx.ellipse(0, 0, 7, 2.5, 0, 0, 7);
        S.ctx.fill();
        S.ctx.fillStyle = "#e8e8ff";
        S.ctx.fillRect(-7, -0.5, 14, 1);
        break;
      case "becher":
        S.ctx.translate(p.w / 2, p.h / 2);
        S.ctx.rotate(p.rotation);
        S.ctx.fillStyle = "#b69cff";
        S.ctx.beginPath();
        S.ctx.moveTo(-5, -6);
        S.ctx.lineTo(5, -6);
        S.ctx.lineTo(4, 7);
        S.ctx.lineTo(-4, 7);
        S.ctx.fill();
        S.ctx.fillStyle = "#e8e8f0";
        S.ctx.fillRect(-5, -8, 10, 3);
        S.ctx.fillStyle = "#ff4f9a";
        S.ctx.fillRect(1, -12, 2, 5);
        S.ctx.strokeStyle = "#b69cff";
        S.ctx.lineWidth = 2;
        S.ctx.beginPath();
        S.ctx.arc(6, 0, 3, -1.4, 1.4);
        S.ctx.stroke();
        break;
      case "lasso": {
        S.ctx.translate(p.w / 2, p.h / 2);
        S.ctx.fillStyle = "#ff4f9a";
        S.ctx.fillRect(-8, -4, 16, 10);
        S.ctx.fillStyle = "#ffd23f";
        S.ctx.fillRect(-2, -1, 4, 3);
        S.ctx.strokeStyle = "#c0397b";
        S.ctx.lineWidth = 1.5;
        S.ctx.beginPath();
        S.ctx.arc(0, -4, 5, Math.PI, 0);
        S.ctx.stroke();
        S.ctx.strokeStyle = "#ffd23f";
        S.ctx.beginPath();
        const sw = Math.sin(p.rotation * 2) * 6;
        S.ctx.moveTo(p.vx < 0 ? 8 : -8, 0);
        S.ctx.quadraticCurveTo(p.vx < 0 ? 16 : -16, -10 + sw, p.vx < 0 ? 24 : -24, 2);
        S.ctx.stroke();
        break;
      }
      case "lippenstift":
        S.ctx.fillStyle = "#ffd23f";
        S.ctx.fillRect(5, 4, 8, 10);
        S.ctx.fillStyle = "#e8323c";
        S.ctx.beginPath();
        S.ctx.moveTo(6, 4);
        S.ctx.lineTo(12, 4);
        S.ctx.lineTo(12, 0);
        S.ctx.lineTo(7, -2);
        S.ctx.fill();
        break;
      case "puder":
        S.ctx.fillStyle = "#ff9ac8";
        S.ctx.beginPath();
        S.ctx.ellipse(9, 8, 9, 5, 0, 0, 7);
        S.ctx.fill();
        S.ctx.fillStyle = "#ffd23f";
        S.ctx.fillRect(1, 7, 16, 2);
        S.ctx.fillStyle = "rgba(255,230,240,.6)";
        S.ctx.beginPath();
        S.ctx.arc(9 + Math.sin(S.frame * 0.3) * 3, 0, 4, 0, 7);
        S.ctx.fill();
        break;
      case "parfum":
        S.ctx.fillStyle = "rgba(191,239,255,.85)";
        S.ctx.fillRect(3, 4, 12, 10);
        S.ctx.fillStyle = "#b46cff";
        S.ctx.fillRect(6, 0, 6, 4);
        S.ctx.fillStyle = "#ff4f9a";
        S.ctx.fillRect(5, 8, 8, 4);
        break;
      case "tasche":
        S.ctx.translate(p.w / 2, p.h / 2);
        S.ctx.rotate(p.rotation);
        S.ctx.fillStyle = "#c0397b";
        S.ctx.fillRect(-8, -3, 16, 10);
        S.ctx.strokeStyle = "#ffd23f";
        S.ctx.lineWidth = 1.5;
        S.ctx.beginPath();
        S.ctx.arc(0, -3, 5, Math.PI, 0);
        S.ctx.stroke();
        S.ctx.fillStyle = "#ffd23f";
        S.ctx.fillRect(-2, 0, 4, 3);
        break;
      case "herz":
        S.ctx.fillStyle = "#ff4f9a";
        S.ctx.beginPath();
        S.ctx.moveTo(6, 12);
        S.ctx.bezierCurveTo(-4, 4, 0, -2, 6, 3);
        S.ctx.bezierCurveTo(12, -2, 16, 4, 6, 12);
        S.ctx.fill();
        S.ctx.fillStyle = "rgba(255,79,154,.4)";
        S.ctx.fillRect(p.vx < 0 ? 12 : -8, 6, 8, 3);
        break;
      case "funke":
        S.ctx.fillStyle = S.frame % 4 < 2 ? "#ffd23f" : "#ffffff";
        S.ctx.beginPath();
        S.ctx.arc(4, 4, 4, 0, 7);
        S.ctx.fill();
        break;
      default:
        S.ctx.fillStyle = "#fff";
        S.ctx.fillRect(0, 0, p.w, p.h);
    }
    S.ctx.restore();
  });
}
