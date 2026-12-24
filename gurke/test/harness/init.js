/* Golden-Test: macht das Spiel deterministisch. Läuft vor allen Spielskripten. */
(() => {
  /* mulberry32: kleiner Zufallsgenerator mit festem Startwert */
  const gen = (s) => () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  let game = gen(1),
    draw = gen(2),
    useDraw = false;
  Math.random = () => (useDraw ? draw : game)();
  window.__seed = (n) => {
    game = gen(1000 + n);
    draw = gen(5000 + n);
  };
  window.__drawRng = (on) => {
    useDraw = !!on;
  }; /* Zeichnen bekommt eigenen Zufall */
  window.requestAnimationFrame = () => 0; /* Spielschleife aus: der Test taktet selbst */
  window.cancelAnimationFrame = () => {};
  delete window.AudioContext;
  delete window.webkitAudioContext; /* kein Ton, kein asynchroner Zufall */
  window.AudioContext = undefined;
  window.webkitAudioContext = undefined;
  const best = {};
  for (let n = 1; n <= 33; n++) best[n] = { aura: 1, deaths: 0 };
  try {
    /* auf about:blank gibt es kein localStorage */
    localStorage.setItem("gurke-v1", JSON.stringify({ best, cape: 1 }));
    localStorage.setItem("gurke-mute", "1");
  } catch (e) {}
  window.__god = 1;
  window.__phaserCanvas = 1; /* Phaser mit Canvas-Renderer: gleiche Bilder auf jeder Maschine */
})();
