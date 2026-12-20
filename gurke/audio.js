/* Rette die Gurke – Töne und Musik, alles selbst synthetisiert (WebAudio) */
"use strict";
const AU = (() => {
  let ac = null, master = null, sfxBus = null, musBus = null, noiseBuf = null;
  let muted = localStorage.getItem("gurke-mute") === "1";
  function ctx(){
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      if (!ac){ ac = new AC(); master = ac.createGain(); master.gain.value = muted ? 0 : .9; master.connect(ac.destination);
        sfxBus = ac.createGain(); sfxBus.gain.value = .55; sfxBus.connect(master);
        musBus = ac.createGain(); musBus.gain.value = .16; musBus.connect(master);
        noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random()*2 - 1; }
      if (ac.state !== "running") ac.resume();
      return ac;
    } catch(e){ return null; }
  }
  try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch(e) {}
  ["pointerdown","touchend","keydown"].forEach(ev => document.addEventListener(ev, () => { const a = ctx(); if (a){ try { const s = a.createBufferSource(); s.buffer = a.createBuffer(1,1,22050); s.connect(a.destination); s.start(0); } catch(e) {} } }, {capture:true, passive:true}));

  /* Grundbausteine */
  function tone(f, len, o = {}){
    const a = ctx(); if (!a) return; const t = a.currentTime + (o.at || 0);
    const osc = a.createOscillator(), g = a.createGain(); osc.type = o.type || "square";
    osc.frequency.setValueAtTime(f, t); if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t + len);
    const v = o.vol || .3; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + (o.att || .005)); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    osc.connect(g); g.connect(o.bus || sfxBus); osc.start(t); osc.stop(t + len + .05);
  }
  function noise(len, o = {}){
    const a = ctx(); if (!a) return; const t = a.currentTime + (o.at || 0);
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = noiseBuf; s.loop = true;
    f.type = o.ft || "lowpass"; f.frequency.setValueAtTime(o.f || 1200, t); if (o.fto) f.frequency.exponentialRampToValueAtTime(o.fto, t + len); f.Q.value = o.q || 1;
    const v = o.vol || .3; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + (o.att || .005)); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    s.connect(f); f.connect(g); g.connect(sfxBus); s.start(t, Math.random()*.5); s.stop(t + len + .05);
  }
  const SFX = {
    jump(){ tone(330, .14, {to:720, vol:.16}); },
    land(){ noise(.07, {f:500, vol:.12}); },
    stomp(){ tone(520, .08, {vol:.22}); tone(260, .16, {at:.05, to:620, vol:.2, type:"triangle"}); },
    die(){ tone(660, .5, {to:90, vol:.25, type:"sawtooth"}); noise(.25, {f:900, fto:120, vol:.25}); tone(196, .3, {at:.45, vol:.18, type:"triangle", to:150}); },
    splat(){ noise(.18, {f:2200, fto:200, vol:.3}); tone(150, .15, {to:60, vol:.2, type:"triangle"}); },
    ding(){ tone(988, .12, {vol:.18}); tone(1319, .35, {at:.09, vol:.18}); },
    door(){ [523,659,784,1047].forEach((f,k) => tone(f, .18, {at:k*.07, vol:.16, type:"square"})); },
    bosshit(){ noise(.25, {f:3000, fto:300, vol:.35}); tone(180, .3, {to:60, vol:.3, type:"sawtooth"}); },
    boom(){ noise(.9, {f:1600, fto:60, vol:.5}); tone(90, .8, {to:30, vol:.35, type:"sine"}); },
    throw(){ noise(.16, {ft:"bandpass", f:900, fto:2500, q:3, vol:.18}); },
    shoot(){ tone(140, .12, {to:60, vol:.25, type:"square"}); noise(.12, {f:1500, vol:.2}); },
    clang(){ tone(1180, .35, {vol:.12, type:"triangle"}); tone(1770, .25, {vol:.08, type:"triangle"}); noise(.06, {f:5000, vol:.15}); },
    bird(){ tone(1400, .08, {to:2200, vol:.08}); tone(1800, .1, {at:.09, to:1100, vol:.08}); },
    caw(){ noise(.3, {ft:"bandpass", f:900, q:4, vol:.35}); tone(420, .3, {to:300, vol:.15, type:"sawtooth"}); },
    apple(){ tone(220, .1, {to:120, vol:.2, type:"triangle"}); noise(.05, {f:800, vol:.15}); },
    shake(){ noise(.2, {ft:"bandpass", f:3000, q:2, vol:.06}); },
    nitro(){ noise(.35, {ft:"bandpass", f:600, fto:3000, q:1.5, vol:.22}); },
    spring(){ tone(300, .25, {to:900, vol:.18, type:"triangle"}); },
    flip(){ tone(800, .2, {to:300, vol:.15, type:"sine"}); tone(300, .2, {at:.1, to:800, vol:.12, type:"sine"}); },
    saw(){ noise(.12, {ft:"bandpass", f:2500, q:5, vol:.08}); },
    flame(){ noise(.3, {f:700, vol:.12}); },
    pop(){ tone(900, .06, {to:300, vol:.15}); },
    whirl(){ noise(1.2, {ft:"bandpass", f:400, fto:1800, q:2, vol:.18, att:.2}); },
    laugh(){ [0,.13,.26].forEach((at,k) => tone(220 - k*15, .1, {at, vol:.15, type:"sawtooth", to:180 - k*15})); },
    roar(){ tone(110, .6, {to:70, vol:.3, type:"sawtooth"}); noise(.5, {f:600, vol:.2}); },
    click(){ tone(700, .04, {vol:.1}); },
    win(){ [523,659,784,1047,784,1047,1319].forEach((f,k) => tone(f, k === 6 ? .6 : .14, {at:k*.11, vol:.18, type:k%2 ? "triangle" : "square"})); },
    star(){ [1047,1319,1568,2093].forEach((f,k) => tone(f, .12, {at:k*.05, vol:.12})); }
  };
  /* Oh-yeah-Datei aus der Rallye wiederverwenden */
  let yeah = null, yeahRaw = fetch("../sound/oh-yeah.mp3").then(r => r.ok ? r.arrayBuffer() : null).catch(() => null);
  async function ohYeah(delay){
    const a = ctx(); if (!a || muted) return;
    try { if (!yeah){ const raw = await yeahRaw; if (!raw) return; yeah = await new Promise((ok, err) => a.decodeAudioData(raw.slice(0), ok, err)); }
      const s = a.createBufferSource(); s.buffer = yeah; s.connect(master); s.start(a.currentTime + (delay || 0)); } catch(e) {}
  }

  /* Motor für das Auto-Level: läuft dauerhaft, Tonhöhe folgt dem Tempo */
  let eng = null;
  function engine(speed, boost){
    const a = ctx(); if (!a) return;
    if (!eng){ const o = a.createOscillator(), o2 = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain();
      o.type = "sawtooth"; o2.type = "square"; o2.detune.value = -1200; f.type = "lowpass"; f.frequency.value = 500; g.gain.value = 0;
      o.connect(f); o2.connect(f); f.connect(g); g.connect(sfxBus); o.start(); o2.start(); eng = {o, o2, f, g}; }
    const t = a.currentTime, base = 45 + speed*16 + (boost ? 40 : 0);
    eng.o.frequency.setTargetAtTime(base, t, .05); eng.o2.frequency.setTargetAtTime(base, t, .05);
    eng.f.frequency.setTargetAtTime(boost ? 1800 : 400 + speed*120, t, .05); eng.g.gain.setTargetAtTime(.09, t, .1);
  }
  function engineOff(){ if (eng && ac){ eng.g.gain.setTargetAtTime(0, ac.currentTime, .05); const e = eng; eng = null; setTimeout(() => { try { e.o.stop(); e.o2.stop(); } catch(x) {} }, 400); } }

  /* Kleine Chiptune-Schleifen, je Welt eine andere Tonart */
  const N = s => 440 * Math.pow(2, (s - 69)/12);
  const SONGS = {
    happy: {bpm:132, bass:[48,0,55,0,52,0,55,0,45,0,52,0,50,0,55,0], lead:[72,76,79,76,72,0,74,0,69,72,76,72,74,0,71,0]},
    cool:  {bpm:120, bass:[45,0,45,52,43,0,43,50,41,0,41,48,43,0,47,0], lead:[69,0,72,74,76,0,74,72,71,0,69,0,67,69,71,0]},
    fly:   {bpm:112, bass:[50,0,57,0,55,0,57,0,48,0,55,0,52,0,55,0], lead:[74,0,78,81,79,0,78,0,76,0,74,76,78,0,0,0]},
    boss:  {bpm:150, bass:[40,40,52,40,40,51,40,40,43,43,55,43,42,42,54,42], lead:[64,0,67,0,70,0,69,67,0,64,0,62,64,0,0,0]},
    chef:  {bpm:160, bass:[38,38,50,38,41,41,53,41,36,36,48,36,37,37,49,37], lead:[62,65,69,0,68,0,65,0,60,64,67,0,66,0,62,0]}
  };
  let mus = null;
  function music(name, shift){
    stopMusic(); const a = ctx(); if (!a || !SONGS[name]) return;
    const S = SONGS[name], dt = 60/S.bpm/2; let step = 0, next = a.currentTime + .1;
    const id = setInterval(() => {
      if (!ac) return;
      while (next < ac.currentTime + .25){
        const b = S.bass[step % 16], l = S.lead[step % 16], at = next - ac.currentTime;
        if (b) tone(N(b + (shift||0)), dt*.9, {at, type:"triangle", vol:.5, bus:musBus});
        if (l) tone(N(l + (shift||0)), dt*.8, {at, type:"square", vol:.18, bus:musBus});
        if (step % 4 === 0){ const t = next, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; f.type = "highpass"; f.frequency.value = 6000;
          g.gain.setValueAtTime(.08, t); g.gain.exponentialRampToValueAtTime(.0001, t + .05); s.connect(f); f.connect(g); g.connect(musBus); s.start(t); s.stop(t + .06); }
        next += dt; step++;
      }
    }, 60);
    mus = id;
  }
  function stopMusic(){ if (mus){ clearInterval(mus); mus = null; } }
  function setMuted(m){ muted = m; localStorage.setItem("gurke-mute", m ? "1" : "0"); if (master) master.gain.value = m ? 0 : .9; }
  return {
    sfx: n => { try { SFX[n] && SFX[n](); } catch(e) {} },
    ohYeah, engine, engineOff, music, stopMusic, setMuted, get muted(){ return muted; }, ctx
  };
})();
