// @ts-check
// Jump'n'Run, Teil 4: Gefahren, Boss, Einsammeln, Checkpoints, Ziel
import { FLOOR, SPLC } from "../constants.js";
import { emit, float, shake, splat } from "../fx.js";
import { flameBox, flameState, hit } from "../util.js";
import { hitProj, stepBossCommon } from "../boss/common.js";
import { die, finish } from "../death.js";
import { stepTires } from "../tires.js";

/* Gefahren, Boss, Essiggürkchen, Trampoline, Checkpoints, Tür */
/** @param {Game} S */
export function stepRunHazards(S) {
  if (S.player.y > 250 || (S.player.y < -50 && !S.level.tower)) die(S, S.player.y > 250 ? "Abgestürzt!" : "Ins All!");
  if (S.level.chase && S.player.x < S.cameraX - 12)
    die(S, S.level.chaser === "evelyn" ? "Weggeknuddelt!" : "Zu langsam!");
  if (S.level.water && S.player.y + S.player.h > FLOOR + 8) die(S, "Platsch!");
  /** @type {Box} */
  const pb = { x: S.player.x + 3, y: S.player.y + 3, w: S.player.w - 6, h: S.player.h - 4 };
  S.saws.forEach((w) => {
    const nx = Math.max(S.player.x + 3, Math.min(w.x, S.player.x + S.player.w - 3)),
      ny = Math.max(S.player.y + 3, Math.min(w.y, S.player.y + S.player.h - 3));
    if (Math.hypot(w.x - nx, w.y - ny) < w.radius - 3) die(S, w.kind === "fish" ? "Fischfutter!" : "Zersägt!");
  });
  S.flames.forEach((f) => {
    if (flameState(S, f) === 2) {
      const b = flameBox(f);
      if (hit(pb, { x: b.x + 2, y: b.y + 3, w: b.w - 4, h: b.h - 3 })) die(S, "Gegrillt!");
    }
  });
  (S.level.rspikes || []).forEach(({ from: a, to: b }) => {
    if (hit(S.player, { x: a + 2, y: 40, w: b - a - 4, h: 9 })) die(S);
  });
  if (S.level.ceil && S.player.y < S.level.ceil) die(S, "Kopfnuss!");
  S.spikes.forEach((s) => {
    if (s.h > 3 && hit(S.player, { x: s.x + 2, y: s.y - s.h, w: s.w - 4, h: s.h })) die(S, "Pieks!");
  });
  S.trees.forEach((tr) =>
    tr.apples.forEach((a) => {
      if (a.mode === 2 && hit(pb, { x: a.x - 5, y: a.y - 5, w: 10, h: 10 })) die(S, "Apfel-Bonk!");
    }),
  );
  S.foes.forEach((o) => {
    if (o.dead) return;
    /** @type {Box} */
    const ob = { x: o.x, y: o.kind === "biene" ? o.yy : o.y - o.h, w: o.w, h: o.h };
    if (hit(pb, ob)) {
      if (S.megaTimer > 0 || (o.kind !== "igel" && S.player.vy > 1 && S.player.y + S.player.h - ob.y < 12)) {
        o.dead = 1;
        if (!S.megaTimer) {
          S.player.vy = -6.5;
          S.player.bounceTimer = 10;
        }
        S.sfx("squish");
        splat(S, o.x + 9, ob.y + 10, SPLC[o.kind] || SPLC.zwiebel, false);
        shake(S, 2, 5);
        float(S, o.x + 9, ob.y - 6, "SPLATT!", "#fff");
      } else
        die(
          S,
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
  hitProj(S, pb);
  stepTires(S, pb);
  /* Boss */
  if (S.boss) {
    stepBossCommon(S);
  }
  /* Essiggürkchen einsammeln */
  S.pickles.forEach((k) => {
    if (!k.collected && hit(S.player, { x: k.x - 7, y: k.y - 9, w: 14, h: 18 })) {
      k.collected = true;
      S.picklesCollected++;
      S.sfx("ding");
      emit(S, k.x, k.y, 10, ["#7fd66b", "#3fae4f", "#ffffff", "#ffd23f"], 2, 0.05, 22);
      float(S, k.x, k.y - 14, "+2 ✨", "#7fd66b");
    }
  });
  /* Trampoline */
  S.trampolines.forEach((t) => {
    if (t.squash) t.squash--;
    if (
      S.gravityDir > 0 &&
      S.player.vy >= 0 &&
      S.player.x + S.player.w > t.x - 13 &&
      S.player.x < t.x + 13 &&
      S.player.y + S.player.h >= t.y - 8 &&
      S.player.y + S.player.h <= t.y + 6
    ) {
      S.player.y = t.y - 8 - S.player.h;
      S.player.vy = -13.2;
      S.player.onGround = false;
      S.player.standingOn = null;
      S.player.bounceTimer = 18;
      S.player.doubleJumpReady = 1;
      S.player.squash = -8;
      t.squash = 12;
      S.sfx("boing");
      emit(S, t.x, t.y - 6, 8, ["#ff4f9a", "#ffffff", "#7ef9ff"], 1.8, 0.1, 18);
    }
  });
  /* Checkpoints */
  S.checkpoints.forEach((c) => {
    if (
      !c.active &&
      (S.level.tower
        ? Math.abs(S.player.x + 8 - c.x) < 40 && Math.abs(S.player.y + S.player.h - c.y) < 20
        : S.player.x > c.x)
    ) {
      c.active = true;
      S.checkpoint = { x: c.x, y: c.y };
      S.sfx("ding");
      emit(S, c.x + 4, c.y - 30, 14, ["#ffd23f", "#7ef9ff", "#ff4f9a"], 2.5, 0.1, 30);
      float(S, c.x, c.y - 44, "Checkpoint!", "#7ef9ff");
    }
  });
  /* Tür */
  if (
    S.door &&
    !(S.boss && (S.boss.hp > 0 || S.boss.dead)) &&
    !S.door.moving &&
    !(S.door.hops.length && S.door.hops[0][0] === "near")
  ) {
    if (hit(S.player, { x: S.door.x, y: S.door.y - 28, w: 20, h: 28 })) finish(S);
  }
}
