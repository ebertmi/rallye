// @ts-check
// Welten-Liste und Aura-Formeln
export const WORLDS = [
  { name: "Gemüsegarten", icon: "🥕" },
  { name: "Obstwiese", icon: "🍎" },
  { name: "Neon-Straße", icon: "🏎️" },
  { name: "Hafen", icon: "⚓" },
  { name: "Wüste", icon: "🌵" },
  { name: "Wolkenland", icon: "☁️" },
  { name: "Fabrik", icon: "⚙️" },
  { name: "Dorf & Landstraße", icon: "🏡" },
];
/* Aura: jedes Level gibt mehr. Ohne Tod gibt es den Boost (1,5 bis 4), mit jedem Tod wird abgezogen, höchstens bis -10. */
export function auraBase(L) {
  return L.bonus ? 250 : L.n * 10;
}
export function auraBoost(L) {
  return L.bonus ? 3 : Math.min(4, Math.round((1.5 + ((L.n - 1) * 2.5) / 31) * 2) / 2);
}
export function auraPenalty(L) {
  return Math.ceil(auraBase(L) / 4);
}
export function auraFor(L, deaths) {
  return deaths === 0 ? Math.round(auraBase(L) * auraBoost(L)) : Math.max(-10, auraBase(L) - deaths * auraPenalty(L));
}
