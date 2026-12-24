/* Rette die Gurke – Bildschirme, Fortschritt und Aura */
import { VERSION } from "./version.js";
import { AU } from "./audio.js";
import { runLevel } from "./engine/index.js";
import { WORLDS, auraBase, auraBoost, auraPenalty, auraFor } from "./levels/meta.js";
import { LEVELS, BONUS } from "./levels/index.js";
import { CAPES, drawCape } from "./levels/capes.js";
const $ = (id) => document.getElementById(id);
const ALL = new URLSearchParams(location.search).has("alle");
const KEY = "gurke-v1";
let S = load();
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && s.best) return s;
  } catch (e) {}
  return { best: {} };
}
function save() {
  localStorage.setItem(KEY, JSON.stringify(S));
}
const levelByN = (n) => (n === 33 ? BONUS : LEVELS[n - 1]);
const done = (n) => !!S.best[n];
const unlocked = (n) => ALL || n === 1 || (n === 33 ? done(8) : done(n - 1));
const total = () => Object.values(S.best).reduce((a, b) => a + b.aura, 0);
/* Capes: Welt w gibt Cape w, sobald Level w-4 geschafft ist. S.cape = getragenes Cape (0 = keins), sonst das neueste. */
const ownsCape = (w) => w >= 1 && w <= 8 && done(w * 4);
const capeCount = () => [1, 2, 3, 4, 5, 6, 7, 8].filter(ownsCape).length;
const wornCape = () => {
  if (S.cape != null) return ownsCape(S.cape) ? S.cape : 0;
  for (let w = 8; w >= 1; w--) if (ownsCape(w)) return w;
  return 0;
};
function capeLoop(cv, id, scale) {
  /* kleine Vorschau: Gurke mit Cape im Wind */
  const cx = cv.getContext("2d");
  let t = 0,
    on = true;
  const f = () => {
    if (!on || !cv.isConnected) return;
    t++;
    cx.clearRect(0, 0, cv.width, cv.height);
    cx.save();
    cx.translate(cv.width / 2 - 8 * scale + 4 * scale, cv.height - 26 * scale);
    cx.scale(scale, scale);
    if (id) drawCape(cx, 0, 0, 1, id, t, 0.8);
    pixGurke(cx, 0, 0, 1, true, true);
    cx.restore();
    requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
  return () => {
    on = false;
  };
}
const fmt = (n) => (n > 0 ? "+" : "") + n;

/* ---------- Bildschirme ---------- */
function show(id) {
  ["title", "map"].forEach((s) => ($(s).hidden = s !== id));
  $("mute").hidden = false;
  window.scrollTo(0, 0);
}
function toTitle() {
  show("title");
  $("tTotal").textContent = Object.keys(S.best).length
    ? `✨ ${total()} Aura · ${Object.keys(S.best).filter((k) => k !== "33").length}/32 Level`
    : "";
  AU.music("happy");
  hero.start();
}
function toMap() {
  hero.stop();
  show("map");
  renderMap();
  AU.music("happy", -2);
}
const songFor = (L) => [
  L.boss && L.boss.kind === "prinzessin"
    ? "chef"
    : L.boss
      ? "boss"
      : L.mode === "fly"
        ? "fly"
        : L.mode === "car"
          ? "cool"
          : L.world % 2
            ? "cool"
            : "happy",
  [0, 2, -3, 5, -2, 3, -5, 1, 0][L.world] || 0,
];
function renderCapes() {
  const w0 = wornCape();
  let h = `<section class="card world capes"><h3>🦸 Capes<small>${capeCount()}/8</small></h3><div class="cgrid">`;
  h += `<button class="cape ${w0 === 0 ? "on" : ""}" data-c="0" aria-label="Ohne Cape"><canvas width="48" height="40"></canvas><span>Ohne</span></button>`;
  for (let w = 1; w <= 8; w++) {
    const own = ownsCape(w);
    h += own
      ? `<button class="cape ${w0 === w ? "on" : ""}" data-c="${w}" aria-label="${CAPES[w].name}"><canvas width="48" height="40"></canvas><span>${CAPES[w].name.replace("-Cape", "")}</span></button>`
      : `<button class="cape locked" disabled aria-label="Gesperrt bis Level ${w}-4"><b>🔒</b><span>nach ${w}-4</span></button>`;
  }
  h += `</div><p class="legend" style="margin:0">🦘 Doppelsprung: in der Luft nochmal ⤒ (ab 1-4) · 🪂 Gleiten: mit Cape ⤒ beim Fallen halten · 🫙 Einmachglas: rettet dich einmal · ⏳ Zeitlupe auf dem Teppich</p></section>`;
  return h;
}
function renderMap() {
  $("mTotal").textContent = total();
  const next = (() => {
    for (let n = 1; n <= 32; n++) if (!done(n)) return n;
    return 0;
  })();
  const tile = (L) => {
    const n = L.n,
      b = S.best[n],
      lock = !unlocked(n);
    const cls = [
      "tile",
      L.isBoss ? "boss" : "",
      L.bonus ? "bonus" : "",
      b ? "done" : "",
      n === next && !lock ? "next" : "",
      lock ? "locked" : "",
    ].join(" ");
    const sc = b
      ? `<span class="sc ${b.aura < 0 ? "neg" : ""}">✨ ${fmt(b.aura)}</span>`
      : lock
        ? `<span class="sc">🔒</span>`
        : `<span class="sc" style="color:var(--muted)">${L.mode === "car" ? "🏎️" : L.mode === "fly" ? "🧞" : "▶"}</span>`;
    const badge = b ? (b.deaths === 0 ? "👑" : "✓") : "";
    return `<button class="${cls}" data-n="${n}" ${lock ? "disabled" : ""} aria-label="Level ${L.id} ${L.name}${lock ? ", gesperrt" : ""}"><span class="no">${L.id}</span><span class="nm">${L.name}</span>${sc}${badge ? `<span class="badge">${badge}</span>` : ""}</button>`;
  };
  let h = capeCount()
    ? renderCapes()
    : `<p class="legend">🦸 Besiege den Boss in 1-4 und hol dir dein erstes Cape!</p>`;
  WORLDS.forEach((w, i) => {
    const ls = LEVELS.slice(i * 4, i * 4 + 4),
      cnt = ls.filter((L) => done(L.n)).length;
    h += `<section class="card world"><h3>${w.icon} Welt ${i + 1}: ${w.name}<small>${cnt}/4</small></h3><div class="tiles">${ls.map(tile).join("")}</div></section>`;
  });
  h += `<section class="card world"><h3>🔥 Bonus-Level<small>${unlocked(33) ? "frei" : "nach Welt 2"}</small></h3><div class="tiles" style="grid-template-columns:1fr">${tile(BONUS)}</div></section>`;
  $("worlds").innerHTML = h;
  $("worlds")
    .querySelectorAll(".cape:not([disabled])")
    .forEach((b) => {
      const id = Number(b.dataset.c);
      capeLoop(b.querySelector("canvas"), id, 1.4);
      b.onclick = () => {
        AU.sfx("click");
        S.cape = id;
        save();
        $("worlds")
          .querySelectorAll(".cape")
          .forEach((x) => x.classList.toggle("on", x === b));
      };
    });
  $("worlds")
    .querySelectorAll(".tile:not([disabled])")
    .forEach(
      (b) =>
        (b.onclick = () => {
          AU.sfx("click");
          play(Number(b.dataset.n));
        }),
    );
  if (next)
    setTimeout(() => AU.prepare(...songFor(levelByN(next))), 600); /* Musik fürs nächste Level schon vorbereiten */
  const nx = $("worlds").querySelector(".tile.next");
  if (nx) setTimeout(() => nx.scrollIntoView({ block: "center", behavior: "smooth" }), 80);
}

/* ---------- Spiel ---------- */
const keys = { L: false, R: false, J: false, F: false };
document.querySelectorAll(".dpad button").forEach((b) => {
  let t0 = 0,
    tm = 0; /* kurzes Antippen trotzdem mindestens ~3 Bilder lang halten, sonst verpasst das Spiel es */
  const k = b.dataset.k,
    on = (e) => {
      e.preventDefault();
      if (G && G.paused) return;
      clearTimeout(tm);
      t0 = performance.now();
      keys[k] = true;
      b.classList.add("on");
    },
    off = (e) => {
      e.preventDefault();
      b.classList.remove("on");
      const wait = Math.max(0, 50 - (performance.now() - t0));
      clearTimeout(tm);
      if (wait)
        tm = setTimeout(() => {
          keys[k] = false;
        }, wait);
      else keys[k] = false;
    };
  b.addEventListener("pointerdown", on);
  b.addEventListener("pointerup", off);
  b.addEventListener("pointercancel", off);
  b.addEventListener("pointerleave", off);
  b.addEventListener("contextmenu", (e) => e.preventDefault());
});
const KM = {
  ArrowLeft: "L",
  ArrowRight: "R",
  ArrowUp: "J",
  " ": "J",
  a: "L",
  d: "R",
  w: "J",
  f: "F",
  F: "F",
  x: "F",
  X: "F",
  Enter: "F",
  ArrowDown: "F",
  s: "F",
  Shift: "F",
};
addEventListener("keydown", (e) => {
  if (!$("game").hidden && KM[e.key] && !(G && G.paused)) {
    keys[KM[e.key]] = true;
    e.preventDefault();
  }
  if (e.key === "Escape" && !$("game").hidden) quit();
  if ((e.key === "p" || e.key === "P") && !$("game").hidden) togglePause();
});
/* Pause: Knopf ⏸, Taste P, Tippen aufs Bild; automatisch, wenn das Handy gesperrt oder die App gewechselt wird */
function setPause(v) {
  if (!G) return;
  G.setPaused(v);
  keys.L = keys.R = keys.J = keys.F = false;
  $("gPause").textContent = v ? "▶" : "II";
  $("gPause").setAttribute("aria-label", v ? "Weiterspielen" : "Pause");
  const ac = AU.ctx();
  if (ac) v ? ac.suspend() : ac.resume();
  document.querySelectorAll(".dpad button").forEach((b) => b.classList.remove("on"));
}
function togglePause() {
  if (G) setPause(!G.paused);
}
$("gPause").addEventListener("click", (e) => {
  e.preventDefault();
  AU.sfx("click");
  togglePause();
});
/* Vollbild (Computer, Android). Safari auf dem iPhone kann das für Webseiten nicht, dort bleibt der Knopf weg. */
{
  const de = document.documentElement,
    req = de.requestFullscreen || de.webkitRequestFullscreen,
    fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  if (!(req && (document.fullscreenEnabled || document.webkitFullscreenEnabled))) {
    const b = $("gFull");
    b.hidden = false; /* iPhone: kein Vollbild für Webseiten – Knopf erklärt den Weg über den Home-Bildschirm */
    if (navigator.standalone || matchMedia("(display-mode: standalone)").matches) b.hidden = true;
    b.addEventListener("click", (e) => {
      e.preventDefault();
      AU.sfx("click");
      setPause(true);
      $("gtip").textContent =
        "Vollbild auf dem iPhone: In Safari auf Teilen ⬆︎ tippen → „Zum Home-Bildschirm“. Dann startet das Spiel ohne Leisten.";
    });
  }
  if (req && (document.fullscreenEnabled || document.webkitFullscreenEnabled)) {
    const b = $("gFull");
    b.hidden = false;
    b.addEventListener("click", (e) => {
      e.preventDefault();
      AU.sfx("click");
      if (fsEl()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else {
        const r = req.call(de, { navigationUI: "hide" });
        if (r && r.catch) r.catch(() => {});
        try {
          screen.orientation && screen.orientation.lock && screen.orientation.lock("landscape").catch(() => {});
        } catch (_) {}
      }
    });
    const upd = () => {
      b.textContent = fsEl() ? "🗗" : "⛶";
      b.setAttribute("aria-label", fsEl() ? "Vollbild beenden" : "Vollbild");
    };
    document.addEventListener("fullscreenchange", upd);
    document.addEventListener("webkitfullscreenchange", upd);
  }
}
$("cv").addEventListener("pointerdown", () => {
  if (G && G.paused) return setPause(false);
  if (G && G.debug.P && (G.debug.P.baz || (cur && cur.mode === "fly"))) {
    keys.F = true;
    setTimeout(() => {
      keys.F = false;
    }, 120);
  }
}); /* Bazooka: aufs Spielbild tippen/klicken = Feuer */
document.addEventListener("visibilitychange", () => {
  if (document.hidden && G && !$("game").hidden) setPause(true);
});
/* iPhone: kein Zoomen/Verschieben durch langes Drücken, Doppeltippen oder Pinch im Spiel */
["gesturestart", "gesturechange", "dblclick"].forEach((ev) =>
  document.addEventListener(
    ev,
    (e) => {
      if (!$("game").hidden) e.preventDefault();
    },
    { passive: false },
  ),
);
document.addEventListener(
  "touchmove",
  (e) => {
    if (!$("game").hidden && !(e.target.closest && e.target.closest(".overlay"))) e.preventDefault();
  },
  { passive: false },
); /* Ergebnis-Fenster bleibt scrollbar */
document.addEventListener("selectstart", (e) => {
  if (!(e.target.closest && e.target.closest("input,textarea"))) e.preventDefault();
}); /* kein Text markieren */
let lastTouch = 0;
document.addEventListener(
  "touchend",
  (e) => {
    const now = Date.now();
    if (!$("game").hidden && now - lastTouch < 350) e.preventDefault();
    lastTouch = now;
  },
  { passive: false },
);
addEventListener("keyup", (e) => {
  if (KM[e.key]) keys[KM[e.key]] = false;
});
addEventListener("blur", () => {
  keys.L = keys.R = keys.J = keys.F = false;
});

let G = null,
  cur = null;
function play(n) {
  const L = levelByN(n);
  cur = L;
  hero.stop();
  $("gPause").textContent = "II";
  $("result").hidden = true;
  $("game").hidden = false;
  $("mute").hidden = true;
  document.body.classList.add("playing");
  $("gName").textContent = `${L.id} ${L.name}`;
  setHud(0);
  const pw = { dj: done(4), glide: wornCape() > 0 };
  $("gKeys").textContent =
    L.mode === "fly"
      ? "↑ oder Leertaste steigen · ← → vor/zurück · F oder ↓ Zeitlupe (" +
        (L.boss ? 3 : 4) +
        "× pro Leben) · P Pause · Esc zur Übersicht"
      : L.mode === "car"
        ? "→ Gas · ← Bremse · ↑ springen, in der Luft halten = Nitro (Flaschen einsammeln) · P Pause · Esc zur Übersicht"
        : "← → laufen · ↑ oder Leertaste springen" +
          (pw.dj ? " · in der Luft nochmal ↑ = Salto" : "") +
          (pw.glide ? " · ↑ halten beim Fallen = Gleiten" : "") +
          (L.boss ? (L.boss.kind === "prinzessin" ? " · F = Abschminktuch werfen" : " · F = Bazooka") : "") +
          (L.tower ? " · ↓ = durch die Plattform fallen" : "") +
          " · P Pause · Esc zur Übersicht";
  keys.L = keys.R = keys.J = keys.F = false;
  if (G) G.stop();
  AU.music(...songFor(L));
  G = runLevel($("cv"), L, {
    keys,
    sfx: AU.sfx,
    cape: wornCape(),
    powers: { dj: done(4), glide: wornCape() > 0, jar: true },
    arm: (n, icon) => {
      const b = document.querySelector(".dpad .df");
      b.hidden = !n;
      $("bzIc").textContent = icon || "💥";
      b.setAttribute(
        "aria-label",
        icon === "⤓"
          ? "Durch die Plattform fallen"
          : icon === "🧻"
            ? "Abschminktuch werfen"
            : icon
              ? "Zeitlupe"
              : "Bazooka feuern",
      );
      $("bzN").textContent = n && icon !== "⤓" ? n : "";
      if (!n) {
        keys.F = false;
        b.classList.remove("on");
      }
    },
    tip: (t) => {
      $("gtip").textContent = t;
    },
    died: (d) => {
      setHud(d);
      const el = $("gDeaths");
      el.classList.add("bump");
      setTimeout(() => el.classList.remove("bump"), 160);
    },
    won: (d, pk) => win(L, d, pk || 0),
  });
  window.__game = G;
}
function setHud(d) {
  $("gDeaths").textContent = "💀 " + d;
  const a = auraFor(cur, d),
    el = $("gAura");
  el.textContent = "✨ " + fmt(a);
  el.classList.toggle("neg", a < 0);
}
function quit() {
  if (G) {
    G.stop();
    G = null;
  }
  $("game").hidden = true;
  document.body.classList.remove("playing");
  toMap();
}
function win(L, deaths, pk = 0) {
  if (G) {
    G.stop();
    G = null;
  }
  AU.stopMusic();
  const aura = auraFor(L, deaths) + pk * 2,
    prev = S.best[L.n],
    before = total();
  const newCape = L.isBoss && !L.bonus && !prev ? L.world + 1 : 0;
  if (newCape) S.cape = newCape; /* neues Cape gleich anziehen */
  const better = !prev || aura > prev.aura;
  if (better) S.best[L.n] = { aura, deaths: prev ? Math.min(prev.deaths, deaths) : deaths };
  else S.best[L.n].deaths = Math.min(prev.deaths, deaths);
  save();
  if (L.boss && L.boss.kind === "prinzessin") return ending(L, deaths, aura, prev, before, newCape);
  showResult(L, deaths, aura, prev, before, newCape, pk);
}
let capeStop = null;
function showResult(L, deaths, aura, prev, before, newCape, pk = 0) {
  if (capeStop) capeStop();
  $("rCape").hidden = !newCape;
  if (newCape) {
    $("rCapeT").textContent =
      `${CAPES[newCape].icon} Neues Cape: ${CAPES[newCape].name}!` +
      (newCape === 1 ? " + Doppelsprung & Gleiter!" : "");
    capeStop = capeLoop($("rCapeCv"), newCape, 2);
    setTimeout(() => AU.sfx("star"), 700);
  }
  $("game").hidden = true;
  document.body.classList.remove("playing");
  const base = auraBase(L),
    boost = auraBoost(L),
    pen = auraPenalty(L);
  $("rLv").textContent = `Level ${L.id} · ${L.name}`;
  $("rHead").textContent = deaths === 0 ? "Perfekt!" : aura < 0 ? "Puh, geschafft!" : "Geschafft!";
  $("rBoost").hidden = deaths !== 0;
  $("rBoost").textContent = `👑 Ohne Tod! Aura-Boost ×${String(boost).replace(".", ",")}`;
  let rows = `<div class="plus"><span>Level-Aura</span><span>+${base}</span></div>`;
  const la = aura - pk * 2;
  if (deaths === 0)
    rows += `<div class="boost"><span>Aura-Boost ×${String(boost).replace(".", ",")}</span><span>+${la - base}</span></div>`;
  else {
    const raw = deaths * pen,
      cut = base - raw < -10;
    rows += `<div class="minus"><span>${deaths} ${deaths === 1 ? "Tod" : "Tode"} × −${pen}${cut ? " (höchstens −10)" : ""}</span><span>−${base - la}</span></div>`;
  }
  if (pk) rows += `<div class="plus"><span>🥒 ${pk} Essiggürkchen × 2</span><span>+${pk * 2}</span></div>`;
  rows += `<div class="sum ${aura < 0 ? "minus" : "plus"}"><span>Diesmal</span><span>${fmt(aura)}</span></div>`;
  $("rRows").innerHTML = rows;
  const now = total();
  $("rRec").textContent = !prev
    ? ""
    : aura > prev.aura
      ? `Neuer Rekord! Vorher ${fmt(prev.aura)}.`
      : `Dein Rekord bleibt ${fmt(prev.aura)}. Gezählt wird immer der beste Lauf.`;
  $("result").hidden = false;
  countUp($("rTotal"), before, now);
  const nextN = L.bonus ? 0 : L.n < 32 ? L.n + 1 : 0;
  $("rNext").hidden = !nextN;
  $("rNext").textContent = nextN ? `Weiter zu ${levelByN(nextN).id} ▶` : "";
  $("rNext").onclick = () => {
    AU.sfx("click");
    play(nextN);
  };
  if (nextN)
    setTimeout(
      () => AU.prepare(...songFor(levelByN(nextN))),
      1200,
    ); /* Musik fürs nächste Level vorbereiten, während die Aura gezählt wird */
  $("rAgain").onclick = () => {
    AU.sfx("click");
    play(L.n);
  };
  $("rMap").onclick = () => {
    AU.sfx("click");
    $("result").hidden = true;
    toMap();
  };
  if (deaths === 0) {
    AU.sfx("star");
    confetti(2500);
  }
  AU.clear(0.3);
  setTimeout(() => ($("rNext").hidden ? $("rAgain") : $("rNext")).focus(), 50);
}
function countUp(el, a, b) {
  const t0 = performance.now(),
    dur = 900;
  const f = (t) => {
    const k = Math.min(1, (t - t0) / dur),
      v = Math.round(a + (b - a) * (1 - Math.pow(1 - k, 3)));
    el.textContent = v;
    if (k < 1) requestAnimationFrame(f);
    else {
      el.textContent = b;
      if (b !== a) AU.sfx(b > a ? "ding" : "pop");
    }
  };
  requestAnimationFrame(f);
}
function ending(L, deaths, aura, prev, before, newCape) {
  $("game").hidden = true;
  document.body.classList.remove("playing");
  $("ending").hidden = false;
  $("eTotal").textContent = total();
  confetti(6000);
  AU.sfx("win");
  AU.clear(0.6);
  endScene();
  $("eOk").onclick = () => {
    $("ending").hidden = true;
    endScene.stop && endScene.stop();
    showResult(L, deaths, aura, prev, before, newCape);
  };
}

/* ---------- Kleine Szenen (Titel und Ende) ---------- */
function pixGurke(cx, x, y, f, happy, noCape) {
  if (!noCape && wornCape()) drawCape(cx, x, y, f, wornCape(), performance.now() / 16, 1);
  const r = (c, a, b, w, h) => {
    cx.fillStyle = c;
    cx.fillRect(f > 0 ? x + a : x + 16 - a - w, y + b, w, h);
  };
  r("#2e8b3d", 5, 0, 6, 1);
  r("#2e8b3d", 4, 1, 8, 2);
  r("#3fae4f", 3, 3, 10, 17);
  r("#2e8b3d", 4, 20, 8, 1);
  r("#7fd66b", 5, 4, 2, 14);
  r("#1f6b2c", 11, 6, 1, 1);
  r("#1f6b2c", 4, 11, 1, 1);
  r("#1f6b2c", 11, 14, 1, 1);
  r("#1f6b2c", 6, 17, 1, 1);
  r("#ffffff", 7, 6, 3, 3);
  r("#ffffff", 11, 6, 3, 3);
  r("#1a0b2e", 9, 7, 1, 2);
  r("#1a0b2e", 13, 7, 1, 2);
  r("#1a0b2e", 9, 11, 4, 1);
  if (happy) {
    r("#1a0b2e", 8, 10, 1, 1);
    r("#1a0b2e", 13, 10, 1, 1);
  }
  r("#ff4f9a", 2, 2, 12, 2);
  r("#ff4f9a", 1, 3, 2, 3);
  r("#1f6b2c", 5, 21, 2, 3);
  r("#1f6b2c", 10, 21, 2, 3);
}
function pixPrinz(cx, x, y, t) {
  /* Passenger Princess Evelyn (eigene Figur) */
  const H = "#6b3e1f",
    S = "#f1c7a0";
  cx.fillStyle = H;
  cx.beginPath();
  cx.ellipse(x + 24, y + 30, 16, 22, 0, 0, 7);
  cx.fill();
  cx.fillStyle = S;
  cx.fillRect(x + 16, y + 62, 5, 9);
  cx.fillRect(x + 27, y + 62, 5, 9);
  cx.fillStyle = "#ff4f9a";
  cx.fillRect(x + 13, y + 69, 10, 5);
  cx.fillRect(x + 26, y + 69, 10, 5);
  cx.beginPath();
  cx.moveTo(x + 15, y + 36);
  cx.lineTo(x + 33, y + 36);
  cx.lineTo(x + 44, y + 64);
  cx.lineTo(x + 4, y + 64);
  cx.fill();
  cx.fillStyle = S;
  cx.beginPath();
  cx.arc(x + 24, y + 22, 11, 0, 7);
  cx.fill();
  cx.fillRect(x + 36, y + 30 + Math.sin(t * 0.3) * 4, 6, 10);
  cx.fillStyle = H;
  cx.beginPath();
  cx.arc(x + 24, y + 17, 12, Math.PI, 0);
  cx.fill();
  cx.fillRect(x + 11, y + 15, 5, 20);
  cx.fillRect(x + 32, y + 15, 5, 20);
  cx.fillStyle = "#ffd23f";
  cx.beginPath();
  cx.moveTo(x + 16, y + 6);
  cx.lineTo(x + 18, y - 2);
  cx.lineTo(x + 21, y + 3);
  cx.lineTo(x + 24, y - 4);
  cx.lineTo(x + 27, y + 3);
  cx.lineTo(x + 30, y - 2);
  cx.lineTo(x + 32, y + 6);
  cx.fill();
  cx.fillStyle = "#4a2a10";
  cx.fillRect(x + 18, y + 20, 3, 3);
  cx.fillRect(x + 27, y + 20, 3, 3);
  cx.fillStyle = "#e8323c";
  cx.beginPath();
  cx.arc(x + 24, y + 27, 3.5, 0, Math.PI);
  cx.fill();
}
const hero = (() => {
  const cv = $("heroCv"),
    cx = cv.getContext("2d"),
    d = Math.min(3, devicePixelRatio || 1);
  cv.width = 400 * d;
  cv.height = 150 * d;
  cx.scale(d, d);
  let raf = 0,
    t = 0;
  const spoons = [];
  function frame() {
    t++;
    const g = cx.createLinearGradient(0, 0, 0, 150);
    g.addColorStop(0, "#1a0b2e");
    g.addColorStop(1, "#6a2a7a");
    cx.fillStyle = g;
    cx.fillRect(0, 0, 400, 150);
    cx.fillStyle = "rgba(255,79,163,.35)";
    cx.beginPath();
    cx.arc(200, 120, 60, Math.PI, 0);
    cx.fill();
    cx.fillStyle = "#3a1a70";
    for (let k = 0; k < 9; k++) {
      const x = ((((k * 61 - t * 0.8) % 480) + 480) % 480) - 40,
        h = 30 + ((k * 37) % 50);
      cx.fillRect(x, 120 - h, 34, h);
    }
    cx.fillStyle = "#ff4f9a";
    cx.fillRect(0, 120, 400, 30);
    cx.fillStyle = "#ffd23f";
    cx.fillRect(0, 120, 400, 4);
    cx.fillStyle = "rgba(0,0,0,.15)";
    for (let x = -((t * 2) % 36); x < 400; x += 36) cx.fillRect(x, 132, 14, 4);
    const gx = 250 + Math.sin(t * 0.03) * 20,
      jump = Math.abs(Math.sin(t * 0.12)) * 10;
    cx.save();
    cx.translate(gx, 96 - jump);
    cx.scale(1.4, 1.4);
    pixGurke(cx, 0, 0, 1, false);
    cx.restore();
    cx.fillStyle = "#fff";
    cx.font = "bold 9px Nunito";
    if (t % 120 < 60) cx.fillText("Hilfe!", gx + 2, 84 - jump);
    const kx = 70 + Math.sin(t * 0.03 + 1) * 14;
    cx.save();
    cx.translate(kx, 46);
    pixPrinz(cx, 0, 0, t);
    cx.restore();
    if (t % 240 < 90) {
      cx.fillStyle = "#fff";
      cx.font = "bold 9px Nunito";
      cx.fillText(t % 480 < 240 ? "Knuddel mich! Hihi!" : "Sitzheizung an!", kx - 4, 40);
    }
    if (t % 70 === 0)
      spoons.push({ x: kx + 44, y: 76, vx: 3 + Math.random() * 1.5, vy: -3, r: 0, k: t % 140 === 0 ? 1 : 0 });
    spoons.forEach((s) => {
      s.vy += 0.12;
      s.x += s.vx;
      s.y += s.vy;
      s.r += 0.3;
      cx.save();
      cx.translate(s.x, s.y);
      cx.rotate(s.r);
      if (s.k) {
        cx.fillStyle = "#e8323c";
        cx.fillRect(-2, -6, 4, 9);
        cx.fillStyle = "#ffd23f";
        cx.fillRect(-2, 3, 4, 4);
      } else {
        cx.fillStyle = "#5dc8b0";
        cx.fillRect(-4, -6, 8, 12);
        cx.fillStyle = "#e8e8f0";
        cx.fillRect(-5, -8, 10, 3);
        cx.fillRect(4, -3, 3, 6);
      }
      cx.restore();
    });
    for (let i = spoons.length - 1; i >= 0; i--) if (spoons[i].y > 160) spoons.splice(i, 1);
    raf = requestAnimationFrame(frame);
  }
  return {
    start() {
      if (!raf) raf = requestAnimationFrame(frame);
    },
    stop() {
      cancelAnimationFrame(raf);
      raf = 0;
    },
  };
})();
function endScene() {
  const cv = $("endCv"),
    cx = cv.getContext("2d"),
    d = Math.min(3, devicePixelRatio || 1);
  cv.width = 400 * d;
  cv.height = 150 * d;
  cx.scale(d, d);
  let t = 0,
    raf = 0;
  const f = () => {
    t++;
    const g = cx.createLinearGradient(0, 0, 0, 150);
    g.addColorStop(0, "#0f1f3a");
    g.addColorStop(1, "#2b4a6e");
    cx.fillStyle = g;
    cx.fillRect(0, 0, 400, 150);
    for (let k = 0; k < 6; k++) {
      const a = (t * 0.02 + k) * 1.3,
        x = 60 + k * 60,
        y = 40 + Math.sin(a) * 10;
      cx.fillStyle = ["#ffd23f", "#ff4f9a", "#7ef9ff", "#5dffb0", "#ff9a3c", "#b69cff"][k];
      for (let j = 0; j < 8; j++) {
        const r = (t * 1.5 + k * 20) % 40;
        cx.fillRect(x + Math.cos(j * 0.8) * r, y + Math.sin(j * 0.8) * r, 3, 3);
      }
    }
    cx.fillStyle = "#4fae5a";
    cx.fillRect(0, 120, 400, 30);
    cx.fillStyle = "#ffd23f";
    cx.fillRect(0, 120, 400, 4);
    const j = Math.abs(Math.sin(t * 0.15)) * 18;
    cx.save();
    cx.translate(184, 86 - j);
    cx.scale(1.5, 1.5);
    pixGurke(cx, 0, 0, 1, true);
    cx.restore();
    cx.save();
    cx.translate(330, 96);
    cx.scale(0.6, 0.6);
    cx.globalAlpha = 0.9;
    pixPrinz(cx, 0, 0, 0);
    cx.restore();
    cx.fillStyle = "#fff";
    cx.font = "bold 9px Nunito";
    cx.fillText("Menno… knuddeln?", 300, 88);
    cx.fillStyle = "#ffd23f";
    cx.font = "16px 'Lilita One'";
    cx.textAlign = "center";
    cx.fillText("CUCUMBER SAVED!", 200, 24);
    cx.textAlign = "left";
    raf = requestAnimationFrame(f);
  };
  f();
  endScene.stop = () => cancelAnimationFrame(raf);
}
function confetti(ms) {
  const cv = $("conf"),
    cx = cv.getContext("2d");
  cv.hidden = false;
  cv.width = innerWidth;
  cv.height = innerHeight;
  const P = [];
  for (let k = 0; k < 140; k++)
    P.push({
      x: Math.random() * cv.width,
      y: -Math.random() * cv.height,
      vy: 2 + Math.random() * 3,
      vx: (Math.random() - 0.5) * 2,
      r: Math.random() * 6,
      c: ["#ffd23f", "#ff4fa3", "#7ef9ff", "#5dffb0", "#fff"][k % 5],
    });
  const end = performance.now() + ms;
  const f = (t) => {
    cx.clearRect(0, 0, cv.width, cv.height);
    P.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.r += 0.1;
      if (p.y > cv.height && t < end - 1000) p.y = -10;
      cx.save();
      cx.translate(p.x, p.y);
      cx.rotate(p.r);
      cx.fillStyle = p.c;
      cx.fillRect(-4, -2, 8, 4);
      cx.restore();
    });
    if (t < end) requestAnimationFrame(f);
    else cv.hidden = true;
  };
  requestAnimationFrame(f);
}

/* ---------- Knöpfe ---------- */
$("play").onclick = () => {
  AU.ctx();
  AU.sfx("click");
  toMap();
};
$("toTitle").onclick = () => toTitle();
$("gBack").onclick = quit;
$("reset").onclick = () => {
  if (confirm("Wirklich den ganzen Fortschritt und alle Aura löschen?")) {
    S = { best: {} };
    save();
    renderMap();
  }
};
function syncMute() {
  const m = AU.muted;
  $("mute").textContent = $("gMute").textContent = m ? "🔇" : "🔊";
}
$("mute").onclick = $("gMute").onclick = () => {
  AU.setMuted(!AU.muted);
  syncMute();
};
syncMute();
toTitle();
if (/[?&]level=(\d+)/.test(location.search)) {
  const n = Number(/[?&]level=(\d+)/.exec(location.search)[1]);
  if (n >= 1 && n <= 33 && unlocked(n)) play(n);
}

document.querySelectorAll(".vno").forEach((e) => {
  e.textContent = VERSION;
});

/* Schnittstelle für Tests und Konsole */
Object.assign(window, { play, levelByN, keys });
