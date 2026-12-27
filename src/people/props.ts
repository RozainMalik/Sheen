import type { Item } from '../core/types';
import { curve, oval, pencil, wash } from '../paint/brush';
import { INK, darker, lighter, mix } from '../paint/palette';
import { scrap, type Scrap } from './sheet';

/** Bare hand below the wrist joint, closed softly. */
export function hand(skin: string, seed: number): Scrap {
  return scrap(-6, -4, 12, 16, seed, (c, r) => {
    wash(c, r, curve([[-2.2, -3], [2.2, -3], [3, 2], [2.6, 6.4], [0.4, 8], [-2.4, 6.6], [-3, 2]], true, 5), mix(skin, INK.rose, 0.14), { loose: 0.2, wet: 0.4, shade: 'left' });
    wash(c, r, curve([[2, 0.4], [4, 2], [4.2, 4.8], [2.8, 5.2], [1.6, 3]], true, 5), mix(skin, INK.rose, 0.18), { loose: 0.15, wet: 0.4 });
  });
}

/** Things are drawn around the point where fingers close on them. */
export function item(kind: Item, seed: number): Scrap {
  return scrap(-8, -14, 16, 24, seed, (c, r) => {
    if (kind === 'cup') {
      const clay = lighter(INK.plaster, 0.45);
      wash(c, r, curve([[-4.8, -4.6], [4.8, -4.6], [4.4, 0.6], [2.4, 4.2], [-2.4, 4.2], [-4.4, 0.6]], true, 4), clay, { loose: 0.15, wet: 0.5, shade: 'left' });
      wash(c, r, oval(0, -4.5, 4.4, 1.3, 12), mix(INK.ochre, INK.copper, 0.35), { loose: 0.1, wet: 0.4 });
      pencil(c, r, curve([[-4.4, -1.7], [0, -0.8], [4.4, -1.7]]), { colour: INK.denim, width: 0.8, alpha: 0.75, loose: 0.1, lift: 0 });
    } else if (kind === 'cone') {
      const paper = mix(INK.paper, INK.clay, 0.3);
      const nut = darker(mix(INK.walnutDark, INK.copper, 0.35), 0.1);
      for (const [x, y] of [[-2.6, -7.4], [2.4, -7.6], [0, -9.2]]) {
        wash(c, r, oval(x, y, 2.2, 1.9, 10), nut, { loose: 0.2, wet: 0.6 });
        pencil(c, r, curve([[x - 1, y - 0.4], [x + 0.8, y - 0.7]]), { colour: INK.clay, width: 0.6, alpha: 0.8, loose: 0.1, lift: 0 });
      }
      wash(c, r, [[-5, -7], [5, -7.6], [0.6, 8.4], [-0.8, 8.4]], paper, { loose: 0.2, wet: 0.5, shade: 'left' });
      pencil(c, r, [[2.6, -7], [-0.2, 7.6]], { width: 0.6, alpha: 0.45, loose: 0.1 });
      for (const y of [-4, -2, 0]) pencil(c, r, [[-3.2 - y * 0.2, y], [1.6 - y * 0.1, y - 0.2]], { width: 0.45, alpha: 0.35, loose: 0.1, lift: 0.3 });
    } else {
      wash(c, r, oval(0, 0, 4.6, 4.4, 14), INK.snow, { loose: 0.45, wet: 0.5, shade: 'left' });
      pencil(c, r, curve([[-3.4, 2], [-1, 3.8], [2, 3.4]]), { colour: INK.snowDeep, width: 0.8, alpha: 0.6, loose: 0.2 });
    }
  });
}

export function steam(seed: number): Scrap {
  return scrap(-5, -14, 10, 16, seed, (c, r) => {
    pencil(c, r, curve([[0, 0], [-1.4, -3.4], [1.2, -7], [-0.4, -11]]), { colour: INK.paper, width: 1.9, alpha: 0.7, loose: 0.2, lift: 0 });
  });
}

export function shadow(seed: number): Scrap {
  return scrap(-26, -6, 52, 12, seed, (c, r) => {
    wash(c, r, oval(0, 0, 20, 3), INK.snowDeep, { loose: 0.6, wet: 0.3, body: 0.55, noEdge: true });
  });
}
