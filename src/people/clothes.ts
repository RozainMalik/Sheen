import type { Ctx, Pt, Rng } from '../paint/brush';
import { curve, oval, pencil, wash } from '../paint/brush';
import { INK, darker, lighter, mix } from '../paint/palette';
import type { CoatChoice, Cut, ScarfChoice } from './looks';
import { melt, scrap, type Scrap } from './sheet';

/** Joints of the standing body, feet at y = 0. */
export const HIP_Y = -55;
export const SHOULDER_NEAR: Pt = [-6.8, -87];
export const SHOULDER_FAR: Pt = [6.8, -87.5];
export const ARM = [19, 17] as const;
export const LEG = [25.6, 24.8] as const;

/** Hem height of each cut: skirts bend below the hip and follow the legs. */
export const HEM: Record<Cut, number> = { pheran: -26, long: -28, duffel: -46, quilted: -50 };

const BODY: Record<Cut, Pt[]> = {
  pheran: [
    [-4, -97], [-8.4, -92.6], [-12, -86], [-12.8, -75], [-14, -60], [-16, -43], [-17.4, -27], [-8, -24.8], [2, -25.6], [11, -24.6], [17, -26.6],
    [15.6, -43], [13.4, -60], [12.2, -75], [11.4, -86], [8.8, -92.6], [5.4, -97],
  ],
  long: [
    [-4, -97], [-8.4, -92.6], [-11.4, -86], [-11.6, -76], [-10.4, -65], [-12, -49], [-14, -28.6], [-5, -27], [5, -28], [13.6, -28.6],
    [12, -49], [10.4, -65], [11.2, -76], [11, -86], [8.8, -92.6], [5.4, -97],
  ],
  duffel: [
    [-4, -97], [-8.4, -92.6], [-11.9, -86], [-12.4, -74], [-12.2, -60], [-13, -46.4], [-5, -44.6], [5, -45.2], [12.8, -46], [12, -60], [11.8, -74], [11.3, -86], [8.8, -92.6], [5.4, -97],
  ],
  quilted: [
    [-4, -97], [-8.6, -92.6], [-12.4, -86], [-13.2, -76], [-13.2, -64], [-13, -55], [-11.4, -50.6], [0, -49.6], [11, -50.6], [12.8, -55], [13, -64], [12.8, -76], [11.8, -86], [9, -92.6], [5.4, -97],
  ],
};

/** Draw only where cloth already is. */
function onCloth(c: Ctx, f: () => void): void {
  c.save();
  c.globalCompositeOperation = 'source-atop';
  f();
  c.restore();
}

/** Tilla: the couched thread work at a pheran's neck. Drawn from a few loops, not a pattern stamp. */
function tilla(c: Ctx, r: Rng, thread: string): void {
  const line = (p: Pt[], w = 0.8, a = 0.85) => pencil(c, r, curve(p), { colour: thread, width: w, alpha: a, loose: 0.2, lift: 0.05 });
  line([[2.4, -90], [2, -78], [3.4, -67.5], [5.2, -64.5]], 1);
  line([[8, -90], [8, -78], [7, -67.5], [5.2, -64.5]], 1);
  line([[5.2, -88], [5, -70]], 0.7, 0.55);
  for (let i = 0; i < 5; i++) {
    const y = -87 + i * 4.4;
    line([[2, y], [-0.6, y - 0.8], [-0.8, y + 1.2], [1.4, y + 1.8]], 0.6, 0.75);
    line([[8.2, y], [10.4, y - 0.8], [10.6, y + 1.2], [8.8, y + 1.8]], 0.6, 0.65);
  }
  line([[5.2, -64], [4, -61.4], [5.4, -59.6], [6.6, -61.6], [5.2, -64]], 0.7, 0.8);
}

export function coat(k: CoatChoice, seed: number): Scrap {
  const { swatch: tone, cut, trim } = k;
  const dark = darker(tone, 0.45);
  return scrap(-25, -101, 50, 80, seed, (c, r) => {
    wash(c, r, curve(BODY[cut], true, 4), tone, { loose: 0.7, wet: 0.8, shade: 'left' });
    const fold = (p: Pt[], a = 0.4, w = 0.9) => pencil(c, r, curve(p), { colour: dark, width: w * 0.85, alpha: a * 0.85, loose: 0.45, lift: 0.08 });
    onCloth(c, () => {
      if (cut === 'pheran') {
        fold([[-3.6, -64], [-5.4, -47], [-7, -29]]);
        fold([[2.8, -54], [2.2, -42], [3.2, -28]], 0.32);
        fold([[9, -64], [10.4, -46], [11.4, -32]], 0.36);
        pencil(c, r, curve([[-19, -30], [-9, -28], [2, -28.8], [11, -27.8], [19, -30]]), { colour: trim, width: 0.8, alpha: 0.7, loose: 0.2, lift: 0.08 });
        tilla(c, r, trim);
      } else if (cut === 'long') {
        fold([[4.6, -90], [5.2, -64], [5.6, -44], [6.2, -28]], 0.65, 1.1);
        fold([[4.2, -86], [0.4, -79], [5, -74]], 0.55);
        fold([[6, -88], [10.2, -80], [5.4, -74]], 0.45);
        fold([[-4.4, -58], [-5.6, -44], [-6.2, -31]], 0.35);
        wash(c, r, [[-13, -67.6], [12.6, -68], [12.6, -64], [-13, -63.6]], darker(tone, 0.16), { loose: 0.3, wet: 0.5 });
        fold([[-1, -57], [-6.6, -55.6]], 0.6, 1.1);
        for (const y of [-73, -59, -51]) wash(c, r, oval(1.8, y, 1.1, 1.2, 8), trim, { loose: 0.1, wet: 0.3 });
      } else if (cut === 'duffel') {
        fold([[4.6, -90], [5, -66], [5, -46]], 0.6, 1.1);
        for (const y of [-80.5, -70.5, -60.5]) {
          pencil(c, r, [[0.6, y], [9, y + 0.3]], { colour: lighter(INK.plaster, 0.3), width: 1, alpha: 0.8, loose: 0.15, lift: 0 });
          wash(c, r, oval(5, y, 1.1, 2.1, 9), trim, { loose: 0.15, wet: 0.4 });
        }
        wash(c, r, [[-8.8, -59], [-0.8, -58.4], [-1, -50], [-8.4, -50.4]], darker(tone, 0.07), { loose: 0.4, wet: 0.5 });
        fold([[-9, -56.4], [-0.8, -55.8]], 0.45);
      } else {
        for (const y of [-82, -74.4, -66.8, -59.4]) {
          fold([[-15, y], [-6, y + 1.7], [4, y + 1.8], [15, y - 0.2]], 0.5);
          pencil(c, r, curve([[-13, y + 2.4], [-5, y + 4], [3, y + 4]]), { colour: lighter(tone, 0.4), width: 1.1, alpha: 0.3, loose: 0.3, lift: 0.25 });
        }
        fold([[5, -90], [5.6, -70], [5.2, -50]], 0.7, 1.2);
        wash(c, r, [[-14, -54], [14, -54.2], [13, -48], [-13, -48]], darker(tone, 0.14), { loose: 0.3, wet: 0.5 });
      }
    });
    if (cut === 'duffel') {
      // The hood, lying down behind the neck.
      wash(c, r, curve([[-4, -95], [-9, -97], [-13.6, -92], [-13, -85.4], [-7.6, -84.2], [-3, -88]], true), darker(tone, 0.08), { loose: 0.4, wet: 0.7, shade: 'left' });
      fold([[-11.4, -92.4], [-9.6, -88], [-5, -87.6]], 0.45);
    }
    pencil(c, r, curve(BODY[cut].slice(-7)), { colour: dark, alpha: 0.4, width: 0.7, loose: 0.3, lift: 0.08 });
  });
}

/** Sleeve hanging straight down from the shoulder joint, shared by both arms. */
export function sleeve(k: CoatChoice, seed: number): Scrap {
  const { swatch: tone, cut, trim } = k;
  const wide = cut === 'pheran' ? 8.2 : cut === 'quilted' ? 5.8 : 5.2;
  const top = cut === 'quilted' ? 6.6 : 6;
  const len = ARM[0] + ARM[1] - 0.5;
  return scrap(-12, -9, 24, 50, seed, (c, r) => {
    wash(c, r, curve([
      [-top + 2.4, -4], [0, -5.4], [top - 2.4, -4], [top - 0.7, 3], [top - 0.2, 14], [wide * 0.86, 24], [wide, len], [0, len + 1.4], [-wide, len + 0.4], [-wide * 0.9, 24], [-top - 0.1, 14], [-top + 0.7, 3],
    ], true, 4), tone, { loose: 0.45, wet: 0.7, shade: 'left' });
    onCloth(c, () => {
      const dark = darker(tone, 0.45);
      if (cut === 'pheran') {
        for (const y of [len - 3.6, len - 1.2]) pencil(c, r, [[-9, y], [9, y]], { colour: trim, width: 0.8, alpha: 0.8, loose: 0.15, lift: 0.04 });
        pencil(c, r, curve([[-1.5, 18], [-2, 26], [-1, len - 5]]), { colour: dark, width: 0.8, alpha: 0.35, loose: 0.4 });
      } else if (cut === 'quilted') {
        for (const y of [6, 14, 22, 29]) pencil(c, r, curve([[-7, y], [0, y + 1.4], [7, y]]), { colour: dark, width: 0.85, alpha: 0.5, loose: 0.3 });
      } else {
        pencil(c, r, [[-7, len - 5], [7, len - 5]], { colour: dark, width: 0.9, alpha: 0.5, loose: 0.2 });
        pencil(c, r, curve([[-4, 15], [0, 17], [3.4, 16]]), { colour: dark, width: 0.8, alpha: 0.35, loose: 0.3 });
      }
    });
    // Let the top melt into the coat so the arm does not look pinned on.
    melt(c, -6, 1);
  });
}

export function trouser(k: CoatChoice, seed: number): Scrap {
  return scrap(-9, -5, 18, 60, seed, (c, r) => {
    wash(c, r, curve([[-6, -3], [6, -3], [5.4, 13], [4.1, 28], [3.7, 51], [-3.7, 51], [-4.2, 28], [-5.6, 13]], true, 4), k.trousers, { loose: 0.4, wet: 0.7, shade: 'left' });
  });
}

/** Winter boot, ankle at the joint, sole 4.6 below. */
export function boot(seed: number): Scrap {
  const tone = mix(INK.walnutDark, INK.walnut, 0.35);
  return scrap(-10, -13, 26, 20, seed, (c, r) => {
    wash(c, r, curve([[-4.2, -8.6], [0, -9.2], [4.3, -8.6], [4, -2.6], [6.6, -0.6], [9.4, 1.4], [9.4, 3.8], [3, 4], [-4.4, 4], [-4.8, 0]], true, 4), tone, { loose: 0.3, wet: 0.7, shade: 'left' });
    wash(c, r, [[-5, 3.3], [9.8, 3.3], [9.6, 4.9], [-4.8, 4.9]], darker(tone, 0.4), { loose: 0.2, wet: 0.4 });
    wash(c, r, [[-4.6, -9.6], [4.7, -9.6], [4.6, -7.6], [-4.5, -7.6]], lighter(tone, 0.35), { loose: 0.3, wet: 0.5 });
    pencil(c, r, curve([[1.8, -3.6], [4.2, -2.4]]), { width: 0.7, alpha: 0.5, loose: 0.2 });
  });
}

/* ---------- scarf: a wrap at the neck and one tail ---------- */

function weave(c: Ctx, r: Rng, s: ScarfChoice, x0: number, y0: number, x1: number, y1: number, tail: boolean): void {
  const ink = (p: Pt[], w: number, a: number) => pencil(c, r, p, { colour: s.thread, width: w, alpha: a, loose: 0.25, lift: 0.06 });
  onCloth(c, () => {
    if (s.weave === 'rib') {
      for (let x = x0 + 1; x < x1; x += 2.3) ink([[x, y0], [x, y1]], 0.5, 0.35);
    } else if (s.weave === 'check') {
      for (let x = x0 + 2; x < x1; x += 4.6) ink([[x, y0], [x, y1]], 1.2, 0.38);
      for (let y = y0 + 2; y < y1; y += 4.6) ink([[x0, y], [x1, y]], 1.2, 0.38);
    } else if (s.weave === 'stripe') {
      if (tail) for (const y of [15, 18.5, 24]) ink([[x0, y], [x1, y]], y === 18.5 ? 0.7 : 1.6, 0.7);
      else for (const x of [-7, -2, 5]) ink([[x, y0], [x + 1.6, y1]], 1.4, 0.55);
    } else if (s.weave === 'fringe' && tail) {
      ink([[x0, 21], [x1, 21]], 0.8, 0.5);
      ink([[x0, 23.2], [x1, 23.2]], 0.8, 0.5);
    }
  });
}

/** Drawn around the neck joint. */
export function scarfWrap(s: ScarfChoice, seed: number): Scrap {
  const dark = darker(s.swatch, 0.45);
  return scrap(-17, -8, 34, 24, seed, (c, r) => {
    wash(c, r, curve([[-8, -4.4], [-3, -1], [3, -0.6], [7.6, -3], [10, 0.4], [9.8, 6], [5, 10], [-2, 10.8], [-8.6, 8], [-10.6, 1.6]], true, 5), s.swatch, { loose: 0.4, wet: 0.6, shade: 'left' });
    weave(c, r, s, -14, -5, 14, 14, false);
    onCloth(c, () => {
      for (const p of [[[-9.8, 0.6], [-4, 4], [3.4, 4.2], [9.6, 1]], [[-8, 5.4], [-1, 7.8], [6, 6.4]]] as Pt[][]) pencil(c, r, curve(p), { colour: dark, width: 0.9, alpha: 0.5, loose: 0.35, lift: 0.12 });
    });
  });
}

/** Hangs down from the knot; bends like cloth. */
export const TAIL = 31;
export function scarfTail(s: ScarfChoice, seed: number): Scrap {
  return scrap(-7, -4, 14, TAIL + 6, seed, (c, r) => {
    const end = s.weave === 'fringe' ? TAIL - 4 : TAIL - 1;
    if (s.weave === 'fringe' || s.weave === 'stripe') for (let x = -3.4; x <= 3.8; x += 1.4) pencil(c, r, [[x, end - 3], [x + (r() - 0.5), TAIL + 0.6]], { colour: darker(s.swatch, 0.12), width: 0.9, alpha: 0.95, loose: 0.2, lift: 0 });
    wash(c, r, curve([[-3, -3], [3, -3], [3.8, 8], [4.4, end - 1], [0, end], [-4, end - 0.6], [-3.6, 8]], true, 4), s.swatch, { loose: 0.35, wet: 0.6, shade: 'left' });
    weave(c, r, s, -6, 0, 6, end, true);
  });
}

/* ---------- shawl ---------- */

/** A wide shawl over both shoulders, in body coordinates, longest at the front corners, with a fringed border of small sprigs. */
export function shawl(colour: string, seed: number): Scrap {
  const thread = lighter(colour, 0.5);
  const deep = darker(colour, 0.4);
  return scrap(-28, -99, 56, 62, seed, (c, r) => {
    const near: Pt[] = curve([[-1, -94], [-7.4, -92.8], [-13, -87], [-17.2, -74], [-20.4, -57.6], [-12, -52.4], [-2.6, -47.4], [1, -58], [3.4, -71], [5.8, -84], [3.4, -90]], true, 5);
    const far: Pt[] = curve([[5, -94], [9.4, -92], [13.2, -84], [15.8, -70], [17.4, -56.6], [13, -52], [8.4, -48.6], [7, -58], [6, -72], [5, -84]], true, 5);
    const nearHem: Pt[] = curve([[-20, -58], [-12, -52.8], [-3, -48.2]]);
    const farHem: Pt[] = curve([[8.4, -49.4], [13, -52.6], [17, -57]]);
    for (const hem of [farHem, nearHem])
      for (const [x, y] of hem) for (const d of [0, 1.1]) pencil(c, r, [[x + d, y - 1], [x + d + (r() - 0.5) * 0.9, y + 3.2]], { colour: darker(colour, 0.08), width: 0.7, alpha: 0.9, loose: 0.2, lift: 0 });
    for (const side of [far, near]) wash(c, r, side, colour, { loose: 0.5, wet: 0.8, shade: 'left' });
    onCloth(c, () => {
      for (const [hem, count] of [[nearHem, 7], [farHem, 3]] as const) {
        for (const [up, a] of [[2, 0.7], [6.6, 0.55]]) pencil(c, r, hem.map(([x, y]): Pt => [x, y - up]), { colour: thread, width: 0.6, alpha: a, loose: 0.2, lift: 0.08 });
        for (let i = 0; i < count; i++) {
          const [x, y] = hem[Math.round(((i + 0.6) / count) * (hem.length - 1))];
          // a sprig: stem and two leaves
          for (const [dx, dy] of [[0, -5.7], [-1.3, -4.9], [1.3, -4.9]]) pencil(c, r, [[x, y - 3], [x + dx, y + dy]], { colour: thread, width: 0.7, alpha: 0.7, loose: 0.1, lift: 0 });
        }
      }
      for (const p of [[[-8, -88], [-11.6, -76], [-13, -62]], [[-1.6, -88], [-4, -75], [-5.4, -59]], [[10, -84], [11.8, -73], [12, -60]]] as Pt[][]) pencil(c, r, curve(p), { colour: deep, width: 0.8, alpha: 0.36, loose: 0.4, lift: 0.1 });
      pencil(c, r, near.slice(-22), { colour: deep, width: 0.9, alpha: 0.4, loose: 0.3, lift: 0.1 });
    });
  });
}

/** Snow on the slope of the shoulders, in body coordinates. */
export function shoulderSnow(seed: number): Scrap {
  return scrap(-24, -100, 48, 30, seed, (c, r) => {
    const lay = (p: Pt[]) => wash(c, r, curve(p, true, 5), INK.snow, { loose: 0.35, wet: 0.3, shade: 'left', noEdge: true });
    lay([[-5, -93.6], [-8.8, -93.4], [-12.4, -88.6], [-14, -82.4], [-13, -80.4], [-11.4, -82.6], [-9.6, -81.4], [-8, -84.4], [-6, -84.2], [-4, -87.6]]);
    lay([[7, -93.6], [9.6, -92.8], [12.2, -87], [13, -82], [11.8, -81.4], [10.6, -84.4], [9, -84.2], [7.4, -88]]);
    for (let i = 0; i < 7; i++) wash(c, r, oval(-13 + r() * 7, -82 + r() * 7, 0.6, undefined, 7), INK.snow, { loose: 0.15, wet: 0.2, noEdge: true });
  });
}
