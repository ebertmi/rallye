// @ts-check
// Alle Level im neuen Format: zusammensetzen, nummerieren, prüfen
import { WORLD1 } from "./world1.js";
import { WORLD2 } from "./world2.js";
import { WORLD3 } from "./world3.js";
import { WORLD4 } from "./world4.js";
import { WORLD5 } from "./world5.js";
import { WORLD6 } from "./world6.js";
import { WORLD7 } from "./world7.js";
import { WORLD8 } from "./world8.js";
import { BONUS } from "./bonus.js";
import { validateLevel } from "./validate.js";

export const LEVELS = [...WORLD1, ...WORLD2, ...WORLD3, ...WORLD4, ...WORLD5, ...WORLD6, ...WORLD7, ...WORLD8];
export { BONUS };
LEVELS.forEach((L, i) => {
  L.n = i + 1;
  L.world = Math.floor(i / 4);
  L.stage = (i % 4) + 1;
  L.id = `${L.world + 1}-${L.stage}`;
  L.theme = L.theme ?? L.world;
  L.isBoss = !!L.boss;
  L.seed = i * 13 + 5;
});
BONUS.n = 33;
BONUS.id = "★";
BONUS.world = 8;
BONUS.seed = 99;
[...LEVELS, BONUS].forEach(validateLevel);
