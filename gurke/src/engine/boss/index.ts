// Alle Bosse als Tabelle nach Art
import { wurst } from "./wurst.ts";
import { panzer } from "./panzer.ts";
import { lebkuchen } from "./lebkuchen.ts";
import { tomate } from "./tomate.ts";
import { saege } from "./saege.ts";
import { kraehe } from "./kraehe.ts";
import { mixer } from "./mixer.ts";
import { prinzessin } from "./prinzessin.ts";

export const bossTypes: Record<string, BossType> = {
  wurst,
  panzer,
  lebkuchen,
  tomate,
  saege,
  kraehe,
  mixer,
  prinzessin,
};
