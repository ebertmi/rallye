// @ts-check
// Bazooka-Boss: Schuss, Treffer, Hinweis und Zeichnung
import { FLOOR, SPLC, RAINBOW } from "./constants.js";
import { hit } from "./util.js";
import { emit, float, shake, splat } from "./fx.js";
import { BOSS } from "./boss/index.js";

/** @param {Game} S */
export const WIPE = (S) => S.boss && S.boss.kind === "prinzessin";

/* bei Evelyn: Abschminktücher statt Bazooka */
/**
 * @param {Game} S
 * @param {Boss} b
 */
export function bossDown(S, b) {
  b.hp--;
  b.invincibleTimer = 60;
  S.sfx("bosshit");
  shake(S, 8, 18);
  S.flash = 6;
  if (b.hp > 0) float(S, b.x + b.w / 2, b.y - 10, "TREFFER!", "#ffd23f", true);
  if (b.hp <= 0) {
    b.dead = 220; /* völlig übertriebenes K.O.: Schockwellen, Feuerwerk, Konfetti, Riesen-Schrift */
    S.knockout = {
      timer: 0,
      x: b.x + b.w / 2,
      y: b.y + b.h / 2,
      color: SPLC[b.kind] || SPLC.tomate,
      name: BOSS[b.kind].name,
    };
    emit(S, S.knockout.x, S.knockout.y, 70, S.knockout.color.concat(RAINBOW), 6.5, 0.18, 90, 5);
    emit(S, S.knockout.x, S.knockout.y, 50, ["#ffffff", "#ffd23f"], 9, 0.05, 40, 2);
    S.rings.push({ x: S.knockout.x, y: S.knockout.y, radius: 4, maxRadius: 260, color: "#ffffff", lineWidth: 6 });
    shake(S, 14, 40);
    S.flash = 12;
    S.projectiles = [];
    S.wind = 0;
    S.sfx("boom");
    S.sfx("bigsquish");
    splat(S, b.x + b.w / 2, b.y + b.h / 2, SPLC[b.kind] || SPLC.tomate, true);
    S.player.hasBazooka = 0;
    S.rockets = [];
    if (S.ui.arm) S.ui.arm(0);
  } else BOSS[b.kind].hitBy(S, b);
}

/** @param {Game} S */
export function stepBazooka(S) {
  const b = S.boss;
  if (!b || b.hp <= 0) return;
  if (b.hp === 1 && !S.bazooka && !S.player.hasBazooka && !b.bzGiven) {
    b.bzGiven = 1;
    const left = b.x + b.w / 2 > S.viewWidth / 2;
    S.bazooka = { x: left ? 80 : S.viewWidth - 104, y: S.mode === "fly" ? 120 : FLOOR - 16, w: 24, h: 12, timer: 0 };
    S.sfx("pop");
    float(
      S,
      Math.max(S.bazooka.x + 12, 90),
      S.bazooka.y - 14,
      WIPE(S) ? "ABSCHMINKTÜCHER!" : "BAZOOKA!",
      WIPE(S) ? "#ffb8e0" : "#7ef9ff",
      true,
    );
  }
  if (S.bazooka) {
    S.bazooka.timer++;
    /** @type {Box} */
    const pb =
      S.mode === "fly"
        ? { x: S.player.x + 4, y: S.player.y, w: 26, h: 26 }
        : { x: S.player.x - 4, y: S.player.y - 4, w: S.player.w + 8, h: S.player.h + 8 };
    if (
      hit(pb, {
        x: S.bazooka.x,
        y: S.bazooka.y - 6 + Math.sin(S.bazooka.timer * 0.1) * 3,
        w: S.bazooka.w,
        h: S.bazooka.h + 6,
      })
    ) {
      S.bazooka = null;
      S.player.hasBazooka = 3;
      S.sfx("powerup");
      float(
        S,
        S.player.x + 8,
        S.player.y - 10,
        WIPE(S) ? "Tücher!" : "BAZOOKA!",
        WIPE(S) ? "#ffb8e0" : "#7ef9ff",
        true,
      );
      if (S.ui.arm) S.ui.arm(3, WIPE(S) ? "🧻" : undefined);
    }
  }
  if (S.player.hasBazooka && S.keys.F && !S.player.fireLatch && !S.dead) {
    S.player.fireLatch = 1;
    S.player.hasBazooka--;
    if (S.ui.arm) S.ui.arm(S.player.hasBazooka, WIPE(S) ? "🧻" : undefined);
    const f = S.mode === "fly" ? 1 : S.player.facing;
    S.rockets.push({
      x: S.player.x + (S.mode === "fly" ? 30 : f > 0 ? 18 : -10),
      y: S.player.y + (S.mode === "fly" ? 12 : 9),
      vx: f * 2,
      direction: f,
      timer: 0,
      w: WIPE(S),
    });
    if (WIPE(S)) {
      S.sfx("jump");
      float(S, S.player.x + 8, S.player.y - 8, "Abschminken!", "#ffb8e0");
    } else {
      S.sfx("shoot");
      shake(S, 3, 6);
      S.player.vx -= f * 1.5;
    }
  }
  if (!S.keys.F) S.player.fireLatch = 0;
  S.rockets.forEach((r) => {
    r.timer++;
    r.vx = Math.max(-7.5, Math.min(7.5, r.vx + r.direction * 0.35));
    r.x += r.vx;
    if (r.timer % 2 === 0)
      S.particles.push({
        x: r.x - r.direction * 6,
        y: r.y + 2,
        vx: -r.direction * 1.2,
        vy: (Math.random() - 0.5) * 0.6,
        gravity: 0,
        life: 16,
        maxLife: 16,
        color: r.w ? (Math.random() < 0.5 ? "#ffffff" : "#ffb8e0") : Math.random() < 0.5 ? "#ff9a3c" : "#ffd23f",
        size: r.w ? 2 : 3,
      });
    if (!b.dead && b.hp > 0 && hit({ x: r.x - 6, y: r.y - 3, w: 14, h: 8 }, { x: b.x, y: b.y, w: b.w, h: b.h })) {
      r.timer = 999;
      emit(S, r.x, r.y, 30, r.w ? ["#ffffff", "#ffb8e0", "#ff4f9a"] : ["#ff4f2a", "#ffd23f", "#ffffff"], 4, 0.1, 34, 4);
      if (r.w) float(S, b.x + b.w / 2, b.y - 24, "Mein Make-up!!", "#ffb8e0", true);
      if (!b.invincibleTimer) bossDown(S, b);
      else S.sfx("stomp");
    }
  });
  S.rockets = S.rockets.filter((r) => r.timer < 200 && r.x > -30 && r.x < S.viewWidth + 30);
  if (S.player.hasBazooka === 0 && !S.bazooka && !S.rockets.length && b.hp === 1 && b.bzGiven === 1 && !S.dead) {
    b.bzGiven = 2;
    b.bzWait = 360;
  }
  if (b.bzGiven === 2 && --b.bzWait <= 0) b.bzGiven = 0; /* alle Schüsse daneben: nach 6 s kommt eine neue */
}

/** @param {Game} S */
export function drawBazHint(S) {
  if (!S.player || !S.player.hasBazooka || S.dead || (S.boss && S.boss.hp <= 0)) return;
  const t = WIPE(S)
    ? S.isTouch
      ? "🧻 tippen oder aufs Bild tippen = Tuch werfen"
      : "TUCH WERFEN: Taste F, ↓ oder Klick ins Bild" + "  (" + S.player.hasBazooka + "×)"
    : S.isTouch
      ? "💥 tippen oder aufs Bild tippen = FEUER"
      : "FEUER: Taste F, ↓ oder Klick ins Bild" + "  (" + S.player.hasBazooka + "×)";
  S.ctx.font = "bold 10px Nunito, sans-serif";
  const w = S.ctx.measureText(t).width + 14;
  S.ctx.globalAlpha = 0.75 + Math.sin(S.frame * 0.2) * 0.25;
  S.ctx.fillStyle = "rgba(26,11,46,.85)";
  S.ctx.fillRect(S.viewWidth / 2 - w / 2, 214, w, 16);
  S.ctx.strokeStyle = "#7ef9ff";
  S.ctx.lineWidth = 1;
  S.ctx.strokeRect(S.viewWidth / 2 - w / 2 + 0.5, 214.5, w - 1, 15);
  S.ctx.fillStyle = "#7ef9ff";
  S.ctx.textAlign = "center";
  S.ctx.fillText(t, S.viewWidth / 2, 226);
  S.ctx.textAlign = "left";
  S.ctx.globalAlpha = 1;
}

/** @param {Game} S */
export function drawBazooka(S) {
  const tube = (x, y, f) => {
    S.ctx.fillStyle = "#3f6b2a";
    S.ctx.fillRect(x, y, 22 * f, 7);
    S.ctx.fillStyle = "#ffd23f";
    S.ctx.fillRect(x + (f > 0 ? 18 : -22), y - 1, 4, 9);
    S.ctx.fillStyle = "#1a0b2e";
    S.ctx.fillRect(x + (f > 0 ? 6 : -10), y + 7, 4, 4);
  };
  const pack = (x, y) => {
    S.ctx.fillStyle = "#ff8ac8";
    S.ctx.fillRect(x, y, 18, 10);
    S.ctx.fillStyle = "#ffffff";
    S.ctx.fillRect(x + 5, y - 3, 8, 5);
    S.ctx.fillRect(x + 2, y + 3, 14, 2);
  };
  const w = WIPE(S);
  if (S.bazooka) {
    const y = S.bazooka.y + Math.sin(S.bazooka.timer * 0.1) * 3;
    S.ctx.save();
    S.ctx.globalAlpha = 0.35 + 0.25 * Math.sin(S.bazooka.timer * 0.2);
    S.ctx.fillStyle = w ? "#ffb8e0" : "#7ef9ff";
    S.ctx.beginPath();
    S.ctx.ellipse(S.bazooka.x + 12, y + 4, 20, 12, 0, 0, 7);
    S.ctx.fill();
    S.ctx.restore();
    if (w) pack(S.bazooka.x + 3, y - 1);
    else tube(S.bazooka.x, y, 1);
  }
  if (S.player.hasBazooka && !S.dead) {
    const f = S.mode === "fly" ? 1 : S.player.facing;
    if (w) pack(S.player.x + (f > 0 ? 12 : -6), S.player.y + 10);
    else
      tube(
        S.mode === "fly" ? S.player.x + 14 : S.player.x + 8 - f * 4,
        S.mode === "fly" ? S.player.y + 9 : S.player.y + 8,
        f,
      );
  }
  S.rockets.forEach((r) => {
    if (r.w) {
      S.ctx.save();
      S.ctx.translate(r.x, r.y + 2);
      S.ctx.rotate(r.timer * 0.35);
      S.ctx.fillStyle = "#ffffff";
      S.ctx.fillRect(-6, -6, 12, 12);
      S.ctx.fillStyle = "#ffb8e0";
      S.ctx.fillRect(-6, -6, 12, 2);
      S.ctx.fillRect(-2, -1, 4, 4);
      S.ctx.restore();
      return;
    }
    S.ctx.fillStyle = "#cfd6e6";
    S.ctx.fillRect(r.x - 6, r.y, 12, 5);
    S.ctx.fillStyle = "#ff4f2a";
    S.ctx.fillRect(r.x + (r.direction > 0 ? 6 : -9), r.y - 1, 3, 7);
  });
}
