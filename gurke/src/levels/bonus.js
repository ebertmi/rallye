// @ts-check
// Bonus-Level: Flammenwerfer
export const BONUS = {
  name: "Flammenwerfer",
  w: 900,
  theme: 8,
  bonus: 1,
  floor: [{ from: 0, to: 900 }],
  door: { x: 870, y: 200 },
  flames: [
    { x: 100, dir: "up", len: 70, per: 96, on: 0.45, ph: 0 },
    { x: 165, dir: "up", len: 70, per: 96, on: 0.45, ph: 32 },
    { x: 230, dir: "up", len: 70, per: 96, on: 0.45, ph: 64 },
    { x: 338, dir: "left", len: 46, per: 80, on: 0.5, ph: 10 },
    { x: 450, dir: "up", len: 80, per: 80, on: 0.5, ph: 0 },
    { x: 500, dir: "up", len: 80, per: 80, on: 0.5, ph: 20 },
    { x: 550, dir: "up", len: 80, per: 80, on: 0.5, ph: 40 },
    { x: 600, dir: "up", len: 80, per: 80, on: 0.5, ph: 60 },
    { x: 720, dir: "left", len: 60, per: 70, on: 0.5, ph: 0 },
    { x: 830, dir: "left", len: 46, per: 60, on: 0.5, ph: 30 },
  ],
  tip: "Achtet auf das Glühen: Kurz bevor es brennt, wird die Düse rot!",
};
