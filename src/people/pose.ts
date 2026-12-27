import type { Gesture, Stance } from '../core/types';
import type { Pt } from '../paint/brush';
import { HIP_Y, SHOULDER_FAR, SHOULDER_NEAR } from './clothes';

/** Everything the puppet needs to be drawn. Positions face right, feet at y = 0; hands are relative to their shoulder. */
export interface Pose {
  hipX: number; hipY: number; lean: number; head: number; shrug: number;
  nx: number; ny: number; fx: number; fy: number;
  /** Ankles: near and far x, height above the ground, toe-down pitch. */
  ax: number; ay: number; ap: number; bx: number; by: number; bp: number;
  /** 0 the coat hangs, 1 it lies along the thighs. */
  lap: number;
  /** Tilt of the thing in the hand. */
  tip: number;
}
export type Key = keyof Pose;
export const KEYS: Key[] = ['hipX', 'hipY', 'lean', 'head', 'shrug', 'nx', 'ny', 'fx', 'fy', 'ax', 'ay', 'ap', 'bx', 'by', 'bp', 'lap', 'tip'];
/** Feet are excluded from smoothing so a planted foot stays planted. */
export const SOFT: Key[] = ['hipX', 'hipY', 'lean', 'head', 'shrug', 'nx', 'ny', 'fx', 'fy', 'tip'];

/** Ankle height when the sole is flat. */
const SOLE = 4.8;
const REST: Pose = {
  hipX: 0, hipY: HIP_Y, lean: 0.01, head: 0.03, shrug: 0, nx: 1.5, ny: 38, fx: 3, fy: 37.5,
  ax: -4.6, ay: SOLE, ap: 0, bx: 5, by: SOLE, bp: 0, lap: 0, tip: 0,
};

export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const ease = (u: number, a = 0, b = 1) => { const t = clamp((u - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Rise over a to b, stay, fall over c to d. */
const hold = (u: number, a: number, b: number, c: number, d: number) => ease(u, a, b) * (1 - ease(u, c, d));
const mixN = (a: number, b: number, t: number) => a + (b - a) * t;
export const turn = ([x, y]: Pt, a: number): Pt => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];

/* ---------- walking ---------- */

/** Distance covered by one full cycle (two steps). A foot is on the ground for PLANT of it. */
export const CYCLE = 72;
const PLANT = 0.6;
const HALF = (CYCLE * PLANT) / 2;
const TOE = 8;
/** Passing position: both feet are under the body, so a walk can begin here without a slip. */
export const PASSING = PLANT / 2;

function foot(phase: number): [number, number, number] {
  const p = phase - Math.floor(phase);
  if (p < PLANT) {
    const u = p / PLANT;
    const x = HALF - 2 * HALF * u;
    const heel = -0.26 * (1 - ease(u, 0, 0.16));
    const roll = 0.62 * ease(u, 0.62, 1);
    if (roll <= 0) return [x, SOLE - heel * 5, heel];
    // Roll over the toe, which stays where it is on the ground.
    const [rx, ry] = turn([-TOE, -SOLE], roll);
    return [x + TOE + rx, -ry, roll];
  }
  const u = (p - PLANT) / (1 - PLANT);
  const [rx, ry] = turn([-TOE, -SOLE], 0.62);
  const from = -HALF + TOE + rx;
  const s = ease(u);
  return [mixN(from, HALF, s), mixN(-ry, SOLE + 1.3, s) + Math.sin(u * Math.PI) * 4.4, mixN(0.62, -0.26, ease(u, 0.1, 0.95))];
}

/** `w` is how much of the walk shows: 0 standing still, 1 in stride. */
export function standing(phase: number, w: number, busy: number): Pose {
  const p = { ...REST };
  if (w <= 0) return p;
  const a = foot(phase);
  const b = foot(phase + 0.5);
  // Feet settling out of a stride step into place rather than skate.
  const lift = w < 1 ? 4 * w * (1 - w) * 2.4 : 0;
  const settle = (rest: number, x: number) => lift * clamp(Math.abs(x - rest) / 14);
  p.ax = mixN(p.ax, a[0], w); p.ay = mixN(p.ay, a[1], w) + settle(REST.ax, a[0]); p.ap = a[2] * w;
  p.bx = mixN(p.bx, b[0], w); p.by = mixN(p.by, b[1], w) + settle(REST.bx, b[0]); p.bp = b[2] * w;
  p.hipY += w * (2 + 1.5 * Math.cos((phase - 0.04) * Math.PI * 4));
  p.lean += 0.045 * w;
  p.head -= 0.02 * w;
  const s = Math.cos((phase - 0.03) * Math.PI * 2) * w;
  const arm = (k: number): Pt => { const g = 0.12 * w + k * 0.4; const l = 38 - Math.max(0, k) * 3; return [Math.sin(g) * l, Math.cos(g) * l]; };
  const n = arm(-s * (1 - busy));
  const f = arm(s);
  p.nx = mixN(p.nx, n[0], w); p.ny = mixN(p.ny, n[1], w);
  p.fx = mixN(p.fx, f[0], w); p.fy = mixN(p.fy, f[1], w);
  return p;
}

/* ---------- the other stances, built on whatever the feet are doing ---------- */

export function stance(s: Stance, base: Pose, t: number): Pose {
  if (s === 'push') return { ...base, hipX: -7, hipY: base.hipY + 5.5, lean: 0.5, head: -0.28, nx: 23, ny: 21, fx: 22, fy: 17, lap: 0.3 };
  if (s === 'kneel') return {
    ...REST, hipX: -3, hipY: -30, lean: 0.2, head: 0.05, nx: 17, ny: 27, fx: 17, fy: 23,
    ax: -23, ay: 9.6, ap: 1.15, bx: -19, by: 9.6, bp: 1.15, lap: 0.12,
  };
  if (s === 'flop') {
    const giggle = Math.max(0, 1 - t / 2.2);
    return {
      ...REST, hipX: -6, hipY: -9.5, lean: -0.34, head: 0.16 - 0.12 * giggle, shrug: Math.sin(t * 21) * 0.7 * giggle,
      nx: -11, ny: 34, fx: -1, fy: 35, ax: 35, ay: 6, ap: -0.95, bx: 28, by: 5.4, bp: -0.75, lap: 1,
    };
  }
  return base;
}

/* ---------- gestures ---------- */

export const LENGTH: Record<Gesture, number> = { take: 0.9, sip: 1.4, eat: 1.4, give: 1.1, scoop: 1.1, throw: 0.9, pat: 1.2, laugh: 1.3, duck: 0.95 };
export const RELEASE = 0.55;

const near = (p: Pose, x: number, y: number, k: number) => { p.nx = mixN(p.nx, x, k); p.ny = mixN(p.ny, y, k); };
const far = (p: Pose, x: number, y: number, k: number) => { p.fx = mixN(p.fx, x, k); p.fy = mixN(p.fy, y, k); };

/** The mouth seen from a shoulder, once the body leans. */
function mouth(p: Pose, from: Pt): Pt { return turn([9.5 - from[0], -100 - from[1]], p.lean); }

export interface Mood { eyes: number; smile: number; farOver: boolean }

export function gesture(g: Gesture, u: number, p: Pose, m: Mood, carrying: boolean): void {
  switch (g) {
    case 'take': {
      near(p, -2, 31, hold(u, 0, 0.14, 0.14, 0.4) * 0.8);
      const k = hold(u, 0.14, 0.5, 0.66, 1);
      near(p, 32, 13, k);
      p.lean += 0.13 * k;
      p.head += 0.06 * k;
      break;
    }
    case 'give': {
      const k = hold(u, 0.12, 0.42, 0.72, 1);
      near(p, 8, 25, hold(u, 0, 0.12, 0.12, 0.42) * 0.6);
      near(p, 32, 15, k);
      p.lean += 0.11 * k;
      p.head += 0.08 * k;
      break;
    }
    case 'sip': {
      const k = hold(u, 0.08, 0.36, 0.7, 0.96);
      const drink = hold(u, 0.34, 0.48, 0.6, 0.74);
      p.head += 0.07 * hold(u, 0.05, 0.3, 0.32, 0.46) - 0.13 * drink;
      const [x, y] = mouth(p, SHOULDER_NEAR);
      near(p, x + 4.6, y + 2.8, k);
      p.tip = mixN(p.tip, -0.12 - 0.5 * drink, k);
      p.shrug -= 0.8 * k;
      if (k > 0.75) m.eyes = 1;
      break;
    }
    case 'eat': {
      // Pick one from the cone, or from the palm, and bring it up.
      const pick = hold(u, 0.04, 0.24, 0.3, 0.52);
      const bite = hold(u, 0.32, 0.54, 0.66, 0.92);
      far(p, 7, 17, pick);
      const [x, y] = mouth(p, SHOULDER_FAR);
      far(p, x + 4.4, y + 3.4, bite);
      p.head += 0.12 * pick + 0.03 * bite;
      m.farOver = bite > 0.12 || pick > 0.3;
      if (u > 0.58 && u < 0.86) m.eyes = 1;
      break;
    }
    case 'scoop': {
      const k = hold(u, 0.06, 0.42, 0.62, 0.98);
      p.hipX -= 7 * k;
      p.hipY += 17 * k;
      p.lean += 0.86 * k;
      p.lap += 0.85 * k;
      p.head -= 0.2 * k;
      near(p, 14 + 5 * ease(u, 0.42, 0.62), 35, k);
      far(p, 17, 33, k);
      break;
    }
    case 'throw': {
      const wind = hold(u, 0.02, 0.36, 0.42, 0.56);
      const cast = hold(u, 0.44, RELEASE, 0.6, 0.76);
      const down = hold(u, 0.6, 0.76, 0.8, 1);
      p.lean += -0.17 * wind + 0.16 * cast + 0.2 * down;
      p.hipX += -3 * wind + 3 * (cast + down * 0.5);
      p.head += 0.08 * wind - 0.05 * cast;
      near(p, -16, -20, wind);
      near(p, 29, -15, cast);
      // Over the top of the head, not across the face.
      near(p, 7, -38, hold(u, 0.41, 0.48, 0.48, 0.56));
      near(p, 21, 25, down);
      far(p, 25, 4, wind);
      far(p, -3, 32, cast);
      break;
    }
    case 'pat': {
      const k = hold(u, 0, 0.2, 0.82, 1);
      const tap = Math.sin(clamp((u - 0.18) / 0.62) * Math.PI * 6) * 2.4;
      near(p, 26 + tap, 17, k);
      far(p, 23 - tap * 0.7, 9, k);
      p.lean += 0.12 * k;
      p.head += 0.05 * k;
      break;
    }
    case 'laugh': {
      const k = hold(u, 0, 0.18, 0.74, 1);
      p.shrug += (Math.sin(u * 34) * 0.9 - 0.7) * k;
      p.lean += (0.07 + Math.sin(u * 34) * 0.008) * k;
      p.head += (0.1 + Math.sin(u * 17) * 0.02) * k;
      if (!carrying) {
        // A shy hand toward the mouth, not quite covering it.
        const [x, y] = mouth(p, SHOULDER_NEAR);
        near(p, x + 3.5, y + 7.5, k);
      }
      if (k > 0.4) { m.eyes = 1; m.smile = 1; }
      break;
    }
    case 'duck': {
      const k = hold(u, 0, 0.2, 0.6, 1);
      p.hipX -= 5 * k;
      p.hipY += 18 * k;
      p.lean += 0.52 * k;
      p.lap += 0.85 * k;
      p.head += 0.3 * k;
      near(p, 15, -19, k);
      far(p, 9, -17, k);
      if (k > 0.5) m.eyes = 1;
    }
  }
}
