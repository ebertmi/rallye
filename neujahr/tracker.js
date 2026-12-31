/* Rette die Gurke – kleiner Chiptune-Tracker.
   Klangvorbild (nur Klang und Spielweise, keine Melodien übernommen): FamiTracker/NES mit VRC6 (Dubmood),
   C64-SID-Treiber und FastTracker-2-Chipmodule. Was davon nachgebaut ist:
   - Bass: 16tel-Oktav-Bass, Pulsbreite wechselt bei jedem Ton (50 / 37,5 / 25 / 12,5 %), Lautstärke rutscht
     pro Frame nach unten, kurze Pausen vor dem nächsten Ton, darunter ein NES-Dreieck (4-Bit-Treppe).
   - Akkord: durchlaufendes 0xy-Arpeggio (ein Ton pro Frame, 60 Hz) und ein „pumpender“ Akkord
     (VRC6-Treppen-Sägezahn + dünner Puls: laut anschlagen, dann leise halten).
   - Lead: Puls mit langsamer Pulsbreiten-Modulation, Vibrato, Portamento zwischen gebundenen Tönen,
     ausklingende lange Töne, 1 Frame Rauschen am Tonanfang (SID-Trick), dazu ein Stereo-Echo-Kanal.
   - Drums: Kick als Dreieck mit Pitch-Drop, Snare = NES-Rauschen + fallender Rechteckton, Hihat = kurzes Rauschen.
   Alles wird pro Frame (60 Hz) berechnet, wie es ein Tracker-Player tut, und einmal in einen Puffer gerendert.

   Notation pro Takt (16 Zeilen = 16tel):
   mel:  0-9 a-e = Tonleiterstufe ab Lead-Grundton, A-G = eine Oktave tiefer, "." halten, "-" aus
   bass: x Grundton, o Oktave, f Quinte, q Quarte, s kleine Septime, "." halten, "-" aus
   drum: k Kick, s Snare, h Hihat, K Kick+Hihat, S Snare+Hihat, "." nichts */
const TRACKER = (() => {
  const SR = 32000, FPS = 60, SPF = SR/FPS;
  const SCALE = { maj:[0,2,4,5,7,9,11], min:[0,2,3,5,7,8,10], hm:[0,2,3,5,7,8,11] };
  const deg = (sc, d) => { const s = SCALE[sc]; return Math.floor(d/7)*12 + s[((d % 7) + 7) % 7]; };
  const ch2d = c => c >= "0" && c <= "9" ? +c : c >= "a" && c <= "e" ? 10 + c.charCodeAt(0) - 97 : c >= "A" && c <= "G" ? c.charCodeAt(0) - 65 - 7 : null;
  const hz = n => 440*Math.pow(2, (n - 69)/12);
  const q4 = v => Math.round(Math.max(0, Math.min(1, v))*15)/15;          /* 4-Bit-Lautstärke wie beim NES */

  /* groove: Frames pro Zeile (abwechselnd, wie FamiTracker-Grooves) */
  const SONGS = {
    /* „happy“ = Chiphop-Groove (Stilvorbild: Chicago chiphop): Shuffle, Kick + Snare auf 2/4, Bass greift zwischen die Kicks,
       kurze Akkord-Stabs auf den Off-Beats, hüpfende Staccato-Melodie, weiche Fläche. Eigene Melodie. */
    happy: { groove:[7,5], key:55, sc:"min", prog:[0,5,2,6, 0,5,3,4], bgate:3, stab:"..x...x...x...x.", pad:1,
      mel:["9--7--4-7-9-----","9--7--5-7-4-2---","6--4--2-4-6-9---","8--6--a-8-6-4-6-",
           "b--9--7-9-b-e---","c--b--9-7-9-c---","a-c-a-9-7-9-a---","b---9---8---7-8-"],
      bass:"-xoxoxox-xoxoxox", drum:"K.h.S.h.K.hKS.h." },
    /* „silvester“ = Neujahrsgruß (neujahr.html): gleicher Chiphop-Groove wie „happy“, aber in Dur und festlich.
       form: Melodie kommt gleich nach dem Intro. Eigene Melodie. */
    silvester: { groove:[7,5], key:53, sc:"maj", prog:[3,4,2,5, 3,4,0,0], bgate:3, stab:"..x...x...x..x..", pad:1, form:["B","A","B2"],
      mel:["a--9-7--5-7-9---","b--a-8--6-8-b---","9--8-6--4-6-9---","c--b-9--7---9-b-",
           "c-a--c-e-c--a-9-","b-8--b-d-b--8-6-","9--7-4-7-9-b-9--","7-----4-7-9-b---"],
      bass:"x-xo-xfxx-xo-fxo", drum:"K.h.S.hkK.hKS.hh" },
    cool:  { groove:[7,6], key:57, sc:"min", prog:[0,5,2,6, 0,3,5,6],
      mel:["4.....7.6.4.2.4.","5.....4.2...0...","2.4.6.9.....7.6.","6.....8.6...4...",
           "4.7.b...9.7.9.7.","a.....9.7...5...","7.9.7.5.4...5.4.","6...........-..."],
      bass:"xfx-qx-sxo-xfxqf", drum:"K.hhS.hhK.KhS.hh" },
    fly:   { groove:[7,7], key:62, sc:"min", prog:[0,6,5,6, 3,5,6,6],
      mel:["4.......2...4.7.","6.......8...6.4.","5.......7...9...","8.......6.......",
           "a.......9...7...","9.......7...5.4.","4...5...7...9...","8.............-."],
      bass:"x.-xo-x.-xo-x.f.", drum:"K...S..hK.K.S..h" },
    boss:  { groove:[5,5], key:52, sc:"hm", prog:[0,0,5,5, 3,3,4,4],
      mel:["7-7-6-7-4---2-4-","7-7-9-7-6---4-2-","5-5-4-5-7---5-4-","2-4-5-7-9---7---",
           "a-a-9-a-7---5-3-","a-c-a-9-7---9---","6-6-4-6-8---6-4-","4-6-8-b-d-b-8-6-"],
      bass:"xoxoxoxoxoxoxoxo", drum:"K.hKS.hhK.hKS.hS" },
    chef:  { groove:[5,4], key:50, sc:"hm", prog:[0,5,3,4, 0,5,3,4],
      mel:["7.4.7.9.a.9.7.4.","5.7.9.c.9.7.5.4.","3.5.7.a.7.5.3.2.","1.4.6.8.b.8.6.4.",
           "e.c.b.9.7.9.b.c.","c.9.7.5.4.5.7.9.","a.c.e.c.a.9.7.5.","b...8...6...4.6."],
      bass:"xxoxxxoxxxoxxoxo", drum:"KhSKKhShKhSKKhSS" }
  };
  const BOFF = {x:0, o:12, f:7, q:5, s:10};
  const DUTY = [16, 12, 8, 4];                                                 /* Bass-Pulsbreiten in 32steln */
  const NOISE_P = [4,8,16,32,64,96,128,160,202,254,380,508,762,1016,2034,4068]; /* NES-Rausch-Perioden (CPU-Takte) */

  function chordOf(sc, d){ const r = deg(sc, d); return [0, deg(sc, d + 2) - r, deg(sc, d + 4) - r]; }

  function render(name, shift){
    const S = SONGS[name]; if (!S) return null;
    const bars = S.prog.length, key = S.key + (shift || 0);
    /* Abschnitte: Intro (2 Takte, nur einmal), A (Groove), B (Melodie), B2 (Melodie + Echo + hohes Arpeggio) */
    const plan = [];
    for (let b = 0; b < 2; b++) plan.push({sec:"intro", bar:b === 0 ? 0 : bars - 1});
    for (const sec of S.form || ["A", "B", "B2"]) for (let b = 0; b < bars; b++) plan.push({sec, bar:b});
    const rowsTotal = plan.length*16, rowFr = r => S.groove[r % S.groove.length];
    let framesTotal = 0, loopFrame = 0; for (let r = 0; r < rowsTotal; r++){ if (r === 32) loopFrame = framesTotal; framesTotal += rowFr(r); }
    const N = Math.round(framesTotal*SPF), L = new Float32Array(N), R = new Float32Array(N);

    /* Zustände */
    const bass = {n:0, on:0, t:0, duty:16, ph:0, tph:0, k:0, gap:99};
    const lead = {n:0, cur:0, on:0, t:0, ph:0, slideFrom:null};
    const echo = {n:0, on:0, t:0, ph:0};
    const arp = {ph:0, st:99}, pump = {t:99, ph:0, sph:0}, rise = {ph:0};
    const kick = {t:99, ph:0}, snare = {t:99, ph:0}, hat = {t:99, open:0};
    let lfsr = 1, nzAcc = 0, nzOut = 1, gf = 0, si = 0, hp = 0, hpPrev = 0, lpL = 0, lpR = 0;
    const leadEv = [];

    for (let row = 0; row < rowsTotal; row++){
      const P = plan[row >> 4], r16 = row & 15, bar = P.bar, sec = P.sec;
      const root = deg(S.sc, S.prog[bar]), ch = chordOf(S.sc, S.prog[bar]);
      const lastBar = (sec === "B2" && bar === bars - 1) || (sec === "intro" && row >= 16);
      const fill = lastBar && r16 >= 12;

      /* Lead */
      let ev = null;
      if (sec === "B" || sec === "B2"){ const mc = S.mel[bar][r16];
        if (mc === "-") ev = "off"; else if (mc !== "."){ const d = ch2d(mc); if (d !== null) ev = key + 12 + deg(S.sc, d); } }
      leadEv.push(ev);
      if (ev === "off") lead.on = 0;
      else if (ev !== null){ lead.slideFrom = lead.on && Math.abs(ev - lead.n) <= 5 ? lead.cur : null; lead.n = ev; lead.on = 1; lead.t = 0; }
      const eev = row >= 3 ? leadEv[row - 3] : null;
      if (sec === "B2"){ if (eev === "off") echo.on = 0; else if (eev !== null){ echo.n = eev; echo.on = 1; echo.t = 0; } } else echo.on = 0;

      /* Bass */
      const bc = S.bass[r16];
      if (bc === "-") bass.on = 0;
      else if (bc !== "."){ bass.n = key - 24 + root + 12 + (BOFF[bc] || 0); bass.on = 1; bass.t = 0; bass.duty = DUTY[bass.k++ % 4]; }
      /* kurze Note, wenn danach "-" oder ein neuer Ton kommt: Lücke vor dem nächsten Ton (Note-Off wie im Tracker) */
      const nx = S.bass[(r16 + 1) & 15]; bass.gap = nx === "-" ? 3 : nx === "." ? 99 : rowFr(row) - 1; if (S.bgate) bass.gap = Math.min(bass.gap, S.bgate);

      /* Pump-Akkord auf Achteln, Arpeggio läuft immer */
      if (S.pad ? r16 === 0 : r16 % 2 === 0 && sec !== "B2") pump.t = 0;
      if (S.stab && S.stab[r16] === "x" && sec !== "intro") arp.st = 0;
      const introFade = sec === "intro" ? Math.min(1, (row + 1)/32) : 1;

      /* Drums */
      let dc = sec === "intro" ? (row >= 24 && r16 % 2 === 0 ? "s" : r16 % 4 === 2 ? "h" : ".") : fill ? (r16 % (rowFr(row) <= 5 ? 1 : 2) === 0 ? "s" : "h") : S.drum[r16];
      if (dc === "k" || dc === "K") kick.t = 0;
      if (dc === "s" || dc === "S"){ snare.t = 0; snare.acc = fill ? .6 + (r16 - 12)*.13 : 1; }
      if (dc === "h" || dc === "K" || dc === "S" || (sec === "B2" && dc === "." && r16 % 2 === 1)){ hat.t = 0; hat.open = r16 === 14 && sec !== "intro" ? 1 : 0; }
      if (r16 === 0 && (sec !== "intro") && (bar === 0 || bar === 4)) { hat.t = 0; hat.open = 2; }

      for (let fr = 0; fr < rowFr(row); fr++, gf++){
        /* ---------- pro Frame: Register berechnen ---------- */
        /* Bass: Lautstärke rutscht runter (Axy), Lücke vor dem nächsten Ton, Dreieck darunter */
        const bOn = bass.on && bass.t < bass.gap;
        const bV = bOn ? q4(.95 - bass.t*.035) : 0, bF = hz(bass.n), triOn = bOn && kick.t > 4;
        const bClick = bOn && bass.t === 0;                                   /* SID: 1 Frame Rauschen am Anfang */
        /* Arpeggio 0xy: ein Ton pro Frame */
        const arpN = key + 12 + root + ch[gf % 3] + (sec === "B2" ? 12 : 0);
        const arpV = S.stab ? (arp.st < 11 ? q4(.62 - arp.st*.04) : 0) : q4((sec === "intro" ? 0 : sec === "A" ? .42 : .34)*(gf % 3 === 0 ? 1 : .85));
        /* Pump: laut anschlagen, dann leise */
        const pV = q4((S.pad ? Math.max(.1, .3 - pump.t*.0025) : pump.t < 3 ? .5 : .16)*introFade);
        const pN = key + root + ch[1] + 12, sN = key + root + ch[2] + 12;
        /* Lead: Portamento, Vibrato, Ausklingen, PWM */
        let lF = 0, lV = 0, lDuty = 13 + 4*Math.sin(gf*.035);
        if (lead.on || lead.t < 2){
          let n = lead.n;
          if (lead.slideFrom !== null && lead.t < 4) n = lead.slideFrom + (lead.n - lead.slideFrom)*(lead.t + 1)/4;
          n += lead.t > 8 ? .18*Math.sin((lead.t - 8)*.7) : 0;               /* 4xy-Vibrato */
          lead.cur = n; lF = hz(n);
          lV = lead.on ? q4(lead.t < 12 ? .9 : Math.max(.45, .9 - (lead.t - 12)*(lead.t - 12)*.0009)) : 0;
          if (lead.t === 0) lDuty = 4;                                        /* dünner Anschlag */
        }
        const lClick = lead.on && lead.t === 0;
        const eF = echo.on ? hz(echo.n + (echo.t > 8 ? .18*Math.sin((echo.t - 8)*.7) : 0)) : 0, eV = echo.on ? q4(.38*Math.max(.5, 1 - echo.t*.01)) : 0;
        /* Riser im letzten Takt vor der Schleife */
        const rV = lastBar ? q4(.25*r16/15) : 0, rF = hz(key - 12 + root + 24*(r16*rowFr(row) + fr)/(16*rowFr(row)));
        /* Drums */
        const KF = [170, 120, 85, 62, 50, 44], kF = kick.t < KF.length ? KF[kick.t] : 0;
        const SV = [1, .85, .65, .5, .38, .27, .18, .1, .05], sV = snare.t < SV.length ? SV[snare.t]*snare.acc : 0;
        const sToneF = snare.t === 0 ? 330 : snare.t === 1 ? 262 : snare.t === 2 ? 196 : 0;
        const HV = hat.open === 2 ? [.6,.5,.42,.36,.3,.25,.2,.16,.12,.09,.06,.04] : hat.open ? [.55,.45,.35,.25,.15,.08] : [.75,.5,.25,.25,.12];
        const hV = hat.t < HV.length ? HV[hat.t] : 0;
        const nPer = sV ? NOISE_P[snare.t < 2 ? 4 : 6] : bClick || lClick ? NOISE_P[3] : NOISE_P[2], nV = Math.max(sV*.9, hV*.5, bClick ? .35 : 0, lClick ? .25 : 0);
        const nStep = 1789773/nPer/SR;

        /* ---------- Samples dieses Frames ---------- */
        const bS = bF/SR, aS = hz(arpN)/SR, pS = hz(pN)/SR, sS = hz(sN)/SR, lS = lF/SR, eS = eF/SR, rS = rF/SR, kS = kF/SR, tS = sToneF/SR;
        const end = Math.min(N, Math.round((gf + 1)*SPF));
        for (; si < end; si++){
          let l = 0, r = 0, v;
          if (bV){ bass.ph += bS; if (bass.ph >= 1) bass.ph -= 1; v = ((bass.ph*32) | 0) < bass.duty ? 1 : -1; v *= bV*.17; l += v; r += v; }
          if (triOn){ bass.tph += bS; if (bass.tph >= 1) bass.tph -= 1; const st = (bass.tph*32) | 0; v = ((st < 16 ? 15 - st : st - 16)/7.5 - 1)*.2; l += v; r += v; }
          if (arpV){ arp.ph += aS; if (arp.ph >= 1) arp.ph -= 1; v = ((arp.ph*32) | 0) < 8 ? 1 : -1; v *= arpV*.09; l += v*.45; r += v*.85; }
          if (pV){ pump.ph += pS; if (pump.ph >= 1) pump.ph -= 1; v = ((pump.ph*32) | 0) < 4 ? 1 : -1; v *= pV*.08; l += v*.8; r += v*.4;
            pump.sph += sS; if (pump.sph >= 1) pump.sph -= 1; v = ((((pump.sph*7) | 0)*6)/21 - 1)*pV*.09; l += v*.4; r += v*.8; }  /* VRC6-Treppen-Säge */
          if (lV){ lead.ph += lS; if (lead.ph >= 1) lead.ph -= 1; v = ((lead.ph*32) | 0) < lDuty ? 1 : -1; v *= lV*.15; l += v*.8; r += v*.45; }
          if (eV){ echo.ph += eS; if (echo.ph >= 1) echo.ph -= 1; v = ((echo.ph*32) | 0) < 8 ? 1 : -1; v *= eV*.15; l += v*.3; r += v*.85; }
          if (rV){ rise.ph += rS; if (rise.ph >= 1) rise.ph -= 1; v = ((rise.ph*32) | 0) < 6 ? 1 : -1; v *= rV*.1; l += v*.6; r += v*.6; }
          if (kF){ kick.ph += kS; if (kick.ph >= 1) kick.ph -= 1; const st = (kick.ph*32) | 0; v = ((st < 16 ? 15 - st : st - 16)/7.5 - 1)*.42; l += v; r += v; }
          if (sToneF){ snare.ph += tS; if (snare.ph >= 1) snare.ph -= 1; v = (snare.ph < .5 ? 1 : -1)*sV*.13; l += v; r += v; }
          if (nV){ nzAcc += nStep; while (nzAcc >= 1){ nzAcc -= 1; const fb = (lfsr ^ (lfsr >> 1)) & 1; lfsr = (lfsr >> 1) | (fb << 14); nzOut = lfsr & 1 ? -1 : 1; }
            v = nzOut*q4(nV)*.13; l += v*.95; r += v; }
          /* NES-artige Ausgangsfilter: Hochpass ~90 Hz, sanfter Tiefpass */
          const m = (l + r)*.5; hp = .983*(hp + m - hpPrev); hpPrev = m; const dc = m - hp;
          l -= dc; r -= dc; lpL += (l - lpL)*.72; lpR += (r - lpR)*.72;
          L[si] = lpL; R[si] = lpR;
        }
        arp.st++; bass.t++; lead.t++; echo.t++; pump.t++; kick.t++; snare.t++; hat.t++;
      }
    }
    let pk = 0; for (let i = 0; i < N; i++) pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i]));
    const k = pk > 0 ? .9/pk : 1; for (let i = 0; i < N; i++){ L[i] *= k; R[i] *= k; }
    return {L, R, sr:SR, loop:Math.round(loopFrame*SPF)/SR};
  }
  return { render, SONGS };
})();

/* Im Web Worker: Stücke im Hintergrund rendern, damit das Spiel beim Levelstart nicht hängt */
if (typeof WorkerGlobalScope !== "undefined" && self instanceof WorkerGlobalScope){
  self.onmessage = e => { const {id, name, shift} = e.data; const r = TRACKER.render(name, shift);
    self.postMessage({id, L:r.L, R:r.R, sr:r.sr, loop:r.loop}, [r.L.buffer, r.R.buffer]); };
}
