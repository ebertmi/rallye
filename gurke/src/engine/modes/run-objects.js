// @ts-check
// Jump'n'Run, Teil 2: bewegte Dinge, Fallen und Gegner
import { FLOOR } from "../constants.js";
import { emit, shake, splat } from "../fx.js";
import { hit } from "../util.js";
import { proj, stepProj } from "../boss/common.js";
import { die } from "../death.js";

/* bewegte Dinge: Sägen, Plattformen, Stampfer, Werfer, Gegner … */
/** @param {Game} S */
export function stepRunObjects(S) {
  /* bewegte Dinge */
  S.saws.forEach((w) => {
    const a = Math.sin((S.frame * 2 * Math.PI) / w.period + w.phase);
    w.x = w.centerX + w.ampX * a;
    w.y = w.centerY + w.ampY * a;
  });
  S.boards.forEach((b) => {
    if (!b.moving && S.player.standingOn === b && S.player.x + 8 > b.x && S.player.x + 8 < b.x + b.w) b.moving = true;
    /* erst losfahren, wenn die Gurke richtig draufsteht */ if (b.moving && b.x < b.toX) {
      const nx = Math.min(b.toX, b.x + b.speed),
        dx = nx - b.x;
      b.x = nx;
      if (S.player.standingOn === b) S.player.x += dx;
    }
  });
  S.tanks.forEach((t) => {
    t.facing = S.player.x + 8 < t.x + t.w / 2 ? -1 : 1;
    if (t.pauseTimer > 0) {
      t.pauseTimer--;
      t.dx = 0;
    } else {
      t.dx = t.dir * t.speed;
      t.x += t.dx;
      if (t.x < t.fromX) {
        t.x = t.fromX;
        t.dir = 1;
        t.pauseTimer = 30;
      }
      if (t.x > t.toX) {
        t.x = t.toX;
        t.dir = -1;
        t.pauseTimer = 30;
      }
    }
    if (S.player.standingOn === t) S.player.x += t.dx;
    if (Math.abs(t.x - S.player.x) < 420 && S.frame % t.every === 0) {
      const hi = ++t.shotCount % 3 === 0,
        mx = t.facing < 0 ? t.x - 12 : t.x + t.w + 2;
      /** @param {Game} S */
      proj(S, {
        x: mx,
        y: hi ? FLOOR - 38 : FLOOR - 12,
        vx: t.facing * 3.2,
        w: 10,
        h: 6,
        kind: "kugel",
        groundMode: "none",
        life: 240,
      });
      if (Math.abs(t.x - S.player.x) < 300) S.sfx("shoot");
    }
  });
  S.movingPlatforms.forEach((m) => {
    if (m.goneTimer) {
      if (--m.goneTimer === 0) m.crumbleTimer = 0;
      return;
    }
    const a = Math.sin((S.frame * 2 * Math.PI) / m.period + m.phase),
      nx = m.centerX + m.ampX * a,
      ny = m.centerY + m.ampY * a,
      dx = nx - m.x,
      dy = ny - m.y;
    m.x = nx;
    m.y = ny;
    if (S.player.standingOn === m) {
      S.player.x += dx;
      S.player.y += dy;
      if (m.crumbles && ++m.crumbleTimer > 38) {
        m.goneTimer = 80;
        S.player.standingOn = null;
        S.player.onGround = false;
        S.sfx("splat");
        emit(S, m.x + m.w / 2, m.y + 6, 12, ["#e8323c", "#ff8a8a"], 2, 0.2, 25);
      }
    }
  });
  S.throwers.forEach((t) => {
    if (t.armTimer) t.armTimer--;
    if (
      (S.frame + t.phase) % t.every === 0 &&
      S.frame > 20 &&
      t.x > S.cameraX + 4 &&
      t.x < S.cameraX + S.viewWidth - 4 &&
      Math.abs(S.player.x + 8 - t.x) < (S.level.throwRange || 9999)
    ) {
      /* nur wenn der Werfer im Bild ist (und, falls begrenzt, nah genug) */ t.armTimer = 12;
      const tt = 40 + Math.floor(Math.random() * 20),
        sx = t.x - 2,
        sy = t.y - 20;
      const rg = S.level.throwRange || 9999,
        tx = Math.max(t.x - rg, Math.min(t.x + rg, S.player.x + 8 + S.player.vx * tt * 0.85)),
        ty = FLOOR - 10,
        g = 0.2;
      /** @param {Game} S */
      proj(S, {
        x: sx,
        y: sy,
        vx: (tx - sx) / tt,
        vy: (ty - sy - 0.5 * g * tt * tt) / tt,
        gravity: g,
        kind: "wurst",
        spinSpeed: 0.3,
        w: 12,
        h: 7,
      });
      S.sfx("throw");
    }
  });
  S.droppers.forEach((d) => {
    if ((S.frame + d.phase) % d.every === 0 && d.x > S.cameraX - 20 && d.x < S.cameraX + S.viewWidth + 20)
      proj(S, {
        x: d.x - 9,
        y: -30,
        gravity: 0,
        w: 18,
        h: 14,
        kind: S.level.dropKind || "topf",
        groundMode: "die",
        warnTimer: 36,
      });
  });
  const solidAt = (x, y) => S.floors.some((f) => !f.falling && Math.abs(f.y - y) < 2 && x >= f.x && x <= f.x + f.w);
  S.foes.forEach((o) => {
    if (o.dead) {
      o.dead++;
      return;
    }
    if (o.kind !== "biene") {
      /* Läufer: nicht über Abgründe laufen, und mitfallen, wenn der Boden wegbricht */
      if (o.vy || !solidAt(o.x + o.w / 2, o.y)) {
        o.vy = (o.vy || 0) + 0.5;
        o.y += o.vy;
        if (o.y > 300) o.dead = 99;
        return;
      }
      const nx = o.x + o.dir * o.speed;
      if (!solidAt(o.dir > 0 ? nx + o.w - 2 : nx + 2, o.y)) {
        o.dir = -o.dir;
        return;
      }
    }
    o.x += o.dir * o.speed;
    if (o.x < o.fromX) {
      o.x = o.fromX;
      o.dir = 1;
    }
    if (o.x + o.w > o.toX) {
      o.x = o.toX - o.w;
      o.dir = -1;
    }
    if (o.kind === "biene") o.yy = o.y - 40 + Math.sin(S.frame * 0.06 + o.phase) * 26;
  });
  S.trees.forEach((tr) =>
    tr.apples.forEach((a) => {
      if (a.mode === 0) {
        const dx = a.homeX - (S.player.x + 8) * 1;
        if (
          (dx > 0 && dx < a.lead && S.player.x > S.cameraX - 10) ||
          (a.regrow && a.waitTimer-- <= 0 && Math.abs(dx) < 220 && Math.random() < 0.01)
        ) {
          a.mode = 1;
          a.timer = 16;
          S.sfx("shake");
        }
      } else if (a.mode === 1) {
        a.x = a.homeX + Math.sin(S.frame * 1.3) * 1.6;
        if (--a.timer <= 0) {
          a.mode = 2;
          a.vy = 0;
          a.x = a.homeX;
        }
      } else if (a.mode === 2) {
        a.vy += 0.45;
        a.y += a.vy;
        if (a.y >= FLOOR - 6) {
          a.y = FLOOR - 6;
          a.mode = 3;
          a.timer = 24;
          S.sfx("apple");
          emit(S, a.x, FLOOR - 3, 5, ["#e8323c", "#7fd66b"], 1.5, 0.15, 14);
        }
      } else if (a.mode === 3) {
        if (--a.timer <= 0) {
          a.mode = a.regrow ? 4 : 5;
          a.timer = a.regrow;
        }
      } else if (a.mode === 4) {
        if (--a.timer <= 0) {
          a.mode = 0;
          a.x = a.homeX;
          a.y = a.homeY;
          a.waitTimer = 30 + Math.random() * 90;
        }
      }
    }),
  );
  stepProj(S);

  const front = S.player.x + S.player.w;
  S.floors.forEach((f) => {
    if (f.trigger > 0 && !f.falling && front > f.trigger) {
      f.falling = true;
      S.sfx("shake");
    }
    if (f.trigger === -1 && f.crumbleTimer && ++f.crumbleTimer > 22) f.falling = true;
    if (f.falling) {
      f.vy += 0.6;
      f.y += f.vy;
    }
  });
  S.spikes.forEach((s) => {
    if (
      s.trigger &&
      s.h < 10 &&
      (s.backAfter ? S.door && S.door.moved >= s.backAfter && S.player.x < s.trigger : front > s.trigger)
    ) {
      if (s.h === 0) S.sfx("pop");
      s.h = Math.min(10, s.h + 2.5);
    }
  });
  S.crushers.forEach((c) => {
    if (
      !c.falling &&
      !c.landed &&
      (c.after
        ? c.after.landed && --c.waitTimer <= 0
        : c.back < 0
          ? S.door && S.door.moved >= -c.back && S.player.x > c.trigger
          : c.back
            ? S.door && S.door.moved >= c.back && S.player.x < c.trigger
            : front > c.trigger)
    )
      c.falling = true;
    if (c.falling) {
      c.vy += 1.1;
      c.y += c.vy;
      if (c.y >= c.groundY) {
        c.y = c.groundY;
        c.falling = false;
        c.landed = true;
        shake(S, 3, 8);
        S.sfx("land");
        emit(S, c.x + c.w / 2, c.groundY + c.h, 8, ["#7ef9ff", "#fff"], 2, 0.1, 16);
      }
      if (hit(S.player, c)) die(S);
    }
  });
}
