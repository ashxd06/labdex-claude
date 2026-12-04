/**
 * Ilustraciones esquemáticas de Repaso, definidas como datos SVG (sin
 * archivos externos, así nunca hay imágenes rotas y funcionan sin conexión).
 *
 * IMPORTANTE: son dibujos didácticos y simplificados, NO fotografías ni
 * microfotografías reales. La interfaz siempre las rotula como
 * "Ilustración esquemática".
 */

export type Shape = {
  t: "c" | "e" | "r" | "p" | "l" | "t";
  /** transform SVG opcional */
  tf?: string;
  fill?: string;
  stroke?: string;
  sw?: number;
  op?: number;
  dash?: string;
  round?: boolean;
  // círculo / elipse / texto
  x?: number;
  y?: number;
  r?: number;
  rx?: number;
  ry?: number;
  // rect
  w?: number;
  h?: number;
  // path
  d?: string;
  // línea
  x1?: number;
  y1?: number;
  x2?: number;
  y2?: number;
  // texto
  text?: string;
  size?: number;
};

export interface Visual {
  label: string;
  /** "field": campo de microscopio circular; "plain": escena sobre fondo claro. */
  scene: "field" | "plain";
  /** Color de relleno del campo circular o del fondo claro. */
  bg: string;
  shapes: Shape[];
}

// ---------------------------------------------------------------------------
// Paleta (colores de tinción/ilustración fijos, independientes del tema)
// ---------------------------------------------------------------------------
const PURPLE = "#5b3a9b";
const PURPLE_D = "#3b2272";
const PINK = "#e8789f";
const PINK_D = "#b43c6e";
const RED = "#c9343f";
const RED_D = "#7f1f28";
const STEEL = "#6c7a89";
const BLUE = "#2f6fdd";

// ---------------------------------------------------------------------------
// Constructores de formas
// ---------------------------------------------------------------------------
type Style = Partial<Pick<Shape, "stroke" | "sw" | "op" | "dash" | "tf" | "round">>;
const circ = (x: number, y: number, r: number, fill?: string, st: Style = {}): Shape => ({ t: "c", x, y, r, fill, ...st });
const ell = (x: number, y: number, rx: number, ry: number, fill?: string, st: Style = {}): Shape => ({ t: "e", x, y, rx, ry, fill, ...st });
const rect = (x: number, y: number, w: number, h: number, rx: number, fill?: string, st: Style = {}): Shape => ({ t: "r", x, y, w, h, rx, fill, ...st });
const path = (d: string, fill?: string, st: Style = {}): Shape => ({ t: "p", d, fill, ...st });
const line = (x1: number, y1: number, x2: number, y2: number, stroke: string, sw = 2, st: Style = {}): Shape => ({ t: "l", x1, y1, x2, y2, stroke, sw, round: true, ...st });
const text = (x: number, y: number, s: string, size: number, fill: string): Shape => ({ t: "t", x, y, text: s, size, fill });
const rot = (deg: number, x: number, y: number) => `rotate(${deg} ${x} ${y})`;

/** Línea curva sin relleno con trazo redondeado. */
const stroke = (d: string, color: string, sw: number, st: Style = {}): Shape => ({ t: "p", d, stroke: color, sw, round: true, fill: "none", ...st });

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Puntos dispersos con distancia mínima, dentro de un círculo. */
function scatter(n: number, minDist: number, seed: number, radius = 56, cx = 100, cy = 75, reject?: (x: number, y: number) => boolean) {
  const rand = rng(seed);
  const pts: [number, number][] = [];
  let tries = 0;
  while (pts.length < n && tries < 4000) {
    tries++;
    const a = rand() * Math.PI * 2;
    const d = Math.sqrt(rand()) * radius;
    const x = cx + Math.cos(a) * d;
    const y = cy + Math.sin(a) * d;
    if (reject?.(x, y)) continue;
    if (pts.every(([px, py]) => Math.hypot(px - x, py - y) >= minDist)) pts.push([x, y]);
  }
  return pts;
}

/** Racimo de círculos en espiral áurea (aspecto de "racimo de uvas"). */
function cluster(cx: number, cy: number, n: number, r: number, fill: string, edge: string): Shape[] {
  const out: Shape[] = [];
  for (let i = 0; i < n; i++) {
    const d = r * 1.75 * Math.sqrt(i);
    const a = i * 2.39996;
    out.push(circ(cx + Math.cos(a) * d, cy + Math.sin(a) * d, r, fill, { stroke: edge, sw: 1.2 }));
  }
  return out;
}

/** Puntos a lo largo de una curva cuadrática. */
function curvePoints(p0: [number, number], p1: [number, number], p2: [number, number], n: number) {
  return Array.from({ length: n }, (_, i) => {
    const t = n === 1 ? 0 : i / (n - 1);
    const x = (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0];
    const y = (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1];
    const dx = 2 * (1 - t) * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]);
    const dy = 2 * (1 - t) * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]);
    return { x, y, angle: (Math.atan2(dy, dx) * 180) / Math.PI };
  });
}

function wavePath(x0: number, y0: number, len: number, amp: number, waves: number) {
  const steps = 40;
  let d = "";
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = x0 + t * len;
    const y = y0 + Math.sin(t * waves * Math.PI * 2) * amp;
    d += `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)} `;
  }
  return d;
}

function tube(x: number, y: number, w: number, h: number, liquid: string, frac: number, cap: string): Shape[] {
  const r = w / 2;
  const body = `M${x} ${y} L${x} ${y + h - r} A${r} ${r} 0 0 0 ${x + w} ${y + h - r} L${x + w} ${y}`;
  const ly = y + h * (1 - frac);
  const liq = `M${x} ${ly} L${x} ${y + h - r} A${r} ${r} 0 0 0 ${x + w} ${y + h - r} L${x + w} ${ly} Z`;
  return [
    path(liq, liquid, { op: 0.95 }),
    path(body, "none", { stroke: STEEL, sw: 2.4 }),
    rect(x - 3, y - 7, w + 6, 10, 3, cap, { stroke: "#3d4752", sw: 1.2 }),
  ];
}

function arrow(x1: number, y1: number, x2: number, y2: number, color = STEEL): Shape[] {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const hx = (k: number) => x2 - Math.cos(a + k) * 8;
  const hy = (k: number) => y2 - Math.sin(a + k) * 8;
  return [
    line(x1, y1, x2, y2, color, 2.4),
    path(`M${x2} ${y2} L${hx(0.5)} ${hy(0.5)} L${hx(-0.5)} ${hy(-0.5)} Z`, color),
  ];
}

function hexagon(cx: number, cy: number, r: number): string {
  return (
    Array.from({ length: 6 }, (_, i) => {
      const a = (Math.PI / 3) * i + Math.PI / 6;
      return `${i === 0 ? "M" : "L"}${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}`;
    }).join(" ") + " Z"
  );
}

function spikes(cx: number, cy: number, r: number, n: number, make: (x: number, y: number, a: number, i: number) => Shape[]): Shape[] {
  const out: Shape[] = [];
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * 2 * i) / n;
    out.push(...make(cx + Math.cos(a) * r, cy + Math.sin(a) * r, a, i));
  }
  return out;
}

const SLIDE_BG = "#e9f1f7";
const LIVER = "M18 62 C18 36 52 26 86 32 C108 36 118 48 112 62 C104 82 70 96 44 92 C28 88 18 78 18 62 Z";

const slide = (): Shape[] => [
  rect(18, 42, 164, 70, 6, "#fafcfe", { stroke: "#93a4b3", sw: 2 }),
  rect(18, 42, 30, 70, 6, "#cdd8e1", { stroke: "#93a4b3", sw: 2 }),
];

// ---------------------------------------------------------------------------
// Catálogo
// ---------------------------------------------------------------------------
const cocciPts = (pts: ReturnType<typeof curvePoints>, r: number, fill: string, edge: string) =>
  pts.map((p) => circ(p.x, p.y, r, fill, { stroke: edge, sw: 1.2 }));

const neutrophilInside = scatter(7, 9, 11, 22, 100, 78);

export const VISUALS: Record<string, Visual> = {
  // ----- Pruebas ----------------------------------------------------------
  "liver-tube": {
    label: "Hígado y tubo de muestra",
    scene: "plain",
    bg: SLIDE_BG,
    shapes: [
      path(LIVER, "#a5473b", { stroke: "#6f2c24", sw: 2.2 }),
      stroke("M62 40 C56 56 60 70 74 80", "#6f2c24", 2.4, { op: 0.55 }),
      ell(90, 90, 6, 9, "#5f8a3a", { tf: rot(-30, 90, 90) }),
      ...arrow(120, 64, 140, 64),
      ...tube(150, 24, 22, 100, "#e9b44c", 0.6, "#d4a017"),
    ],
  },
  "heart-liver": {
    label: "Corazón e hígado (varios tejidos)",
    scene: "plain",
    bg: SLIDE_BG,
    shapes: [
      path("M56 96 C16 68 18 34 40 32 C50 31 55 38 56 42 C58 38 63 31 73 32 C95 34 96 68 56 96 Z", "#c8434f", { stroke: "#862833", sw: 2.2 }),
      path(LIVER, "#a5473b", { stroke: "#6f2c24", sw: 2.4, tf: "translate(96 62) scale(.66)" }),
      text(100, 128, "+", 18, STEEL),
    ],
  },
  "drop-glucose": {
    label: "Gota de sangre, tubo gris y molécula de glucosa",
    scene: "plain",
    bg: SLIDE_BG,
    shapes: [
      path("M52 22 C52 22 22 60 22 84 C22 102 36 114 52 114 C68 114 82 102 82 84 C82 60 52 22 52 22 Z", RED, { stroke: RED_D, sw: 2.2 }),
      path("M38 82 C38 92 44 98 52 100", "none", { stroke: "#ffd5d8", sw: 3, round: true, op: 0.8 }),
      ...tube(104, 26, 24, 98, "#f0e3a8", 0.55, "#8a97a6"),
      path(hexagon(160, 66, 17), "#fff6d6", { stroke: "#b88a10", sw: 2.4 }),
      circ(160, 49, 3.4, "#b88a10"),
      circ(175, 76, 3.4, "#b88a10"),
      circ(145, 76, 3.4, "#b88a10"),
    ],
  },
  "rbc-glucose": {
    label: "Glóbulo rojo con glucosa adherida y calendario",
    scene: "plain",
    bg: SLIDE_BG,
    shapes: [
      circ(66, 76, 40, "#d5495a", { stroke: RED_D, sw: 2.4 }),
      ell(66, 76, 20, 15, "#b53a4a", { op: 0.7 }),
      path(hexagon(112, 52, 8), "#fbd45a", { stroke: "#b88a10", sw: 1.6 }),
      path(hexagon(116, 86, 8), "#fbd45a", { stroke: "#b88a10", sw: 1.6 }),
      path(hexagon(98, 114, 8), "#fbd45a", { stroke: "#b88a10", sw: 1.6 }),
      rect(138, 32, 48, 56, 5, "#ffffff", { stroke: STEEL, sw: 2 }),
      rect(138, 32, 48, 14, 5, BLUE),
      ...[0, 1, 2].flatMap((row) => [0, 1, 2].map((col) => circ(148 + col * 14, 56 + row * 11, 2.6, "#9aa7b4"))),
      text(162, 110, "2–3 meses", 11, STEEL),
    ],
  },
  "kidney-tube": {
    label: "Riñón y tubo de muestra",
    scene: "plain",
    bg: SLIDE_BG,
    shapes: [
      path("M64 26 C98 16 122 42 114 72 C109 90 94 98 88 90 C82 82 90 76 90 66 C90 54 74 52 68 62 C60 76 70 98 60 108 C40 106 24 84 28 58 C30 40 44 30 64 26 Z", "#b5523f", { stroke: "#703024", sw: 2.4 }),
      stroke("M40 50 C48 44 60 40 72 42", "#e7a597", 3, { op: 0.7 }),
      ...arrow(122, 70, 140, 70),
      ...tube(150, 24, 22, 100, "#e9b44c", 0.6, "#d4a017"),
    ],
  },
  "blood-rbc": {
    label: "Glóbulos rojos transportando oxígeno",
    scene: "plain",
    bg: SLIDE_BG,
    shapes: [
      path("M64 18 C64 18 28 60 28 88 C28 108 44 122 64 122 C84 122 100 108 100 88 C100 60 64 18 64 18 Z", RED, { stroke: RED_D, sw: 2.2 }),
      ...[[56, 80], [76, 92], [62, 104], [78, 70]].flatMap(([x, y]) => [circ(x, y, 9, "#e8626f", { stroke: RED_D, sw: 1.4 }), ell(x, y, 4.2, 3.2, "#b53a4a", { op: 0.7 })]),
      ...[[130, 44], [150, 76], [128, 108]].flatMap(([x, y]) => [circ(x, y, 12, "#ffffff", { stroke: BLUE, sw: 2 }), text(x, y + 4, "O₂", 11, BLUE)]),
    ],
  },
  "gram-slide": {
    label: "Portaobjetos con bacterias violeta y rosa",
    scene: "plain",
    bg: SLIDE_BG,
    shapes: [
      ...slide(),
      ...cluster(84, 77, 9, 4.6, PURPLE, PURPLE_D),
      ...[[130, 62, 20], [146, 78, -30], [128, 88, 60], [150, 96, 10], [118, 74, -70]].map(([x, y, a]) => rect(x - 9, y - 3.2, 18, 6.4, 3.2, PINK, { stroke: PINK_D, sw: 1, tf: rot(a, x, y) })),
    ],
  },
  "bubbles-slide": {
    label: "Gota con burbujas sobre portaobjetos",
    scene: "plain",
    bg: SLIDE_BG,
    shapes: [
      ...slide(),
      ell(106, 80, 40, 18, "#d9ecf5", { stroke: "#7fb0cc", sw: 2 }),
      ...[[90, 76, 6], [104, 70, 5], [118, 78, 7], [100, 86, 4], [128, 72, 4], [110, 64, 3], [92, 62, 3.4], [122, 62, 3]].map(([x, y, r]) => circ(x, y, r, "#ffffff", { stroke: "#5b8fb0", sw: 1.3, op: 0.95 })),
    ],
  },
  "clot-tube": {
    label: "Tubo con plasma coagulado",
    scene: "plain",
    bg: SLIDE_BG,
    shapes: [
      ...tube(82, 16, 36, 114, "#f1d98a", 0.82, "#7b5aa6"),
      ell(100, 76, 12, 24, "#fbf5de", { stroke: "#c9b36a", sw: 2 }),
      stroke("M92 60 C98 70 92 82 100 94", "#c9b36a", 1.6),
      stroke("M108 58 C102 70 108 84 100 96", "#c9b36a", 1.6),
    ],
  },
  "oxidase-strip": {
    label: "Papel con colonia que vira a púrpura",
    scene: "plain",
    bg: SLIDE_BG,
    shapes: [
      rect(36, 52, 128, 52, 4, "#fbfbf8", { stroke: "#c3c8cc", sw: 2, tf: rot(-6, 100, 78) }),
      ell(98, 76, 30, 13, "#a05bb5", { op: 0.4, tf: rot(-6, 98, 76) }),
      ell(98, 76, 20, 8, "#5b1f78", { tf: rot(-6, 98, 76) }),
    ],
  },

  // ----- Bacterias --------------------------------------------------------
  "cocci-clusters": {
    label: "Cocos Gram positivos en racimos",
    scene: "field",
    bg: "#f4eef8",
    shapes: [
      ...cluster(76, 62, 11, 7, PURPLE, PURPLE_D),
      ...cluster(128, 92, 9, 7, PURPLE, PURPLE_D),
      ...cluster(132, 46, 5, 7, PURPLE, PURPLE_D),
      ...cluster(66, 108, 4, 7, PURPLE, PURPLE_D),
    ],
  },
  "cocci-chains": {
    label: "Cocos Gram positivos en cadenas",
    scene: "field",
    bg: "#f4eef8",
    shapes: [
      ...cocciPts(curvePoints([40, 52], [90, 20], [160, 56], 12), 6.4, PURPLE, PURPLE_D),
      ...cocciPts(curvePoints([44, 96], [100, 70], [158, 100], 12), 6.4, PURPLE, PURPLE_D),
      ...cocciPts(curvePoints([62, 126], [100, 112], [140, 130], 7), 6.4, PURPLE, PURPLE_D),
    ],
  },
  "rods-gram-neg": {
    label: "Bacilos Gram negativos (rosa)",
    scene: "field",
    bg: "#f8f1f4",
    shapes: scatter(15, 21, 7, 54).map(([x, y], i) => rect(x - 11, y - 4, 22, 8, 4, PINK, { stroke: PINK_D, sw: 1.1, tf: rot((i * 67) % 180, x, y) })),
  },
  "plate-pigment": {
    label: "Placa de cultivo con colonias y pigmento azul-verdoso",
    scene: "plain",
    bg: SLIDE_BG,
    shapes: [
      circ(100, 75, 62, "#f3e7c4", { stroke: "#a8b4be", sw: 4 }),
      circ(100, 75, 54, "#efe0b0", { stroke: "#d6c58f", sw: 1.4 }),
      circ(100, 76, 36, "#7fd1c0", { op: 0.45 }),
      ...[[86, 66, 9], [108, 60, 7], [112, 84, 10], [90, 90, 6], [70, 80, 5], [124, 70, 5]].map(([x, y, r]) => circ(x, y, r, "#58b9a2", { stroke: "#2f8a78", sw: 1.4 })),
    ],
  },
  "acid-fast-rods": {
    label: "Bacilos rojos ácido-alcohol resistentes sobre fondo azul",
    scene: "field",
    bg: "#b9d0ec",
    shapes: [
      ...scatter(8, 20, 21, 54).map(([x, y], i) => stroke(`M${x - 11} ${y} Q${x} ${y + (i % 2 ? 4 : -4)} ${x + 11} ${y}`, RED, 4.2, { tf: rot((i * 41) % 180, x, y) })),
      ...scatter(6, 18, 99, 58).map(([x, y]) => circ(x, y, 3, "#7ea3d3", { op: 0.8 })),
    ],
  },
  "curved-rods": {
    label: "Bacilos curvos en forma de coma",
    scene: "field",
    bg: "#f8f1f4",
    shapes: scatter(11, 24, 5, 54).map(([x, y], i) => stroke(`M${x - 10} ${y - 3} Q${x} ${y + 9} ${x + 10} ${y - 3}`, PINK_D, 6.2, { tf: rot((i * 53) % 360, x, y) })),
  },
  "spiral-rods": {
    label: "Bacilos espirales con flagelos",
    scene: "field",
    bg: "#f8f1f4",
    shapes: [
      [60, 50, -20], [120, 62, 15], [76, 98, 10], [128, 106, -25],
    ].flatMap(([x, y, a]) => [
      stroke(wavePath(x - 22, y, 44, 6, 1.5), PINK_D, 5, { tf: rot(a, x, y) }),
      ...[-4, 0, 4].map((o) => stroke(`M${x + 22} ${y + o}  q 8 ${o * 2} 14 ${o * 3}`, "#8a4a68", 1.1, { tf: rot(a, x, y) })),
    ]),
  },
  "diplococci-pmn": {
    label: "Diplococos rosados dentro de un neutrófilo",
    scene: "field",
    bg: "#f6f2f7",
    shapes: [
      circ(100, 76, 38, "#efd8e6", { stroke: "#c59ab5", sw: 1.6 }),
      circ(86, 58, 11, "#7a4aa8"),
      circ(104, 52, 11, "#7a4aa8"),
      circ(118, 62, 10, "#7a4aa8"),
      ...neutrophilInside.flatMap(([x, y], i) => {
        const a = i * 40;
        return [ell(x - 2.6, y, 3.4, 2.8, PINK, { stroke: PINK_D, sw: 0.9, tf: rot(a, x, y) }), ell(x + 2.6, y, 3.4, 2.8, PINK, { stroke: PINK_D, sw: 0.9, tf: rot(a, x, y) })];
      }),
      ...[[40, 110], [160, 40], [150, 118]].flatMap(([x, y]) => [ell(x - 2.6, y, 3.4, 2.8, PINK, { stroke: PINK_D, sw: 0.9 }), ell(x + 2.6, y, 3.4, 2.8, PINK, { stroke: PINK_D, sw: 0.9 })]),
    ],
  },

  // ----- Virus ------------------------------------------------------------
  "virus-corona": {
    label: "Esfera con espículas en forma de corona",
    scene: "field",
    bg: "#eef2f7",
    shapes: [
      ...spikes(100, 75, 30, 22, (x, y, a) => [
        line(x, y, x + Math.cos(a) * 12, y + Math.sin(a) * 12, "#51677f", 2.2),
        circ(x + Math.cos(a) * 15, y + Math.sin(a) * 15, 4.6, "#d1495b", { stroke: RED_D, sw: 0.8 }),
      ]),
      circ(100, 75, 30, "#9fb4c9", { stroke: "#51677f", sw: 2.4 }),
      stroke("M84 70 C92 58 108 62 104 76 C100 90 84 86 90 76", "#e8eff6", 2.4),
    ],
  },
  "virus-influenza": {
    label: "Esfera con dos tipos de espículas y genoma segmentado",
    scene: "field",
    bg: "#eef2f7",
    shapes: [
      ...spikes(100, 75, 31, 30, (x, y, a, i) =>
        i % 3 === 2
          ? [line(x, y, x + Math.cos(a) * 9, y + Math.sin(a) * 9, "#2e6f55", 2), circ(x + Math.cos(a) * 11.5, y + Math.sin(a) * 11.5, 3.6, "#3a8f6b")]
          : [line(x, y, x + Math.cos(a) * 9, y + Math.sin(a) * 9, "#8a4a1f", 2), rect(x + Math.cos(a) * 9 - 3, y + Math.sin(a) * 9 - 3, 6, 6, 1, "#e07a3f", { tf: rot((a * 180) / Math.PI, x + Math.cos(a) * 9, y + Math.sin(a) * 9) })],
      ),
      circ(100, 75, 31, "#b7c8d6", { stroke: "#51677f", sw: 2.4 }),
      ...[[90, 64, 20], [108, 62, -30], [112, 80, 60], [92, 86, -10], [100, 74, 80], [84, 76, 40], [114, 70, 5], [98, 92, 25]].map(([x, y, a]) => rect(x - 6, y - 1.8, 12, 3.6, 1.8, "#7c64b0", { tf: rot(a, x, y) })),
    ],
  },
  "virus-hiv": {
    label: "Esfera con núcleo en forma de cono",
    scene: "field",
    bg: "#eef2f7",
    shapes: [
      ...spikes(100, 75, 31, 14, (x, y, a) => {
        const ex = x + Math.cos(a) * 9;
        const ey = y + Math.sin(a) * 9;
        return [
          line(x, y, ex, ey, "#51677f", 2),
          line(ex, ey, ex + Math.cos(a + 0.6) * 5, ey + Math.sin(a + 0.6) * 5, "#51677f", 2),
          line(ex, ey, ex + Math.cos(a - 0.6) * 5, ey + Math.sin(a - 0.6) * 5, "#51677f", 2),
        ];
      }),
      circ(100, 75, 31, "#c3b3d8", { stroke: "#51677f", sw: 2.4 }),
      path("M82 58 Q100 48 118 58 L108 96 L92 96 Z", "#4b3a6b", { stroke: "#2c2145", sw: 1.6 }),
      stroke("M92 66 q8 6 0 12 q-8 6 0 12", "#e8dff5", 1.8),
      stroke("M106 66 q-8 6 0 12 q8 6 0 12", "#e8dff5", 1.8),
    ],
  },
  "virus-hbv": {
    label: "Partícula esférica con cápside interna y partículas filamentosas",
    scene: "field",
    bg: "#f4f0e6",
    shapes: [
      circ(86, 76, 30, "#d9c79b", { stroke: "#8b7a4a", sw: 2.4 }),
      ...Array.from({ length: 24 }, (_, i) => {
        const a = (Math.PI * 2 * i) / 24;
        return circ(86 + Math.cos(a) * 30, 76 + Math.sin(a) * 30, 2.6, "#a8864a");
      }),
      circ(86, 76, 17, "#8e6fb8", { stroke: "#4a3475", sw: 1.6 }),
      path(hexagon(86, 76, 11), "none", { stroke: "#e3d8f3", sw: 1.6 }),
      circ(86, 76, 5, "none", { stroke: "#fff", sw: 1.6 }),
      rect(120, 34, 38, 9, 4.5, "#d9c79b", { stroke: "#8b7a4a", sw: 1.8, tf: rot(35, 139, 38) }),
      rect(124, 100, 36, 9, 4.5, "#d9c79b", { stroke: "#8b7a4a", sw: 1.8, tf: rot(-20, 142, 104) }),
      circ(150, 70, 8, "#d9c79b", { stroke: "#8b7a4a", sw: 1.8 }),
      circ(138, 86, 7, "#d9c79b", { stroke: "#8b7a4a", sw: 1.8 }),
    ],
  },
  "virus-flavi": {
    label: "Esfera lisa de superficie regular",
    scene: "field",
    bg: "#edf4ef",
    shapes: [
      circ(100, 75, 34, "#9db8a8", { stroke: "#4c6a58", sw: 2.4 }),
      ...Array.from({ length: 30 }, (_, i) => {
        const a = (Math.PI * 2 * i) / 30;
        return circ(100 + Math.cos(a) * 27.5, 75 + Math.sin(a) * 27.5, 3.4, "#c9ddd0", { stroke: "#4c6a58", sw: 0.8 });
      }),
      ...Array.from({ length: 12 }, (_, i) => {
        const a = (Math.PI * 2 * i) / 12 + 0.2;
        return circ(100 + Math.cos(a) * 18, 75 + Math.sin(a) * 18, 3.2, "#c9ddd0", { stroke: "#4c6a58", sw: 0.8 });
      }),
      circ(100, 75, 8.5, "#35503f"),
    ],
  },

  // ----- Parásitos --------------------------------------------------------
  "plasmodium-rings": {
    label: "Glóbulos rojos con parásitos en anillo",
    scene: "field",
    bg: "#f8e9ee",
    shapes: [
      ...[[62, 52], [100, 40], [138, 56], [48, 94], [86, 98], [124, 104], [150, 90]].map(([x, y]) => circ(x, y, 16, "#f2b5c0", { stroke: "#d78a9a", sw: 1.6 })),
      ...[[62, 52, 0], [86, 98, 1], [138, 56, 2], [124, 104, 3]].flatMap(([x, y, k]) => [
        circ(x + 1, y, 5.2, "none", { stroke: "#3b5fa8", sw: 2.2 }),
        circ(x + 5.6 * (k % 2 ? -1 : 1), y - 2, 2.1, "#a02c6a"),
      ]),
    ],
  },
  "cyst-4nuclei": {
    label: "Quiste redondo con hasta 4 núcleos",
    scene: "field",
    bg: "#f1e7c8",
    shapes: [
      circ(100, 75, 36, "#ece7c9", { stroke: "#7a8f6a", sw: 3 }),
      ...[[88, 62], [112, 62], [88, 88], [112, 88]].flatMap(([x, y]) => [circ(x, y, 6, "#6b5a9a", { stroke: "#3e2f6b", sw: 1.2 }), circ(x, y, 1.8, "#241a45")]),
      rect(94, 74, 12, 3.6, 1.8, "#8a7f5a", { tf: rot(-30, 100, 76) }),
    ],
  },
  "giardia-face": {
    label: "Trofozoíto piriforme con dos núcleos (aspecto de cara)",
    scene: "field",
    bg: "#eef4ee",
    shapes: [
      ...[[-10, 0], [-4, 3], [4, 3], [10, 0]].map(([dx, dy]) => stroke(`M${100 + dx * 0.4} 122 q${dx} 10 ${dx * 1.6} ${12 + dy}`, "#5f8a6e", 1.6)),
      path("M100 26 C142 26 152 70 118 100 C108 110 104 118 100 124 C96 118 92 110 82 100 C48 70 58 26 100 26 Z", "#cfe3d4", { stroke: "#5f8a6e", sw: 2.4 }),
      ell(100, 60, 34, 28, "none", { stroke: "#5f8a6e", sw: 1.4, dash: "3 3" }),
      circ(86, 58, 9, "#7fa28d", { stroke: "#3f6552", sw: 1.4 }),
      circ(114, 58, 9, "#7fa28d", { stroke: "#3f6552", sw: 1.4 }),
      circ(86, 58, 3, "#27402f"),
      circ(114, 58, 3, "#27402f"),
      stroke("M90 90 q5 5 10 0", "#3f6552", 2.4),
      stroke("M100 90 q5 5 10 0", "#3f6552", 2.4),
    ],
  },
  "ascaris-egg": {
    label: "Huevo ovalado con cubierta externa mamelonada",
    scene: "field",
    bg: "#f6f0e2",
    shapes: [
      ...Array.from({ length: 26 }, (_, i) => {
        const a = (Math.PI * 2 * i) / 26;
        return circ(100 + Math.cos(a) * 44, 75 + Math.sin(a) * 34, 5, "#b88a4e", { stroke: "#8a6232", sw: 1 });
      }),
      ell(100, 75, 42, 32, "#caa978", { stroke: "#8a6232", sw: 2 }),
      ell(100, 75, 34, 25, "#e0c796", { stroke: "#8a6232", sw: 1.4 }),
      circ(100, 75, 16, "#a86f3b", { stroke: "#6e4420", sw: 1.4 }),
      circ(95, 70, 4, "#d9a56a", { op: 0.8 }),
    ],
  },
  "trichuris-egg": {
    label: "Huevo en forma de barril con dos tapones polares",
    scene: "field",
    bg: "#f6f0e2",
    shapes: [
      ell(100, 75, 44, 26, "#b98a4a", { stroke: "#7a5526", sw: 2.4 }),
      ell(57, 75, 7, 11, "#f3e7c9", { stroke: "#a58a52", sw: 1.6 }),
      ell(143, 75, 7, 11, "#f3e7c9", { stroke: "#a58a52", sw: 1.6 }),
      ell(100, 75, 31, 17, "#d6b679", { stroke: "#9a7a3e", sw: 1.4 }),
      ell(100, 75, 14, 8, "#a36e34", { op: 0.8 }),
    ],
  },
  "enterobius-egg": {
    label: "Huevo asimétrico, aplanado de un lado (forma de D)",
    scene: "field",
    bg: "#f6f0e2",
    shapes: [
      path("M66 38 C118 26 150 50 144 78 C138 108 108 118 66 112 Z", "#e7dcc0", { stroke: "#8b7a55", sw: 2.6 }),
      path("M72 46 C112 38 138 56 134 78 C130 100 106 108 72 104 Z", "none", { stroke: "#b5a578", sw: 1.2 }),
      stroke("M88 56 C122 54 128 80 102 82 C84 84 90 98 114 96", "#8b6a3a", 4.4),
      circ(112, 96, 2.4, "#6a4a22"),
    ],
  },

  // ----- Hongos -----------------------------------------------------------
  "yeast-pseudohyphae": {
    label: "Levaduras en gemación y pseudohifas",
    scene: "field",
    bg: "#f4eef8",
    shapes: [
      ...curvePoints([36, 100], [88, 60], [150, 38], 6).map((p) => ell(p.x, p.y, 13, 5.6, PURPLE, { stroke: PURPLE_D, sw: 1.2, tf: rot(p.angle, p.x, p.y) })),
      ...[[56, 46], [130, 100], [92, 112], [156, 72]].flatMap(([x, y], i) => [
        ell(x, y, 10, 8, PURPLE, { stroke: PURPLE_D, sw: 1.2, tf: rot(i * 30, x, y) }),
        ell(x + 10, y - 6, 5, 4.2, PURPLE, { stroke: PURPLE_D, sw: 1.1 }),
      ]),
    ],
  },
  "aspergillus-head": {
    label: "Cabeza conidial con vesícula, fiálides y esporas en cadena",
    scene: "field",
    bg: "#eef3ea",
    shapes: [
      line(100, 136, 100, 82, "#6b8e4e", 6),
      ...Array.from({ length: 15 }, (_, i) => {
        const a = (-Math.PI * 0.95) + (Math.PI * 0.9 * i) / 14;
        const c = Math.cos(a);
        const s = Math.sin(a);
        return [
          line(100 + c * 15, 68 + s * 15, 100 + c * 26, 68 + s * 26, "#6b8e4e", 3),
          circ(100 + c * 31, 68 + s * 31, 3.1, "#4f8a3c"),
          circ(100 + c * 37, 68 + s * 37, 3.1, "#4f8a3c"),
          circ(100 + c * 43, 68 + s * 43, 3.1, "#4f8a3c"),
        ];
      }).flat(),
      circ(100, 68, 15, "#9bbf7a", { stroke: "#4d7335", sw: 2 }),
    ],
  },
  "yeast-capsule": {
    label: "Levaduras con halo claro (cápsula) sobre fondo oscuro",
    scene: "field",
    bg: "#2c2c34",
    shapes: [
      ...[[62, 62], [124, 52], [96, 104], [142, 98]].flatMap(([x, y]) => [
        circ(x, y, 22, "#e6e6ee"),
        circ(x, y, 11, "#c8b0dd", { stroke: "#7b5aa6", sw: 1.6 }),
        circ(x + 9, y - 8, 4.6, "#c8b0dd", { stroke: "#7b5aa6", sw: 1.3 }),
      ]),
    ],
  },
  "hyphae-septate": {
    label: "Hifas septadas y artroconidios",
    scene: "field",
    bg: "#e9eef8",
    shapes: [
      stroke("M30 100 Q90 70 170 54", "#3f6fb0", 8),
      stroke("M96 82 Q112 104 138 114", "#3f6fb0", 7),
      ...curvePoints([30, 100], [90, 70], [170, 54], 11).slice(1, -1).map((p) => line(p.x, p.y - 5, p.x, p.y + 5, "#c7d6ee", 1.6, { tf: rot(p.angle, p.x, p.y) })),
      ...curvePoints([112, 108], [126, 114], [150, 118], 5).map((p) => rect(p.x - 5, p.y - 4, 10, 8, 1.5, "#6b95cf", { stroke: "#3f6fb0", sw: 1.4, tf: rot(p.angle, p.x, p.y) })),
      ...curvePoints([44, 34], [70, 28], [106, 34], 5).map((p) => rect(p.x - 5, p.y - 4, 10, 8, 1.5, "#6b95cf", { stroke: "#3f6fb0", sw: 1.4, tf: rot(p.angle, p.x, p.y) })),
    ],
  },

  // ----- Otros microorganismos -------------------------------------------
  "pleomorphic-nowall": {
    label: "Células pequeñas de formas variables, sin pared",
    scene: "field",
    bg: "#f8f1f4",
    shapes: [
      ...[[70, 60, 9, 9], [112, 52, 6, 6], [138, 86, 10, 7], [84, 98, 7, 11], [122, 112, 5, 5], [58, 100, 5, 5], [100, 80, 6, 6]].map(([x, y, rx, ry], i) => ell(x, y, rx, ry, "#f0c9d6", { stroke: "#c98aa5", sw: 1.2, tf: rot(i * 40, x, y) })),
      ...curvePoints([116, 26], [138, 40], [150, 60], 7).map((p) => circ(p.x, p.y, 3, "#f0c9d6", { stroke: "#c98aa5", sw: 1.1 })),
    ],
  },
  "inclusion-cell": {
    label: "Célula con inclusión intracitoplasmática",
    scene: "field",
    bg: "#f4eef8",
    shapes: [
      ell(100, 76, 60, 48, "#f0e4f3", { stroke: "#a98cc0", sw: 2 }),
      ell(66, 70, 14, 19, "#7b5aa6", { stroke: "#4a2f70", sw: 1.4 }),
      circ(122, 84, 26, "#e3d1ea", { stroke: "#6a4a8f", sw: 2.2 }),
      ...scatter(26, 5.6, 33, 21, 122, 84).map(([x, y], i) => circ(x, y, i % 4 === 0 ? 3.2 : 1.8, i % 4 === 0 ? "#9a7bbf" : "#4a2f70")),
    ],
  },
  "spirochete-dark": {
    label: "Espiroquetas finas y brillantes sobre fondo oscuro",
    scene: "field",
    bg: "#0d0d14",
    shapes: [
      ...[[62, 48, -15], [128, 64, 12], [76, 104, 8], [122, 112, -22]].map(([x, y, a]) => stroke(wavePath(x - 30, y, 60, 5.5, 5), "#f2f2e8", 2.2, { tf: rot(a, x, y) })),
      ...scatter(10, 14, 71, 60).map(([x, y]) => circ(x, y, 1.1, "#8a8a99", { op: 0.7 })),
    ],
  },
  "rickettsia-cell": {
    label: "Cocobacilos diminutos dentro del citoplasma de una célula",
    scene: "field",
    bg: "#f4eef8",
    shapes: [
      ell(100, 76, 62, 50, "#eee4f2", { stroke: "#a98cc0", sw: 2 }),
      ell(78, 72, 15, 20, "#6f56a0", { stroke: "#4a2f70", sw: 1.4 }),
      ...scatter(46, 8, 17, 52, 100, 76, (x, y) => ((x - 78) / 19) ** 2 + ((y - 72) / 24) ** 2 < 1 || ((x - 100) / 58) ** 2 + ((y - 76) / 46) ** 2 > 1).map(([x, y], i) => ell(x, y, 3.4, 1.9, RED, { tf: rot((i * 47) % 180, x, y) })),
    ],
  },
};

export function getVisual(key: string): Visual | undefined {
  return VISUALS[key];
}
