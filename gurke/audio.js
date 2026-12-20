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
        musBus = ac.createGain(); musBus.gain.value = .13; musBus.connect(master);
        noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random()*2 - 1; }
      if (ac.state !== "running") ac.resume();
      return ac;
    } catch(e){ return null; }
  }
  try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch(e) {}
  ["pointerdown","touchend","keydown"].forEach(ev => document.addEventListener(ev, () => { const a = ctx(); if (a){ try { const s = a.createBufferSource(); s.buffer = a.createBuffer(1,1,22050); s.connect(a.destination); s.start(0); } catch(e) {} } }, {capture:true, passive:true}));

  /* Grundbausteine: Pulswellen wie bei alten Soundchips (12,5 %, 25 %, 50 %) */
  const PW = {};
  function pulse(d){ if (PW[d]) return PW[d]; const n = 48, re = new Float32Array(n), im = new Float32Array(n);
    for (let k = 1; k < n; k++){ re[k] = 2/(k*Math.PI)*Math.sin(2*Math.PI*k*d); im[k] = 2/(k*Math.PI)*(1 - Math.cos(2*Math.PI*k*d)); }
    return PW[d] = ac.createPeriodicWave(re, im); }
  function tone(f, len, o = {}){
    const a = ctx(); if (!a) return; const t = a.currentTime + (o.at || 0);
    const osc = a.createOscillator(), g = a.createGain(); const ty = o.type || "pulse25";
    if (ty.startsWith("pulse")) osc.setPeriodicWave(pulse(ty === "pulse12" ? .125 : ty === "pulse50" ? .5 : .25)); else osc.type = ty;
    if (o.vib){ const l = a.createOscillator(), lg = a.createGain(); l.frequency.value = 6; lg.gain.value = f*.012; l.connect(lg); lg.connect(osc.frequency); l.start(t + .08); l.stop(t + len + .05); }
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
    die(){ tone(660, .5, {to:90, vol:.25, type:"pulse12"}); noise(.25, {f:900, fto:120, vol:.25}); tone(196, .3, {at:.45, vol:.18, type:"triangle", to:150}); },
    splat(){ noise(.18, {f:2200, fto:200, vol:.3}); tone(150, .15, {to:60, vol:.2, type:"triangle"}); },
    ding(){ tone(988, .12, {vol:.18}); tone(1319, .35, {at:.09, vol:.18}); },
    door(){ [523,659,784,1047].forEach((f,k) => tone(f, .18, {at:k*.07, vol:.16, type:"pulse50"})); },
    bosshit(){ noise(.25, {f:3000, fto:300, vol:.35}); tone(180, .3, {to:60, vol:.3, type:"pulse12"}); },
    boom(){ noise(.9, {f:1600, fto:60, vol:.5}); tone(90, .8, {to:30, vol:.35, type:"sine"}); },
    throw(){ noise(.16, {ft:"bandpass", f:900, fto:2500, q:3, vol:.18}); },
    shoot(){ tone(140, .12, {to:60, vol:.25, type:"pulse50"}); noise(.12, {f:1500, vol:.2}); },
    clang(){ tone(1180, .35, {vol:.12, type:"triangle"}); tone(1770, .25, {vol:.08, type:"triangle"}); noise(.06, {f:5000, vol:.15}); },
    bird(){ tone(1400, .08, {to:2200, vol:.08}); tone(1800, .1, {at:.09, to:1100, vol:.08}); },
    caw(){ noise(.3, {ft:"bandpass", f:900, q:4, vol:.35}); tone(420, .3, {to:300, vol:.15, type:"pulse12"}); },
    apple(){ tone(220, .1, {to:120, vol:.2, type:"triangle"}); noise(.05, {f:800, vol:.15}); },
    shake(){ noise(.2, {ft:"bandpass", f:3000, q:2, vol:.06}); },
    nitro(){ noise(.35, {ft:"bandpass", f:600, fto:3000, q:1.5, vol:.22}); },
    spring(){ tone(300, .25, {to:900, vol:.18, type:"triangle"}); },
    flip(){ tone(800, .2, {to:300, vol:.15, type:"sine"}); tone(300, .2, {at:.1, to:800, vol:.12, type:"sine"}); },
    saw(){ noise(.12, {ft:"bandpass", f:2500, q:5, vol:.08}); },
    flame(){ noise(.3, {f:700, vol:.12}); },
    pop(){ tone(900, .06, {to:300, vol:.15}); },
    whirl(){ noise(1.2, {ft:"bandpass", f:400, fto:1800, q:2, vol:.18, att:.2}); },
    laugh(){ [0,.13,.26].forEach((at,k) => tone(220 - k*15, .1, {at, vol:.15, type:"pulse12", to:180 - k*15})); },
    roar(){ tone(110, .6, {to:70, vol:.3, type:"pulse12"}); noise(.5, {f:600, vol:.2}); },
    click(){ tone(700, .04, {vol:.1}); },
    win(){ [523,659,784,1047,784,1047,1319].forEach((f,k) => tone(f, k === 6 ? .6 : .14, {at:k*.11, vol:.18, type:k%2 ? "pulse25" : "pulse12"})); },
    star(){ [1047,1319,1568,2093].forEach((f,k) => tone(f, .12, {at:k*.05, vol:.12})); }
  };
  /* Level geschafft: 8-Bit-Fanfare – schnelles Arpeggio nach oben, dann Akkord mit Chip-Arpeggio und Vibrato */
  function clear(delay){
    const a = ctx(); if (!a || muted) return; const at = delay || 0, N = m => 440*Math.pow(2, (m - 69)/12);
    [60,64,67,72,76,79,84,88].forEach((m, k) => tone(N(m), .07, {at:at + k*.045, vol:.13, type:"pulse12"}));
    [[67,71,74],[69,72,76],[71,74,79]].forEach((ch, c) => { const t0 = at + .42 + c*.16, len = c === 2 ? .9 : .15;
      for (let i = 0; i*.02 < len; i++) tone(N(ch[i % 3] + 12), .022, {at:t0 + i*.02, vol:.09, type:"pulse25", att:.002});
      tone(N(ch[0] - 12), len, {at:t0, vol:.22, type:"triangle"}); });
    tone(N(91), .9, {at:at + .74, vol:.08, type:"pulse12", vib:1});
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

  /* Musik im 8-Bit-Keygen-Stil: rasende Akkord-Arpeggios, Pulswellen-Lead mit Vibrato, hüpfender Bass, Echo.
     prog: ein Akkord pro Takt [Grundton, Art]; mel: Achtel (0 = Pause, -1 = halten), alles selbst komponiert. */
  const N = s => 440 * Math.pow(2, (s - 69)/12);
  const CH = {M:[0,4,7], m:[0,3,7], s:[0,5,7], m7:[0,3,7,10], M7:[0,4,7,11]};
  const SONGS = {
    happy: {bpm:140, prog:[[60,"M"],[57,"m"],[53,"M"],[55,"M"]],
      mel:[72,-1,76,79,-1,76,74,72, 69,-1,72,76,-1,74,72,69, 65,69,72,-1,77,-1,76,74, 74,-1,71,-1,67,71,74,79]},
    cool:  {bpm:132, prog:[[57,"m"],[53,"M"],[48,"M"],[55,"M"]],
      mel:[76,-1,-1,72,74,-1,76,79, 77,-1,76,74,72,-1,69,-1, 72,-1,74,76,-1,79,-1,76, 74,-1,71,-1,74,76,74,71]},
    fly:   {bpm:124, prog:[[62,"M"],[59,"m"],[55,"M"],[57,"s"]],
      mel:[78,-1,81,-1,83,81,78,-1, 76,-1,78,74,-1,71,-1,74, 71,74,79,-1,78,-1,76,74, 76,-1,-1,-1,69,73,76,81]},
    boss:  {bpm:156, prog:[[52,"m"],[52,"m"],[48,"M"],[50,"M"],[52,"m"],[52,"m"],[53,"M"],[47,"M"]],
      mel:[76,0,76,79,0,76,74,0, 76,0,83,-1,81,79,78,0, 76,0,76,79,0,81,83,0, 84,-1,83,-1,81,-1,78,-1,
           76,0,76,79,0,76,74,0, 76,0,83,-1,84,86,88,0, 89,-1,88,86,84,-1,83,81, 83,-1,-1,-1,80,-1,83,-1]},
    chef:  {bpm:168, prog:[[50,"m"],[46,"M"],[48,"M"],[45,"M"]],
      mel:[74,77,81,0,79,77,76,74, 77,-1,74,-1,70,74,77,82, 79,-1,76,72,0,76,79,84, 81,-1,79,-1,76,-1,73,-1]}
  };
  let mus = null, echo = null;
  function music(name, shift){
    stopMusic(); const a = ctx(); if (!a || !SONGS[name]) return;
    if (!echo){ const d = a.createDelay(1), fb = a.createGain(), wet = a.createGain(); d.delayTime.value = .19; fb.gain.value = .32; wet.gain.value = .35;
      musBus.connect(d); d.connect(fb); fb.connect(d); d.connect(wet); wet.connect(master); echo = d; }
    const S = SONGS[name], sh = shift || 0, dt = 60/S.bpm/4; let step = 0, next = a.currentTime + .1;
    const play = () => {
      if (!ac) return;
      while (next < ac.currentTime + .25){
        const at = next - ac.currentTime, bars = S.prog.length, bar = Math.floor(step/16) % bars, [root, kind] = S.prog[bar], tones = CH[kind], s16 = step % 16;
        /* Arpeggio: jede Sechzehntel springt im 50-Hz-Takt durch die Akkordtöne */
        for (let i = 0; i < 3; i++) tone(N(root + 12 + tones[(i + s16) % tones.length] + sh), .02, {at:at + i*dt/3, vol:.22, type:"pulse25", att:.002, bus:musBus});
        /* Bass: Grundton und Oktave im Wechsel */
        if (s16 % 2 === 0) tone(N(root - 12 + (s16 % 4 ? 12 : 0) + sh), dt*1.7, {at, vol:.55, type:"triangle", bus:musBus});
        /* Lead in Achteln */
        if (step % 2 === 0){ const mi = (step/2) % S.mel.length, m = S.mel[mi];
          if (m > 0){ let len = 1; while (S.mel[(mi + len) % S.mel.length] === -1 && len < 8) len++;
            tone(N(m + sh), dt*2*len*.95, {at, vol:.26, type:"pulse12", vib:len > 1, bus:musBus}); } }
        /* Schlagzeug: Kick auf 1 und 3, Snare auf 2 und 4, Hi-Hat dazwischen */
        if (s16 % 8 === 0) tone(150, .12, {at, to:40, vol:.7, type:"sine", bus:musBus});
        if (s16 % 8 === 4) drum(at, 1800, .12, .35);
        if (s16 % 2 === 1) drum(at, 8000, .03, .12);
        next += dt; step++;
      }
    };
    play(); mus = setInterval(play, 50);
  }
  function drum(at, f, len, vol){ const t = ac.currentTime + at, s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; fl.type = "highpass"; fl.frequency.value = f;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(fl); fl.connect(g); g.connect(musBus); s.start(t, Math.random()*.5); s.stop(t + len + .02); }
  function stopMusic(){ if (mus){ clearInterval(mus); mus = null; } }
  function setMuted(m){ muted = m; localStorage.setItem("gurke-mute", m ? "1" : "0"); if (master) master.gain.value = m ? 0 : .9; }
  return {
    sfx: n => { try { SFX[n] && SFX[n](); } catch(e) {} },
    clear, engine, engineOff, music, stopMusic, setMuted, get muted(){ return muted; }, ctx
  };
})();
