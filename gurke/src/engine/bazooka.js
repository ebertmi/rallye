// @ts-check
// Bazooka-Boss: Schuss, Treffer, Hinweis und Zeichnung
import { floorY, splatColors, rainbowColors } from "./constants.js";
import { overlaps } from "./util.js";
import { emit, float, shake, splat } from "./fx.js";
import { bossTypes } from "./boss/index.js";

/** @param {Game} game */
export const isWipeBoss = (game) => game.boss && game.boss.kind === "prinzessin";

/* bei Evelyn: Abschminktücher statt Bazooka */
/**
 * @param {Game} game
 * @param {Boss} boss
 */
export function bossDown(game, boss) {
  boss.hp--;
  boss.invincibleTimer = 60;
  game.sfx("bosshit");
  shake(game, 8, 18);
  game.flash = 6;
  if (boss.hp > 0) float(game, boss.x + boss.w / 2, boss.y - 10, "TREFFER!", "#ffd23f", true);
  if (boss.hp <= 0) {
    boss.dead = 220; /* völlig übertriebenes K.O.: Schockwellen, Feuerwerk, Konfetti, Riesen-Schrift */
    game.knockout = {
      timer: 0,
      x: boss.x + boss.w / 2,
      y: boss.y + boss.h / 2,
      color: splatColors[boss.kind] || splatColors.tomate,
      name: bossTypes[boss.kind].name,
    };
    emit(game, game.knockout.x, game.knockout.y, 70, game.knockout.color.concat(rainbowColors), 6.5, 0.18, 90, 5);
    emit(game, game.knockout.x, game.knockout.y, 50, ["#ffffff", "#ffd23f"], 9, 0.05, 40, 2);
    game.rings.push({
      x: game.knockout.x,
      y: game.knockout.y,
      radius: 4,
      maxRadius: 260,
      color: "#ffffff",
      lineWidth: 6,
    });
    shake(game, 14, 40);
    game.flash = 12;
    game.projectiles = [];
    game.wind = 0;
    game.sfx("boom");
    game.sfx("bigsquish");
    splat(game, boss.x + boss.w / 2, boss.y + boss.h / 2, splatColors[boss.kind] || splatColors.tomate, true);
    game.player.hasBazooka = 0;
    game.rockets = [];
    if (game.ui.arm) game.ui.arm(0);
  } else bossTypes[boss.kind].hitBy(game, boss);
}

/** @param {Game} game */
export function stepBazooka(game) {
  const b = game.boss;
  if (!b || b.hp <= 0) return;
  if (b.hp === 1 && !game.bazooka && !game.player.hasBazooka && !b.bzGiven) {
    b.bzGiven = 1;
    const left = b.x + b.w / 2 > game.viewWidth / 2;
    game.bazooka = {
      x: left ? 80 : game.viewWidth - 104,
      y: game.mode === "fly" ? 120 : floorY - 16,
      w: 24,
      h: 12,
      timer: 0,
    };
    game.sfx("pop");
    float(
      game,
      Math.max(game.bazooka.x + 12, 90),
      game.bazooka.y - 14,
      isWipeBoss(game) ? "ABSCHMINKTÜCHER!" : "BAZOOKA!",
      isWipeBoss(game) ? "#ffb8e0" : "#7ef9ff",
      true,
    );
  }
  if (game.bazooka) {
    game.bazooka.timer++;
    /** @type {Box} */
    const pb =
      game.mode === "fly"
        ? { x: game.player.x + 4, y: game.player.y, w: 26, h: 26 }
        : { x: game.player.x - 4, y: game.player.y - 4, w: game.player.w + 8, h: game.player.h + 8 };
    if (
      overlaps(pb, {
        x: game.bazooka.x,
        y: game.bazooka.y - 6 + Math.sin(game.bazooka.timer * 0.1) * 3,
        w: game.bazooka.w,
        h: game.bazooka.h + 6,
      })
    ) {
      game.bazooka = null;
      game.player.hasBazooka = 3;
      game.sfx("powerup");
      float(
        game,
        game.player.x + 8,
        game.player.y - 10,
        isWipeBoss(game) ? "Tücher!" : "BAZOOKA!",
        isWipeBoss(game) ? "#ffb8e0" : "#7ef9ff",
        true,
      );
      if (game.ui.arm) game.ui.arm(3, isWipeBoss(game) ? "🧻" : undefined);
    }
  }
  if (game.player.hasBazooka && game.keys.F && !game.player.fireLatch && !game.dead) {
    game.player.fireLatch = 1;
    game.player.hasBazooka--;
    if (game.ui.arm) game.ui.arm(game.player.hasBazooka, isWipeBoss(game) ? "🧻" : undefined);
    const f = game.mode === "fly" ? 1 : game.player.facing;
    game.rockets.push({
      x: game.player.x + (game.mode === "fly" ? 30 : f > 0 ? 18 : -10),
      y: game.player.y + (game.mode === "fly" ? 12 : 9),
      vx: f * 2,
      direction: f,
      timer: 0,
      w: isWipeBoss(game),
    });
    if (isWipeBoss(game)) {
      game.sfx("jump");
      float(game, game.player.x + 8, game.player.y - 8, "Abschminken!", "#ffb8e0");
    } else {
      game.sfx("shoot");
      shake(game, 3, 6);
      game.player.vx -= f * 1.5;
    }
  }
  if (!game.keys.F) game.player.fireLatch = 0;
  game.rockets.forEach((r) => {
    r.timer++;
    r.vx = Math.max(-7.5, Math.min(7.5, r.vx + r.direction * 0.35));
    r.x += r.vx;
    if (r.timer % 2 === 0)
      game.particles.push({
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
    if (!b.dead && b.hp > 0 && overlaps({ x: r.x - 6, y: r.y - 3, w: 14, h: 8 }, { x: b.x, y: b.y, w: b.w, h: b.h })) {
      r.timer = 999;
      emit(
        game,
        r.x,
        r.y,
        30,
        r.w ? ["#ffffff", "#ffb8e0", "#ff4f9a"] : ["#ff4f2a", "#ffd23f", "#ffffff"],
        4,
        0.1,
        34,
        4,
      );
      if (r.w) float(game, b.x + b.w / 2, b.y - 24, "Mein Make-up!!", "#ffb8e0", true);
      if (!b.invincibleTimer) bossDown(game, b);
      else game.sfx("stomp");
    }
  });
  game.rockets = game.rockets.filter((r) => r.timer < 200 && r.x > -30 && r.x < game.viewWidth + 30);
  if (
    game.player.hasBazooka === 0 &&
    !game.bazooka &&
    !game.rockets.length &&
    b.hp === 1 &&
    b.bzGiven === 1 &&
    !game.dead
  ) {
    b.bzGiven = 2;
    b.bzWait = 360;
  }
  if (b.bzGiven === 2 && --b.bzWait <= 0) b.bzGiven = 0; /* alle Schüsse daneben: nach 6 s kommt eine neue */
}

/** @param {Game} game */
export function drawBazHint(game) {
  if (!game.player || !game.player.hasBazooka || game.dead || (game.boss && game.boss.hp <= 0)) return;
  const t = isWipeBoss(game)
    ? game.isTouch
      ? "🧻 tippen oder aufs Bild tippen = Tuch werfen"
      : "TUCH WERFEN: Taste F, ↓ oder Klick ins Bild" + "  (" + game.player.hasBazooka + "×)"
    : game.isTouch
      ? "💥 tippen oder aufs Bild tippen = FEUER"
      : "FEUER: Taste F, ↓ oder Klick ins Bild" + "  (" + game.player.hasBazooka + "×)";
  game.ctx.font = "bold 10px Nunito, sans-serif";
  const w = game.ctx.measureText(t).width + 14;
  game.ctx.globalAlpha = 0.75 + Math.sin(game.frame * 0.2) * 0.25;
  game.ctx.fillStyle = "rgba(26,11,46,.85)";
  game.ctx.fillRect(game.viewWidth / 2 - w / 2, 214, w, 16);
  game.ctx.strokeStyle = "#7ef9ff";
  game.ctx.lineWidth = 1;
  game.ctx.strokeRect(game.viewWidth / 2 - w / 2 + 0.5, 214.5, w - 1, 15);
  game.ctx.fillStyle = "#7ef9ff";
  game.ctx.textAlign = "center";
  game.ctx.fillText(t, game.viewWidth / 2, 226);
  game.ctx.textAlign = "left";
  game.ctx.globalAlpha = 1;
}

/** @param {Game} game */
export function drawBazooka(game) {
  const tube = (x, y, f) => {
    game.ctx.fillStyle = "#3f6b2a";
    game.ctx.fillRect(x, y, 22 * f, 7);
    game.ctx.fillStyle = "#ffd23f";
    game.ctx.fillRect(x + (f > 0 ? 18 : -22), y - 1, 4, 9);
    game.ctx.fillStyle = "#1a0b2e";
    game.ctx.fillRect(x + (f > 0 ? 6 : -10), y + 7, 4, 4);
  };
  const pack = (x, y) => {
    game.ctx.fillStyle = "#ff8ac8";
    game.ctx.fillRect(x, y, 18, 10);
    game.ctx.fillStyle = "#ffffff";
    game.ctx.fillRect(x + 5, y - 3, 8, 5);
    game.ctx.fillRect(x + 2, y + 3, 14, 2);
  };
  const w = isWipeBoss(game);
  if (game.bazooka) {
    const y = game.bazooka.y + Math.sin(game.bazooka.timer * 0.1) * 3;
    game.ctx.save();
    game.ctx.globalAlpha = 0.35 + 0.25 * Math.sin(game.bazooka.timer * 0.2);
    game.ctx.fillStyle = w ? "#ffb8e0" : "#7ef9ff";
    game.ctx.beginPath();
    game.ctx.ellipse(game.bazooka.x + 12, y + 4, 20, 12, 0, 0, 7);
    game.ctx.fill();
    game.ctx.restore();
    if (w) pack(game.bazooka.x + 3, y - 1);
    else tube(game.bazooka.x, y, 1);
  }
  if (game.player.hasBazooka && !game.dead) {
    const f = game.mode === "fly" ? 1 : game.player.facing;
    if (w) pack(game.player.x + (f > 0 ? 12 : -6), game.player.y + 10);
    else
      tube(
        game.mode === "fly" ? game.player.x + 14 : game.player.x + 8 - f * 4,
        game.mode === "fly" ? game.player.y + 9 : game.player.y + 8,
        f,
      );
  }
  game.rockets.forEach((r) => {
    if (r.w) {
      game.ctx.save();
      game.ctx.translate(r.x, r.y + 2);
      game.ctx.rotate(r.timer * 0.35);
      game.ctx.fillStyle = "#ffffff";
      game.ctx.fillRect(-6, -6, 12, 12);
      game.ctx.fillStyle = "#ffb8e0";
      game.ctx.fillRect(-6, -6, 12, 2);
      game.ctx.fillRect(-2, -1, 4, 4);
      game.ctx.restore();
      return;
    }
    game.ctx.fillStyle = "#cfd6e6";
    game.ctx.fillRect(r.x - 6, r.y, 12, 5);
    game.ctx.fillStyle = "#ff4f2a";
    game.ctx.fillRect(r.x + (r.direction > 0 ? 6 : -9), r.y - 1, 3, 7);
  });
}
