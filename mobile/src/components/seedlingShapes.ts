// The ECO seedling, drawn from numbers. Pure geometry: no React, no SVG library,
// so the same shapes render in the app and in the preview/test tools.
//
// One stage per hour of a 12-hour Daily earn session:
//   0      a seed in the soil (no session running)
//   0.5-2  a shoot with its first two leaves
//   3-11   the stem climbs and leaf pairs open one after another
//   12     a young tree with buds: ready to collect

export type Shape =
  | { k: 'ellipse'; cx: number; cy: number; rx: number; ry: number; fill: string; opacity?: number; rotate?: number }
  | { k: 'circle'; cx: number; cy: number; r: number; fill: string; opacity?: number }
  | { k: 'path'; d: string; fill?: string; stroke?: string; width?: number; opacity?: number };

export const SEEDLING_BOX = 200;

const GROUND = 166;
const PALETTE = {
  soil: '#2b2118',
  soilTop: '#4a3826',
  soilLight: '#6b5238',
  seed: '#b98a4e',
  seedLight: '#e0bd84',
  stemYoung: '#63c04f',
  stem: '#2f9a3c',
  stemShade: '#1d7a33',
  leafLight: '#a5dc59',
  leafMid: '#6cc24a',
  leaf: '#32a83e',
  leafShade: '#1d7a33',
  bud: '#f2f7ee',
  glow: '#a5dc59',
};

const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const ease = (v: number) => 1 - Math.pow(1 - clamp(v), 3);
const r1 = (n: number) => Math.round(n * 10) / 10;

type P = { x: number; y: number };
const bezier = (a: P, b: P, c: P, d: P, t: number): P => {
  const m = 1 - t;
  return {
    x: m * m * m * a.x + 3 * m * m * t * b.x + 3 * m * t * t * c.x + t * t * t * d.x,
    y: m * m * m * a.y + 3 * m * m * t * b.y + 3 * m * t * t * c.y + t * t * t * d.y,
  };
};

/** A leaf from its base, pointing along `deg`, drawn as a light half and a dark half with a midrib. */
function leaf(base: P, deg: number, len: number, lightAbove: boolean, shapes: Shape[], tone: 'young' | 'grown') {
  if (len < 2) return;
  const rad = (deg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const at = (x: number, y: number) => `${r1(base.x + x * cos - y * sin)} ${r1(base.y + x * sin + y * cos)}`;
  const w = len * 0.36;
  const half = (s: 1 | -1) =>
    `M${at(0, 0)} C${at(len * 0.22, s * w * 1.15)} ${at(len * 0.72, s * w)} ${at(len, 0)} Z`;
  // "Above" is the side facing the sky once the leaf is rotated into place.
  const skySide: 1 | -1 = cos >= 0 ? -1 : 1;
  const light = tone === 'young' ? PALETTE.leafLight : PALETTE.leafMid;
  shapes.push({ k: 'path', d: half(lightAbove ? skySide : (-skySide as 1 | -1)), fill: light });
  shapes.push({ k: 'path', d: half(lightAbove ? (-skySide as 1 | -1) : skySide), fill: PALETTE.leaf });
  shapes.push({ k: 'path', d: `M${at(0, 0)} L${at(len * 0.94, 0)}`, stroke: PALETTE.leafShade, width: Math.max(0.8, len / 34), opacity: 0.7 });
}

// Where each leaf pair sits on the stem, which way it leans, and the stage at which it opens.
const NODES = [
  { t: 0.3, side: -1, len: 35, from: 2.5, lean: 14 },
  { t: 0.43, side: 1, len: 37, from: 4, lean: 18 },
  { t: 0.56, side: -1, len: 33, from: 5.5, lean: 24 },
  { t: 0.68, side: 1, len: 31, from: 7, lean: 30 },
  { t: 0.78, side: -1, len: 25, from: 8.5, lean: 34 },
  { t: 0.87, side: 1, len: 20, from: 10, lean: 38 },
] as const;

export function seedlingShapes(stageIn: number): Shape[] {
  const stage = clamp(stageIn, 0, 12);
  const shapes: Shape[] = [];

  // Soil: a low mound, lit from above.
  shapes.push({ k: 'ellipse', cx: 100, cy: GROUND + 7, rx: 64, ry: 13, fill: PALETTE.soil });
  shapes.push({ k: 'ellipse', cx: 100, cy: GROUND + 4, rx: 52, ry: 8.5, fill: PALETTE.soilTop });
  shapes.push({ k: 'ellipse', cx: 94, cy: GROUND + 2.5, rx: 30, ry: 4, fill: PALETTE.soilLight, opacity: 0.55 });
  shapes.push({ k: 'circle', cx: 138, cy: GROUND + 6, r: 2.2, fill: PALETTE.soilLight, opacity: 0.7 });
  shapes.push({ k: 'circle', cx: 66, cy: GROUND + 8, r: 1.6, fill: PALETTE.soilLight, opacity: 0.6 });

  if (stage <= 0) {
    // A seed, half in the soil.
    shapes.push({ k: 'ellipse', cx: 100, cy: GROUND - 1, rx: 8.5, ry: 5.6, fill: PALETTE.seed, rotate: -18 });
    shapes.push({ k: 'ellipse', cx: 98, cy: GROUND - 2.6, rx: 4.2, ry: 1.8, fill: PALETTE.seedLight, opacity: 0.8, rotate: -18 });
    shapes.push({ k: 'ellipse', cx: 100, cy: GROUND + 4.5, rx: 15, ry: 4, fill: PALETTE.soilTop });
    return shapes;
  }

  // Stem: a gentle S that straightens as it thickens.
  const height = 14 + 9.1 * stage;
  const base: P = { x: 100, y: GROUND + 2 };
  const tip: P = { x: 100 + Math.min(6, stage * 0.7), y: GROUND + 2 - height };
  const c1: P = { x: 100 - height * 0.1, y: base.y - height * 0.36 };
  const c2: P = { x: 100 + height * 0.13, y: base.y - height * 0.7 };
  const stemD = `M${r1(base.x)} ${r1(base.y)} C${r1(c1.x)} ${r1(c1.y)} ${r1(c2.x)} ${r1(c2.y)} ${r1(tip.x)} ${r1(tip.y)}`;
  const grown = stage >= 6;
  const stemWidth = 2.6 + stage * 0.3;
  shapes.push({ k: 'path', d: stemD, stroke: grown ? PALETTE.stemShade : PALETTE.stem, width: stemWidth });
  shapes.push({ k: 'path', d: stemD, stroke: grown ? PALETTE.stem : PALETTE.stemYoung, width: stemWidth * 0.55 });

  // Leaf pairs, lowest first so higher leaves overlap them.
  for (const n of NODES) {
    const open = ease((stage - n.from) / 3);
    if (open <= 0) continue;
    const at = bezier(base, c1, c2, tip, n.t);
    const deg = n.side < 0 ? 180 + n.lean : -n.lean;
    leaf(at, deg, n.len * open, true, shapes, 'grown');
  }

  // The growing tip: two leaves that open like hands.
  const spread = 34 + ease(stage / 6) * 22;
  const tipLen = 9 + ease(stage / 7) * 17;
  leaf(tip, -90 - spread, tipLen, true, shapes, 'young');
  leaf(tip, -90 + spread, tipLen * 0.92, true, shapes, 'young');
  if (stage >= 4) leaf(tip, -92, tipLen * 0.62 * ease((stage - 4) / 4), true, shapes, 'young');

  // Ready: three buds catch the light.
  if (stage >= 12) {
    for (const [dx, dy, r] of [
      [-15, -14, 3.4],
      [13, -19, 3],
      [2, -30, 3.8],
    ] as const) {
      shapes.push({ k: 'circle', cx: tip.x + dx, cy: tip.y + dy, r: r + 2.4, fill: PALETTE.glow, opacity: 0.35 });
      shapes.push({ k: 'circle', cx: tip.x + dx, cy: tip.y + dy, r, fill: PALETTE.bud });
    }
  }
  return shapes;
}

/** The same drawing as an SVG string, for previews and tests. */
export function seedlingSvg(stage: number, size = SEEDLING_BOX): string {
  const body = seedlingShapes(stage)
    .map((s) => {
      const o = s.opacity === undefined ? '' : ` opacity="${s.opacity}"`;
      if (s.k === 'ellipse') {
        const t = s.rotate ? ` transform="rotate(${s.rotate} ${s.cx} ${s.cy})"` : '';
        return `<ellipse cx="${s.cx}" cy="${s.cy}" rx="${s.rx}" ry="${s.ry}" fill="${s.fill}"${o}${t}/>`;
      }
      if (s.k === 'circle') return `<circle cx="${s.cx}" cy="${s.cy}" r="${s.r}" fill="${s.fill}"${o}/>`;
      const stroke = s.stroke ? ` stroke="${s.stroke}" stroke-width="${s.width ?? 1}" stroke-linecap="round"` : '';
      return `<path d="${s.d}" fill="${s.fill ?? 'none'}"${stroke}${o}/>`;
    })
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${SEEDLING_BOX} ${SEEDLING_BOX}">${body}</svg>`;
}
