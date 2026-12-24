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
  S.cx.save();
  let sx = 0,
    sy = 0;
  if (S.shakeT > 0) {
    sx = (Math.random() - 0.5) * S.shakeA * 2;
    sy = (Math.random() - 0.5) * S.shakeA * 2;
  }
  S.cx.translate(sx, sy);
  drawBG(S);
  S.cx.save();
  S.cx.translate(
    -Math.round(S.cam * S.dpr) / S.dpr,
    -Math.round(S.camY * S.dpr) / S.dpr,
  ); /* auf Gerätepixel runden: flüssiges Scrollen ohne Ruckeln */
  if (S.MODE === "car") {
    drawTrack(S);
    drawNitroBottles(S);
  } else drawGround(S);
  drawSigns(S);
  drawThings(S);
  drawSpikes(S);
  drawDoor(S);
  drawPickles(S);
  drawTramps(S);
  if (S.KO && S.KO.t < 200) drawKORays(S);
  if (S.BS && (S.BS.hp > 0 || S.BS.dead)) BOSS[S.BS.kind].draw(S, S.BS);
  drawSplats(S);
  drawMega(S);
  drawJar(S);
  drawProj(S);
  drawTires(S);
  if (!(S.inv > 0 && S.fr % 6 < 3)) drawPlayer(S);
  if (S.BS) drawBazooka(S);
  drawParticles(S);
  drawFX(S);
  drawKOFx(S);
  S.cx.restore();
  drawHUD(S);
  if (S.flash > 0) {
    S.cx.fillStyle = `rgba(255,255,255,${S.flash * 0.08})`;
    S.cx.fillRect(0, 0, S.VW, VH);
  }
  if (S.L.chase) {
    const g = S.cx.createLinearGradient(0, 0, 40, 0);
    g.addColorStop(0, "rgba(255,79,42,.7)");
    g.addColorStop(1, "rgba(255,79,42,0)");
    S.cx.fillStyle = g;
    S.cx.fillRect(0, 0, 40, VH);
    (S.L.chaser === "evelyn"
      ? (...a) => /** @type {any} */ (drawPrinzFace)(S, ...a)
      : (...a) => /** @type {any} */ (drawKochFace)(S, ...a))(6, 90 + Math.sin(S.fr * 0.05) * 30);
  }
  drawIris(S);
  S.cx.restore();
}
