/* Rette die Gurke – alle Level. 8 Welten x 4 Level, das 4. Level jeder Welt ist ein Mini-Boss, 8-4 ist der Endboss.
   Formate siehe engine.js: floor [von,bis,Auslöser,Höhe], spikes [von,bis,Auslöser], saws [x,y,r,ax,ay,Periode,Phase,Art] … */
export const WORLDS = [
  { name: "Gemüsegarten", icon: "🥕" },
  { name: "Obstwiese", icon: "🍎" },
  { name: "Neon-Straße", icon: "🏎️" },
  { name: "Hafen", icon: "⚓" },
  { name: "Wüste", icon: "🌵" },
  { name: "Wolkenland", icon: "☁️" },
  { name: "Fabrik", icon: "⚙️" },
  { name: "Dorf & Landstraße", icon: "🏡" },
];
export const LEVELS = [
  /* ---------- Welt 1: Gemüsegarten ---------- */
  {
    name: "Los geht's!",
    w: 2500,
    hello: "Laufen mit ◀ ▶, springen mit ⤒",
    floor: [
      [0, 420],
      [470, 960],
      [1010, 1700],
      [1745, 2180],
      [2180, 2230, -1],
      [2230, 2500],
    ],
    plats: [
      [880, 150, 50],
      [1880, 160, 44],
      [1960, 130, 44],
    ],
    foes: [
      [640, 560, 760, 0.6],
      [1120, 1050, 1200, 0.7],
      [2080, 2010, 2170, 0.6, "knoblauch"],
    ],
    signs: [
      [70, "◀ ▶ laufen"],
      [250, "⤒ springen"],
      [375, "Lücke? Drüber!"],
      [530, "Zwiebel? Draufspringen!"],
      [820, "Lang drücken = hoch"],
      [1235, "Vorsicht, Decke!"],
      [1390, "Apfel? Kurz warten!"],
      [1620, "Größere Lücke: Anlauf!"],
      [1800, "Treppe rauf!"],
      [2000, "Knoblauch? Auch platt!"],
      [2140, "Lila Boden? Schnell!"],
      [2400, "Ab zur Tür ▶"],
    ],
    crush: [[1305, 1345, 1255]],
    trees: [[1450, 2]],
    cps: [[1250]],
    door: { x: 2460, y: 200 },
    tip: "Springt den Zwiebeln auf den Kopf! Und Äpfel fallen gern.",
  },
  {
    name: "Ganz einfach…",
    w: 900,
    floor: [
      [0, 140],
      [140, 190, 100],
      [190, 260],
      [260, 300, 232],
      [300, 480],
      [480, 530, 450],
      [530, 900],
    ],
    spikes: [[620, 650, 590]],
    foes: [[760, 700, 860, 0.8]],
    crush: [[380, 415, 360]],
    trees: [[820, 2]],
    door: { x: 860, y: 200 },
    tip: "Der Boden ist nicht euer Freund. Und der Himmel auch nicht.",
  },
  {
    name: "Vorsicht, spitz!",
    w: 900,
    floor: [
      [0, 205],
      [205, 245, 175],
      [245, 900],
    ],
    spikes: [
      [150, 190, 118],
      [260, 278],
      [400, 440],
      [520, 540, 495],
    ],
    trees: [[460, 2]],
    crush: [
      [310, 350, 290],
      [600, 640, 580],
      [640, 680, 720, 1],
    ],
    foes: [[480, 446, 514, 0.6, "knoblauch"]],
    door: { x: 860, y: 200, run: 810, to: 560 },
    tip: "Was man sieht, ist nicht alles. Und manchmal hilft Warten!",
  },
  {
    name: "Wurst-Willi XL",
    boss: { kind: "wurst", hp: 3 },
    floor: [[0, 400]],
    door: { x: 372, y: 200 },
    hello: "MINI-BOSS!",
    tip: "Springt Willi auf die Mütze und weicht den Würsten aus.",
  },

  /* ---------- Welt 2: Obstwiese ---------- */
  {
    name: "Apfelbäume",
    w: 1100,
    signs: [[40, "Neu: Salto! ⤒ ⤒"]],
    floor: [
      [0, 160],
      [160, 210, 128],
      [210, 400],
      [400, 445, 378],
      [445, 600],
      [600, 650, -1],
      [650, 820],
      [820, 870, 796],
      [870, 1100],
    ],
    trees: [
      [95, 3],
      [310, 3],
      [520, 4],
      [735, 3],
      [960, 3],
    ],
    crush: [[250, 290, 232]],
    spikes: [
      [690, 712, 676],
      [905, 925, 890],
    ],
    foes: [[1010, 970, 1070, 0.7]],
    door: { x: 1060, y: 200 },
    tip: "Bleibt stehen, wenn ein Apfel wackelt! Und traut dem Boden nicht.",
  },
  {
    name: "Wackeltreppe",
    w: 800,
    floor: [
      [0, 110],
      [130, 180, -1, 175],
      [210, 260, 0, 140],
      [290, 340, -1, 105],
      [370, 420, -1, 140],
      [450, 800],
      [580, 640, 0, 150],
    ],
    spikes: [[540, 575]],
    crush: [
      [490, 525, 470],
      [690, 725, 620, -2],
    ],
    door: {
      x: 760,
      y: 200,
      hops: [
        ["near", 60, 600, 150],
        ["near", 40, 760, 200],
      ],
    },
    tip: "Nicht stehen bleiben, die Stufen wackeln! Und die Tür hat Angst.",
  },
  {
    name: "Verkehrte Welt",
    w: 900,
    flip: true,
    floor: [
      [0, 130],
      [130, 175, 100],
      [175, 450],
      [500, 560],
      [560, 600, 535],
      [600, 700],
      [740, 900],
    ],
    spikes: [
      [260, 280],
      [640, 660],
    ],
    crush: [[360, 395, 340]],
    foes: [[380, 300, 440, 0.6]],
    door: { x: 860, y: 200 },
    tip: "Links ist rechts und rechts ist links!",
  },
  {
    name: "Döner-Panzer",
    boss: { kind: "panzer", hp: 3 },
    floor: [
      [0, 400],
      [85, 155, 0, 140],
      [245, 315, 0, 140],
    ],
    roof: [[0, 400]],
    roofY: 50,
    climb: true,
    door: { x: 372, y: 200 },
    hello: "MINI-BOSS!",
    tip: "Springt auf die Luke! Über die Rollo-Döner springen. Fährt er an Wand und Decke: gegen die Wand drücken und hinterherklettern – oder von den Plattformen aus von unten gegen die Luke springen.",
  },

  /* ---------- Welt 3: Neon-Straße ---------- */
  {
    name: "Turbo-Gurke",
    mode: "car",
    w: 5000,
    finish: 4900,
    hello: "▶ Gas  ◀ Bremse  ⤒ Springen – in der Luft halten = NITRO! Nitro-Flaschen einsammeln!",
    track: [
      [
        [0, 200],
        [320, 200],
        [380, 172],
        [392, 172],
      ],
      [
        [460, 200],
        [760, 200],
        [820, 165],
        [830, 165],
      ],
      [
        [930, 200],
        [1150, 200],
        [1210, 160],
        [1220, 160],
      ],
      [
        [1330, 190],
        [1600, 190],
        [1660, 150],
        [1700, 190],
        [1800, 200],
        [2300, 200],
        [2370, 165],
        [2380, 165],
      ],
      [
        [2520, 200],
        [2800, 200],
        [2860, 175],
        [2920, 200],
        [2980, 175],
        [3040, 200],
        [3200, 200],
        [3280, 150],
        [3290, 150],
      ],
      [
        [3500, 190],
        [3700, 190],
        [3760, 160],
        [3820, 190],
        [4000, 190],
        [4080, 140],
        [4090, 140],
      ],
      [
        [4280, 170],
        [4500, 170],
        [4560, 200],
        [5000, 200],
      ],
    ],
    obst: [[1010], [1080], [1900, "fass"], [2050, "fass"], [2160], [3120], [3960, "fass"], [4650, "fass"], [4750]],
    spikes: [
      [1450, 1480],
      [3880, 3910],
    ],
    cps: [[1160], [2540], [3520], [4300]],
    tip: "Vor den Lücken Gas geben (▶) und an der Schanze springen! Große Lücken: in der Luft ⤒ halten = Nitro.",
  },
  {
    name: "Kreissägen",
    w: 1000,
    floor: [
      [0, 370],
      [370, 410, 350],
      [410, 540],
      [580, 800],
      [800, 840, 780],
      [840, 1000],
    ],
    cps: [[500]],
    spikes: [[612, 632, 598]],
    foes: [[700, 645, 745, 0.7]],
    crush: [[930, 960, 915]],
    saws: [
      [130, 188, 12, 45, 0, 150, 0],
      [225, 130, 13, 0, 58, 110, 0],
      [315, 206, 14, 0, 24, 80, 1.6],
      [440, 150, 14, 0, 50, 120, 0],
      [660, 188, 12, 60, 0, 130, 1],
      [770, 120, 13, 0, 70, 90, 2],
      [890, 188, 12, 30, 0, 70, 0],
    ],
    door: { x: 960, y: 200 },
    tip: "Die Sägen haben einen Rhythmus. Wartet, bis der Weg frei ist!",
  },
  {
    name: "Mondsprung",
    w: 900,
    g: 0.25,
    ceil: 62,
    floor: [
      [0, 100],
      [185, 330],
      [330, 370, 310],
      [370, 400],
      [480, 560],
      [640, 900],
    ],
    spikes: [
      [265, 290, 245],
      [720, 745],
    ],
    crush: [
      [520, 545, 505],
      [800, 830, 780],
    ],
    foes: [[350, 300, 395, 0.5, "knoblauch"]],
    door: { x: 860, y: 200 },
    tip: "Auf dem Mond springt man weit. Nur kurz tippen, sonst knallt ihr an die Decke!",
  },
  {
    name: "Lebkuchen-Lord",
    boss: { kind: "lebkuchen", hp: 4 },
    floor: [[0, 400]],
    door: { x: 372, y: 200 },
    hello: "MINI-BOSS!",
    tip: "Springt ihm auf den Kopf! Über die Schockwellen springen, wenn er landet.",
  },

  /* ---------- Welt 4: Hafen ---------- */
  {
    name: "Surfen",
    w: 1000,
    water: true,
    spawn: 12,
    floor: [
      [0, 60],
      [470, 540],
      [930, 1000],
    ],
    boards: [
      [60, 50, 420, 1.5],
      [540, 50, 880, 1.5],
    ],
    cps: [[490]],
    saws: [
      [185, 212, 9, 0, 46, 100, 0, "fish"],
      [265, 212, 9, 0, 46, 100, 3.1, "fish"],
      [350, 212, 9, 0, 46, 96, 1.5, "fish"],
      [395, 212, 9, 0, 46, 100, 4.2, "fish"],
      [635, 212, 9, 0, 46, 100, 2.6, "fish"],
      [690, 212, 9, 0, 46, 84, 5, "fish"],
      [770, 212, 9, 0, 46, 100, 1.9, "fish"],
      [850, 212, 9, 0, 46, 80, 3.8, "fish"],
    ],
    drops: [
      [360, 150, 0],
      [720, 150, 60],
    ],
    dropKind: "apfel",
    door: { x: 965, y: 200 },
    tip: "Aufs Brett, und über die Fische springen! In der Mitte wartet eine Insel mit dem zweiten Brett.",
  },
  {
    name: "Fliegender Teppich",
    mode: "fly",
    w: 2200,
    scroll: 0.95,
    sink: 1.5,
    hello: "⤒ halten = steigen, loslassen = langsam sinken",
    birds: [
      [560, 80, "w", 1.1],
      [760, 150, "w", 1.1],
      [980, 70, "w", 1.2],
      [1180, 160, "w", 1.2],
      [1350, 90, "w", 1.2],
      [1520, 140, "w", 1.2],
      [1700, 70, "w", 1.3],
      [1900, 130, "w", 1.3],
    ],
    towers: [
      [700, 30, 165],
      [1200, 30, 155],
      [1600, 30, 160],
      [1850, 30, 60, 1],
    ],
    cps: [[1000], [1550]],
    tip: "Halte ⤒ zum Steigen, loslassen zum Sinken. Nicht ins Wasser! Die Vögel fliegen in Wellen – einfach drüber oder drunter.",
  },
  {
    name: "Kopfüber",
    w: 1500,
    floor: [
      [0, 115],
      [830, 1100],
    ],
    roof: [
      [30, 345],
      [365, 500],
      [520, 880],
      [1040, 1500],
    ],
    gpad: [96, 112],
    gpads: [[1060, 1076]],
    rpads: [[850, 866]],
    rspikes: [
      [175, 200],
      [262, 287],
      [420, 445],
      [600, 625],
      [760, 780],
      [1150, 1170],
      [1370, 1390],
    ],
    spikes: [[920, 940]],
    cps: [[900]],
    saws: [
      [680, 58, 11, 30, 0, 110, 0],
      [1010, 180, 12, 0, 24, 85, 1],
      [1270, 58, 11, 35, 0, 100, 1.5],
    ],
    door: { x: 1460, y: 68 },
    tip: "Auf das Feld mit dem Pfeil, dann lauft ihr an der Decke! Springen geht dort nach unten.",
  },
  {
    name: "Tomaten-König",
    boss: { kind: "tomate", hp: 3 },
    floor: [[0, 400]],
    door: { x: 372, y: 200 },
    hello: "MINI-BOSS!",
    tip: "Springt auf die Krone! Über die kleinen Tomaten springen.",
  },

  /* ---------- Welt 5: Wüste ---------- */
  {
    name: "Schanzen-Rallye",
    mode: "car",
    w: 3200,
    finish: 3120,
    hello: "Große Lücken? NITRO! (⤒ in der Luft halten)",
    track: [
      [
        [0, 200],
        [300, 200],
        [370, 160],
        [380, 160],
      ],
      [
        [520, 200],
        [700, 200],
        [760, 170],
        [800, 200],
        [900, 200],
        [980, 140],
        [990, 140],
      ],
      [
        [1180, 190],
        [1400, 190],
        [1460, 150],
        [1470, 150],
      ],
      [
        [1560, 120],
        [1700, 120],
        [1760, 200],
        [2000, 200],
        [2080, 140],
        [2090, 140],
      ],
      [
        [2400, 200],
        [2700, 200],
        [2760, 170],
        [2770, 170],
      ],
      [
        [2880, 200],
        [3200, 200],
      ],
    ],
    spikes: [[1850, 1900]],
    obst: [[600], [2950, "fass"], [3040, "fass"]],
    cps: [[1200], [2420]],
    tip: "An den Schanzen springen und in der Luft ⤒ gedrückt halten. Die hohe Kante braucht einen frühen Sprung!",
  },
  {
    name: "Apfel-Sturm",
    w: 1300,
    floor: [
      [0, 300],
      [360, 620],
      [700, 1000],
      [1060, 1110],
      [1110, 1150, 1090],
      [1150, 1300],
    ],
    plats: [[640, 170, 36, 20, 0, 100, 0]],
    crush: [[560, 600, 540]],
    spikes: [[760, 782, 745]],
    trees: [
      [180, 3, 140],
      [480, 4, 120],
      [840, 4, 100],
      [1160, 3, 100],
    ],
    foes: [
      [400, 370, 460, 0.7],
      [900, 860, 990, 0.8, "igel"],
      [1220, 1190, 1290, 0.8],
    ],
    cps: [[700]],
    mega: [725],
    door: { x: 1260, y: 200 },
    tip: "Hol dir die MEGA-GURKE! Äpfel wachsen nach! Immer nach oben schauen. Igel kann man nicht plattmachen.",
  },
  {
    name: "Tomaten-Hüpfen",
    spawn: 14,
    tires: 260,
    floor: [
      [0, 50],
      [345, 400],
      [345, 400, 0, 132],
      [250, 320, 0, 105],
      [140, 220, 0, 60],
      [40, 120, 0, 15],
      [150, 240, 0, -30],
      [270, 370, 0, -75],
      [170, 240, 0, -120],
      [50, 140, 0, -165],
      [180, 260, 0, -210],
      [290, 380, 0, -255],
      [170, 250, 0, -300],
      [40, 150, 0, -350],
      [180, 280, 0, -395],
      [310, 390, 0, -440],
      [200, 270, 0, -485],
      [80, 160, 0, -530],
      [190, 290, 0, -575],
      [310, 390, 0, -620],
      [200, 270, 0, -665],
      [70, 170, 0, -710],
      [190, 260, 0, -755],
      [300, 390, 0, -800],
      [220, 300, 0, -840],
      [10, 200, 0, -880],
    ],
    spikes: [[50, 345]],
    mps: [
      [66, 168, 24, 0, 18, 90, 0],
      [122, 150, 24, 0, 26, 70, 1],
      [180, 165, 24, 22, 0, 84, 0],
      [236, 138, 24, 0, 30, 62, 2],
      [292, 160, 24, 20, 14, 56, 0.5],
    ],
    tower: -1030,
    foes: [
      [200, 150, 226, 0.6, "tomatino", -30],
      [330, 290, 366, 0.7, "tomatino", -255],
      [230, 180, 266, 0.7, "tomatino", -395],
      [240, 190, 276, 0.8, "tomatino", -575],
      [250, 220, 286, 0.8, "tomatino", -840],
    ],
    tramps: [
      [80, -165],
      [360, -440],
      [100, -710],
    ],
    pickles: [
      [100, -5],
      [320, -95],
      [70, -370],
      [235, -505],
      [350, -640],
      [225, -775],
      [150, -920],
    ],
    cps: [
      [110, -165],
      [120, -530],
    ],
    jarAt: [205, -120],
    door: { x: 40, y: -880, hops: [["near", 60, 374, 200]] },
    tip: "Über die Tomaten, dann ganz nach oben! Trampoline schleudern euch hoch, Essiggürkchen bringen Aura.",
  },
  {
    name: "Säge-Bot 3000",
    boss: { kind: "saege", hp: 3 },
    floor: [[0, 400]],
    door: { x: 190, y: 200 },
    hello: "MINI-BOSS!",
    tip: "Über den Säge-Bot springen! Kracht er gegen die Wand, ist er benommen – dann drauf!",
  },

  /* ---------- Welt 6: Wolkenland ---------- */
  {
    name: "Vogelschwarm",
    mode: "fly",
    w: 2600,
    scroll: 1.3,
    seaColor: "#4a5cb0",
    hello: "Achtung, rote Vögel stürzen sich auf euch!",
    birds: [
      [480, 70, "w", 1.5],
      [560, 160, "w", 1.5],
      [700, 110, "d", 1.4],
      [820, 60, "w", 1.6],
      [880, 170, "s", 1.6],
      [1000, 100, "d", 1.4],
      [1080, 40, "w", 1.6],
      [1150, 150, "w", 1.7],
      [1300, 90, "d", 1.5],
      [1380, 170, "s", 1.7],
      [1460, 60, "w", 1.7],
      [1560, 130, "d", 1.5],
      [1650, 40, "s", 1.8],
      [1720, 160, "w", 1.7],
      [1850, 100, "d", 1.6],
      [1950, 60, "w", 1.8],
      [2050, 150, "d", 1.6],
      [2150, 90, "s", 1.9],
      [2250, 170, "w", 1.8],
      [2350, 70, "d", 1.6],
    ],
    towers: [
      [650, 30, 160],
      [900, 30, 70, 1],
      [1200, 30, 140],
      [1240, 30, 60, 1],
      [1700, 30, 150],
      [2000, 30, 80, 1],
      [2300, 30, 145],
    ],
    cps: [[1300]],
    tip: "Die dunklen Vögel blinken, bevor sie angreifen. Dann schnell nach oben oder unten!",
  },
  {
    name: "Troll-Parcours",
    w: 1000,
    floor: [
      [0, 100],
      [100, 150, 80],
      [150, 560],
      [600, 1000],
    ],
    spikes: [
      [280, 305, 250],
      [800, 820, 780],
      [505, 525, 555, 0, 2],
      [225, 245, 275, 0, 3],
    ],
    crush: [
      [200, 240, 168],
      [460, 500, 440],
      [700, 740, 760, 1],
      [400, 435, 450, 2],
      [160, 195, 215, 3],
    ],
    trees: [[880, 2]],
    foes: [[380, 312, 450, 0.8, "knoblauch"]],
    door: {
      x: 960,
      y: 200,
      hops: [
        [">", 900, 640, 200],
        ["near", 60, 300, 200],
        ["near", 60, 40, 200],
      ],
      cp: [1, 2],
    } /* Tür hüpft Stück für Stück zurück zum Anfang, jedes Mal kommen neue Fallen dazu */,
    tip: "Alles, was ihr gelernt habt. Und noch ein bisschen mehr.",
  },
  {
    name: "Wurst-Regen",
    w: 1100,
    throwRange: 150,
    throwSlow: 1.25,
    floor: [
      [0, 240],
      [240, 280, 222],
      [280, 400],
      [450, 800],
      [850, 900, -1],
      [900, 1100],
    ],
    plats: [
      [300, 140, 60],
      [620, 140, 60],
      [950, 140, 60],
    ],
    crush: [[180, 220, 160]],
    spikes: [[720, 742, 705]],
    throwers: [
      [322, 140, 60, 0],
      [642, 140, 55, 20],
      [972, 140, 50, 40],
    ],
    foes: [
      [520, 470, 600, 0.8, "igel"],
      [900, 860, 940, 0.7],
    ],
    cps: [[460]],
    door: { x: 1060, y: 200 },
    tip: "Willi zielt dahin, wo ihr gleich seid. Tempo wechseln und springen!",
  },
  {
    name: "Riesen-Krähe",
    mode: "fly",
    scroll: 0,
    boss: { kind: "kraehe", hp: 3 },
    seaColor: "#4a5cb0",
    door: { x: 356, y: 110 },
    hello: "MINI-BOSS!",
    tip: "Wenn die Krähe nach dem Sturzflug müde auf dem Pfahl sitzt: von oben drauffallen lassen!",
  },

  /* ---------- Welt 7: Fabrik ---------- */
  {
    name: "Nitro-Wahnsinn",
    mode: "car",
    tires: 170,
    w: 3600,
    finish: 3520,
    track: [
      [
        [0, 200],
        [260, 200],
        [320, 165],
        [330, 165],
      ],
      [
        [480, 200],
        [800, 200],
        [870, 150],
        [880, 150],
      ],
      [
        [1120, 200],
        [1300, 200],
        [1360, 170],
        [1420, 200],
        [1480, 170],
        [1540, 200],
        [1700, 200],
        [1760, 150],
        [1770, 150],
      ],
      [
        [2050, 130],
        [2300, 130],
        [2360, 200],
        [2600, 200],
        [2680, 140],
        [2690, 140],
      ],
      [
        [3000, 200],
        [3600, 200],
      ],
    ],
    flames: [
      [620, "up", 60, 90, 0.4, 0],
      [3150, "up", 60, 80, 0.45, 20],
    ],
    spikes: [[1240, 1270]],
    saws: [[2200, 96, 14, 0, 26, 80, 0]],
    obst: [[2450, "fass"], [3300], [3400, "fass"]],
    cps: [[1130], [2070], [3010]],
    tip: "Lange Sprünge: an der Schanze springen und Nitro halten. Bei den Flammen auf das Glühen achten.",
  },
  {
    name: "Sägewerk",
    w: 1200,
    floor: [
      [0, 300],
      [300, 360, 280],
      [360, 600],
      [650, 900],
      [900, 950, -1],
      [950, 1200],
    ],
    cps: [[660]],
    saws: [
      [200, 188, 12, 40, 0, 100, 0],
      [480, 150, 14, 0, 50, 110, 1],
      [560, 188, 12, 30, 0, 60, 0],
      [780, 130, 13, 0, 66, 95, 0],
      [1080, 188, 12, 50, 0, 120, 2],
    ],
    crush: [
      [420, 460, 400],
      [1000, 1040, 985, 0, 45],
    ],
    trees: [[860, 2]],
    foes: [
      [380, 365, 410, 0.6],
      [720, 660, 760, 0.7, "knoblauch"],
    ],
    door: { x: 1160, y: 200 },
    tip: "Sägen, fallende Böden und Stampfer – Geduld!",
  },
  {
    name: "Kopfüber-Chaos",
    w: 1750,
    floor: [
      [0, 115],
      [300, 560],
      [780, 1110],
      [1380, 1750],
    ],
    roof: [
      [30, 330],
      [480, 820],
      [1050, 1420],
    ],
    gpads: [
      [96, 112],
      [500, 516],
      [1080, 1096],
    ],
    rpads: [
      [300, 316],
      [780, 796],
      [1390, 1406],
    ],
    rspikes: [
      [175, 200],
      [600, 625],
      [690, 710],
      [1150, 1170],
      [1330, 1350],
    ],
    spikes: [
      [400, 420],
      [1560, 1580],
    ],
    cps: [[860]],
    saws: [
      [460, 188, 12, 40, 0, 110, 0],
      [960, 176, 12, 0, 26, 80, 1],
      [1250, 58, 11, 30, 0, 110, 0],
      [1660, 188, 12, 0, 40, 90, 2],
    ],
    door: { x: 1710, y: 200 },
    tip: "Pfeile drehen die Schwerkraft um – in beide Richtungen!",
  },
  {
    name: "Mixer-Max",
    boss: { kind: "mixer", hp: 4 },
    floor: [[0, 400]],
    door: { x: 190, y: 200 },
    hello: "MINI-BOSS!",
    tip: "Spring auf den Deckel! Wenn er schlürft, gegen den Sog laufen und dem Obst ausweichen.",
  },

  /* ---------- Welt 8: Dorf & Landstraße ---------- */
  {
    name: "Dorf-Teppich",
    mode: "fly",
    w: 2800,
    scroll: 1.4,
    seaColor: "#3a6a3a",
    dropKind: "apfel",
    birds: [
      [480, 90, "w", 1.6],
      [600, 150, "d", 1.5],
      [760, 60, "h", 1.5],
      [900, 170, "s", 1.8],
      [1000, 110, "d", 1.5],
      [1150, 60, "w", 1.7],
      [1300, 140, "h", 1.6],
      [1450, 80, "d", 1.6],
      [1560, 170, "s", 1.9],
      [1700, 100, "d", 1.6],
      [1820, 50, "w", 1.8],
      [1950, 150, "h", 1.7],
      [2100, 90, "d", 1.7],
      [2250, 160, "s", 2],
      [2400, 70, "d", 1.7],
      [2500, 130, "w", 1.8],
    ],
    towers: [
      [800, 34, 150],
      [1250, 34, 75, 1],
      [1600, 34, 145],
      [2000, 34, 80, 1],
      [2350, 34, 150],
    ],
    drops: [
      [950, 90, 0],
      [1400, 80, 20],
      [1800, 70, 0],
      [2200, 60, 30],
    ],
    cps: [[1350]],
    tip: "Auf die roten Schatten achten – da fallen gleich Äpfel!",
  },
  {
    name: "Alles auf einmal",
    w: 1500,
    floor: [
      [0, 320],
      [380, 700],
      [760, 1100],
      [1160, 1260],
      [1260, 1300, 1240],
      [1300, 1500],
    ],
    plats: [[970, 140, 60]],
    crush: [[262, 300, 244]],
    mps: [[1130, 175, 24, 0, 10, 80, 0]],
    trees: [[200, 3, 120]],
    saws: [[520, 188, 12, 50, 0, 110, 0]],
    flames: [
      [620, "up", 70, 96, 0.45, 0],
      [880, "up", 70, 96, 0.45, 40],
    ],
    foes: [
      [460, 400, 500, 0.8, "igel"],
      [820, 770, 860, 0.9],
      [1300, 1200, 1420, 1, "biene"],
    ],
    throwers: [[992, 140, 55, 0]],
    throwRange: 150,
    throwSlow: 1.25,
    spikes: [
      [1440, 1460],
      [1190, 1210, 1176],
    ],
    cps: [[770]],
    door: { x: 1475, y: 200 },
    tip: "Ein Hindernis nach dem anderen. Lieber kurz warten als zu früh springen.",
  },
  {
    name: "Die Flucht",
    w: 2000,
    chase: 1.15,
    chaser: "evelyn",
    hello: "Lauf! Passenger Princess Evelyn will dich knuddeln!",
    dropKind: "becher",
    floor: [
      [0, 400],
      [450, 700],
      [760, 1000],
      [1000, 1050, 980],
      [1050, 1300],
      [1360, 1420],
      [1420, 1460, 1400],
      [1460, 1700],
      [1750, 2000],
    ],
    spikes: [
      [550, 570],
      [1150, 1170],
      [1500, 1520],
    ],
    saws: [[880, 188, 12, 40, 0, 90, 0]],
    foes: [
      [650, 590, 690, 0.7],
      [1250, 1180, 1290, 0.8, "knoblauch"],
      [1650, 1560, 1690, 0.8],
    ],
    trees: [[1600, 2]],
    drops: [
      [1220, 70, 0],
      [1450, 60, 30],
    ],
    door: { x: 1960, y: 200 },
    tip: "Nicht trödeln! Der linke Rand ist gefährlich.",
  },
  {
    name: "Passenger Princess",
    boss: { kind: "prinzessin", hp: 3 },
    floor: [[0, 400]],
    plats: [
      [30, 145, 60],
      [160, 145, 60],
    ],
    door: { x: 190, y: 200 },
    hello: "ENDBOSS!",
    tip: "Ausweichen, bis sie Nagelpause macht (▼ JETZT!), dann aufs Krönchen springen. Die Plattformen helfen!",
  },
];
export const BONUS = {
  name: "Flammenwerfer",
  w: 900,
  theme: 8,
  bonus: 1,
  floor: [[0, 900]],
  door: { x: 870, y: 200 },
  flames: [
    [100, "up", 70, 96, 0.45, 0],
    [165, "up", 70, 96, 0.45, 32],
    [230, "up", 70, 96, 0.45, 64],
    [338, "left", 46, 80, 0.5, 10],
    [450, "up", 80, 80, 0.5, 0],
    [500, "up", 80, 80, 0.5, 20],
    [550, "up", 80, 80, 0.5, 40],
    [600, "up", 80, 80, 0.5, 60],
    [720, "left", 60, 70, 0.5, 0],
    [830, "left", 46, 60, 0.5, 30],
  ],
  tip: "Achtet auf das Glühen: Kurz bevor es brennt, wird die Düse rot!",
};
LEVELS.forEach((L, i) => {
  L.n = i + 1;
  L.world = Math.floor(i / 4);
  L.stage = (i % 4) + 1;
  L.id = `${L.world + 1}-${L.stage}`;
  L.theme = L.theme ?? L.world;
  L.isBoss = !!L.boss;
  L.seed = i * 13 + 5;
});
BONUS.n = 33;
BONUS.id = "★";
BONUS.world = 8;
BONUS.seed = 99;
/* Aura: jedes Level gibt mehr. Ohne Tod gibt es den Boost (1,5 bis 4), mit jedem Tod wird abgezogen, höchstens bis -10. */
export function auraBase(L) {
  return L.bonus ? 250 : L.n * 10;
}
export function auraBoost(L) {
  return L.bonus ? 3 : Math.min(4, Math.round((1.5 + ((L.n - 1) * 2.5) / 31) * 2) / 2);
}
export function auraPenalty(L) {
  return Math.ceil(auraBase(L) / 4);
}
export function auraFor(L, deaths) {
  return deaths === 0 ? Math.round(auraBase(L) * auraBoost(L)) : Math.max(-10, auraBase(L) - deaths * auraPenalty(L));
}

/* Capes: nach jedem Boss-Level (x-4) gibt es ein neues. Index 1-8 = Welt. */
export const CAPES = [
  null,
  { name: "Senf-Cape", icon: "🌭", base: "#d62828" },
  { name: "Tarn-Cape", icon: "🪖", base: "#5a6e30" },
  { name: "Zuckerguss-Cape", icon: "🍪", base: "#8b5a2b" },
  { name: "Tomaten-Cape", icon: "🍅", base: "#e63946" },
  { name: "Stahl-Cape", icon: "⚙️", base: "#9aa3b5" },
  { name: "Feder-Cape", icon: "🪶", base: "#2a1a44" },
  { name: "Smoothie-Cape", icon: "🥤", base: "#ff4f9a" },
  { name: "Kronen-Cape", icon: "👑", base: "#ffd23f" },
];
/* Zeichnet das Cape hinter einer 16x24-Gurke bei (x, y), Blick f (1 rechts, -1 links). t = Zeit in Frames, v = Tempo (0..1+) für das Flattern. */
export function drawCape(cx, x, y, f, id, t, v) {
  const C = CAPES[id];
  if (!C) return;
  const len = 9 + Math.round(Math.min(1, v || 0) * 3);
  const RB = ["#ff4f2a", "#ff9f1c", "#ffd23f", "#3fae4f", "#7ef9ff", "#9b5de5"];
  for (let i = 0; i < len; i++) {
    const wave = Math.round(Math.sin(t * 0.25 - i * 0.7) * (0.6 + Math.min(1, v || 0) * 1.2) * (i / len));
    const top = y + 4 + Math.floor(i * (0.25 + Math.min(1, v || 0) * 0.35)) + wave;
    const h = 13 + Math.floor(i * 0.35) - Math.floor(i * (Math.min(1, v || 0) * 0.3));
    const px = f > 0 ? x + 4 - i : x + 11 + i;
    for (let j = 0; j < h; j++) {
      let c = C.base;
      switch (id) {
        case 1:
          c = j >= 5 && j <= 6 ? "#ffd23f" : j === h - 1 ? "#9d1b1b" : C.base;
          break;
        case 2: {
          const k = (i * 7 + j * 13 + (i >> 1) * 5) % 11;
          c = k < 3 ? "#2f3a1a" : k < 6 ? "#7f9440" : C.base;
          break;
        }
        case 3:
          c =
            j >= h - 3 && j - (h - 3) === Math.abs(((i + 1) % 4) - 2)
              ? "#ffffff"
              : j === 0
                ? "#6b3f1a"
                : (i + j) % 7 === 0
                  ? "#ff4f9a"
                  : C.base;
          break;
        case 4:
          c = j < 2 ? "#2e8b3d" : j === 2 && i % 2 ? "#2e8b3d" : i === 2 && j > 4 && j < 8 ? "#ff8a8f" : C.base;
          break;
        case 5:
          c = j === 0 ? "#5a6378" : (i + j + Math.floor(t / 6)) % 9 === 0 ? "#ffffff" : j < h / 2 ? "#cfd6e6" : C.base;
          break;
        case 6:
          c = j >= h - 2 && i % 2 ? null : j === h - 3 && i % 3 === 0 ? null : (j + i) % 5 === 0 ? "#3a2a5a" : C.base;
          break;
        case 7:
          c = RB[(Math.floor(j / 2) + Math.floor(t / 5)) % RB.length];
          break;
        case 8:
          c = j === 0 || j === h - 1 ? "#ff9f1c" : (i * 5 + j * 3 + Math.floor(t / 4)) % 17 === 0 ? "#ffffff" : C.base;
          break;
      }
      if (!c) continue;
      cx.fillStyle = c;
      cx.fillRect(px, top + j, 1, 1);
    }
  }
  /* Kragen */
  cx.fillStyle = id === 8 ? "#ff9f1c" : id === 6 ? "#1a0b2e" : "#1a0b2e";
  cx.fillRect(f > 0 ? x + 4 : x + 10, y + 4, 2, 2);
}
