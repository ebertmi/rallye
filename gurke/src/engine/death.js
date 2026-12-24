// @ts-check
// Tod und Level-Ende: Gurke stirbt, Sieg-Animation
import { sound } from "../audio/index.js";
import { deathWords } from "./constants.js";
import { emit, float, shake } from "./fx.js";
import { loadLevel } from "./load.js";

/* ---------- Tod: weich mit Hüpfer, Drehung, Funken und Kreisblende ---------- */
/** @param {Game} game */
export function die(game, why) {
  if (game.dead || game.finished || window.__god || game.invincibleTimer > 0) return;
  if (game.megaTimer > 0 && game.player.y < 240) return; /* MEGA-GURKE ist unverwundbar, nur Abgründe zählen */
  if (game.jarState === 1 && game.mode === "run") {
    /* das Einmachglas rettet: Glas zerspringt, Gurke hüpft hoch */
    game.jarState = 2;
    game.invincibleTimer = 100;
    game.player.y = Math.min(game.player.y, 236);
    game.player.vy = -11.5 * game.gravityDir;
    game.player.onGround = false;
    game.player.standingOn = null;
    game.player.bounceTimer = 14;
    game.player.doubleJumpReady = 1;
    emit(game, game.player.x + 8, game.player.y + 12, 26, ["#bfefff", "#ffffff", "#7ef9ff", "#ffd23f"], 3.2, 0.18, 40);
    shake(game, 3, 8);
    game.flash = 3;
    game.sfx("star");
    game.sfx("stomp");
    float(game, game.player.x + 8, game.player.y - 12, "GLAS GERETTET!", "#7ef9ff", true);
    if (game.ui.jar) game.ui.jar(0);
    return;
  }
  game.dead = 1;
  game.deaths++;
  const px = game.mode === "car" ? game.car.x : game.player.x + (game.mode === "fly" ? 17 : 8),
    py = game.mode === "car" ? game.car.y - 10 : game.player.y + 12;
  game.player.dx = px;
  game.player.dy = py;
  game.player.deathVx = game.mode === "car" ? -1.5 : -game.player.facing * 1.3;
  game.player.deathVy = -6.5;
  game.player.rotation = 0;
  emit(game, px, py, 18, ["#3fae4f", "#7fd66b", "#ffffff", "#ffd23f"], 3, 0.2, 40);
  shake(game, 5, 14);
  game.flash = 6;
  game.sfx(game.mode === "car" ? "boom" : "die");
  if (game.mode === "car") sound.engineOff();
  float(game, px, py - 20, why || deathWords[(game.deaths - 1) % deathWords.length], "#ff4f9a", true);
  game.ui.died(game.deaths);
}

/** @param {Game} game */
export function stepDead(game) {
  game.dead++;
  game.player.dx += game.player.deathVx;
  game.player.dy += game.player.deathVy;
  game.player.deathVy += 0.32;
  game.player.rotation += 0.18;
  if (game.dead === 50) game.irisTimer = 1;
  if (game.irisTimer) game.irisTimer++;
  if (game.dead === 66) {
    loadLevel(game);
  }
  if (game.dead >= 66 + 20) {
    game.dead = 0;
    game.irisTimer = 0;
  }
}

/** @param {Game} game */
export function finish(game) {
  if (game.finished) return;
  game.finished = 1;
  game.finishTimer = 0;
  game.sfx("door");
  setTimeout(() => game.sfx("win"), 250);
  if (game.mode === "car") sound.engineOff();
}

/** @param {Game} game */
export function stepFin(game) {
  game.finishTimer++;
  if (game.finishTimer % 6 === 0)
    emit(
      game,
      game.cameraX + 40 + Math.random() * 320,
      20 + Math.random() * 80,
      10,
      ["#ffd23f", "#ff4f9a", "#7ef9ff", "#7fd66b", "#ffffff"],
      2.5,
      0.08,
      45,
    );
  if (game.finishTimer === 80) game.ui.won(game.deaths, game.picklesCollected);
}
