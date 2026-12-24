// @ts-check
// Kleine Hilfsfunktionen der Engine: Zufall, Kamera, Kollision, Flammen

export const rnd = (S) => (S.rng = (S.rng * 16807) % 2147483647) / 2147483647;

export const clampCam = (S, c) => Math.max(0, Math.min(S.W - S.VW, c));

export const focusX = (S) => (S.MODE === "car" ? S.C.x : S.P.x + 8);

export const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

export const shrink = (b, m) => ({ x: b.x + m, y: b.y + m, w: b.w - 2 * m, h: b.h - 2 * m });

export const flameState = (S, f) => {
  const t = (S.fr + f.ph) % f.per,
    onT = f.per * f.on;
  return t < onT ? 2 : t > f.per - 22 ? 1 : 0;
};

export const flameBox = (f) =>
  f.dir === "up"
    ? { x: f.x, y: f.y - f.len, w: 16, h: f.len }
    : f.dir === "down"
      ? { x: f.x, y: f.y, w: 16, h: f.len }
      : { x: f.x - f.len, y: f.y - 22, w: f.len, h: 12 };
