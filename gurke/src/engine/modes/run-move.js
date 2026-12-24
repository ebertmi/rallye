// @ts-check
// Jump'n'Run, Teil 3: Bewegung und Kollision der Gurke
import { floorY } from "../constants.js";
import { emit, shake } from "../fx.js";
import { overlaps } from "../util.js";
import { die } from "../death.js";
import { solids } from "./run.js";

/* Bewegung + Kollision (inkl. Klettern, Panzer überrollt) */
/** @param {Game} game */
export function stepRunMove(game) {
  const flip = game.level.flip ? -1 : 1;
  /* Bewegung + Kollision */
  if (game.player.dropTimer > 0) game.player.dropTimer--;
  if (
    game.level.tower &&
    game.keys.F &&
    game.player.onGround &&
    game.gravityDir > 0 &&
    game.floors.some(
      (f) =>
        f.h === 10 &&
        Math.abs(f.y - game.player.y - game.player.h) < 1.5 &&
        game.player.x + game.player.w > f.x &&
        game.player.x < f.x + f.w,
    )
  ) {
    game.player.dropTimer = 12;
    game.player.onGround = false;
    game.player.y += 2;
    game.player.vy = 1;
  }
  const S2 = solids(game),
    wasGround = game.player.onGround,
    vyBefore = game.player.vy;
  game.player.x += game.player.vx;
  game.player.x = Math.max(
    game.level.chase ? game.cameraX - 30 : 0,
    Math.min(game.levelWidth - game.player.w, game.player.x),
  );
  if (game.boss) game.player.x = Math.max(0, Math.min(game.viewWidth - game.player.w, game.player.x));
  if (game.level.climb) {
    /* an den Seiten hochklettern: gegen die Wand drücken; oben geht es kopfüber an der Decke weiter */
    const push =
      (game.player.x <= 0.5 && game.keys.L) || (game.player.x >= game.viewWidth - game.player.w - 0.5 && game.keys.R);
    if (!push)
      game.player.climbLocked = 0; /* nach dem Umklappen erst Taste loslassen, sonst klettert man gleich wieder zurück */
    game.player.climb = push && !game.player.climbLocked;
    if (game.player.climb) {
      game.player.vy = -2.2 * game.gravityDir;
      game.player.doubleJumpReady = 1;
      game.player.bounceTimer = 0;
      if (game.frame % 10 === 0)
        emit(
          game,
          game.player.x < 10 ? game.player.x + 2 : game.player.x + game.player.w - 2,
          game.player.y + 12,
          2,
          ["#ffffff", "#e8e8ff"],
          0.6,
          0,
          12,
          2,
        );
      if (game.gravityDir > 0 && game.player.y <= (game.level.roofY || 40) + 1) {
        game.gravityDir = -1;
        game.player.y = game.level.roofY || 40;
        game.player.vy = 0;
        game.player.climbLocked = 1;
        game.sfx("flip");
      } else if (game.gravityDir < 0 && game.player.y + game.player.h >= floorY - 1) {
        game.gravityDir = 1;
        game.player.y = floorY - game.player.h;
        game.player.vy = 0;
        game.player.climbLocked = 1;
        game.sfx("flip");
      }
    }
  }
  S2.forEach((s) => {
    if (!s.oneWay && overlaps(game.player, s)) {
      if (game.player.x + game.player.w / 2 < s.x + s.w / 2) game.player.x = s.x - game.player.w;
      else game.player.x = s.x + s.w;
    }
  });
  game.player.y += game.player.vy;
  game.player.onGround = false;
  game.player.standingOn = null;
  S2.forEach((s) => {
    if (s.oneWay) {
      if (s.floor && game.player.dropTimer > 0)
        return; /* Turm: mit ↓ durch die Plattform fallen */ /* Tomaten-Plattformen: nur von oben betretbar, schieben nie zur Seite */
      if (!overlaps(game.player, s)) return;
      const ok =
        game.gravityDir > 0
          ? game.player.vy >= 0 && game.player.y + game.player.h - game.player.vy <= s.y + 8
          : game.player.vy <= 0 && game.player.y - game.player.vy >= s.y + s.h - 8;
      if (!ok) return;
    }
    if (overlaps(game.player, s)) {
      if (game.player.vy * game.gravityDir > 0 || (game.gravityDir > 0 ? game.player.vy > 0 : game.player.vy < 0)) {
        if (game.gravityDir > 0) {
          game.player.y = s.y - game.player.h;
        } else {
          game.player.y = s.y + s.h;
        }
        game.player.vy = 0;
        game.player.onGround = true;
        game.player.carryVx = 0;
        game.player.standingOn = s.platform || null;
        if (s.floor && s.floor.trigger === -1 && !s.floor.crumbleTimer) {
          s.floor.crumbleTimer = 1;
          game.sfx("shake");
        }
      } else {
        if (game.gravityDir > 0) game.player.y = s.y + s.h;
        else game.player.y = s.y - game.player.h;
        game.player.vy = 0;
      }
    }
  });
  if (game.player.onGround && !wasGround && Math.abs(vyBefore) > 3) {
    game.player.squash = 6;
    game.sfx("land");
    emit(
      game,
      game.player.x + 8,
      game.gravityDir > 0 ? game.player.y + 24 : game.player.y,
      5,
      ["#ffffff", "#e8e8ff"],
      1,
      0.05,
      12,
      2,
    );
  }
  if (game.player.onGround && Math.abs(game.player.vx) > 1 && game.frame % 8 === 0)
    emit(
      game,
      game.player.x + 8 - game.player.facing * 6,
      game.gravityDir > 0 ? game.player.y + 23 : game.player.y + 1,
      1,
      ["rgba(255,255,255,.6)"],
      0.5,
      -0.02,
      14,
      2,
    );
  /* Panzer überrollt */
  game.tanks.forEach((t) => {
    if (t.dx && game.player.y + game.player.h > t.y + 6 && game.player.y < t.y + t.h) {
      const side =
        t.dx > 0
          ? game.player.x >= t.x + t.w - 1 && game.player.x <= t.x + t.w + 2
          : game.player.x + game.player.w <= t.x + 1 && game.player.x + game.player.w >= t.x - 2;
      if (side) die(game, "Überrollt!");
    }
  });
}
