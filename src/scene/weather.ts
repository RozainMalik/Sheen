import { Container, Sprite } from 'pixi.js';
import type { Frame } from '../core/types';
import { oval, paint, rng, wash } from '../paint/brush';
import { INK, lighter } from '../paint/palette';

/** Far to near. `shift` is how much of the camera's movement a layer feels. */
const LAYERS = [
  { size: [2.2, 3.2], fall: [25, 34], alpha: [0.6, 0.8], sway: [5, 10], shift: 0.35 },
  { size: [3.2, 4.8], fall: [34, 46], alpha: [0.75, 0.9], sway: [8, 16], shift: 0.7 },
  { size: [4.8, 7], fall: [46, 60], alpha: [0.8, 0.95], sway: [12, 24], shift: 1.15 },
] as const;
/** Fewer flakes up close. */
const ORDER = [0, 1, 0, 2, 1, 0, 1];
const MOST = 260;
const FEWEST = 130;
const AREA_EACH = 4300;
/** Flakes leave and return this far outside the picture. */
const MARGIN = 30;
const SIZE = 10;

interface Flake { s: Sprite; u: number; v: number; fall: number; shift: number; sway: number; pace: number; phase: number }

const wrap = (n: number) => n - Math.floor(n);

export function createWeather(): { view: Container; update(f: Frame): void } {
  const view = new Container();
  const r = rng(41);
  const between = ([a, b]: readonly [number, number]) => a + (b - a) * r();
  // Lopsided dabs, softer toward the rim.
  const dabs = [3, 8, 14].map((seed) => paint(SIZE, SIZE, seed, (c, q) => {
    for (const k of [4.4, 3.5, 2.6]) {
      wash(c, q, oval(5 + (q() - 0.5) * 0.7, 5 + (q() - 0.5) * 0.7, k, k * (0.82 + q() * 0.16), 9), lighter(INK.snow, 0.7), { loose: 0.7, wet: 0.1, body: 0.62, noEdge: true });
    }
  }));

  const flakes = Array.from({ length: MOST }, (_, i): Flake => {
    const layer = LAYERS[ORDER[i % ORDER.length]];
    const s = new Sprite(dabs[i % dabs.length]);
    s.anchor.set(0.5);
    // The dab fills 0.88 of its texture, whatever resolution that was painted at.
    s.scale.set(between(layer.size) / (s.texture.width * 0.88));
    s.rotation = r() * 6.3;
    s.alpha = between(layer.alpha);
    s.visible = false;
    view.addChild(s);
    return { s, u: r(), v: r(), fall: between(layer.fall), shift: layer.shift, sway: between(layer.sway), pace: 0.35 + r() * 0.5, phase: r() * 6.3 };
  });

  let cam: number | null = null;
  return {
    view,
    update(f) {
      const w = f.viewW + MARGIN * 2;
      const h = f.bottom - f.top + MARGIN * 2;
      const moved = f.camX - (cam ?? f.camX);
      cam = f.camX;
      const full = Math.max(FEWEST, Math.min(MOST, (f.viewW * (f.bottom - f.top)) / AREA_EACH));
      const count = Math.round(f.calm ? full / 3 : full);
      const pace = f.calm ? 0.35 : 1;
      // The flakes sit above the evening tint, so they are quietened here instead.
      view.alpha = 1 - 0.25 * f.light.night - 0.08 * f.light.dusk;
      flakes.forEach((k, i) => {
        k.s.visible = i < count;
        // Positions are fractions of the picture, so a resize spreads them evenly.
        k.phase += k.pace * pace * f.dt;
        k.u = wrap(k.u - (moved * k.shift + 4 * pace * f.dt) / w);
        k.v = wrap(k.v + (k.fall * pace * f.dt) / h);
        const sway = Math.sin(k.phase) * k.sway * (f.calm ? 0.3 : 1);
        k.s.position.set(k.u * w - MARGIN + sway, f.top - MARGIN + k.v * h);
      });
    },
  };
}
