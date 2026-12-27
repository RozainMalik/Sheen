/** A soft snow fight. Nobody keeps count out loud, and nobody loses. */
import { GROUND, PLACE, type Actor, type Input } from '../core/types';
import { TROT, side } from './pair';
import { Script, type Scenario } from './script';
import type { Cast, Scene } from './scene';
import type { Snowballs } from './snowballs';

const APART = 230;
/** From the start of the throwing gesture until the ball leaves the hand. */
const RELEASE = 0.5;
const HELP = 74;

type Phase = 'off' | 'trot' | 'play' | 'flop' | 'help';

export class Fight implements Scene {
  phase: Phase = 'off';
  /** Ready to begin when they next come by. */
  private ready = true;
  private dir: 1 | -1 = 1;
  private readonly mine = new Script();
  private readonly theirs = new Script();
  /** The other person is in the middle of a throw. */
  private tossing = false;
  private hits = 0;
  private throws = 0;
  private enough = 4;
  /** Seconds since the visitor last threw. */
  private quiet = 0;

  constructor(private readonly cast: Cast, private readonly balls: Snowballs, private readonly chance: () => number) {}

  /** Called while strolling: is this the moment? */
  arriving(): boolean {
    const { me, pair } = this.cast;
    const off = Math.abs(me.x - PLACE.fight);
    if (off > 480) this.ready = true;
    return this.ready && off < 40 && pair.me.v !== 0;
  }

  begin(): void {
    const { me, you, pair } = this.cast;
    this.ready = false;
    this.dir = pair.me.v < 0 ? -1 : 1;
    this.phase = 'trot';
    this.hits = this.throws = 0;
    this.tossing = false;
    this.quiet = 0;
    this.enough = this.chance() < 0.5 ? 4 : 5;
    pair.hands = false;
    you.play('laugh');
    pair.send(me.x + this.dir * APART, TROT);
    this.theirs.run(this.opening());
  }

  get hint(): string | null {
    if (this.phase === 'play') return this.throws === 0 && !this.mine.busy ? 'throw one back' : null;
    if (this.phase !== 'flop') return null;
    return this.cast.pair.apart < HELP ? 'help them up' : 'go over to them';
  }

  update(dt: number, input: Input): boolean {
    const { me, you, pair } = this.cast;
    this.quiet += dt;
    // Facing each other the whole time makes walking a sidestep.
    const playing = this.phase === 'play';
    if (playing && pair.me.v === 0) me.facing = side(me.x, you.x);
    pair.steer(this.phase === 'help' ? 0 : input.walk, dt, undefined, playing);
    this.mine.update(dt);
    this.theirs.update(dt);

    if (playing) {
      if (input.act && !this.mine.busy && !this.balls.inAir(me)) this.mine.run(this.reply());
      if (pair.apart < 54 || pair.apart > 430) this.leave();
      else if (this.hits >= this.enough || this.throws >= 6) this.tryFlop();
    } else if (this.phase === 'flop') {
      const passed = (me.x - you.x) * this.dir > 150 || pair.apart > 430;
      if (input.act && pair.apart < HELP) {
        this.phase = 'help';
        this.theirs.run(this.helpUp());
      } else if (passed) this.leave();
    }
    return this.phase !== 'off';
  }

  leave(): void {
    const { me, you, pair } = this.cast;
    this.mine.stop();
    this.theirs.stop();
    me.hold(null);
    you.hold(null);
    you.stance = 'stand';
    pair.clasp = false;
    pair.recall();
    this.phase = 'off';
  }

  reset(): void {
    this.leave();
    this.balls.clear();
    this.ready = true;
  }

  private *opening(): Scenario {
    const { me, you, pair } = this.cast;
    yield () => pair.arrived;
    you.facing = side(you.x, me.x);
    this.phase = 'play';
    yield 0.5;
    yield* this.toss(you, me, false);
    for (;;) {
      // Slower, and slower still, when the visitor would rather just stand there.
      yield this.quiet < 6 ? 1.9 + this.chance() * 1.6 : 6 + this.chance() * 4;
      if (!this.balls.inAir(you)) yield* this.toss(you, me, this.chance() < 0.25);
    }
  }

  private *reply(): Scenario {
    const { me, you } = this.cast;
    this.quiet = 0;
    yield* this.toss(me, you, this.chance() < 0.18);
  }

  private *toss(from: Actor, to: Actor, high: boolean): Scenario {
    const { me, you, sound } = this.cast;
    if (from === you) this.tossing = true;
    from.facing = side(from.x, to.x);
    yield from.play('scoop');
    from.hold('snowball');
    from.facing = side(from.x, to.x);
    const thrown = from.play('throw');
    yield RELEASE;
    from.hold(null);
    sound.play('throw');
    if (from === me) this.throws++;
    this.balls.toss(from, to, high, (hit) => this.landed(to, hit));
    if (high && to === you && !this.tossing) you.play('duck');
    yield thrown;
    if (from === you) this.tossing = false;
  }

  private landed(on: Actor, hit: boolean): void {
    const { me, you, sound } = this.cast;
    if (!hit) return;
    sound.play('hit');
    on.snow = Math.min(1, on.snow + 0.17);
    if (this.phase !== 'play') return;
    if (on === you) this.hits++;
    if (on === me && !this.mine.busy) me.play('laugh');
  }

  /** Wait for the last ball to land, then down they go. */
  private tryFlop(): void {
    const { me, you, sound } = this.cast;
    if (this.balls.inAir(me) || this.balls.inAir(you)) return;
    this.phase = 'flop';
    this.mine.stop();
    this.theirs.stop();
    me.hold(null);
    you.hold(null);
    you.stance = 'flop';
    sound.play('hit');
    this.balls.puff(you.x, GROUND - 6, 1.5);
  }

  private *helpUp(): Scenario {
    const { me, you, pair, sound } = this.cast;
    me.facing = side(me.x, you.x);
    pair.clasp = true;
    yield 0.55;
    you.stance = 'stand';
    you.facing = side(you.x, me.x);
    yield 0.7;
    pair.clasp = false;
    sound.play('pat');
    const dusting = you.play('pat');
    yield me.play('laugh');
    yield dusting;
    // Most of it brushes off.
    you.snow = Math.min(you.snow, 0.25);
    me.snow = Math.min(me.snow, 0.25);
    pair.recall();
    this.phase = 'off';
  }
}
