import { curve, paint, pencil, wash, type Ctx, type Pt, type Rng } from '../paint/brush';
import type { Texture } from 'pixi.js';
import { INK, darker, lighter, mix } from '../paint/palette';

/** The old chinar in the square: a stout pale trunk and wide wandering limbs, nearly bare. */

const bark = mix(INK.walnut, INK.slate, 0.36);

function limb(c: Ctx, r: Rng, spine: Pt[], w0: number, w1: number, snow: number): Pt[] {
  const mid = curve(spine, false, 9);
  const n = mid.length;
  const a: Pt[] = [];
  const b: Pt[] = [];
  /** The edge that faces up, and how level it is. */
  const sky: Pt[] = [];
  const up: number[] = [];
  for (let i = 0; i < n; i++) {
    const p = mid[Math.max(0, i - 1)];
    const q = mid[Math.min(n - 1, i + 1)];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const t = i / (n - 1);
    const w = (w0 + (w1 - w0) * t ** 0.75) * (0.93 + r() * 0.14) * 0.5;
    const nx = (q[1] - p[1]) / len;
    const ny = -(q[0] - p[0]) / len;
    const one: Pt = [mid[i][0] + nx * w, mid[i][1] + ny * w];
    const two: Pt = [mid[i][0] - nx * w, mid[i][1] - ny * w];
    a.push(one);
    b.push(two);
    sky.push(ny < 0 ? one : two);
    up.push(Math.abs(ny));
  }
  wash(c, r, [...a, ...b.slice().reverse()], bark, { loose: Math.min(1.6, 0.4 + w0 * 0.05), shade: 'left', wet: 0.8 });
  // Snow lies only where the limb is flat enough to hold it.
  let run: number[] = [];
  const lay = () => {
    if (run.length > 4) {
      const deep = (i: number, k: number) => snow * up[i] * Math.min(1, Math.sin((k / (run.length - 1)) * Math.PI) * 2.4) * (0.75 + r() * 0.45);
      const over = run.map((i, k): Pt => [sky[i][0], sky[i][1] - deep(i, k)]);
      const under = run.map((i): Pt => [sky[i][0], sky[i][1] + 1.6 + r() * snow * 0.3]).reverse();
      wash(c, r, [...over, ...under], INK.snow, { loose: 0.5, wet: 0.35, noEdge: true, shade: 'bottom' });
      pencil(c, r, under, { alpha: 0.24, width: 0.9, lift: 0.4 });
    }
    run = [];
  };
  for (let i = 0; i < n; i++) if (up[i] > 0.5 && r() > 0.035) run.push(i); else lay();
  lay();
  return mid;
}

/** Side shoots along a limb, each ending in finer twigs. */
function shoots(c: Ctx, r: Rng, mid: Pt[], from: number, count: number, len: number): Pt[] {
  const tips: Pt[] = [];
  for (let k = 0; k < count; k++) {
    const i = Math.min(mid.length - 2, Math.floor(mid.length * (from + ((1 - from) * (k + r() * 0.7)) / count)));
    const [x, y] = mid[i];
    const run = Math.atan2(mid[i + 1][1] - y, mid[i + 1][0] - x);
    const side = k % 2 ? 1 : -1;
    const ang = run + side * (0.5 + r() * 0.5);
    const l = len * (0.55 + r() * 0.6) * (1 - 0.35 * (i / mid.length));
    const bend = -0.2 - r() * 0.3;
    const at = (d: number, t: number): Pt => [x + Math.cos(ang) * d, y + Math.sin(ang) * d + bend * d * t];
    const twig = limb(c, r, [[x, y], at(l * 0.4, 0.2), at(l * 0.75, 0.7), at(l, 1)], 6.5 * (l / 90) + 1.5, 1.6, 4.4);
    for (let j = 0; j < 4; j++) {
      const [tx, ty] = twig[Math.floor(twig.length * (0.35 + j * 0.19))];
      const a2 = ang + (j % 2 ? 0.6 : -0.6) + (r() - 0.5) * 0.4;
      const l2 = 18 + r() * 24;
      const tip: Pt = [tx + Math.cos(a2) * l2, ty + Math.sin(a2) * l2 - 5];
      pencil(c, r, curve([[tx, ty], [tx + Math.cos(a2) * l2 * 0.5, ty + Math.sin(a2) * l2 * 0.5 + 1.5], tip]), { colour: darker(bark, 0.2), width: 1.5, alpha: 0.75, lift: 0.03, loose: 0.6 });
      tips.push(tip);
    }
  }
  return tips;
}

/** A dry five-pointed chinar leaf, hanging by its stalk. */
export function leaf(c: Ctx, r: Rng, x: number, y: number, s: number, turn: number): void {
  const pts: Pt[] = [];
  const reach = [0.55, 0.85, 1, 0.85, 0.55];
  for (let k = 0; k < 5; k++) {
    const a = turn + (k - 2) * 0.72;
    pts.push([x + Math.cos(a) * s * reach[k], y + Math.sin(a) * s * reach[k]]);
    if (k < 4) pts.push([x + Math.cos(a + 0.36) * s * 0.42, y + Math.sin(a + 0.36) * s * 0.42]);
  }
  pts.push([x - Math.cos(turn) * s * 0.25, y - Math.sin(turn) * s * 0.25]);
  wash(c, r, pts, mix(INK.copper, r() < 0.5 ? INK.ochre : INK.rose, 0.35), { loose: 0.3, wet: 0.7 });
  pencil(c, r, [[x - Math.cos(turn) * s * 0.8, y - Math.sin(turn) * s * 0.8], [x + Math.cos(turn) * s * 0.6, y + Math.sin(turn) * s * 0.6]], { alpha: 0.5, width: 0.9, loose: 0.2, lift: 0 });
}

export const TREE = { w: 860, h: 660, foot: [410, 646] as Pt };

export function treeTexture(): Texture {
  return paint(TREE.w, TREE.h, 71, (c, r) => {
    const tips: Pt[] = [];
    const grow = (spine: Pt[], w0: number, w1: number, n: number, len: number) => {
      const mid = limb(c, r, spine, w0, w1, 5 + w0 * 0.1);
      tips.push(...shoots(c, r, mid, 0.34, n, len));
    };
    // Farther limbs first, then the ones that come toward us.
    grow([[418, 400], [452, 296], [476, 214], [460, 134], [492, 36]], 52, 4, 6, 92);
    grow([[402, 400], [372, 290], [346, 214], [348, 140], [292, 56]], 52, 4, 6, 96);
    grow([[424, 440], [500, 328], [600, 300], [706, 222], [798, 206]], 62, 4, 7, 100);
    grow([[396, 440], [326, 336], [228, 322], [140, 250], [52, 262]], 62, 4, 7, 104);
    const trunk = curve([[338, 652], [362, 610], [370, 520], [364, 446], [346, 384], [330, 350], [374, 352], [392, 330], [411, 350], [430, 330], [452, 350], [484, 346], [464, 396], [452, 450], [452, 530], [466, 606], [500, 652], [450, 642], [412, 654], [376, 643]], true);
    wash(c, r, trunk, bark, { loose: 1.4, shade: 'left', noEdge: true });
    pencil(c, r, curve([[338, 650], [362, 610], [370, 520], [364, 446], [346, 384]]), { alpha: 0.5, width: 1.6 });
    pencil(c, r, curve([[498, 650], [466, 606], [452, 530], [452, 450], [466, 396]]), { alpha: 0.36, width: 1.4, lift: 0.25 });
    // Plane-tree bark flakes off in pale plates.
    c.save();
    c.globalCompositeOperation = 'source-atop';
    for (let k = 0; k < 24; k++) {
      const x = 374 + r() * 76;
      const y = 346 + r() * 270;
      const s = 6 + r() * 12;
      wash(c, r, curve([[x - s * 0.5, y], [x - s * 0.1, y - s], [x + s * 0.6, y - s * 0.5], [x + s * 0.4, y + s * 0.8], [x - s * 0.3, y + s * 1.1]], true, 4), k % 3 ? lighter(mix(bark, INK.plaster, 0.45), 0.12) : darker(bark, 0.22), { body: 0.45, loose: 1, noEdge: true, wet: 0.5 });
    }
    c.restore();
    for (const line of [[[384, 624], [390, 540], [382, 452]], [[430, 610], [426, 530], [436, 420]], [[404, 480], [408, 420], [402, 368]]] as Pt[][]) pencil(c, r, curve(line), { alpha: 0.35, lift: 0.35 });
    wash(c, r, curve([[404, 466], [413, 456], [420, 470], [414, 488], [405, 484]], true), darker(bark, 0.5), { loose: 0.6 });
    wash(c, r, curve([[390, 343], [400, 337], [412, 334], [424, 337], [433, 344], [422, 345], [410, 347], [399, 345]], true), INK.snow, { loose: 0.8, wet: 0.35, noEdge: true });
    tips.filter((_, i) => i % 13 === 4).forEach(([x, y]) => leaf(c, r, x, y + 5, 8 + r() * 2.5, 1.2 + r() * 0.8));
  }, 1.4);
}
