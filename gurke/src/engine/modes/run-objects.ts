// Jump'n'Run, Teil 2: bewegte Dinge, Fallen und Gegner
import { floorY } from "../constants.ts";
import { emit, shake, splat } from "../fx.ts";
import { overlaps } from "../util.ts";
import { spawnProjectile, stepProj } from "../boss/common.ts";
import { die } from "../death.ts";

/* bewegte Dinge: Sägen, Plattformen, Stampfer, Werfer, Gegner … */
export function stepRunObjects(game: Game) {
  /* bewegte Dinge */
  game.saws.forEach((w) => {
    /* Säge mit Auslöser: steht (bei Phase ph), bis die Gurke trig erreicht, und fährt dann ab Zeit 0 los */
    if (w.trigger !== undefined && w.startFrame === undefined && game.player.x + game.player.w / 2 >= w.trigger)
      w.startFrame = game.frame;
    const time = w.trigger === undefined ? game.frame : w.startFrame === undefined ? 0 : game.frame - w.startFrame;
    const a = Math.sin((time * 2 * Math.PI) / w.period + w.phase);
    w.x = w.centerX + w.ampX * a;
    w.y = w.centerY + w.ampY * a;
  });
  game.boards.forEach((b) => {
    if (!b.moving && game.player.standingOn === b && game.player.x + 8 > b.x && game.player.x + 8 < b.x + b.w)
      b.moving = true;
    /* erst losfahren, wenn die Gurke richtig draufsteht */ if (b.moving && b.x < b.toX) {
      const nx = Math.min(b.toX, b.x + b.speed),
        dx = nx - b.x;
      b.x = nx;
      if (game.player.standingOn === b) game.player.x += dx;
    }
  });
  game.tanks.forEach((t) => {
    t.facing = game.player.x + 8 < t.x + t.w / 2 ? -1 : 1;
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
    if (game.player.standingOn === t) game.player.x += t.dx;
    if (Math.abs(t.x - game.player.x) < 420 && game.frame % t.every === 0) {
      const hi = ++t.shotCount % 3 === 0,
        mx = t.facing < 0 ? t.x - 12 : t.x + t.w + 2;
      spawnProjectile(game, {
        x: mx,
        y: hi ? floorY - 38 : floorY - 12,
        vx: t.facing * 3.2,
        w: 10,
        h: 6,
        kind: "kugel",
        groundMode: "none",
        life: 240,
      });
      if (Math.abs(t.x - game.player.x) < 300) game.sfx("shoot");
    }
  });
  game.movingPlatforms.forEach((m) => {
    if (m.goneTimer) {
      if (--m.goneTimer === 0) m.crumbleTimer = 0;
      return;
    }
    const a = Math.sin((game.frame * 2 * Math.PI) / m.period + m.phase),
      nx = m.centerX + m.ampX * a,
      ny = m.centerY + m.ampY * a,
      dx = nx - m.x,
      dy = ny - m.y;
    m.x = nx;
    m.y = ny;
    if (game.player.standingOn === m) {
      game.player.x += dx;
      game.player.y += dy;
      if (m.crumbles && ++m.crumbleTimer > 38) {
        m.goneTimer = 80;
        game.player.standingOn = null;
        game.player.onGround = false;
        game.sfx("splat");
        emit(game, m.x + m.w / 2, m.y + 6, 12, ["#e8323c", "#ff8a8a"], 2, 0.2, 25);
      }
    }
  });
  game.throwers.forEach((t) => {
    if (t.armTimer) t.armTimer--;
    if (
      (game.frame + t.phase) % t.every === 0 &&
      game.frame > 20 &&
      t.x > game.cameraX + 4 &&
      t.x < game.cameraX + game.viewWidth - 4 &&
      Math.abs(game.player.x + 8 - t.x) < (game.level.throwRange || 9999)
    ) {
      /* nur wenn der Werfer im Bild ist (und, falls begrenzt, nah genug) */ t.armTimer = 12;
      const tt = 40 + Math.floor(Math.random() * 20),
        sx = t.x - 2,
        sy = t.y - 20;
      const rg = game.level.throwRange || 9999,
        tx = Math.max(t.x - rg, Math.min(t.x + rg, game.player.x + 8 + game.player.vx * tt * 0.85)),
        ty = floorY - 10,
        g = 0.2;
      spawnProjectile(game, {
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
      game.sfx("throw");
    }
  });
  game.droppers.forEach((d) => {
    if ((game.frame + d.phase) % d.every === 0 && d.x > game.cameraX - 20 && d.x < game.cameraX + game.viewWidth + 20)
      spawnProjectile(game, {
        x: d.x - 9,
        y: -30,
        gravity: 0,
        w: 18,
        h: 14,
        kind: game.level.dropKind || "topf",
        groundMode: "die",
        warnTimer: 36,
      });
  });
  const solidAt = (x, y) => game.floors.some((f) => !f.falling && Math.abs(f.y - y) < 2 && x >= f.x && x <= f.x + f.w);
  /* Stampfer, die fallen oder gelandet sind, sind für Läufer Wände wie für die Gurke. */
  const activeCrushers = game.crushers.filter((c) => c.falling || c.landed);
  const foeBox = (o: Foe, x = o.x): Box => ({ x, y: o.y - o.h, w: o.w, h: o.h });
  const blockedByCrusher = (o: Foe, nx: number) => activeCrushers.some((c) => overlaps(foeBox(o, nx), c));
  /* Fällt ein Stampfer auf einen Läufer, schiebt er ihn zur näheren Seite weg (innerhalb seines Laufbereichs,
     sonst zur anderen Seite); der Läufer läuft dann vom Stampfer weg. */
  const pushAside = (o: Foe) => {
    const c = activeCrushers.find((c) => overlaps(foeBox(o), c));
    if (!c) return;
    const leftX = c.x - o.w,
      rightX = c.x + c.w,
      fits = (x: number) => x >= o.fromX && x + o.w <= o.toX;
    let toLeft = o.x + o.w / 2 < c.x + c.w / 2;
    if (!fits(toLeft ? leftX : rightX) && fits(toLeft ? rightX : leftX)) toLeft = !toLeft;
    o.x = toLeft ? leftX : rightX;
    o.dir = toLeft ? -1 : 1;
  };
  game.foes.forEach((o) => {
    if (o.dead) {
      o.dead++;
      return;
    }
    if (o.kind !== "biene") {
      pushAside(o);
      /* Läufer: nicht über Abgründe laufen, und mitfallen, wenn der Boden wegbricht */
      if (o.vy || !solidAt(o.x + o.w / 2, o.y)) {
        o.vy = (o.vy || 0) + 0.5;
        o.y += o.vy;
        if (o.y > 300) o.dead = 99;
        return;
      }
      const nx = o.x + o.dir * o.speed;
      if (!solidAt(o.dir > 0 ? nx + o.w - 2 : nx + 2, o.y) || blockedByCrusher(o, nx)) {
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
    if (o.kind === "biene") o.hoverY = o.y - 40 + Math.sin(game.frame * 0.06 + o.phase) * 26;
  });
  game.trees.forEach((tr) =>
    tr.apples.forEach((a) => {
      if (a.mode === 0) {
        const dx = a.homeX - (game.player.x + 8) * 1;
        if (
          (dx > 0 && dx < a.lead && game.player.x > game.cameraX - 10) ||
          (a.regrow && a.waitTimer-- <= 0 && Math.abs(dx) < 220 && Math.random() < 0.01)
        ) {
          a.mode = 1;
          a.timer = 16;
          game.sfx("shake");
        }
      } else if (a.mode === 1) {
        a.x = a.homeX + Math.sin(game.frame * 1.3) * 1.6;
        if (--a.timer <= 0) {
          a.mode = 2;
          a.vy = 0;
          a.x = a.homeX;
        }
      } else if (a.mode === 2) {
        a.vy += 0.45;
        a.y += a.vy;
        if (a.y >= floorY - 6) {
          a.y = floorY - 6;
          a.mode = 3;
          a.timer = 24;
          game.sfx("apple");
          emit(game, a.x, floorY - 3, 5, ["#e8323c", "#7fd66b"], 1.5, 0.15, 14);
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
  stepProj(game);

  const front = game.player.x + game.player.w;
  game.floors.forEach((f) => {
    if (f.trigger > 0 && !f.falling && front > f.trigger) {
      f.falling = true;
      game.sfx("shake");
    }
    if (f.trigger === -1 && f.crumbleTimer && ++f.crumbleTimer > 22) f.falling = true;
    if (f.falling) {
      f.vy += 0.6;
      f.y += f.vy;
    }
  });
  game.spikes.forEach((s) => {
    if (
      s.trigger &&
      s.h < 10 &&
      (s.backAfter ? game.door && game.door.moved >= s.backAfter && game.player.x < s.trigger : front > s.trigger)
    ) {
      if (s.h === 0) game.sfx("pop");
      s.h = Math.min(10, s.h + 2.5);
    }
  });
  game.crushers.forEach((c) => {
    if (
      !c.falling &&
      !c.landed &&
      (c.after
        ? c.after.landed && --c.waitTimer <= 0
        : c.back < 0
          ? game.door && game.door.moved >= -c.back && game.player.x > c.trigger
          : c.back
            ? game.door && game.door.moved >= c.back && game.player.x < c.trigger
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
        shake(game, 3, 8);
        game.sfx("land");
        emit(game, c.x + c.w / 2, c.groundY + c.h, 8, ["#7ef9ff", "#fff"], 2, 0.1, 16);
      }
      if (overlaps(game.player, c)) die(game);
    }
  });
}
