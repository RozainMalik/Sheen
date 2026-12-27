/** Plain stand-ins for the other parts, with timings of their own, so the story can be tested alone. */
import { Container, Sprite } from 'pixi.js';
import { GROUND, PLACE, type Actor, type Gesture, type Item, type Pt, type Sound, type SoundName, type Stall, type Stalls, type Street, type Ui } from '../src/core/types';
import { curve, oval, paint, wash } from '../src/paint/brush';
import { INK } from '../src/paint/palette';

const LASTS: Record<Gesture, number> = { take: 0.8, sip: 1.6, eat: 1.4, give: 0.9, scoop: 0.6, throw: 0.55, pat: 0.9, laugh: 1.1, duck: 0.7 };

export interface FakeActor extends Actor { item: Item | null; wrap: string | null; at: Pt | null; log: string[]; doing: Gesture | null }

export function fakeActor(colour: string, seed: number): FakeActor {
  const view = new Container();
  const body = new Sprite(paint(60, 130, seed, (c, r) => {
    wash(c, r, curve([[20, 34], [40, 34], [47, 104], [14, 104]], true, 4), colour, { loose: 1, shade: 'left' });
    wash(c, r, oval(31, 20, 11, 13), INK.skin, { loose: 0.6, wet: 0.4 });
    wash(c, r, curve([[19, 20], [22, 7], [36, 5], [42, 14], [30, 14]], true, 4), INK.hair, { loose: 0.6 });
    for (const x of [22, 33]) wash(c, r, [[x, 104], [x + 7, 104], [x + 9, 127], [x, 127]], INK.walnutDark, { loose: 0.6 });
  }));
  const arm = new Sprite(paint(12, 46, seed + 1, (c, r) => wash(c, r, [[2, 2], [9, 2], [8, 44], [3, 44]], colour, { loose: 0.6, shade: 'left' })));
  body.anchor.set(0.5, 127 / 130);
  arm.anchor.set(0.5, 0.05);
  arm.y = -88;
  view.addChild(body, arm);
  let left = 0;
  let end: (() => void) | null = null;
  return {
    view, x: 0, facing: 1, stance: 'stand', snow: 0, item: null, wrap: null, at: null, log: [], doing: null,
    wear() {},
    walk(dx, keep) { this.x += dx; if (!keep && dx) this.facing = dx < 0 ? -1 : 1; },
    play(g) { end?.(); this.doing = g; left = LASTS[g]; this.log.push(g); return new Promise((ok) => { end = ok; }); },
    hold(i) { this.item = i; },
    shawl(c) { this.wrap = c; },
    reach(p) { this.at = p; },
    hand() { return [this.x + this.facing * 26, GROUND - 74]; },
    update({ dt }) {
      if (this.doing && (left -= dt) <= 0) { this.doing = null; end?.(); end = null; }
      view.position.set(this.x, GROUND);
      body.scale.x = this.facing;
      body.rotation = this.stance === 'push' ? this.facing * 0.32 : 0;
      body.scale.y = this.stance === 'flop' ? 0.45 : 1;
      const [hx, hy] = this.at ?? (this.doing || this.stance === 'push' ? this.hand() : [this.x, GROUND - 40]);
      arm.rotation = Math.atan2(-(hx - this.x), hy - (GROUND - 88));
    },
  };
}

export interface Rig { stalls: Stalls; street: Street & { opened: number; resets: number; petted: boolean }; ui: Ui & { text: string | null; again: (() => void) | null }; sound: Sound & { heard: Partial<Record<SoundName, number>> }; serves: number; tick(dt: number): void }

export function fakeWorld(): Rig {
  const waits: { left: number; ok: () => void }[] = [];
  const wait = (s: number) => new Promise<void>((ok) => { waits.push({ left: s, ok }); });
  const rig = {
    serves: 0,
    tick(dt: number) {
      for (const w of waits.splice(0)) (w.left -= dt) <= 0 ? w.ok() : waits.push(w);
    },
  } as Rig;
  const stall = (x: number, prompt: string): Stall => {
    let busy = false;
    return {
      x, prompt, view: new Container(), glow: new Container(), update() {},
      async serve() {
        if (busy) throw new Error('served twice at once');
        busy = true; rig.serves++;
        await wait(1.4);
        busy = false;
      },
    };
  };
  rig.stalls = { kahwa: stall(PLACE.kahwa, 'have some kahwa'), chestnut: stall(PLACE.chestnut, 'share some chestnuts'), shawl: { ...stall(PLACE.shawl, 'look at the shawls'), nextColour: () => INK.rose } };
  rig.street = { petted: false, cat: { x: 578, back: [569, GROUND - 98], pet(on) { rig.street.petted = on; } }, behind: new Container(), lane: new Container(), front: new Container(), glow: new Container(), opened: 0, resets: 0, arriveHome: () => wait(2), reset() { this.resets++; }, door(k) { this.opened = k; }, update() {} };
  rig.ui = { text: null, again: null, hint(t) { this.text = t; }, ending(f) { this.again = f; } };
  rig.sound = { on: false, heard: {}, toggle() {}, update() {}, play(n) { this.heard[n] = (this.heard[n] ?? 0) + 1; } };
  return rig;
}
