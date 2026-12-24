// @ts-check
// Alle Bosse als Tabelle nach Art
import { wurst } from "./wurst.js";
import { panzer } from "./panzer.js";
import { lebkuchen } from "./lebkuchen.js";
import { tomate } from "./tomate.js";
import { saege } from "./saege.js";
import { kraehe } from "./kraehe.js";
import { mixer } from "./mixer.js";
import { prinzessin } from "./prinzessin.js";

/** @type {Record<string, BossType>} */
export const bossTypes = { wurst, panzer, lebkuchen, tomate, saege, kraehe, mixer, prinzessin };
