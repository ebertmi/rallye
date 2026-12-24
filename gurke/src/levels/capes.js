// @ts-check
// Capes und Cape-Zeichnung
/* Capes: nach jedem Boss-Level (x-4) gibt es ein neues. Index 1-8 = Welt. */
export const CAPES = [
  null,
  { name: "Senf-Cape", icon: "🌭", base: "#d62828" },
  { name: "Tarn-Cape", icon: "🪖", base: "#5a6e30" },
  { name: "Zuckerguss-Cape", icon: "🍪", base: "#8b5a2b" },
  { name: "Tomaten-Cape", icon: "🍅", base: "#e63946" },
  { name: "Stahl-Cape", icon: "⚙️", base: "#9aa3b5" },
  { name: "Feder-Cape", icon: "🪶", base: "#2a1a44" },
  { name: "Smoothie-Cape", icon: "🥤", base: "#ff4f9a" },
  { name: "Kronen-Cape", icon: "👑", base: "#ffd23f" },
];
/* Zeichnet das Cape hinter einer 16x24-Gurke bei (x, y), Blick f (1 rechts, -1 links). t = Zeit in Frames, v = Tempo (0..1+) für das Flattern. */
export function drawCape(cx, x, y, f, id, t, v) {
  const C = CAPES[id];
  if (!C) return;
  const len = 9 + Math.round(Math.min(1, v || 0) * 3);
  const RB = ["#ff4f2a", "#ff9f1c", "#ffd23f", "#3fae4f", "#7ef9ff", "#9b5de5"];
  for (let i = 0; i < len; i++) {
    const wave = Math.round(Math.sin(t * 0.25 - i * 0.7) * (0.6 + Math.min(1, v || 0) * 1.2) * (i / len));
    const top = y + 4 + Math.floor(i * (0.25 + Math.min(1, v || 0) * 0.35)) + wave;
    const h = 13 + Math.floor(i * 0.35) - Math.floor(i * (Math.min(1, v || 0) * 0.3));
    const px = f > 0 ? x + 4 - i : x + 11 + i;
    for (let j = 0; j < h; j++) {
      let c = C.base;
      switch (id) {
        case 1:
          c = j >= 5 && j <= 6 ? "#ffd23f" : j === h - 1 ? "#9d1b1b" : C.base;
          break;
        case 2: {
          const k = (i * 7 + j * 13 + (i >> 1) * 5) % 11;
          c = k < 3 ? "#2f3a1a" : k < 6 ? "#7f9440" : C.base;
          break;
        }
        case 3:
          c =
            j >= h - 3 && j - (h - 3) === Math.abs(((i + 1) % 4) - 2)
              ? "#ffffff"
              : j === 0
                ? "#6b3f1a"
                : (i + j) % 7 === 0
                  ? "#ff4f9a"
                  : C.base;
          break;
        case 4:
          c = j < 2 ? "#2e8b3d" : j === 2 && i % 2 ? "#2e8b3d" : i === 2 && j > 4 && j < 8 ? "#ff8a8f" : C.base;
          break;
        case 5:
          c = j === 0 ? "#5a6378" : (i + j + Math.floor(t / 6)) % 9 === 0 ? "#ffffff" : j < h / 2 ? "#cfd6e6" : C.base;
          break;
        case 6:
          c = j >= h - 2 && i % 2 ? null : j === h - 3 && i % 3 === 0 ? null : (j + i) % 5 === 0 ? "#3a2a5a" : C.base;
          break;
        case 7:
          c = RB[(Math.floor(j / 2) + Math.floor(t / 5)) % RB.length];
          break;
        case 8:
          c = j === 0 || j === h - 1 ? "#ff9f1c" : (i * 5 + j * 3 + Math.floor(t / 4)) % 17 === 0 ? "#ffffff" : C.base;
          break;
      }
      if (!c) continue;
      cx.fillStyle = c;
      cx.fillRect(px, top + j, 1, 1);
    }
  }
  /* Kragen */
  cx.fillStyle = id === 8 ? "#ff9f1c" : id === 6 ? "#1a0b2e" : "#1a0b2e";
  cx.fillRect(f > 0 ? x + 4 : x + 10, y + 4, 2, 2);
}
