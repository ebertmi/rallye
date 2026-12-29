// Hilfetexte für den Editor: was jedes Objekt und jedes Feld bewirkt, und in welchem Level-Modus es wirkt
// (Quelle: README Abschnitt 4 und die Lade-/Modus-Funktionen in src/engine)

export type LevelMode = "run" | "car" | "fly";

export const modeNames: Record<LevelMode, string> = { run: "Lauf-Level", car: "Auto-Level", fly: "Teppich-Level" };

export type ListHelp = { label: string; modes: LevelMode[]; text: string; fields: Record<string, string> };

const FROM_TO = { from: "linke Kante (x)", to: "rechte Kante (x)" };
const SINE = {
  ax: "Ausschlag waagerecht (px, 0 = steht)",
  ay: "Ausschlag senkrecht (px, 0 = steht)",
  per: "Dauer einer Schwingung (Frames, 60 = 1 s)",
  ph: "Startpunkt der Schwingung (0 bis 6,28)",
};

/* pro Listen-Schlüssel: Name, Modi, in denen das Spiel die Liste auswertet, Beschreibung, Felder */
export const listHelp: Record<string, ListHelp> = {
  floor: {
    label: "Boden",
    modes: ["run"],
    text: "Bodenstück. Lücken dazwischen sind Abgründe.",
    fields: {
      ...FROM_TO,
      fall: "fällt weg, sobald die Gurke x > fall erreicht; -1 = lila Bröckelboden",
      y: "Höhe der Oberkante (Standard 200; kleiner = schwebend)",
    },
  },
  plats: {
    label: "Plattform",
    modes: ["run"],
    text: "Feste oder schwingende Plattform.",
    fields: { x: "linke Kante", y: "Oberkante", w: "Breite", ...SINE },
  },
  mps: {
    label: "Bröckelplattform",
    modes: ["run"],
    text: "Verschwindet kurz nach dem Betreten und kommt wieder.",
    fields: { x: "linke Kante", y: "Oberkante", w: "Breite", ...SINE },
  },
  spikes: {
    label: "Stacheln",
    modes: ["run", "car"],
    text: "Stacheln am Boden; mit trig klappen sie erst hoch.",
    fields: {
      ...FROM_TO,
      trig: "klappen hoch, wenn die Gurke x > trig erreicht",
      y: "Höhe (Standard Boden)",
      back: "erst nach dem n-ten Tür-Sprung, beim Zurücklaufen",
    },
  },
  rspikes: { label: "Decken-Stacheln", modes: ["run"], text: "Stacheln an der Decke.", fields: FROM_TO },
  crush: {
    label: "Stampfer",
    modes: ["run"],
    text: "Fällt von oben, wenn die Gurke trig überschreitet, und bleibt als Block liegen.",
    fields: {
      ...FROM_TO,
      trig: "fällt, wenn die Gurke x > trig erreicht",
      back: "n > 0: erst nach n Tür-Sprüngen beim Zurücklaufen",
      stack: "Anzahl gestapelter Blöcke",
    },
  },
  saws: {
    label: "Säge",
    modes: ["run", "car"],
    text: "Kreissäge auf einer Sinusbahn um (x, y).",
    fields: {
      x: "Mitte der Bahn (x)",
      y: "Mitte der Bahn (y)",
      r: "Radius",
      ...SINE,
      kind: "fish = springender Fisch",
      trig: "steht still, bis die Gurke x > trig erreicht",
    },
  },
  foes: {
    label: "Gegner",
    modes: ["run"],
    text: "Läuft zwischen from und to hin und her.",
    fields: {
      x: "Startposition",
      ...FROM_TO,
      speed: "Tempo (px pro Frame)",
      kind: "zwiebel (Standard), knoblauch, igel (nicht draufspringen), biene, tomatino",
      y: "Höhe (Standard Boden)",
    },
  },
  trees: {
    label: "Apfelbaum",
    modes: ["run"],
    text: "Äpfel fallen, wenn die Gurke sich nähert.",
    fields: {
      x: "Stamm (x)",
      apples: "Anzahl Äpfel",
      regrow: "Äpfel wachsen nach (Frames)",
      lead: "Vorlauf in px (Standard 90)",
    },
  },
  drops: {
    label: "Fallendes Ding",
    modes: ["run", "fly"],
    text: "Fällt von oben mit rotem Schatten; Art über dropKind (Tab Level).",
    fields: { x: "Position", every: "alle wie viele Frames", ph: "Versatz (Frames)" },
  },
  throwers: {
    label: "Wurst-Werfer",
    modes: ["run"],
    text: "Wirft Würste; Weite über throwRange, Takt über throwSlow (Tab Level).",
    fields: { x: "Position", y: "Höhe", every: "alle wie viele Frames", ph: "Versatz (Frames)" },
  },
  flames: {
    label: "Flamme",
    modes: ["run", "car"],
    text: "Flammendüse, glüht vor dem Feuern.",
    fields: {
      x: "Position",
      dir: "up oder left",
      len: "Länge der Flamme",
      per: "Takt (Frames)",
      on: "Anteil „an“ im Takt (0 bis 1)",
      ph: "Versatz (Frames)",
      y: "Höhe (Standard Boden)",
    },
  },
  boards: {
    label: "Surfbrett",
    modes: ["run"],
    text: "Fährt los, sobald die Gurke draufsteht.",
    fields: { x: "Start (x)", w: "Breite", toX: "Ziel (x)", speed: "Tempo" },
  },
  gpads: { label: "Schwerkraft hoch", modes: ["run"], text: "Pfeilfeld: Schwerkraft nach oben.", fields: FROM_TO },
  rpads: { label: "Schwerkraft runter", modes: ["run"], text: "Pfeilfeld: Schwerkraft zurück.", fields: FROM_TO },
  roof: { label: "Decke", modes: ["run"], text: "Decke; Höhe über roofY (Tab Level).", fields: FROM_TO },
  signs: {
    label: "Schild",
    modes: ["run", "car", "fly"],
    text: "Schild mit Text.",
    fields: { x: "Position", text: "Text" },
  },
  cps: {
    label: "Checkpoint",
    modes: ["run", "car", "fly"],
    text: "Fahne: nach einem Tod geht es hier weiter.",
    fields: { x: "Position", y: "Höhe (Standard Boden)" },
  },
  obst: {
    label: "Hindernis",
    modes: ["car"],
    text: "Hindernis auf der Strecke.",
    fields: { x: "Position", kind: "kegel (Standard) oder fass" },
  },
  birds: {
    label: "Vogel",
    modes: ["fly"],
    text: "Vogel im Teppich-Flug.",
    fields: {
      x: "Startposition",
      y: "Höhe",
      kind: "w Welle, d Sturzflug, h folgt der Höhe der Gurke, s schnell",
      speed: "Tempo",
    },
  },
  towers: {
    label: "Säule",
    modes: ["fly"],
    text: "Säule von unten (oder mit hang von oben).",
    fields: { x: "linke Kante", w: "Breite", top: "Oberkante", hang: "true = hängt von oben" },
  },
  tramps: {
    label: "Trampolin",
    modes: ["run"],
    text: "Trampolin (für Aufstiegs-Level mit tower).",
    fields: { x: "Position", y: "Höhe" },
  },
  pickles: {
    label: "Essiggürkchen",
    modes: ["run"],
    text: "Sammelbar, +2 Aura (Aufstiegs-Level).",
    fields: { x: "Position", y: "Höhe" },
  },
  tanks: {
    label: "Panzer",
    modes: ["run"],
    text: "Fährt zwischen from und to und schießt.",
    fields: { x: "Start", w: "Breite", ...FROM_TO, speed: "Tempo", every: "schießt alle … Frames" },
  },
};

/* Einzelwerte des Levels; modes fehlt = gilt überall */
export const scalarHelp: Record<string, { text: string; modes?: LevelMode[] }> = {
  name: { text: "Titel des Levels (Pflicht)" },
  hello: { text: "Text beim Start" },
  tip: { text: "Tipp ab dem 3. Tod" },
  w: { text: "Levelbreite in px" },
  mode: { text: "run (Standard), car oder fly" },
  theme: { text: "Farbwelt (Standard = Nummer der Welt)" },
  spawn: { text: "Start x" },
  spawnY: { text: "Start y", modes: ["run"] },
  g: { text: "Schwerkraft (Standard 0,5)", modes: ["run"] },
  ceil: { text: "tödliche Stachel-Decke bei y", modes: ["run"] },
  flip: { text: "true = links und rechts vertauscht", modes: ["run"] },
  climb: { text: "true = Wände und Decke beklettern", modes: ["run"] },
  water: { text: "true = Boden ist tödliches Wasser (mit Surfbrettern)", modes: ["run"] },
  roofY: { text: "Höhe der Decke (Standard 40)", modes: ["run"] },
  finish: { text: "x der Ziellinie", modes: ["car"] },
  scroll: { text: "Scrolltempo (Standard 1,2)", modes: ["fly"] },
  sink: { text: "Sinkgeschwindigkeit", modes: ["fly"] },
  sea: { text: "Wasserhöhe", modes: ["fly"] },
  seaColor: { text: "Wasserfarbe", modes: ["fly"] },
  dropKind: { text: "Art der fallenden Dinge (topf, becher, apfel …)", modes: ["run", "fly"] },
  throwRange: { text: "Wurfweite der Wurst-Werfer", modes: ["run"] },
  throwSlow: { text: "Faktor auf den Takt der Wurst-Werfer", modes: ["run"] },
  tires: { text: "alte Reifen fliegen alle … Frames", modes: ["run", "car"] },
  tower: { text: "Aufstieg: negativer y-Wert der Spitze", modes: ["run"] },
  chase: { text: "Kamera schiebt mit diesem Tempo, links ist tödlich", modes: ["run"] },
  chaser: { text: "evelyn = Evelyn als Verfolgerin", modes: ["run"] },
  bonus: { text: "1 = Bonus-Level" },
};

export const doorHelp: Record<string, string> = {
  x: "Position der Tür (Ziel)",
  y: "Höhe der Tür",
  cp: "nach diesen Sprüngen Checkpoint, Komma-getrennt (z. B. 1, 2)",
  run: "Kurzform: Tür springt, wenn die Gurke x > run erreicht",
  to: "Kurzform: Ziel-x des Sprungs",
};

export function levelMode(level: Level): LevelMode {
  return level.mode === "car" || level.mode === "fly" ? level.mode : "run";
}

/* wirkt diese Liste im Modus des Levels? */
export function listWorks(listKey: string, mode: LevelMode): boolean {
  const help = listHelp[listKey];
  return !help || help.modes.includes(mode);
}

/* Modi als Text, z. B. „Teppich-Level“ */
export function modesText(modes: LevelMode[]): string {
  return modes.map((m) => modeNames[m]).join(", ");
}
