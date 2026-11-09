import { ModelBuilder } from "./model-builder";

export type Dimensions = { width: number; depth: number; height: number };
type Design = (m: ModelBuilder, d: Dimensions) => void;

/** Upholstered seating shared by the sofa, loveseat and armchair. */
function seating(seats: number): Design {
  return (m, { width: w, depth: d, height: h }) => {
    const arm = 0.16;
    const legH = 0.1;
    const inner = w - arm * 2;
    m.legs("walnut", w, d, legH, 0.06, 0.022);
    m.box("fabric", [w, 0.2, d], [0, legH, 0]);
    m.box("fabric", [inner, h - legH - 0.2, 0.18], [0, legH + 0.2, -d / 2 + 0.09]);
    for (const side of [-1, 1]) m.box("fabric", [arm, 0.42, d], [side * (w / 2 - arm / 2), legH, 0]);
    const seatW = inner / seats;
    for (let i = 0; i < seats; i++) {
      const x = -inner / 2 + seatW * (i + 0.5);
      m.box("cushion", [seatW - 0.015, 0.14, d - 0.24], [x, legH + 0.2, 0.06]);
      m.box("cushion", [seatW - 0.03, Math.min(0.42, h - legH - 0.36), 0.13], [x, legH + 0.34, -d / 2 + 0.245]);
    }
  };
}

function cabinet(m: ModelBuilder, { width: w, depth: d, height: h }: Dimensions, drawers: number, columns = 1) {
  const plinth = 0.08;
  m.box("charcoal", [w - 0.04, plinth, d - 0.04], [0, 0, 0]);
  m.box("white", [w, h - plinth, d], [0, plinth, 0]);
  const rowH = (h - plinth) / drawers;
  const colW = w / columns;
  for (let c = 0; c < columns; c++) {
    for (let r = 0; r < drawers; r++) {
      const x = -w / 2 + colW * (c + 0.5);
      m.box("white", [colW - 0.012, rowH - 0.012, 0.02], [x, plinth + rowH * r + 0.006, d / 2]);
      m.box("brass", [Math.min(0.14, colW * 0.4), 0.015, 0.02], [x, plinth + rowH * (r + 0.5), d / 2 + 0.02]);
    }
  }
}

function bed(m: ModelBuilder, { width: w, depth: d, height: h }: Dimensions, pillows: number) {
  m.legs("walnut", w, d, 0.12, 0.05, 0.03);
  m.box("oak", [w, 0.18, d], [0, 0.12, 0]);
  m.box("linen", [w - 0.06, 0.2, d - 0.1], [0, 0.3, 0.02]);
  m.box("blanket", [w - 0.02, 0.06, d * 0.55], [0, 0.48, d / 2 - d * 0.275]);
  m.box("oak", [w, h, 0.06], [0, 0, -d / 2 + 0.03]);
  const pw = (w - 0.2) / pillows;
  for (let i = 0; i < pillows; i++) {
    m.box("white", [pw - 0.04, 0.11, 0.36], [-w / 2 + 0.1 + pw * (i + 0.5), 0.5, -d / 2 + 0.3]);
  }
}

export const DESIGNS: Record<string, Design> = {
  "sofa-3-seat": seating(3),
  loveseat: seating(2),
  armchair: seating(1),

  "coffee-table": (m, { width: w, depth: d, height: h }) => {
    m.box("oak", [w, 0.04, d], [0, h - 0.04, 0]);
    m.box("oak", [w - 0.1, 0.02, d - 0.1], [0, 0.12, 0]);
    m.legs("walnut", w, d, h - 0.04, 0.05, 0.022);
  },

  "side-table": (m, { width: w, height: h }) => {
    m.cylinder("oak", w / 2, w / 2, 0.03, [0, h - 0.03, 0], 40);
    m.cylinder("charcoal", 0.02, 0.02, h - 0.03, [0, 0, 0], 12);
    m.cylinder("charcoal", w * 0.35, w * 0.38, 0.02, [0, 0, 0], 32);
  },

  "media-console": (m, d) => cabinet(m, d, 1, 3),

  bookshelf: (m, { width: w, depth: d, height: h }) => {
    const t = 0.025;
    for (const side of [-1, 1]) m.box("oak", [t, h, d], [side * (w / 2 - t / 2), 0, 0]);
    m.box("oak", [w, h, 0.01], [0, 0, -d / 2 + 0.005]);
    const shelves = 5;
    const colours = ["artA", "artB", "linen", "charcoal", "blanket"] as const;
    for (let i = 0; i <= shelves; i++) {
      const y = i === shelves ? h - t : ((h - t) / shelves) * i;
      m.box("oak", [w - t * 2, t, d], [0, y, 0]);
      if (i < shelves) {
        let x = -w / 2 + 0.06;
        for (let b = 0; x < w / 2 - 0.12; b++) {
          const bw = 0.03 + ((b * 7 + i * 3) % 5) * 0.008;
          const bh = 0.2 + ((b * 5 + i) % 4) * 0.025;
          m.box(colours[(b + i) % colours.length]!, [bw, bh, d * 0.75], [x + bw / 2, y + t, 0.01]);
          x += bw + 0.004;
          if (b % 6 === 5) x += 0.08;
        }
      }
    }
  },

  "floor-lamp": (m, { width: w, height: h }) => {
    m.cylinder("charcoal", w * 0.4, w * 0.45, 0.03, [0, 0, 0], 32);
    m.cylinder("brass", 0.012, 0.012, h - 0.3, [0, 0.03, 0], 10);
    m.cylinder("lampShade", w * 0.32, w / 2, 0.3, [0, h - 0.3, 0], 32);
  },

  "wall-tv": (m, { width: w, depth: d, height: h }) => {
    m.box("charcoal", [w, h, d * 0.6], [0, 0, -d * 0.2]);
    m.box("screen", [w - 0.02, h - 0.02, d * 0.4], [0, 0.01, d * 0.3]);
  },

  "area-rug": (m, { width: w, depth: d, height: h }) => {
    m.box("rugAccent", [w, h * 0.5, d], [0, 0, 0]);
    m.box("rug", [w - 0.16, h * 0.5, d - 0.16], [0, h * 0.5, 0]);
  },

  "dining-table": (m, { width: w, depth: d, height: h }) => {
    m.box("walnut", [w, 0.045, d], [0, h - 0.045, 0]);
    m.box("walnut", [w - 0.2, 0.08, d - 0.2], [0, h - 0.125, 0]);
    m.legs("walnut", w, d, h - 0.045, 0.1, 0.03);
  },

  "dining-chair": (m, { width: w, depth: d, height: h }) => {
    const seatH = 0.46;
    m.legs("oak", w, d, seatH - 0.04, 0.04, 0.018);
    m.box("oak", [w, 0.04, d], [0, seatH - 0.04, 0]);
    m.box("fabricWarm", [w - 0.04, 0.03, d - 0.06], [0, seatH, 0.02]);
    for (const side of [-1, 1]) m.box("oak", [0.03, h - seatH, 0.03], [side * (w / 2 - 0.04), seatH, -d / 2 + 0.03]);
    m.box("oak", [w - 0.05, 0.16, 0.025], [0, h - 0.18, -d / 2 + 0.03]);
  },

  "counter-stool": (m, { width: w, height: h }) => {
    m.cylinder("fabricWarm", w / 2, w / 2 - 0.02, 0.06, [0, h - 0.06, 0], 32);
    m.cylinder("metal", 0.02, 0.025, h - 0.06, [0, 0.02, 0], 12);
    m.cylinder("metal", w * 0.4, w * 0.42, 0.02, [0, 0, 0], 32);
    m.cylinder("metal", w * 0.35, w * 0.35, 0.015, [0, h * 0.35, 0], 32);
  },

  "bed-queen": (m, d) => bed(m, d, 2),
  "bed-single": (m, d) => bed(m, d, 1),

  nightstand: (m, { width: w, depth: d, height: h }) => {
    m.legs("walnut", w, d, 0.12, 0.04, 0.015);
    m.box("oak", [w, h - 0.12, d], [0, 0.12, 0]);
    m.box("oak", [w - 0.03, (h - 0.12) / 2 - 0.02, 0.015], [0, 0.135, d / 2]);
    m.box("brass", [0.1, 0.015, 0.02], [0, 0.12 + (h - 0.12) / 4, d / 2 + 0.015]);
  },

  wardrobe: (m, { width: w, depth: d, height: h }) => {
    m.box("charcoal", [w - 0.04, 0.06, d - 0.04], [0, 0, 0]);
    m.box("white", [w, h - 0.06, d], [0, 0.06, 0]);
    for (const side of [-1, 1]) {
      m.box("white", [w / 2 - 0.01, h - 0.08, 0.02], [side * (w / 4), 0.07, d / 2]);
      m.box("brass", [0.015, 0.3, 0.02], [side * 0.04, h / 2, d / 2 + 0.02]);
    }
  },

  dresser: (m, d) => cabinet(m, d, 3, 2),

  desk: (m, { width: w, depth: d, height: h }) => {
    m.box("oak", [w, 0.03, d], [0, h - 0.03, 0]);
    m.box("white", [0.42, h - 0.03, d - 0.04], [w / 2 - 0.23, 0, 0]);
    for (let i = 0; i < 3; i++) m.box("brass", [0.12, 0.012, 0.015], [w / 2 - 0.23, 0.15 + i * 0.22, d / 2 - 0.01]);
    for (const side of [-1, 1]) m.cylinder("metal", 0.018, 0.018, h - 0.03, [-w / 2 + 0.06, 0, side * (d / 2 - 0.06)], 12);
  },

  "task-chair": (m, { width: w, depth: d, height: h }) => {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const r = w / 2 - 0.04;
      m.sphere("charcoal", 0.028, [Math.cos(a) * r, 0.028, Math.sin(a) * r]);
      m.box("charcoal", [0.04, 0.03, 0.04], [Math.cos(a) * r * 0.5, 0.05, Math.sin(a) * r * 0.5]);
    }
    m.cylinder("charcoal", 0.12, 0.12, 0.04, [0, 0.05, 0], 20);
    m.cylinder("metal", 0.025, 0.025, 0.36, [0, 0.07, 0], 12);
    m.box("fabric", [w - 0.1, 0.08, d - 0.1], [0, 0.43, 0.03]);
    m.box("charcoal", [0.05, 0.3, 0.04], [0, 0.45, -d / 2 + 0.06]);
    m.box("fabric", [w - 0.14, h - 0.62, 0.07], [0, 0.6, -d / 2 + 0.08]);
  },

  "filing-cabinet": (m, d) => cabinet(m, d, 3),

  "base-cabinet": (m, { width: w, depth: d, height: h }) => {
    m.box("charcoal", [w - 0.04, 0.1, d - 0.06], [0, 0, -0.02]);
    m.box("white", [w, h - 0.14, d - 0.02], [0, 0.1, -0.01]);
    m.box("white", [w - 0.006, h - 0.15, 0.02], [0, 0.105, d / 2 - 0.01]);
    m.box("brass", [0.14, 0.015, 0.02], [0, h - 0.12, d / 2 + 0.01]);
    m.box("stone", [w, 0.04, d], [0, h - 0.04, 0]);
  },

  "kitchen-island": (m, { width: w, depth: d, height: h }) => {
    m.box("charcoal", [w - 0.06, 0.1, d - 0.25], [0, 0, -0.1]);
    m.box("white", [w - 0.02, h - 0.14, d - 0.2], [0, 0.1, -0.1]);
    for (let i = 0; i < 3; i++) {
      const x = -w / 2 + (w / 3) * (i + 0.5);
      m.box("white", [w / 3 - 0.02, h - 0.16, 0.02], [x, 0.11, -d / 2 - 0.01 + 0.0]);
    }
    m.box("stone", [w, 0.04, d], [0, h - 0.04, 0]);
  },

  refrigerator: (m, { width: w, depth: d, height: h }) => {
    m.box("metal", [w, h, d - 0.04], [0, 0, -0.02]);
    m.box("metal", [w - 0.01, h * 0.62, 0.04], [0, h * 0.37, d / 2 - 0.04]);
    m.box("metal", [w - 0.01, h * 0.35, 0.04], [0, 0.01, d / 2 - 0.04]);
    m.box("charcoal", [0.025, 0.4, 0.03], [w / 2 - 0.06, h * 0.45, d / 2]);
    m.box("charcoal", [0.025, 0.25, 0.03], [w / 2 - 0.06, h * 0.2, d / 2]);
  },

  toilet: (m, { width: w, depth: d, height: h }) => {
    m.box("ceramic", [w, h - 0.38, 0.18], [0, 0.38, -d / 2 + 0.09]);
    m.cylinder("ceramic", 0.12, 0.14, 0.38, [0, 0, 0.02], 24);
    m.sphere("ceramic", w / 2, [0, 0.38, 0.08], [1, 0.25, 1.35]);
    m.box("metal", [0.08, 0.015, 0.03], [0, h - 0.02, -d / 2 + 0.2]);
  },

  bathtub: (m, { width: w, depth: d, height: h }) => {
    const t = 0.07;
    m.box("ceramic", [w, 0.05, d], [0, 0, 0]);
    m.box("ceramic", [w, h - 0.05, t], [0, 0.05, -d / 2 + t / 2]);
    m.box("ceramic", [w, h - 0.05, t], [0, 0.05, d / 2 - t / 2]);
    for (const side of [-1, 1]) m.box("ceramic", [t, h - 0.05, d - t * 2], [side * (w / 2 - t / 2), 0.05, 0]);
    m.box("water", [w - t * 2, 0.01, d - t * 2], [0, 0.05, 0]);
    m.cylinder("metal", 0.02, 0.02, 0.18, [-w / 2 + 0.12, h, -d / 2 + t / 2], 12);
  },

  "sink-vanity": (m, { width: w, depth: d, height: h }) => {
    m.legs("metal", w, d, 0.15, 0.05, 0.015);
    m.box("walnut", [w, h - 0.19, d], [0, 0.15, 0]);
    m.box("walnut", [w / 2 - 0.01, h - 0.21, 0.015], [-w / 4, 0.16, d / 2]);
    m.box("walnut", [w / 2 - 0.01, h - 0.21, 0.015], [w / 4, 0.16, d / 2]);
    m.box("stone", [w, 0.04, d], [0, h - 0.04, 0]);
    m.cylinder("ceramic", 0.17, 0.15, 0.12, [0, h, 0.02], 32);
    m.cylinder("metal", 0.015, 0.015, 0.2, [0, h, -d / 2 + 0.06], 12);
    m.box("metal", [0.025, 0.02, 0.12], [0, h + 0.18, -d / 2 + 0.1]);
  },

  "potted-plant": (m, { width: w, height: h }) => {
    m.cylinder("terracotta", w * 0.36, w * 0.28, 0.4, [0, 0, 0], 28);
    m.cylinder("walnut", 0.018, 0.022, h * 0.5, [0, 0.38, 0], 8);
    const clusters: [number, number, number, number][] = [
      [0, h - 0.28, 0, 0.26],
      [0.12, h - 0.5, 0.06, 0.2],
      [-0.12, h - 0.55, -0.04, 0.19],
      [0.03, h - 0.7, -0.12, 0.17],
      [-0.06, h - 0.75, 0.12, 0.16],
    ];
    for (const [x, y, z, r] of clusters) m.sphere("leaf", r, [x, y, z], [1, 0.85, 1]);
  },

  "wall-shelf": (m, { width: w, depth: d, height: h }) => {
    m.box("oak", [w, h, d], [0, 0, 0]);
    m.box("terracotta", [0.1, 0.12, 0.1], [w / 2 - 0.15, h, 0]);
    m.box("artB", [0.04, 0.2, 0.16], [-w / 2 + 0.12, h, 0]);
    m.box("artA", [0.035, 0.18, 0.16], [-w / 2 + 0.165, h, 0]);
  },

  "framed-print": (m, { width: w, depth: d, height: h }) => {
    m.box("charcoal", [w, h, d], [0, 0, 0]);
    m.box("white", [w - 0.06, h - 0.06, d], [0, 0.03, 0.002]);
    m.box("artA", [w * 0.4, h * 0.5, d], [-w * 0.12, h * 0.22, 0.004]);
    m.box("artB", [w * 0.3, h * 0.35, d], [w * 0.18, h * 0.38, 0.006]);
  },

  "round-mirror": (m, { width: w, depth: d, height: h }) => {
    m.disc("brass", w / 2, d * 0.6, [0, h / 2, -d * 0.2]);
    m.disc("mirror", w / 2 - 0.03, d * 0.4, [0, h / 2, d * 0.3]);
  },
};
