// @ts-check
// Bildschirme: Titel, Levelübersicht, Ergebnis, Ende, Ton-Knopf
import { AU } from "../audio/index.js";
import { WORLDS, auraBase, auraBoost, auraPenalty } from "../levels/meta.js";
import { LEVELS, BONUS } from "../levels/index.js";
import { CAPES } from "../levels/capes.js";
import { $ } from "./dom.js";
import { S, save, levelByN, done, unlocked, total, ownsCape, capeCount, wornCape, fmt } from "./progress.js";
import { capeLoop, hero, endScene, confetti } from "./art.js";
import { play, songFor } from "./game.js";
export { $ };

/* ---------- Bildschirme ---------- */
export function show(id) {
  ["title", "map"].forEach((s) => ($(s).hidden = s !== id));
  $("mute").hidden = false;
  window.scrollTo(0, 0);
}
export function toTitle() {
  show("title");
  $("tTotal").textContent = Object.keys(S.best).length
    ? `✨ ${total()} Aura · ${Object.keys(S.best).filter((k) => k !== "33").length}/32 Level`
    : "";
  AU.music("happy");
  hero.start();
}
export function toMap() {
  hero.stop();
  show("map");
  renderMap();
  AU.music("happy", -2);
}
export function renderCapes() {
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
export function renderMap() {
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
      const id = Number(/** @type {any} */ (b).dataset.c);
      capeLoop(b.querySelector("canvas"), id, 1.4);
      /** @type {any} */ (b).onclick = () => {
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
      /** @param {any} b */ (b) =>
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
let capeStop = null;
export function showResult(L, deaths, aura, prev, before, newCape, pk = 0) {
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
export function countUp(el, a, b) {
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
export function ending(L, deaths, aura, prev, before, newCape) {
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
    /** @type {any} */ (endScene).stop && /** @type {any} */ (endScene).stop();
    showResult(L, deaths, aura, prev, before, newCape);
  };
}
export function syncMute() {
  const m = AU.muted;
  $("mute").textContent = $("gMute").textContent = m ? "🔇" : "🔊";
}
