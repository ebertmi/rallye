/* Lauf-Logik für den Golden-Test: wird per page.evaluate im Browser ausgeführt. */
export const FRAMES = 1500;
export const SNAP_EVERY = 30;
export const SHOT_FRAMES = [1, 750, 1500];

/* Läuft im Browser: darf nichts aus Node verwenden, alle Hilfen sind lokal. */
export function runInPage({ n, FRAMES, SNAP_EVERY, SHOT_FRAMES, PARITY }) {
  __seed(n);
  play(n);
  const g = __game,
    d = g.debug,
    L = levelByN(n);
  const kind = L.boss ? "boss" : L.mode || "run";
  if (PARITY && !d.nativeViewCount) return { id: L.id, skipped: true }; /* Level ohne Phaser-Ansichten */

  const KEYS = [
    "player",
    "car",
    "cameraX",
    "cameraY",
    "frame",
    "dead",
    "finished",
    "deaths",
    "gravityDir",
    "wind",
    "slow",
    "door",
    "boss",
    "projectiles",
    "foes",
    "crushers",
    "spikes",
    "saws",
    "birds",
    "tires",
    "nitroBottles",
    "megaPickup",
    "megaTimer",
    "jar",
    "jarState",
    "bulletTime",
    "bulletTimeLeft",
    "bazooka",
    "boards",
    "floors",
    "movingPlatforms",
    "flames",
    "throwers",
    "trees",
    "towers",
    "tanks",
    "droppers",
    "obstacles",
    "checkpoints",
    "pickles",
    "trampolines",
  ];
  /* Zahlen auf 3 Nachkommastellen; Funktionen weg; Tiefe begrenzt (fängt Zyklen ab) */
  const ser = (v, depth) => {
    if (typeof v === "number") return Number.isFinite(v) ? Math.round(v * 1000) / 1000 : String(v);
    if (v === null || typeof v === "boolean" || typeof v === "string") return v;
    if (typeof v !== "object" || depth > 3) return undefined;
    if (Array.isArray(v)) return v.map((x) => ser(x, depth + 1) ?? null);
    const o = {};
    for (const k of Object.keys(v).sort()) {
      const s = ser(v[k], depth + 1);
      if (s !== undefined) o[k] = s;
    }
    return o;
  };
  const snap = (f) => {
    const o = { f };
    for (const k of KEYS) {
      const s = ser(d[k], 0);
      o[k] = s === undefined ? null : s;
    }
    return o;
  };

  const snaps = [],
    shots = [];
  let rescues = 0,
    maxX = -Infinity,
    frames = 0;
  const bossHp0 = d.boss ? d.boss.hp : null;

  /* Gleichheitstest (nur mit PARITY): derselbe Zustand einmal über die Phaser-Ansichten, einmal nur mit der
     Leinwand-Schicht (alter Zeichencode). Vergleich in Feldern von CELL × CELL Pixeln: Kantenrauschen verteilt sich,
     ein fehlendes oder falsch gefärbtes Objekt macht ein Feld dicht. */
  const parity = [];
  const CELL = 16;
  const compare = (f, label) => {
    const cv = document.getElementById("cv"),
      ctx = cv.getContext("2d");
    const gameRandom = Math.random,
      runPhase = d.player.runPhase;
    Math.random = () => 0.37; /* beide Bilder mit gleichem Zeichen-Zufall (Wackeln, Flackern) */
    d.draw();
    const a = ctx.getImageData(0, 0, cv.width, cv.height).data,
      viewsPng = cv.toDataURL("image/png");
    d.player.runPhase = runPhase; /* draw zählt die Laufphase; für das zweite Bild zurück */
    d.drawLayerOnly();
    const b = ctx.getImageData(0, 0, cv.width, cv.height).data,
      layerPng = cv.toDataURL("image/png");
    Math.random = gameRandom;
    const w = cv.width,
      h = cv.height;
    /* 3 × 3 weichzeichnen: scharfe Pixelkunst (Phaser) und auf halbe Pixel verwischte Zeichnung (Schicht) gleichen sich an */
    const soften = (src) => {
      const out = new Float32Array(w * h * 4);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          let r = 0,
            g = 0,
            bl = 0,
            n = 0;
          for (let dy = -1; dy <= 1; dy++)
            for (let dx = -1; dx <= 1; dx++) {
              const qx = x + dx,
                qy = y + dy;
              if (qx < 0 || qy < 0 || qx >= w || qy >= h) continue;
              const q = (qy * w + qx) * 4;
              r += src[q];
              g += src[q + 1];
              bl += src[q + 2];
              n++;
            }
          const o = (y * w + x) * 4;
          out[o] = r / n;
          out[o + 1] = g / n;
          out[o + 2] = bl / n;
        }
      return out;
    };
    const softA = soften(a),
      softB = soften(b);
    const cols = Math.ceil(w / CELL),
      cells = new Uint16Array(cols * Math.ceil(h / CELL));
    /* Pixel p aus x gilt als gleich, wenn ein Pixel in y im Umkreis von 1 px passt (1 px Versatz, Kantenglättung) */
    const near = (x, y, p) => {
      const px = p % w,
        py = (p - px) / w;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const qx = px + dx,
            qy = py + dy;
          if (qx < 0 || qy < 0 || qx >= w || qy >= h) continue;
          const q = (qy * w + qx) * 4,
            o = p * 4;
          if (
            Math.abs(x[o] - y[q]) <= PARITY.tolerance &&
            Math.abs(x[o + 1] - y[q + 1]) <= PARITY.tolerance &&
            Math.abs(x[o + 2] - y[q + 2]) <= PARITY.tolerance
          )
            return true;
        }
      return false;
    };
    /* Die Gurke selbst (fertig geprüfte Ansicht „player“: gestufter Umhang, scharfe Pixel) ist ausgenommen,
       damit die Grenzen für alles andere streng bleiben können. Rahmen in Bildpixeln, mit Mega-Größe und Tod. */
    const dpr = w / d.viewWidth,
      pl = d.player,
      big = d.megaTimer > 0 ? 3 : 1,
      px0 = d.dead ? pl.dx : pl.x,
      py0 = d.dead ? pl.dy : pl.y,
      mask = [
        (px0 - d.cameraX - 24) * dpr,
        (py0 - d.cameraY - 24 - (big - 1) * 24) * dpr,
        (px0 - d.cameraX + 16 * big + 24) * dpr,
        (py0 - d.cameraY + 24 + 24) * dpr,
      ];
    let bad = 0;
    for (let p = 0; p < w * h; p++) {
      const x = p % w,
        y = (p - x) / w;
      if (x >= mask[0] && x <= mask[2] && y >= mask[1] && y <= mask[3]) continue;
      if (near(softA, softB, p) && near(softB, softA, p)) continue;
      bad++;
      cells[Math.floor(Math.floor(p / w) / CELL) * cols + Math.floor((p % w) / CELL)]++;
    }
    let worst = 0,
      worstAt = null;
    cells.forEach((c, k) => {
      if (c > worst) {
        worst = c;
        worstAt = [(k % cols) * CELL, Math.floor(k / cols) * CELL];
      }
    });
    const entry = { f, label, bad, share: bad / (w * h), worstCell: worst / (CELL * CELL), worstAt };
    if (entry.share > PARITY.maxShare || entry.worstCell > PARITY.maxCell) {
      entry.views = viewsPng;
      entry.layer = layerPng;
    }
    d.player.runPhase = runPhase;
    parity.push(entry);
  };

  /* Sonder-Eingaben für einzelne Level (n → Funktion, die keys setzt) */
  const SPECIAL = {
    19: (f) => {
      /* 5-3 Turm: hin und her mit kurzen Sprüngen klettert am weitesten */
      keys.R = f % 110 < 55;
      keys.L = !keys.R;
      keys.J = f % 25 < 12;
      keys.F = false;
    },
  };

  for (let f = 1; f <= FRAMES; f++) {
    frames = f;
    const B = d.boss,
      alive = B && B.hp > 0;
    if (SPECIAL[n]) SPECIAL[n](f);
    else if (kind === "run") {
      keys.R = !(f % 300 >= 240 && f % 300 < 270);
      keys.L = !keys.R;
      keys.J = f % 50 < 12;
      keys.F = f % 90 < 3;
      if (L.flip) [keys.L, keys.R] = [keys.R, keys.L]; /* Verkehrte Welt: Spiel tauscht links/rechts */
    } else if (kind === "boss" && L.mode === "fly" && alive) {
      /* Teppich-Boss: über den Boss steigen, darüber loslassen und draufsinken */
      const dx = B.x + B.w / 2 - (d.player.x + 8);
      keys.R = dx > 4;
      keys.L = dx < -4;
      keys.J = Math.abs(dx) < 14 ? false : d.player.y + 24 > B.y - 30;
      keys.F = f % 300 < 2;
    } else if (kind === "boss" && L.mode !== "fly") {
      /* Boss-Arena: zum Boss laufen und draufspringen, nach dem K.O. zur Tür */
      const dx = (alive ? B.x + B.w / 2 : d.door.x + 10) - (d.player.x + 8);
      keys.R = dx > 6;
      keys.L = dx < -6;
      keys.J = alive ? Math.abs(dx) < 60 && f % 40 < 14 : f % 50 < 12;
      keys.F = f % 60 < 2;
    } else if (kind === "car") {
      keys.R = !(f % 240 >= 200 && f % 240 < 230);
      keys.L = !keys.R;
      keys.J = f % 120 < 25;
      keys.F = false;
    } else {
      /* Teppich, auch Teppich-Boss nach dem K.O. */
      keys.R = f % 200 < 100;
      keys.L = f % 200 >= 150;
      keys.J = f % 40 < 14;
      keys.F = f % 300 < 2;
    }
    d.step();

    if (!d.finished) {
      if ((!L.mode || L.mode === "run") && !L.tower) {
        if (d.player.y > 320 || d.player.y < -120) {
          d.player.x += 80;
          d.player.y = 60;
          d.player.vy = 0;
          rescues++;
        }
      } else if (L.mode === "car") {
        if (d.car.y > 320) {
          d.car.x += 120;
          d.car.y = 60;
          d.car.vy = 0;
          rescues++;
        }
      }
    }

    const x = kind === "car" ? d.car.x : d.player.x;
    if (x > maxX) maxX = x;

    const last = f === FRAMES || !!d.finished;
    if (f % SNAP_EVERY === 0 || last) snaps.push(snap(f));
    /* wie im echten Spiel jedes Frame zeichnen (findet Fehler im Zeichencode), Bild nur zu festen Frames */
    __drawRng(true);
    d.draw();
    __drawRng(false);
    if (SHOT_FRAMES.includes(f) || last) {
      shots.push({ f, png: document.getElementById("cv").toDataURL("image/png") });
    }
    if (PARITY) {
      if (f === PARITY.deathAt && !d.dead && !d.finished) {
        /* erzwungener Tod: Wiederbeleben baut Listen und Objekte neu auf (Ansichten müssen folgen) */
        const god = window.__god;
        window.__god = 0;
        d.die();
        window.__god = god;
      }
      if (f % PARITY.every === 0 || PARITY.extra.includes(f) || last) compare(f, d.dead ? "tot" : "");
    }
    if (d.finished) break;
  }

  return {
    id: L.id,
    kind,
    parity,
    snaps,
    shots,
    cover: {
      maxX: Math.round(maxX * 1000) / 1000,
      bossHp0,
      bossHp1: d.boss ? d.boss.hp : null,
      fin: d.finished,
      deaths: d.deaths,
      frames,
      rescues,
    },
  };
}
