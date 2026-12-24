// Zeichnen: Geschosse
import { floorY } from "../constants.ts";

/* Becher (Ursprung Mitte, schon gedreht); auch von der Ansicht „projectiles“ genutzt */
export function paintBecher(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = "#b69cff";
  ctx.beginPath();
  ctx.moveTo(-5, -6);
  ctx.lineTo(5, -6);
  ctx.lineTo(4, 7);
  ctx.lineTo(-4, 7);
  ctx.fill();
  ctx.fillStyle = "#e8e8f0";
  ctx.fillRect(-5, -8, 10, 3);
  ctx.fillStyle = "#ff4f9a";
  ctx.fillRect(1, -12, 2, 5);
  ctx.strokeStyle = "#b69cff";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(6, 0, 3, -1.4, 1.4);
  ctx.stroke();
}

export function drawProj(game: Game) {
  game.projectiles.forEach((p) => {
    if (
      game.nativeViews.has("projectiles") &&
      (p.kind === "wurst" || p.kind === "apfel" || p.kind === "becher" || p.warnTimer > 0)
    )
      return; /* die Ansicht „projectiles“ zeigt Würste, Äpfel, Becher und Warnhinweise */
    if (p.warnTimer > 0) {
      const gy = game.mode === "fly" ? game.level.sea || 216 : floorY;
      game.ctx.fillStyle = `rgba(255,79,42,${0.25 + 0.35 * ((game.frame % 8 < 4) as any)})`;
      game.ctx.beginPath();
      game.ctx.ellipse(p.x + p.w / 2, gy + 1, 11 - p.warnTimer * 0.1, 3, 0, 0, 7);
      game.ctx.fill();
      game.ctx.fillStyle = "#ffd23f";
      game.ctx.font = "bold 12px sans-serif";
      game.ctx.textAlign = "center";
      game.ctx.fillText("!", p.x + p.w / 2, gy - 6);
      return;
    }
    game.ctx.save();
    game.ctx.translate(p.x + (p.centered ? 0 : 0), p.y);
    switch (p.kind) {
      case "wurst":
        game.ctx.rotate(p.rotation);
        game.ctx.fillStyle = "#a0522d";
        game.ctx.beginPath();
        game.ctx.ellipse(0, 0, 8, 3.5, 0, 0, 7);
        game.ctx.fill();
        game.ctx.fillStyle = "#d9824a";
        game.ctx.fillRect(-5, -2, 7, 1);
        break;
      case "doener": {
        const fl = p.vx > 0;
        if (fl) {
          game.ctx.translate(p.w, 0);
          game.ctx.scale(-1, 1);
        } /* Rollo-Döner: Fladen gerollt, Alufolie hinten, Füllung vorne */
        game.ctx.fillStyle = "#e8c27a";
        game.ctx.fillRect(2, 0, p.w - 4, p.h);
        game.ctx.fillStyle = "#c9964a";
        game.ctx.fillRect(4, 1, 2, p.h - 2);
        game.ctx.fillRect(8, 1, 2, p.h - 2);
        game.ctx.fillStyle = "#cfd6e0";
        game.ctx.fillRect(p.w - 5, 0, 5, p.h);
        game.ctx.fillStyle = "#ffffff";
        game.ctx.fillRect(p.w - 4, 1, 1, p.h - 2);
        game.ctx.fillStyle = "#7fd66b";
        game.ctx.fillRect(0, 1, 3, 2);
        game.ctx.fillStyle = "#e8323c";
        game.ctx.fillRect(0, 3, 3, 2);
        game.ctx.fillStyle = "#8a4a2a";
        game.ctx.fillRect(0, 5, 3, 2);
        game.ctx.fillStyle = "rgba(255,255,255,.35)";
        game.ctx.fillRect(p.w + 2, 2, 6, 2);
        break;
      }
      case "kugel":
        game.ctx.fillStyle = "#ffd23f";
        game.ctx.fillRect(0, 0, p.w, p.h);
        game.ctx.fillStyle = "#ff4f2a";
        game.ctx.fillRect(p.vx < 0 ? p.w : -4, 1, 4, p.h - 2);
        game.ctx.fillStyle = "rgba(255,255,255,.4)";
        game.ctx.fillRect(p.vx < 0 ? p.w + 4 : -10, 2, 6, 2);
        break;
      case "shock":
        game.ctx.fillStyle = "#ffd23f";
        game.ctx.beginPath();
        game.ctx.moveTo(0, 12);
        game.ctx.lineTo(6, 0);
        game.ctx.lineTo(12, 12);
        game.ctx.fill();
        game.ctx.fillStyle = "rgba(255,210,63,.4)";
        game.ctx.fillRect(p.vx < 0 ? 12 : -8, 8, 8, 4);
        break;
      case "tomate":
      case "apfel":
        game.ctx.translate(p.w / 2, p.h / 2);
        game.ctx.rotate(p.rotation);
        game.ctx.fillStyle = p.kind === "apfel" ? "#7fd66b" : "#e8323c";
        game.ctx.beginPath();
        game.ctx.arc(0, 0, 6, 0, 7);
        game.ctx.fill();
        game.ctx.fillStyle = "#2e8b3d";
        game.ctx.fillRect(-3, -7, 6, 2);
        game.ctx.fillStyle = "rgba(255,255,255,.5)";
        game.ctx.fillRect(-3, -3, 2, 2);
        break;
      case "banane":
        game.ctx.translate(p.w / 2, p.h / 2);
        game.ctx.rotate(p.rotation);
        game.ctx.strokeStyle = "#ffd23f";
        game.ctx.lineWidth = 4;
        game.ctx.beginPath();
        game.ctx.arc(0, -4, 7, 0.3, Math.PI - 0.3);
        game.ctx.stroke();
        break;
      case "loeffel":
        game.ctx.rotate(p.rotation);
        game.ctx.fillStyle = "#c8894a";
        game.ctx.fillRect(-8, -1.5, 11, 3);
        game.ctx.beginPath();
        game.ctx.ellipse(5, 0, 4, 3, 0, 0, 7);
        game.ctx.fill();
        break;
      case "nudelholz":
        game.ctx.rotate(p.rotation);
        game.ctx.fillStyle = "#e0b070";
        game.ctx.fillRect(-6, -3, 12, 6);
        game.ctx.fillStyle = "#8a5a2a";
        game.ctx.fillRect(-10, -1.5, 4, 3);
        game.ctx.fillRect(6, -1.5, 4, 3);
        break;
      case "rolle":
        game.ctx.translate(p.w / 2, p.h / 2);
        game.ctx.fillStyle = "#e0b070";
        game.ctx.fillRect(-9, -5, 18, 10);
        game.ctx.fillStyle = "#8a5a2a";
        game.ctx.fillRect(-14, -2, 5, 4);
        game.ctx.fillRect(9, -2, 5, 4);
        game.ctx.fillStyle = "rgba(0,0,0,.2)";
        const o = (p.rotation * 4) % 6;
        game.ctx.fillRect(-9 + ((o + 6) % 6), -5, 2, 10);
        game.ctx.fillRect(-9 + ((o + 12) % 18), -5, 2, 10);
        break;
      case "topf":
        game.ctx.fillStyle = "#9aa3b8";
        game.ctx.fillRect(0, 3, p.w, p.h - 3);
        game.ctx.fillStyle = "#cfd6e6";
        game.ctx.fillRect(-2, 2, p.w + 4, 3);
        game.ctx.fillRect(-5, 5, 4, 2);
        game.ctx.fillRect(p.w + 1, 5, 4, 2);
        game.ctx.fillStyle = "#6b6f80";
        game.ctx.fillRect(2, p.h - 3, p.w - 4, 2);
        break;
      case "pfanne":
        game.ctx.translate(p.w / 2, p.h / 2);
        game.ctx.rotate(p.rotation);
        game.ctx.fillStyle = "#3a3a4a";
        game.ctx.beginPath();
        game.ctx.ellipse(0, 0, 8, 6, 0, 0, 7);
        game.ctx.fill();
        game.ctx.fillStyle = "#6b6f80";
        game.ctx.beginPath();
        game.ctx.ellipse(0, 0, 6, 4, 0, 0, 7);
        game.ctx.fill();
        game.ctx.fillStyle = "#1a0b2e";
        game.ctx.fillRect(7, -1.5, 10, 3);
        break;
      case "brett":
        game.ctx.fillStyle = "#c8894a";
        game.ctx.fillRect(0, 0, p.w, p.h);
        game.ctx.fillStyle = "#a0683a";
        game.ctx.fillRect(2, 2, p.w - 8, 1);
        game.ctx.fillStyle = "#1a0b2e";
        game.ctx.beginPath();
        game.ctx.arc(p.vx < 0 ? 4 : p.w - 4, p.h / 2, 1.5, 0, 7);
        game.ctx.fill();
        game.ctx.fillStyle = "rgba(255,255,255,.3)";
        game.ctx.fillRect(p.vx < 0 ? p.w + 2 : -10, 2, 8, 2);
        break;
      case "feder":
        game.ctx.rotate(p.rotation);
        game.ctx.fillStyle = "#3a2a5a";
        game.ctx.beginPath();
        game.ctx.ellipse(0, 0, 7, 2.5, 0, 0, 7);
        game.ctx.fill();
        game.ctx.fillStyle = "#e8e8ff";
        game.ctx.fillRect(-7, -0.5, 14, 1);
        break;
      case "becher":
        game.ctx.translate(p.w / 2, p.h / 2);
        game.ctx.rotate(p.rotation);
        paintBecher(game.ctx);
        break;
      case "lasso": {
        game.ctx.translate(p.w / 2, p.h / 2);
        game.ctx.fillStyle = "#ff4f9a";
        game.ctx.fillRect(-8, -4, 16, 10);
        game.ctx.fillStyle = "#ffd23f";
        game.ctx.fillRect(-2, -1, 4, 3);
        game.ctx.strokeStyle = "#c0397b";
        game.ctx.lineWidth = 1.5;
        game.ctx.beginPath();
        game.ctx.arc(0, -4, 5, Math.PI, 0);
        game.ctx.stroke();
        game.ctx.strokeStyle = "#ffd23f";
        game.ctx.beginPath();
        const sw = Math.sin(p.rotation * 2) * 6;
        game.ctx.moveTo(p.vx < 0 ? 8 : -8, 0);
        game.ctx.quadraticCurveTo(p.vx < 0 ? 16 : -16, -10 + sw, p.vx < 0 ? 24 : -24, 2);
        game.ctx.stroke();
        break;
      }
      case "lippenstift":
        game.ctx.fillStyle = "#ffd23f";
        game.ctx.fillRect(5, 4, 8, 10);
        game.ctx.fillStyle = "#e8323c";
        game.ctx.beginPath();
        game.ctx.moveTo(6, 4);
        game.ctx.lineTo(12, 4);
        game.ctx.lineTo(12, 0);
        game.ctx.lineTo(7, -2);
        game.ctx.fill();
        break;
      case "puder":
        game.ctx.fillStyle = "#ff9ac8";
        game.ctx.beginPath();
        game.ctx.ellipse(9, 8, 9, 5, 0, 0, 7);
        game.ctx.fill();
        game.ctx.fillStyle = "#ffd23f";
        game.ctx.fillRect(1, 7, 16, 2);
        game.ctx.fillStyle = "rgba(255,230,240,.6)";
        game.ctx.beginPath();
        game.ctx.arc(9 + Math.sin(game.frame * 0.3) * 3, 0, 4, 0, 7);
        game.ctx.fill();
        break;
      case "parfum":
        game.ctx.fillStyle = "rgba(191,239,255,.85)";
        game.ctx.fillRect(3, 4, 12, 10);
        game.ctx.fillStyle = "#b46cff";
        game.ctx.fillRect(6, 0, 6, 4);
        game.ctx.fillStyle = "#ff4f9a";
        game.ctx.fillRect(5, 8, 8, 4);
        break;
      case "tasche":
        game.ctx.translate(p.w / 2, p.h / 2);
        game.ctx.rotate(p.rotation);
        game.ctx.fillStyle = "#c0397b";
        game.ctx.fillRect(-8, -3, 16, 10);
        game.ctx.strokeStyle = "#ffd23f";
        game.ctx.lineWidth = 1.5;
        game.ctx.beginPath();
        game.ctx.arc(0, -3, 5, Math.PI, 0);
        game.ctx.stroke();
        game.ctx.fillStyle = "#ffd23f";
        game.ctx.fillRect(-2, 0, 4, 3);
        break;
      case "herz":
        game.ctx.fillStyle = "#ff4f9a";
        game.ctx.beginPath();
        game.ctx.moveTo(6, 12);
        game.ctx.bezierCurveTo(-4, 4, 0, -2, 6, 3);
        game.ctx.bezierCurveTo(12, -2, 16, 4, 6, 12);
        game.ctx.fill();
        game.ctx.fillStyle = "rgba(255,79,154,.4)";
        game.ctx.fillRect(p.vx < 0 ? 12 : -8, 6, 8, 3);
        break;
      case "funke":
        game.ctx.fillStyle = game.frame % 4 < 2 ? "#ffd23f" : "#ffffff";
        game.ctx.beginPath();
        game.ctx.arc(4, 4, 4, 0, 7);
        game.ctx.fill();
        break;
      default:
        game.ctx.fillStyle = "#fff";
        game.ctx.fillRect(0, 0, p.w, p.h);
    }
    game.ctx.restore();
  });
}
