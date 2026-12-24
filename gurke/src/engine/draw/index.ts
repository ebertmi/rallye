// Zeichnen: Einstiegspunkt, ruft alle Zeichenfunktionen in der richtigen Reihenfolge auf
import { bossTypes } from "../boss/index.ts";
import { viewHeight } from "../constants.ts";
import { drawBG } from "./background.ts";
import { drawBazooka } from "../bazooka.ts";
import {
  drawDoor,
  drawGround,
  drawNitroBottles,
  drawPickles,
  drawSigns,
  drawSpikes,
  drawTrack,
  drawTramps,
} from "./world.ts";
import { drawFX, drawParticles, drawSplats } from "../fx.ts";
import { drawHUD, drawIris, drawJar, drawKOFx, drawKORays, drawMega } from "./hud.ts";
import { drawKochFace, drawPrinzFace } from "../boss/prinzessin.ts";
import { advanceRunPhase, drawPlayer } from "./actors.ts";
import { drawProj } from "./projectiles.ts";
import { drawThings, rollFlames } from "./things.ts";
import { drawTires } from "../tires.ts";

export function draw(game: Game) {
  game.ctx.save();
  let sx = 0,
    sy = 0;
  if (game.shakeTimer > 0) {
    sx = (Math.random() - 0.5) * game.shakeAmount * 2;
    sy = (Math.random() - 0.5) * game.shakeAmount * 2;
  }
  game.shakeX = sx; /* für die Phaser-Ansichten */
  game.shakeY = sy;
  /* Teile, die Phaser zeigt, fehlen in der Schicht: dort muss sie durchsichtig sein */
  if (game.nativeViews.size) game.ctx.clearRect(0, 0, game.viewWidth, viewHeight);
  game.ctx.translate(sx, sy);
  if (!game.nativeViews.has("background")) drawBG(game);
  /* Welt 1 ganz in Phaser: die Schicht ist nur noch HUD; Welt-Zeichnen entfällt, die Lauf-Phase zählt trotzdem */
  const skipWorld = game.nativeViews.size > 0;
  if (skipWorld && !(game.invincibleTimer > 0 && game.frame % 6 < 3)) advanceRunPhase(game);
  if (skipWorld && game.nativeViews.has("flames"))
    game.flameFlicker = rollFlames(game); /* würfelt Flackern und Partikel wie die Schicht */
  if (!skipWorld) {
    game.ctx.save();
    game.ctx.translate(
      -Math.round(game.cameraX * game.dpr) / game.dpr,
      -Math.round(game.cameraY * game.dpr) / game.dpr,
    ); /* auf Gerätepixel runden: flüssiges Scrollen ohne Ruckeln */
    if (game.mode === "car") {
      drawTrack(game);
      drawNitroBottles(game);
    } else drawGround(game);
    if (!game.nativeViews.has("signs")) drawSigns(game);
    drawThings(game);
    drawSpikes(game);
    drawDoor(game);
    drawPickles(game);
    drawTramps(game);
    if (game.knockout && game.knockout.timer < 200 && !game.nativeViews.has("boss")) drawKORays(game);
    if (
      game.boss &&
      (game.boss.hp > 0 || game.boss.dead) &&
      !(game.nativeViews.has("boss") && game.boss.kind === "wurst") /* die Ansicht „boss“ zeigt Wurst-Willi */
    )
      bossTypes[game.boss.kind].draw(game, game.boss);
    if (!game.nativeViews.has("splats")) drawSplats(game);
    if (!game.nativeViews.has("jar")) drawMega(game);
    if (!game.nativeViews.has("jar")) drawJar(game);
    drawProj(game);
    drawTires(game);
    if (!(game.invincibleTimer > 0 && game.frame % 6 < 3)) {
      advanceRunPhase(game); /* zählt den Zustand hoch, egal ob Phaser oder Schicht zeichnet */
      /* Auto und Teppich zeichnet weiter die Schicht; die Ansicht „player“ zeigt nur die Gurke */
      if (!game.nativeViews.has("player") || game.mode === "car" || game.mode === "fly") drawPlayer(game);
    }
    if (!game.nativeViews.has("effects")) {
      if (game.boss) drawBazooka(game);
      drawParticles(game);
      drawFX(game);
      drawKOFx(game);
    }
    game.ctx.restore();
  }
  drawHUD(game);
  if (game.flash > 0) {
    game.ctx.fillStyle = `rgba(255,255,255,${game.flash * 0.08})`;
    game.ctx.fillRect(0, 0, game.viewWidth, viewHeight);
  }
  if (game.level.chase) {
    const g = game.ctx.createLinearGradient(0, 0, 40, 0);
    g.addColorStop(0, "rgba(255,79,42,.7)");
    g.addColorStop(1, "rgba(255,79,42,0)");
    game.ctx.fillStyle = g;
    game.ctx.fillRect(0, 0, 40, viewHeight);
    (game.level.chaser === "evelyn"
      ? (...a) => (drawPrinzFace as any)(game, ...a)
      : (...a) => (drawKochFace as any)(game, ...a))(6, 90 + Math.sin(game.frame * 0.05) * 30);
  }
  drawIris(game);
  game.ctx.restore();
}
