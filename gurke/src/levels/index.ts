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
import { emitLevelsChanged } from "./hot.ts";

// Nummeriert und prüft die Level (wirft bei Fehlern); verändert die übergebenen Objekte
function prepareLevels(levels: Level[], bonus: Level): void {
  levels.forEach((L, i) => {
    L.n = i + 1;
    L.world = Math.floor(i / 4);
    L.stage = (i % 4) + 1;
    L.id = `${L.world + 1}-${L.stage}`;
    L.theme = L.theme ?? L.world;
    L.isBoss = !!L.boss;
    L.seed = i * 13 + 5;
  });
  bonus.n = 33;
  bonus.id = "★";
  bonus.world = 8;
  bonus.seed = 99;
  [...levels, bonus].forEach(validateLevel);
}

// Aktuelle Welt-Arrays (für HMR: nicht geänderte Welten behalten)
let worlds: Level[][] = [WORLD1, WORLD2, WORLD3, WORLD4, WORLD5, WORLD6, WORLD7, WORLD8];

export const LEVELS = worlds.flat();
export { BONUS };
prepareLevels(LEVELS, BONUS);

// Dev-Server: Welt-Module live annehmen und LEVELS/BONUS an Ort und Stelle erneuern
if (import.meta.hot) {
  import.meta.hot.accept(
    [
      "./world1.ts",
      "./world2.ts",
      "./world3.ts",
      "./world4.ts",
      "./world5.ts",
      "./world6.ts",
      "./world7.ts",
      "./world8.ts",
      "./bonus.ts",
    ],
    (modules) => {
      try {
        const newWorlds = worlds.map((old, i) => {
          const list: Level[] | undefined = modules[i]?.[`WORLD${i + 1}`];
          return (list ?? old).map((L) => ({ ...L }));
        });
        const newBonus: Level = { ...(modules[8]?.BONUS ?? BONUS) };
        const flat = newWorlds.flat();
        prepareLevels(flat, newBonus);
        LEVELS.splice(0, LEVELS.length, ...flat);
        Object.keys(BONUS).forEach((key) => delete (BONUS as any)[key]);
        Object.assign(BONUS, newBonus);
        worlds = newWorlds;
        emitLevelsChanged();
      } catch (error) {
        emitLevelsChanged(error instanceof Error ? error : new Error(String(error)));
      }
    },
  );
}
