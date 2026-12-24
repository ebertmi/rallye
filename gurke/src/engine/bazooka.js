// @ts-check
// Bazooka-Boss: Schuss, Treffer, Hinweis und Zeichnung
import { FLOOR, SPLC, RAINBOW } from "./constants.js";
import { hit } from "./util.js";
import { emit, float, shake, splat } from "./fx.js";
import { BOSS } from "./boss/index.js";

/** @param {Game} S */
export const WIPE = (S) => S.BS && S.BS.kind === "prinzessin";

/* bei Evelyn: Abschminktücher statt Bazooka */
/**
 * @param {Game} S
 * @param {Boss} b
 */
export function bossDown(S, b) {
  b.hp--;
  b.inv = 60;
  S.sfx("bosshit");
  shake(S, 8, 18);
  S.flash = 6;
  if (b.hp > 0) float(S, b.x + b.w / 2, b.y - 10, "TREFFER!", "#ffd23f", true);
  if (b.hp <= 0) {
    b.dead = 220; /* völlig übertriebenes K.O.: Schockwellen, Feuerwerk, Konfetti, Riesen-Schrift */
    S.KO = { t: 0, x: b.x + b.w / 2, y: b.y + b.h / 2, c: SPLC[b.kind] || SPLC.tomate, name: BOSS[b.kind].name };
    emit(S, S.KO.x, S.KO.y, 70, S.KO.c.concat(RAINBOW), 6.5, 0.18, 90, 5);
    emit(S, S.KO.x, S.KO.y, 50, ["#ffffff", "#ffd23f"], 9, 0.05, 40, 2);
    S.RING.push({ x: S.KO.x, y: S.KO.y, r: 4, max: 260, c: "#ffffff", w: 6 });
    shake(S, 14, 40);
    S.flash = 12;
    S.PR = [];
    S.wind = 0;
    S.sfx("boom");
    S.sfx("bigsquish");
    splat(S, b.x + b.w / 2, b.y + b.h / 2, SPLC[b.kind] || SPLC.tomate, true);
    S.P.baz = 0;
    S.ROCK = [];
    if (S.ui.arm) S.ui.arm(0);
  } else BOSS[b.kind].hitBy(S, b);
}

/** @param {Game} S */
export function stepBazooka(S) {
  const b = S.BS;
  if (!b || b.hp <= 0) return;
  if (b.hp === 1 && !S.BZ && !S.P.baz && !b.bzGiven) {
    b.bzGiven = 1;
    const left = b.x + b.w / 2 > S.VW / 2;
    S.BZ = { x: left ? 80 : S.VW - 104, y: S.MODE === "fly" ? 120 : FLOOR - 16, w: 24, h: 12, t: 0 };
    S.sfx("pop");
    float(
      S,
      Math.max(S.BZ.x + 12, 90),
      S.BZ.y - 14,
      WIPE(S) ? "ABSCHMINKTÜCHER!" : "BAZOOKA!",
      WIPE(S) ? "#ffb8e0" : "#7ef9ff",
      true,
    );
  }
  if (S.BZ) {
    S.BZ.t++;
    /** @type {Box} */
    const pb =
      S.MODE === "fly"
        ? { x: S.P.x + 4, y: S.P.y, w: 26, h: 26 }
        : { x: S.P.x - 4, y: S.P.y - 4, w: S.P.w + 8, h: S.P.h + 8 };
    if (hit(pb, { x: S.BZ.x, y: S.BZ.y - 6 + Math.sin(S.BZ.t * 0.1) * 3, w: S.BZ.w, h: S.BZ.h + 6 })) {
      S.BZ = null;
      S.P.baz = 3;
      S.sfx("powerup");
      float(S, S.P.x + 8, S.P.y - 10, WIPE(S) ? "Tücher!" : "BAZOOKA!", WIPE(S) ? "#ffb8e0" : "#7ef9ff", true);
      if (S.ui.arm) S.ui.arm(3, WIPE(S) ? "🧻" : undefined);
    }
  }
  if (S.P.baz && S.keys.F && !S.P.fl && !S.dead) {
    S.P.fl = 1;
    S.P.baz--;
    if (S.ui.arm) S.ui.arm(S.P.baz, WIPE(S) ? "🧻" : undefined);
    const f = S.MODE === "fly" ? 1 : S.P.face;
    S.ROCK.push({
      x: S.P.x + (S.MODE === "fly" ? 30 : f > 0 ? 18 : -10),
      y: S.P.y + (S.MODE === "fly" ? 12 : 9),
      vx: f * 2,
      f,
      t: 0,
      w: WIPE(S),
    });
    if (WIPE(S)) {
      S.sfx("jump");
      float(S, S.P.x + 8, S.P.y - 8, "Abschminken!", "#ffb8e0");
    } else {
      S.sfx("shoot");
      shake(S, 3, 6);
      S.P.vx -= f * 1.5;
    }
  }
  if (!S.keys.F) S.P.fl = 0;
  S.ROCK.forEach((r) => {
    r.t++;
    r.vx = Math.max(-7.5, Math.min(7.5, r.vx + r.f * 0.35));
    r.x += r.vx;
    if (r.t % 2 === 0)
      S.PT.push({
        x: r.x - r.f * 6,
        y: r.y + 2,
        vx: -r.f * 1.2,
        vy: (Math.random() - 0.5) * 0.6,
        g: 0,
        life: 16,
        max: 16,
        c: r.w ? (Math.random() < 0.5 ? "#ffffff" : "#ffb8e0") : Math.random() < 0.5 ? "#ff9a3c" : "#ffd23f",
        s: r.w ? 2 : 3,
      });
    if (!b.dead && b.hp > 0 && hit({ x: r.x - 6, y: r.y - 3, w: 14, h: 8 }, { x: b.x, y: b.y, w: b.w, h: b.h })) {
      r.t = 999;
      emit(S, r.x, r.y, 30, r.w ? ["#ffffff", "#ffb8e0", "#ff4f9a"] : ["#ff4f2a", "#ffd23f", "#ffffff"], 4, 0.1, 34, 4);
      if (r.w) float(S, b.x + b.w / 2, b.y - 24, "Mein Make-up!!", "#ffb8e0", true);
      if (!b.inv) bossDown(S, b);
      else S.sfx("stomp");
    }
  });
  S.ROCK = S.ROCK.filter((r) => r.t < 200 && r.x > -30 && r.x < S.VW + 30);
  if (S.P.baz === 0 && !S.BZ && !S.ROCK.length && b.hp === 1 && b.bzGiven === 1 && !S.dead) {
    b.bzGiven = 2;
    b.bzWait = 360;
  }
  if (b.bzGiven === 2 && --b.bzWait <= 0) b.bzGiven = 0; /* alle Schüsse daneben: nach 6 s kommt eine neue */
}

/** @param {Game} S */
export function drawBazHint(S) {
  if (!S.P || !S.P.baz || S.dead || (S.BS && S.BS.hp <= 0)) return;
  const t = WIPE(S)
    ? S.TOUCH
      ? "🧻 tippen oder aufs Bild tippen = Tuch werfen"
      : "TUCH WERFEN: Taste F, ↓ oder Klick ins Bild" + "  (" + S.P.baz + "×)"
    : S.TOUCH
      ? "💥 tippen oder aufs Bild tippen = FEUER"
      : "FEUER: Taste F, ↓ oder Klick ins Bild" + "  (" + S.P.baz + "×)";
  S.cx.font = "bold 10px Nunito, sans-serif";
  const w = S.cx.measureText(t).width + 14;
  S.cx.globalAlpha = 0.75 + Math.sin(S.fr * 0.2) * 0.25;
  S.cx.fillStyle = "rgba(26,11,46,.85)";
  S.cx.fillRect(S.VW / 2 - w / 2, 214, w, 16);
  S.cx.strokeStyle = "#7ef9ff";
  S.cx.lineWidth = 1;
  S.cx.strokeRect(S.VW / 2 - w / 2 + 0.5, 214.5, w - 1, 15);
  S.cx.fillStyle = "#7ef9ff";
  S.cx.textAlign = "center";
  S.cx.fillText(t, S.VW / 2, 226);
  S.cx.textAlign = "left";
  S.cx.globalAlpha = 1;
}

/** @param {Game} S */
export function drawBazooka(S) {
  const tube = (x, y, f) => {
    S.cx.fillStyle = "#3f6b2a";
    S.cx.fillRect(x, y, 22 * f, 7);
    S.cx.fillStyle = "#ffd23f";
    S.cx.fillRect(x + (f > 0 ? 18 : -22), y - 1, 4, 9);
    S.cx.fillStyle = "#1a0b2e";
    S.cx.fillRect(x + (f > 0 ? 6 : -10), y + 7, 4, 4);
  };
  const pack = (x, y) => {
    S.cx.fillStyle = "#ff8ac8";
    S.cx.fillRect(x, y, 18, 10);
    S.cx.fillStyle = "#ffffff";
    S.cx.fillRect(x + 5, y - 3, 8, 5);
    S.cx.fillRect(x + 2, y + 3, 14, 2);
  };
  const w = WIPE(S);
  if (S.BZ) {
    const y = S.BZ.y + Math.sin(S.BZ.t * 0.1) * 3;
    S.cx.save();
    S.cx.globalAlpha = 0.35 + 0.25 * Math.sin(S.BZ.t * 0.2);
    S.cx.fillStyle = w ? "#ffb8e0" : "#7ef9ff";
    S.cx.beginPath();
    S.cx.ellipse(S.BZ.x + 12, y + 4, 20, 12, 0, 0, 7);
    S.cx.fill();
    S.cx.restore();
    if (w) pack(S.BZ.x + 3, y - 1);
    else tube(S.BZ.x, y, 1);
  }
  if (S.P.baz && !S.dead) {
    const f = S.MODE === "fly" ? 1 : S.P.face;
    if (w) pack(S.P.x + (f > 0 ? 12 : -6), S.P.y + 10);
    else tube(S.MODE === "fly" ? S.P.x + 14 : S.P.x + 8 - f * 4, S.MODE === "fly" ? S.P.y + 9 : S.P.y + 8, f);
  }
  S.ROCK.forEach((r) => {
    if (r.w) {
      S.cx.save();
      S.cx.translate(r.x, r.y + 2);
      S.cx.rotate(r.t * 0.35);
      S.cx.fillStyle = "#ffffff";
      S.cx.fillRect(-6, -6, 12, 12);
      S.cx.fillStyle = "#ffb8e0";
      S.cx.fillRect(-6, -6, 12, 2);
      S.cx.fillRect(-2, -1, 4, 4);
      S.cx.restore();
      return;
    }
    S.cx.fillStyle = "#cfd6e6";
    S.cx.fillRect(r.x - 6, r.y, 12, 5);
    S.cx.fillStyle = "#ff4f2a";
    S.cx.fillRect(r.x + (r.f > 0 ? 6 : -9), r.y - 1, 3, 7);
  });
}
