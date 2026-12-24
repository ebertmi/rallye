/* Lauf-Logik für den Golden-Test: wird per page.evaluate im Browser ausgeführt. */
export const FRAMES = 1500;
export const SNAP_EVERY = 30;
export const SHOT_FRAMES = [1, 750, 1500];

/* Läuft im Browser: darf nichts aus Node verwenden, alle Hilfen sind lokal. */
export function runInPage({ n, FRAMES, SNAP_EVERY, SHOT_FRAMES }) {
  __seed(n);
  play(n);
  const g = __game,
    d = g.debug,
    L = levelByN(n);
  const kind = L.boss ? "boss" : L.mode || "run";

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
    if (d.finished) break;
  }

  return {
    id: L.id,
    kind,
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
