import { Container, Sprite } from 'pixi.js';
import type { Frame } from '../core/types';
import { curve, oval, paint, pencil, wash, type Pt } from '../paint/brush';
import { INK, darker, mix } from '../paint/palette';

const PACE = 1.25;
/** The snow bank repeats over this distance, wider than any view plus one mound. */
const LOOP = 4200;
const MOUND = 1250;

/** Nearest to us and out of focus: painted very small and enlarged, which softens it for free. */
export function createFront(): { view: Container; update(f: Frame): void } {
  const view = new Container();
  const bank = new Container();
  const mounds = [0, 1].map((k) => paint(MOUND, 110, 91 + k, (c, r) => {
    const crest: Pt[] = [[24, 122], [140, 92 + k * 6], [330, 66 + r() * 8], [560, 76 - k * 14], [800, 62 + k * 14], [1040, 86], [1226, 122]];
    const body: Pt[] = [...curve(crest), [1226, 130], [24, 130]];
    wash(c, r, body.map(([x, y]): Pt => [x - 14, y - 9]), INK.snowDeep, { body: 0.3, loose: 2, wet: 0.4, noEdge: true });
    wash(c, r, body, mix(INK.snow, INK.snowShade, 0.1), { loose: 2, wet: 0.4, noEdge: true });
  }, 0.16));
  const placed = [0, 700, 1400, 2100, 2800, 3500].map((x, i) => {
    const s = new Sprite(mounds[i % 2]);
    s.scale.set(1, 0.72 + ((i * 5) % 3) * 0.12);
    s.anchor.set(0, 1);
    bank.addChild(s);
    return { s, x };
  });

  const twigTexture = paint(330, 170, 95, (c, r) => {
    const tone = mix(INK.walnutDark, INK.slate, 0.3);
    const main = curve([[330, -8], [262, 40], [190, 62], [112, 92], [34, 104]]);
    const under: Pt[] = main.map(([x, y], i): Pt => [x + 1, y + 8 * (1 - i / main.length) + 1.4]);
    const arms: Pt[][] = [[[252, 46], [214, 88], [196, 134]], [[186, 64], [140, 56], [98, 30]], [[122, 90], [92, 118], [80, 150]], [[70, 100], [40, 86], [18, 62]]];
    for (const a of arms) pencil(c, r, curve(a), { colour: tone, width: 3.2, alpha: 0.95, lift: 0, loose: 0.7 });
    wash(c, r, [...main, ...under.reverse()], tone, { loose: 0.9, wet: 0.6, noEdge: true });
    const lay = (pts: Pt[], d: number) => wash(c, r, [...curve(pts).map(([x, y], i, all): Pt => [x, y - d * Math.sin((i / (all.length - 1)) * Math.PI)]), ...curve(pts).reverse().map(([x, y]): Pt => [x, y + 1.6])], INK.snow, { loose: 0.6, wet: 0.35, noEdge: true });
    lay([[270, 34], [230, 50], [190, 61]], 8);
    lay([[166, 70], [138, 82], [112, 91], [66, 99]], 7);
    lay([[176, 62], [140, 55], [116, 42]], 5);
    for (const [x, y] of [[194, 138], [96, 28], [79, 153], [32, 105], [17, 60]]) wash(c, r, oval(x, y, 2.6, 4, 8), darker(tone, 0.1), { loose: 0.4, wet: 0.4, noEdge: true });
  }, 0.9);
  const twigs = [{ x: 860, flip: 1 }, { x: 2700, flip: -1 }].map(({ x, flip }) => {
    const s = new Sprite(twigTexture);
    s.anchor.set(1, 0);
    s.scale.set(flip, 1);
    return { s, x };
  });
  view.addChild(...twigs.map((t) => t.s), bank);

  return {
    view,
    update(f) {
      for (const { s, x } of placed) {
        const at = (((x - f.camX * PACE) % LOOP) + LOOP) % LOOP;
        s.position.set(at > LOOP - MOUND ? at - LOOP : at, f.bottom + 6);
      }
      const centre = f.camX + f.viewW / 2;
      twigs.forEach(({ s, x }, i) => {
        s.position.set(f.viewW / 2 + (x - centre) * PACE, f.top - 4);
        s.rotation = f.calm ? 0 : Math.sin(f.t * 0.5 + i * 2) * 0.012;
      });
    },
  };
}
