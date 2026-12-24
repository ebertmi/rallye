// @ts-check
// Jump'n'Run, Teil 4: Gefahren, Boss, Einsammeln, Checkpoints, Ziel
import { floorY, splatColors } from "../constants.js";
import { emit, float, shake, splat } from "../fx.js";
import { flameBox, flameState, overlaps } from "../util.js";
import { hitProj, stepBossCommon } from "../boss/common.js";
import { die, finish } from "../death.js";
import { stepTires } from "../tires.js";

/* Gefahren, Boss, Essiggürkchen, Trampoline, Checkpoints, Tür */
/** @param {Game} game */
export function stepRunHazards(game) {
  if (game.player.y > 250 || (game.player.y < -50 && !game.level.tower))
    die(game, game.player.y > 250 ? "Abgestürzt!" : "Ins All!");
  if (game.level.chase && game.player.x < game.cameraX - 12)
    die(game, game.level.chaser === "evelyn" ? "Weggeknuddelt!" : "Zu langsam!");
  if (game.level.water && game.player.y + game.player.h > floorY + 8) die(game, "Platsch!");
  /** @type {Box} */
  const pb = { x: game.player.x + 3, y: game.player.y + 3, w: game.player.w - 6, h: game.player.h - 4 };
  game.saws.forEach((w) => {
    const nx = Math.max(game.player.x + 3, Math.min(w.x, game.player.x + game.player.w - 3)),
      ny = Math.max(game.player.y + 3, Math.min(w.y, game.player.y + game.player.h - 3));
    if (Math.hypot(w.x - nx, w.y - ny) < w.radius - 3) die(game, w.kind === "fish" ? "Fischfutter!" : "Zersägt!");
  });
  game.flames.forEach((f) => {
    if (flameState(game, f) === 2) {
      const b = flameBox(f);
      if (overlaps(pb, { x: b.x + 2, y: b.y + 3, w: b.w - 4, h: b.h - 3 })) die(game, "Gegrillt!");
    }
  });
  (game.level.rspikes || []).forEach(({ from: a, to: b }) => {
    if (overlaps(game.player, { x: a + 2, y: 40, w: b - a - 4, h: 9 })) die(game);
  });
  if (game.level.ceil && game.player.y < game.level.ceil) die(game, "Kopfnuss!");
  game.spikes.forEach((s) => {
    if (s.h > 3 && overlaps(game.player, { x: s.x + 2, y: s.y - s.h, w: s.w - 4, h: s.h })) die(game, "Pieks!");
  });
  game.trees.forEach((tr) =>
    tr.apples.forEach((a) => {
      if (a.mode === 2 && overlaps(pb, { x: a.x - 5, y: a.y - 5, w: 10, h: 10 })) die(game, "Apfel-Bonk!");
    }),
  );
  game.foes.forEach((o) => {
    if (o.dead) return;
    /** @type {Box} */
    const ob = { x: o.x, y: o.kind === "biene" ? o.hoverY : o.y - o.h, w: o.w, h: o.h };
    if (overlaps(pb, ob)) {
      if (
        game.megaTimer > 0 ||
        (o.kind !== "igel" && game.player.vy > 1 && game.player.y + game.player.h - ob.y < 12)
      ) {
        o.dead = 1;
        if (!game.megaTimer) {
          game.player.vy = -6.5;
          game.player.bounceTimer = 10;
        }
        game.sfx("squish");
        splat(game, o.x + 9, ob.y + 10, splatColors[o.kind] || splatColors.zwiebel, false);
        shake(game, 2, 5);
        float(game, o.x + 9, ob.y - 6, "SPLATT!", "#fff");
      } else
        die(
          game,
          o.kind === "igel"
            ? "Stachelig!"
            : o.kind === "biene"
              ? "Gestochen!"
              : o.kind === "knoblauch"
                ? "Knoblauch-Atem!"
                : o.kind === "tomatino"
                  ? "Tomaten-Rempler!"
                  : "Zwiebel-Tränen!",
        );
    }
  });
  hitProj(game, pb);
  stepTires(game, pb);
  /* Boss */
  if (game.boss) {
    stepBossCommon(game);
  }
  /* Essiggürkchen einsammeln */
  game.pickles.forEach((k) => {
    if (!k.collected && overlaps(game.player, { x: k.x - 7, y: k.y - 9, w: 14, h: 18 })) {
      k.collected = true;
      game.picklesCollected++;
      game.sfx("ding");
      emit(game, k.x, k.y, 10, ["#7fd66b", "#3fae4f", "#ffffff", "#ffd23f"], 2, 0.05, 22);
      float(game, k.x, k.y - 14, "+2 ✨", "#7fd66b");
    }
  });
  /* Trampoline */
  game.trampolines.forEach((t) => {
    if (t.squash) t.squash--;
    if (
      game.gravityDir > 0 &&
      game.player.vy >= 0 &&
      game.player.x + game.player.w > t.x - 13 &&
      game.player.x < t.x + 13 &&
      game.player.y + game.player.h >= t.y - 8 &&
      game.player.y + game.player.h <= t.y + 6
    ) {
      game.player.y = t.y - 8 - game.player.h;
      game.player.vy = -13.2;
      game.player.onGround = false;
      game.player.standingOn = null;
      game.player.bounceTimer = 18;
      game.player.doubleJumpReady = 1;
      game.player.squash = -8;
      t.squash = 12;
      game.sfx("boing");
      emit(game, t.x, t.y - 6, 8, ["#ff4f9a", "#ffffff", "#7ef9ff"], 1.8, 0.1, 18);
    }
  });
  /* Checkpoints */
  game.checkpoints.forEach((c) => {
    if (
      !c.active &&
      (game.level.tower
        ? Math.abs(game.player.x + 8 - c.x) < 40 && Math.abs(game.player.y + game.player.h - c.y) < 20
        : game.player.x > c.x)
    ) {
      c.active = true;
      game.checkpoint = { x: c.x, y: c.y };
      game.sfx("ding");
      emit(game, c.x + 4, c.y - 30, 14, ["#ffd23f", "#7ef9ff", "#ff4f9a"], 2.5, 0.1, 30);
      float(game, c.x, c.y - 44, "Checkpoint!", "#7ef9ff");
    }
  });
  /* Tür */
  if (
    game.door &&
    !(game.boss && (game.boss.hp > 0 || game.boss.dead)) &&
    !game.door.moving &&
    !(game.door.hops.length && game.door.hops[0][0] === "near")
  ) {
    if (overlaps(game.player, { x: game.door.x, y: game.door.y - 28, w: 20, h: 28 })) finish(game);
  }
}
