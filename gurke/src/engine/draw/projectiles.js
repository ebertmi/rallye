// @ts-check
// Zeichnen: Geschosse
import { FLOOR } from "../constants.js";

/** @param {Game} S */
export function drawProj(S) {
  S.PR.forEach((p) => {
    if (p.warn > 0) {
      const gy = S.MODE === "fly" ? S.L.sea || 216 : FLOOR;
      S.cx.fillStyle = `rgba(255,79,42,${0.25 + 0.35 * /** @type {any} */ (S.fr % 8 < 4)})`;
      S.cx.beginPath();
      S.cx.ellipse(p.x + p.w / 2, gy + 1, 11 - p.warn * 0.1, 3, 0, 0, 7);
      S.cx.fill();
      S.cx.fillStyle = "#ffd23f";
      S.cx.font = "bold 12px sans-serif";
      S.cx.textAlign = "center";
      S.cx.fillText("!", p.x + p.w / 2, gy - 6);
      return;
    }
    S.cx.save();
    S.cx.translate(p.x + (p.cent ? 0 : 0), p.y);
    switch (p.kind) {
      case "wurst":
        S.cx.rotate(p.rot);
        S.cx.fillStyle = "#a0522d";
        S.cx.beginPath();
        S.cx.ellipse(0, 0, 8, 3.5, 0, 0, 7);
        S.cx.fill();
        S.cx.fillStyle = "#d9824a";
        S.cx.fillRect(-5, -2, 7, 1);
        break;
      case "doener": {
        const fl = p.vx > 0;
        if (fl) {
          S.cx.translate(p.w, 0);
          S.cx.scale(-1, 1);
        } /* Rollo-Döner: Fladen gerollt, Alufolie hinten, Füllung vorne */
        S.cx.fillStyle = "#e8c27a";
        S.cx.fillRect(2, 0, p.w - 4, p.h);
        S.cx.fillStyle = "#c9964a";
        S.cx.fillRect(4, 1, 2, p.h - 2);
        S.cx.fillRect(8, 1, 2, p.h - 2);
        S.cx.fillStyle = "#cfd6e0";
        S.cx.fillRect(p.w - 5, 0, 5, p.h);
        S.cx.fillStyle = "#ffffff";
        S.cx.fillRect(p.w - 4, 1, 1, p.h - 2);
        S.cx.fillStyle = "#7fd66b";
        S.cx.fillRect(0, 1, 3, 2);
        S.cx.fillStyle = "#e8323c";
        S.cx.fillRect(0, 3, 3, 2);
        S.cx.fillStyle = "#8a4a2a";
        S.cx.fillRect(0, 5, 3, 2);
        S.cx.fillStyle = "rgba(255,255,255,.35)";
        S.cx.fillRect(p.w + 2, 2, 6, 2);
        break;
      }
      case "kugel":
        S.cx.fillStyle = "#ffd23f";
        S.cx.fillRect(0, 0, p.w, p.h);
        S.cx.fillStyle = "#ff4f2a";
        S.cx.fillRect(p.vx < 0 ? p.w : -4, 1, 4, p.h - 2);
        S.cx.fillStyle = "rgba(255,255,255,.4)";
        S.cx.fillRect(p.vx < 0 ? p.w + 4 : -10, 2, 6, 2);
        break;
      case "shock":
        S.cx.fillStyle = "#ffd23f";
        S.cx.beginPath();
        S.cx.moveTo(0, 12);
        S.cx.lineTo(6, 0);
        S.cx.lineTo(12, 12);
        S.cx.fill();
        S.cx.fillStyle = "rgba(255,210,63,.4)";
        S.cx.fillRect(p.vx < 0 ? 12 : -8, 8, 8, 4);
        break;
      case "tomate":
      case "apfel":
        S.cx.translate(p.w / 2, p.h / 2);
        S.cx.rotate(p.rot);
        S.cx.fillStyle = p.kind === "apfel" ? "#7fd66b" : "#e8323c";
        S.cx.beginPath();
        S.cx.arc(0, 0, 6, 0, 7);
        S.cx.fill();
        S.cx.fillStyle = "#2e8b3d";
        S.cx.fillRect(-3, -7, 6, 2);
        S.cx.fillStyle = "rgba(255,255,255,.5)";
        S.cx.fillRect(-3, -3, 2, 2);
        break;
      case "banane":
        S.cx.translate(p.w / 2, p.h / 2);
        S.cx.rotate(p.rot);
        S.cx.strokeStyle = "#ffd23f";
        S.cx.lineWidth = 4;
        S.cx.beginPath();
        S.cx.arc(0, -4, 7, 0.3, Math.PI - 0.3);
        S.cx.stroke();
        break;
      case "loeffel":
        S.cx.rotate(p.rot);
        S.cx.fillStyle = "#c8894a";
        S.cx.fillRect(-8, -1.5, 11, 3);
        S.cx.beginPath();
        S.cx.ellipse(5, 0, 4, 3, 0, 0, 7);
        S.cx.fill();
        break;
      case "nudelholz":
        S.cx.rotate(p.rot);
        S.cx.fillStyle = "#e0b070";
        S.cx.fillRect(-6, -3, 12, 6);
        S.cx.fillStyle = "#8a5a2a";
        S.cx.fillRect(-10, -1.5, 4, 3);
        S.cx.fillRect(6, -1.5, 4, 3);
        break;
      case "rolle":
        S.cx.translate(p.w / 2, p.h / 2);
        S.cx.fillStyle = "#e0b070";
        S.cx.fillRect(-9, -5, 18, 10);
        S.cx.fillStyle = "#8a5a2a";
        S.cx.fillRect(-14, -2, 5, 4);
        S.cx.fillRect(9, -2, 5, 4);
        S.cx.fillStyle = "rgba(0,0,0,.2)";
        const o = (p.rot * 4) % 6;
        S.cx.fillRect(-9 + ((o + 6) % 6), -5, 2, 10);
        S.cx.fillRect(-9 + ((o + 12) % 18), -5, 2, 10);
        break;
      case "topf":
        S.cx.fillStyle = "#9aa3b8";
        S.cx.fillRect(0, 3, p.w, p.h - 3);
        S.cx.fillStyle = "#cfd6e6";
        S.cx.fillRect(-2, 2, p.w + 4, 3);
        S.cx.fillRect(-5, 5, 4, 2);
        S.cx.fillRect(p.w + 1, 5, 4, 2);
        S.cx.fillStyle = "#6b6f80";
        S.cx.fillRect(2, p.h - 3, p.w - 4, 2);
        break;
      case "pfanne":
        S.cx.translate(p.w / 2, p.h / 2);
        S.cx.rotate(p.rot);
        S.cx.fillStyle = "#3a3a4a";
        S.cx.beginPath();
        S.cx.ellipse(0, 0, 8, 6, 0, 0, 7);
        S.cx.fill();
        S.cx.fillStyle = "#6b6f80";
        S.cx.beginPath();
        S.cx.ellipse(0, 0, 6, 4, 0, 0, 7);
        S.cx.fill();
        S.cx.fillStyle = "#1a0b2e";
        S.cx.fillRect(7, -1.5, 10, 3);
        break;
      case "brett":
        S.cx.fillStyle = "#c8894a";
        S.cx.fillRect(0, 0, p.w, p.h);
        S.cx.fillStyle = "#a0683a";
        S.cx.fillRect(2, 2, p.w - 8, 1);
        S.cx.fillStyle = "#1a0b2e";
        S.cx.beginPath();
        S.cx.arc(p.vx < 0 ? 4 : p.w - 4, p.h / 2, 1.5, 0, 7);
        S.cx.fill();
        S.cx.fillStyle = "rgba(255,255,255,.3)";
        S.cx.fillRect(p.vx < 0 ? p.w + 2 : -10, 2, 8, 2);
        break;
      case "feder":
        S.cx.rotate(p.rot);
        S.cx.fillStyle = "#3a2a5a";
        S.cx.beginPath();
        S.cx.ellipse(0, 0, 7, 2.5, 0, 0, 7);
        S.cx.fill();
        S.cx.fillStyle = "#e8e8ff";
        S.cx.fillRect(-7, -0.5, 14, 1);
        break;
      case "becher":
        S.cx.translate(p.w / 2, p.h / 2);
        S.cx.rotate(p.rot);
        S.cx.fillStyle = "#b69cff";
        S.cx.beginPath();
        S.cx.moveTo(-5, -6);
        S.cx.lineTo(5, -6);
        S.cx.lineTo(4, 7);
        S.cx.lineTo(-4, 7);
        S.cx.fill();
        S.cx.fillStyle = "#e8e8f0";
        S.cx.fillRect(-5, -8, 10, 3);
        S.cx.fillStyle = "#ff4f9a";
        S.cx.fillRect(1, -12, 2, 5);
        S.cx.strokeStyle = "#b69cff";
        S.cx.lineWidth = 2;
        S.cx.beginPath();
        S.cx.arc(6, 0, 3, -1.4, 1.4);
        S.cx.stroke();
        break;
      case "lasso": {
        S.cx.translate(p.w / 2, p.h / 2);
        S.cx.fillStyle = "#ff4f9a";
        S.cx.fillRect(-8, -4, 16, 10);
        S.cx.fillStyle = "#ffd23f";
        S.cx.fillRect(-2, -1, 4, 3);
        S.cx.strokeStyle = "#c0397b";
        S.cx.lineWidth = 1.5;
        S.cx.beginPath();
        S.cx.arc(0, -4, 5, Math.PI, 0);
        S.cx.stroke();
        S.cx.strokeStyle = "#ffd23f";
        S.cx.beginPath();
        const sw = Math.sin(p.rot * 2) * 6;
        S.cx.moveTo(p.vx < 0 ? 8 : -8, 0);
        S.cx.quadraticCurveTo(p.vx < 0 ? 16 : -16, -10 + sw, p.vx < 0 ? 24 : -24, 2);
        S.cx.stroke();
        break;
      }
      case "lippenstift":
        S.cx.fillStyle = "#ffd23f";
        S.cx.fillRect(5, 4, 8, 10);
        S.cx.fillStyle = "#e8323c";
        S.cx.beginPath();
        S.cx.moveTo(6, 4);
        S.cx.lineTo(12, 4);
        S.cx.lineTo(12, 0);
        S.cx.lineTo(7, -2);
        S.cx.fill();
        break;
      case "puder":
        S.cx.fillStyle = "#ff9ac8";
        S.cx.beginPath();
        S.cx.ellipse(9, 8, 9, 5, 0, 0, 7);
        S.cx.fill();
        S.cx.fillStyle = "#ffd23f";
        S.cx.fillRect(1, 7, 16, 2);
        S.cx.fillStyle = "rgba(255,230,240,.6)";
        S.cx.beginPath();
        S.cx.arc(9 + Math.sin(S.fr * 0.3) * 3, 0, 4, 0, 7);
        S.cx.fill();
        break;
      case "parfum":
        S.cx.fillStyle = "rgba(191,239,255,.85)";
        S.cx.fillRect(3, 4, 12, 10);
        S.cx.fillStyle = "#b46cff";
        S.cx.fillRect(6, 0, 6, 4);
        S.cx.fillStyle = "#ff4f9a";
        S.cx.fillRect(5, 8, 8, 4);
        break;
      case "tasche":
        S.cx.translate(p.w / 2, p.h / 2);
        S.cx.rotate(p.rot);
        S.cx.fillStyle = "#c0397b";
        S.cx.fillRect(-8, -3, 16, 10);
        S.cx.strokeStyle = "#ffd23f";
        S.cx.lineWidth = 1.5;
        S.cx.beginPath();
        S.cx.arc(0, -3, 5, Math.PI, 0);
        S.cx.stroke();
        S.cx.fillStyle = "#ffd23f";
        S.cx.fillRect(-2, 0, 4, 3);
        break;
      case "herz":
        S.cx.fillStyle = "#ff4f9a";
        S.cx.beginPath();
        S.cx.moveTo(6, 12);
        S.cx.bezierCurveTo(-4, 4, 0, -2, 6, 3);
        S.cx.bezierCurveTo(12, -2, 16, 4, 6, 12);
        S.cx.fill();
        S.cx.fillStyle = "rgba(255,79,154,.4)";
        S.cx.fillRect(p.vx < 0 ? 12 : -8, 6, 8, 3);
        break;
      case "funke":
        S.cx.fillStyle = S.fr % 4 < 2 ? "#ffd23f" : "#ffffff";
        S.cx.beginPath();
        S.cx.arc(4, 4, 4, 0, 7);
        S.cx.fill();
        break;
      default:
        S.cx.fillStyle = "#fff";
        S.cx.fillRect(0, 0, p.w, p.h);
    }
    S.cx.restore();
  });
}
