import type { Actor, Input, Sound } from '../core/types';
import type { Pair } from './pair';

/** What every scene is given to work with. */
export interface Cast { me: Actor; you: Actor; pair: Pair; sound: Sound }

/** One part of the evening. The story runs a single scene at a time. */
export interface Scene {
  /** Short invitation to show just now. */
  readonly hint: string | null;
  /** False once it is over; the story then goes back to strolling. */
  update(dt: number, input: Input): boolean;
  /** Drop everything at once, leaving both people free. */
  leave(): void;
}
