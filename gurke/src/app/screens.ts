// Bildschirme: Titel, Levelübersicht, Ergebnis, Ende, Ton-Knopf
import { sound } from "../audio/index.ts";
import { WORLDS, auraBase, auraBoost, auraPenalty } from "../levels/meta.ts";
import { LEVELS, BONUS } from "../levels/index.ts";
import { CAPES } from "../levels/capes.ts";
import { byId } from "./dom.ts";
import {
  saveData,
  save,
  levelByN,
  done,
  unlocked,
  total,
  ownsCape,
  capeCount,
  wornCape,
  formatSigned,
} from "./progress.ts";
import { capeLoop, hero, endScene, confetti } from "./art.ts";
import { play, songFor } from "./game.ts";
export { byId as $ };

/* ---------- Bildschirme ---------- */
export function show(id) {
  ["title", "map"].forEach((s) => (byId(s).hidden = s !== id));
  byId("mute").hidden = false;
  window.scrollTo(0, 0);
}
export function toTitle() {
  show("title");
  byId("tTotal").textContent = Object.keys(saveData.best).length
    ? `✨ ${total()} Aura · ${Object.keys(saveData.best).filter((k) => k !== "33").length}/32 Level`
    : "";
  sound.music("happy");
  hero.start();
}
export function toMap() {
  hero.stop();
  show("map");
  renderMap();
  sound.music("happy", -2);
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
  byId("mTotal").textContent = total() as unknown as string; /* Zahl, der Browser wandelt um */
  const next = (() => {
    for (let n = 1; n <= 32; n++) if (!done(n)) return n;
    return 0;
  })();
  const tile = (L) => {
    const n = L.n,
      b = saveData.best[n],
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
      ? `<span class="sc ${b.aura < 0 ? "neg" : ""}">✨ ${formatSigned(b.aura)}</span>`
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
  byId("worlds").innerHTML = h;
  byId("worlds")
    .querySelectorAll(".cape:not([disabled])")
    .forEach((b) => {
      const id = Number((b as any).dataset.c);
      capeLoop(b.querySelector("canvas"), id, 1.4);
      (b as any).onclick = () => {
        sound.sfx("click");
        saveData.cape = id;
        save();
        byId("worlds")
          .querySelectorAll(".cape")
          .forEach((x) => x.classList.toggle("on", x === b));
      };
    });
  byId("worlds")
    .querySelectorAll(".tile:not([disabled])")
    .forEach(
      (b: any) =>
        (b.onclick = () => {
          sound.sfx("click");
          play(Number(b.dataset.n));
        }),
    );
  if (next)
    setTimeout(() => sound.prepare(...songFor(levelByN(next))), 600); /* Musik fürs nächste Level schon vorbereiten */
  const nx = byId("worlds").querySelector(".tile.next");
  if (nx) setTimeout(() => nx.scrollIntoView({ block: "center", behavior: "smooth" }), 80);
}
let capeStop = null;
export function showResult(L, deaths, aura, prev, before, newCape, pk = 0) {
  if (capeStop) capeStop();
  byId("rCape").hidden = !newCape;
  if (newCape) {
    byId("rCapeT").textContent =
      `${CAPES[newCape].icon} Neues Cape: ${CAPES[newCape].name}!` +
      (newCape === 1 ? " + Doppelsprung & Gleiter!" : "");
    capeStop = capeLoop(byId("rCapeCv"), newCape, 2);
    setTimeout(() => sound.sfx("star"), 700);
  }
  byId("game").hidden = true;
  document.body.classList.remove("playing");
  const base = auraBase(L),
    boost = auraBoost(L),
    pen = auraPenalty(L);
  byId("rLv").textContent = `Level ${L.id} · ${L.name}`;
  byId("rHead").textContent = deaths === 0 ? "Perfekt!" : aura < 0 ? "Puh, geschafft!" : "Geschafft!";
  byId("rBoost").hidden = deaths !== 0;
  byId("rBoost").textContent = `👑 Ohne Tod! Aura-Boost ×${String(boost).replace(".", ",")}`;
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
  rows += `<div class="sum ${aura < 0 ? "minus" : "plus"}"><span>Diesmal</span><span>${formatSigned(aura)}</span></div>`;
  byId("rRows").innerHTML = rows;
  const now = total();
  byId("rRec").textContent = !prev
    ? ""
    : aura > prev.aura
      ? `Neuer Rekord! Vorher ${formatSigned(prev.aura)}.`
      : `Dein Rekord bleibt ${formatSigned(prev.aura)}. Gezählt wird immer der beste Lauf.`;
  byId("result").hidden = false;
  countUp(byId("rTotal"), before, now);
  const nextN = L.bonus ? 0 : L.n < 32 ? L.n + 1 : 0;
  byId("rNext").hidden = !nextN;
  byId("rNext").textContent = nextN ? `Weiter zu ${levelByN(nextN).id} ▶` : "";
  byId("rNext").onclick = () => {
    sound.sfx("click");
    play(nextN);
  };
  if (nextN)
    setTimeout(
      () => sound.prepare(...songFor(levelByN(nextN))),
      1200,
    ); /* Musik fürs nächste Level vorbereiten, während die Aura gezählt wird */
  byId("rAgain").onclick = () => {
    sound.sfx("click");
    play(L.n);
  };
  byId("rMap").onclick = () => {
    sound.sfx("click");
    byId("result").hidden = true;
    toMap();
  };
  if (deaths === 0) {
    sound.sfx("star");
    confetti(2500);
  }
  sound.clear(0.3);
  setTimeout(() => (byId("rNext").hidden ? byId("rAgain") : byId("rNext")).focus(), 50);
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
      if (b !== a) sound.sfx(b > a ? "ding" : "pop");
    }
  };
  requestAnimationFrame(f);
}
export function ending(L, deaths, aura, prev, before, newCape) {
  byId("game").hidden = true;
  document.body.classList.remove("playing");
  byId("ending").hidden = false;
  byId("eTotal").textContent = total() as unknown as string; /* Zahl, der Browser wandelt um */
  confetti(6000);
  sound.sfx("win");
  sound.clear(0.6);
  endScene();
  byId("eOk").onclick = () => {
    byId("ending").hidden = true;
    (endScene as any).stop && (endScene as any).stop();
    showResult(L, deaths, aura, prev, before, newCape);
  };
}
export function syncMute() {
  const m = sound.muted;
  byId("mute").textContent = byId("gMute").textContent = m ? "🔇" : "🔊";
}
