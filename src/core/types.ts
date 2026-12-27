/** The shared rules every part of the game follows. Units are "world units"; y grows downward. */
import type { Container } from 'pixi.js';

/** Feet stand on GROUND. A person is about 122 units tall. */
export const GROUND = 590;

/** Where things are along the lane, left to right. */
export const PLACE = {
  start: 300,
  kahwa: 1000,
  chestnut: 1640,
  shawl: 2280,
  /** Open snowy square: no houses at street level between these. */
  squareFrom: 2760,
  squareTo: 4380,
  snowman: 3180,
  fight: 3860,
  homeDoor: 4860,
  end: 5000,
} as const;

/** How much of each sky is showing. Always sums to 1 and changes smoothly. */
export interface Light { day: number; dusk: number; night: number }
export type Sky = keyof Light;

export interface Frame {
  /** Seconds since last frame (at most 0.05) and since the start. */
  dt: number;
  t: number;
  /** World x of the left edge of the view, and visible width. */
  camX: number;
  viewW: number;
  /** World y of the top and bottom edges. top is well below 0 on tall phones. */
  top: number;
  bottom: number;
  light: Light;
  /** The visitor asked for less motion. */
  calm: boolean;
}

export type Pt = [number, number];

/** Indexes into the lists exported by people/looks.ts. */
export interface Look { hair: number; coat: number; scarf: number }

export type Item = 'cup' | 'cone' | 'snowball';
export type Stance = 'stand' | 'push' | 'kneel' | 'flop';
export type Gesture = 'take' | 'sip' | 'eat' | 'give' | 'scoop' | 'throw' | 'pat' | 'laugh' | 'duck';

/** One of the two people. `view` is placed in world space by the actor itself. */
export interface Actor {
  readonly view: Container;
  x: number;
  facing: 1 | -1;
  stance: Stance;
  /** 0 to 1: how much snow has settled on hair and shoulders. */
  snow: number;
  wear(look: Look): void;
  /** Move by dx units. The stride advances with distance, so feet never slide and a still person never walks. */
  walk(dx: number, keepFacing?: boolean): void;
  /** Play a short gesture once; resolves when it ends. A new one replaces the old. */
  play(g: Gesture): Promise<void>;
  hold(item: Item | null): void;
  /** Drape a shawl of this colour, or take it off. */
  shawl(colour: string | null): void;
  /** Stretch the nearer hand toward a world point (for holding hands); null lets go. */
  reach(p: Pt | null): void;
  /** World position of the leading hand. */
  hand(): Pt;
  update(f: Frame): void;
}

export interface Stall {
  readonly x: number;
  /** World space, drawn behind the two people. */
  readonly view: Container;
  /** World space, drawn above the evening tint: lamps, embers. */
  readonly glow: Container;
  /** Short invitation, e.g. "have some kahwa". */
  readonly prompt: string;
  /** The vendor prepares and holds the thing out; resolves when it can be taken. */
  serve(): Promise<void>;
  update(f: Frame): void;
}
export interface Stalls { kahwa: Stall; chestnut: Stall; shawl: Stall & { nextColour(): string } }

/** The cat asleep on the woodpile. */
export interface Cat {
  readonly x: number;
  /** World point where a hand lands on its back. */
  readonly back: Pt;
  /** It wakes a little while a hand is on it, and dozes off again after. */
  pet(on: boolean): void;
}

export interface Street {
  readonly cat: Cat;
  /** Screen space (x from 0 to viewW, y in world units): sky, mountains, far roofs. Applies its own parallax from camX. */
  readonly behind: Container;
  /** World space: houses, lane, square, trees, lamps, home. */
  readonly lane: Container;
  /** Screen space, in front of people: a snow bank edge, a bare branch or two. */
  readonly front: Container;
  /** World space, above the evening tint: lit windows and lamps. */
  readonly glow: Container;
  /** The couple has gone in: their window warms up and two silhouettes appear. */
  arriveHome(): Promise<void>;
  /** Back to the start of the evening. */
  reset(): void;
  /** Home door leaf: 0 shut, 1 open. */
  door(open: number): void;
  update(f: Frame): void;
}

export interface Input {
  /** -1 left, 0 still, 1 right. Nothing walks unless this is non-zero. */
  walk: number;
  /** True for exactly one frame after a tap, Space, Enter or E. */
  act: boolean;
}

export type SoundName = 'step' | 'pour' | 'crackle' | 'cloth' | 'pat' | 'throw' | 'hit' | 'door' | 'purr' | 'pluck';
export interface Sound {
  readonly on: boolean;
  toggle(): void;
  play(n: SoundName): void;
  update(f: Frame): void;
}

export interface Ui {
  /** Show one small handwritten line near the bottom, or nothing. Safe to call every frame. */
  hint(text: string | null): void;
  /** The quiet end screen: a small "walk again" button. */
  ending(onAgain: () => void): void;
}

export interface Story {
  /** World space, behind the people: footprints, snowman, the ball being rolled. */
  readonly view: Container;
  /** World space, in front of the people: flying snowballs and their puffs. */
  readonly over: Container;
  /** What the camera should look at (world x). */
  readonly focus: number;
  begin(): void;
  update(f: Frame, input: Input): void;
}
