// Werkstatt (nur Dev-Server): Leiste, Zeitsteuerung und Neuladen für das Leveldesign
import { LEVELS, BONUS } from "../levels/index.ts";
import { play, setDevHooks } from "../app/game.ts";
import { onLevelsChanged } from "../levels/hot.ts";
import { drawOverlay } from "./overlay.ts";
import { clampCam, focusX } from "../engine/util.ts";
import { initEditor, editorKey, editorPointerDown, drawEditor, isEditing } from "./editor/index.ts";

let levelId = ""; /* gemerkt wird die ID, nicht die Nummer: Live-Neuladen kann neu nummerieren */
let levelN = 0;
let game: Game | null = null;
let paused = false;
let stepRequested = false;
let speed = 1;
let overlayOn = true;
let pendingX: number | null = null;
/* Kamera im Bearbeiten-Modus: von der Werkstatt gesteuert (Pfeiltasten, Mausrad), bleibt beim Neuladen stehen */
let view: { x: number; y: number } | null = null;
let snapCamera = false; /* nach dem Setzen der Gurke die Kamera sofort an ihre übliche Stelle (statt hinzugleiten) */
const SCROLL_STEP = 40;
const SCROLL_STEP_FAR = 200;
let message = "";
let messageIsError = false;
let mouseX = 0;
let mouseY = 0;
let mouseClient: { x: number; y: number } | null = null; /* letzte Mausposition auf dem Bildschirm */
let barFrames = 0;
let barText = "";
let bar: HTMLDivElement | null = null;
let textLine: HTMLDivElement | null = null;

const hooks: Partial<GameUi> = {
  adjustDelta: (delta, g) => {
    game = g;
    if (stepRequested) {
      stepRequested = false;
      return 1000 / 60;
    }
    if (view) {
      /* gesteuerte Kamera, jedes Bild neu (Neuladen setzt sie sonst zurück) */
      clampView(g);
      g.cameraX = view.x;
      g.cameraY = view.y;
    }
    if (paused) return 0;
    return delta * speed;
  },
  afterDraw: (g) => {
    game = g;
    /* Maus jedes Bild neu umrechnen: die Kamera bewegt sich auch, wenn die Maus stillsteht */
    if (mouseClient) ({ x: mouseX, y: mouseY } = gamePoint(mouseClient.x, mouseClient.y));
    if (overlayOn) drawOverlay(g, mouseClient ? { x: mouseX, y: mouseY } : null);
    drawEditor(g);
    if (pendingX !== null) {
      placePlayerAt(pendingX);
      pendingX = null;
    }
    if (snapCamera) {
      snapCamera = false;
      if (g.mode === "run") g.cameraX = clampCam(g, focusX(g) - 170); /* wie beim Laden (load.ts) */
    }
    if (++barFrames >= 10) {
      barFrames = 0;
      updateBar();
    }
  },
  /* erst nach dem laufenden Bild neu starten: won wird mitten im Frame des alten Spiels gerufen */
  won: () => setTimeout(() => restart(null)),
};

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
  if (!top) {
    /* kein Boden genau hier (Lücke): den nächsten Boden rechts davon nehmen */
    const next = game.floors.filter((floor) => !floor.falling && floor.x + floor.w > x).sort((a, b) => a.x - b.x)[0];
    if (!next) return;
    player.x = Math.max(x, next.x + 4) - player.w / 2;
    top = next;
  }
  player.y = top.y - player.h;
  player.vx = player.vy = 0;
}

/* Nummer zur gemerkten ID (null, wenn es das Level nicht mehr gibt) */
function findLevelN(): number | null {
  const index = [...LEVELS, BONUS].findIndex((level) => level.id === levelId);
  if (index < 0) return null;
  return index === LEVELS.length ? 33 : index + 1;
}

function restart(x: number | null) {
  const n = findLevelN();
  if (n === null) {
    setMessage(`Level ${levelId} gibt es nicht mehr`, true);
    return;
  }
  levelN = n;
  pendingX = x;
  setDevHooks(hooks, levelN); /* Haken nur für das Werkstatt-Level, nicht für andere Level von der Karte */
  play(levelN);
}

function updateBar() {
  if (!textLine) return;
  const parts = [
    `Werkstatt ${levelId}`,
    `Frame ${game?.frame ?? 0}`,
    `Tempo ${speed}`,
    `Godmode ${window.__god ? "an" : "aus"}`,
  ];
  if (isEditing()) parts.push("BEARBEITEN");
  if (view && game)
    parts.push(`Sicht ${Math.round(view.x)}–${Math.round(view.x + game.viewWidth)} von ${game.levelWidth}`);
  if (paused) parts.push("pausiert");
  parts.push(`${mouseX}, ${mouseY}`);
  const text = parts.join(" · ") + (message ? " · " + message : "");
  if (text === barText) return;
  barText = text;
  textLine.textContent = text;
  textLine.style.color = messageIsError ? "#f66" : "#fff";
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
    "E Bearbeiten (dort ←/→, Pos1/Ende oder Mausrad scrollen, Umschalt = weit) · O Einblendung · P Pause · . Einzelbild · 1/2/3 Tempo ½/¼/1 · G Godmode · R neu · Klick kopiert x,y · Alt+Klick setzt Gurke";
  bar.append(textLine, keysLine);
  document.body.appendChild(bar);
}

/* aktuelles Level aus den (ggf. live neu geladenen) Daten */
function currentLevel(): Level | null {
  return [...LEVELS, BONUS][levelN - 1] ?? null;
}

function onKey(e: KeyboardEvent) {
  /* Eingabefelder (z. B. im Editor-Panel) behalten ihre Tasten */
  if ((e.target as HTMLElement | null)?.closest?.("input, select, textarea")) return;
  if (editorKey(e)) {
    e.preventDefault();
    e.stopImmediatePropagation();
    updateBar();
    return;
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const key = e.key;
  if (view && scrollKey(key, e.shiftKey)) {
    e.preventDefault();
    e.stopImmediatePropagation();
    updateBar();
    return;
  }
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
  else if (key === "o" || key === "O") overlayOn = !overlayOn; /* nicht W: W ist Springen */
  else handled = false;
  if (!handled) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  updateBar();
}

/* Bearbeiten an: Kamera bleibt, wo sie ist, und gehört ab jetzt der Werkstatt.
   Bearbeiten aus: Level startet neu, die Gurke steht am linken Teil der gerade sichtbaren Stelle. */
function editingChanged(editing: boolean) {
  if (editing) {
    view = { x: game?.cameraX ?? 0, y: game?.cameraY ?? 0 };
    restart(game && game.mode === "run" ? game.player.x + game.player.w / 2 : null);
    paused = true;
    return;
  }
  const seen = view;
  view = null;
  paused = false;
  if (game && game.mode === "run" && seen) {
    restart(seen.x + 60);
    snapCamera = true;
  } else restart(null);
}

/* Kamera im Bearbeiten-Modus in den Levelgrenzen halten */
function clampView(g: Game) {
  if (!view) return;
  view.x = Math.max(0, Math.min(view.x, g.levelWidth - g.viewWidth));
  const top = g.level.tower ? Math.min(0, g.level.tower) : 0;
  view.y = Math.max(top, Math.min(view.y, 0));
}

/* Pfeiltasten, Pos1/Ende im Bearbeiten-Modus (keine Buchstaben: D ist dort Kopieren); true = verbraucht */
function scrollKey(key: string, far: boolean): boolean {
  if (!view) return false;
  const step = far ? SCROLL_STEP_FAR : SCROLL_STEP;
  if (key === "ArrowLeft") view.x -= step;
  else if (key === "ArrowRight") view.x += step;
  else if (key === "ArrowUp") view.y -= step;
  else if (key === "ArrowDown") view.y += step;
  else if (key === "Home") view.x = 0;
  else if (key === "End") view.x = Infinity;
  else return false;
  if (game) clampView(game);
  return true;
}

/* Bildschirm → Spielkoordinaten. Das Bild sitzt per object-fit: contain im Canvas (Rand, ggf. Balken links/rechts oder oben/unten). */
function gamePoint(clientX: number, clientY: number) {
  const canvas = document.getElementById("cv") as HTMLCanvasElement;
  const rect = canvas.getBoundingClientRect();
  const viewWidth = game ? game.viewWidth : 400;
  const scale = Math.min(canvas.clientWidth / viewWidth, canvas.clientHeight / 240);
  const left = rect.left + canvas.clientLeft + (canvas.clientWidth - viewWidth * scale) / 2;
  const top = rect.top + canvas.clientTop + (canvas.clientHeight - 240 * scale) / 2;
  return {
    x: Math.round((game ? game.cameraX : 0) + (clientX - left) / scale),
    y: Math.round((game ? game.cameraY : 0) + (clientY - top) / scale),
  };
}

export function startWerkstatt(levelIdText: string) {
  buildBar();
  const index = [...LEVELS, BONUS].findIndex((level) => level.id === levelIdText);
  if (index < 0) {
    setMessage(`Unbekanntes Level: ${levelIdText}`, true);
    return;
  }
  levelId = levelIdText;
  window.__god = 1;
  addEventListener("keydown", onKey, true);

  const canvas = document.getElementById("cv") as HTMLCanvasElement;
  /* Klicks gehören der Werkstatt: das Spiel soll dabei weder Bazooka feuern noch die Pause beenden */
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      editorPointerDown(e);
      e.stopImmediatePropagation();
    },
    true,
  );
  canvas.addEventListener("mousemove", (e) => {
    mouseClient = { x: e.clientX, y: e.clientY };
  });
  canvas.addEventListener("mouseleave", () => {
    mouseClient = null;
  });
  canvas.addEventListener("click", (e) => {
    if (isEditing()) return;
    const point = gamePoint(e.clientX, e.clientY);
    if (e.altKey) placePlayerAt(point.x); /* nicht Umschalt: Umschalt ist im Spiel F (Bazooka, Durchfallen) */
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

  /* Mausrad / Trackpad im Bearbeiten-Modus: Kamera verschieben */
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (!view || !game) return;
      e.preventDefault();
      const tower = !!game.level.tower;
      const factor = e.shiftKey ? 3 : 1;
      view.x += (e.deltaX + (tower || e.deltaX !== 0 ? 0 : e.deltaY)) * 0.5 * factor;
      if (tower) view.y += e.deltaY * 0.5 * factor;
      updateBar();
    },
    { passive: false },
  );

  window.__werkstatt = {
    get state() {
      return {
        levelId,
        levelN,
        paused,
        speed,
        overlayOn,
        frame: game?.frame ?? 0,
        message,
        mouseX,
        mouseY,
        view: view ? { ...view } : null,
      };
    },
  };

  initEditor({
    getGame: () => game,
    getLevelN: () => levelN,
    getLevel: currentLevel,
    setPaused: (value) => {
      paused = value;
    },
    restart,
    editingChanged,
    setMessage,
    toWorld: gamePoint,
  });

  updateBar();
  restart(null);
}
