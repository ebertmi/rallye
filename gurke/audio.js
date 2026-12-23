/* Rette die Gurke – Töne und Musik, alles selbst synthetisiert (WebAudio) */
"use strict";
const AU = (() => {
  let ac = null,
    master = null,
    sfxBus = null,
    musBus = null,
    noiseBuf = null;
  let muted = localStorage.getItem("gurke-mute") === "1";
  function ctx() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!ac) {
        ac = new AC();
        master = ac.createGain();
        master.gain.value = muted ? 0 : 0.9;
        master.connect(ac.destination);
        sfxBus = ac.createGain();
        sfxBus.gain.value = 0.55;
        sfxBus.connect(master);
        musBus = ac.createGain();
        musBus.gain.value = 0.13;
        musBus.connect(master);
        noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ac.state !== "running") ac.resume();
      return ac;
    } catch (e) {
      return null;
    }
  }
  try {
    if (navigator.audioSession) navigator.audioSession.type = "playback";
  } catch (e) {}
  ["pointerdown", "touchend", "keydown"].forEach((ev) =>
    document.addEventListener(
      ev,
      () => {
        const a = ctx();
        if (a) {
          try {
            const s = a.createBufferSource();
            s.buffer = a.createBuffer(1, 1, 22050);
            s.connect(a.destination);
            s.start(0);
          } catch (e) {}
        }
      },
      { capture: true, passive: true },
    ),
  );

  /* Grundbausteine: Pulswellen wie bei alten Soundchips (12,5 %, 25 %, 50 %) */
  const PW = {};
  function pulse(d) {
    if (PW[d]) return PW[d];
    const n = 48,
      re = new Float32Array(n),
      im = new Float32Array(n);
    for (let k = 1; k < n; k++) {
      re[k] = (2 / (k * Math.PI)) * Math.sin(2 * Math.PI * k * d);
      im[k] = (2 / (k * Math.PI)) * (1 - Math.cos(2 * Math.PI * k * d));
    }
    return (PW[d] = ac.createPeriodicWave(re, im));
  }
  function tone(f, len, o = {}) {
    const a = ctx();
    if (!a) return;
    const t = a.currentTime + (o.at || 0);
    const osc = a.createOscillator(),
      g = a.createGain();
    const ty = o.type || "pulse25";
    if (ty.startsWith("pulse")) osc.setPeriodicWave(pulse(ty === "pulse12" ? 0.125 : ty === "pulse50" ? 0.5 : 0.25));
    else osc.type = ty;
    if (o.det) osc.detune.value = o.det;
    if (o.vib) {
      const l = a.createOscillator(),
        lg = a.createGain();
      l.frequency.value = 5.5;
      lg.gain.setValueAtTime(0, t);
      lg.gain.linearRampToValueAtTime(0, t + 0.14);
      lg.gain.linearRampToValueAtTime(f * 0.018, t + 0.32);
      l.connect(lg);
      lg.connect(osc.frequency);
      l.start(t);
      l.stop(t + len + 0.05);
    }
    if (o.slide) {
      osc.frequency.setValueAtTime(f * 0.94, t);
      osc.frequency.exponentialRampToValueAtTime(f, t + 0.04);
    } else osc.frequency.setValueAtTime(f, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t + len);
    const v = o.vol || 0.3;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + (o.att || 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    osc.connect(g);
    g.connect(o.bus || sfxBus);
    osc.start(t);
    osc.stop(t + len + 0.05);
  }
  function noise(len, o = {}) {
    const a = ctx();
    if (!a) return;
    const t = a.currentTime + (o.at || 0);
    const s = a.createBufferSource(),
      f = a.createBiquadFilter(),
      g = a.createGain();
    s.buffer = noiseBuf;
    s.loop = true;
    f.type = o.ft || "lowpass";
    f.frequency.setValueAtTime(o.f || 1200, t);
    if (o.fto) f.frequency.exponentialRampToValueAtTime(o.fto, t + len);
    f.Q.value = o.q || 1;
    const v = o.vol || 0.3;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + (o.att || 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(f);
    f.connect(g);
    g.connect(sfxBus);
    s.start(t, Math.random() * 0.5);
    s.stop(t + len + 0.05);
  }
  const SFX = {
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
  /* Level geschafft: 8-Bit-Fanfare – schnelles Arpeggio nach oben, dann Akkord mit Chip-Arpeggio und Vibrato */
  function clear(delay) {
    const a = ctx();
    if (!a || muted) return;
    const at = delay || 0,
      N = (m) => 440 * Math.pow(2, (m - 69) / 12);
    [60, 64, 67, 72, 76, 79, 84, 88].forEach((m, k) =>
      tone(N(m), 0.07, { at: at + k * 0.045, vol: 0.13, type: "pulse12" }),
    );
    [
      [67, 71, 74],
      [69, 72, 76],
      [71, 74, 79],
    ].forEach((ch, c) => {
      const t0 = at + 0.42 + c * 0.16,
        len = c === 2 ? 0.9 : 0.15;
      for (let i = 0; i * 0.02 < len; i++)
        tone(N(ch[i % 3] + 12), 0.022, { at: t0 + i * 0.02, vol: 0.09, type: "pulse25", att: 0.002 });
      tone(N(ch[0] - 12), len, { at: t0, vol: 0.22, type: "triangle" });
    });
    tone(N(91), 0.9, { at: at + 0.74, vol: 0.08, type: "pulse12", vib: 1 });
  }
  /* Motor für das Auto-Level: läuft dauerhaft, Tonhöhe folgt dem Tempo */
  let eng = null;
  function engine(speed, boost) {
    const a = ctx();
    if (!a) return;
    if (!eng) {
      const o = a.createOscillator(),
        o2 = a.createOscillator(),
        f = a.createBiquadFilter(),
        g = a.createGain();
      o.type = "sawtooth";
      o2.type = "square";
      o2.detune.value = -1200;
      f.type = "lowpass";
      f.frequency.value = 500;
      g.gain.value = 0;
      o.connect(f);
      o2.connect(f);
      f.connect(g);
      g.connect(sfxBus);
      o.start();
      o2.start();
      eng = { o, o2, f, g };
    }
    const t = a.currentTime,
      base = 45 + speed * 16 + (boost ? 40 : 0);
    eng.o.frequency.setTargetAtTime(base, t, 0.05);
    eng.o2.frequency.setTargetAtTime(base, t, 0.05);
    eng.f.frequency.setTargetAtTime(boost ? 1800 : 400 + speed * 120, t, 0.05);
    eng.g.gain.setTargetAtTime(0.09, t, 0.1);
  }
  function engineOff() {
    if (eng && ac) {
      eng.g.gain.setTargetAtTime(0, ac.currentTime, 0.05);
      const e = eng;
      eng = null;
      setTimeout(() => {
        try {
          e.o.stop();
          e.o2.stop();
        } catch (x) {}
      }, 400);
    }
  }

  /* Musik im Stil alter Keygen- und Cracktro-Tracker: Chip-Arpeggios im 50-Hz-Takt, schwebender Doppel-Puls-Lead
     (wie Pulsbreiten-Modulation) mit verzögertem Vibrato und Vorschlagnoten, synkopierter Oktav-Bass, Chip-Drums,
     punktiertes Echo. prog: ein Akkord pro Takt; mel: Achtel (0 = Pause, -1 = halten). Alles eigene Kompositionen. */
  const N = (s) => 440 * Math.pow(2, (s - 69) / 12);
  const CH = { M: [0, 4, 7, 12], m: [0, 3, 7, 12], s: [0, 5, 7, 12] };
  const BASS = {
    brk: [1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 1],
    drive: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  };
  const SONGS = {
    happy: {
      bpm: 140,
      groove: "brk",
      prog: [
        [60, "M"],
        [57, "m"],
        [53, "M"],
        [55, "M"],
        [60, "M"],
        [52, "m"],
        [53, "M"],
        [55, "M"],
      ],
      mel: [
        72, -1, -1, 76, -1, 79, -1, 76, 81, -1, -1, 79, -1, 76, -1, 72, 77, -1, -1, 76, -1, 72, -1, 69, 74, -1, -1, -1,
        79, -1, 83, -1, 84, -1, -1, 83, -1, 79, -1, 76, 79, -1, -1, 76, -1, 71, -1, 76, 77, -1, 81, -1, 84, -1, 81, 77,
        79, -1, -1, -1, 74, 76, 77, 79,
      ],
    },
    cool: {
      bpm: 138,
      groove: "brk",
      prog: [
        [57, "m"],
        [53, "M"],
        [48, "M"],
        [55, "M"],
        [57, "m"],
        [53, "M"],
        [50, "m"],
        [52, "M"],
      ],
      mel: [
        76, -1, -1, 72, -1, 74, 76, -1, 77, -1, 76, -1, 72, -1, 69, 72, 79, -1, -1, 76, -1, 72, 74, 76, 74, -1, -1, -1,
        71, -1, 67, 71, 76, -1, -1, 72, -1, 74, 76, 81, 81, -1, 79, -1, 77, -1, 76, 77, 77, -1, -1, 74, -1, 77, 81, -1,
        80, -1, -1, -1, -1, -1, 0, 0,
      ],
    },
    fly: {
      bpm: 128,
      groove: "brk",
      prog: [
        [50, "m"],
        [46, "M"],
        [53, "M"],
        [48, "M"],
        [50, "m"],
        [46, "M"],
        [43, "m"],
        [45, "M"],
      ],
      mel: [
        81, -1, -1, 77, -1, 74, -1, 77, 77, -1, -1, 74, -1, 70, -1, 74, 72, -1, -1, 77, -1, 81, -1, 84, 79, -1, -1, -1,
        76, -1, 72, -1, 81, -1, -1, 84, -1, 86, -1, 84, 82, -1, -1, 81, -1, 77, -1, 74, 74, -1, 77, -1, 79, -1, 82, -1,
        81, -1, -1, -1, -1, -1, 0, 0,
      ],
    },
    boss: {
      bpm: 150,
      groove: "drive",
      prog: [
        [52, "m"],
        [48, "M"],
        [50, "M"],
        [47, "M"],
        [52, "m"],
        [48, "M"],
        [50, "M"],
        [47, "M"],
      ],
      mel: [
        76, -1, 79, 76, -1, 83, -1, 81, 79, -1, -1, 76, -1, 72, -1, 76, 78, -1, 81, 78, -1, 86, -1, 84, 83, -1, -1, -1,
        78, -1, 75, -1, 88, -1, 86, 83, -1, 86, -1, 88, 84, -1, -1, 83, -1, 79, -1, 76, 78, -1, 81, -1, 86, -1, 81, 78,
        75, -1, -1, -1, 78, -1, 83, -1,
      ],
    },
    chef: {
      bpm: 160,
      groove: "drive",
      prog: [
        [50, "m"],
        [46, "M"],
        [48, "M"],
        [45, "M"],
        [50, "m"],
        [46, "M"],
        [43, "m"],
        [45, "M"],
      ],
      mel: [
        74, -1, 77, 74, -1, 81, -1, 79, 77, -1, -1, 74, -1, 70, -1, 74, 76, -1, 79, 76, -1, 84, -1, 81, 79, -1, -1, -1,
        76, -1, 73, -1, 86, -1, 84, 81, -1, 84, -1, 86, 82, -1, -1, 81, -1, 77, -1, 74, 79, -1, 82, -1, 86, -1, 82, 79,
        81, -1, -1, -1, 85, -1, 88, -1,
      ],
    },
  };
  /* Musik: der Tracker (tracker.js) rendert jedes Stück einmal, danach läuft es als Schleife */
  let mus = null,
    want = null;
  const cache = {},
    raw = {},
    pending = {};
  /* Rendern im Web Worker (kein Ruckeln beim Levelstart). Falls kein Worker geht (z. B. Datei lokal geöffnet): direkt rendern. */
  let W = null;
  try {
    W = new Worker(document.querySelector('script[src^="tracker.js"]').getAttribute("src"));
    W.onmessage = (e) => {
      const d = e.data;
      delete pending[d.id];
      raw[d.id] = d;
      if (want === d.id) play(d.id);
    };
    W.onerror = () => {
      W = null;
    };
  } catch (e) {
    W = null;
  }
  function buf(id) {
    if (cache[id]) return cache[id];
    const r = raw[id],
      a = ctx();
    if (!r || !a) return null;
    const b = a.createBuffer(2, r.L.length, r.sr);
    b.getChannelData(0).set(r.L);
    b.getChannelData(1).set(r.R);
    b.loopAt = r.loop;
    delete raw[id];
    return (cache[id] = b);
  }
  function prepare(name, shift) {
    if (!TRACKER.SONGS[name]) return null;
    const id = name + "|" + (shift || 0);
    if (cache[id] || raw[id] || pending[id]) return id;
    if (W) {
      pending[id] = 1;
      W.postMessage({ id, name, shift });
    } else {
      const r = TRACKER.render(name, shift);
      raw[id] = { L: r.L, R: r.R, sr: r.sr, loop: r.loop };
    }
    return id;
  }
  function music(name, shift) {
    stopMusic();
    if (!ctx() || !TRACKER.SONGS[name]) return;
    const id = prepare(name, shift);
    if (!id) return;
    want = id;
    if (cache[id] || raw[id]) play(id); /* sonst startet sie, sobald der Worker fertig ist */
  }
  function play(id) {
    const a = ctx(),
      b = buf(id);
    if (!a || !b || mus) return;
    const s = a.createBufferSource(),
      g = a.createGain();
    s.buffer = b;
    s.loop = true;
    s.loopStart = b.loopAt || 0;
    s.loopEnd = b.duration;
    g.gain.value = 0.5;
    s.connect(g);
    g.connect(musBus);
    s.start(a.currentTime + 0.05);
    mus = { s, g };
  }
  function stopMusic() {
    want = null;
    if (mus) {
      const m = mus;
      mus = null;
      try {
        m.g.gain.setTargetAtTime(0, ac.currentTime, 0.03);
        m.s.stop(ac.currentTime + 0.2);
      } catch (e) {}
    }
  }
  /* Handy gesperrt oder Tab im Hintergrund: Ton anhalten, beim Zurückkommen weiter */
  document.addEventListener("visibilitychange", () => {
    if (!ac) return;
    if (document.hidden) ac.suspend();
    else ac.resume();
  });
  window.addEventListener("pagehide", () => {
    if (ac) ac.suspend();
  });
  function setMuted(m) {
    muted = m;
    localStorage.setItem("gurke-mute", m ? "1" : "0");
    if (master) master.gain.value = m ? 0 : 0.9;
  }
  return {
    sfx: (n) => {
      try {
        SFX[n] && SFX[n]();
      } catch (e) {}
    },
    clear,
    engine,
    engineOff,
    music,
    prepare,
    stopMusic,
    setMuted,
    get muted() {
      return muted;
    },
    get playing() {
      return !!mus;
    },
    ctx,
  };
})();
