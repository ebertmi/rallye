// @ts-check
// Kleine Hilfsfunktionen der Engine: Zufall, Kamera, Kollision, Flammen

/** @param {Game} game */
export const seededRandom = (game) => (game.rng = (game.rng * 16807) % 2147483647) / 2147483647;

/**
 * @param {Game} game
 * @param {number} c
 */
export const clampCam = (game, c) => Math.max(0, Math.min(game.levelWidth - game.viewWidth, c));

/** @param {Game} game */
export const focusX = (game) => (game.mode === "car" ? game.car.x : game.player.x + 8);

/**
 * @param {Box} a
 * @param {Box} b
 */
export const overlaps = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

/**
 * @param {Box} b
 * @param {number} m
 * @returns {Box}
 */
export const shrink = (b, m) => ({ x: b.x + m, y: b.y + m, w: b.w - 2 * m, h: b.h - 2 * m });

/**
 * @param {Game} game
 * @param {Flame} f
 */
export const flameState = (game, f) => {
  const t = (game.frame + f.phase) % f.period,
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
