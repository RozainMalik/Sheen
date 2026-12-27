/**
 * The "hand" of the game. Everything on screen is painted once, at load, onto small
 * canvases with these strokes: washes whose edges wander and pool, and pencil lines
 * that lift off the paper. Seeded, so a drawing looks the same on every visit.
 */
import { Texture } from 'pixi.js';
import { darker, lighter, INK, rgba } from './palette';

export type Pt = [number, number];
export type Ctx = CanvasRenderingContext2D;
export type Rng = () => number;

export function rng(seed: number): Rng {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- shapes: all return point lists for wash() and pencil() ---------- */

export const rect = (x: number, y: number, w: number, h: number): Pt[] => [
  [x, y], [x + w, y], [x + w, y + h], [x, y + h],
];

export function oval(cx: number, cy: number, rx: number, ry = rx, n = 22): Pt[] {
  return Array.from({ length: n }, (_, i): Pt => {
    const a = (i / n) * Math.PI * 2;
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
  });
}

/** Smooth curve through the given points (Catmull-Rom). */
export function curve(pts: Pt[], closed = false, steps = 7): Pt[] {
  const n = pts.length;
  const at = (i: number): Pt => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  const out: Pt[] = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      const f = (j: 0 | 1) =>
        0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t +
          (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
      out.push([f(0), f(1)]);
    }
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
}

/** Break edges into short pieces and let them wander like a hand-held line. */
export function wobble(pts: Pt[], r: Rng, amount: number, closed: boolean, seg = 13): Pt[] {
  const out: Pt[] = [];
  const n = pts.length;
  let drift = 0;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[(i + 1) % n];
    const len = Math.hypot(x1 - x0, y1 - y0) || 1;
    const k = Math.max(1, Math.round(len / seg));
    const nx = -(y1 - y0) / len;
    const ny = (x1 - x0) / len;
    for (let j = 0; j < k; j++) {
      drift = drift * 0.6 + (r() - 0.5) * amount * 1.3;
      const t = j / k;
      out.push([x0 + (x1 - x0) * t + nx * drift, y0 + (y1 - y0) * t + ny * drift]);
    }
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
}

function trace(c: Ctx, pts: Pt[], closed: boolean): void {
  const n = pts.length;
  c.beginPath();
  if (closed) {
    const m = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const s = m(pts[n - 1], pts[0]);
    c.moveTo(s[0], s[1]);
    for (let i = 0; i < n; i++) {
      const e = m(pts[i], pts[(i + 1) % n]);
      c.quadraticCurveTo(pts[i][0], pts[i][1], e[0], e[1]);
    }
    c.closePath();
  } else {
    c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < n; i++) c.lineTo(pts[i][0], pts[i][1]);
  }
}

/* ---------- paper and pigment grain ---------- */

function noiseTile(size: number, seed: number, tone: (v: number) => [number, number, number, number]): HTMLCanvasElement {
  const r = rng(seed);
  const field = (cells: number): Float32Array => {
    const g = Float32Array.from({ length: cells * cells }, () => r());
    const out = new Float32Array(size * size);
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const u = (x / size) * cells;
        const v = (y / size) * cells;
        const i = Math.floor(u);
        const j = Math.floor(v);
        const s = (t: number) => t * t * (3 - 2 * t);
        const fu = s(u - i);
        const fv = s(v - j);
        const at = (a: number, b: number) => g[(b % cells) * cells + (a % cells)];
        out[y * size + x] =
          (at(i, j) * (1 - fu) + at(i + 1, j) * fu) * (1 - fv) +
          (at(i, j + 1) * (1 - fu) + at(i + 1, j + 1) * fu) * fv;
      }
    return out;
  };
  const a = field(12);
  const b = field(64);
  const d = field(size / 2);
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const c = cv.getContext('2d')!;
  const im = c.createImageData(size, size);
  for (let i = 0; i < size * size; i++) im.data.set(tone(a[i] * 0.16 + b[i] * 0.26 + d[i] * 0.58), i * 4);
  c.putImageData(im, 0, 0);
  return cv;
}

let pigment: HTMLCanvasElement | null = null;
const pigmentTile = () =>
  (pigment ??= noiseTile(256, 7, (v) => [70, 62, 74, Math.min(90, Math.max(0, v - 0.5) * 420)]));

/** Tiling sheet of paper grain; lay it over the whole picture with multiply blending. */
export function paperTexture(): Texture {
  return Texture.from(noiseTile(512, 21, (v) => {
    const k = 255 - Math.max(0, 0.54 - v) * 42;
    return [k, k * 0.995, k * 0.98, 255];
  }));
}

/* ---------- strokes ---------- */

export interface WashOpts {
  /** How far edges wander, in units. Default 2.2; use 0.8 to 1.4 for small things. */
  loose?: number;
  /** 0 to 1. Below 1 the paper and whatever is behind show through. Default 1. */
  body?: number;
  /** Strength of pooling, blooms and grain. Default 1; use 0.4 for skin and snow. */
  wet?: number;
  /** Darker toward this side, as if light came from the other. Default 'none'. */
  shade?: 'none' | 'left' | 'right' | 'bottom' | 'top';
  /** Skip the pooled darker rim. */
  noEdge?: boolean;
}

/** Fill a closed shape with a watercolour wash. */
export function wash(c: Ctx, r: Rng, pts: Pt[], colour: string, o: WashOpts = {}): void {
  const { loose = 2.2, body = 1, wet = 1, shade = 'none', noEdge = false } = o;
  let [x0, y0, x1, y1] = [1e9, 1e9, -1e9, -1e9];
  for (const [x, y] of pts) {
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  }
  const w = x1 - x0;
  const h = y1 - y0;
  const big = Math.max(w, h);
  const seg = Math.max(4, Math.min(16, big / 7));
  const edge = wobble(pts, r, loose, true, seg);
  c.save();
  trace(c, edge, true);
  c.fillStyle = rgba(colour, 0.96 * body);
  c.fill();
  c.clip();
  // Second and third coats that miss the edges a little.
  for (let i = 0; i < 2; i++) {
    trace(c, wobble(pts, r, loose * 2.6, true, seg * 1.6), true);
    c.fillStyle = rgba(i ? darker(colour, 0.3) : lighter(colour, 0.35), 0.13 * wet * body);
    c.fill();
  }
  // Blooms, where water pushed the pigment around.
  const blooms = Math.min(9, 2 + Math.round((w * h) / 9000));
  for (let i = 0; i < blooms; i++) {
    const bx = x0 + r() * w;
    const by = y0 + r() * h;
    const br = big * (0.14 + r() * 0.3);
    const g = c.createRadialGradient(bx, by, 0, bx, by, br);
    const tone = r() < 0.5 ? lighter(colour, 0.6) : darker(colour, 0.35);
    g.addColorStop(0, rgba(tone, 0.2 * wet * body));
    g.addColorStop(0.8, rgba(tone, 0.13 * wet * body));
    g.addColorStop(1, rgba(tone, 0));
    c.fillStyle = g;
    c.fillRect(bx - br, by - br, br * 2, br * 2);
  }
  if (shade !== 'none') {
    const g =
      shade === 'left' ? c.createLinearGradient(x0, 0, x1, 0)
      : shade === 'right' ? c.createLinearGradient(x1, 0, x0, 0)
      : shade === 'top' ? c.createLinearGradient(0, y0, 0, y1)
      : c.createLinearGradient(0, y1, 0, y0);
    g.addColorStop(0, rgba(darker(colour, 0.6), 0.34 * body));
    g.addColorStop(0.65, rgba(darker(colour, 0.6), 0));
    c.fillStyle = g;
    c.fillRect(x0 - 8, y0 - 8, w + 16, h + 16);
  }
  // Pigment settling into the paper.
  c.globalAlpha = 0.24 * wet * body;
  c.fillStyle = c.createPattern(pigmentTile(), 'repeat')!;
  c.fillRect(x0 - 8, y0 - 8, w + 16, h + 16);
  c.globalAlpha = 1;
  if (!noEdge) {
    trace(c, edge, true);
    c.lineJoin = 'round';
    c.strokeStyle = rgba(darker(colour, 0.45), 0.2 * body);
    c.lineWidth = Math.min(7, 1.5 + big * 0.03);
    c.stroke();
    c.strokeStyle = rgba(darker(colour, 0.55), 0.38 * body);
    c.lineWidth = Math.min(2.4, 0.8 + big * 0.008);
    c.stroke();
  }
  c.restore();
}

export interface PencilOpts {
  width?: number;
  colour?: string;
  alpha?: number;
  loose?: number;
  closed?: boolean;
  /** 0 to 1: how often the pencil lifts off the paper. Default 0.12. */
  lift?: number;
}

/** A soft, slightly broken pencil line. */
export function pencil(c: Ctx, r: Rng, pts: Pt[], o: PencilOpts = {}): void {
  const { width = 1.3, colour = INK.line, alpha = 0.6, loose = 0.9, closed = false, lift = 0.12 } = o;
  const line = wobble(pts, r, loose, closed, 8);
  if (closed) line.push(line[0]);
  c.save();
  c.lineCap = 'round';
  c.strokeStyle = colour;
  let press = 0.85;
  for (let i = 1; i < line.length; i++) {
    press = Math.max(0.35, Math.min(1.1, press + (r() - 0.5) * 0.35));
    if (r() < lift) continue;
    c.globalAlpha = alpha * press;
    c.lineWidth = width * (0.65 + press * 0.5);
    c.beginPath();
    c.moveTo(line[i - 1][0], line[i - 1][1]);
    c.lineTo(line[i][0], line[i][1]);
    c.stroke();
  }
  c.restore();
}

/** Snow resting on a ledge from (x0,y0) to (x1,y1), `deep` units thick, with a soft lumpy top. */
export function snowCap(c: Ctx, r: Rng, x0: number, y0: number, x1: number, y1: number, deep: number): void {
  const n = Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) / 26));
  const top: Pt[] = [];
  const under: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = x0 + (x1 - x0) * t;
    const y = y0 + (y1 - y0) * t;
    const end = Math.min(1, Math.sin(t * Math.PI) * 3.2);
    top.push([x, y - deep * (0.35 + 0.65 * end) * (0.8 + r() * 0.35)]);
    under.push([x, y + deep * 0.14 + r() * deep * 0.34]);
  }
  const shape = [...curve(top), ...curve(under.reverse())];
  wash(c, r, shape, INK.snow, { loose: 0.7, wet: 0.35, shade: 'bottom', noEdge: true });
  pencil(c, r, curve(under), { alpha: 0.26, width: 1, lift: 0.3 });
}

/* ---------- canvas to texture ---------- */

/** Texture pixels per world unit. Phones get lighter textures. */
export const RES = Math.min(2, Math.max(1.25, (globalThis.devicePixelRatio || 1) * (innerWidth < 700 ? 0.7 : 1)));

/** Paint a w by h world-unit picture once and hand it back as a texture. */
export function paint(w: number, h: number, seed: number, draw: (c: Ctx, r: Rng) => void, res = RES): Texture {
  const cv = document.createElement('canvas');
  cv.width = Math.ceil(w * res);
  cv.height = Math.ceil(h * res);
  const c = cv.getContext('2d')!;
  c.scale(res, res);
  draw(c, rng(seed));
  // Not cached: a texture that is thrown away should take its canvas with it.
  const t = Texture.from(cv, true);
  t.source.resolution = res;
  t.source.update();
  // The texture measured itself before it knew its resolution.
  t.update();
  return t;
}
