import type { Ctx, Pt, Rng } from '../paint/brush';
import { curve, oval, pencil, wash } from '../paint/brush';
import { INK, darker, lighter, mix } from '../paint/palette';
import type { HairChoice, HairStyle } from './looks';
import { melt, scrap, type Scrap } from './sheet';

/** Everything here is drawn around the middle of the skull; the neck joint is at NECK. */
export const NECK: Pt = [-1.5, 10];

const FACE: Pt[] = [
  [-1, -12], [-8, -8.5], [-9.6, -1], [-6.6, 6.5], [-0.5, 10.6], [4.2, 11], [8, 7.4], [9.6, 2.6], [9.3, -1.6], [9.4, -6], [6, -10.6],
];

export function face(skin: string, style: HairStyle, seed: number): Scrap {
  return scrap(-14, -16, 28, 34, seed, (c, r) => {
    wash(c, r, [[-6, 4], [3, 6], [3.5, 16], [-6, 16]], darker(skin, 0.18), { loose: 0.4, wet: 0.4, noEdge: true });
    wash(c, r, curve(FACE, true), skin, { loose: 0.3, wet: 0.4, shade: 'left' });
    // Cold cheeks and nose, rubbed in while the paper was damp.
    const flush = (x: number, y: number, q: number, k: number) => {
      const g = c.createRadialGradient(x, y, 0, x, y, q);
      const tone = mix(INK.rose, '#b8605c', 0.3);
      g.addColorStop(0, tone + Math.round(k * 255).toString(16).padStart(2, '0'));
      g.addColorStop(1, tone + '00');
      c.fillStyle = g;
      c.fillRect(x - q, y - q, q * 2, q * 2);
    };
    c.save();
    c.globalCompositeOperation = 'source-atop';
    flush(0.2, 3.8, 4.2, 0.6);
    flush(8.6, 3.6, 2.6, 0.45);
    flush(5.2, 1.8, 1.8, 0.45);
    c.restore();
    pencil(c, r, curve([[5, 0.2], [5.9, 1.9], [4.8, 2.4]]), { width: 0.6, alpha: 0.6, loose: 0.1, lift: 0, colour: darker(skin, 0.6) });
    pencil(c, r, curve([[-0.4, -4.1], [1.3, -4.8], [3, -4.4]]), { width: 0.6, alpha: 0.5, loose: 0.15, lift: 0 });
    pencil(c, r, curve([[6.4, -4.6], [8, -4.7]]), { width: 0.55, alpha: 0.45, loose: 0.1, lift: 0 });
    if (style !== 'loose' && style !== 'curls') {
      wash(c, r, oval(-5.4, 0.8, 1.9, 2.7, 10), mix(skin, INK.rose, 0.35), { loose: 0.2, wet: 0.4 });
      pencil(c, r, curve([[-5.9, -0.6], [-4.7, 0.4], [-5.5, 1.9]]), { width: 0.5, alpha: 0.4, loose: 0.1, lift: 0 });
    }
  });
}

export function eyes(open: boolean, seed: number): Scrap {
  return scrap(-2, -6, 14, 12, seed, (c, r) => {
    if (open) {
      wash(c, r, oval(1.6, -1, 0.85, 1.15, 9), INK.line, { loose: 0.1, wet: 0.2 });
      wash(c, r, oval(7.1, -1.1, 0.7, 1.05, 9), INK.line, { loose: 0.1, wet: 0.2 });
    } else {
      pencil(c, r, curve([[0, -0.6], [1.6, -1.2], [3.1, -0.5]]), { width: 0.85, alpha: 0.85, loose: 0.1, lift: 0 });
      pencil(c, r, curve([[6.2, -0.8], [7.2, -1.2], [8.2, -0.7]]), { width: 0.8, alpha: 0.8, loose: 0.1, lift: 0 });
    }
  });
}

export function smile(seed: number): Scrap {
  return scrap(0, 1, 12, 10, seed, (c, r) => {
    wash(c, r, curve([[3.4, 5.2], [5.6, 5.7], [7.6, 5], [6.9, 7.2], [5.2, 7.8], [3.9, 6.8]], true), mix(INK.rose, INK.walnutDark, 0.5), { loose: 0.1, wet: 0.3 });
  });
}

/** Fine strands following the wash. */
function strands(c: Ctx, r: Rng, lines: Pt[][], colour: string): void {
  for (const l of lines) pencil(c, r, curve(l), { colour, width: 0.8, alpha: 0.36, loose: 0.3, lift: 0.15 });
}

const CROWN: Record<HairStyle, Pt[]> = {
  loose: [
    [8.6, -5.4], [9.2, -9.6], [5.4, -13.6], [-1, -15], [-8, -12.6], [-12, -6], [-12.4, 2], [-11.6, 11], [-6.5, 12.5],
    [-3.6, 8], [-3.4, 1], [-1.6, -4], [3, -7.6], [5.4, -9.4], [7.2, -7.4],
  ],
  bun: [
    [9, -4.6], [9, -9.8], [5, -13.4], [-1, -14.4], [-7.8, -12], [-11.2, -5.6], [-11, 2], [-8.4, 6.4], [-6.6, 4.4], [-5.8, -1.6],
    [-3.2, -4.8], [1.6, -7.2], [5.6, -9.6], [7.4, -7.6],
  ],
  plait: [
    [8.8, -5], [9.2, -9.8], [5.2, -13.6], [-1, -14.8], [-8, -12.4], [-11.6, -5.8], [-11.4, 2], [-10, 8.6], [-6.8, 8.4], [-5.9, 3], [-5.4, -2],
    [-2, -5.6], [1.6, -9.6], [4.6, -9.2], [7.4, -7.6],
  ],
  short: [
    [9.6, -4], [10.6, -9], [7.4, -13.6], [1.6, -15.4], [-5.6, -14], [-10.6, -8.6], [-11.2, -1.6], [-8.6, 5], [-6.8, 3.6], [-6.4, -1.8], [-4.4, -1.4],
    [-3.4, -5.6], [0.6, -7.2], [4.8, -7], [7.6, -8.2],
  ],
  curls: [
    [9.4, -4.6], [11, -8.4], [8.6, -11.4], [7.4, -14.6], [3, -15.4], [-0.6, -17], [-5, -15.4], [-9, -14], [-11.2, -9.8], [-13.4, -6], [-12.4, -1.6],
    [-13, 2.6], [-9.6, 5.6], [-7.2, 7], [-4.6, 4.2], [-5.4, 0.6], [-3, -2.6], [-2.6, -6], [1.4, -6.4], [3.6, -8.8], [6.6, -6.4],
  ],
};

export function crown(h: HairChoice, seed: number): Scrap {
  const { swatch: tone, style } = h;
  const light = lighter(tone, 0.24);
  return scrap(-20, -21, 36, 40, seed, (c, r) => {
    if (style === 'bun') {
      wash(c, r, curve([[-9, 2], [-14.4, 0.6], [-17.2, 5], [-14.6, 10], [-9.4, 9.6], [-7.2, 5.6]], true), tone, { loose: 0.4, wet: 0.7, shade: 'left' });
      strands(c, r, [[[-9, 4], [-12.6, 2.4], [-15.4, 5.4], [-12.6, 8.4]], [[-9, 7], [-12, 6], [-11, 4.6]]], light);
    }
    wash(c, r, curve(CROWN[style], true, 4), tone, { loose: 0.35, wet: 0.7, shade: 'left' });
    if (style === 'loose') strands(c, r, [
      [[5.2, -11.6], [0, -10], [-5, -4], [-6, 6]], [[3.6, -12.8], [-4, -10.6], [-8.4, -3], [-8.8, 8]], [[0, -13.8], [-7, -10], [-10.6, -2]],
    ], light);
    else if (style === 'bun') strands(c, r, [[[5, -11.6], [-2, -8.6], [-8, 1]], [[2, -13], [-6, -9.6], [-9.8, 0]]], light);
    else if (style === 'plait') strands(c, r, [[[2, -12.6], [-4, -8], [-8, 2]], [[0, -13.4], [-8, -9], [-9.8, 3]], [[3, -12.2], [6.4, -11], [8.4, -8]]], light);
    else if (style === 'short') strands(c, r, [[[9, -8.6], [4, -11.6], [-3, -10]], [[6, -12.6], [-1, -13], [-7, -8.6]], [[-3, -9], [-7.6, -5], [-8.6, 1]]], light);
    else for (let i = 0; i < 9; i++) {
      const a = -0.35 - i * 0.36;
      const [x, y] = [-1.6 + Math.cos(a) * (8.4 - (i % 3)), -5.6 + Math.sin(a) * (7 - (i % 2) * 2)];
      pencil(c, r, curve([[x - 1.6, y + 0.6], [x - 0.8, y - 1.5], [x + 1.4, y - 0.8], [x + 0.8, y + 1.2]]), { colour: light, width: 0.75, alpha: 0.6, loose: 0.2, lift: 0.05 });
    }
  });
}

/** Hair that hangs over the scarf and swings: drawn around the nape. */
export function hanging(h: HairChoice, seed: number): Scrap | null {
  const { swatch: tone, style } = h;
  const light = lighter(tone, 0.24);
  if (style === 'loose') return scrap(-14, -8, 28, 52, seed, (c, r) => {
    wash(c, r, curve([[-1, -5], [3.6, -3.6], [4.8, 6], [3.8, 16], [4.2, 25], [1.4, 32], [-1.6, 30.6], [-4, 33], [-7, 28], [-7.2, 18], [-4.4, 9], [-2.6, 1]], true), tone, { loose: 0.5, wet: 0.7, shade: 'left' });
    strands(c, r, [[[1.6, -2], [1.8, 10], [1, 20], [1, 28]], [[-1, 2], [-2.6, 12], [-4.4, 22], [-4, 29]]], light);
    melt(c, -5, 5);
  });
  if (style === 'plait') return scrap(-10, -6, 20, 58, seed, (c, r) => {
    let y = -2;
    for (let i = 0; i < 6; i++) {
      const w = 4.3 - i * 0.3;
      const s = i % 2 ? 1 : -1;
      wash(c, r, curve([[-w, y + 1], [s * 0.6, y - 1.4], [w, y + 0.6], [w * 0.7, y + 4.6], [s * 1.2, y + 6], [-w * 0.7, y + 4.8]], true), i % 2 ? tone : darker(tone, 0.1), { loose: 0.3, wet: 0.7, shade: 'left' });
      pencil(c, r, curve([[-s * w * 0.8, y + 1.4], [0, y + 2.4], [s * w * 0.6, y + 4.8]]), { colour: light, width: 0.65, alpha: 0.5, loose: 0.2, lift: 0.05 });
      y += 4.7;
    }
    wash(c, r, [[-2.2, y], [2, y], [2, y + 2.4], [-2, y + 2.4]], INK.rose, { loose: 0.2, wet: 0.5 });
    wash(c, r, curve([[-1.6, y + 2], [1.6, y + 2], [2.6, y + 6], [0.6, y + 11], [-1.8, y + 8]], true), tone, { loose: 0.4, wet: 0.7 });
    melt(c, -4, 2);
  });
  return null;
}

/** Snow caught in the hair, following the top of each crown. */
export function headSnow(style: HairStyle, seed: number): Scrap {
  const up = style === 'curls' ? 1.8 : style === 'short' ? 0.5 : 0;
  return scrap(-20, -23, 36, 24, seed, (c, r) => {
    const cap: Pt[] = [[8, -11 - up], [4, -14.8 - up], [-2, -16.4 - up], [-7.6, -14.4 - up], [-11.2, -9.6], [-9.4, -9.4], [-7, -11.6], [-4, -11.4 - up * 0.6], [-1.6, -13.4 - up * 0.6], [2, -12 - up * 0.5], [5, -12.4 - up * 0.5]];
    wash(c, r, curve(cap, true, 5), INK.snow, { loose: 0.3, wet: 0.3, shade: 'left', noEdge: true });
    for (let i = 0; i < 9; i++) wash(c, r, oval(-9.6 + r() * 15, -10 + r() * 6 - up, 0.5 + r() * 0.5, undefined, 7), INK.snow, { loose: 0.15, wet: 0.2, noEdge: true });
    if (style === 'bun') wash(c, r, curve([[-16.4, 3.4], [-14, 0.2], [-10.4, 0.8], [-12.4, 2.2]], true), INK.snow, { loose: 0.2, wet: 0.3, noEdge: true });
  });
}
