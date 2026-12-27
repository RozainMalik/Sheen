import { Container, Sprite } from 'pixi.js';
import type { Cat, Frame, Pt } from '../core/types';
import { curve, paint, pencil, wash, type Ctx, type Rng } from '../paint/brush';
import { INK, darker, lighter, mix } from '../paint/palette';

const FUR = mix(INK.walnut, INK.slate, 0.35);
const W = 74;
const H = 46;

/** Every part is painted on the same sheet, so the parts line up without measuring. */
const part = (seed: number, px: number, py: number, draw: (c: Ctx, r: Rng) => void): Sprite => {
  const s = new Sprite(paint(W, H, seed, draw));
  s.anchor.set(px / W, py / H);
  s.position.set(px - 31, py - 44);
  return s;
};

/** A drowsy grey cat. Left alone it sleeps; touched, it lifts its head and leans into the hand. */
export function createCat(x: number, y: number): Cat & { view: Container; update(f: Frame): void } {
  const body = part(82, 31, 44, (c, r) => {
    wash(c, r, curve([[6, 42], [6, 31], [14, 22], [28, 18], [43, 21], [53, 30], [54, 42], [31, 45]], true), FUR, { loose: 0.6, shade: 'left', wet: 0.7 });
    for (const k of [20, 27, 34]) pencil(c, r, curve([[k, 20], [k + 2, 25], [k + 1, 31]]), { alpha: 0.4, width: 1.6, colour: darker(FUR, 0.35), loose: 0.3 });
  });
  const tail = part(83, 12, 40, (c, r) => {
    wash(c, r, curve([[9, 40], [22, 43.5], [40, 44], [50, 41], [51, 37.5], [40, 39], [24, 38], [12, 34]], true), darker(FUR, 0.12), { loose: 0.4, wet: 0.5 });
  });
  const head = new Container();
  const face = part(84, 45, 38, (c, r) => {
    wash(c, r, curve([[34, 35], [37, 27], [45, 25], [54, 28.5], [57, 36], [51, 42.5], [39, 41.5]], true), lighter(FUR, 0.1), { loose: 0.4, wet: 0.6 });
    for (const e of [[[36.5, 29], [37, 20], [43.5, 26]], [[48.5, 26], [54.5, 21], [55.5, 30]]] as Pt[][]) wash(c, r, e, FUR, { loose: 0.3, wet: 0.5 });
    wash(c, r, [[45.4, 35.6], [48.2, 35.6], [46.8, 37.4]], INK.rose, { loose: 0.1, wet: 0.2, noEdge: true });
    for (const [a, b] of [[41, 34], [52.5, 59]]) for (const k of [0, 2.2]) pencil(c, r, [[a, 37.4 + k * 0.5], [b, 36.8 + k]], { alpha: 0.4, width: 0.7, lift: 0, loose: 0.1 });
  });
  const eyes = (seed: number, lift: number) => part(seed, 45, 38, (c, r) => {
    for (const k of [41.5, 51]) pencil(c, r, curve([[k - 2.1, 33.6], [k, 33.6 + lift], [k + 2.1, 33.6]]), { alpha: 0.85, width: 1.2, lift: 0, loose: 0.1 });
  });
  const asleep = eyes(85, 1.5);
  const pleased = eyes(86, -1.7);
  const open = part(87, 45, 38, (c, r) => {
    for (const k of [41.5, 51]) wash(c, r, curve([[k - 1.5, 33.6], [k, 31.9], [k + 1.5, 33.6], [k, 35.2]], true), INK.line, { loose: 0.1, wet: 0, noEdge: true });
  });
  head.addChild(face, asleep, open, pleased);
  const view = new Container();
  view.addChild(body, head, tail);
  view.position.set(x, y);

  let touched = false;
  let up = 0;
  let since = 0;
  return {
    view,
    x,
    back: [x - 9, y - 24],
    pet(on) {
      if (on && !touched) since = 0;
      touched = on;
    },
    update({ dt, t, calm }) {
      since += dt;
      // Quick to notice, slow to settle again.
      up += ((touched ? 1 : 0) - up) * (1 - Math.exp(-(touched ? 5 : 1.3) * dt));
      const sway = calm ? 0 : Math.sin(t * 2.1);
      // A look round to see who it is, then contentment.
      const looking = touched && since < 0.9;
      asleep.visible = up < 0.35;
      open.visible = !asleep.visible && looking;
      pleased.visible = !asleep.visible && !looking;
      head.position.set(-3 * up, -9 * up + sway * 0.5 * up);
      head.rotation = -0.13 * up + sway * 0.035 * up;
      body.scale.y = 1 + 0.05 * up + (calm ? 0 : 0.022 * Math.sin(t * 1.5));
      tail.rotation = (sway * 0.07 - 0.02) * up;
    },
  };
}
