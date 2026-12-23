// Konstanten der Engine: Bildhöhe, Boden, Physik, Todeswörter und Farben
export const VH = 240,
  FLOOR = 200,
  EASE = 0.9; /* EASE: globaler Leichtigkeits-Faktor (alle Level ca. 10 % leichter) */
export const DEATH_WORDS = [
  "Autsch!",
  "Upsi!",
  "Nochmal!",
  "Fies, oder?",
  "Gaaanz knapp!",
  "Gurkensalat!",
  "Mist!",
  "Nicht aufgeben!",
  "Haha!",
  "So nah!",
];
export const SPD = 2.4;
export const JV = -8.2;
export const RAINBOW = ["#ff4f9a", "#ffd23f", "#7ef9ff", "#7fd66b", "#ff4f2a", "#b46cff", "#ffffff"];
export const SPLC = {
  tomatino: ["#e8323c", "#ff8a8a", "#3fae4f", "#ffffff"],
  zwiebel: ["#f2e6ff", "#c77dff", "#ffffff", "#9b5de5"],
  knoblauch: ["#fff8e7", "#e8dcc0", "#ffffff", "#c9b98f"],
  biene: ["#ffd23f", "#1a0b2e"],
  wurst: ["#c0392b", "#f4a261", "#ffd23f"],
  panzer: ["#3a3a3a", "#6b7f3a", "#ffd23f", "#ff4f2a"],
  lebkuchen: ["#b5651d", "#8a4a14", "#ffffff", "#ff4f9a"],
  tomate: ["#e8323c", "#ff8a8a", "#2e8b3d", "#ffd23f"],
  saege: ["#cfd6e6", "#6b6f80", "#ff9f1c", "#1a0b2e"],
  kraehe: ["#2a1a40", "#1a0b2e", "#ffd23f"],
  mixer: ["#ff4f9a", "#7ef9ff", "#ffd23f", "#3fae4f"],
  koch: ["#e8323c", "#ffffff", "#ffd23f", "#8a5a3a"],
  prinzessin: ["#ff4f9a", "#6b3e1f", "#ffd23f", "#ffffff", "#b46cff"],
};
