/** Making the snowman together: rolling, lifting and dressing. Each act is its own visit to this scene, so they can stroll off in between. */
import { GROUND, PLACE, type Input } from '../core/types';
import type { Marks } from './marks';
import { side } from './pair';
import { Script, type Scenario } from './script';
import type { Cast, Scene } from './scene';
import { Snowman, type Trimming } from './snowman';

const PUSH_PACE = 86;
const BESIDE = 110;
/** Wide enough to include the spot a ball was just lifted from. */
const NEAR = 145;
/** Balls stay in this part of the square, clear of the houses and of the snow fight. */
const FIELD: [number, number] = [PLACE.squareFrom + 60, PLACE.fight - 230];
/** A ball has to be brought this close before it can be lifted. */
const LIFT = 92;

export class Making implements Scene {
  private readonly script = new Script();
  /** Which way the ball is being pushed; null when nobody has it. */
  private pushing: 1 | -1 | null = null;
  private trackAt = 0;
  /** How much further than needed the ball had been rolled when they took it up. */
  private spareAt = 0;
  /** They have just walked on from an unfinished ball; it is not offered again until they come back to it. */
  private walkedOn = false;

  constructor(private readonly cast: Cast, readonly man: Snowman, private readonly tracks: Marks) {}

  /** What could be done from where they stand, or null. */
  invitation(): string | null {
    const { man } = this;
    const { x } = this.cast.me;
    if (man.settling) return null;
    if (man.ball) {
      const near = Math.abs(x - man.ball.x) < BESIDE;
      if (!near) this.walkedOn = false;
      return near && !this.walkedOn ? 'roll the snowball' : null;
    }
    if (man.placed === 0) return Math.abs(x - PLACE.snowman) < 170 ? 'make a snowman' : null;
    if (Math.abs(x - man.x) > NEAR) return null;
    return [null, 'roll another for the middle', 'one more, for the head'][man.placed]
      ?? ['give it a face', 'find it some arms', 'lend it a cap'][man.dressed]
      ?? null;
  }

  begin(): void {
    const { me, pair, sound } = this.cast;
    const { man } = this;
    pair.hands = false;
    if (man.placed === 3) {
      this.script.run(this.dress());
      return;
    }
    if (!man.ball) {
      // Start away from what is already standing.
      const dir = man.placed ? side(man.x, me.x) : me.facing;
      const at = me.x + dir * 34;
      me.facing = dir;
      me.play('scoop');
      sound.play('pat');
      man.startBall(Math.max(FIELD[0], Math.min(FIELD[1], at)));
    }
    this.pushing = side(me.x, man.ball!.x);
    this.trackAt = man.ball!.x;
    this.spareAt = Math.max(0, man.spare);
  }

  get hint(): string | null {
    const { man } = this;
    if (this.pushing === null) return null;
    if (!man.bigEnough) return 'roll it through the snow';
    if (man.placed === 0) return 'set it down';
    return this.inReach ? 'lift it into place' : 'roll it back to the others';
  }

  update(dt: number, input: Input): boolean {
    this.script.update(dt);
    if (this.pushing === null) {
      this.cast.pair.steer(input.walk, dt);
      if (this.script.busy && Math.abs(this.cast.me.x - this.man.x) > NEAR + 60) this.leave();
      return this.script.busy;
    }
    if (input.act) this.act();
    if (this.pushing !== null) this.push(input.walk, dt);
    return this.pushing !== null || this.script.busy;
  }

  leave(): void {
    this.script.stop();
    this.letGo();
    this.cast.pair.recall();
  }

  reset(): void {
    this.leave();
    this.walkedOn = false;
    this.man.reset();
    this.tracks.clear();
  }

  private get inReach(): boolean { return this.man.ball !== null && Math.abs(this.man.ball.x - this.man.x) < LIFT; }

  private act(): void {
    const { me, sound } = this.cast;
    const { man } = this;
    if (!man.bigEnough || (man.placed > 0 && !this.inReach)) return;
    const lifting = man.placed > 0;
    this.letGo();
    me.facing = side(me.x, lifting ? man.x : man.ball!.x);
    me.play(lifting ? 'give' : 'pat');
    man.place(() => sound.play('pat'));
  }

  private letGo(): void {
    if (this.pushing === null) return;
    this.pushing = null;
    this.cast.me.stance = 'stand';
  }

  private push(walk: number, dt: number): void {
    const { me, pair } = this.cast;
    const { man } = this;
    const ball = man.ball!;
    if (walk) this.pushing = side(0, walk);
    const dir = this.pushing!;
    const arm = ball.r * 0.8 + 19;
    const place = ball.x - dir * arm;

    // Step round to the side it is being pushed from.
    if (Math.abs(me.x - place) > 2.5) {
      me.stance = 'stand';
      pair.me.seek(place, 215, dt);
      return;
    }
    me.facing = dir;
    me.stance = 'push';
    const before = me.x;
    pair.steer(walk, dt, PUSH_PACE);
    const dx = me.x - before;
    if (!dx) return;
    man.roll(dx);
    // A growing ball needs a longer arm; the difference is taken up by the person, not the snow.
    me.x = man.ball!.x - dir * (man.ball!.r * 0.8 + 19);
    this.mark();
    const x = man.ball!.x;
    const outside = (x < FIELD[0] && dir < 0) || (x > FIELD[1] && dir > 0);
    const wandered = man.placed === 0 ? man.spare - this.spareAt > 130 : Math.abs(x - man.x) > 340;
    if (outside || wandered) {
      this.walkedOn = true;
      this.letGo();
    }
  }

  private mark(): void {
    const { ball } = this.man;
    if (!ball || Math.abs(ball.x - this.trackAt) < 17) return;
    this.trackAt = ball.x;
    if (!this.tracks.has(ball.x, 9)) this.tracks.lay(ball.x, GROUND + 5, 0.6, 0.9, 0.45 + ball.r / 40);
  }

  private *dress(): Scenario {
    const { me, you, pair, sound } = this.cast;
    const { man } = this;
    const step = man.dressed;
    const give = (what: Trimming, who: typeof me, after = 0) => {
      man.trim(what, who.hand(), () => sound.play(what === 'cap' ? 'cloth' : 'pat'), after);
    };
    if (step === 1) {
      me.facing = side(me.x, man.x);
      const giving = me.play('give');
      yield 0.35;
      man.dressed = 2;
      give('twigs', me);
      yield giving;
      return;
    }
    // The other person goes round to the free side, so the snowman stands between them.
    const spot = man.x + side(me.x, man.x) * 72;
    pair.send(spot);
    yield () => pair.arrived;
    you.facing = side(you.x, man.x);
    me.facing = side(me.x, man.x);
    yield 0.25;
    const giving = you.play('give');
    yield 0.35;
    man.dressed = step + 1;
    if (step === 0) {
      // Both at once, the carrot a moment later: walking off must not cost it its nose.
      give('eyes', you);
      give('carrot', you, 0.45);
    } else give('cap', you);
    yield giving;
    yield 0.6;
    if (step === 2) yield you.play('laugh');
    pair.linger();
  }
}
