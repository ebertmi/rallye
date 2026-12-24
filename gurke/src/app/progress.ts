// Speicherstand, Level-Zugriff und Capes
import { LEVELS, BONUS } from "../levels/index.ts";
export const unlockAll = new URLSearchParams(location.search).has("alle");
export const storageKey = "gurke-v1";
export let saveData = loadSave();
function loadSave(): { best: Record<number, { aura: number; deaths: number }>; cape?: number } {
  try {
    const s = JSON.parse(localStorage.getItem(storageKey));
    if (s && s.best) return s;
  } catch (e) {}
  return { best: {} };
}
export function save() {
  localStorage.setItem(storageKey, JSON.stringify(saveData));
}
export const levelByN = (n) => (n === 33 ? BONUS : LEVELS[n - 1]);
export const done = (n) => !!saveData.best[n];
export const unlocked = (n) => unlockAll || n === 1 || (n === 33 ? done(8) : done(n - 1));
export const total = (): number => Object.values(saveData.best).reduce((a, b) => a + b.aura, 0);
/* Capes: Welt w gibt Cape w, sobald Level w-4 geschafft ist. saveData.cape = getragenes Cape (0 = keins), sonst das neueste. */
export const ownsCape = (w) => w >= 1 && w <= 8 && done(w * 4);
export const capeCount = () => [1, 2, 3, 4, 5, 6, 7, 8].filter(ownsCape).length;
export const wornCape = () => {
  if (saveData.cape != null) return ownsCape(saveData.cape) ? saveData.cape : 0;
  for (let w = 8; w >= 1; w--) if (ownsCape(w)) return w;
  return 0;
};
export const formatSigned = (n) => (n > 0 ? "+" : "") + n;
export function setSaveData(v) {
  saveData = v;
}
