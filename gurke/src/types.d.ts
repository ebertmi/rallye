// Globale Typen für JSDoc (@param {Game} S usw.), kein Import nötig.
// Felder stehen unter ihren heutigen (alten) Namen; die Umbenennung folgt in späteren Aufgaben.

/* ---------- Level-Daten (Schema: src/levels/schema.js) ---------- */
interface LevelFloor {
  from: number;
  to: number;
  fall?: number;
  y?: number;
}
interface LevelPlat {
  x: number;
  y: number;
  w: number;
  ax?: number;
  ay?: number;
  per?: number;
  ph?: number;
}
interface LevelMovingPlat {
  x: number;
  y: number;
  w: number;
  ax: number;
  ay: number;
  per: number;
  ph: number;
}
interface LevelSpike {
  from: number;
  to: number;
  trig?: number;
  y?: number;
  back?: number;
}
interface LevelRange {
  from: number;
  to: number;
}
interface LevelCrush {
  from: number;
  to: number;
  trig: number;
  back?: number;
  stack?: number;
}
interface LevelSaw {
  x: number;
  y: number;
  r: number;
  ax: number;
  ay: number;
  per: number;
  ph: number;
  kind?: string;
}
interface LevelFoe {
  x: number;
  from: number;
  to: number;
  speed: number;
  kind?: string;
  y?: number;
}
interface LevelTree {
  x: number;
  apples: number;
  regrow?: number;
  lead?: number;
}
interface LevelDrop {
  x: number;
  every: number;
  ph: number;
}
interface LevelThrower {
  x: number;
  y: number;
  every: number;
  ph: number;
}
interface LevelFlame {
  x: number;
  dir: string;
  len: number;
  per: number;
  on: number;
  ph: number;
  y?: number;
}
interface LevelBoard {
  x: number;
  w: number;
  toX: number;
  speed: number;
}
interface LevelSign {
  x: number;
  text: string;
}
interface LevelCheckpoint {
  x: number;
  y?: number;
}
interface LevelObstacle {
  x: number;
  kind?: string;
}
interface LevelBird {
  x: number;
  y: number;
  kind: string;
  speed: number;
}
interface LevelTower {
  x: number;
  w: number;
  top: number;
  hang?: boolean;
}
interface LevelPoint {
  x: number;
  y: number;
}
interface LevelTank {
  x: number;
  w: number;
  from: number;
  to: number;
  speed: number;
  every: number;
}
interface LevelHop {
  when: string;
  at: number;
  x: number;
  y: number;
}
interface LevelDoor {
  x: number;
  y: number;
  hops?: LevelHop[];
  cp?: number[];
  run?: number;
  to?: number;
}
interface LevelBoss {
  kind: string;
  hp: number;
}

/** Ein Level (Felder aus schema.js, dazu die abgeleiteten Schlüssel) */
interface Level {
  floor?: LevelFloor[];
  plats?: LevelPlat[];
  mps?: LevelMovingPlat[];
  spikes?: LevelSpike[];
  rspikes?: LevelRange[];
  crush?: LevelCrush[];
  saws?: LevelSaw[];
  foes?: LevelFoe[];
  trees?: LevelTree[];
  drops?: LevelDrop[];
  throwers?: LevelThrower[];
  flames?: LevelFlame[];
  boards?: LevelBoard[];
  gpads?: LevelRange[];
  rpads?: LevelRange[];
  roof?: LevelRange[];
  signs?: LevelSign[];
  cps?: LevelCheckpoint[];
  obst?: LevelObstacle[];
  birds?: LevelBird[];
  towers?: LevelTower[];
  tramps?: LevelPoint[];
  pickles?: LevelPoint[];
  tanks?: LevelTank[];
  gpad?: LevelRange;
  mega?: { x: number };
  jarAt?: LevelPoint;
  door?: LevelDoor;
  boss?: LevelBoss;
  /** Polylinien [[x, y], …] */
  track?: number[][][];
  name: string;
  hello?: string;
  tip?: string;
  w?: number;
  mode?: string;
  theme?: number;
  spawn?: number;
  spawnY?: number;
  g?: number;
  ceil?: number;
  flip?: boolean;
  climb?: boolean;
  water?: boolean;
  roofY?: number;
  finish?: number;
  scroll?: number;
  sink?: number;
  sea?: number;
  seaColor?: string;
  dropKind?: string;
  throwRange?: number;
  throwSlow?: number;
  tires?: number;
  tower?: number;
  chase?: number;
  chaser?: string;
  bonus?: number;
  shadows?: boolean;
  /* abgeleitet (levels/index.js) */
  n?: number;
  world?: number;
  stage?: number;
  id?: string;
  isBoss?: boolean;
  seed?: number;
}

/** Farben und Deko einer Welt (engine/themes.js) */
interface Theme {
  name: string;
  sky: string[];
  ground: string;
  edge: string;
  deco: string;
  far: string;
  near: string;
}

/* ---------- Spielobjekte ---------- */
/** Gurke im Lauf- und im Teppich-Modus (Felder je nach Modus unterschiedlich, deshalb optional) */
interface Player {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  face: number;
  ground?: boolean;
  coy?: number;
  on?: Board | Tank | MovingPlatform;
  carry?: number;
  bnc?: number;
  sq?: number;
  run?: number;
  dj?: number;
  jl?: number;
  spin?: number;
  clk?: number;
  climb?: boolean;
  drop?: number;
  glide?: boolean;
  fl?: number;
  fk?: boolean;
  baz?: number;
  pupsT?: number;
  tilt?: number;
  /* Todesanimation */
  dx?: number;
  dy?: number;
  dvx?: number;
  dvy?: number;
  rot?: number;
}

interface Car {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ground: boolean;
  ang: number;
  nitro: number;
  boost: boolean;
  jheld: boolean;
  wheel: number;
  air?: number;
  airNit?: number;
  wasBoost?: boolean;
}

/** Boss: gemeinsame Felder, dazu je Boss-Art eigene (dort optional) */
interface Boss {
  kind: string;
  name: string;
  hp: number;
  max: number;
  inv: number;
  dead: number;
  t: number;
  st: string;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  dir: number;
  ground: boolean;
  say: string;
  sayT: number;
  phase: number;
  /* Bazooka (bazooka.js) */
  bzGiven?: number;
  bzWait?: number;
  /* Krähe */
  a?: number;
  tx?: number;
  ty?: number;
  /* Lebkuchen */
  jt?: number;
  kb?: number;
  crouch?: number;
  jvx?: number;
  /* Mixer */
  spin?: number;
  /* Panzer */
  cool?: number;
  n?: number;
  pause?: number;
  face?: number;
  recoil?: number;
  lastT?: number;
  side?: number;
  lap?: number;
  edge?: number;
  ceilT?: number;
  toll?: number;
  tollCd?: number;
  dx?: number;
  thud?: number;
  down?: boolean;
  /* Prinzessin */
  q?: any[]; // Warteschlange; wird nur angelegt und nie gelesen
  arm?: number;
  sweat?: number;
  pr?: number;
  shock?: number;
  last?: string;
  lastHi?: boolean;
  k?: number;
  /* Tomate */
  wait?: number;
  sq?: number;
}

/** Eintrag der Boss-Tabelle (engine/boss/*.js); Zusatzfunktionen hat nicht jede Boss-Art */
interface BossType {
  name: string;
  init: (S: Game, o: LevelBoss) => Partial<Boss>;
  upd: (S: Game, b: Boss) => void;
  weak: (S: Game, b: Boss) => boolean;
  bouncy?: (S: Game, b: Boss) => boolean;
  spiky?: (S: Game, b: Boss) => boolean;
  soft?: number;
  hitBy: (S: Game, b: Boss) => void;
  draw: (S: Game, b: Boss) => void;
}

/** Geschoss (Boss-Würfe); Schalter wie warn, back, boom sind Zähler bzw. 0/1 */
interface Projectile {
  kind: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  g: number;
  rot: number;
  vr: number;
  w: number;
  h: number;
  life: number;
  gnd: string;
  warn?: number;
  ax?: number;
  back?: number;
  cent?: number;
  boom?: number;
  bob?: boolean;
}

interface Bird {
  x: number;
  y: number;
  y0: number;
  kind: string;
  sp: number;
  act: boolean;
  st: number;
  vx: number;
  vy: number;
  dead: boolean;
  ph: number;
  t?: number;
}
interface Board {
  x: number;
  y: number;
  w: number;
  h: number;
  x2: number;
  sp: number;
  go: boolean;
}
interface Checkpoint {
  x: number;
  y: number;
  on: boolean;
}
interface CheckpointState {
  x: number;
  y: number;
  dm?: number;
}
interface Crusher {
  x: number;
  y: number;
  w: number;
  h: number;
  t: number;
  back?: number;
  on: boolean;
  vy: number;
  done: boolean;
  gy: number;
  after?: Crusher;
  wait?: number;
}
interface Dropper {
  x: number;
  every: number;
  ph: number;
}
interface Floor {
  x: number;
  y: number;
  w: number;
  h: number;
  t: number;
  fall: boolean;
  vy: number;
  st: number;
  roof?: number;
}
interface Flame {
  x: number;
  y: number;
  dir: string; // "up", "down" oder seitwärts
  len: number;
  per: number;
  on: number;
  ph: number;
}
interface Foe {
  x: number;
  y: number;
  w: number;
  h: number;
  a: number;
  b: number;
  sp: number;
  kind: string;
  dir: number;
  dead: number;
  ph: number;
  vy?: number;
  yy?: number; // Flughöhe der Biene
}
interface MovingPlatform {
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
  ax: number;
  ay: number;
  per: number;
  ph: number;
  st: number;
  gone: number;
  crumble: number;
}
interface Saw {
  x: number;
  y: number;
  cx: number;
  cy: number;
  r: number;
  ax: number;
  ay: number;
  per: number;
  ph: number;
  kind?: string;
}
interface Spike {
  x: number;
  y: number;
  w: number;
  h: number;
  t: number;
  back: number;
}
interface Tank {
  x: number;
  y: number;
  w: number;
  h: number;
  a: number;
  b: number;
  sp: number;
  every: number;
  dir: number;
  n: number;
  pause: number;
  face: number;
  dx: number;
}
interface Thrower {
  x: number;
  y: number;
  every: number;
  ph: number;
  arm: number;
}
interface Tire {
  x: number;
  y: number;
  vx: number;
  vy: number;
  warn: number;
  rot: number;
  side: number;
  dead?: number;
}
interface Trampoline {
  x: number;
  y: number;
  sq: number;
}
interface Tree {
  x: number;
  apples: Apple[];
}
interface Apple {
  x: number;
  y: number;
  hx: number;
  hy: number;
  st: number;
  vy: number;
  regrow: number;
  ahead: number;
  wait: number;
  t?: number;
}
interface Door {
  x: number;
  y: number;
  hops: any[][]; // [Bedingung, Wert, x, y]: gemischte Typen, wird in load.js und run-camera.js unterschiedlich gelesen
  moving: boolean;
  moved: number;
  tx: number;
  ty: number;
}
/** Einsammelbares (Gurkenglas-Stück, Nitro-Flasche, Mega-Gurke) */
interface Pickup {
  x: number;
  y?: number; // Nitro-Flaschen bekommen y erst nach dem Anlegen
  got: boolean;
}
interface Jar {
  x: number;
  y: number;
}
interface Tower {
  x: number;
  w: number;
  top: number;
  hang: boolean;
}
interface Obstacle {
  x: number;
  kind: string;
}
interface Knockout {
  t: number;
  x: number;
  y: number;
  c: string[];
  name: string;
}
interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  g: number;
  life: number;
  max: number;
  c: string;
  s: number;
}
interface FloatText {
  x: number;
  y: number;
  t: string;
  c: string;
  life: number;
  big: boolean;
}
interface Ring {
  x: number;
  y: number;
  r: number;
  max: number;
  c: string;
  w: number;
}
interface Rocket {
  x: number;
  y: number;
  vx: number;
  f: number;
  t: number;
  w: boolean;
}
interface ScreenSplat {
  x: number;
  y: number;
  r: number;
  c: string;
  life: number;
  max: number;
  dr: number[][];
}
interface Splat {
  x: number;
  y: number;
  blobs: any[][]; // [dx, dy, Radius, Farbe]: gemischte Typen
  life: number;
  max: number;
}
interface Star {
  x: number;
  y: number;
  s: number;
}
interface Decoration {
  x: number;
  y: number;
  s: number;
  t: number;
}
interface Confetto {
  x: number;
  y: number;
  vx: number;
  vy: number;
  a: number;
  va: number;
  c: string;
  life: number;
}
interface BazookaPickup {
  x: number;
  y: number;
  w: number;
  h: number;
  t: number;
}

/** Fläche, auf der der Spieler stehen kann (aus solids() in modes/run.js) */
interface Solid {
  x: number;
  y: number;
  w: number;
  h: number;
  f?: Floor;
  b?: Board | Tank | MovingPlatform;
  mp?: number;
  tank?: number;
}

/** Tasten, die der Spieler gedrückt hält (gemeinsam mit window.keys und den Touch-Knöpfen) */
interface Keys {
  L: boolean;
  R: boolean;
  J: boolean;
  F: boolean;
}

/** Rückrufe der Oberfläche (src/app/game.js) an die Engine */
interface GameUi {
  keys: Keys;
  sfx: (name: string) => void;
  cape?: number;
  powers?: { dj?: boolean; glide?: boolean; jar?: boolean };
  arm?: (n: number, icon?: string) => void;
  tip: (text: string) => void;
  died: (deaths: number) => void;
  won: (deaths: number, pickles?: number) => void;
  jar?: (n: number) => void;
}

/** Was runLevel nach außen gibt (Steuerung und Fenster in den Golden-Test) */
interface GameApi {
  stop(): void;
  readonly paused: boolean;
  setPaused(v: boolean): void;
  readonly deaths: number;
  /** Lesezugriff und Schritt-Funktionen für Golden- und Smoke-Test */
  debug: GameDebug;
}

/** Nur lesbare Sicht auf den Zustand plus Schritt-Funktionen (die Namen sind der Vertrag mit test/) */
interface GameDebug {
  /* nur lesbare Getter auf gleichnamige Felder von Game */
  readonly D: Door | null;
  readonly SP: Spike[];
  readonly CR: Crusher[];
  readonly TY: Tire[];
  readonly tyT: number;
  readonly SW: Saw[];
  readonly NB: Pickup[];
  readonly MEGA: Pickup | null;
  readonly deaths: number;
  readonly megaAt: number;
  readonly FO: Foe[];
  readonly megaT: number;
  readonly BD: Board[];
  readonly BZ: BazookaPickup | null;
  readonly JAR: Jar | null;
  readonly jarSt: number;
  readonly bt: number;
  readonly btN: number;
  readonly P: Player;
  readonly BI: Bird[];
  readonly C: Car;
  readonly BS: Boss | null;
  readonly cam: number;
  readonly fr: number;
  readonly dead: number;
  readonly fin: number;
  readonly PR: Projectile[];
  readonly F: Floor[];
  readonly MP: MovingPlatform[];
  readonly FL: Flame[];
  readonly TH: Thrower[];
  readonly TRS: Tree[];
  readonly TW: Tower[];
  readonly TK: Tank[];
  readonly DR: Dropper[];
  readonly OB: Obstacle[];
  readonly CPS: Checkpoint[];
  readonly PK: Pickup[];
  readonly TRA: Trampoline[];
  readonly gs: number;
  readonly camY: number;
  readonly wind: number;
  readonly slow: number;

  trackY(x: number): number | null;
  step(...a: any[]): any;
  draw(...a: any[]): any;
  die(...a: any[]): any;
  finish(...a: any[]): any;
  setCp(x: number, y?: number): void;
}

/** Rechteck für Kollisionen (hit, shrink) */
interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Zustand eines laufenden Levels (früher lokale Variablen in runLevel) */
interface Game {
  ARENA: boolean;
  BD: Board[];
  BI: Bird[];
  BS: Boss | null;
  BZ: BazookaPickup | null;
  C: Car;
  CAPE: number;
  CF: Confetto[];
  CPS: Checkpoint[];
  CR: Crusher[];
  D: Door | null;
  DECO: Decoration[];
  DR: Dropper[];
  F: Floor[];
  FL: Flame[];
  FO: Foe[];
  FX: FloatText[];
  G: number;
  HX: number;
  JAR: Jar | null;
  KO: Knockout | null;
  L: Level;
  MEGA: Pickup | null;
  MODE: string;
  MP: MovingPlatform[];
  NB: Pickup[];
  OB: Obstacle[];
  P: Player;
  PK: Pickup[];
  PR: Projectile[];
  PT: Particle[];
  PW: { dj?: boolean; glide?: boolean; jar?: boolean };
  RING: Ring[];
  ROCK: Rocket[];
  SCR: ScreenSplat[];
  SKY: CanvasGradient | null;
  SP: Spike[];
  SPL: Splat[];
  STARS: Star[];
  SW: Saw[];
  T: Theme;
  TH: Thrower[];
  TK: Tank[];
  TOUCH: boolean;
  TRA: Trampoline[];
  TRK: number[][][] | null;
  TRS: Tree[];
  TW: Tower[];
  TY: Tire[];
  VW: number;
  W: number;
  acc: number;
  api: GameApi;
  banner: number;
  bt: number;
  btCd: number;
  btN: number;
  cam: number;
  camV: number;
  camY: number;
  cpt: CheckpointState | null;
  cv: HTMLCanvasElement;
  cx: CanvasRenderingContext2D;
  dead: number;
  deaths: number;
  dpr: number;
  fin: number;
  finT: number;
  flash: number;
  fr: number;
  gs: number;
  inv: number;
  irisT: number;
  jarSt: number;
  keys: Keys;
  last: number;
  megaAt: number;
  megaT: number;
  paused: boolean;
  pickles: number;
  progMax: number;
  raf: number;
  rng: number;
  sfx: (name: string) => void;
  shakeA: number;
  shakeT: number;
  slow: number;
  stopped: boolean;
  tyT: number;
  ui: GameUi;
  wind: number;
}
