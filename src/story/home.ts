/** Going in: one after the other, then the door, then quiet. */
import { PLACE, type Actor, type Street, type Ui } from '../core/types';
import { INK, mix } from '../paint/palette';
import { PACE, type Walker } from './pair';
import { Script, over, type Scenario } from './script';
import type { Cast, Scene } from './scene';

const QUIET = 4;
/** Tint that changes nothing. */
const LIT = '#ffffff';

export class Home implements Scene {
  readonly hint = null;
  private readonly script = new Script();
  /** Counts evenings, so an old "walk again" button cannot restart a new one. */
  private evening = 0;

  constructor(private readonly cast: Cast, private readonly street: Street, private readonly ui: Ui, private readonly again: () => void) {}

  get near(): boolean { return this.cast.me.x > PLACE.homeDoor - 80; }

  begin(): void { this.script.run(this.goIn()); }

  update(dt: number): boolean {
    this.cast.pair.hands = false;
    this.script.update(dt);
    return true;
  }

  leave(): void { this.script.stop(); }

  reset(): void {
    this.leave();
    this.evening++;
    for (const { view } of [this.cast.me, this.cast.you]) {
      view.alpha = 1;
      view.tint = LIT;
      view.pivot.y = 0;
    }
    this.street.door(0);
    this.street.reset();
  }

  private *goIn(): Scenario {
    const { me, you, pair, sound } = this.cast;
    const { street } = this;
    // Make room at the step, and hold the door.
    pair.send(PLACE.homeDoor - 48);
    yield this.walk(pair.me, PLACE.homeDoor + 30);
    me.facing = -1;
    sound.play('door');
    yield over(0.9, (k) => street.door(k));
    pair.send(PLACE.homeDoor);
    yield () => pair.arrived;
    yield this.stepIn(you);
    yield 0.35;
    yield this.walk(pair.me, PLACE.homeDoor);
    yield this.stepIn(me);
    yield 0.3;
    yield over(0.8, (k) => street.door(1 - k));
    sound.play('door');
    yield street.arriveHome();
    yield QUIET;
    const { evening } = this;
    this.ui.ending(() => { if (evening === this.evening) this.again(); });
  }

  private walk(w: Walker, x: number): (dt: number) => boolean {
    return (dt) => w.seek(x, PACE, dt);
  }

  /** Up over the sill, into the dark of the hallway and out of sight. */
  private stepIn({ view }: Actor) {
    return over(1, (k) => {
      // Darkened first: a figure made of layers looks like a ghost if it only fades.
      view.tint = mix(LIT, INK.line, Math.min(1, k * 1.6));
      view.alpha = Math.min(1, (1 - k) * 2.5);
      view.pivot.y = 6 * k;
    });
  }
}
