// @ts-check
// Speicherstand, Level-Zugriff und Capes
import { LEVELS, BONUS } from "../levels/index.js";
export const ALL = new URLSearchParams(location.search).has("alle");
export const KEY = "gurke-v1";
export let S = load();
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && s.best) return s;
  } catch (e) {}
  return { best: {} };
}
export function save() {
  localStorage.setItem(KEY, JSON.stringify(S));
}
export const levelByN = (n) => (n === 33 ? BONUS : LEVELS[n - 1]);
export const done = (n) => !!S.best[n];
export const unlocked = (n) => ALL || n === 1 || (n === 33 ? done(8) : done(n - 1));
export const total = () => Object.values(S.best).reduce((a, b) => a + b.aura, 0);
/* Capes: Welt w gibt Cape w, sobald Level w-4 geschafft ist. S.cape = getragenes Cape (0 = keins), sonst das neueste. */
export const ownsCape = (w) => w >= 1 && w <= 8 && done(w * 4);
export const capeCount = () => [1, 2, 3, 4, 5, 6, 7, 8].filter(ownsCape).length;
export const wornCape = () => {
  if (S.cape != null) return ownsCape(S.cape) ? S.cape : 0;
  for (let w = 8; w >= 1; w--) if (ownsCape(w)) return w;
  return 0;
};
export const fmt = (n) => (n > 0 ? "+" : "") + n;
export function setS(v) {
  S = v;
}
