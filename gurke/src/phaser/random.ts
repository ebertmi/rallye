// Eigener Zufall für alles, was Phaser für uns tut (Objekte anlegen, abgleichen, rendern).
// Phaser würfelt z. B. für jedes TileSprite eine UUID mit Math.random. Das darf die Reihenfolge der
// Math.random-Aufrufe der Spiellogik nicht verschieben (sie ist Teil des Verhaltens, Golden-Test).

let state = 1;
const phaserRandom = () => {
  state = (state * 16807) % 2147483647; /* eigener Generator: Werte verschieden, damit UUIDs eindeutig bleiben */
  return state / 2147483647;
};

let outerRandom: (() => number) | null = null; /* Spielzufall, solange withPhaserRandom läuft */

/* Führt fn mit Phasers eigenem Zufall aus und stellt Math.random danach wieder her. */
export function withPhaserRandom<T>(fn: () => T): T {
  const gameRandom = Math.random,
    before = outerRandom;
  outerRandom = gameRandom;
  Math.random = phaserRandom;
  try {
    return fn();
  } finally {
    Math.random = gameRandom;
    outerRandom = before;
  }
}

/* Führt fn mit dem Spielzufall aus (innerhalb von withPhaserRandom); sonst einfach fn. */
export function withGameRandom<T>(fn: () => T): T {
  if (!outerRandom) return fn();
  const phaser = Math.random;
  Math.random = outerRandom;
  try {
    return fn();
  } finally {
    Math.random = phaser;
  }
}
