/** How the two of them move: one is steered, the other keeps them company. */
import { GROUND, PLACE, type Actor, type Sound } from '../core/types';
import type { Marks } from './marks';

export const PACE = 118;
export const TROT = 178;
/** How far apart they stand, and the distances at which hands still reach. */
const GAP = 44;
const HANDS: [number, number] = [32, 64];
const STRIDE = 36;

export const side = (from: number, to: number): 1 | -1 => (to < from ? -1 : 1);

/** Gives a person weight: quick to start, soft to stop, never sliding. */
export class Walker {
  v = 0;
  private since = 0;
  private foot = 1;
  constructor(readonly who: Actor, private readonly prints: Marks, private readonly onStep: () => void) {}

  /** Ease toward a speed. */
  drive(want: number, dt: number, keepFacing = false, lo = -Infinity, hi = Infinity): void {
    const step = 640 * dt;
    this.v += Math.max(-step, Math.min(step, want - this.v));
    const to = Math.max(lo, Math.min(hi, this.who.x + this.v * dt));
    const dx = to - this.who.x;
    if (dx === 0) { this.v = 0; return; }
    this.move(dx, keepFacing);
  }

  /** Walk to x and stop there. True once arrived. */
  seek(x: number, pace: number, dt: number, keepFacing = false): boolean {
    const d = x - this.who.x;
    // Braking distance decides the speed, so the last step is soft but does not creep.
    const want = Math.sign(d) * Math.min(pace, Math.sqrt(1100 * Math.abs(d)));
    const step = 1100 * dt;
    this.v += Math.max(-step, Math.min(step, want - this.v));
    if (Math.abs(d) < 0.6 || (Math.sign(this.v) === Math.sign(d) && Math.abs(this.v * dt) >= Math.abs(d))) {
      if (d) this.move(d, keepFacing);
      this.v = 0;
      return true;
    }
    this.move(this.v * dt, keepFacing);
    return false;
  }

  private move(dx: number, keepFacing: boolean): void {
    this.who.walk(dx, keepFacing);
    this.since += Math.abs(dx);
    if (this.since < STRIDE) return;
    this.since -= STRIDE;
    this.foot = -this.foot;
    this.prints.lay(this.who.x + Math.sign(dx) * 6, GROUND + 4 + this.foot * 2.5, 0.75, this.who.facing);
    this.onStep();
  }
}

type Errand = { x: number; pace: number };

export class Pair {
  readonly me: Walker;
  readonly you: Walker;
  /** Scenes set this each frame; hands are held only when both are close and free. */
  hands = false;
  /** Me is pulling the other one up, whatever the distance. */
  clasp = false;
  /** Something me has a hand on, such as the cat. */
  touch: [number, number] | null = null;
  /** Somewhere the other person has gone by themselves, instead of keeping close. */
  private errand: Errand | null = null;
  private lingering = false;
  private resting = true;
  private together = 0;
  private turn = 0;

  constructor(readonly a: Actor, readonly b: Actor, prints: Marks, sound: Sound) {
    this.me = new Walker(a, prints, () => sound.play('step'));
    // Two sets of footsteps at once is a clatter; the second is heard only when alone.
    this.you = new Walker(b, prints, () => { if (this.me.v === 0) sound.play('step'); });
  }

  get apart(): number { return Math.abs(this.a.x - this.b.x); }

  /** Steer the visitor's person within the lane. */
  steer(walk: number, dt: number, pace = PACE, keepFacing = false): void {
    this.me.drive(Math.sign(walk) * pace, dt, keepFacing, PLACE.start - 180, PLACE.homeDoor);
  }

  send(x: number, pace = PACE): void { this.errand = { x, pace }; }
  recall(): void { this.errand = null; }
  /** Stay just here until the visitor walks on. */
  linger(): void {
    this.errand = null;
    this.lingering = true;
  }
  /** True while they are off on their own and have got where they were going. */
  get arrived(): boolean { return this.errand !== null && this.you.v === 0 && Math.abs(this.b.x - this.errand.x) < 1; }

  update(dt: number): void {
    if (this.errand) this.you.seek(this.errand.x, this.errand.pace, dt);
    else this.follow(dt);
    this.holdHands(dt);
  }

  private follow(dt: number): void {
    const { a, b, me, you } = this;
    const moving = Math.abs(me.v) > 1;
    if (moving) this.lingering = false;
    if (this.lingering) return;
    const ahead = side(a.x, b.x);
    const dir = moving ? side(0, me.v) : (-ahead as 1 | -1);
    const target = a.x - dir * GAP;
    const d = target - b.x;
    const passing = moving && d * dir < 0;
    // Small gaps are left alone, which is also what makes them start a beat late.
    if (passing || (this.resting && Math.abs(d) < (moving ? 9 : 13))) {
      this.resting = true;
      you.drive(0, dt);
    } else {
      this.resting = you.seek(target, this.apart > 110 ? TROT : PACE * 1.15, dt);
    }
    this.turn = you.v === 0 && b.facing !== a.facing ? this.turn + dt : 0;
    if (this.turn > 0.22) b.facing = a.facing;
  }

  private holdHands(dt: number): void {
    const { a, b } = this;
    const close = this.hands && !this.errand && this.apart > HANDS[0] && this.apart < HANDS[1];
    this.together = close ? this.together + dt : 0;
    // The further apart, the higher the hands, or the arms would not reach.
    const p: [number, number] | null = this.clasp || this.together > 0.4 ? [(a.x + b.x) / 2, GROUND - 51 - Math.max(0, this.apart - GAP) * 0.35] : null;
    a.reach(this.touch ?? p);
    b.reach(p);
  }

  /** Put both back at the start of the evening. */
  reset(): void {
    this.a.x = PLACE.start;
    this.b.x = PLACE.start - GAP;
    this.me.v = this.you.v = 0;
    this.errand = null;
    this.resting = true;
    this.together = this.turn = 0;
    this.touch = null;
    this.hands = this.clasp = this.lingering = false;
  }
}
