// @ts-check
// Jump'n'Run, Teil 1: Eingabe, Sprung, Gleiten, Extras (MEGA, Einmachglas)
import { JV, SPD } from "../constants.js";
import { emit, float, shake } from "../fx.js";
import { hit } from "../util.js";

/* Eingabe, Sprung, Doppelsprung, Gleiten, Extras */
/** @param {Game} S */
export function stepRunPlayer(S) {
  S.frame++;
  const flip = S.level.flip ? -1 : 1,
    dir = ((S.keys.R ? 1 : 0) - (S.keys.L ? 1 : 0)) * flip;
  S.player.vx += (dir * SPD - S.player.vx) * 0.55;
  if (Math.abs(S.player.vx) < 0.05) S.player.vx = 0;
  if (dir) S.player.facing = dir;
  if (S.wind) S.player.vx += S.wind;
  if (S.player.onGround) S.player.coyoteTime = 6;
  else if (S.player.coyoteTime > 0) S.player.coyoteTime--;
  if (
    S.level.gpad &&
    S.gravityDir > 0 &&
    S.player.onGround &&
    S.player.x + S.player.w > S.level.gpad.from + 4 &&
    S.player.x < S.level.gpad.to
  ) {
    S.gravityDir = -1;
    S.player.onGround = false;
    S.player.vy = -2;
    S.sfx("flip");
    emit(S, S.player.x + 8, S.player.y + 24, 10, ["#7ef9ff", "#fff"], 2, 0, 20);
  }
  (S.level.rpads || []).forEach(({ from: a, to: b }) => {
    if (S.gravityDir < 0 && S.player.onGround && S.player.x + S.player.w > a + 4 && S.player.x < b) {
      S.gravityDir = 1;
      S.player.onGround = false;
      S.player.vy = 2;
      S.sfx("flip");
      emit(S, S.player.x + 8, S.player.y, 10, ["#7ef9ff", "#fff"], 2, 0, 20);
    }
  });
  (S.level.gpads || []).forEach(({ from: a, to: b }) => {
    if (S.gravityDir > 0 && S.player.onGround && S.player.x + S.player.w > a + 4 && S.player.x < b) {
      S.gravityDir = -1;
      S.player.onGround = false;
      S.player.vy = -2;
      S.sfx("flip");
      emit(S, S.player.x + 8, S.player.y + 24, 10, ["#7ef9ff", "#fff"], 2, 0, 20);
    }
  });
  if (S.keys.J && (S.player.onGround || S.player.coyoteTime > 0) && !S.player.jumpHeld) {
    S.player.vy = JV * S.gravityDir;
    S.player.onGround = false;
    S.player.coyoteTime = 0;
    S.player.carryVx =
      S.player.standingOn &&
      /** @type {Board} */ (S.player.standingOn).moving &&
      S.player.standingOn.x < /** @type {Board} */ (S.player.standingOn).toX
        ? /** @type {Board} */ (S.player.standingOn).speed
        : S.player.standingOn && S.tanks.includes(/** @type {Tank} */ (S.player.standingOn))
          ? /** @type {Tank} */ (S.player.standingOn).dx
          : 0;
    S.player.standingOn = null;
    S.player.squash = -6;
    S.sfx("jump");
    S.player.jumpHeld = 1;
    if (S.frame - (S.player.fartTimer ?? -9999) > 600 && Math.random() < 0.07) {
      S.player.fartTimer = S.frame;
      S.sfx("pups"); /* ab und zu ein kleiner Pups beim Springen */
      for (let k = 0; k < 14; k++)
        S.particles.push({
          x: S.player.x + 8 - S.player.facing * 7 + (Math.random() - 0.5) * 6,
          y: (S.gravityDir > 0 ? S.player.y + 21 : S.player.y + 3) + (Math.random() - 0.5) * 4,
          vx: -S.player.facing * (0.2 + Math.random() * 0.6) + (Math.random() - 0.5) * 0.4,
          vy: (Math.random() - 0.5) * 0.4 + 0.2 * S.gravityDir,
          gravity: -0.01 * S.gravityDir,
          life: 50 + Math.random() * 30,
          maxLife: 80,
          color: ["#b8e07a", "#9acd5a", "#d8f0a0", "#c8e890"][k % 4],
          size: 3 + Math.random() * 3,
        });
      float(
        S,
        Math.max(S.cameraX + 75, Math.min(S.cameraX + S.viewWidth - 75, S.player.x + 8)),
        S.player.y - 16,
        "Upsi! Gurkenduft für euch",
        "#c8f08a",
      );
    }
  } else if (S.powers.dj && S.keys.J && !S.player.jumpHeld && !S.player.onGround && S.player.doubleJumpReady) {
    S.player.doubleJumpReady = 0;
    S.player.vy = S.gravityDir * Math.max(-15, Math.min(JV * 0.88, S.player.vy * S.gravityDir + JV * 0.45));
    /* schnell nach oben (z. B. vom Trampolin): Doppelsprung legt noch etwas drauf statt zu bremsen */ S.player.squash =
      -6;
    S.player.bounceTimer = S.player.vy * S.gravityDir < -10 ? 12 : 0;
    S.sfx("jump");
    S.player.jumpHeld = 1;
    S.player.spinTimer = 16;
    emit(
      S,
      S.player.x + 8,
      S.gravityDir > 0 ? S.player.y + 24 : S.player.y,
      10,
      ["#ffffff", "#7ef9ff", "#ffd23f"],
      2,
      0.05,
      18,
    );
  }
  if (S.player.onGround) S.player.doubleJumpReady = 1;
  if (!S.keys.J) S.player.jumpHeld = 0;
  if (S.keys.J && S.player.onGround) S.player.jumpHeld = 0;
  if (!S.player.onGround && S.player.carryVx) S.player.x += S.player.carryVx;
  if (S.player.bounceTimer) S.player.bounceTimer--;
  else if (!S.keys.J && S.player.vy * S.gravityDir < -3) S.player.vy = -3 * S.gravityDir;
  S.player.vy = Math.max(
    -16,
    Math.min(S.player.vy + S.gravity * S.gravityDir, 10),
  ); /* nach oben bis 16 (Trampolin + Doppelsprung), nach unten höchstens 10 */
  S.player.gliding =
    S.powers.glide && S.keys.J && !S.player.onGround && S.player.vy * S.gravityDir > 1.1 && !S.player.bounceTimer;
  if (S.player.gliding) {
    S.player.vy = 1.1 * S.gravityDir;
    if (S.frame % 4 === 0)
      S.particles.push({
        x: S.player.x + 8 - S.player.facing * 6,
        y: S.player.y + (S.gravityDir > 0 ? 4 : 20),
        vx: -S.player.facing * 0.4,
        vy: -0.3 * S.gravityDir,
        gravity: 0,
        life: 16,
        maxLife: 16,
        color: "rgba(255,255,255,.7)",
        size: 2,
      });
  }
  if (S.invincibleTimer > 0) S.invincibleTimer--;
  if (S.player.spinTimer > 0) S.player.spinTimer--;
  if (
    S.megaPickup &&
    !S.megaPickup.collected &&
    hit(S.player, { x: S.megaPickup.x - 10, y: S.megaPickup.y - 12, w: 20, h: 24 })
  ) {
    S.megaPickup.collected = true;
    S.megaTimer = 300;
    S.player.y -= 48;
    S.player.w = 48;
    S.player.h = 72;
    S.player.vy = -4;
    S.player.onGround = false;
    S.sfx("win");
    shake(S, 6, 20);
    S.flash = 8;
    emit(S, S.player.x + 24, S.player.y + 36, 40, ["#3fae4f", "#7fd66b", "#ffd23f", "#ffffff"], 4, 0.1, 40);
    float(S, S.player.x + 24, S.player.y - 10, "MEGA-GURKE!", "#7fd66b", true);
  }
  if (S.megaTimer > 0 && --S.megaTimer === 0) {
    S.player.w = 16;
    S.player.h = 24;
    S.player.y += 48;
    S.sfx("flip");
    emit(S, S.player.x + 8, S.player.y + 12, 20, ["#3fae4f", "#ffffff"], 2.5, 0.05, 24);
    float(S, S.player.x + 8, S.player.y - 10, "Wieder klein!", "#fff");
  }
  if (S.jar && S.jarState === 0 && hit(S.player, { x: S.jar.x - 7, y: S.jar.y - 9, w: 14, h: 18 })) {
    S.jarState = 1;
    S.sfx("jar");
    float(S, S.jar.x, S.jar.y - 14, "EINMACHGLAS!", "#7ef9ff", true);
    emit(S, S.jar.x, S.jar.y, 12, ["#bfefff", "#ffffff"], 2, 0.05, 24);
    if (S.ui.jar) S.ui.jar(1);
  }
  if (S.player.squash < 0) S.player.squash++;
  else if (S.player.squash > 0) S.player.squash--;
}
