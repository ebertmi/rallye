// @ts-check
// Jump'n'Run, Teil 3: Bewegung und Kollision der Gurke
import { FLOOR } from "../constants.js";
import { emit, shake } from "../fx.js";
import { hit } from "../util.js";
import { die } from "../death.js";
import { solids } from "./run.js";

/* Bewegung + Kollision (inkl. Klettern, Panzer überrollt) */
/** @param {Game} S */
export function stepRunMove(S) {
  const flip = S.level.flip ? -1 : 1;
  /* Bewegung + Kollision */
  if (S.player.dropTimer > 0) S.player.dropTimer--;
  if (
    S.level.tower &&
    S.keys.F &&
    S.player.onGround &&
    S.gravityDir > 0 &&
    S.floors.some(
      (f) =>
        f.h === 10 &&
        Math.abs(f.y - S.player.y - S.player.h) < 1.5 &&
        S.player.x + S.player.w > f.x &&
        S.player.x < f.x + f.w,
    )
  ) {
    S.player.dropTimer = 12;
    S.player.onGround = false;
    S.player.y += 2;
    S.player.vy = 1;
  }
  const S2 = solids(S),
    wasGround = S.player.onGround,
    vyBefore = S.player.vy;
  S.player.x += S.player.vx;
  S.player.x = Math.max(S.level.chase ? S.cameraX - 30 : 0, Math.min(S.levelWidth - S.player.w, S.player.x));
  if (S.boss) S.player.x = Math.max(0, Math.min(S.viewWidth - S.player.w, S.player.x));
  if (S.level.climb) {
    /* an den Seiten hochklettern: gegen die Wand drücken; oben geht es kopfüber an der Decke weiter */
    const push = (S.player.x <= 0.5 && S.keys.L) || (S.player.x >= S.viewWidth - S.player.w - 0.5 && S.keys.R);
    if (!push)
      S.player.climbLocked = 0; /* nach dem Umklappen erst Taste loslassen, sonst klettert man gleich wieder zurück */
    S.player.climb = push && !S.player.climbLocked;
    if (S.player.climb) {
      S.player.vy = -2.2 * S.gravityDir;
      S.player.doubleJumpReady = 1;
      S.player.bounceTimer = 0;
      if (S.frame % 10 === 0)
        emit(
          S,
          S.player.x < 10 ? S.player.x + 2 : S.player.x + S.player.w - 2,
          S.player.y + 12,
          2,
          ["#ffffff", "#e8e8ff"],
          0.6,
          0,
          12,
          2,
        );
      if (S.gravityDir > 0 && S.player.y <= (S.level.roofY || 40) + 1) {
        S.gravityDir = -1;
        S.player.y = S.level.roofY || 40;
        S.player.vy = 0;
        S.player.climbLocked = 1;
        S.sfx("flip");
      } else if (S.gravityDir < 0 && S.player.y + S.player.h >= FLOOR - 1) {
        S.gravityDir = 1;
        S.player.y = FLOOR - S.player.h;
        S.player.vy = 0;
        S.player.climbLocked = 1;
        S.sfx("flip");
      }
    }
  }
  S2.forEach((s) => {
    if (!s.mp && hit(S.player, s)) {
      if (S.player.x + S.player.w / 2 < s.x + s.w / 2) S.player.x = s.x - S.player.w;
      else S.player.x = s.x + s.w;
    }
  });
  S.player.y += S.player.vy;
  S.player.onGround = false;
  S.player.standingOn = null;
  S2.forEach((s) => {
    if (s.mp) {
      if (s.f && S.player.dropTimer > 0)
        return; /* Turm: mit ↓ durch die Plattform fallen */ /* Tomaten-Plattformen: nur von oben betretbar, schieben nie zur Seite */
      if (!hit(S.player, s)) return;
      const ok =
        S.gravityDir > 0
          ? S.player.vy >= 0 && S.player.y + S.player.h - S.player.vy <= s.y + 8
          : S.player.vy <= 0 && S.player.y - S.player.vy >= s.y + s.h - 8;
      if (!ok) return;
    }
    if (hit(S.player, s)) {
      if (S.player.vy * S.gravityDir > 0 || (S.gravityDir > 0 ? S.player.vy > 0 : S.player.vy < 0)) {
        if (S.gravityDir > 0) {
          S.player.y = s.y - S.player.h;
        } else {
          S.player.y = s.y + s.h;
        }
        S.player.vy = 0;
        S.player.onGround = true;
        S.player.carryVx = 0;
        S.player.standingOn = s.b || null;
        if (s.f && s.f.trigger === -1 && !s.f.crumbleTimer) {
          s.f.crumbleTimer = 1;
          S.sfx("shake");
        }
      } else {
        if (S.gravityDir > 0) S.player.y = s.y + s.h;
        else S.player.y = s.y - S.player.h;
        S.player.vy = 0;
      }
    }
  });
  if (S.player.onGround && !wasGround && Math.abs(vyBefore) > 3) {
    S.player.squash = 6;
    S.sfx("land");
    emit(S, S.player.x + 8, S.gravityDir > 0 ? S.player.y + 24 : S.player.y, 5, ["#ffffff", "#e8e8ff"], 1, 0.05, 12, 2);
  }
  if (S.player.onGround && Math.abs(S.player.vx) > 1 && S.frame % 8 === 0)
    emit(
      S,
      S.player.x + 8 - S.player.facing * 6,
      S.gravityDir > 0 ? S.player.y + 23 : S.player.y + 1,
      1,
      ["rgba(255,255,255,.6)"],
      0.5,
      -0.02,
      14,
      2,
    );
  /* Panzer überrollt */
  S.tanks.forEach((t) => {
    if (t.dx && S.player.y + S.player.h > t.y + 6 && S.player.y < t.y + t.h) {
      const side =
        t.dx > 0
          ? S.player.x >= t.x + t.w - 1 && S.player.x <= t.x + t.w + 2
          : S.player.x + S.player.w <= t.x + 1 && S.player.x + S.player.w >= t.x - 2;
      if (side) die(S, "Überrollt!");
    }
  });
}
