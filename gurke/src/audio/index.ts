/* Rette die Gurke – Töne und Musik, alles selbst synthetisiert (WebAudio): Kontext, Busse, Musik und das sound-Objekt */
import { soundEffects } from "./sfx.ts";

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
export function tone(f, len, o: any = {} /* Ton-Optionen, untypisiert wie bisher */) {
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
export function noise(len, o: any = {} /* Ton-Optionen, untypisiert wie bisher */) {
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
function music(name, shift?) {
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
export const sound = {
  sfx: (n) => {
    try {
      soundEffects[n] && soundEffects[n]();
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
