// Jump'n'Run-Spielart: Kollisionsflächen und Schritt
import { FLOOR, JV, SPD, SPLC } from "../constants.js";
import { emit, float, shake, splat } from "../fx.js";
import { clampCam, flameBox, flameState, hit } from "../util.js";
import { hitProj, proj, stepBossCommon, stepProj } from "../boss/common.js";
import { die, finish } from "../death.js";
import { stepTires } from "../tires.js";

/* ---------- Spielschritt: Jump'n'Run ---------- */
export function solids(S) {
  return S.F.map((f) => ({
    x: f.x,
    y: f.y,
    w: f.w,
    h: f.h,
    f,
    mp: S.L.tower && f.h === 10 ? 1 : 0,
  })) /* Turm-Plattformen: von unten durchspringbar */
    .concat(S.CR.filter((c) => c.on || c.done).map((c) => ({ x: c.x, y: c.y, w: c.w, h: c.h })))
    .concat(S.BD.map((b) => ({ x: b.x, y: b.y, w: b.w, h: b.h, b })))
    .concat(S.TK.map((t) => ({ x: t.x, y: t.y + 4, w: t.w, h: t.h - 4, b: t, tank: 1 })))
    .concat(S.MP.filter((m) => !m.gone).map((m) => ({ x: m.x, y: m.y, w: m.w, h: m.h, b: m, mp: 1 })));
}

export function stepRun(S) {
  S.fr++;
  const flip = S.L.flip ? -1 : 1,
    dir = ((S.keys.R ? 1 : 0) - (S.keys.L ? 1 : 0)) * flip;
  S.P.vx += (dir * SPD - S.P.vx) * 0.55;
  if (Math.abs(S.P.vx) < 0.05) S.P.vx = 0;
  if (dir) S.P.face = dir;
  if (S.wind) S.P.vx += S.wind;
  if (S.P.ground) S.P.coy = 6;
  else if (S.P.coy > 0) S.P.coy--;
  if (S.L.gpad && S.gs > 0 && S.P.ground && S.P.x + S.P.w > S.L.gpad[0] + 4 && S.P.x < S.L.gpad[1]) {
    S.gs = -1;
    S.P.ground = false;
    S.P.vy = -2;
    S.sfx("flip");
    emit(S, S.P.x + 8, S.P.y + 24, 10, ["#7ef9ff", "#fff"], 2, 0, 20);
  }
  (S.L.rpads || []).forEach(([a, b]) => {
    if (S.gs < 0 && S.P.ground && S.P.x + S.P.w > a + 4 && S.P.x < b) {
      S.gs = 1;
      S.P.ground = false;
      S.P.vy = 2;
      S.sfx("flip");
      emit(S, S.P.x + 8, S.P.y, 10, ["#7ef9ff", "#fff"], 2, 0, 20);
    }
  });
  (S.L.gpads || []).forEach(([a, b]) => {
    if (S.gs > 0 && S.P.ground && S.P.x + S.P.w > a + 4 && S.P.x < b) {
      S.gs = -1;
      S.P.ground = false;
      S.P.vy = -2;
      S.sfx("flip");
      emit(S, S.P.x + 8, S.P.y + 24, 10, ["#7ef9ff", "#fff"], 2, 0, 20);
    }
  });
  if (S.keys.J && (S.P.ground || S.P.coy > 0) && !S.P.jl) {
    S.P.vy = JV * S.gs;
    S.P.ground = false;
    S.P.coy = 0;
    S.P.carry =
      S.P.on && S.P.on.go && S.P.on.x < S.P.on.x2 ? S.P.on.sp : S.P.on && S.TK.includes(S.P.on) ? S.P.on.dx : 0;
    S.P.on = null;
    S.P.sq = -6;
    S.sfx("jump");
    S.P.jl = 1;
    if (S.fr - (S.P.pupsT ?? -9999) > 600 && Math.random() < 0.07) {
      S.P.pupsT = S.fr;
      S.sfx("pups"); /* ab und zu ein kleiner Pups beim Springen */
      for (let k = 0; k < 14; k++)
        S.PT.push({
          x: S.P.x + 8 - S.P.face * 7 + (Math.random() - 0.5) * 6,
          y: (S.gs > 0 ? S.P.y + 21 : S.P.y + 3) + (Math.random() - 0.5) * 4,
          vx: -S.P.face * (0.2 + Math.random() * 0.6) + (Math.random() - 0.5) * 0.4,
          vy: (Math.random() - 0.5) * 0.4 + 0.2 * S.gs,
          g: -0.01 * S.gs,
          life: 50 + Math.random() * 30,
          max: 80,
          c: ["#b8e07a", "#9acd5a", "#d8f0a0", "#c8e890"][k % 4],
          s: 3 + Math.random() * 3,
        });
      float(
        S,
        Math.max(S.cam + 75, Math.min(S.cam + S.VW - 75, S.P.x + 8)),
        S.P.y - 16,
        "Upsi! Gurkenduft für euch",
        "#c8f08a",
      );
    }
  } else if (S.PW.dj && S.keys.J && !S.P.jl && !S.P.ground && S.P.dj) {
    S.P.dj = 0;
    S.P.vy = S.gs * Math.max(-15, Math.min(JV * 0.88, S.P.vy * S.gs + JV * 0.45));
    /* schnell nach oben (z. B. vom Trampolin): Doppelsprung legt noch etwas drauf statt zu bremsen */ S.P.sq = -6;
    S.P.bnc = S.P.vy * S.gs < -10 ? 12 : 0;
    S.sfx("jump");
    S.P.jl = 1;
    S.P.spin = 16;
    emit(S, S.P.x + 8, S.gs > 0 ? S.P.y + 24 : S.P.y, 10, ["#ffffff", "#7ef9ff", "#ffd23f"], 2, 0.05, 18);
  }
  if (S.P.ground) S.P.dj = 1;
  if (!S.keys.J) S.P.jl = 0;
  if (S.keys.J && S.P.ground) S.P.jl = 0;
  if (!S.P.ground && S.P.carry) S.P.x += S.P.carry;
  if (S.P.bnc) S.P.bnc--;
  else if (!S.keys.J && S.P.vy * S.gs < -3) S.P.vy = -3 * S.gs;
  S.P.vy = Math.max(
    -16,
    Math.min(S.P.vy + S.G * S.gs, 10),
  ); /* nach oben bis 16 (Trampolin + Doppelsprung), nach unten höchstens 10 */
  S.P.glide = S.PW.glide && S.keys.J && !S.P.ground && S.P.vy * S.gs > 1.1 && !S.P.bnc;
  if (S.P.glide) {
    S.P.vy = 1.1 * S.gs;
    if (S.fr % 4 === 0)
      S.PT.push({
        x: S.P.x + 8 - S.P.face * 6,
        y: S.P.y + (S.gs > 0 ? 4 : 20),
        vx: -S.P.face * 0.4,
        vy: -0.3 * S.gs,
        g: 0,
        life: 16,
        max: 16,
        c: "rgba(255,255,255,.7)",
        s: 2,
      });
  }
  if (S.inv > 0) S.inv--;
  if (S.P.spin > 0) S.P.spin--;
  if (S.MEGA && !S.MEGA.got && hit(S.P, { x: S.MEGA.x - 10, y: S.MEGA.y - 12, w: 20, h: 24 })) {
    S.MEGA.got = true;
    S.megaT = 300;
    S.P.y -= 48;
    S.P.w = 48;
    S.P.h = 72;
    S.P.vy = -4;
    S.P.ground = false;
    S.sfx("win");
    shake(S, 6, 20);
    S.flash = 8;
    emit(S, S.P.x + 24, S.P.y + 36, 40, ["#3fae4f", "#7fd66b", "#ffd23f", "#ffffff"], 4, 0.1, 40);
    float(S, S.P.x + 24, S.P.y - 10, "MEGA-GURKE!", "#7fd66b", true);
  }
  if (S.megaT > 0 && --S.megaT === 0) {
    S.P.w = 16;
    S.P.h = 24;
    S.P.y += 48;
    S.sfx("flip");
    emit(S, S.P.x + 8, S.P.y + 12, 20, ["#3fae4f", "#ffffff"], 2.5, 0.05, 24);
    float(S, S.P.x + 8, S.P.y - 10, "Wieder klein!", "#fff");
  }
  if (S.JAR && S.jarSt === 0 && hit(S.P, { x: S.JAR.x - 7, y: S.JAR.y - 9, w: 14, h: 18 })) {
    S.jarSt = 1;
    S.sfx("jar");
    float(S, S.JAR.x, S.JAR.y - 14, "EINMACHGLAS!", "#7ef9ff", true);
    emit(S, S.JAR.x, S.JAR.y, 12, ["#bfefff", "#ffffff"], 2, 0.05, 24);
    if (S.ui.jar) S.ui.jar(1);
  }
  if (S.P.sq < 0) S.P.sq++;
  else if (S.P.sq > 0) S.P.sq--;

  /* bewegte Dinge */
  S.SW.forEach((w) => {
    const a = Math.sin((S.fr * 2 * Math.PI) / w.per + w.ph);
    w.x = w.cx + w.ax * a;
    w.y = w.cy + w.ay * a;
  });
  S.BD.forEach((b) => {
    if (!b.go && S.P.on === b && S.P.x + 8 > b.x && S.P.x + 8 < b.x + b.w) b.go = true;
    /* erst losfahren, wenn die Gurke richtig draufsteht */ if (b.go && b.x < b.x2) {
      const nx = Math.min(b.x2, b.x + b.sp),
        dx = nx - b.x;
      b.x = nx;
      if (S.P.on === b) S.P.x += dx;
    }
  });
  S.TK.forEach((t) => {
    t.face = S.P.x + 8 < t.x + t.w / 2 ? -1 : 1;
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
    if (S.P.on === t) S.P.x += t.dx;
    if (Math.abs(t.x - S.P.x) < 420 && S.fr % t.every === 0) {
      const hi = ++t.n % 3 === 0,
        mx = t.face < 0 ? t.x - 12 : t.x + t.w + 2;
      proj(S, {
        x: mx,
        y: hi ? FLOOR - 38 : FLOOR - 12,
        vx: t.face * 3.2,
        w: 10,
        h: 6,
        kind: "kugel",
        gnd: "none",
        life: 240,
      });
      if (Math.abs(t.x - S.P.x) < 300) S.sfx("shoot");
    }
  });
  S.MP.forEach((m) => {
    if (m.gone) {
      if (--m.gone === 0) m.st = 0;
      return;
    }
    const a = Math.sin((S.fr * 2 * Math.PI) / m.per + m.ph),
      nx = m.cx + m.ax * a,
      ny = m.cy + m.ay * a,
      dx = nx - m.x,
      dy = ny - m.y;
    m.x = nx;
    m.y = ny;
    if (S.P.on === m) {
      S.P.x += dx;
      S.P.y += dy;
      if (m.crumble && ++m.st > 38) {
        m.gone = 80;
        S.P.on = null;
        S.P.ground = false;
        S.sfx("splat");
        emit(S, m.x + m.w / 2, m.y + 6, 12, ["#e8323c", "#ff8a8a"], 2, 0.2, 25);
      }
    }
  });
  S.TH.forEach((t) => {
    if (t.arm) t.arm--;
    if (
      (S.fr + t.ph) % t.every === 0 &&
      S.fr > 20 &&
      t.x > S.cam + 4 &&
      t.x < S.cam + S.VW - 4 &&
      Math.abs(S.P.x + 8 - t.x) < (S.L.throwRange || 9999)
    ) {
      /* nur wenn der Werfer im Bild ist (und, falls begrenzt, nah genug) */ t.arm = 12;
      const tt = 40 + Math.floor(Math.random() * 20),
        sx = t.x - 2,
        sy = t.y - 20;
      const rg = S.L.throwRange || 9999,
        tx = Math.max(t.x - rg, Math.min(t.x + rg, S.P.x + 8 + S.P.vx * tt * 0.85)),
        ty = FLOOR - 10,
        g = 0.2;
      proj(S, {
        x: sx,
        y: sy,
        vx: (tx - sx) / tt,
        vy: (ty - sy - 0.5 * g * tt * tt) / tt,
        g,
        kind: "wurst",
        vr: 0.3,
        w: 12,
        h: 7,
      });
      S.sfx("throw");
    }
  });
  S.DR.forEach((d) => {
    if ((S.fr + d.ph) % d.every === 0 && d.x > S.cam - 20 && d.x < S.cam + S.VW + 20)
      proj(S, { x: d.x - 9, y: -30, g: 0, w: 18, h: 14, kind: S.L.dropKind || "topf", gnd: "die", warn: 36 });
  });
  const solidAt = (x, y) => S.F.some((f) => !f.fall && Math.abs(f.y - y) < 2 && x >= f.x && x <= f.x + f.w);
  S.FO.forEach((o) => {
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
    if (o.kind === "biene") o.yy = o.y - 40 + Math.sin(S.fr * 0.06 + o.ph) * 26;
  });
  S.TRS.forEach((tr) =>
    tr.apples.forEach((a) => {
      if (a.st === 0) {
        const dx = a.hx - (S.P.x + 8) * 1;
        if (
          (dx > 0 && dx < a.ahead && S.P.x > S.cam - 10) ||
          (a.regrow && a.wait-- <= 0 && Math.abs(dx) < 220 && Math.random() < 0.01)
        ) {
          a.st = 1;
          a.t = 16;
          S.sfx("shake");
        }
      } else if (a.st === 1) {
        a.x = a.hx + Math.sin(S.fr * 1.3) * 1.6;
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

  const front = S.P.x + S.P.w;
  S.F.forEach((f) => {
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
  S.SP.forEach((s) => {
    if (s.t && s.h < 10 && (s.back ? S.D && S.D.moved >= s.back && S.P.x < s.t : front > s.t)) {
      if (s.h === 0) S.sfx("pop");
      s.h = Math.min(10, s.h + 2.5);
    }
  });
  S.CR.forEach((c) => {
    if (
      !c.on &&
      !c.done &&
      (c.after
        ? c.after.done && --c.wait <= 0
        : c.back < 0
          ? S.D && S.D.moved >= -c.back && S.P.x > c.t
          : c.back
            ? S.D && S.D.moved >= c.back && S.P.x < c.t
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
      if (hit(S.P, c)) die(S);
    }
  });
  if (S.D && !S.D.moving && S.D.hops.length) {
    const h = S.D.hops[0];
    if (
      h[0] === ">"
        ? S.P.x > h[1]
        : Math.abs(S.P.x + S.P.w / 2 - S.D.x - 10) < h[1] && Math.abs(S.P.y + S.P.h - S.D.y) < 30
    ) {
      S.D.moving = true;
      S.D.moved++;
      S.D.tx = h[2];
      S.D.ty = h[3];
      S.D.hops.shift();
      S.sfx("laugh");
      if ((S.L.door.cp || []).includes(S.D.moved)) {
        S.cpt = { x: Math.round(S.P.x), y: FLOOR, dm: S.D.moved };
        setTimeout(() => S.sfx("ding"), 400);
        float(S, S.P.x + 8, S.P.y - 14, "Checkpoint!", "#7ef9ff");
      }
    }
  } /* Checkpoint auf dem Rückweg: Tür bleibt nach dem Tod, wo sie war */
  if (S.D && S.D.moving) {
    const dx = S.D.tx - S.D.x,
      dy = S.D.ty - S.D.y,
      dd = Math.hypot(dx, dy);
    if (dd <= 7) {
      S.D.x = S.D.tx;
      S.D.y = S.D.ty;
      S.D.moving = false;
    } else {
      S.D.x += (dx / dd) * 7;
      S.D.y += (dy / dd) * 7;
    }
  }

  /* Bewegung + Kollision */
  if (S.P.drop > 0) S.P.drop--;
  if (
    S.L.tower &&
    S.keys.F &&
    S.P.ground &&
    S.gs > 0 &&
    S.F.some((f) => f.h === 10 && Math.abs(f.y - S.P.y - S.P.h) < 1.5 && S.P.x + S.P.w > f.x && S.P.x < f.x + f.w)
  ) {
    S.P.drop = 12;
    S.P.ground = false;
    S.P.y += 2;
    S.P.vy = 1;
  }
  const S2 = solids(S),
    wasGround = S.P.ground,
    vyBefore = S.P.vy;
  S.P.x += S.P.vx;
  S.P.x = Math.max(S.L.chase ? S.cam - 30 : 0, Math.min(S.W - S.P.w, S.P.x));
  if (S.BS) S.P.x = Math.max(0, Math.min(S.VW - S.P.w, S.P.x));
  if (S.L.climb) {
    /* an den Seiten hochklettern: gegen die Wand drücken; oben geht es kopfüber an der Decke weiter */
    const push = (S.P.x <= 0.5 && S.keys.L) || (S.P.x >= S.VW - S.P.w - 0.5 && S.keys.R);
    if (!push) S.P.clk = 0; /* nach dem Umklappen erst Taste loslassen, sonst klettert man gleich wieder zurück */
    S.P.climb = push && !S.P.clk;
    if (S.P.climb) {
      S.P.vy = -2.2 * S.gs;
      S.P.dj = 1;
      S.P.bnc = 0;
      if (S.fr % 10 === 0)
        emit(S, S.P.x < 10 ? S.P.x + 2 : S.P.x + S.P.w - 2, S.P.y + 12, 2, ["#ffffff", "#e8e8ff"], 0.6, 0, 12, 2);
      if (S.gs > 0 && S.P.y <= (S.L.roofY || 40) + 1) {
        S.gs = -1;
        S.P.y = S.L.roofY || 40;
        S.P.vy = 0;
        S.P.clk = 1;
        S.sfx("flip");
      } else if (S.gs < 0 && S.P.y + S.P.h >= FLOOR - 1) {
        S.gs = 1;
        S.P.y = FLOOR - S.P.h;
        S.P.vy = 0;
        S.P.clk = 1;
        S.sfx("flip");
      }
    }
  }
  S2.forEach((s) => {
    if (!s.mp && hit(S.P, s)) {
      if (S.P.x + S.P.w / 2 < s.x + s.w / 2) S.P.x = s.x - S.P.w;
      else S.P.x = s.x + s.w;
    }
  });
  S.P.y += S.P.vy;
  S.P.ground = false;
  S.P.on = null;
  S2.forEach((s) => {
    if (s.mp) {
      if (s.f && S.P.drop > 0)
        return; /* Turm: mit ↓ durch die Plattform fallen */ /* Tomaten-Plattformen: nur von oben betretbar, schieben nie zur Seite */
      if (!hit(S.P, s)) return;
      const ok =
        S.gs > 0 ? S.P.vy >= 0 && S.P.y + S.P.h - S.P.vy <= s.y + 8 : S.P.vy <= 0 && S.P.y - S.P.vy >= s.y + s.h - 8;
      if (!ok) return;
    }
    if (hit(S.P, s)) {
      if (S.P.vy * S.gs > 0 || (S.gs > 0 ? S.P.vy > 0 : S.P.vy < 0)) {
        if (S.gs > 0) {
          S.P.y = s.y - S.P.h;
        } else {
          S.P.y = s.y + s.h;
        }
        S.P.vy = 0;
        S.P.ground = true;
        S.P.carry = 0;
        S.P.on = s.b || null;
        if (s.f && s.f.t === -1 && !s.f.st) {
          s.f.st = 1;
          S.sfx("shake");
        }
      } else {
        if (S.gs > 0) S.P.y = s.y + s.h;
        else S.P.y = s.y - S.P.h;
        S.P.vy = 0;
      }
    }
  });
  if (S.P.ground && !wasGround && Math.abs(vyBefore) > 3) {
    S.P.sq = 6;
    S.sfx("land");
    emit(S, S.P.x + 8, S.gs > 0 ? S.P.y + 24 : S.P.y, 5, ["#ffffff", "#e8e8ff"], 1, 0.05, 12, 2);
  }
  if (S.P.ground && Math.abs(S.P.vx) > 1 && S.fr % 8 === 0)
    emit(
      S,
      S.P.x + 8 - S.P.face * 6,
      S.gs > 0 ? S.P.y + 23 : S.P.y + 1,
      1,
      ["rgba(255,255,255,.6)"],
      0.5,
      -0.02,
      14,
      2,
    );
  /* Panzer überrollt */
  S.TK.forEach((t) => {
    if (t.dx && S.P.y + S.P.h > t.y + 6 && S.P.y < t.y + t.h) {
      const side =
        t.dx > 0
          ? S.P.x >= t.x + t.w - 1 && S.P.x <= t.x + t.w + 2
          : S.P.x + S.P.w <= t.x + 1 && S.P.x + S.P.w >= t.x - 2;
      if (side) die(S, "Überrollt!");
    }
  });
  if (S.P.y > 250 || (S.P.y < -50 && !S.L.tower)) die(S, S.P.y > 250 ? "Abgestürzt!" : "Ins All!");
  if (S.L.chase && S.P.x < S.cam - 12) die(S, S.L.chaser === "evelyn" ? "Weggeknuddelt!" : "Zu langsam!");
  if (S.L.water && S.P.y + S.P.h > FLOOR + 8) die(S, "Platsch!");
  const pb = { x: S.P.x + 3, y: S.P.y + 3, w: S.P.w - 6, h: S.P.h - 4 };
  S.SW.forEach((w) => {
    const nx = Math.max(S.P.x + 3, Math.min(w.x, S.P.x + S.P.w - 3)),
      ny = Math.max(S.P.y + 3, Math.min(w.y, S.P.y + S.P.h - 3));
    if (Math.hypot(w.x - nx, w.y - ny) < w.r - 3) die(S, w.kind === "fish" ? "Fischfutter!" : "Zersägt!");
  });
  S.FL.forEach((f) => {
    if (flameState(S, f) === 2) {
      const b = flameBox(f);
      if (hit(pb, { x: b.x + 2, y: b.y + 3, w: b.w - 4, h: b.h - 3 })) die(S, "Gegrillt!");
    }
  });
  (S.L.rspikes || []).forEach(([a, b]) => {
    if (hit(S.P, { x: a + 2, y: 40, w: b - a - 4, h: 9 })) die(S);
  });
  if (S.L.ceil && S.P.y < S.L.ceil) die(S, "Kopfnuss!");
  S.SP.forEach((s) => {
    if (s.h > 3 && hit(S.P, { x: s.x + 2, y: s.y - s.h, w: s.w - 4, h: s.h })) die(S, "Pieks!");
  });
  S.TRS.forEach((tr) =>
    tr.apples.forEach((a) => {
      if (a.st === 2 && hit(pb, { x: a.x - 5, y: a.y - 5, w: 10, h: 10 })) die(S, "Apfel-Bonk!");
    }),
  );
  S.FO.forEach((o) => {
    if (o.dead) return;
    const ob = { x: o.x, y: o.kind === "biene" ? o.yy : o.y - o.h, w: o.w, h: o.h };
    if (hit(pb, ob)) {
      if (S.megaT > 0 || (o.kind !== "igel" && S.P.vy > 1 && S.P.y + S.P.h - ob.y < 12)) {
        o.dead = 1;
        if (!S.megaT) {
          S.P.vy = -6.5;
          S.P.bnc = 10;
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
  if (S.BS) {
    stepBossCommon(S);
  }
  /* Essiggürkchen einsammeln */
  S.PK.forEach((k) => {
    if (!k.got && hit(S.P, { x: k.x - 7, y: k.y - 9, w: 14, h: 18 })) {
      k.got = true;
      S.pickles++;
      S.sfx("ding");
      emit(S, k.x, k.y, 10, ["#7fd66b", "#3fae4f", "#ffffff", "#ffd23f"], 2, 0.05, 22);
      float(S, k.x, k.y - 14, "+2 ✨", "#7fd66b");
    }
  });
  /* Trampoline */
  S.TRA.forEach((t) => {
    if (t.sq) t.sq--;
    if (
      S.gs > 0 &&
      S.P.vy >= 0 &&
      S.P.x + S.P.w > t.x - 13 &&
      S.P.x < t.x + 13 &&
      S.P.y + S.P.h >= t.y - 8 &&
      S.P.y + S.P.h <= t.y + 6
    ) {
      S.P.y = t.y - 8 - S.P.h;
      S.P.vy = -13.2;
      S.P.ground = false;
      S.P.on = null;
      S.P.bnc = 18;
      S.P.dj = 1;
      S.P.sq = -8;
      t.sq = 12;
      S.sfx("boing");
      emit(S, t.x, t.y - 6, 8, ["#ff4f9a", "#ffffff", "#7ef9ff"], 1.8, 0.1, 18);
    }
  });
  /* Checkpoints */
  S.CPS.forEach((c) => {
    if (!c.on && (S.L.tower ? Math.abs(S.P.x + 8 - c.x) < 40 && Math.abs(S.P.y + S.P.h - c.y) < 20 : S.P.x > c.x)) {
      c.on = true;
      S.cpt = { x: c.x, y: c.y };
      S.sfx("ding");
      emit(S, c.x + 4, c.y - 30, 14, ["#ffd23f", "#7ef9ff", "#ff4f9a"], 2.5, 0.1, 30);
      float(S, c.x, c.y - 44, "Checkpoint!", "#7ef9ff");
    }
  });
  /* Tür */
  if (S.D && !(S.BS && (S.BS.hp > 0 || S.BS.dead)) && !S.D.moving && !(S.D.hops.length && S.D.hops[0][0] === "near")) {
    if (hit(S.P, { x: S.D.x, y: S.D.y - 28, w: 20, h: 28 })) finish(S);
  }
  /* Kamera */
  if (S.L.chase) {
    /* gleichmäßige Kamerafahrt: Tempo ändert sich weich, statt zwischen Autoscroll und Nachziehen zu springen */
    const want = S.L.chase + Math.max(0, S.P.x + 8 - S.cam - 200) * 0.04;
    S.camV += (want - S.camV) * 0.08;
    S.cam = Math.min(S.W - S.VW, S.cam + S.camV);
  } else S.cam += (clampCam(S, S.P.x + 8 - 170) - S.cam) * 0.15;
  if (S.L.tower)
    S.camY +=
      (Math.max(S.L.tower, Math.min(0, S.P.y + 12 - 130)) - S.camY) * 0.12; /* Turm: Kamera fährt mit nach oben */
}
