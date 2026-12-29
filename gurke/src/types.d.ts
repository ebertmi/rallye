// Globale Typen für JSDoc (@param {Game} game usw.), kein Import nötig.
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
  trig?: number; // steht still (Position bei Phase ph), bis die Gurke x = trig erreicht; nur Lauf-Modus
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
  hang?: number | boolean; // in den Level-Daten 0/1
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
  facing: number;
  onGround?: boolean;
  coyoteTime?: number;
  standingOn?: Board | Tank | MovingPlatform;
  carryVx?: number;
  bounceTimer?: number;
  squash?: number;
  runPhase?: number;
  doubleJumpReady?: number;
  jumpHeld?: number;
  spinTimer?: number;
  climbLocked?: number;
  climb?: boolean;
  dropTimer?: number;
  gliding?: boolean;
  fireLatch?: number;
  lastFireKey?: boolean;
  hasBazooka?: number;
  fartTimer?: number;
  tilt?: number;
  /* Todesanimation */
  dx?: number;
  dy?: number;
  deathVx?: number;
  deathVy?: number;
  rotation?: number;
}

interface Car {
  x: number;
  y: number;
  vx: number;
  vy: number;
  onGround: boolean;
  angle: number;
  nitro: number;
  boost: boolean;
  jumpHeld: boolean;
  wheelAngle: number;
  airTime?: number;
  airNitro?: number;
  wasBoosting?: boolean;
}

/** Boss: gemeinsame Felder, dazu je Boss-Art eigene (dort optional) */
interface Boss {
  kind: string;
  name: string;
  hp: number;
  maxHp: number;
  invincibleTimer: number;
  dead: number;
  timer: number;
  mode: string;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  dir: number;
  onGround: boolean;
  sayText: string;
  sayTimer: number;
  phase: number;
  /* Bazooka (bazooka.js) */
  bzGiven?: number;
  bzWait?: number;
  /* Krähe */
  angle?: number;
  targetX?: number;
  targetY?: number; // nur gesetzt (Krähe), nie gelesen
  /* Lebkuchen */
  jumpTimer?: number;
  knockback?: number;
  crouch?: number;
  jumpVx?: number;
  /* Mixer */
  spin?: number;
  /* Panzer */
  cooldown?: number;
  shotCount?: number;
  pauseTimer?: number;
  facing?: number;
  recoil?: number;
  lastShotFrame?: number;
  side?: number;
  lapTimer?: number;
  edgeDir?: number;
  ceilingTimer?: number;
  frenzyTimer?: number;
  frenzyCooldown?: number;
  dx?: number;
  thud?: number;
  down?: boolean;
  /* Prinzessin */
  queue?: any[]; // Warteschlange; wird nur angelegt und nie gelesen
  armTimer?: number;
  sweat?: number;
  isPrincess?: number;
  shock?: number;
  lastAttack?: string;
  lastHigh?: boolean;
  throwCount?: number;
  /* Tomate */
  waitTimer?: number;
  squash?: number;
}

/** Eintrag der Boss-Tabelle (engine/boss/*.js); Zusatzfunktionen hat nicht jede Boss-Art */
interface BossType {
  name: string;
  init: (S: Game, o: LevelBoss) => Partial<Boss>;
  update: (S: Game, b: Boss) => void;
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
  gravity: number;
  rotation: number;
  spinSpeed: number;
  w: number;
  h: number;
  life: number;
  groundMode: string;
  warnTimer?: number;
  accelX?: number;
  returns?: number;
  centered?: number;
  explodes?: number;
  bobs?: boolean;
}

interface Bird {
  x: number;
  y: number;
  baseY: number;
  kind: string;
  speed: number;
  active: boolean;
  mode: number;
  vx: number;
  vy: number;
  dead: boolean;
  phase: number;
  timer?: number;
}
interface Board {
  x: number;
  y: number;
  w: number;
  h: number;
  toX: number;
  speed: number;
  moving: boolean;
}
interface Checkpoint {
  x: number;
  y: number;
  active: boolean;
}
interface CheckpointState {
  x: number;
  y: number;
  doorMoves?: number;
}
interface Crusher {
  x: number;
  y: number;
  w: number;
  h: number;
  trigger: number;
  back?: number;
  falling: boolean;
  vy: number;
  landed: boolean;
  groundY: number;
  after?: Crusher;
  waitTimer?: number;
}
interface Dropper {
  x: number;
  every: number;
  phase: number;
}
interface Floor {
  x: number;
  y: number;
  w: number;
  h: number;
  trigger: number;
  falling: boolean;
  vy: number;
  crumbleTimer: number;
  isRoof?: number;
}
interface Flame {
  x: number;
  y: number;
  dir: string; // "up", "down" oder seitwärts
  len: number;
  period: number;
  onTime: number;
  phase: number;
}
/** Eine Flamme mit ihren Flacker-Rechtecken dieses Bildes (nur Anzeige) */
interface FlameFlicker {
  flame: Flame;
  state: number;
  baseY: number;
  rects: { x: number; y: number; w: number; h: number; color: string }[];
}
interface Foe {
  x: number;
  y: number;
  w: number;
  h: number;
  fromX: number;
  toX: number;
  speed: number;
  kind: string;
  dir: number;
  dead: number;
  phase: number;
  vy?: number;
  hoverY?: number; // Flughöhe der Biene
}
interface MovingPlatform {
  x: number;
  y: number;
  w: number;
  h: number;
  centerX: number;
  centerY: number;
  ampX: number;
  ampY: number;
  period: number;
  phase: number;
  crumbleTimer: number;
  goneTimer: number;
  crumbles: number;
}
interface Saw {
  x: number;
  y: number;
  centerX: number;
  centerY: number;
  radius: number;
  ampX: number;
  ampY: number;
  period: number;
  phase: number;
  kind?: string;
  trigger?: number; // wartet, bis die Mitte der Gurke x = trigger erreicht
  startFrame?: number; // Frame, in dem sie losgefahren ist
}
interface Spike {
  x: number;
  y: number;
  w: number;
  h: number;
  trigger: number;
  backAfter: number;
}
interface Tank {
  x: number;
  y: number;
  w: number;
  h: number;
  fromX: number;
  toX: number;
  speed: number;
  every: number;
  dir: number;
  shotCount: number;
  pauseTimer: number;
  facing: number;
  dx: number;
}
interface Thrower {
  x: number;
  y: number;
  every: number;
  phase: number;
  armTimer: number;
}
interface Tire {
  x: number;
  y: number;
  vx: number;
  vy: number;
  warnTimer: number;
  rotation: number;
  side: number;
  dead?: number;
}
interface Trampoline {
  x: number;
  y: number;
  squash: number;
}
interface Tree {
  x: number;
  apples: Apple[];
}
interface Apple {
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  mode: number;
  vy: number;
  regrow: number;
  lead: number;
  waitTimer: number;
  timer?: number;
}
interface Door {
  x: number;
  y: number;
  hops: any[][]; // [Bedingung, Wert, x, y]: gemischte Typen, wird in load.js und run-camera.js unterschiedlich gelesen
  moving: boolean;
  moved: number;
  targetX: number;
  targetY: number;
}
/** Einsammelbares (Gurkenglas-Stück, Nitro-Flasche, Mega-Gurke) */
interface Pickup {
  x: number;
  y?: number; // Nitro-Flaschen bekommen y erst nach dem Anlegen
  collected: boolean;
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
  timer: number;
  x: number;
  y: number;
  color: string[];
  name: string;
}
interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}
interface FloatText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  isBig: boolean;
}
interface Ring {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  lineWidth: number;
}
interface Rocket {
  x: number;
  y: number;
  vx: number;
  direction: number;
  timer: number;
  w: boolean;
}
interface ScreenSplat {
  x: number;
  y: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
  drips: number[][];
}
interface Splat {
  x: number;
  y: number;
  blobs: any[][]; // [dx, dy, Radius, Farbe]: gemischte Typen
  life: number;
  maxLife: number;
}
interface Star {
  x: number;
  y: number;
  size: number;
}
interface Decoration {
  x: number;
  y: number;
  size: number;
  depth: number;
}
interface Confetto {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  color: string;
  life: number;
}
interface BazookaPickup {
  x: number;
  y: number;
  w: number;
  h: number;
  timer: number;
}

/** Fläche, auf der der Spieler stehen kann (aus solids() in modes/run.js) */
interface Solid {
  x: number;
  y: number;
  w: number;
  h: number;
  floor?: Floor;
  platform?: Board | Tank | MovingPlatform;
  oneWay?: number;
  isTank?: number;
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
  powers?: Powers;
  arm?: (n: number, icon?: string) => void;
  tip: (text: string) => void;
  died: (deaths: number) => void;
  won: (deaths: number, pickles?: number) => void;
  jar?: (n: number) => void;
  /* nur Werkstatt (Entwickler-Werkzeug): darf die Zeit pro Bildschirm-Frame ändern (0 = angehalten) */
  adjustDelta?: (delta: number, game: Game) => number;
  /* nur Werkstatt (Entwickler-Werkzeug): zeichnet nach draw in die Leinwand-Schicht */
  afterDraw?: (game: Game) => void;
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
  readonly door: Door | null;
  readonly spikes: Spike[];
  readonly crushers: Crusher[];
  readonly tires: Tire[];
  readonly tireTimer: number;
  readonly saws: Saw[];
  readonly nitroBottles: Pickup[];
  readonly megaPickup: Pickup | null;
  readonly deaths: number;
  readonly megaAfterDeaths: number;
  readonly foes: Foe[];
  readonly megaTimer: number;
  readonly boards: Board[];
  readonly bazooka: BazookaPickup | null;
  readonly jar: Jar | null;
  readonly jarState: number;
  readonly bulletTime: number;
  readonly bulletTimeLeft: number;
  readonly player: Player;
  readonly birds: Bird[];
  readonly car: Car;
  readonly boss: Boss | null;
  readonly cameraX: number;
  readonly frame: number;
  readonly dead: number;
  readonly finished: number;
  readonly projectiles: Projectile[];
  readonly floors: Floor[];
  readonly movingPlatforms: MovingPlatform[];
  readonly flames: Flame[];
  readonly throwers: Thrower[];
  readonly trees: Tree[];
  readonly towers: Tower[];
  readonly tanks: Tank[];
  readonly droppers: Dropper[];
  readonly obstacles: Obstacle[];
  readonly checkpoints: Checkpoint[];
  readonly pickles: Pickup[];
  readonly trampolines: Trampoline[];
  readonly gravityDir: number;
  readonly cameraY: number;
  readonly wind: number;
  readonly slow: number;
  readonly viewWidth: number;
  /** Anzahl aktiver Phaser-Ansichten (0 = Level zeichnet ganz über die Leinwand-Schicht) */
  readonly nativeViewCount: number;

  trackY(x: number): number | null;
  /** Gleichheitstest: denselben Zustand nur mit der Leinwand-Schicht zeichnen */
  drawLayerOnly(): void;
  step(...a: any[]): any; // Argumente werden durchgereicht
  draw(...a: any[]): any; // Argumente werden durchgereicht
  die(...a: any[]): any; // Argumente werden durchgereicht
  finish(...a: any[]): any; // Argumente werden durchgereicht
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
  /** Bildteile, die Phaser-Ansichten zeigen (src/phaser/views); die Leinwand-Schicht lässt sie aus */
  nativeViews: Set<string>;
  /** gewürfeltes Flackern der Flammen dieses Bildes (nur Anzeige, nicht im Golden-Zustand) */
  flameFlicker: FlameFlicker[];
  /** zählt loadLevel-Aufrufe (Start, Wiederbeleben, Checkpoint): Ansichten bauen sich danach neu auf */
  loadCount: number;
  /** Wackel-Versatz des aktuellen Bildes (aus draw), für die Phaser-Ansichten */
  shakeX: number;
  shakeY: number;
  isArena: boolean;
  boards: Board[];
  birds: Bird[];
  boss: Boss | null;
  bazooka: BazookaPickup | null;
  car: Car;
  cape: number;
  confetti: Confetto[];
  checkpoints: Checkpoint[];
  crushers: Crusher[];
  door: Door | null;
  decorations: Decoration[];
  droppers: Dropper[];
  floors: Floor[];
  flames: Flame[];
  foes: Foe[];
  floatTexts: FloatText[];
  gravity: number;
  hudX: number;
  jar: Jar | null;
  knockout: Knockout | null;
  level: Level;
  megaPickup: Pickup | null;
  mode: string;
  movingPlatforms: MovingPlatform[];
  nitroBottles: Pickup[];
  obstacles: Obstacle[];
  player: Player;
  pickles: Pickup[];
  projectiles: Projectile[];
  particles: Particle[];
  powers: Powers;
  rings: Ring[];
  rockets: Rocket[];
  screenSplats: ScreenSplat[];
  skyGradient: CanvasGradient | null;
  spikes: Spike[];
  splats: Splat[];
  stars: Star[];
  saws: Saw[];
  theme: Theme;
  throwers: Thrower[];
  tanks: Tank[];
  isTouch: boolean;
  trampolines: Trampoline[];
  track: number[][][] | null;
  trees: Tree[];
  towers: Tower[];
  tires: Tire[];
  viewWidth: number;
  levelWidth: number;
  frameAccumulator: number;
  api: GameApi;
  bannerTimer: number;
  bulletTime: number;
  bulletTimeCooldown: number;
  bulletTimeLeft: number;
  cameraX: number;
  cameraSpeed: number;
  cameraY: number;
  checkpoint: CheckpointState | null;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  dead: number;
  deaths: number;
  dpr: number;
  finished: number;
  finishTimer: number;
  flash: number;
  frame: number;
  gravityDir: number;
  invincibleTimer: number;
  irisTimer: number;
  jarState: number;
  keys: Keys;
  megaAfterDeaths: number;
  megaTimer: number;
  paused: boolean;
  picklesCollected: number;
  maxProgress: number;
  rng: number;
  sfx: (name: string) => void;
  shakeAmount: number;
  shakeTimer: number;
  slow: number;
  stopped: boolean;
  tireTimer: number;
  ui: GameUi;
  wind: number;
}

/** Freigeschaltete Fähigkeiten für ein Level (kommt aus der App, wird nicht gespeichert) */
interface Powers {
  doubleJump?: boolean;
  glide?: boolean;
  jar?: boolean;
}
