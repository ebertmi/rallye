// @ts-check
// Kleine Hilfsfunktionen der Engine: Zufall, Kamera, Kollision, Flammen

/** @param {Game} S */
export const rnd = (S) => (S.rng = (S.rng * 16807) % 2147483647) / 2147483647;

/**
 * @param {Game} S
 * @param {number} c
 */
export const clampCam = (S, c) => Math.max(0, Math.min(S.levelWidth - S.viewWidth, c));

/** @param {Game} S */
export const focusX = (S) => (S.mode === "car" ? S.car.x : S.player.x + 8);

/**
 * @param {Box} a
 * @param {Box} b
 */
export const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

/**
 * @param {Box} b
 * @param {number} m
 * @returns {Box}
 */
export const shrink = (b, m) => ({ x: b.x + m, y: b.y + m, w: b.w - 2 * m, h: b.h - 2 * m });

/**
 * @param {Game} S
 * @param {Flame} f
 */
export const flameState = (S, f) => {
  const t = (S.frame + f.phase) % f.period,
    onT = f.period * f.onTime;
  return t < onT ? 2 : t > f.period - 22 ? 1 : 0;
};

/**
 * @param {Flame} f
 * @returns {Box}
 */
export const flameBox = (f) =>
  f.dir === "up"
    ? { x: f.x, y: f.y - f.len, w: 16, h: f.len }
    : f.dir === "down"
      ? { x: f.x, y: f.y, w: 16, h: f.len }
      : { x: f.x - f.len, y: f.y - 22, w: f.len, h: 12 };
