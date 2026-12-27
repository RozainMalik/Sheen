/** Stopping to stroke the cat on the woodpile, for as long as it is polite. */
import type { Cat, Input, Pt } from '../core/types';
import { PACE, side } from './pair';
import { Script, type Scenario } from './script';
import type { Cast, Scene } from './scene';

const NEAR = 75;
/** Where to stand so the hand comes down on its back. */
const BESIDE = 54;

export class Petting implements Scene {
  readonly hint = null;
  private readonly script = new Script();
  /** They have let go of walking since they began, so walking again means moving on. */
  private paused = false;
  /** Petted in passing, with walking held throughout: not offered again until they have gone by. */
  private passing = false;

  constructor(private readonly cast: Cast, private readonly cat: Cat) {}

  get near(): boolean {
    const close = Math.abs(this.cast.me.x - this.cat.x) < NEAR;
    if (!close) this.passing = false;
    return close && !this.passing;
  }

  begin(): void {
    this.paused = false;
    this.script.run(this.stroke());
  }

  update(dt: number, input: Input): boolean {
    this.cast.pair.hands = false;
    if (!input.walk) this.paused = true;
    else if (this.paused) this.leave();
    this.script.update(dt);
    if (!this.script.busy) this.passing = !this.paused;
    return this.script.busy;
  }

  leave(): void {
    this.script.stop();
    this.cast.pair.touch = null;
    this.cast.pair.recall();
    this.cat.pet(false);
  }

  private *stroke(): Scenario {
    const { me, you, pair, sound } = this.cast;
    const { cat } = this;
    // Always from the tail end, so a sleeve never hides its face.
    const from = -1;
    // The other person stands beyond, so nobody is between the hand and the cat.
    pair.send(cat.x + from * (BESIDE + 44));
    yield (dt) => pair.me.seek(cat.x + from * BESIDE, PACE * 0.7, dt);
    me.facing = side(me.x, cat.x);
    yield 0.25;
    let t = 0;
    let purring = false;
    const [bx, by] = cat.back;
    yield (dt) => {
      t += dt;
      if (pair.arrived) you.facing = side(you.x, cat.x);
      // Slow strokes along the back: down onto the fur, along it, lift, and again.
      const k = (t % 1.5) / 1.5;
      const along = k < 0.7 ? k / 0.7 : 1 - (k - 0.7) / 0.3;
      const lift = k < 0.7 ? 0 : Math.sin(((k - 0.7) / 0.3) * Math.PI) * 5;
      const p: Pt = [bx + from * (9 - along * 14), by - lift];
      pair.touch = p;
      if (t > 0.3) cat.pet(true);
      if (t > 1.2 && !purring) {
        purring = true;
        sound.play('purr');
      }
      return t > 4.5;
    };
    pair.touch = null;
    yield 0.5;
    cat.pet(false);
    pair.linger();
  }
}
