import { Container, Sprite, type Texture } from 'pixi.js';
import { GROUND, type Frame } from '../core/types';
import { curve, oval, paint, pencil, wash, type Ctx, type Pt, type Rng } from '../paint/brush';
import { INK, darker, lighter, mix, rgba } from '../paint/palette';

/** Everything beyond the lane, in screen space: sky, mountains, poplars, far roofs. */

const HORIZON = GROUND + 14;

/** Gradients run from the top of the view to the horizon. */
function skyTexture(seed: number, stops: [number, string][], clouds: string): Texture {
  return paint(700, 420, seed, (c, r) => {
    const g = c.createLinearGradient(0, 0, 0, 420);
    for (const [at, col] of stops) g.addColorStop(at, col);
    c.fillStyle = g;
    c.fillRect(0, 0, 700, 420);
    // Broad wet strokes, barely there, so the sky is paper and water rather than a ramp.
    for (let k = 0; k < 7; k++) {
      const x = r() * 700;
      const y = 40 + r() * 280;
      const w = 130 + r() * 200;
      wash(c, r, curve([[x - w, y], [x - w * 0.3, y - 16 - r() * 14], [x + w * 0.5, y - 10], [x + w, y + 4], [x + w * 0.2, y + 18]], true), clouds, { body: 0.1, loose: 5, noEdge: true, wet: 0.6 });
    }
  }, 0.8);
}

/** Snowy ridges: the paper-pale side faces the light, blue shadow falls down the left of each spur. */
function ridge(w: number, h: number, seed: number, peaks: Pt[], tone: string, bold: number): Texture {
  return paint(w, h, seed, (c, r) => {
    const line: Pt[] = [];
    peaks.forEach(([x, y], i) => {
      line.push([x, y]);
      const n = peaks[i + 1];
      if (!n) return;
      for (const t of [0.16, 0.34, 0.52, 0.7, 0.86]) line.push([x + (n[0] - x) * t, y + (n[1] - y) * (t + (r() - 0.5) * 0.12) + (r() - 0.5) * 9]);
    });
    wash(c, r, [...line, [w + 20, h + 20], [-20, h + 20]], tone, { wet: 0.8, loose: 2, noEdge: true });
    c.save();
    c.globalCompositeOperation = 'source-atop';
    const shadow = darker(mix(tone, INK.slate, 0.5), 0.08);
    const spur = (x: number, y: number, drop: number, run: number, body: number) => {
      const down: Pt[] = [[x, y]];
      for (let k = 1; k <= 5; k++) down.push([x + run * (k / 5) + (k % 2 ? 0.09 : -0.07) * drop * (0.6 + r() * 0.7), y + (drop * k) / 5]);
      const left = line.filter(([lx, ly]) => lx < x && lx > x - drop * 1.25 && ly >= y - 2);
      wash(c, r, [...left, ...down], shadow, { body, noEdge: true, wet: 0.7, loose: 2 });
    };
    peaks.forEach(([x, y], i) => {
      if (y > (peaks[i - 1]?.[1] ?? 999) || y > (peaks[i + 1]?.[1] ?? 999)) return;
      spur(x, y, 120 + r() * 50, 26 + r() * 20, 0.42 * bold);
      // Thin gullies on the bright side.
      for (let k = 0; k < 4; k++) {
        const [gx, gy] = line[Math.min(line.length - 1, i * 6 + 1 + k)];
        const d = 26 + r() * 46;
        wash(c, r, [[gx, gy + 5], [gx + d * 0.36, gy + d * 0.62], [gx + d * 0.34, gy + d * 1.15], [gx + d * 0.1, gy + d * 0.66]], shadow, { body: 0.34 * bold, noEdge: true, wet: 0.6, loose: 1.6 });
      }
    });
    c.restore();
    pencil(c, r, line, { alpha: 0.2 * bold, width: 1.2, lift: 0.4 });
    fadeBelow(c, w, h, 0.35);
  }, 0.7);
}

function fadeBelow(c: Ctx, w: number, h: number, from: number): void {
  const g = c.createLinearGradient(0, h * from, 0, h);
  g.addColorStop(0, rgba(INK.line, 0));
  g.addColorStop(1, rgba(INK.line, 1));
  c.globalCompositeOperation = 'destination-out';
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = 'source-over';
}

/** Bare winter poplars: a feathery upright bundle of twigs, not a cone. */
function poplar(c: Ctx, r: Rng, x: number, base: number, h: number): void {
  const tone = mix(INK.walnut, INK.hill, 0.5);
  const lean = (r() - 0.5) * 7;
  wash(c, r, curve([[x - 3, base - h * 0.16], [x - h * 0.06, base - h * 0.45], [x + lean, base - h * 0.98], [x + h * 0.055, base - h * 0.5], [x + 3, base - h * 0.16]], true), tone, { body: 0.24, loose: 2, noEdge: true, wet: 0.6 });
  pencil(c, r, [[x, base], [x + lean * 0.4, base - h * 0.5], [x + lean, base - h]], { colour: darker(tone, 0.15), width: 2.1, alpha: 0.75, lift: 0.04 });
  for (let k = 0; k < 24; k++) {
    const t = 0.16 + (k / 24) * 0.74;
    const s = k % 2 ? 1 : -1;
    const y = base - h * t;
    const x0 = x + lean * t;
    const l = h * (0.055 + 0.05 * Math.sin(t * 3)) * (0.7 + r() * 0.5);
    pencil(c, r, curve([[x0, y], [x0 + s * l * 0.55, y - l * 0.75], [x0 + s * l * 0.72, y - l * 2]]), { colour: tone, width: 1.1, alpha: 0.6, loose: 0.5, lift: 0.12 });
  }
}

function farRoof(c: Ctx, r: Rng, x: number, base: number, w: number, h: number, tone: string): void {
  wash(c, r, [[x, base - h], [x + w, base - h - 2], [x + w, base + 8], [x, base + 8]], tone, { loose: 1.4, noEdge: true, shade: 'left', wet: 0.8 });
  const p = x + w * (0.4 + r() * 0.2);
  wash(c, r, [[x - 9, base - h + 2], [p - w * 0.16, base - h - w * 0.32], [p + w * 0.16, base - h - w * 0.32], [x + w + 9, base - h]], INK.snow, { loose: 1.2, wet: 0.5, shade: 'left', noEdge: true });
  pencil(c, r, [[x - 9, base - h + 2], [x + w + 9, base - h]], { alpha: 0.28, width: 1.1 });
  for (let k = 0; k < Math.floor(w / 34); k++) if (r() < 0.7) wash(c, r, [[x + 14 + k * 32, base - h + 14], [x + 22 + k * 32, base - h + 14], [x + 22 + k * 32, base - h + 27], [x + 14 + k * 32, base - h + 27]], darker(tone, 0.25), { loose: 0.7, body: 0.55, noEdge: true });
}

/** A far-off shrine: two tiers of steep square roof, an open lantern, a thin spire. */
function shrine(c: Ctx, r: Rng): void {
  const tone = mix(INK.slate, INK.hill, 0.45);
  const m = 130;
  wash(c, r, [[44, 262], [216, 262], [214, 330], [46, 330]], tone, { loose: 1.4, noEdge: true, shade: 'left' });
  for (let x = 58; x < 206; x += 21) wash(c, r, curve([[x, 326], [x, 288], [x + 6, 279], [x + 12, 288], [x + 12, 326]]), darker(tone, 0.2), { body: 0.42, noEdge: true, loose: 0.8 });
  const tier = (y: number, half: number, top: number, high: number) => {
    const s: Pt[] = [[m - half, y], [m - half * 0.62, y - high * 0.36], [m - top, y - high], [m + top, y - high], [m + half * 0.62, y - high * 0.36], [m + half, y]];
    wash(c, r, [...s, [m + half - 4, y + 6], [m - half + 4, y + 6]], darker(tone, 0.12), { loose: 1, noEdge: true });
    wash(c, r, [...s.map(([x, v]): Pt => [x, v - 2]), [m + half * 0.3, y - 7], [m - half * 0.4, y - 4]], mix(INK.snow, INK.hill, 0.22), { loose: 1, noEdge: true, wet: 0.5, shade: 'left' });
    pencil(c, r, [[m - half, y + 5], [m + half, y + 5]], { alpha: 0.3 });
  };
  tier(264, 108, 48, 52);
  wash(c, r, [[m - 44, 192], [m + 44, 192], [m + 44, 214], [m - 44, 214]], tone, { loose: 1, noEdge: true, shade: 'left' });
  tier(194, 66, 17, 46);
  for (const x of [m - 13, m - 4, m + 5, m + 13]) pencil(c, r, [[x, 150], [x, 126]], { colour: darker(tone, 0.2), width: 2.2, alpha: 0.8, lift: 0 });
  const spire = curve([[m - 22, 127], [m - 8, 110], [m - 2.4, 74], [m, 40], [m + 2.4, 74], [m + 8, 110], [m + 22, 127]]);
  wash(c, r, spire, darker(tone, 0.08), { loose: 0.7, noEdge: true });
  wash(c, r, [[m + 1, 60], [m + 3, 76], [m + 9, 110], [m + 20, 125], [m + 3, 121]], INK.snow, { loose: 0.6, noEdge: true, body: 0.7, wet: 0.3 });
  pencil(c, r, [[m, 44], [m, 22]], { width: 1.4, alpha: 0.6, lift: 0 });
}

export function createSky(): { view: Container; update(f: Frame): void } {
  const view = new Container();
  const snow = lighter(INK.snowShade, 0.35);

  const day = new Sprite(skyTexture(31, [[0, mix(INK.hill, INK.paper, 0.45)], [0.55, mix(INK.snowShade, INK.paper, 0.62)], [1, mix(INK.paper, INK.plaster, 0.18)]], INK.paper));
  const dusk = new Sprite(skyTexture(32, [[0, mix(INK.hill, INK.snowShade, 0.3)], [0.42, mix(INK.snowShade, INK.paper, 0.2)], [0.76, mix(INK.paper, INK.rose, 0.26)], [1, mix(INK.paper, INK.rose, 0.12)]], mix(INK.paper, INK.rose, 0.2)));
  const night = new Sprite(skyTexture(33, [[0, mix(INK.slate, INK.denim, 0.3)], [0.5, mix(INK.slate, INK.tin, 0.4)], [1, mix(INK.tin, INK.snowShade, 0.5)]], INK.hill));
  view.addChild(day, dusk, night);

  const starTex = paint(8, 8, 3, (c, r) => wash(c, r, oval(4, 4, 1.7, 1.7, 9), INK.paper, { loose: 0.4, wet: 0, noEdge: true }));
  const stars = new Container();
  const starAt: Pt[] = [[0.06, 0.2], [0.15, 0.07], [0.22, 0.34], [0.31, 0.15], [0.43, 0.05], [0.47, 0.26], [0.58, 0.13], [0.69, 0.3], [0.74, 0.08], [0.85, 0.19], [0.93, 0.05], [0.96, 0.33]];
  for (const [i] of starAt.entries()) {
    const s = new Sprite(starTex);
    s.anchor.set(0.5);
    s.scale.set(0.55 + ((i * 7) % 5) * 0.13);
    s.alpha = 0.45 + ((i * 3) % 4) * 0.12;
    stars.addChild(s);
  }
  view.addChild(stars);

  /** A layer that slides at a fraction of the camera's pace, measured from the middle of the view. */
  const layers: { box: Container; pace: number }[] = [];
  const layer = (pace: number) => {
    const box = new Container();
    layers.push({ box, pace });
    view.addChild(box);
    return (t: Texture, x: number, y: number, flip = false) => {
      const s = new Sprite(t);
      s.position.set(flip ? x + t.width : x, y);
      if (flip) s.scale.x = -1;
      box.addChild(s);
      return s;
    };
  };

  const far = layer(0.045);
  far(ridge(2780, 330, 41, [[-20, 160], [150, 96], [330, 150], [520, 44], [700, 128], [880, 72], [1060, 142], [1240, 30], [1450, 124], [1600, 84], [1800, 150], [1990, 58], [2200, 140], [2400, 76], [2620, 138], [2800, 100]], mix(INK.snowShade, INK.paper, 0.45), 1), -1250, 226);
  const mid = layer(0.09);
  mid(ridge(2860, 260, 42, [[-20, 96], [240, 40], [470, 118], [760, 62], [1010, 128], [1330, 34], [1620, 116], [1880, 58], [2120, 122], [2430, 46], [2700, 110], [2880, 80]], mix(INK.hill, INK.snowShade, 0.35), 0.75), -1180, 346);

  const land = layer(0.2);
  const slope = paint(1100, 130, 43, (c, r) => {
    wash(c, r, [...curve([[-10, 50], [180, 26], [420, 44], [660, 18], [900, 40], [1110, 50]]), [1110, 140], [-10, 140]], mix(INK.hill, INK.sage, 0.22), { wet: 0.8, noEdge: true, loose: 3 });
    // Far orchards: a dry brush of soft uprights.
    for (let k = 0; k < 150; k++) {
      const x = r() * 1100;
      const y = 44 + r() * 30;
      pencil(c, r, [[x, y], [x + (r() - 0.5) * 4, y - 7 - r() * 9]], { colour: mix(INK.walnut, INK.hill, 0.45), alpha: 0.42, width: 1.6, lift: 0 });
    }
    fadeBelow(c, 1100, 130, 0.45);
  }, 0.8);
  for (let k = 0; k < 3; k++) land(slope, -1060 + k * 1085, 452, k === 1);

  const near = layer(0.32);
  const groves = [[[40, 200], [84, 286], [122, 238]], [[34, 262], [112, 304], [146, 232], [186, 178]]].map((trees, k) => paint(224, 330, 44 + k * 7, (c, r) => {
    for (const [x, h] of trees) poplar(c, r, x, 322, h);
  }, 1.2));
  const roofs = paint(560, 170, 45, (c, r) => {
    const tone = mix(INK.clay, INK.hill, 0.52);
    farRoof(c, r, 300, 150, 110, 78, mix(tone, INK.hill, 0.3));
    farRoof(c, r, 30, 150, 124, 56, tone);
    farRoof(c, r, 176, 154, 96, 40, mix(tone, INK.plaster, 0.3));
    farRoof(c, r, 420, 156, 112, 46, tone);
  }, 1.1);
  for (const x of [-860, -120, 560, 1640, 2150]) near(roofs, x, 416, x === -120 || x === 1640);
  for (const [x, which, flip] of [[-560, 0, false], [150, 1, true], [430, 0, true], [860, 1, false], [1440, 0, false], [1960, 1, true]] as const) near(groves[which], x, 250, flip);
  near(paint(260, 332, 46, shrine, 1.3), 1140, 248);

  // Open snow between the far roofs and the lane.
  const field = new Sprite(paint(40, 80, 47, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 80);
    g.addColorStop(0, rgba(snow, 0));
    g.addColorStop(0.5, rgba(snow, 0.85));
    g.addColorStop(1, rgba(snow, 1));
    c.fillStyle = g;
    c.fillRect(0, 0, 40, 80);
  }, 1));
  field.y = GROUND - 66;
  view.addChild(field);

  return {
    view,
    update(f) {
      for (const s of [day, dusk, night]) {
        s.position.set(0, f.top);
        s.setSize(f.viewW, HORIZON - f.top);
      }
      dusk.alpha = f.light.dusk / Math.max(0.001, 1 - f.light.night);
      night.alpha = f.light.night;
      stars.alpha = f.light.night ** 2;
      stars.visible = stars.alpha > 0.01;
      const high = 330 - f.top;
      stars.children.forEach((s, i) => s.position.set(starAt[i][0] * f.viewW, f.top + starAt[i][1] * high));
      const centre = f.camX + f.viewW / 2;
      for (const { box, pace } of layers) box.x = f.viewW / 2 - centre * pace;
      field.setSize(f.viewW, 80);
    },
  };
}
