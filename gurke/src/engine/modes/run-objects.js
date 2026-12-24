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
    const a = Math.sin((S.frame * 2 * Math.PI) / w.per + w.ph);
    w.x = w.cx + w.ax * a;
    w.y = w.cy + w.ay * a;
  });
  S.boards.forEach((b) => {
    if (!b.go && S.player.standingOn === b && S.player.x + 8 > b.x && S.player.x + 8 < b.x + b.w) b.go = true;
    /* erst losfahren, wenn die Gurke richtig draufsteht */ if (b.go && b.x < b.x2) {
      const nx = Math.min(b.x2, b.x + b.sp),
        dx = nx - b.x;
      b.x = nx;
      if (S.player.standingOn === b) S.player.x += dx;
    }
  });
  S.tanks.forEach((t) => {
    t.face = S.player.x + 8 < t.x + t.w / 2 ? -1 : 1;
    if (t.pause > 0) {
      t.pause--;
      t.dx = 0;
    } else {
      t.dx = t.dir * t.sp;
      t.x += t.dx;
      if (t.x < t.a) {
        t.x = t.a;
        t.dir = 1;
        t.pause = 30;
      }
      if (t.x > t.b) {
        t.x = t.b;
        t.dir = -1;
        t.pause = 30;
      }
    }
    if (S.player.standingOn === t) S.player.x += t.dx;
    if (Math.abs(t.x - S.player.x) < 420 && S.frame % t.every === 0) {
      const hi = ++t.n % 3 === 0,
        mx = t.face < 0 ? t.x - 12 : t.x + t.w + 2;
      /** @param {Game} S */
      proj(S, {
        x: mx,
        y: hi ? FLOOR - 38 : FLOOR - 12,
        vx: t.face * 3.2,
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
    if (m.gone) {
      if (--m.gone === 0) m.st = 0;
      return;
    }
    const a = Math.sin((S.frame * 2 * Math.PI) / m.per + m.ph),
      nx = m.cx + m.ax * a,
      ny = m.cy + m.ay * a,
      dx = nx - m.x,
      dy = ny - m.y;
    m.x = nx;
    m.y = ny;
    if (S.player.standingOn === m) {
      S.player.x += dx;
      S.player.y += dy;
      if (m.crumble && ++m.st > 38) {
        m.gone = 80;
        S.player.standingOn = null;
        S.player.onGround = false;
        S.sfx("splat");
        emit(S, m.x + m.w / 2, m.y + 6, 12, ["#e8323c", "#ff8a8a"], 2, 0.2, 25);
      }
    }
  });
  S.throwers.forEach((t) => {
    if (t.arm) t.arm--;
    if (
      (S.frame + t.ph) % t.every === 0 &&
      S.frame > 20 &&
      t.x > S.cameraX + 4 &&
      t.x < S.cameraX + S.viewWidth - 4 &&
      Math.abs(S.player.x + 8 - t.x) < (S.level.throwRange || 9999)
    ) {
      /* nur wenn der Werfer im Bild ist (und, falls begrenzt, nah genug) */ t.arm = 12;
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
    if ((S.frame + d.ph) % d.every === 0 && d.x > S.cameraX - 20 && d.x < S.cameraX + S.viewWidth + 20)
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
  const solidAt = (x, y) => S.floors.some((f) => !f.fall && Math.abs(f.y - y) < 2 && x >= f.x && x <= f.x + f.w);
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
      const nx = o.x + o.dir * o.sp;
      if (!solidAt(o.dir > 0 ? nx + o.w - 2 : nx + 2, o.y)) {
        o.dir = -o.dir;
        return;
      }
    }
    o.x += o.dir * o.sp;
    if (o.x < o.a) {
      o.x = o.a;
      o.dir = 1;
    }
    if (o.x + o.w > o.b) {
      o.x = o.b - o.w;
      o.dir = -1;
    }
    if (o.kind === "biene") o.yy = o.y - 40 + Math.sin(S.frame * 0.06 + o.ph) * 26;
  });
  S.trees.forEach((tr) =>
    tr.apples.forEach((a) => {
      if (a.st === 0) {
        const dx = a.hx - (S.player.x + 8) * 1;
        if (
          (dx > 0 && dx < a.ahead && S.player.x > S.cameraX - 10) ||
          (a.regrow && a.wait-- <= 0 && Math.abs(dx) < 220 && Math.random() < 0.01)
        ) {
          a.st = 1;
          a.t = 16;
          S.sfx("shake");
        }
      } else if (a.st === 1) {
        a.x = a.hx + Math.sin(S.frame * 1.3) * 1.6;
        if (--a.t <= 0) {
          a.st = 2;
          a.vy = 0;
          a.x = a.hx;
        }
      } else if (a.st === 2) {
        a.vy += 0.45;
        a.y += a.vy;
        if (a.y >= FLOOR - 6) {
          a.y = FLOOR - 6;
          a.st = 3;
          a.t = 24;
          S.sfx("apple");
          emit(S, a.x, FLOOR - 3, 5, ["#e8323c", "#7fd66b"], 1.5, 0.15, 14);
        }
      } else if (a.st === 3) {
        if (--a.t <= 0) {
          a.st = a.regrow ? 4 : 5;
          a.t = a.regrow;
        }
      } else if (a.st === 4) {
        if (--a.t <= 0) {
          a.st = 0;
          a.x = a.hx;
          a.y = a.hy;
          a.wait = 30 + Math.random() * 90;
        }
      }
    }),
  );
  stepProj(S);

  const front = S.player.x + S.player.w;
  S.floors.forEach((f) => {
    if (f.t > 0 && !f.fall && front > f.t) {
      f.fall = true;
      S.sfx("shake");
    }
    if (f.t === -1 && f.st && ++f.st > 22) f.fall = true;
    if (f.fall) {
      f.vy += 0.6;
      f.y += f.vy;
    }
  });
  S.spikes.forEach((s) => {
    if (s.t && s.h < 10 && (s.back ? S.door && S.door.moved >= s.back && S.player.x < s.t : front > s.t)) {
      if (s.h === 0) S.sfx("pop");
      s.h = Math.min(10, s.h + 2.5);
    }
  });
  S.crushers.forEach((c) => {
    if (
      !c.on &&
      !c.done &&
      (c.after
        ? c.after.done && --c.wait <= 0
        : c.back < 0
          ? S.door && S.door.moved >= -c.back && S.player.x > c.t
          : c.back
            ? S.door && S.door.moved >= c.back && S.player.x < c.t
            : front > c.t)
    )
      c.on = true;
    if (c.on) {
      c.vy += 1.1;
      c.y += c.vy;
      if (c.y >= c.gy) {
        c.y = c.gy;
        c.on = false;
        c.done = true;
        shake(S, 3, 8);
        S.sfx("land");
        emit(S, c.x + c.w / 2, c.gy + c.h, 8, ["#7ef9ff", "#fff"], 2, 0.1, 16);
      }
      if (hit(S.player, c)) die(S);
    }
  });
}
