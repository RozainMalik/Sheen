import { Container, MeshPlane } from 'pixi.js';
import type { Frame, Pt } from '../core/types';
import { curve, oval, paint, pencil, rect, snowCap, wash, type Ctx, type Rng } from '../paint/brush';
import { INK, darker, lighter, mix } from '../paint/palette';
import { Arm, Motion, blinker, blush, drift, ease, eyesAt, lantern, lerp, part, shadowOnSnow, type StallParts } from './kit';

/** Offered in this order. */
const COLOURS = [
  mix(INK.rose, INK.plaster, 0.2),
  mix(INK.sage, INK.plaster, 0.16),
  mix(INK.slate, INK.plaster, 0.12),
  mix(INK.ochre, INK.plaster, 0.32),
  mix(INK.plum, INK.plaster, 0.08),
];
const COAT = mix(INK.denim, INK.hair, 0.62);
const SKIN = darker(INK.skin, 0.03);
const MAN = 86;
const RESTS: [Pt, Pt] = [[MAN - 11, -55], [MAN + 12, -55]];
const HELD: [Pt, Pt] = [[MAN - 29, -88], [MAN + 28, -89]];
const CLOTH_W = 60;
const CLOTH_H = 62;

/** Five small patterns, one to a shawl, each drawn standing on (x, y). */
const MOTIFS: ((c: Ctx, r: Rng, x: number, y: number, k: number, tone: string) => void)[] = [
  // a drop with a bent tip and a seed inside
  (c, r, x, y, k, tone) => {
    wash(c, r, curve([[x, y], [x - 3 * k, y - 3 * k], [x - 1.8 * k, y - 7 * k], [x + 2.4 * k, y - 10 * k], [x + 1.6 * k, y - 7 * k], [x + 3 * k, y - 3 * k]], true, 4), tone, { loose: 0.3, wet: 0.3, body: 0.75, noEdge: true });
    wash(c, r, oval(x, y - 3.2 * k, 1.1 * k, 1.4 * k, 7), INK.paper, { loose: 0.2, wet: 0.2, body: 0.7, noEdge: true });
  },
  // a sprig
  (c, r, x, y, k, tone) => {
    const o = { colour: tone, width: 1.1 * k, alpha: 0.85, lift: 0, loose: 0.25 };
    pencil(c, r, curve([[x, y], [x + 0.6 * k, y - 5 * k], [x - 0.4 * k, y - 9 * k]]), o);
    for (const [d, h] of [[-3, -5], [3, -6], [-2.4, -8.4], [2.2, -9]]) pencil(c, r, [[x, y + (h + 2.4) * k], [x + d * k, y + h * k]], { ...o, width: 1.6 * k });
  },
  // lozenge and dot
  (c, r, x, y, k, tone) => {
    pencil(c, r, [[x, y - k], [x - 3 * k, y - 5 * k], [x, y - 9 * k], [x + 3 * k, y - 5 * k]], { colour: tone, width: 1.2 * k, alpha: 0.85, lift: 0, loose: 0.25, closed: true });
    wash(c, r, oval(x, y - 5 * k, 1 * k, 1.2 * k, 7), tone, { loose: 0.2, wet: 0.2, noEdge: true });
  },
  // two leaves leaning apart
  (c, r, x, y, k, tone) => {
    for (const s of [-1, 1]) wash(c, r, curve([[x, y], [x + s * 3.6 * k, y - 4 * k], [x + s * 3 * k, y - 9 * k], [x + s * 0.7 * k, y - 5 * k]], true, 4), tone, { loose: 0.3, wet: 0.3, body: 0.75, noEdge: true });
  },
  // a drop leaning the other way, only its outline
  (c, r, x, y, k, tone) => {
    pencil(c, r, curve([[x, y], [x + 3 * k, y - 3 * k], [x + 1.4 * k, y - 7 * k], [x - 2.6 * k, y - 9.6 * k], [x - 2 * k, y - 6 * k], [x - 3 * k, y - 2.6 * k]], true, 4), { colour: tone, width: 1.1 * k, alpha: 0.85, lift: 0, loose: 0.2 });
    pencil(c, r, [[x, y - 2 * k], [x - 0.4 * k, y - 5.4 * k]], { colour: tone, width: 1.1 * k, alpha: 0.8, lift: 0, loose: 0.2 });
  },
];

/** Tones for the stitching: close cousins of the cloth, never loud. */
const threads = (i: number): [string, string] => [
  [darker(INK.plum, 0.15), INK.paper],
  [lighter(INK.ochre, 0.45), darker(INK.pine, 0.4)],
  [lighter(INK.plaster, 0.3), darker(INK.denim, 0.4)],
  [darker(INK.rose, 0.4), INK.paper],
  [lighter(INK.rose, 0.4), lighter(INK.ochre, 0.4)],
][i] as [string, string];

/** A shawl hanging from y with its border at the foot. */
function drawShawl(c: Ctx, r: Rng, i: number, x: number, y: number, w: number, h: number, outline: Pt[], fringe = 5): void {
  const colour = COLOURS[i];
  const [first, second] = threads(i);
  const foot = y + h;
  for (let k = 0; k < w / 2.6; k++) {
    const fx = x + 1.6 + k * 2.6;
    pencil(c, r, [[fx, foot - 1], [fx + (r() - 0.5) * 1.4, foot + fringe * (0.8 + r() * 0.3)]], { colour: darker(colour, 0.12), width: 1, alpha: 0.8, lift: 0, loose: 0.3 });
  }
  wash(c, r, outline, colour, { loose: 0.7, wet: 0.8 });
  const rule = (dy: number, tone: string, width: number) => pencil(c, r, [[x + 1.5, foot - dy], [x + w * 0.5, foot - dy + 0.7], [x + w - 1.5, foot - dy]], { colour: tone, width, alpha: 0.75, loose: 0.4, lift: 0.05 });
  rule(3, first, 1.6);
  rule(16.5, first, 1.2);
  rule(18.6, second, 0.9);
  const n = Math.max(2, Math.round(w / 8.6));
  for (let k = 0; k < n; k++) MOTIFS[i](c, r, x + ((k + 0.5) * w) / n, foot - 4.8, 0.98, k % 2 && i !== 0 ? second : first);
  // a thin scatter above the border
  for (let row = 0; row * 13 < h - 34; row++)
    for (let k = 0; k < Math.floor(w / 15); k++)
      MOTIFS[i](c, r, x + 8 + k * 15 + (row % 2) * 6, foot - 24 - row * 13, 0.42, second);
}

function drawRail(c: Ctx, r: Rng): void {
  shadowOnSnow(c, r, 0, 126);
  const wood = INK.walnut;
  for (const [x, lean] of [[-113, 1.5], [48, 0], [118, -1.5]] as const) {
    wash(c, r, [[x + lean, -156], [x + 5.6 + lean, -156], [x + 6, -1], [x, -1]], wood, { loose: 0.7 });
    pencil(c, r, [[x + 6 + lean, -152], [x + 6.2, -4]], { alpha: 0.4 });
  }
  wash(c, r, rect(-117, -140, 242, 4.4), INK.walnutDark, { loose: 0.7 });
  pencil(c, r, [[-116, -135], [124, -135]], { alpha: 0.4 });
}

function drawHanging(c: Ctx, r: Rng, i: number, x: number, w: number, h: number): void {
  const top = -141;
  const outline: Pt[] = [
    ...curve([[x, top + 1], [x + w * 0.5, top - 1.6], [x + w, top + 1]], false, 5),
    ...curve([[x + w + 0.6, top + h * 0.5], [x + w - 0.8, top + h]], false, 5),
    ...curve([[x + w * 0.6, top + h + 1.2], [x + 0.6, top + h - 0.4]], false, 5),
    [x - 0.8, top + h * 0.5],
  ];
  drawShawl(c, r, i, x, top, w, h, outline);
  for (const t of [0.24, 0.58, 0.8]) pencil(c, r, curve([[x + w * t, top + 3], [x + w * t + 1.6, top + h * 0.4], [x + w * t - 0.6, top + h * (0.6 + r() * 0.3)]]), { alpha: 0.24, width: 1.2, lift: 0.2 });
}

function drawRoof(c: Ctx, r: Rng): void {
  wash(c, r, [[-126, -160], [131, -163], [130, -156], [-125, -153]], lighter(INK.walnut, 0.14), { loose: 0.8 });
  pencil(c, r, [[-125, -152.6], [130, -155.6]], { alpha: 0.5, width: 1.4 });
  snowCap(c, r, -129, -160, 134, -163, 15);
}

/** One folded shawl seen from its rounded edge. */
function drawFold(c: Ctx, r: Rng, i: number, x: number, y: number, w: number, h: number): void {
  wash(c, r, curve([[x + 1.5, y - h], [x + w * 0.5, y - h - 0.8], [x + w - 1, y - h], [x + w + 1, y - h * 0.5], [x + w - 1, y], [x + w * 0.5, y + 0.4], [x + 1, y], [x - 1, y - h * 0.5]], true, 4), COLOURS[i], { loose: 0.5, wet: 0.7, shade: 'left' });
  pencil(c, r, curve([[x + 2, y - h * 0.42], [x + w * 0.6, y - h * 0.5], [x + w - 1, y - h * 0.44]]), { alpha: 0.34, width: 1 });
  const [tone] = threads(i);
  for (let k = 0; k < 4; k++) pencil(c, r, [[x + w * 0.66 + k * 2.6, y - h + 1.6], [x + w * 0.66 + k * 2.6 + 0.4, y - 1.4]], { colour: tone, width: 1, alpha: 0.6, lift: 0, loose: 0.2 });
}

function drawChest(c: Ctx, r: Rng): void {
  const wood = mix(INK.walnut, INK.clay, 0.16);
  for (const x of [-98, 23]) wash(c, r, rect(x, -9, 8, 8), INK.walnutDark, { loose: 0.6 });
  wash(c, r, rect(-104, -34, 140, 27), wood, { loose: 1, shade: 'left' });
  wash(c, r, rect(-108, -38, 148, 6), lighter(wood, 0.2), { loose: 0.8 });
  pencil(c, r, [[-107, -31.6], [39, -31.6]], { alpha: 0.5, width: 1.4 });
  // carved panels, only hinted
  for (const x of [-94, -49, -4]) {
    pencil(c, r, rect(x, -28, 34, 16), { closed: true, alpha: 0.32, width: 1 });
    pencil(c, r, curve([[x + 6, -20], [x + 17, -25.6], [x + 28, -20], [x + 17, -14.6]], true, 4), { closed: true, alpha: 0.3, width: 1 });
  }
  const pile = (x: number, w: number, list: number[]) => {
    let y = -38;
    for (const i of list) {
      const h = 6.6 + r() * 1.6;
      drawFold(c, r, i, x + (r() - 0.5) * 4, y, w + (r() - 0.5) * 5, h);
      y -= h;
    }
  };
  pile(-99, 37, [2, 0, 3, 1]);
  pile(-50, 38, [4, 3, 0]);
  pile(-3, 36, [1, 4]);
  drift(c, r, -116, -62, 9);
  drift(c, r, 0, 48, 7);
}

function drawMan(c: Ctx, r: Rng): void {
  const x = MAN;
  for (const o of [-10, 5]) {
    wash(c, r, rect(x + o - 1.6, -27, 9, 20), mix(INK.slate, INK.walnut, 0.4), { loose: 0.6, shade: 'left' });
    wash(c, r, curve([[x + o - 2, -11], [x + o + 8, -11], [x + o + 8.6, -1], [x + o - 6, -0.8], [x + o - 7.6, -4], [x + o - 2.4, -6.6]], true, 4), INK.hair, { loose: 0.4, wet: 0.5 });
  }
  // a pheran falls straight from the shoulder
  wash(c, r, curve([[x - 6, -95], [x - 14, -91], [x - 18, -76], [x - 19, -46], [x - 21, -22], [x, -20], [x + 21, -23], [x + 19, -48], [x + 18, -76], [x + 15, -91], [x + 7, -95]], true), COAT, { loose: 1, shade: 'left' });
  pencil(c, r, curve([[x + 11, -64], [x + 13, -44], [x + 12, -26]]), { alpha: 0.4 });
  pencil(c, r, curve([[x - 9, -58], [x - 8, -42], [x - 10, -27]]), { alpha: 0.34 });
  pencil(c, r, curve([[x - 20, -25.6], [x, -23.4], [x + 20, -26.4]]), { colour: lighter(COAT, 0.5), width: 1.5, alpha: 0.6, loose: 0.4 });
  // collar slit, stitched in ochre
  wash(c, r, [[x - 6, -97], [x + 6, -97], [x - 1, -86]], darker(SKIN, 0.16), { loose: 0.4, wet: 0.3, noEdge: true });
  pencil(c, r, curve([[x - 7, -95.6], [x - 4, -89], [x - 1.4, -84], [x - 1.2, -70]]), { colour: INK.ochre, width: 1.8, alpha: 0.8, lift: 0.06, loose: 0.4 });
  pencil(c, r, curve([[x + 7, -95.6], [x + 3, -89], [x - 1, -84]]), { colour: INK.ochre, width: 1.8, alpha: 0.8, lift: 0.06, loose: 0.4 });
}

function drawHead(c: Ctx, r: Rng): void {
  const x = MAN;
  wash(c, r, curve([[x - 10, -110], [x - 8, -116], [x + 1, -118], [x + 9, -112], [x + 9.4, -103], [x + 5, -94.6], [x - 2, -91.6], [x - 8, -95], [x - 10.4, -102]], true, 5), SKIN, { loose: 0.4, wet: 0.4, shade: 'left' });
  // close beard: more a shadow than a shape
  wash(c, r, curve([[x + 8.4, -105], [x + 7, -99], [x + 1, -97.6], [x - 4, -98.6], [x - 9, -98], [x - 8, -93.8], [x - 2, -90.6], [x + 5, -93.6], [x + 9.6, -101]], true, 4), INK.hair, { loose: 0.5, wet: 0.4, body: 0.62, noEdge: true });
  wash(c, r, oval(x + 9, -104.6, 2.2, 3.2, 10), darker(SKIN, 0.07), { loose: 0.3, wet: 0.3 });
  // hair, pushed off the forehead
  wash(c, r, curve([[x - 9.6, -110], [x - 12.4, -115.4], [x - 8, -121], [x - 1, -120.6], [x + 6, -122], [x + 11.6, -115], [x + 11.4, -106], [x + 8.6, -107.4], [x + 7, -112], [x, -113.4], [x - 6, -112.4]], true, 5), INK.hair, { loose: 0.6, wet: 0.6 });
  pencil(c, r, curve([[x - 8, -114], [x - 2, -118.6], [x + 5, -118]]), { colour: lighter(INK.hair, 0.4), alpha: 0.5, width: 1 });
  const line = { colour: darker(SKIN, 0.65), width: 0.9, alpha: 0.75, lift: 0, loose: 0.2 };
  pencil(c, r, curve([[x - 7.2, -105.6], [x - 9.6, -101.6], [x - 8.8, -100.2], [x - 6.4, -100.4]]), line);
  pencil(c, r, curve([[x - 7.2, -97.4], [x - 4.4, -95.8], [x - 0.6, -97.6]]), { ...line, colour: darker(INK.rose, 0.2), width: 1.4 });
  pencil(c, r, curve([[x - 9.6, -108.6], [x - 7.6, -110], [x - 5.6, -109.6]]), { ...line, colour: INK.hair, width: 1.4 });
  pencil(c, r, curve([[x - 2.2, -109.8], [x, -110.4], [x + 2.8, -108.8]]), { ...line, colour: INK.hair, width: 1.4 });
  blush(c, r, [x + 3, -101.4], 2.8);
}

/** The shawl in his hands: a small grid of cloth hung between two corners. */
class Cloth {
  readonly view: MeshPlane;
  left: Pt = RESTS[0];
  right: Pt = RESTS[1];
  /** 0 folded over the hands, 1 fully open. */
  open = 0;
  ripple = 0;
  private readonly textures = COLOURS.map((_, i) => paint(CLOTH_W + 4, CLOTH_H + 8, 330 + i, (c, r) => {
    drawShawl(c, r, i, 2, 2, CLOTH_W, CLOTH_H, rect(2, 2, CLOTH_W, CLOTH_H), 5);
  }));

  constructor() {
    this.view = new MeshPlane({ texture: this.textures[0], verticesX: 11, verticesY: 9 });
    this.view.autoResize = false;
  }

  wear(i: number): void { this.view.texture = this.textures[i]; }

  update(t: number): void {
    const { geometry } = this.view;
    const at = geometry.positions;
    const long = lerp(17, CLOTH_H + 8, this.open);
    for (let j = 0, n = 0; j < 9; j++) {
      const v = j / 8;
      for (let i = 0; i < 11; i++, n += 2) {
        const u = i / 10;
        const wave = Math.sin(v * 5 - t * 9 + u * 1.6) * this.ripple * v;
        at[n] = lerp(this.left[0], this.right[0], 0.5 + (u - 0.5) * (1 - 0.07 * v * this.open)) + wave * 5;
        at[n + 1] = lerp(this.left[1], this.right[1], u) + Math.sin(u * Math.PI) * 4 * (1 - v * 0.5)
          + v * long * (1 - 0.16 * this.ripple) + wave * 3 + Math.sin(u * Math.PI * 4) * 1.1 * v * this.open;
      }
    }
    geometry.getBuffer('aPosition').update();
  }
}

export function createShawl(): StallParts & { nextColour(): string } {
  const view = new Container();
  const glow = new Container();
  const motion = new Motion();

  const eyes = eyesAt([MAN - 7.2, -105.2], [MAN + 0.2, -105.4], 306);
  const head = new Container();
  head.addChild(part([MAN - 16, -126, 34, 40], 305, drawHead), eyes);
  head.pivot.set(MAN, -94);
  head.position.set(MAN, -94);
  const look = { upper: 18, fore: 16, sleeve: COAT, skin: SKIN, thick: 6 };
  const left = new Arm([MAN - 12, -86], look, 1, RESTS[0], 310);
  const right = new Arm([MAN + 13, -86], look, -1, RESTS[1], 314);
  const cloth = new Cloth();

  const hanging = ([[0, -103, 34, 88], [2, -64, 30, 72], [3, -29, 35, 92], [1, 11, 32, 78]] as const).map(([i, x, w, h], n) =>
    part([x - 5, -148, w + 10, h + 20], 320 + n, (c, r) => drawHanging(c, r, i, x, w, h), [x + w / 2, -139]));
  const lamp = lantern([61, -137], 340);
  view.addChild(
    part([-134, -164, 268, 176], 301, drawRail), ...hanging,
    part([-132, -78, 198, 90], 302, drawChest), lamp.view, part([-136, -190, 276, 44], 303, drawRoof),
    part([MAN - 28, -102, 56, 106], 304, drawMan), head, left.view, right.view, cloth.view,
  );
  glow.addChild(lamp.glow);

  const blink = blinker(eyes, 13);
  let next = 0;
  let shown = 0;
  let resting = true;
  const nod = (to: number, dur: number) => {
    const from = head.rotation;
    return motion.run(dur, (k) => { head.rotation = lerp(from, to, ease(k)); });
  };
  const ambient = (f: Frame) => {
    hanging.forEach((s, i) => { s.skew.x = f.calm ? 0 : Math.sin(f.t * 0.6 + i * 1.3) * 0.008; });
  };

  return {
    prompt: 'try a shawl', view, glow,
    nextColour() {
      const colour = COLOURS[next];
      next = (next + 1) % COLOURS.length;
      return colour;
    },
    async offer() {
      resting = false;
      shown = next;
      cloth.wear(shown);
      const from = cloth.view.alpha;
      void motion.run(0.2, (k) => { cloth.view.alpha = lerp(from, 1, k); });
      void nod(0.05, 0.4);
      // Elbows drop behind the cloth as it opens. Gather, lift with one soft shake, let it fall straight.
      void left.move(motion, [MAN - 12, -52], 0.4);
      await right.move(motion, [MAN + 14, -52], 0.4);
      void left.move(motion, [HELD[0][0] + 2, HELD[0][1] - 6], 0.7, 3, -1);
      void right.move(motion, [HELD[1][0] - 2, HELD[1][1] - 6], 0.7, 3, 1);
      void nod(-0.07, 0.8);
      await motion.run(0.7, (k) => {
        cloth.open = ease(k);
        cloth.ripple = Math.min(1, k * 1.6);
      });
      void left.move(motion, HELD[0], 0.5);
      void right.move(motion, HELD[1], 0.5);
      await motion.run(1, (k) => { cloth.ripple = (1 - ease(k)); });
    },
    async settle() {
      await motion.run(0.5, (k) => { cloth.view.alpha = 1 - k; });
      void nod(0, 0.9);
      void left.move(motion, RESTS[0], 0.8, 0, 1);
      await right.move(motion, RESTS[1], 0.8, 0, -1);
      cloth.open = 0;
      resting = true;
    },
    update(f) {
      motion.update(f.dt);
      if (resting) {
        // Between visitors he takes up the next one.
        const change = shown !== next;
        cloth.view.alpha = Math.max(0, Math.min(1, cloth.view.alpha + (change ? -2.5 : 1.6) * f.dt));
        if (change && cloth.view.alpha === 0) { shown = next; cloth.wear(shown); }
      }
      cloth.left = [left.hand[0] - 3, left.hand[1] - 5];
      cloth.right = [right.hand[0] + 3, right.hand[1] - 5];
      cloth.update(f.t);
      ambient(f);
      blink(f.dt);
      lamp.update(f);
    },
  };
}
