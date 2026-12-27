import { INK, darker, lighter, mix } from '../paint/palette';

/** Choices on the opening page. swatch is shown on the button. */
export interface Choice { name: string; swatch: string }

export type HairStyle = 'loose' | 'bun' | 'plait' | 'short' | 'curls';
export interface HairChoice extends Choice { style: HairStyle }
export const HAIR: HairChoice[] = [
  { name: 'long and loose', swatch: INK.hair, style: 'loose' },
  { name: 'low bun', swatch: darker(INK.hair, 0.3), style: 'bun' },
  { name: 'short', swatch: mix(INK.hair, INK.walnutDark, 0.35), style: 'short' },
  { name: 'plait', swatch: mix(INK.hair, INK.copper, 0.3), style: 'plait' },
  { name: 'short curls', swatch: mix(INK.hair, INK.walnutDark, 0.7), style: 'curls' },
];

export type Cut = 'pheran' | 'long' | 'duffel' | 'quilted';
export interface CoatChoice extends Choice { cut: Cut; trim: string; trousers: string }
export const COATS: CoatChoice[] = [
  { name: 'madder pheran', swatch: mix(INK.rose, INK.brick, 0.45), cut: 'pheran', trim: lighter(INK.ochre, 0.45), trousers: mix(INK.walnutDark, INK.slate, 0.3) },
  { name: 'pine pheran', swatch: mix(INK.pine, INK.sage, 0.35), cut: 'pheran', trim: lighter(INK.plaster, 0.3), trousers: mix(INK.walnutDark, INK.plum, 0.4) },
  { name: 'long wool coat', swatch: mix(INK.denim, INK.tin, 0.4), cut: 'long', trim: darker(INK.denim, 0.45), trousers: mix(INK.walnutDark, INK.slate, 0.15) },
  { name: 'duffel coat', swatch: mix(INK.ochre, INK.walnut, 0.45), cut: 'duffel', trim: INK.walnutDark, trousers: mix(INK.walnutDark, INK.denim, 0.45) },
  { name: 'quilted jacket', swatch: darker(INK.plum, 0.1), cut: 'quilted', trim: darker(INK.plum, 0.4), trousers: mix(INK.walnutDark, INK.slate, 0.45) },
];

export type Weave = 'fringe' | 'rib' | 'check' | 'plain' | 'stripe';
export interface ScarfChoice extends Choice { weave: Weave; thread: string }
export const SCARVES: ScarfChoice[] = [
  { name: 'oatmeal', swatch: lighter(INK.plaster, 0.25), weave: 'fringe', thread: INK.walnut },
  { name: 'saffron', swatch: mix(INK.ochre, INK.plaster, 0.2), weave: 'rib', thread: INK.walnut },
  { name: 'sage check', swatch: lighter(INK.sage, 0.25), weave: 'check', thread: darker(INK.pine, 0.2) },
  { name: 'old rose', swatch: darker(INK.rose, 0.2), weave: 'plain', thread: INK.walnutDark },
  { name: 'slate stripe', swatch: darker(INK.slate, 0.15), weave: 'stripe', thread: lighter(INK.plaster, 0.4) },
];
