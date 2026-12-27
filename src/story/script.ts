/**
 * Little scripts for people to follow. A scene is written as a generator that yields what it
 * is waiting for, and is moved along by the story's own clock. Dropping a script is always
 * safe: nothing it was waiting for can wake it again.
 */

/** Seconds, a promise, or a function called every frame until it returns true. */
export type Step = number | Promise<unknown> | ((dt: number) => boolean);
export type Scenario = Generator<Step, void, void>;

/** Longest we wait for somebody else's promise, in seconds. */
const PATIENCE = 12;

export class Script {
  private scenario: Scenario | null = null;
  private ready: (dt: number) => boolean = () => true;

  get busy(): boolean { return this.scenario !== null; }

  run(s: Scenario): void {
    this.scenario = s;
    this.ready = () => true;
  }

  stop(): void { this.scenario = null; }

  update(dt: number): void {
    const s = this.scenario;
    if (!s || !this.ready(dt)) return;
    const next = s.next();
    // The step itself may have stopped or replaced this script.
    if (this.scenario !== s) return;
    if (next.done) this.scenario = null;
    else this.ready = waiter(next.value);
  }
}

function waiter(step: Step): (dt: number) => boolean {
  if (typeof step === 'function') return step;
  let left = typeof step === 'number' ? step : PATIENCE;
  if (typeof step !== 'number') {
    const done = () => { left = 0; };
    step.then(done, done);
  }
  return (dt) => (left -= dt) <= 0;
}

export const ease = (t: number): number => t * t * (3 - 2 * t);

/** A step that runs `draw` with an eased 0 to 1 over the given time. */
export function over(seconds: number, draw: (k: number) => void): Step {
  let t = 0;
  return (dt) => {
    t = Math.min(1, t + dt / seconds);
    draw(ease(t));
    return t === 1;
  };
}
