import type { Sky } from '../core/types';
import { INK, darker, lighter, mix } from '../paint/palette';

/** Hand-placed 32 by 32 drawings: a dab of pigment that misses its pencil line a little. */
const svg = (body: string) => `<svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true" focusable="false">${body}</svg>`;
const dab = (d: string, fill: string, o = 1) => `<path d="${d}" fill="${fill}" opacity="${o}"/>`;
const line = (d: string, w = 1.3, o = 0.85) => `<path d="${d}" fill="none" stroke="${INK.line}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`;

export const SKY_ICON: Record<Sky, string> = {
  day: svg(
    dab('M16.4 9.8c3.7-.2 6.1 2.6 6 6.2-.1 3.6-2.8 6.3-6.5 6.1-3.5-.2-5.9-2.8-5.8-6.3.2-3.4 2.8-5.8 6.3-6Z', INK.ochre) +
    line('M12.2 11.4c3.4-3 9.3-1.6 10.2 3.5.7 4-2.6 7.4-6.6 7.3-3.6-.1-6-2.7-6-6') +
    line('M16.2 3.4l-.2 2.8M25.4 7.4l-1.9 1.7M28.6 16.3l-2.6-.2M25 25.2l-1.6-1.8M15.8 28.7l.1-2.6M7 24.8l1.9-1.6M3.5 15.6l2.7.2M7.2 6.9l1.7 1.9', 1.3, 0.7),
  ),
  dusk: svg(
    dab('M8.6 20.8c-.3-4.6 2.8-8.2 7.2-8.3 4.6-.1 7.8 3.4 7.6 8.2-4.8.6-10 .6-14.8.1Z', INK.rose) +
    dab('M2.8 21.4c4.2-1.5 7.7-.2 11.4.3 5 .7 9.5-1.9 15.1-.4l-.4 5.4c-8.5.9-17.3.8-25.8.2Z', mix(INK.slate, INK.paper, 0.35)) +
    line('M8.3 19.6c0-4.2 3.3-7.3 7.5-7.3 4.3 0 7.5 3 7.7 7.3') +
    line('M2.7 21.5c4.2-1.6 7.9-.3 11.5.2 5 .7 9.7-1.8 15-.4') +
    line('M8 26.4c3.2-.5 5.3-.4 8 0M19.5 25.5c2-.4 3.8-.4 5.6-.1', 1.1, 0.5),
  ),
  night: svg(
    dab('M19.6 5.6c-7.3-.9-12.8 3.9-12.8 10.7 0 6.5 5.2 11 11.6 10.2 2.6-.3 4.6-1.5 6.2-3.3-7.6.7-12.7-9.4-5-17.6Z', mix(INK.denim, INK.plum, 0.3)) +
    line('M19.2 5.2C12 4.5 6.4 9.6 6.5 16.3c.1 6.2 5.2 10.7 11.5 10 2.9-.3 5-1.5 6.5-3.5-8.2.3-11.7-9.9-5.3-17.6Z') +
    line('M25.3 8.2l.1 3.8M23.5 10.2l3.7-.2M22.6 15.7l0 .1M28 16.8l-.1.1', 1.6, 0.8),
  ),
};

const SPEAKER =
  dab('M5.5 12.8l4.9-.3 6.5-5.3.4 17.7-6.6-4.7-5.3.2Z', lighter(INK.slate, 0.2)) +
  line('M5.1 12.6c1.7.1 3.5 0 5.2-.3 2.1-1.6 4.2-3.4 6.5-5 .4 5.8.3 11.7.1 17.5-2.2-1.5-4.3-3.2-6.4-4.8-1.7.1-3.5.1-5.3-.1-.2-2.4-.2-4.9-.1-7.3Z');
export const SOUND_ON = svg(SPEAKER + line('M20.6 12.6c1.9 2 1.9 4.9.1 7M23.8 9.6c3.5 3.7 3.5 9.2.2 13'));
export const SOUND_OFF = svg(SPEAKER + line('M21.3 13.2c1.9 2 3.7 3.9 5.7 5.7M26.9 13c-1.8 2-3.7 4-5.5 6.1'));

/** A quick loop of pencil that does not quite close: marks what is chosen. */
export const RING = `<svg class="ring" viewBox="0 0 44 44" aria-hidden="true" focusable="false"><path d="M12.6 9.4C18.4 4.2 29.8 3.7 35.4 10.2c6.1 7.2 4.4 18.9-3.5 24.2-8 5.3-20.3 3.3-25-4.5C2.3 22.2 5.6 11.9 13.3 7.3c3-1.8 6.3-2.5 9.9-2.7" fill="none" stroke="${darker(INK.line, 0.2)}" stroke-width="1.7" stroke-linecap="round"/></svg>`;
