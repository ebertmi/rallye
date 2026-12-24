// Werkstatt (nur Dev-Server): Leiste, Zeitsteuerung und Neuladen für das Leveldesign
import { LEVELS, BONUS } from "../levels/index.ts";
import { play, setDevHooks } from "../app/game.ts";
import { onLevelsChanged } from "../levels/hot.ts";
import { drawOverlay } from "./overlay.ts";

let levelN = 0;
let game: Game | null = null;
let paused = false;
let stepRequested = false;
let speed = 1;
let overlayOn = true;
let pendingX: number | null = null;
let message = "";
let messageIsError = false;
let mouseX = 0;
let mouseY = 0;
let barFrames = 0;
let barText = "";
let bar: HTMLDivElement | null = null;
let textLine: HTMLDivElement | null = null;

/* Gurke an eine x-Position setzen (nur im Lauf-Modus), auf den obersten Boden darunter */
function placePlayerAt(x: number) {
  if (!game || game.mode !== "run") return;
  const player = game.player;
  player.x = x - player.w / 2;
  let top: Floor | null = null;
  for (const floor of game.floors) {
    if (floor.falling || x < floor.x || x > floor.x + floor.w) continue;
    if (!top || floor.y < top.y) top = floor;
  }
  if (!top) return;
  player.y = top.y - player.h;
  player.vx = player.vy = 0;
}

function restart(x: number | null) {
  pendingX = x;
  play(levelN);
}

function updateBar() {
  if (!textLine) return;
  const parts = [
    `Werkstatt ${levelId()}`,
    `Frame ${game?.frame ?? 0}`,
    `Tempo ${speed}`,
    `Godmode ${window.__god ? "an" : "aus"}`,
  ];
  if (paused) parts.push("pausiert");
  parts.push(`${mouseX}, ${mouseY}`);
  const text = parts.join(" · ") + (message ? " · " + message : "");
  if (text === barText) return;
  barText = text;
  textLine.textContent = text;
  textLine.style.color = messageIsError ? "#f66" : "#fff";
}

function levelId() {
  const level = [...LEVELS, BONUS][levelN - 1];
  return level ? level.id : "?";
}

function setMessage(text: string, isError = false) {
  message = text;
  messageIsError = isError;
  updateBar();
}

function buildBar() {
  bar = document.createElement("div");
  bar.id = "werkstatt";
  bar.className = "gurke-werkstatt";
  bar.style.cssText =
    "position:fixed;top:0;left:0;z-index:1000;font:12px monospace;background:rgba(0,0,0,.7);color:#fff;padding:4px 8px;pointer-events:none";
  textLine = document.createElement("div");
  const keysLine = document.createElement("div");
  keysLine.textContent =
    "W Einblendung · P Pause · . Einzelbild · 1/2/3 Tempo ½/¼/1 · G Godmode · R neu · Klick kopiert x,y · Umschalt+Klick setzt Gurke";
  bar.append(textLine, keysLine);
  document.body.appendChild(bar);
}

function onKey(e: KeyboardEvent) {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const key = e.key;
  let handled = true;
  if (key === "p" || key === "P") paused = !paused;
  else if (key === ".") {
    paused = true;
    stepRequested = true;
  } else if (key === "1") speed = 0.5;
  else if (key === "2") speed = 0.25;
  else if (key === "3") speed = 1;
  else if (key === "g" || key === "G") window.__god = window.__god ? 0 : 1;
  else if (key === "r" || key === "R") restart(null);
  else if (key === "w" || key === "W") overlayOn = !overlayOn;
  else handled = false;
  if (!handled) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  updateBar();
}

function gamePoint(e: MouseEvent) {
  const canvas = document.getElementById("cv") as HTMLCanvasElement;
  const rect = canvas.getBoundingClientRect();
  const cameraX = game ? game.cameraX : 0;
  const cameraY = game ? game.cameraY : 0;
  const viewWidth = game ? game.viewWidth : rect.width;
  return {
    x: Math.round(cameraX + ((e.clientX - rect.left) / rect.width) * viewWidth),
    y: Math.round(cameraY + ((e.clientY - rect.top) / rect.height) * 240),
  };
}

export function startWerkstatt(levelIdText: string) {
  buildBar();
  const index = [...LEVELS, BONUS].findIndex((level) => level.id === levelIdText);
  if (index < 0) {
    setMessage(`Unbekanntes Level: ${levelIdText}`, true);
    return;
  }
  levelN = index + 1;
  window.__god = 1;
  addEventListener("keydown", onKey, true);

  const canvas = document.getElementById("cv") as HTMLCanvasElement;
  /* Klicks gehören der Werkstatt: das Spiel soll dabei weder Bazooka feuern noch die Pause beenden */
  canvas.addEventListener("pointerdown", (e) => e.stopImmediatePropagation(), true);
  canvas.addEventListener("mousemove", (e) => {
    const point = gamePoint(e);
    mouseX = point.x;
    mouseY = point.y;
  });
  canvas.addEventListener("click", (e) => {
    const point = gamePoint(e);
    if (e.shiftKey) placePlayerAt(point.x);
    else {
      navigator.clipboard?.writeText(`${point.x}, ${point.y}`);
      setMessage("kopiert");
    }
  });

  onLevelsChanged((error) => {
    if (error) {
      setMessage(error.message, true);
      return;
    }
    setMessage("neu geladen");
    restart(game && game.mode === "run" ? game.player.x + game.player.w / 2 : null);
  });

  window.__werkstatt = {
    get state() {
      return { levelN, paused, speed, overlayOn, frame: game?.frame ?? 0, message };
    },
  };

  setDevHooks({
    adjustDelta: (delta, g) => {
      game = g;
      if (stepRequested) {
        stepRequested = false;
        return 1000 / 60;
      }
      if (paused) return 0;
      return delta * speed;
    },
    afterDraw: (g) => {
      game = g;
      if (overlayOn) drawOverlay(g, { x: mouseX, y: mouseY });
      if (pendingX !== null) {
        placePlayerAt(pendingX);
        pendingX = null;
      }
      if (++barFrames >= 10) {
        barFrames = 0;
        updateBar();
      }
    },
    won: () => restart(null),
  });
  updateBar();
  play(levelN);
}
