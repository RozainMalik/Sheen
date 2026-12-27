/** The snowman: three rolled balls, then a face, twigs and a borrowed cap. Knows how it looks and how it is put together, not who does it. */
import { Container, Sprite, type Texture } from 'pixi.js';
import { GROUND, type Pt } from '../core/types';
import { curve, oval, paint, pencil, wash, type Ctx, type Rng } from '../paint/brush';
import { INK, darker, lighter, mix } from '../paint/palette';
import { ease } from './script';

/** Start size, finished size, and how far each ball has to be rolled. `at` is where it ends up, from the foot of the snowman. */
export const BALLS: readonly { from: number; to: number; roll: number; at: Pt }[] = [
  { from: 12, to: 31, roll: 230, at: [0, -27] },
  { from: 11, to: 22.5, roll: 150, at: [4.5, -65] },
  { from: 10, to: 16.5, roll: 90, at: [-0.5, -94] },
];
const FLOOR = GROUND + 5;

/** A hand-pressed ball: nearly round, a little flat somewhere. */
function lump(c: Ctx, r: Rng, m: number, R: number): void {
  const n = 11;
  const shape: Pt[] = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const d = R * (0.95 + r() * 0.07);
    return [m + Math.cos(a) * d, m + Math.sin(a) * d];
  });
  const edge = curve(shape, true, 4);
  wash(c, r, edge, INK.snow, { loose: 0.7, wet: 0.45 });
  // Pressed patches and a long scrape or two, so the turning can be seen.
  for (let i = 0; i < 5; i++) {
    const a = i * 1.3 + r();
    const d = R * (0.2 + r() * 0.5);
    wash(c, r, oval(m + Math.cos(a) * d, m + Math.sin(a) * d, R * (0.16 + r() * 0.12), R * 0.12, 10), INK.snowShade, { loose: 1.2, wet: 0.4, body: 0.36, noEdge: true });
  }
  for (const [at, d, long] of [[0.5, 0.72, 0.9], [2.9, 0.5, 0.7]]) {
    const arc = [0, 0.33, 0.66, 1].map((k): Pt => [m + Math.cos(at + k * long) * d * R, m + Math.sin(at + k * long) * d * R]);
    pencil(c, r, curve(arc), { width: 0.9, alpha: 0.2, loose: 0.6, lift: 0.3 });
  }
  // Bits of dead grass always come up with the snow.
  for (let i = 0; i < 4; i++) {
    const a = 1 + i * 1.9 + r();
    const [x, y] = [m + Math.cos(a) * R * 0.6, m + Math.sin(a) * R * 0.6];
    pencil(c, r, [[x, y], [x + 1.6 - r() * 3, y + 2]], { colour: INK.walnut, width: 0.9, alpha: 0.5, loose: 0.2, lift: 0 });
  }
  // Widely spaced points, or the overlapping strokes read as dots.
  const rim = edge.filter((_, i) => i % 2 === 0);
  pencil(c, r, rim.slice(0, 11), { width: 0.9, alpha: 0.34, loose: 0.25, lift: 0.08 });
  pencil(c, r, rim.slice(12, 21), { width: 0.9, alpha: 0.26, loose: 0.25, lift: 0.1 });
}

/** Shadow side of a ball. Kept apart from the ball so that it stays put while the ball turns. */
function shadeSide(c: Ctx, r: Rng, m: number, R: number): void {
  const arc = (from: number, to: number, d: number): Pt[] =>
    Array.from({ length: 9 }, (_, i): Pt => {
      const a = from + ((to - from) * i) / 8;
      return [m + Math.cos(a) * d, m + Math.sin(a) * d];
    });
  const cool = mix(INK.snowShade, INK.snowDeep, 0.55);
  const moon = (inner: number, sx: number, sy: number): Pt[] =>
    [...arc(0.5, 3.9, R * 0.96), ...arc(3.8, 0.6, R * inner).map(([x, y]): Pt => [x + sx, y + sy])];
  wash(c, r, moon(0.62, R * 0.24, -R * 0.24), cool, { loose: 1.6, wet: 0.4, body: 0.26, noEdge: true });
  wash(c, r, moon(0.82, R * 0.14, -R * 0.12), cool, { loose: 1.2, wet: 0.4, body: 0.3, noEdge: true });
}

function twig(c: Ctx, r: Rng, pts: Pt[], forks: Pt[][]): void {
  const bark = darker(INK.walnutDark, 0.12);
  const line = curve(pts);
  pencil(c, r, line, { colour: bark, width: 2.6, alpha: 0.95, loose: 0.5, lift: 0 });
  pencil(c, r, line, { colour: lighter(INK.walnut, 0.2), width: 0.8, alpha: 0.6, loose: 0.5, lift: 0.4 });
  for (const f of forks) pencil(c, r, curve(f), { colour: bark, width: 1.5, alpha: 0.9, loose: 0.4, lift: 0 });
}

function cap(c: Ctx, r: Rng): void {
  const wool = mix(INK.plum, INK.walnut, 0.35);
  // A soft crown that flops a little to one side, over a rolled edge.
  wash(c, r, curve([[6, 20], [7, 11], [13, 4.5], [22, 3], [31, 7], [35, 14], [35, 21]], false, 4), wool, { loose: 0.7, wet: 0.7, shade: 'left' });
  for (const [x, y] of [[13, 7], [20, 5], [27.5, 7]]) pencil(c, r, curve([[x, y], [x + (x - 20) * 0.12, 12], [x + (x - 20) * 0.16, 18]]), { width: 0.9, alpha: 0.35, loose: 0.3 });
  wash(c, r, curve([[4, 19], [12, 17.4], [22, 17], [32, 18], [37, 20], [36, 25], [28, 25.4], [18, 25], [8, 26.4], [4, 24.4]], true, 4), lighter(wool, 0.22), { loose: 0.6, wet: 0.7, shade: 'left' });
  // Running stitch in ochre thread along the roll.
  for (let x = 8; x < 34; x += 4.4) pencil(c, r, [[x, 22 - Math.sin((x - 4) / 10) * 0.7], [x + 2.2, 21.6 - Math.sin((x - 4) / 10) * 0.7]], { colour: INK.ochre, width: 1.2, alpha: 0.85, loose: 0.2, lift: 0 });
}

const still = (t: Texture, ax = 0.5, ay = 0.5): Sprite => {
  const s = new Sprite(t);
  s.anchor.set(ax, ay);
  s.visible = false;
  return s;
};

interface Ball { box: Container; turn: Sprite; shade: Sprite; shadow: Sprite; x: number; r: number; rolled: number; angle: number }
interface Flight { node: Container; from: Pt; to: Pt; t: number; time: number; lift: number; landed: () => void }

/** The dressing, in the order it is added. */
export type Trimming = 'eyes' | 'carrot' | 'twigs' | 'cap';

export class Snowman {
  readonly view = new Container();
  /** Balls already in place. */
  placed = 0;
  /** Trimmings already given, counted by scene step: face, twigs, cap. */
  dressed = 0;
  x = 0;
  private readonly balls: Ball[];
  private current: Ball | null = null;
  private flights: Flight[] = [];
  private readonly bits: Record<'eyeA' | 'eyeB' | 'carrot' | 'twigA' | 'twigB' | 'cap', { sprite: Sprite; at: Pt; turn: number }>;

  constructor() {
    const ballTex = BALLS.map((b, i) => paint(b.to * 2 + 8, b.to * 2 + 8, 740 + i, (c, r) => lump(c, r, b.to + 4, b.to)));
    const shadeTex = paint(70, 70, 750, (c, r) => shadeSide(c, r, 35, 31));
    const shadowTex = paint(84, 20, 751, (c, r) => {
      wash(c, r, oval(42, 10, 38, 6.5, 18), mix(INK.snowShade, INK.snowDeep, 0.7), { loose: 1.3, wet: 0.4, body: 0.55, noEdge: true });
    });
    this.balls = ballTex.map((t) => {
      const box = new Container();
      const turn = new Sprite(t);
      const shade = new Sprite(shadeTex);
      const shadow = still(shadowTex);
      turn.anchor.set(0.5);
      shade.anchor.set(0.5);
      box.addChild(turn, shade);
      box.visible = false;
      return { box, turn, shade, shadow, x: 0, r: 1, rolled: 0, angle: 0 };
    });
    const pebble = [0, 1].map((n) => paint(8, 8, 760 + n, (c, r) => {
      wash(c, r, oval(4, 4, 2.3 - n * 0.35, 2 - n * 0.1, 9), darker(INK.slate, 0.62), { loose: 0.4, wet: 0.6 });
    }));
    const carrot = paint(24, 14, 762, (c, r) => {
      const root = mix(mix(INK.copper, INK.ochre, 0.35), INK.clay, 0.3);
      wash(c, r, curve([[3.4, 4], [8, 3.6], [13, 5.6], [18.6, 8.8], [12.5, 9.6], [7, 10], [3.6, 9.2], [2.4, 6.6]], true, 4), root, { loose: 0.5, wet: 0.7, shade: 'bottom' });
      pencil(c, r, [[7, 4], [7.6, 6.4]], { width: 0.8, alpha: 0.45, loose: 0.2 });
      pencil(c, r, [[11.4, 9.4], [11.2, 7.4]], { width: 0.8, alpha: 0.45, loose: 0.2 });
    });
    const twigA = paint(48, 48, 763, (c, r) => twig(c, r, [[4, 40], [16, 31], [27, 25], [38, 11]], [[[27, 25], [35, 24], [42, 20]], [[33, 18], [32, 11], [34, 6]]]));
    const twigB = paint(48, 34, 764, (c, r) => twig(c, r, [[44, 7], [32, 12], [21, 13], [8, 24]], [[[20, 14], [14, 14], [7, 12]], [[13, 20], [13, 26], [11, 30]]]));
    const capTex = paint(41, 30, 765, cap);
    this.bits = {
      twigA: { sprite: still(twigA, 0.09, 0.84), at: [22, -68], turn: 0 },
      twigB: { sprite: still(twigB, 0.91, 0.2), at: [-14, -69], turn: 0 },
      eyeA: { sprite: still(pebble[0]), at: [-3.5, -97], turn: 0 },
      eyeB: { sprite: still(pebble[1]), at: [6.5, -98], turn: 0.5 },
      carrot: { sprite: still(carrot, 0.1, 0.5), at: [2, -91.5], turn: 0.06 },
      cap: { sprite: still(capTex, 0.5, 0.75), at: [-1.5, -103], turn: -0.13 },
    };
    const { twigA: ta, twigB: tb, eyeA, eyeB, carrot: ca, cap: cp } = this.bits;
    this.view.addChild(...this.balls.map((b) => b.shadow), ta.sprite, tb.sprite, ...this.balls.map((b) => b.box), eyeA.sprite, eyeB.sprite, ca.sprite, cp.sprite);
  }

  /** The ball being rolled, or left lying unfinished. */
  get ball(): { readonly x: number; readonly r: number } | null { return this.current; }
  get bigEnough(): boolean { return this.current !== null && this.current.rolled >= BALLS[this.placed].roll; }
  /** How far the present ball has been rolled past what it needed. */
  get spare(): number { return this.current ? this.current.rolled - BALLS[this.placed].roll : 0; }
  get settling(): boolean { return this.flights.length > 0; }

  startBall(x: number): void {
    const b = this.balls[this.placed];
    Object.assign(b, { x, rolled: 0, angle: 0, r: BALLS[this.placed].from });
    b.box.visible = b.shadow.visible = true;
    this.current = b;
    this.draw(b);
  }

  /** Roll by dx: it turns by exactly dx / r and gathers snow on the way. */
  roll(dx: number): void {
    const b = this.current;
    if (!b) return;
    const size = BALLS[this.placed];
    b.x += dx;
    b.angle += dx / b.r;
    b.rolled += Math.abs(dx);
    b.r = size.from + (size.to - size.from) * Math.pow(Math.min(1, b.rolled / size.roll), 0.75);
    this.draw(b);
  }

  /** Press the first ball into the ground, or lift the next onto it. */
  place(landed: () => void): void {
    const b = this.current;
    if (!b) return;
    const i = this.placed;
    if (i === 0) this.x = b.x;
    this.current = null;
    this.placed++;
    b.shadow.visible = i === 0;
    const [ax, ay] = BALLS[i].at;
    this.fly(b.box, [b.box.x, b.box.y], [this.x + ax, FLOOR + ay], i === 0 ? 0.35 : 0.85, i === 0 ? 0 : 26, () => {
      // Its own weight flattens each ball a little.
      b.box.scale.set(1.03, 0.94);
      landed();
    });
  }

  /** Hand over one trimming, starting from the giver's hand. */
  trim(what: Trimming, from: Pt, landed: () => void, after = 0): void {
    const names = what === 'eyes' ? ['eyeA', 'eyeB'] as const : what === 'twigs' ? ['twigA', 'twigB'] as const : [what] as const;
    names.forEach((n, i) => {
      const { sprite, at, turn } = this.bits[n];
      sprite.visible = true;
      sprite.alpha = 0;
      sprite.rotation = turn;
      this.fly(sprite, from, [this.x + at[0], FLOOR + at[1]], 0.5 + i * 0.25, 6, i === names.length - 1 ? landed : () => {}, after);
    });
  }

  update(dt: number): void {
    for (const f of this.flights) {
      f.t = Math.min(1, f.t + dt / f.time);
      // Below zero it is still waiting its turn.
      if (f.t < 0) continue;
      const k = ease(f.t);
      f.node.alpha = Math.min(1, f.node.alpha + dt * 6);
      f.node.position.set(f.from[0] + (f.to[0] - f.from[0]) * k, f.from[1] + (f.to[1] - f.from[1]) * k - Math.sin(k * Math.PI) * f.lift);
    }
    const done = this.flights.filter((f) => f.t === 1);
    this.flights = this.flights.filter((f) => f.t < 1);
    for (const f of done) f.landed();
  }

  reset(): void {
    this.placed = this.dressed = 0;
    this.current = null;
    this.flights = [];
    for (const b of this.balls) {
      b.box.visible = b.shadow.visible = false;
      b.box.scale.set(1);
    }
    for (const b of Object.values(this.bits)) b.sprite.visible = false;
  }

  private fly(node: Container, from: Pt, to: Pt, time: number, lift: number, landed: () => void, after = 0): void {
    node.position.set(from[0], from[1]);
    this.flights.push({ node, from, to, t: -after / time, time, lift, landed });
  }

  private draw(b: Ball): void {
    const full = BALLS[this.balls.indexOf(b)].to;
    b.box.position.set(b.x, FLOOR - b.r * 0.95);
    b.turn.scale.set(b.r / full);
    b.turn.rotation = b.angle;
    b.shade.scale.set(b.r / 31);
    b.shadow.position.set(b.x - b.r * 0.12, FLOOR);
    b.shadow.scale.set(b.r / 31, Math.max(0.5, b.r / 31));
  }
}
