import { Container, Sprite, type Texture } from 'pixi.js';
import { GROUND } from '../core/types';
import { curve, oval, paint, pencil, wash, type Ctx, type Pt } from '../paint/brush';
import { INK, darker, lighter, mix, rgba } from '../paint/palette';

/** Where the snow begins behind people's feet. */
const EDGE = GROUND - 14;
const DEEP = 640;
const top = mix(INK.snow, INK.snowShade, 0.42);
const open = mix(INK.snow, INK.snowShade, 0.2);
const low = mix(INK.snow, INK.snowShade, 0.7);

/** Rub out the lower part of a drawing so it melts into the snow beneath. */
export function melt(c: Ctx, w: number, h: number, from: number): void {
  const g = c.createLinearGradient(0, from, 0, h);
  g.addColorStop(0, rgba(INK.line, 0));
  g.addColorStop(1, rgba(INK.line, 1));
  c.globalCompositeOperation = 'destination-out';
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = 'source-over';
}

export interface Ground {
  /** Behind the houses. */
  back: Container;
  /** Swept-up snow against the foot of the walls, in front of them. */
  bank(x0: number, x1: number): Sprite;
}

export function createGround(from: number, to: number): Ground {
  const back = new Container();
  const put = (t: Texture, x: number, y: number, flip = false, sx = 1): Sprite => {
    const s = new Sprite(t);
    s.anchor.set(0.5, 0);
    s.position.set(x, y);
    s.scale.x = flip ? -sx : sx;
    back.addChild(s);
    return s;
  };

  // The far side of the lane: lumpy, so there is never a ruled line behind the houses.
  const verge = paint(940, 46, 61, (c, r) => {
    const crest: Pt[] = [];
    for (let x = -10; x <= 950; x += 48) crest.push([x, 14 + Math.sin(x * 0.012) * 4 + (r() - 0.5) * 7]);
    wash(c, r, [...curve(crest), [950, 60], [-10, 60]], top, { wet: 0.35, loose: 1, noEdge: true });
    pencil(c, r, curve(crest), { alpha: 0.2, lift: 0.5 });
  });
  for (let x = from, k = 0; x < to + 470; x += 880, k++) put(verge, x + 400, EDGE - 14, k % 2 === 1);

  const sheet = new Sprite(paint(24, DEEP, 62, (c) => {
    const g = c.createLinearGradient(0, 0, 0, DEEP);
    g.addColorStop(0, top);
    g.addColorStop(0.1, open);
    g.addColorStop(0.26, mix(INK.snow, INK.snowShade, 0.36));
    g.addColorStop(1, low);
    c.fillStyle = g;
    c.fillRect(0, 0, 24, DEEP);
  }, 1));
  sheet.position.set(from, EDGE + 14);
  sheet.setSize(to - from, DEEP);
  back.addChild(sheet);

  // The trodden middle of the lane, with an old pair of cart ruts.
  const ruts = paint(980, 78, 63, (c, r) => {
    const rut = (y: number, seed: number) => {
      const line = Array.from({ length: 15 }, (_, i): Pt => [i * 70, y + Math.sin(i * 0.7 + seed) * 3.4 + (r() - 0.5) * 2]);
      const mid = curve(line);
      for (let k = 0; k < mid.length - 12; k += 14) {
        if (r() < 0.22) continue;
        const piece = mid.slice(k, k + 13);
        const w = 1.6 + r() * 1.6;
        wash(c, r, [...piece.map(([x, v], i): Pt => [x, v - w * Math.sin((i / 12) * Math.PI)]), ...piece.reverse().map(([x, v], i): Pt => [x, v + w * Math.sin((i / 12) * Math.PI)])], INK.snowDeep, { body: 0.42, loose: 0.6, noEdge: true, wet: 0.5 });
        pencil(c, r, piece.map(([x, v]): Pt => [x, v - w]), { alpha: 0.2, width: 1, lift: 0.35 });
      }
    };
    rut(18, 0);
    rut(52, 0.5);
  });
  for (const [x, flip] of [[160, false], [1240, true], [2260, false], [4760, true], [5560, false]] as const) put(ruts, x, GROUND + 14, flip);

  // Someone went by before the last snowfall.
  const steps = paint(420, 40, 64, (c, r) => {
    for (let k = 0; k < 13; k++) {
      const x = 14 + k * 31 + r() * 4;
      const y = 15 + (k % 2) * 9 + Math.sin(k * 0.5) * 4;
      wash(c, r, oval(x, y, 6.2, 2.5, 12), INK.snowDeep, { body: 0.4, loose: 0.7, noEdge: true, wet: 0.5 });
      pencil(c, r, [[x - 5, y - 2], [x + 4, y - 2.6]], { alpha: 0.22, width: 1, lift: 0.1 });
    }
  });
  for (const [x, y, flip] of [[640, 70, false], [2010, 88, true], [3010, 40, false], [3420, 96, false], [4560, 74, true]] as const) put(steps, x, GROUND + y, flip);

  // Soft hollows, larger as they come nearer.
  const hollow = paint(440, 90, 65, (c, r) => {
    wash(c, r, curve([[10, 44], [110, 26], [240, 20], [360, 28], [432, 42], [330, 44], [210, 38], [90, 46]], true), mix(INK.snowShade, INK.snowDeep, 0.35), { body: 0.5, noEdge: true, wet: 0.7, loose: 2 });
    melt(c, 440, 90, 22);
    pencil(c, r, curve([[40, 36], [130, 24], [240, 18], [340, 24]]), { alpha: 0.24, lift: 0.4 });
  });
  let seed = 7;
  for (let x = from + 100; x < to; x += 330) {
    seed = (seed * 37 + 11) % 101;
    put(hollow, x + seed, GROUND + 96 + (seed % 5) * 16, seed % 2 === 0, 0.7 + (seed % 4) * 0.12);
    put(hollow, x - seed * 2, GROUND + 230 + (seed % 7) * 22, seed % 3 === 0, 1.1 + (seed % 4) * 0.16);
    if (seed % 2) put(hollow, x + 170, GROUND + 400 + (seed % 6) * 18, seed % 3 === 1, 1.5);
  }

  // A few dry stalks poking through.
  const stalks = paint(46, 48, 66, (c, r) => {
    for (const [x, h, l] of [[16, 26, -5], [22, 38, 3], [27, 30, 8], [31, 18, 11]]) {
      pencil(c, r, curve([[x, 46], [x + l * 0.4, 46 - h * 0.6], [x + l, 46 - h]]), { colour: mix(INK.walnut, INK.ochre, 0.3), alpha: 0.7, width: 1.3, loose: 0.4, lift: 0.02 });
      wash(c, r, oval(x + l, 46 - h, 1.7, 3.4, 8), mix(INK.walnut, INK.ochre, 0.4), { loose: 0.4, wet: 0.4, noEdge: true });
    }
  });
  for (const [x, y] of [[2850, 104], [3640, 82], [4330, 118], [1430, 112]]) put(stalks, x, GROUND + y - 46);

  const heaps = [0, 1].map((k) => paint(300, 44, 67 + k, (c, r) => {
    const crest: Pt[] = [[2, 34]];
    for (let x = 30; x < 280; x += 40) crest.push([x, 12 + r() * 11]);
    crest.push([298, 34]);
    wash(c, r, [...curve(crest), [240, 40], [60, 40]], lighter(top, 0.3), { wet: 0.4, loose: 1, noEdge: true, shade: 'left' });
    melt(c, 300, 40, 20);
    pencil(c, r, curve(crest), { alpha: 0.24, lift: 0.4, colour: darker(INK.snowDeep, 0.5) });
  }));
  return {
    back,
    bank(x0, x1) {
      const s = new Sprite(heaps[Math.round(x0) % 2]);
      s.anchor.set(0.5, 0);
      s.position.set((x0 + x1) / 2, GROUND - 30);
      s.scale.x = ((x1 - x0) / 300) * (Math.round(x1) % 2 ? -1 : 1);
      return s;
    },
  };
}
