/* Rette die Gurke – kleiner Tracker im FastTracker-Stil.
   Rendert jedes Stück einmal in einen Puffer (22 kHz, ohne Glättung) und spielt ihn als Schleife.
   Wie ein Tracker: Zeilen und Ticks (6 Ticks pro Zeile), Effekte springen pro Tick
   (Arpeggio 0xy, gestuftes Vibrato, Lautstärke-Hüllkurven, Pitch-Zap beim Bass, Trommeln aus Tabellen),
   winzige geloopte 32er-Wellenformen mit Pulsbreiten-Modulation, harte Stereo-Kanäle und ein Echo-Kanal.
   Alle Melodien sind eigene Kompositionen.

   Notation pro Takt (16 Zeilen):
   mel:  0-9 a-e = Tonleiterstufe ab Lead-Grundton, A-G = eine Oktave tiefer, "." = halten, "-" = aus
   bass: x = Akkordgrundton, o = Oktave höher, f = Quinte, "." halten, "-" aus
   drum: k Kick, s Snare, h Hihat, K Kick+Hihat, S Snare+Hihat, c Crash, "." nichts
   arp:  x = Akkord neu anschlagen */
const TRACKER = (() => {
  const SR = 22050;
  const SCALE = { maj:[0,2,4,5,7,9,11], min:[0,2,3,5,7,8,10], hm:[0,2,3,5,7,8,11] };
  const deg = (sc, d) => { const s = SCALE[sc]; return Math.floor(d/7)*12 + s[((d % 7) + 7) % 7]; };
  const ch2d = c => c >= "0" && c <= "9" ? +c : c >= "a" && c <= "e" ? 10 + c.charCodeAt(0) - 97 : c >= "A" && c <= "G" ? c.charCodeAt(0) - 65 - 7 : null;
  const hz = n => 440*Math.pow(2, (n - 69)/12);

  const SONGS = {
    happy: { bpm:150, key:60, sc:"maj", prog:[0,4,5,3, 0,4,3,4],
      mel:["4.4.5.4.2...0.2.","1...4.1.-.1.2.3.","2...0.2.5...4.2.","3.....2.3.5.7...",
           "7...6.7.9...7.6.","6...4.6.8.....6.","5...3.5.7.5.3.2.","1...4...6.....-."],
      bass:"x.-xo-x.-xo-x.f.", drum:"K.h.S.hhK.hKS.hh", arp:"x.......x...x..." },
    cool:  { bpm:146, key:57, sc:"min", prog:[0,5,2,6, 0,3,5,6],
      mel:["4.....7.6.4.2.4.","5.....4.2...0...","2.4.6.9.....7.6.","6.....8.6...4...",
           "4.7.b...9.7.9.7.","a.....9.7...5...","7.9.7.5.4...5.4.","6...........-..."],
      bass:"x-xo-xx-o-x-xo-o", drum:"K.hhS.hhK.KhS.hh", arp:"x.....x.....x..." },
    fly:   { bpm:136, key:62, sc:"min", prog:[0,6,5,6, 3,5,6,6],
      mel:["4.......2...4.7.","6.......8...6.4.","5.......7...9...","8.......6.......",
           "a.......9...7...","9.......7...5.4.","4...5...7...9...","8.............-."],
      bass:"x.....o.x...f...", drum:"K...S..hK.K.S..h", arp:"x.......x......." },
    boss:  { bpm:160, key:52, sc:"hm", prog:[0,0,5,5, 3,3,4,4],
      mel:["7-7-6-7-4---2-4-","7-7-9-7-6---4-2-","5-5-4-5-7---5-4-","2-4-5-7-9---7---",
           "a-a-9-a-7---5-3-","a-c-a-9-7---9---","6-6-4-6-8---6-4-","4-6-8-b-d-b-8-6-"],
      bass:"xoxoxoxoxoxoxoxo", drum:"K.hKS.hhK.hKS.hS", arp:"x...x...x...x..." },
    chef:  { bpm:174, key:50, sc:"hm", prog:[0,5,3,4, 0,5,3,4],
      mel:["7.4.7.9.a.9.7.4.","5.7.9.c.9.7.5.4.","3.5.7.a.7.5.3.2.","1.4.6.8.b.8.6.4.",
           "e.c.b.9.7.9.b.c.","c.9.7.5.4.5.7.9.","a.c.e.c.a.9.7.5.","b...8...6...4.6."],
      bass:"xxoxxxoxxxoxxoxo", drum:"KhSKKhShKhSKKhSS", arp:"x.x.x.x.x.x.x.x." }
  };

  /* Akkord zur Stufe: Terz und Quinte aus der Tonleiter, als Arpeggio-Offsets 0xy */
  function chord(sc, d){ const r = deg(sc, d); return [0, deg(sc, d + 2) - r, deg(sc, d + 4) - r]; }

  function render(name, shift){
    const S = SONGS[name]; if (!S) return null;
    const TPR = 6, rowLen = 60/S.bpm/4, tickN = Math.round(SR*rowLen/TPR);
    const bars = S.prog.length, rows = bars*2*16;           /* A und A' (zweiter Durchgang voller) */
    const total = rows*TPR*tickN, L = new Float32Array(total), R = new Float32Array(total);
    const key = S.key + (shift || 0);
    /* Kanäle */
    const lead = {ph:0, n:0, on:0, t:0, v:0}, echo = {ph:0, n:0, on:0, t:0, v:0}, bass = {ph:0, n:0, on:0, t:0}, arp = {ph:0, t:99, ch:[0,0,0], r:0};
    const kick = {ph:0, t:99}, snare = {t:99, ph:0}, hat = {t:99, crash:0, ct:99};
    let lfsr = 0x7ace, nz = 0, nzc = 0, gt = 0;
    const events = [];                                       /* Lead-Ereignisse je Zeile, fürs Echo */
    for (let row = 0; row < rows; row++){
      const pass = row >= rows/2 ? 1 : 0, r16 = row % 16, bar = Math.floor(row/16) % bars, barAbs = Math.floor(row/16);
      const root = deg(S.sc, S.prog[bar]), fill = bar === bars - 1 && r16 >= 12;
      /* Lead */
      const mc = S.mel[bar][r16]; let ev = null;
      if (mc === "-") ev = "off"; else if (mc !== ".") { const d = ch2d(mc); if (d !== null) ev = key + 12 + deg(S.sc, d) + (pass && bar >= 4 ? 0 : 0); }
      events.push(ev);
      const apply = (c, e) => { if (e === "off") c.on = 0; else if (e !== null){ c.n = e; c.on = 1; c.t = 0; } };
      apply(lead, ev); apply(echo, row >= 3 ? events[row - 3] : null);
      /* Bass */
      const bc = S.bass[r16];
      if (bc === "-") bass.on = 0; else if (bc !== "."){ bass.n = key - 12 + root + (bc === "o" ? 12 : bc === "f" ? 7 : 0); bass.on = 1; bass.t = 0; }
      /* Arpeggio */
      if (S.arp[r16] === "x" || (pass && r16 % 2 === 0)){ arp.t = 0; arp.ch = chord(S.sc, S.prog[bar]); arp.n = key + root; }
      /* Drums */
      let dc = fill ? (r16 % (S.bpm > 155 ? 1 : 2) === 0 ? "s" : ".") : S.drum[r16];
      if (r16 === 0 && bar === 0 && barAbs > 0) hat.ct = 0;
      if (pass && r16 === 0 && bar === 4) hat.ct = 0;
      if (dc === "k" || dc === "K") kick.t = 0;
      if (dc === "s" || dc === "S") { snare.t = 0; snare.acc = fill ? .55 + (r16 - 12)*.15 : 1; }
      if (dc === "h" || dc === "K" || dc === "S" || (pass && dc === "." && r16 % 2 === 1)) hat.t = 0;

      for (let tk = 0; tk < TPR; tk++, gt++){
        /* pro Tick: Frequenzen, Lautstärken, Pulsbreiten berechnen (gestuft wie im Tracker) */
        const duty = .27 + .19*Math.sin(gt*.045);
        const vibOf = c => c.t >= 14 ? .28*Math.sin((c.t - 14)*.95) : 0;
        const leadF = lead.on || lead.v > 0 ? hz(lead.n + (lead.t === 0 ? 12 : 0) + vibOf(lead)) : 0;
        lead.v = lead.on ? Math.max(.62, 1 - lead.t*.03) : Math.max(0, lead.v - .3);
        const echoF = echo.on || echo.v > 0 ? hz(echo.n + vibOf(echo)) : 0;
        echo.v = echo.on ? Math.max(.62, 1 - echo.t*.03) : Math.max(0, echo.v - .3);
        const bassF = hz(bass.n + (bass.t === 0 ? 12 : bass.t === 1 ? 5 : 0));
        const bassV = bass.on ? Math.max(.65, 1 - bass.t*.05) : 0;
        const arpF = hz(arp.n + 12 + arp.ch[gt % 3] + (pass && Math.floor(gt/3) % 2 ? 12 : 0));
        const arpV = Math.max(0, (pass ? .9 : .75) - arp.t*(pass ? .035 : .06));
        const KF = [190, 120, 80, 58, 46, 40, 36], KV = [1, .95, .8, .6, .38, .18, .05];
        const kF = kick.t < KF.length ? KF[kick.t] : 0, kV = kick.t < KV.length ? KV[kick.t] : 0;
        const SV = [1, .78, .58, .42, .28, .16, .08, .03], sV = snare.t < SV.length ? SV[snare.t]*(snare.acc || 1) : 0;
        const sF = snare.t === 0 ? 260 : snare.t === 1 ? 180 : 0;
        const hV = hat.t === 0 ? .55 : hat.t === 1 ? .2 : 0, cV = hat.ct < 40 ? .5*(1 - hat.ct/40) : 0;
        const nzRate = snare.t < 8 ? 7 : 1;                  /* Snare-Rauschen etwas tiefer (Sample-and-Hold) */

        const o = (row*TPR + tk)*tickN;
        for (let i = 0; i < tickN; i++){
          let l = 0, r = 0, v;
          /* Lead: 32er-Pulswelle mit PWM, links */
          if (lead.v > 0 && leadF){ lead.ph = (lead.ph + leadF/SR) % 1; v = ((lead.ph*32) | 0) < duty*32 ? 1 : -1; v *= lead.v*.2; l += v*.75; r += v*.35; }
          if (echo.v > 0 && echoF){ echo.ph = (echo.ph + echoF/SR) % 1; v = ((echo.ph*32) | 0) < (.5 - duty*.6)*32 ? 1 : -1; v *= echo.v*.07; l += v*.25; r += v*.8; }
          /* Bass: Rechteck mit Oktave-Zap, Mitte */
          if (bassV){ bass.ph = (bass.ph + bassF/SR) % 1; v = ((bass.ph*32) | 0) < 16 ? 1 : -1; v *= bassV*.2; l += v; r += v; }
          /* Arpeggio: dünne 12,5-%-Welle, rechts */
          if (arpV > 0){ arp.ph = (arp.ph + arpF/SR) % 1; v = ((arp.ph*32) | 0) < 4 ? 1 : -.15; v *= arpV*.12; l += v*.35; r += v*.8; }
          /* Kick */
          if (kV){ kick.ph = (kick.ph + kF/SR) % 1; v = (kick.ph < .5 ? 1 : -1)*kV*.34; l += v; r += v; }
          /* Rauschen (8-Bit-LFSR) für Snare, Hihat, Crash */
          if (sV || hV || cV){ if (++nzc >= (sV ? nzRate : 1)){ nzc = 0; const bit = ((lfsr >> 0) ^ (lfsr >> 1)) & 1; lfsr = (lfsr >> 1) | (bit << 14); nz = (lfsr & 1) ? 1 : -1; }
            v = nz*(sV*.22 + hV*.07 + cV*.08); l += v; r += v;
            if (sF){ snare.ph = (snare.ph + sF/SR) % 1; v = (snare.ph < .5 ? 1 : -1)*sV*.12; l += v; r += v; } }
          L[o + i] = l; R[o + i] = r;
        }
        lead.t++; echo.t++; bass.t++; arp.t++; kick.t++; snare.t++; hat.t++; hat.ct++;
      }
    }
    let pk = 0; for (let i = 0; i < total; i++) pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i]));
    const k = pk > 0 ? .9/pk : 1; for (let i = 0; i < total; i++){ L[i] *= k; R[i] *= k; }
    return {L, R, sr:SR};
  }
  return { render, SONGS };
})();
