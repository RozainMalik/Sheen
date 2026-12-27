import { Mesh, MeshGeometry, Rectangle, Sprite, Texture } from 'pixi.js';
import type { Ctx, Pt, Rng } from '../paint/brush';
import { RES, paint } from '../paint/brush';

/** A painted scrap: a texture and where it sits relative to the puppet joint it was drawn around. */
export interface Scrap { tex: Texture; x: number; y: number; w: number; h: number }

/** People are small and looked at closely, so they get at least two pixels per unit. */
const FINE = Math.max(2, RES);

/** Paint with joint-centred coordinates: (0,0) in the drawing is the joint. */
export function scrap(x: number, y: number, w: number, h: number, seed: number, draw: (c: Ctx, r: Rng) => void): Scrap {
  const raw = paint(w, h, seed, (c, r) => { c.translate(-x, -y); draw(c, r); }, FINE);
  // paint() measures its texture before the resolution is known; take the same source at its true size.
  const tex = new Texture({ source: raw.source, frame: new Rectangle(0, 0, w, h) });
  return { tex, x, y, w, h };
}

/** Dissolve the paint between two heights, from nothing at `from` to whole at `to`. */
export function melt(c: Ctx, from: number, to: number): void {
  const g = c.createLinearGradient(0, from, 0, to);
  g.addColorStop(0, 'rgba(0,0,0,1)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  c.save();
  c.globalCompositeOperation = 'destination-out';
  c.fillStyle = g;
  c.fillRect(-60, from - 60, 120, to - from + 60);
  c.restore();
}

/** Put a scrap on a sprite, pinned at its joint, and throw away what was there. */
export function pin(s: Sprite, p: Scrap | null): void {
  const old = s.texture;
  s.texture = p ? p.tex : Texture.EMPTY;
  if (p) s.anchor.set(-p.x / p.w, -p.y / p.h);
  if (old !== Texture.EMPTY && old !== s.texture) old.destroy(true);
}

/** A painted scrap that can bend: cloth and limbs are drawn whole, so joints never open. */
export class Sheet extends Mesh<MeshGeometry> {
  /** Drawing coordinates of each grid point, before bending. */
  readonly rest: Pt[] = [];
  private readonly pos: Float32Array;

  constructor(readonly cols: number, readonly rows: number) {
    const pos = new Float32Array(cols * rows * 2);
    const uv = new Float32Array(cols * rows * 2);
    const tri: number[] = [];
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const k = j * cols + i;
        uv[k * 2] = i / (cols - 1);
        uv[k * 2 + 1] = j / (rows - 1);
        if (i < cols - 1 && j < rows - 1) tri.push(k, k + 1, k + cols, k + 1, k + cols + 1, k + cols);
      }
    super({ geometry: new MeshGeometry({ positions: pos, uvs: uv, indices: new Uint32Array(tri) }), texture: Texture.EMPTY });
    this.pos = pos;
  }

  /** `own` is false when several sheets share one texture and only the first should discard it. */
  dress(p: Scrap, own = true): void {
    const old = this.texture;
    this.texture = p.tex;
    if (own && old !== Texture.EMPTY) old.destroy(true);
    this.rest.length = 0;
    for (let j = 0; j < this.rows; j++)
      for (let i = 0; i < this.cols; i++) this.rest.push([p.x + (p.w * i) / (this.cols - 1), p.y + (p.h * j) / (this.rows - 1)]);
  }

  bend(f: (x: number, y: number) => Pt): void {
    this.rest.forEach(([x, y], k) => {
      const [a, b] = f(x, y);
      this.pos[k * 2] = a;
      this.pos[k * 2 + 1] = b;
    });
    this.geometry.getBuffer('aPosition').update();
  }
}

/** Two bones from a to b. `side` picks which way the joint folds. Returns [joint, end]; the end stops short if b is too far. */
export function solve(a: Pt, b: Pt, l1: number, l2: number, side: 1 | -1): [Pt, Pt] {
  let dx = b[0] - a[0];
  let dy = b[1] - a[1];
  const far = Math.hypot(dx, dy) || 0.001;
  const d = Math.max(Math.abs(l1 - l2) + 1, Math.min(l1 + l2 - 0.05, far));
  dx /= far;
  dy /= far;
  const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const out = Math.sqrt(Math.max(0, l1 * l1 - along * along)) * side;
  return [[a[0] + dx * along - dy * out, a[1] + dy * along + dx * out], [a[0] + dx * d, a[1] + dy * d]];
}

/** Bend a limb drawn straight down from (0,0) along shoulder, elbow, wrist, with a rounded joint. */
export function bendLimb(s: Sheet, a: Pt, j: Pt, e: Pt, l1: number, l2: number, soft = 9): void {
  const u1: Pt = [(j[0] - a[0]) / l1, (j[1] - a[1]) / l1];
  const u2: Pt = [(e[0] - j[0]) / l2, (e[1] - j[1]) / l2];
  s.bend((x, y) => {
    const t = Math.max(0, Math.min(1, (y - l1 + soft) / (2 * soft)));
    let c: Pt;
    if (t <= 0) c = [a[0] + u1[0] * y, a[1] + u1[1] * y];
    else if (t >= 1) c = [j[0] + u2[0] * (y - l1), j[1] + u2[1] * (y - l1)];
    else {
      const p: Pt = [j[0] - u1[0] * soft, j[1] - u1[1] * soft];
      const q: Pt = [j[0] + u2[0] * soft, j[1] + u2[1] * soft];
      const m = (k: 0 | 1) => p[k] * (1 - t) ** 2 + 2 * j[k] * t * (1 - t) + q[k] * t * t;
      c = [m(0), m(1)];
    }
    let dx = u1[0] + (u2[0] - u1[0]) * t;
    let dy = u1[1] + (u2[1] - u1[1]) * t;
    const n = Math.hypot(dx, dy) || 1;
    dx /= n;
    dy /= n;
    return [c[0] + dy * x, c[1] - dx * x];
  });
}
