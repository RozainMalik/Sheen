/** Pieces all three stalls share. Stalls are drawn in local units: x = 0 is the middle, y = 0 the ground, y grows down. */
import { Container, Sprite, type Texture } from 'pixi.js';
import type { Frame, Light, Pt, Stall } from '../core/types';
import { GROUND } from '../core/types';
import { curve, oval, paint, pencil, rect, rng, wash, type Ctx, type Rng } from '../paint/brush';
import { INK, darker, lighter, mix } from '../paint/palette';

export type Box = [x: number, y: number, w: number, h: number];

/** Paint one piece in stall coordinates. It turns and scales around `joint`. */
export function part(box: Box, seed: number, draw: (c: Ctx, r: Rng) => void, joint: Pt = [box[0], box[1]]): Sprite {
  const [x, y, w, h] = box;
  const s = new Sprite(paint(w, h, seed, (c, r) => { c.translate(-x, -y); draw(c, r); }));
  s.pivot.set(joint[0] - x, joint[1] - y);
  s.position.set(joint[0], joint[1]);
  return s;
}

/* ---------- movement ---------- */

export const ease = (k: number): number => k * k * (3 - 2 * k);
export const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;

interface Move { t: number; dur: number; step(k: number): void; done(): void }

/** Short movements that advance with the frame clock. */
export class Motion {
  private moves: Move[] = [];

  run(dur: number, step: (k: number) => void): Promise<void> {
    return new Promise((done) => { this.moves.push({ t: 0, dur, step, done }); });
  }

  update(dt: number): void {
    for (const m of [...this.moves]) {
      m.t += dt;
      m.step(Math.min(1, m.t / m.dur));
      if (m.t < m.dur) continue;
      this.moves.splice(this.moves.indexOf(m), 1);
      m.done();
    }
  }
}

export interface ArmLook { upper: number; fore: number; sleeve: string; skin: string; thick: number }

/** A sleeve in two pieces that bends at the elbow to bring the hand where it is asked. */
export class Arm {
  readonly view = new Container();
  hand: Pt;
  /** Which way the elbow points, 1 or -1. Values between show the arm foreshortened as it turns over. */
  bend: number;
  private readonly up: Sprite;
  private readonly low: Sprite;

  constructor(private readonly shoulder: Pt, private readonly look: ArmLook, bend: number, rest: Pt, seed: number) {
    const { upper, fore, sleeve, skin, thick: k } = look;
    this.bend = bend;
    this.up = part([-k - 3, -k - 3, upper + k * 2 + 6, k * 2 + 6], seed, (c, r) => {
      wash(c, r, curve([[-k * 0.8, -k * 0.5], [0, -k], [upper, -k * 0.86], [upper + k * 0.8, 0], [upper, k * 0.86], [0, k], [-k * 0.8, k * 0.5]], true, 4), sleeve, { loose: 0.6, wet: 0.6, noEdge: true });
    }, [0, 0]);
    this.low = part([-k - 3, -k - 5, fore + k + 16, k * 2 + 10], seed + 1, (c, r) => {
      wash(c, r, curve([[fore - 2, -2.6], [fore + 3, -3.4], [fore + 7, -2], [fore + 8, 0.8], [fore + 4, 3.2], [fore - 2, 2.8]], true, 4), skin, { loose: 0.4, wet: 0.4 });
      pencil(c, r, curve([[fore + 2, -3.2], [fore + 4.6, -4.4], [fore + 6, -2.6]]), { colour: darker(skin, 0.4), width: 0.9, alpha: 0.6, lift: 0, loose: 0.2 });
      wash(c, r, curve([[-k * 0.8, 0], [0, -k * 0.86], [fore * 0.6, -k * 0.84], [fore + 1, -k * 0.98], [fore + 1.6, 0], [fore + 0.4, k * 1.06], [fore * 0.5, k * 0.94], [0, k * 0.86]], true, 4), sleeve, { loose: 0.6, wet: 0.6, noEdge: true });
      pencil(c, r, [[fore - 0.6, -k * 0.9], [fore + 0.4, 0], [fore - 0.4, k]], { width: 1, alpha: 0.5, loose: 0.4 });
      pencil(c, r, curve([[1, k * 0.8], [fore * 0.5, k * 0.95], [fore - 1, k]]), { width: 1, alpha: 0.4, loose: 0.5 });
    }, [0, 0]);
    this.view.addChild(this.up, this.low);
    this.hand = rest;
    this.to(rest);
  }

  to(p: Pt): void {
    const [sx, sy] = this.shoulder;
    const { upper: a, fore } = this.look;
    // The palm sits a little past the cuff.
    const b = fore + 3;
    const dx = p[0] - sx;
    const dy = p[1] - sy;
    const d = Math.max(Math.abs(a - b) + 0.5, Math.min(a + b - 0.2, Math.hypot(dx, dy)));
    const aim = Math.atan2(dy, dx);
    const along = (a * a + d * d - b * b) / (2 * d);
    const out = Math.sqrt(Math.max(0, a * a - along * along)) * this.bend;
    const ex = sx + Math.cos(aim) * along - Math.sin(aim) * out;
    const ey = sy + Math.sin(aim) * along + Math.cos(aim) * out;
    const hx = sx + Math.cos(aim) * d;
    const hy = sy + Math.sin(aim) * d;
    this.up.position.set(sx, sy);
    this.up.rotation = Math.atan2(ey - sy, ex - sx);
    this.up.scale.x = Math.max(0.5, Math.hypot(ex - sx, ey - sy) / a);
    this.low.position.set(ex, ey);
    this.low.rotation = Math.atan2(hy - ey, hx - ex);
    this.low.scale.x = Math.max(0.6, Math.hypot(hx - ex, hy - ey) / b);
    this.hand = [hx, hy];
  }

  /** Ease the hand to a point, swinging through a slight arc (`lift` units up) and turning the elbow if asked. */
  move(m: Motion, p: Pt, dur: number, lift = 0, elbow = this.bend): Promise<void> {
    const [x, y] = this.hand;
    const was = this.bend;
    return m.run(dur, (t) => {
      const k = ease(t);
      this.bend = lerp(was, elbow, k);
      this.to([lerp(x, p[0], k), lerp(y, p[1], k) - Math.sin(k * Math.PI) * lift]);
    });
  }
}

/* ---------- small life ---------- */

/** Eyes that close for a moment now and then. */
export function blinker(eyes: Sprite, seed: number): (dt: number) => void {
  const r = rng(seed);
  let wait = 2 + r() * 4;
  return (dt) => {
    wait -= dt;
    if (wait < -0.14) wait = 3.5 + r() * 5;
    eyes.scale.y = wait < 0 ? 0.18 : 1;
  };
}

/** Two small dark eyes, each drawn as a dab. */
export const eyesAt = (a: Pt, b: Pt, seed: number): Sprite =>
  part([a[0] - 4, a[1] - 4, b[0] - a[0] + 8, 8], seed, (c, r) => {
    for (const [x, y] of [a, b]) wash(c, r, oval(x, y, 1.05, 1.45, 8), INK.hair, { loose: 0.2, wet: 0.2, noEdge: true });
  }, [(a[0] + b[0]) / 2, a[1]]);

/** One slow thread of steam: a pale brush mark that rises, leans and thins out. */
export function wisp(at: Pt, tall: number, strength: number, tone: string, seed: number): { view: Container; update(f: Frame): void } {
  const view = new Container();
  const h = tall;
  const mark = part([-12, -h - 4, 24, h + 8], seed, (c, r) => {
    const side = (o: number): Pt[] => [[o * 1.4, 0], [3 + o * 2.4, -h * 0.25], [-2.5 + o * 3, -h * 0.55], [2 + o * 2, -h * 0.8], [5 + o * 0.4, -h]];
    for (const k of [1.5, 0.9]) wash(c, r, [...curve(side(-k)), ...curve(side(k).reverse())], tone, { loose: 0.9, wet: 0.2, body: 0.34, noEdge: true });
  }, [0, 0]);
  const other = new Sprite(mark.texture);
  other.pivot.copyFrom(mark.pivot);
  view.addChild(mark, other);
  view.position.set(at[0], at[1]);
  return {
    view,
    update(f) {
      other.visible = !f.calm;
      [mark, other].forEach((s, i) => {
        const k = f.calm ? 0.5 : (f.t / 9 + i * 0.5 + seed * 0.13) % 1;
        s.alpha = Math.sin(k * Math.PI) ** 1.4 * strength;
        s.position.set(Math.sin(k * 4 + i * 2) * 1.5, -k * h * 0.5);
        s.scale.set((i ? -1 : 1) * (0.7 + k * 0.6), 0.75 + k * 0.4);
      });
    },
  };
}

/* ---------- lamp light ---------- */

/** Soft stacked washes of lamplight. Dim on purpose. */
const poolOfLight = (radius: number, colour: string, seed: number): Texture =>
  paint(radius * 2 + 8, radius * 2 + 8, seed, (c, r) => {
    const m = radius + 4;
    for (let i = 0; i < 9; i++) wash(c, r, oval(m, m, radius * (1 - i * 0.1), radius * (0.98 - i * 0.1)), colour, { loose: 1.4, wet: 0, body: 0.045, noEdge: true });
  }, 1);

export const lampStrength = (l: Light): number => l.day * 0.12 + l.dusk * 0.6 + l.night * 0.95;

/** A small tin lantern on a hook, with its light kept in a separate piece for the glow layer. */
export function lantern(hook: Pt, seed: number): { view: Container; glow: Container; update(f: Frame): void } {
  const view = new Container();
  const glow = new Container();
  const pane: Pt[] = [[-4.6, 9.5], [4.4, 9.5], [5.2, 21], [-5.2, 21.2]];
  view.addChild(part([-14, -3, 28, 34], seed, (c, r) => {
    pencil(c, r, curve([[0, -1], [0.6, 1], [0, 2.4]]), { width: 1.2, lift: 0, alpha: 0.8 });
    pencil(c, r, curve([[-4, 7], [-3, 3.4], [0, 2], [3, 3.4], [4, 7]]), { width: 1.1, lift: 0, alpha: 0.75, loose: 0.3 });
    wash(c, r, pane, mix(INK.lamp, INK.plaster, 0.5), { loose: 0.4, wet: 0.4 });
    wash(c, r, [[-7, 9.8], [-3.6, 6], [3.6, 5.8], [7, 9.6]], darker(INK.tin, 0.4), { loose: 0.5, wet: 0.5 });
    wash(c, r, rect(-6.6, 20.8, 13.2, 3.4), darker(INK.tin, 0.4), { loose: 0.5, wet: 0.5 });
    for (const x of [-5, -0.3, 4.8]) pencil(c, r, [[x * 0.92, 9.5], [x, 21]], { width: 1.2, alpha: 0.75, lift: 0, loose: 0.3 });
  }, [0, 0]));
  const halo = new Sprite(poolOfLight(46, INK.lamp, seed + 1));
  halo.anchor.set(0.5);
  halo.position.set(0, 16);
  const flame = part([-9, 6, 18, 19], seed + 2, (c, r) => {
    wash(c, r, pane, INK.lamp, { loose: 0.5, wet: 0.3, body: 0.6, noEdge: true });
    wash(c, r, curve([[0, 11], [2, 15.6], [0.4, 19], [-2, 16]], true, 4), lighter(INK.lamp, 0.55), { loose: 0.3, wet: 0.2, noEdge: true });
  }, [0, 0]);
  glow.addChild(halo, flame);
  view.position.set(hook[0], hook[1]);
  glow.position.copyFrom(view.position);
  return {
    view, glow,
    update(f) {
      const sway = f.calm ? 0 : Math.sin(f.t * 0.9 + seed) * 0.022 + Math.sin(f.t * 0.53 + seed * 2) * 0.014;
      view.rotation = glow.rotation = sway;
      const on = lampStrength(f.light);
      const waver = f.calm ? 0 : Math.sin(f.t * 1.7 + seed) * 0.03 + Math.sin(f.t * 2.9) * 0.02;
      flame.alpha = on * (0.9 + waver);
      halo.alpha = on * (0.62 + waver);
    },
  };
}

/* ---------- drawing bits ---------- */

export const shadowOnSnow = (c: Ctx, r: Rng, cx: number, rx: number, ry = 7): void => {
  wash(c, r, oval(cx, -2, rx, ry), INK.snowDeep, { body: 0.4, wet: 0.4, noEdge: true, loose: 2 });
};

/** Low drift that has gathered against something standing on the ground. */
export function drift(c: Ctx, r: Rng, x0: number, x1: number, deep: number): void {
  const w = x1 - x0;
  const peak = 0.3 + r() * 0.3;
  const top = curve([[x0 - 12, 3], [x0 + w * 0.1, -deep * 0.35], [x0 + w * peak, -deep], [x0 + w * 0.8, -deep * 0.5], [x1 + 14, 3]]);
  wash(c, r, [...top, [x1 - 6, 6], [x0 + 6, 6.5]], INK.snow, { loose: 1, wet: 0.3, noEdge: true });
  pencil(c, r, top.slice(5, -8), { alpha: 0.2, width: 1, lift: 0.3 });
}

export function blush(c: Ctx, r: Rng, at: Pt, size = 3): void {
  wash(c, r, oval(at[0], at[1], size, size * 0.72, 10), INK.rose, { loose: 0.4, wet: 0.2, body: 0.32, noEdge: true });
}

/* ---------- putting a stall together ---------- */

export interface StallParts {
  prompt: string;
  view: Container;
  glow: Container;
  /** Prepare the thing and hold it out. */
  offer(): Promise<void>;
  /** It has been taken: let it fade and settle back. */
  settle(): Promise<void>;
  update(f: Frame): void;
}

export function toStall(x: number, p: StallParts): Stall {
  p.view.position.set(x, GROUND);
  p.glow.position.set(x, GROUND);
  let serving: Promise<void> | null = null;
  let settling: Promise<void> = Promise.resolve();
  return {
    x, view: p.view, glow: p.glow, prompt: p.prompt, update: p.update,
    serve() {
      serving ??= settling.then(() => p.offer()).then(() => {
        serving = null;
        settling = p.settle();
      });
      return serving;
    },
  };
}
