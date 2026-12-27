import type { Texture } from 'pixi.js';
import { curve, oval, paint, pencil, rect, snowCap, wash, type Pt } from '../paint/brush';
import { INK, darker, lighter, mix } from '../paint/palette';

/** The few things left out in the lane. Each stands on the bottom edge of its picture. */

export const firewood = (): Texture => paint(150, 86, 81, (c, r) => {
  for (const x of [8, 140]) wash(c, r, [[x - 3, 16], [x + 3, 15], [x + 3.4, 85], [x - 3.4, 85]], INK.walnutDark, { loose: 0.7 });
  let y = 76;
  for (let row = 0; row < 5; row++) {
    for (let x = 18 + (row % 2) * 6; x < 134; ) {
      const s = 6 + r() * 2.6;
      const cut = mix(INK.clay, INK.ochre, r() * 0.5);
      wash(c, r, r() < 0.4 ? [[x - s, y + s * 0.8], [x + s, y + s * 0.7], [x + s * 0.2, y - s]] : oval(x, y, s, s * 0.92, 11), r() < 0.25 ? darker(cut, 0.18) : cut, { loose: 0.9, wet: 0.8 });
      pencil(c, r, oval(x + 0.6, y, s * 0.42, s * 0.36, 8), { alpha: 0.32, width: 0.9, closed: true, lift: 0.25, loose: 0.3 });
      x += s * 2 + 0.6;
    }
    y -= 13;
  }
  snowCap(c, r, 4, 17, 146, 16, 13);
});

/** A small wooden sledge stood on end against the wall. */
export const sledge = (): Texture => paint(64, 122, 83, (c, r) => {
  const wood = lighter(INK.walnut, 0.12);
  for (const x of [14, 42]) wash(c, r, curve([[x, 120], [x - 1, 60], [x, 22], [x + 5, 6], [x + 12, 4], [x + 11, 9], [x + 6, 13], [x + 5, 30], [x + 5, 120]]), darker(wood, 0.16), { loose: 0.6 });
  for (const y of [28, 45, 62, 79, 96]) {
    wash(c, r, [[8, y + r() * 2], [54, y - 1 + r() * 2], [54, y + 10], [8, y + 11]], wood, { loose: 0.7, shade: 'left' });
    pencil(c, r, [[12, y + 6], [50, y + 5]], { alpha: 0.25, width: 0.9, lift: 0.3 });
  }
  pencil(c, r, curve([[20, 10], [30, 25], [36, 40], [48, 9]]), { alpha: 0.65, width: 1.6, colour: INK.walnutDark, lift: 0.02 });
  snowCap(c, r, 10, 28, 53, 27, 5);
});

/** A shovel left standing in the snow it was moving. */
export const shovel = (): Texture => paint(66, 132, 84, (c, r) => {
  wash(c, r, [[43, 6], [47, 6.6], [32, 100], [27.6, 99]], lighter(INK.walnut, 0.15), { loose: 0.5 });
  wash(c, r, [[36, 3], [54, 6], [53, 10.5], [35, 7.5]], INK.walnut, { loose: 0.5 });
  wash(c, r, [[17, 92], [42, 96], [38, 130], [12, 130]], INK.tin, { loose: 0.8, shade: 'left' });
  wash(c, r, curve([[2, 131], [10, 118], [24, 112], [40, 116], [56, 122], [64, 131]]), INK.snow, { loose: 0.8, wet: 0.4, noEdge: true, shade: 'left' });
  pencil(c, r, curve([[2, 131], [10, 118], [24, 112], [40, 116], [56, 122]]), { alpha: 0.28, lift: 0.3 });
});

/** A crooked old lamp post with a tin shade. The lamp hangs at LAMP from the top left. */
export const LAMP: Pt = [70, 49];
export const lampPost = (): Texture => paint(100, 262, 85, (c, r) => {
  const wood = mix(INK.walnutDark, INK.slate, 0.25);
  wash(c, r, curve([[24, 262], [25, 170], [22, 80], [24, 6], [30, 6], [30.5, 90], [32.5, 180], [34, 262]]), wood, { loose: 0.9, shade: 'left' });
  pencil(c, r, [[28, 250], [29, 150], [26, 60]], { alpha: 0.3, width: 1, lift: 0.4 });
  pencil(c, r, curve([[27, 34], [44, 23], [62, 24], [70, 33]]), { width: 2.4, alpha: 0.85, colour: INK.line, lift: 0, loose: 0.4 });
  pencil(c, r, [[29, 56], [48, 25]], { width: 1.6, alpha: 0.7, lift: 0, loose: 0.4 });
  wash(c, r, oval(LAMP[0], LAMP[1] - 1, 5, 7, 12), mix(INK.plaster, INK.lamp, 0.4), { loose: 0.3, wet: 0.5 });
  wash(c, r, curve([[54, 47], [60, 38], [67, 33], [73, 33], [80, 38], [86, 46]]), INK.slate, { loose: 0.5, shade: 'left' });
  snowCap(c, r, 58, 38, 82, 38, 6);
  snowCap(c, r, 20, 7, 34, 7, 6);
  for (const y of [14, 20]) wash(c, r, rect(17, y, 7, 3.6), INK.plaster, { loose: 0.3, wet: 0.3 });
});

export const pigeon = (): Texture => paint(34, 27, 86, (c, r) => {
  const grey = mix(INK.slate, INK.hill, 0.25);
  wash(c, r, curve([[2, 20], [9, 14], [15, 9], [22, 6], [25, 2.5], [29.5, 3], [31, 7], [29, 13], [26, 20], [19, 24], [12, 22]], true), grey, { loose: 0.4, shade: 'left', wet: 0.6 });
  wash(c, r, curve([[3, 20], [11, 14], [20, 13], [21, 18], [13, 21]], true), darker(grey, 0.2), { loose: 0.4, wet: 0.5 });
  wash(c, r, curve([[24, 9], [30, 8], [29, 13], [24, 13]], true), mix(INK.plum, INK.sage, 0.3), { loose: 0.3, body: 0.6, noEdge: true });
  pencil(c, r, [[30.5, 5], [33.4, 6.4]], { width: 1.5, alpha: 0.8, lift: 0, loose: 0.1 });
  wash(c, r, oval(28, 5.2, 0.9, 0.9, 6), INK.line, { loose: 0.1, wet: 0, noEdge: true });
  for (const x of [18, 21]) pencil(c, r, [[x, 23], [x, 27]], { colour: INK.rose, width: 1.2, alpha: 0.9, lift: 0, loose: 0.1 });
});

/** A length of the low stone wall round the square. */
export const stoneWall = (w: number, seed: number): Texture => paint(w, 74, seed, (c, r) => {
  const stone = mix(INK.slate, INK.clay, 0.42);
  wash(c, r, rect(4, 18, w - 8, 60), darker(stone, 0.1), { loose: 1.6, shade: 'bottom' });
  let y = 20;
  for (let row = 0; row < 4; row++) {
    for (let x = 6 - r() * 14; x < w - 12; ) {
      const l = 20 + r() * 26;
      const x0 = Math.max(6, x);
      const x1 = Math.min(w - 6, x + l);
      const t = r() < 0.4 ? mix(stone, INK.plaster, 0.3) : r() < 0.5 ? lighter(stone, 0.14) : stone;
      if (x1 - x0 > 8) wash(c, r, curve([[x0 + 1, y + 3], [(x0 + x1) / 2, y + r() * 2], [x1 - 2, y + 2.5], [x1 - 1, y + 11], [(x0 + x1) / 2, y + 13], [x0 + 2, y + 11]], true, 3), t, { loose: 0.8, wet: 0.8, body: 0.85 });
      x += l + 1;
    }
    y += 14;
  }
  snowCap(c, r, -2, 21, w + 2, 20, 15);
}, 1.4);
