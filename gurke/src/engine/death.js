// @ts-check
// Tod und Level-Ende: Gurke stirbt, Sieg-Animation
import { AU } from "../audio/index.js";
import { DEATH_WORDS } from "./constants.js";
import { emit, float, shake } from "./fx.js";
import { load } from "./load.js";

/* ---------- Tod: weich mit Hüpfer, Drehung, Funken und Kreisblende ---------- */
/** @param {Game} S */
export function die(S, why) {
  if (S.dead || S.fin || window.__god || S.inv > 0) return;
  if (S.megaT > 0 && S.P.y < 240) return; /* MEGA-GURKE ist unverwundbar, nur Abgründe zählen */
  if (S.jarSt === 1 && S.MODE === "run") {
    /* das Einmachglas rettet: Glas zerspringt, Gurke hüpft hoch */
    S.jarSt = 2;
    S.inv = 100;
    S.P.y = Math.min(S.P.y, 236);
    S.P.vy = -11.5 * S.gs;
    S.P.ground = false;
    S.P.on = null;
    S.P.bnc = 14;
    S.P.dj = 1;
    emit(S, S.P.x + 8, S.P.y + 12, 26, ["#bfefff", "#ffffff", "#7ef9ff", "#ffd23f"], 3.2, 0.18, 40);
    shake(S, 3, 8);
    S.flash = 3;
    S.sfx("star");
    S.sfx("stomp");
    float(S, S.P.x + 8, S.P.y - 12, "GLAS GERETTET!", "#7ef9ff", true);
    if (S.ui.jar) S.ui.jar(0);
    return;
  }
  S.dead = 1;
  S.deaths++;
  const px = S.MODE === "car" ? S.C.x : S.P.x + (S.MODE === "fly" ? 17 : 8),
    py = S.MODE === "car" ? S.C.y - 10 : S.P.y + 12;
  S.P.dx = px;
  S.P.dy = py;
  S.P.dvx = S.MODE === "car" ? -1.5 : -S.P.face * 1.3;
  S.P.dvy = -6.5;
  S.P.rot = 0;
  emit(S, px, py, 18, ["#3fae4f", "#7fd66b", "#ffffff", "#ffd23f"], 3, 0.2, 40);
  shake(S, 5, 14);
  S.flash = 6;
  S.sfx(S.MODE === "car" ? "boom" : "die");
  if (S.MODE === "car") AU.engineOff();
  float(S, px, py - 20, why || DEATH_WORDS[(S.deaths - 1) % DEATH_WORDS.length], "#ff4f9a", true);
  S.ui.died(S.deaths);
}

/** @param {Game} S */
export function stepDead(S) {
  S.dead++;
  S.P.dx += S.P.dvx;
  S.P.dy += S.P.dvy;
  S.P.dvy += 0.32;
  S.P.rot += 0.18;
  if (S.dead === 50) S.irisT = 1;
  if (S.irisT) S.irisT++;
  if (S.dead === 66) {
    load(S);
  }
  if (S.dead >= 66 + 20) {
    S.dead = 0;
    S.irisT = 0;
  }
}

/** @param {Game} S */
export function finish(S) {
  if (S.fin) return;
  S.fin = 1;
  S.finT = 0;
  S.sfx("door");
  setTimeout(() => S.sfx("win"), 250);
  if (S.MODE === "car") AU.engineOff();
}

/** @param {Game} S */
export function stepFin(S) {
  S.finT++;
  if (S.finT % 6 === 0)
    emit(
      S,
      S.cam + 40 + Math.random() * 320,
      20 + Math.random() * 80,
      10,
      ["#ffd23f", "#ff4f9a", "#7ef9ff", "#7fd66b", "#ffffff"],
      2.5,
      0.08,
      45,
    );
  if (S.finT === 80) S.ui.won(S.deaths, S.pickles);
}
