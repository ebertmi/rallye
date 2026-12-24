// Kleine Hilfsfunktionen der Engine: Zufall, Kamera, Kollision, Flammen

export const seededRandom = (game: Game) => (game.rng = (game.rng * 16807) % 2147483647) / 2147483647;

export const clampCam = (game: Game, c: number) => Math.max(0, Math.min(game.levelWidth - game.viewWidth, c));

export const focusX = (game: Game) => (game.mode === "car" ? game.car.x : game.player.x + 8);

export const overlaps = (a: Box, b: Box) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

export const shrink = (b: Box, m: number): Box => ({ x: b.x + m, y: b.y + m, w: b.w - 2 * m, h: b.h - 2 * m });

export const flameState = (game: Game, f: Flame) => {
  const t = (game.frame + f.phase) % f.period,
    onT = f.period * f.onTime;
  return t < onT ? 2 : t > f.period - 22 ? 1 : 0;
};

export const flameBox = (f: Flame): Box =>
  f.dir === "up"
    ? { x: f.x, y: f.y - f.len, w: 16, h: f.len }
    : f.dir === "down"
      ? { x: f.x, y: f.y, w: 16, h: f.len }
      : { x: f.x - f.len, y: f.y - 22, w: f.len, h: 12 };
