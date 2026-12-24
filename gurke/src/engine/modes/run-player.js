// @ts-check
// Jump'n'Run, Teil 1: Eingabe, Sprung, Gleiten, Extras (MEGA, Einmachglas)
import { jumpVelocity, runSpeed } from "../constants.js";
import { emit, float, shake } from "../fx.js";
import { overlaps } from "../util.js";

/* Eingabe, Sprung, Doppelsprung, Gleiten, Extras */
/** @param {Game} game */
export function stepRunPlayer(game) {
  game.frame++;
  const flip = game.level.flip ? -1 : 1,
    dir = ((game.keys.R ? 1 : 0) - (game.keys.L ? 1 : 0)) * flip;
  game.player.vx += (dir * runSpeed - game.player.vx) * 0.55;
  if (Math.abs(game.player.vx) < 0.05) game.player.vx = 0;
  if (dir) game.player.facing = dir;
  if (game.wind) game.player.vx += game.wind;
  if (game.player.onGround) game.player.coyoteTime = 6;
  else if (game.player.coyoteTime > 0) game.player.coyoteTime--;
  if (
    game.level.gpad &&
    game.gravityDir > 0 &&
    game.player.onGround &&
    game.player.x + game.player.w > game.level.gpad.from + 4 &&
    game.player.x < game.level.gpad.to
  ) {
    game.gravityDir = -1;
    game.player.onGround = false;
    game.player.vy = -2;
    game.sfx("flip");
    emit(game, game.player.x + 8, game.player.y + 24, 10, ["#7ef9ff", "#fff"], 2, 0, 20);
  }
  (game.level.rpads || []).forEach(({ from: a, to: b }) => {
    if (game.gravityDir < 0 && game.player.onGround && game.player.x + game.player.w > a + 4 && game.player.x < b) {
      game.gravityDir = 1;
      game.player.onGround = false;
      game.player.vy = 2;
      game.sfx("flip");
      emit(game, game.player.x + 8, game.player.y, 10, ["#7ef9ff", "#fff"], 2, 0, 20);
    }
  });
  (game.level.gpads || []).forEach(({ from: a, to: b }) => {
    if (game.gravityDir > 0 && game.player.onGround && game.player.x + game.player.w > a + 4 && game.player.x < b) {
      game.gravityDir = -1;
      game.player.onGround = false;
      game.player.vy = -2;
      game.sfx("flip");
      emit(game, game.player.x + 8, game.player.y + 24, 10, ["#7ef9ff", "#fff"], 2, 0, 20);
    }
  });
  if (game.keys.J && (game.player.onGround || game.player.coyoteTime > 0) && !game.player.jumpHeld) {
    game.player.vy = jumpVelocity * game.gravityDir;
    game.player.onGround = false;
    game.player.coyoteTime = 0;
    game.player.carryVx =
      game.player.standingOn &&
      /** @type {Board} */ (game.player.standingOn).moving &&
      game.player.standingOn.x < /** @type {Board} */ (game.player.standingOn).toX
        ? /** @type {Board} */ (game.player.standingOn).speed
        : game.player.standingOn && game.tanks.includes(/** @type {Tank} */ (game.player.standingOn))
          ? /** @type {Tank} */ (game.player.standingOn).dx
          : 0;
    game.player.standingOn = null;
    game.player.squash = -6;
    game.sfx("jump");
    game.player.jumpHeld = 1;
    if (game.frame - (game.player.fartTimer ?? -9999) > 600 && Math.random() < 0.07) {
      game.player.fartTimer = game.frame;
      game.sfx("pups"); /* ab und zu ein kleiner Pups beim Springen */
      for (let k = 0; k < 14; k++)
        game.particles.push({
          x: game.player.x + 8 - game.player.facing * 7 + (Math.random() - 0.5) * 6,
          y: (game.gravityDir > 0 ? game.player.y + 21 : game.player.y + 3) + (Math.random() - 0.5) * 4,
          vx: -game.player.facing * (0.2 + Math.random() * 0.6) + (Math.random() - 0.5) * 0.4,
          vy: (Math.random() - 0.5) * 0.4 + 0.2 * game.gravityDir,
          gravity: -0.01 * game.gravityDir,
          life: 50 + Math.random() * 30,
          maxLife: 80,
          color: ["#b8e07a", "#9acd5a", "#d8f0a0", "#c8e890"][k % 4],
          size: 3 + Math.random() * 3,
        });
      float(
        game,
        Math.max(game.cameraX + 75, Math.min(game.cameraX + game.viewWidth - 75, game.player.x + 8)),
        game.player.y - 16,
        "Upsi! Gurkenduft für euch",
        "#c8f08a",
      );
    }
  } else if (
    game.powers.doubleJump &&
    game.keys.J &&
    !game.player.jumpHeld &&
    !game.player.onGround &&
    game.player.doubleJumpReady
  ) {
    game.player.doubleJumpReady = 0;
    game.player.vy =
      game.gravityDir *
      Math.max(-15, Math.min(jumpVelocity * 0.88, game.player.vy * game.gravityDir + jumpVelocity * 0.45));
    /* schnell nach oben (z. B. vom Trampolin): Doppelsprung legt noch etwas drauf statt zu bremsen */ game.player.squash =
      -6;
    game.player.bounceTimer = game.player.vy * game.gravityDir < -10 ? 12 : 0;
    game.sfx("jump");
    game.player.jumpHeld = 1;
    game.player.spinTimer = 16;
    emit(
      game,
      game.player.x + 8,
      game.gravityDir > 0 ? game.player.y + 24 : game.player.y,
      10,
      ["#ffffff", "#7ef9ff", "#ffd23f"],
      2,
      0.05,
      18,
    );
  }
  if (game.player.onGround) game.player.doubleJumpReady = 1;
  if (!game.keys.J) game.player.jumpHeld = 0;
  if (game.keys.J && game.player.onGround) game.player.jumpHeld = 0;
  if (!game.player.onGround && game.player.carryVx) game.player.x += game.player.carryVx;
  if (game.player.bounceTimer) game.player.bounceTimer--;
  else if (!game.keys.J && game.player.vy * game.gravityDir < -3) game.player.vy = -3 * game.gravityDir;
  game.player.vy = Math.max(
    -16,
    Math.min(game.player.vy + game.gravity * game.gravityDir, 10),
  ); /* nach oben bis 16 (Trampolin + Doppelsprung), nach unten höchstens 10 */
  game.player.gliding =
    game.powers.glide &&
    game.keys.J &&
    !game.player.onGround &&
    game.player.vy * game.gravityDir > 1.1 &&
    !game.player.bounceTimer;
  if (game.player.gliding) {
    game.player.vy = 1.1 * game.gravityDir;
    if (game.frame % 4 === 0)
      game.particles.push({
        x: game.player.x + 8 - game.player.facing * 6,
        y: game.player.y + (game.gravityDir > 0 ? 4 : 20),
        vx: -game.player.facing * 0.4,
        vy: -0.3 * game.gravityDir,
        gravity: 0,
        life: 16,
        maxLife: 16,
        color: "rgba(255,255,255,.7)",
        size: 2,
      });
  }
  if (game.invincibleTimer > 0) game.invincibleTimer--;
  if (game.player.spinTimer > 0) game.player.spinTimer--;
  if (
    game.megaPickup &&
    !game.megaPickup.collected &&
    overlaps(game.player, { x: game.megaPickup.x - 10, y: game.megaPickup.y - 12, w: 20, h: 24 })
  ) {
    game.megaPickup.collected = true;
    game.megaTimer = 300;
    game.player.y -= 48;
    game.player.w = 48;
    game.player.h = 72;
    game.player.vy = -4;
    game.player.onGround = false;
    game.sfx("win");
    shake(game, 6, 20);
    game.flash = 8;
    emit(game, game.player.x + 24, game.player.y + 36, 40, ["#3fae4f", "#7fd66b", "#ffd23f", "#ffffff"], 4, 0.1, 40);
    float(game, game.player.x + 24, game.player.y - 10, "MEGA-GURKE!", "#7fd66b", true);
  }
  if (game.megaTimer > 0 && --game.megaTimer === 0) {
    game.player.w = 16;
    game.player.h = 24;
    game.player.y += 48;
    game.sfx("flip");
    emit(game, game.player.x + 8, game.player.y + 12, 20, ["#3fae4f", "#ffffff"], 2.5, 0.05, 24);
    float(game, game.player.x + 8, game.player.y - 10, "Wieder klein!", "#fff");
  }
  if (
    game.jar &&
    game.jarState === 0 &&
    overlaps(game.player, { x: game.jar.x - 7, y: game.jar.y - 9, w: 14, h: 18 })
  ) {
    game.jarState = 1;
    game.sfx("jar");
    float(game, game.jar.x, game.jar.y - 14, "EINMACHGLAS!", "#7ef9ff", true);
    emit(game, game.jar.x, game.jar.y, 12, ["#bfefff", "#ffffff"], 2, 0.05, 24);
    if (game.ui.jar) game.ui.jar(1);
  }
  if (game.player.squash < 0) game.player.squash++;
  else if (game.player.squash > 0) game.player.squash--;
}
