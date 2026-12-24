// @ts-check
// Zeichnen: Einstiegspunkt, ruft alle Zeichenfunktionen in der richtigen Reihenfolge auf
import { BOSS } from "../boss/index.js";
import { VH } from "../constants.js";
import { drawBG } from "./background.js";
import { drawBazooka } from "../bazooka.js";
import {
  drawDoor,
  drawGround,
  drawNitroBottles,
  drawPickles,
  drawSigns,
  drawSpikes,
  drawTrack,
  drawTramps,
} from "./world.js";
import { drawFX, drawParticles, drawSplats } from "../fx.js";
import { drawHUD, drawIris, drawJar, drawKOFx, drawKORays, drawMega } from "./hud.js";
import { drawKochFace, drawPrinzFace } from "../boss/prinzessin.js";
import { drawPlayer } from "./actors.js";
import { drawProj } from "./projectiles.js";
import { drawThings } from "./things.js";
import { drawTires } from "../tires.js";

/** @param {Game} S */
export function draw(S) {
  S.ctx.save();
  let sx = 0,
    sy = 0;
  if (S.shakeTimer > 0) {
    sx = (Math.random() - 0.5) * S.shakeAmount * 2;
    sy = (Math.random() - 0.5) * S.shakeAmount * 2;
  }
  S.ctx.translate(sx, sy);
  drawBG(S);
  S.ctx.save();
  S.ctx.translate(
    -Math.round(S.cameraX * S.dpr) / S.dpr,
    -Math.round(S.cameraY * S.dpr) / S.dpr,
  ); /* auf Gerätepixel runden: flüssiges Scrollen ohne Ruckeln */
  if (S.mode === "car") {
    drawTrack(S);
    drawNitroBottles(S);
  } else drawGround(S);
  drawSigns(S);
  drawThings(S);
  drawSpikes(S);
  drawDoor(S);
  drawPickles(S);
  drawTramps(S);
  if (S.knockout && S.knockout.timer < 200) drawKORays(S);
  if (S.boss && (S.boss.hp > 0 || S.boss.dead)) BOSS[S.boss.kind].draw(S, S.boss);
  drawSplats(S);
  drawMega(S);
  drawJar(S);
  drawProj(S);
  drawTires(S);
  if (!(S.invincibleTimer > 0 && S.frame % 6 < 3)) drawPlayer(S);
  if (S.boss) drawBazooka(S);
  drawParticles(S);
  drawFX(S);
  drawKOFx(S);
  S.ctx.restore();
  drawHUD(S);
  if (S.flash > 0) {
    S.ctx.fillStyle = `rgba(255,255,255,${S.flash * 0.08})`;
    S.ctx.fillRect(0, 0, S.viewWidth, VH);
  }
  if (S.level.chase) {
    const g = S.ctx.createLinearGradient(0, 0, 40, 0);
    g.addColorStop(0, "rgba(255,79,42,.7)");
    g.addColorStop(1, "rgba(255,79,42,0)");
    S.ctx.fillStyle = g;
    S.ctx.fillRect(0, 0, 40, VH);
    (S.level.chaser === "evelyn"
      ? (...a) => /** @type {any} */ (drawPrinzFace)(S, ...a)
      : (...a) => /** @type {any} */ (drawKochFace)(S, ...a))(6, 90 + Math.sin(S.frame * 0.05) * 30);
  }
  drawIris(S);
  S.ctx.restore();
}
