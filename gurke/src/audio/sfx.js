// @ts-check
// Die Tabelle der Soundeffekte (SFX), gebaut aus den Grundbausteinen tone und noise.
import { tone, noise } from "./index.js";

export const soundEffects = {
  jump() {
    tone(330, 0.14, { to: 720, vol: 0.16 });
  },
  land() {
    noise(0.07, { f: 500, vol: 0.12 });
  },
  stomp() {
    tone(520, 0.08, { vol: 0.22 });
    tone(260, 0.16, { at: 0.05, to: 620, vol: 0.2, type: "triangle" });
  },
  die() {
    tone(660, 0.5, { to: 90, vol: 0.25, type: "pulse12" });
    noise(0.25, { f: 900, fto: 120, vol: 0.25 });
    tone(196, 0.3, { at: 0.45, vol: 0.18, type: "triangle", to: 150 });
  },
  boing() {
    tone(160, 0.28, { to: 720, vol: 0.22, type: "triangle" });
    tone(320, 0.2, { at: 0.03, to: 900, vol: 0.1, type: "pulse25" });
  },
  pups() {
    /* kleiner Gurken-Pups: brummige Flatter-Töne mit dumpfem Rauschen */
    for (let k = 0; k < 9; k++)
      tone(70 + Math.random() * 35 + (k < 3 ? 20 : 0), 0.06, {
        at: k * 0.045,
        to: 55 + Math.random() * 20,
        vol: 0.22,
        type: k % 2 ? "pulse12" : "sawtooth",
      });
    noise(0.42, { ft: "lowpass", f: 380, fto: 120, vol: 0.22 });
    tone(110, 0.1, { at: 0.4, to: 170, vol: 0.12, type: "triangle" });
  },
  squish() {
    /* nasser Splash: dumpfer Plumps, schmatzendes Rauschen, kleine Saft-Blubber */
    tone(140, 0.12, { to: 45, vol: 0.32, type: "sine" });
    noise(0.28, { ft: "bandpass", f: 1800, fto: 250, q: 2.5, vol: 0.42 });
    noise(0.12, { ft: "highpass", f: 3500, vol: 0.16, at: 0.01 });
    for (let k = 0; k < 5; k++)
      tone(500 + Math.random() * 700, 0.05, {
        at: 0.04 + k * 0.035 + Math.random() * 0.02,
        to: 200 + Math.random() * 150,
        vol: 0.12,
        type: "triangle",
      });
  },
  bigsquish() {
    tone(90, 0.3, { to: 30, vol: 0.4, type: "sine" });
    noise(0.6, { ft: "bandpass", f: 1400, fto: 120, q: 2, vol: 0.5 });
    for (let k = 0; k < 10; k++)
      tone(400 + Math.random() * 900, 0.06, {
        at: 0.05 + k * 0.04 + Math.random() * 0.03,
        to: 150 + Math.random() * 200,
        vol: 0.12,
        type: "triangle",
      });
  },
  splat() {
    noise(0.18, { f: 2200, fto: 200, vol: 0.3 });
    tone(150, 0.15, { to: 60, vol: 0.2, type: "triangle" });
  },
  ding() {
    tone(988, 0.12, { vol: 0.18 });
    tone(1319, 0.35, { at: 0.09, vol: 0.18 });
  },
  door() {
    [523, 659, 784, 1047].forEach((f, k) => tone(f, 0.18, { at: k * 0.07, vol: 0.16, type: "pulse50" }));
  },
  bosshit() {
    noise(0.25, { f: 3000, fto: 300, vol: 0.35 });
    tone(180, 0.3, { to: 60, vol: 0.3, type: "pulse12" });
  },
  boom() {
    noise(0.9, { f: 1600, fto: 60, vol: 0.5 });
    tone(90, 0.8, { to: 30, vol: 0.35, type: "sine" });
  },
  throw() {
    noise(0.16, { ft: "bandpass", f: 900, fto: 2500, q: 3, vol: 0.18 });
  },
  shoot() {
    tone(140, 0.12, { to: 60, vol: 0.25, type: "pulse50" });
    noise(0.12, { f: 1500, vol: 0.2 });
  },
  clang() {
    tone(1180, 0.35, { vol: 0.12, type: "triangle" });
    tone(1770, 0.25, { vol: 0.08, type: "triangle" });
    noise(0.06, { f: 5000, vol: 0.15 });
  },
  bird() {
    tone(1400, 0.08, { to: 2200, vol: 0.08 });
    tone(1800, 0.1, { at: 0.09, to: 1100, vol: 0.08 });
  },
  caw() {
    noise(0.3, { ft: "bandpass", f: 900, q: 4, vol: 0.35 });
    tone(420, 0.3, { to: 300, vol: 0.15, type: "pulse12" });
  },
  apple() {
    tone(220, 0.1, { to: 120, vol: 0.2, type: "triangle" });
    noise(0.05, { f: 800, vol: 0.15 });
  },
  shake() {
    noise(0.2, { ft: "bandpass", f: 3000, q: 2, vol: 0.06 });
  },
  nitro() {
    noise(0.35, { ft: "bandpass", f: 600, fto: 3000, q: 1.5, vol: 0.22 });
  },
  spring() {
    tone(300, 0.25, { to: 900, vol: 0.18, type: "triangle" });
  },
  flip() {
    tone(800, 0.2, { to: 300, vol: 0.15, type: "sine" });
    tone(300, 0.2, { at: 0.1, to: 800, vol: 0.12, type: "sine" });
  },
  saw() {
    noise(0.12, { ft: "bandpass", f: 2500, q: 5, vol: 0.08 });
  },
  flame() {
    noise(0.3, { f: 700, vol: 0.12 });
  },
  pop() {
    tone(900, 0.06, { to: 300, vol: 0.15 });
  },
  whirl() {
    noise(1.2, { ft: "bandpass", f: 400, fto: 1800, q: 2, vol: 0.18, att: 0.2 });
  },
  laugh() {
    [0, 0.13, 0.26].forEach((at, k) => tone(220 - k * 15, 0.1, { at, vol: 0.15, type: "pulse12", to: 180 - k * 15 }));
  },
  roar() {
    tone(110, 0.6, { to: 70, vol: 0.3, type: "pulse12" });
    noise(0.5, { f: 600, vol: 0.2 });
  },
  click() {
    tone(700, 0.04, { vol: 0.1 });
  },
  win() {
    [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, k) =>
      tone(f, k === 6 ? 0.6 : 0.14, { at: k * 0.11, vol: 0.18, type: k % 2 ? "pulse25" : "pulse12" }),
    );
  },
  jar() {
    /* Einmachglas: Glas-Klirren plus aufsteigendes Power-up-Arpeggio */
    tone(2637, 0.25, { vol: 0.1, type: "triangle" });
    tone(3520, 0.2, { at: 0.02, vol: 0.07, type: "triangle" });
    noise(0.08, { ft: "highpass", f: 5000, vol: 0.08 });
    [523, 659, 784, 1047, 1319, 1568, 2093].forEach((f, k) =>
      tone(f, k === 6 ? 0.45 : 0.1, { at: 0.08 + k * 0.055, vol: 0.16, type: k % 2 ? "pulse25" : "pulse50" }),
    );
    tone(1047, 0.5, { at: 0.46, vol: 0.1, type: "triangle", vib: 1 });
  },
  powerup() {
    [392, 523, 659, 784, 1047].forEach((f, k) =>
      tone(f, k === 4 ? 0.35 : 0.09, { at: k * 0.06, vol: 0.16, type: "pulse25" }),
    );
    tone(1568, 0.3, { at: 0.3, vol: 0.08, type: "triangle" });
  },
  star() {
    [1047, 1319, 1568, 2093].forEach((f, k) => tone(f, 0.12, { at: k * 0.05, vol: 0.12 }));
  },
};
