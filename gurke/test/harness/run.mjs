/* Lauf-Logik für den Golden-Test: wird per page.evaluate im Browser ausgeführt. */
export const FRAMES = 1500;
export const SNAP_EVERY = 30;
export const SHOT_FRAMES = [1, 750, 1500];

/* Läuft im Browser: darf nichts aus Node verwenden, alle Hilfen sind lokal. */
export function runInPage({ n, FRAMES, SNAP_EVERY, SHOT_FRAMES }) {
  __seed(n);
  play(n);
  const g = __game, d = g.debug, L = levelByN(n);
  const kind = L.boss ? "boss" : (L.mode || "run");

  const KEYS = ["P","C","cam","fr","dead","fin","deaths","D","BS","PR","FO","CR","SP","SW","BI","TY","NB","MEGA","megaT","JAR","jarSt","bt","btN","BZ","BD"];
  /* Zahlen auf 3 Nachkommastellen; Funktionen weg; Tiefe begrenzt (fängt Zyklen ab) */
  const ser = (v, depth) => {
    if (typeof v === "number") return Number.isFinite(v) ? Math.round(v * 1000) / 1000 : String(v);
    if (v === null || typeof v === "boolean" || typeof v === "string") return v;
    if (typeof v !== "object" || depth > 2) return undefined;
    if (Array.isArray(v)) return v.map(x => ser(x, depth + 1) ?? null);
    const o = {}; for (const k of Object.keys(v).sort()) { const s = ser(v[k], depth + 1); if (s !== undefined) o[k] = s; } return o;
  };
  const snap = f => { const o = { f }; for (const k of KEYS) { const s = ser(d[k], 0); o[k] = s === undefined ? null : s; } return o; };

  const snaps = [], shots = [];
  let rescues = 0, maxX = -Infinity, frames = 0;
  const bossHp0 = d.BS ? d.BS.hp : null;

  for (let f = 1; f <= FRAMES; f++) {
    frames = f;
    if (kind === "run") {
      keys.R = !(f % 300 >= 240 && f % 300 < 270); keys.L = !keys.R;
      keys.J = f % 50 < 12; keys.F = f % 90 < 3;
    } else if (kind === "car") {
      keys.R = !(f % 240 >= 200 && f % 240 < 230); keys.L = !keys.R;
      keys.J = f % 120 < 25; keys.F = false;
    } else if (kind === "fly") {
      keys.R = f % 200 < 100; keys.L = f % 200 >= 150;
      keys.J = f % 40 < 14; keys.F = f % 300 < 2;
    } else {
      keys.R = f % 240 < 120; keys.L = !keys.R;
      keys.J = f % 45 < 10; keys.F = f % 60 < 2;
    }
    d.step();

    if (!d.fin) {
      if ((!L.mode || L.mode === "run") && !L.tower) {
        if (d.P.y > 320 || d.P.y < -120) { d.P.x += 80; d.P.y = 60; d.P.vy = 0; rescues++; }
      } else if (L.mode === "car") {
        if (d.C.y > 320) { d.C.x += 120; d.C.y = 60; d.C.vy = 0; rescues++; }
      }
    }

    const x = kind === "car" ? d.C.x : d.P.x;
    if (x > maxX) maxX = x;

    const last = f === FRAMES || !!d.fin;
    if (f % SNAP_EVERY === 0 || last) snaps.push(snap(f));
    if (SHOT_FRAMES.includes(f) || last) {
      __drawRng(true); d.draw(); __drawRng(false);
      shots.push({ f, png: document.getElementById("cv").toDataURL("image/png") });
    }
    if (d.fin) break;
  }

  return {
    id: L.id, kind, snaps, shots,
    cover: { maxX: Math.round(maxX * 1000) / 1000, bossHp0, bossHp1: d.BS ? d.BS.hp : null, fin: d.fin, deaths: d.deaths, frames, rescues },
  };
}
