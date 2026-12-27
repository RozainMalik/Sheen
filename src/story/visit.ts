/** Stopping at a stall: something is made, handed over, and shared for a while. */
import type { Input, Stall, Stalls } from '../core/types';
import { side } from './pair';
import { Script, type Scenario } from './script';
import type { Cast, Scene } from './scene';

export const NEAR_STALL = 90;
/** A step or two past the prompt distance, so nobody loses their cup by shuffling. */
const AWAY = 125;

export class Visit implements Scene {
  readonly hint = null;
  private readonly script = new Script();
  private stall: Stall | null = null;
  /** Vendors still busy with an earlier order; asking again joins that one. */
  private readonly serving = new Map<Stall, Promise<void>>();

  constructor(private readonly cast: Cast, private readonly stalls: Stalls) {}

  begin(stall: Stall): void {
    this.stall = stall;
    const { kahwa, chestnut } = this.stalls;
    this.script.run(stall === kahwa ? this.kahwa() : stall === chestnut ? this.chestnuts() : this.shawl());
  }

  update(dt: number, input: Input): boolean {
    const { me, pair } = this.cast;
    pair.hands = false;
    pair.steer(input.walk, dt);
    this.script.update(dt);
    if (this.stall && Math.abs(me.x - this.stall.x) > AWAY) this.leave();
    return this.script.busy;
  }

  leave(): void {
    this.script.stop();
    this.cast.me.hold(null);
    this.cast.you.hold(null);
    this.stall = null;
  }

  private serve(stall: Stall): Promise<void> {
    let p = this.serving.get(stall);
    if (!p) {
      const clear = () => { this.serving.delete(stall); };
      p = stall.serve().then(clear, clear);
      this.serving.set(stall, p);
    }
    return p;
  }

  private lookAt(x: number): void {
    const { me, you, pair } = this.cast;
    if (pair.me.v === 0) me.facing = side(me.x, x);
    if (pair.you.v === 0) you.facing = side(you.x, x);
  }

  private *kahwa(): Scenario {
    const { me, you, sound } = this.cast;
    const { kahwa } = this.stalls;
    this.lookAt(kahwa.x);
    sound.play('pour');
    yield this.serve(kahwa);
    const taking = me.play('take');
    yield 0.35;
    me.hold('cup');
    yield taking;
    const theirs = you.play('take');
    yield 0.35;
    you.hold('cup');
    yield theirs;
    yield 0.7;
    for (let i = 0; i < 2; i++) {
      this.lookAtEachOther();
      const sip = me.play('sip');
      yield 0.8;
      yield you.play('sip');
      yield sip;
      yield 2.2;
    }
    me.hold(null);
    yield 0.3;
    you.hold(null);
  }

  private *chestnuts(): Scenario {
    const { me, you, sound } = this.cast;
    const { chestnut } = this.stalls;
    this.lookAt(chestnut.x);
    sound.play('crackle');
    yield this.serve(chestnut);
    const taking = me.play('take');
    yield 0.35;
    me.hold('cone');
    yield taking;
    yield 0.4;
    for (let i = 0; i < 2; i++) {
      this.lookAtEachOther();
      const giving = me.play('give');
      yield 0.45;
      yield you.play('eat');
      yield giving;
      yield 0.7;
      yield me.play('eat');
      yield 1.1;
    }
    me.hold(null);
  }

  private *shawl(): Scenario {
    const { me, you, sound } = this.cast;
    const { shawl } = this.stalls;
    this.lookAt(shawl.x);
    yield this.serve(shawl);
    const colour = shawl.nextColour();
    yield me.play('take');
    this.lookAtEachOther();
    const giving = me.play('give');
    yield 0.4;
    sound.play('cloth');
    you.shawl(colour);
    yield giving;
    yield 0.3;
    yield you.play('pat');
  }

  private lookAtEachOther(): void {
    const { me, you, pair } = this.cast;
    if (pair.me.v !== 0 || pair.you.v !== 0) return;
    me.facing = side(me.x, you.x);
    you.facing = side(you.x, me.x);
  }
}
