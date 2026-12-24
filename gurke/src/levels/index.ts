// Alle Level im neuen Format: zusammensetzen, nummerieren, prüfen
import { WORLD1 } from "./world1.ts";
import { WORLD2 } from "./world2.ts";
import { WORLD3 } from "./world3.ts";
import { WORLD4 } from "./world4.ts";
import { WORLD5 } from "./world5.ts";
import { WORLD6 } from "./world6.ts";
import { WORLD7 } from "./world7.ts";
import { WORLD8 } from "./world8.ts";
import { BONUS } from "./bonus.ts";
import { validateLevel } from "./validate.ts";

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
