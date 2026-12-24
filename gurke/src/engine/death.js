// @ts-check
// Tod und Level-Ende: Gurke stirbt, Sieg-Animation
import { AU } from "../audio/index.js";
import { DEATH_WORDS } from "./constants.js";
import { emit, float, shake } from "./fx.js";
import { load } from "./load.js";

/* ---------- Tod: weich mit Hüpfer, Drehung, Funken und Kreisblende ---------- */
/** @param {Game} S */
export function die(S, why) {
  if (S.dead || S.finished || window.__god || S.invincibleTimer > 0) return;
  if (S.megaTimer > 0 && S.player.y < 240) return; /* MEGA-GURKE ist unverwundbar, nur Abgründe zählen */
  if (S.jarState === 1 && S.mode === "run") {
    /* das Einmachglas rettet: Glas zerspringt, Gurke hüpft hoch */
    S.jarState = 2;
    S.invincibleTimer = 100;
    S.player.y = Math.min(S.player.y, 236);
    S.player.vy = -11.5 * S.gravityDir;
    S.player.onGround = false;
    S.player.standingOn = null;
    S.player.bounceTimer = 14;
    S.player.doubleJumpReady = 1;
    emit(S, S.player.x + 8, S.player.y + 12, 26, ["#bfefff", "#ffffff", "#7ef9ff", "#ffd23f"], 3.2, 0.18, 40);
    shake(S, 3, 8);
    S.flash = 3;
    S.sfx("star");
    S.sfx("stomp");
    float(S, S.player.x + 8, S.player.y - 12, "GLAS GERETTET!", "#7ef9ff", true);
    if (S.ui.jar) S.ui.jar(0);
    return;
  }
  S.dead = 1;
  S.deaths++;
  const px = S.mode === "car" ? S.car.x : S.player.x + (S.mode === "fly" ? 17 : 8),
    py = S.mode === "car" ? S.car.y - 10 : S.player.y + 12;
  S.player.dx = px;
  S.player.dy = py;
  S.player.deathVx = S.mode === "car" ? -1.5 : -S.player.facing * 1.3;
  S.player.deathVy = -6.5;
  S.player.rotation = 0;
  emit(S, px, py, 18, ["#3fae4f", "#7fd66b", "#ffffff", "#ffd23f"], 3, 0.2, 40);
  shake(S, 5, 14);
  S.flash = 6;
  S.sfx(S.mode === "car" ? "boom" : "die");
  if (S.mode === "car") AU.engineOff();
  float(S, px, py - 20, why || DEATH_WORDS[(S.deaths - 1) % DEATH_WORDS.length], "#ff4f9a", true);
  S.ui.died(S.deaths);
}

/** @param {Game} S */
export function stepDead(S) {
  S.dead++;
  S.player.dx += S.player.deathVx;
  S.player.dy += S.player.deathVy;
  S.player.deathVy += 0.32;
  S.player.rotation += 0.18;
  if (S.dead === 50) S.irisTimer = 1;
  if (S.irisTimer) S.irisTimer++;
  if (S.dead === 66) {
    load(S);
  }
  if (S.dead >= 66 + 20) {
    S.dead = 0;
    S.irisTimer = 0;
  }
}

/** @param {Game} S */
export function finish(S) {
  if (S.finished) return;
  S.finished = 1;
  S.finishTimer = 0;
  S.sfx("door");
  setTimeout(() => S.sfx("win"), 250);
  if (S.mode === "car") AU.engineOff();
}

/** @param {Game} S */
export function stepFin(S) {
  S.finishTimer++;
  if (S.finishTimer % 6 === 0)
    emit(
      S,
      S.cameraX + 40 + Math.random() * 320,
      20 + Math.random() * 80,
      10,
      ["#ffd23f", "#ff4f9a", "#7ef9ff", "#7fd66b", "#ffffff"],
      2.5,
      0.08,
      45,
    );
  if (S.finishTimer === 80) S.ui.won(S.deaths, S.picklesCollected);
}
