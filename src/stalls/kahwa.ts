import { Container } from 'pixi.js';
import type { Pt } from '../core/types';
import { curve, oval, pencil, rect, snowCap, wash, type Ctx, type Rng } from '../paint/brush';
import { INK, darker, lighter, mix } from '../paint/palette';
import { Arm, Motion, blinker, blush, drift, ease, eyesAt, lantern, lerp, part, shadowOnSnow, wisp, type StallParts } from './kit';

const GREY = mix(INK.slate, INK.plaster, 0.32);
const SKIN = darker(INK.skin, 0.06);
const BEARD = mix(INK.snow, INK.slate, 0.16);
const TOP = -61;
const TAP: Pt = [78, -80];
const UNDER_TAP: Pt = [72, -65];
const OFFER: Pt = [31, -76];
const RESTS: [Pt, Pt] = [[42, -63], [66, -63]];

function drawBack(c: Ctx, r: Rng): void {
  shadowOnSnow(c, r, 4, 128);
  const wood = INK.walnut;
  // A canvas tied across the windy side.
  const cloth: Pt[] = [...curve([[6, -157], [50, -153], [117, -158]]), ...curve([[118, -60], [60, -57], [12, -60]]), ...curve([[12, -60], [9, -100], [6, -157]])];
  wash(c, r, cloth, mix(INK.sage, INK.plaster, 0.55), { loose: 1.6, wet: 0.8, shade: 'top' });
  for (const x of [22, 47, 71, 96]) pencil(c, r, curve([[x, -150], [x + 3, -122], [x - 1, -92]]), { alpha: 0.2, width: 1.1, lift: 0.3 });
  for (const [x, lean] of [[-105, 2], [118, -1]] as const) {
    wash(c, r, [[x + lean, -170], [x + 5 + lean, -170], [x + 5, -2], [x - 0.5, -2]], wood, { loose: 0.8 });
    pencil(c, r, [[x + 5 + lean, -168], [x + 5, -4]], { alpha: 0.4 });
  }
}

function drawBody(c: Ctx, r: Rng): void {
  const gown = curve([[47, -97], [39, -92], [34, -78], [31, -48], [80, -48], [77, -78], [70, -92], [61, -97]], true);
  wash(c, r, gown, GREY, { loose: 1, wet: 0.8, shade: 'left' });
  // Neck opening with a plain chain-stitched edge.
  wash(c, r, [[48, -98], [60, -98], [53, -86]], darker(SKIN, 0.18), { loose: 0.5, wet: 0.4, noEdge: true });
  pencil(c, r, curve([[46.5, -97], [50, -89], [52.6, -84], [52.8, -70]]), { colour: lighter(GREY, 0.65), width: 2.2, alpha: 0.85, lift: 0.05, loose: 0.4 });
  pencil(c, r, curve([[61, -97], [57, -90], [53, -84]]), { colour: lighter(GREY, 0.65), width: 2.2, alpha: 0.85, lift: 0.05, loose: 0.4 });
  pencil(c, r, curve([[70, -91], [76, -78], [79, -58]]), { alpha: 0.4 });
  pencil(c, r, curve([[62, -80], [64, -70], [62, -62]]), { alpha: 0.25 });
}

function drawHead(c: Ctx, r: Rng): void {
  wash(c, r, curve([[43.4, -112], [45, -117], [54, -119], [62.6, -114], [63.6, -105], [60, -96], [52, -92.5], [45.5, -96], [43, -104]], true), SKIN, { loose: 0.5, wet: 0.4, shade: 'left' });
  // ear, then beard running up into the cap
  wash(c, r, oval(62.6, -105.4, 2.3, 3.4, 10), darker(SKIN, 0.08), { loose: 0.3, wet: 0.3 });
  wash(c, r, curve([[60.6, -109], [60.8, -101], [56, -99], [51, -99.6], [46, -99], [43.4, -101.4], [43.8, -94], [48, -88.4], [54, -87.6], [60.4, -92.6], [63, -101]], true, 5), BEARD, { loose: 0.8, wet: 0.5 });
  for (const [x, y] of [[50, -93.4], [56, -94.6]]) pencil(c, r, curve([[x, y], [x + 0.5, y + 2], [x, y + 3.6]]), { colour: INK.slate, alpha: 0.4, width: 0.8, lift: 0, loose: 0.2 });
  pencil(c, r, curve([[45.4, -99.6], [48.6, -100.8], [50, -99.8], [53, -100.6], [55.6, -98.8]]), { colour: lighter(BEARD, 0.4), width: 2.8, alpha: 1, lift: 0, loose: 0.3 });
  pencil(c, r, curve([[48.4, -98], [50.4, -97.2], [52.6, -98]]), { colour: darker(INK.rose, 0.4), width: 1.1, alpha: 0.7, lift: 0, loose: 0.2 });
  // nose, brows, the lines beside a kind eye
  wash(c, r, curve([[47.4, -107], [44.2, -103.4], [44.8, -101.6], [48.4, -101.8]], true, 4), darker(SKIN, 0.07), { loose: 0.3, wet: 0.2, noEdge: true });
  pencil(c, r, curve([[46.8, -107], [44, -103.4], [44.8, -101.6], [47.4, -101.6]]), { colour: darker(SKIN, 0.6), width: 0.9, alpha: 0.7, lift: 0, loose: 0.2 });
  for (const [x, w] of [[44.4, 3.4], [51.4, 4.6]] as const) pencil(c, r, curve([[x, -109.4], [x + w / 2, -110.6], [x + w, -109.6]]), { colour: lighter(BEARD, 0.1), width: 1.8, alpha: 0.95, lift: 0, loose: 0.2 });
  pencil(c, r, [[57.2, -106.6], [59, -107.4]], { alpha: 0.4, width: 0.7, lift: 0 });
  pencil(c, r, [[57.2, -105.6], [59, -105.2]], { alpha: 0.4, width: 0.7, lift: 0 });
  blush(c, r, [55.4, -102.4], 2.8);
  // knitted cap, pulled low
  const wool = mix(INK.walnut, INK.plum, 0.35);
  wash(c, r, curve([[42.6, -112], [44, -120], [51, -125], [59, -123.4], [64.6, -116], [65, -110.6]], false).concat([[54, -111.6]]), wool, { loose: 0.7, wet: 0.8, shade: 'left' });
  wash(c, r, curve([[41.4, -114.6], [52, -116.4], [65.6, -113.4], [66, -108.6], [53, -111.4], [41.8, -109.8]], true, 5), lighter(wool, 0.2), { loose: 0.6, wet: 0.6 });
  for (let x = 44; x < 65; x += 3) pencil(c, r, [[x, -114.4 + (x - 44) * 0.03], [x + 0.2, -111]], { alpha: 0.3, width: 0.8, lift: 0, loose: 0.2 });
}

function drawSamovar(c: Ctx, r: Rng): void {
  const x = 104;
  const metal = mix(mix(INK.copper, INK.ochre, 0.14), INK.plaster, 0.1);
  const dark = darker(metal, 0.45);
  // handle, a bent strap on the far side
  const strap = curve([[x + 11, -103], [x + 22, -102], [x + 25, -90], [x + 15, -79]]);
  pencil(c, r, strap, { colour: dark, width: 3.4, alpha: 0.9, lift: 0, loose: 0.4 });
  // tap
  pencil(c, r, curve([[x - 13, -86], [x - 21, -86.4], [TAP[0] + 1, TAP[1] - 4], [TAP[0], TAP[1]]]), { colour: dark, width: 4.2, alpha: 0.95, lift: 0, loose: 0.3 });
  pencil(c, r, [[x - 21, -87], [x - 21.4, -91.4]], { colour: dark, width: 1.8, alpha: 0.9, lift: 0, loose: 0.2 });
  pencil(c, r, [[x - 24, -91.6], [x - 18.8, -91.6]], { colour: dark, width: 1.9, alpha: 0.9, lift: 0, loose: 0.2 });
  // chimney
  wash(c, r, [[x - 3.6, -132], [x + 3.8, -132.4], [x + 4.6, -112], [x - 4.6, -112]], darker(metal, 0.18), { loose: 0.4, wet: 0.7, shade: 'left' });
  wash(c, r, rect(x - 5.4, -135, 10.8, 4), metal, { loose: 0.5, wet: 0.6 });
  // one turned outline from collar to foot
  const half: Pt[] = [[4.6, -121], [7.4, -117.6], [11.4, -114], [11.6, -111.4], [8.6, -108], [8.8, -103], [13.4, -98], [15.8, -89], [13.6, -79], [7, -72.6], [5.4, -70], [9.6, -66.6], [12.6, -65], [12.6, TOP - 0.6]];
  const body = [...curve(half.map(([a, y]): Pt => [x + a, y])), ...curve(half.map(([a, y]): Pt => [x - a, y]).reverse())];
  wash(c, r, body, metal, { loose: 0.5, wet: 0.9, shade: 'left' });
  // light catching the shoulder
  const shine = { loose: 0.4, wet: 0.1, body: 0.62, noEdge: true };
  wash(c, r, curve([[x + 6.4, -98.6], [x + 10.6, -92], [x + 10, -82], [x + 7.8, -89]], true, 5), lighter(metal, 0.7), shine);
  wash(c, r, curve([[x + 4.6, -108], [x + 5.8, -106], [x + 5.4, -102], [x + 4, -104]], true, 4), lighter(metal, 0.7), shine);
  wash(c, r, rect(x + 1, -131, 1.6, 9), lighter(metal, 0.6), shine);
  wash(c, r, curve([[x - 12, -94], [x - 9, -96], [x - 9.6, -82], [x - 12, -84]], true, 4), darker(metal, 0.4), { ...shine, body: 0.35 });
  // engraving: two rules, a row of leaves, a row of short cuts
  const cut = { colour: dark, width: 0.9, alpha: 0.65, lift: 0.04, loose: 0.25 };
  for (const [y, w] of [[-111.6, 11.4], [-102.6, 9], [-97, 13.8], [-79.4, 13.6], [-66, 10]] as const) pencil(c, r, curve([[x - w, y - 0.8], [x, y + 1.6], [x + w, y - 0.8]]), cut);
  for (let k = -2; k <= 2; k++) {
    const lx = x + k * 5.3;
    const y = -80.5 + (2 - Math.abs(k)) * 0.8;
    pencil(c, r, curve([[lx, y], [lx - 2.6, y - 6], [lx + 0.6, y - 12], [lx + 2.6, y - 6], [lx, y]]), cut);
    pencil(c, r, [[lx, y - 2], [lx + 0.3, y - 8]], cut);
  }
  pencil(c, r, curve(half.slice(2, 13).map(([a, y]): Pt => [x + a, y])), { alpha: 0.5, width: 1 });
}

const bowl = (c: Ctx, r: Rng, x: number, y: number, w: number, h: number, colour: string): void => {
  wash(c, r, curve([[x - w, y - h], [x + w, y - h], [x + w * 0.74, y - h * 0.35], [x + w * 0.4, y], [x - w * 0.4, y], [x - w * 0.74, y - h * 0.35]], true, 4), colour, { loose: 0.4, wet: 0.6, shade: 'left' });
};

function drawCounter(c: Ctx, r: Rng): void {
  const wood = INK.walnut;
  const wheel = (x: number) => {
    pencil(c, r, oval(x, -18, 16.5, 17), { colour: INK.walnutDark, width: 4, alpha: 0.95, closed: true, lift: 0.01, loose: 0.6 });
    for (let k = 0; k < 6; k++) {
      const a = k * 1.047 + 0.3;
      pencil(c, r, [[x, -18], [x + Math.cos(a) * 15, -18 + Math.sin(a) * 15]], { colour: INK.walnutDark, width: 2, alpha: 0.85, lift: 0, loose: 0.4 });
    }
    wash(c, r, oval(x, -18, 3.6, 3.8, 10), INK.walnutDark, { loose: 0.4 });
  };
  wash(c, r, rect(-105, TOP + 6, 223, 38), INK.walnutDark, { loose: 0.6 });
  for (const [x0, w] of [[-104, 50], [-53, 44], [-8, 56], [49, 34], [84, 33]] as const) {
    wash(c, r, rect(x0, TOP + 5, w, 40 + r() * 1.5), mix(wood, r() < 0.5 ? INK.clay : INK.walnutDark, 0.08 + r() * 0.16), { loose: 0.9, shade: 'top', wet: 0.9 });
    pencil(c, r, curve([[x0 + 7, -46 + r() * 8], [x0 + w * 0.5, -45 + r() * 9], [x0 + w - 7, -44 + r() * 8]]), { alpha: 0.18, lift: 0.3, width: 1 });
  }
  wash(c, r, rect(-106, -21, 226, 5), INK.walnutDark, { loose: 0.8 });
  wheel(-74);
  wheel(82);
  wash(c, r, [[-114, TOP - 0.5], [126, TOP], [126, TOP + 6.5], [-114, TOP + 7]], lighter(wood, 0.2), { loose: 0.8 });
  pencil(c, r, [[-113, TOP + 7.5], [125, TOP + 7]], { alpha: 0.55, width: 1.5 });
  // a folded cloth over the edge
  const cloth = curve([[-52, TOP - 1], [-14, TOP - 1.4], [-13, TOP + 21], [-33, TOP + 23.5], [-52, TOP + 21]], true, 3);
  wash(c, r, cloth, mix(INK.rose, INK.plaster, 0.45), { loose: 0.7, wet: 0.7 });
  pencil(c, r, curve([[-51, TOP + 17], [-33, TOP + 19], [-14, TOP + 17]]), { colour: INK.plum, width: 1.4, alpha: 0.55, loose: 0.4 });
  for (let x = -48; x < -15; x += 5.5) pencil(c, r, curve([[x, TOP + 14.5], [x + 2.4, TOP + 11], [x + 4.6, TOP + 14.6]]), { colour: INK.plum, width: 1, alpha: 0.5, lift: 0, loose: 0.3 });
  // almonds, heaped a little to one side
  for (let i = 0; i < 17; i++) {
    const t = r() * 2 - 1;
    const ax = -84 + t * 11;
    const ay = TOP - 11 - (1 - t * t) * r() * 7;
    const a = r() * 3;
    const pts = curve([[-2.9, 0], [0, -1.7], [2.7, 0], [0, 1.7]], true, 3).map(([px, py]): Pt => [ax + px * Math.cos(a) - py * Math.sin(a), ay + px * Math.sin(a) + py * Math.cos(a)]);
    wash(c, r, pts, mix(INK.ochre, INK.walnut, 0.3 + r() * 0.4), { loose: 0.3, wet: 0.4 });
  }
  bowl(c, r, -84, TOP, 16, 11.5, mix(INK.slate, INK.plaster, 0.42));
  pencil(c, r, curve([[-97.6, TOP - 7.6], [-84, TOP - 6.4], [-70.4, TOP - 7.6]]), { colour: INK.denim, width: 1.5, alpha: 0.6, loose: 0.3 });
  // little handleless cups, washed and turned over
  for (const [x, y] of [[-42, 0], [-31, 0], [-20, 0], [-36.6, -7.4], [-25.4, -7.4]]) {
    wash(c, r, [[x - 2.2, TOP - 7.6 + y], [x, TOP - 7.8 + y], [x + 2.2, TOP - 7.6 + y], [x + 3.4, TOP - 5.6 + y], [x + 5, TOP - 0.4 + y], [x, TOP - 0.2 + y], [x - 5, TOP - 0.4 + y], [x - 3.4, TOP - 5.6 + y]], mix(INK.plaster, INK.snow, 0.3), { loose: 0.25, wet: 0.5, shade: 'left' });
    pencil(c, r, [[x - 2.6, TOP - 8.2 + y], [x + 2.6, TOP - 8.3 + y]], { colour: darker(INK.plaster, 0.3), width: 1.3, alpha: 0.8, lift: 0, loose: 0.2 });
    pencil(c, r, [[x - 4, TOP - 2.6 + y], [x + 4, TOP - 2.6 + y]], { colour: INK.denim, width: 0.9, alpha: 0.55, loose: 0.2 });
  }
  snowCap(c, r, -115, TOP, -101, TOP, 4);
  drift(c, r, -112, -52, 10);
  drift(c, r, 52, 126, 12);
}

function drawAwning(c: Ctx, r: Rng): void {
  const cloth = mix(INK.ochre, INK.plaster, 0.5);
  const hem = curve([[134, -152], [104, -145], [74, -151], [44, -144], [12, -150], [-22, -143], [-56, -149], [-90, -143], [-127, -150]]);
  wash(c, r, [[-110, -187], [0, -183], [120, -190], ...hem], cloth, { loose: 1, shade: 'left' });
  for (const [t, w] of [[-96, 15], [-52, 14], [-9, 15], [35, 14], [79, 15]] as const) {
    const k = 1.1;
    wash(c, r, [[t, -186], [t + w, -186], [t * k + w * 1.15, -148], [t * k, -147]], mix(INK.rose, cloth, 0.35), { loose: 0.8, wet: 0.5, body: 0.5, noEdge: true });
  }
  pencil(c, r, hem, { alpha: 0.5, width: 1.4 });
  // snow sagging the cloth, sliding a little near the middle
  wash(c, r, curve([
    [-116, -184], [-98, -196], [-50, -199], [2, -195], [58, -201], [108, -199], [126, -187],
    [124, -172], [98, -165], [70, -172], [38, -166], [6, -161], [-28, -169], [-62, -164], [-98, -170],
  ], true), INK.snow, { loose: 1.1, wet: 0.4, shade: 'bottom', noEdge: true });
  pencil(c, r, curve([[-116, -183], [-98, -196], [-50, -199], [2, -195], [58, -201], [108, -199], [126, -187]]), { alpha: 0.34, lift: 0.2 });
  pencil(c, r, curve([[-98, -170], [-62, -164], [-28, -169], [6, -161], [38, -166], [70, -172], [98, -165]]), { alpha: 0.22, lift: 0.3, width: 1 });
}

export function createKahwa(): StallParts {
  const view = new Container();
  const glow = new Container();
  const motion = new Motion();

  const body = part([24, -104, 64, 60], 104, drawBody);
  const head = new Container();
  const eyes = eyesAt([46.9, -106], [54, -106.4], 106);
  head.addChild(part([36, -130, 36, 50], 105, drawHead), eyes);
  head.pivot.set(54, -94);
  head.position.set(54, -94);

  const look = { upper: 17, fore: 15, sleeve: GREY, skin: SKIN, thick: 6.4 };
  const near = new Arm([41, -86], look, 1, RESTS[0], 110);
  const far = new Arm([69, -86], look, -1, RESTS[1], 114);

  const cup = part([-8, -7, 16, 14], 118, (c, r) => {
    wash(c, r, curve([[-5.4, -4.6], [5.4, -4.6], [3.6, 4], [-3.6, 4]], true, 4), mix(INK.plaster, INK.snow, 0.5), { loose: 0.3, wet: 0.4, shade: 'left' });
    wash(c, r, oval(0, -4.2, 4.4, 1.3, 10), INK.ochre, { loose: 0.2, wet: 0.3, noEdge: true });
    pencil(c, r, [[-4.2, -0.6], [4.2, -0.6]], { colour: INK.denim, width: 1, alpha: 0.6, lift: 0, loose: 0.2 });
  }, [0, 0]);
  cup.alpha = 0;
  const stream = part([TAP[0] - 3, TAP[1], 6, 10], 119, (c, r) => {
    pencil(c, r, [[TAP[0], TAP[1]], [TAP[0] + 0.3, TAP[1] + 8]], { colour: INK.ochre, width: 1.5, alpha: 0.9, lift: 0, loose: 0.2 });
  }, TAP);
  stream.scale.y = 0;

  const steam = wisp([104, -136], 44, 0.95, mix(INK.snow, INK.slate, 0.12), 3);
  const lamp = lantern([-30, -146], 120);
  view.addChild(
    part([-140, -182, 280, 196], 101, drawBack), body, head,
    part([-130, -86, 276, 100], 102, drawCounter), part([70, -140, 64, 84], 103, drawSamovar),
    stream, far.view, near.view, cup, lamp.view, part([-138, -212, 280, 76], 107, drawAwning), steam.view,
  );
  glow.addChild(lamp.glow);

  const blink = blinker(eyes, 5);
  /** 0: the cup is in the hand by the samovar. 1: in the hand he offers it with. */
  let passed = 0;
  const turn = (to: number, dur: number) => {
    const from = head.rotation;
    const x = head.x;
    return motion.run(dur, (k) => { head.rotation = lerp(from, to, ease(k)); head.x = lerp(x, 54 + to * 14, ease(k)); });
  };

  return {
    prompt: 'have some kahwa', view, glow,
    async offer() {
      passed = 0;
      void turn(0.07, 0.4);
      void motion.run(0.3, (k) => { cup.alpha = k; });
      await far.move(motion, UNDER_TAP, 0.5, 4, 1);
      await motion.run(0.12, (k) => { stream.scale.y = k; });
      await motion.run(0.62, (k) => { cup.rotation = -0.16 * Math.sin(k * Math.PI); });
      void motion.run(0.12, (k) => { stream.scale.y = 1 - k; });
      // Both hands meet, and the cup changes over.
      void near.move(motion, [51, -71], 0.45);
      void motion.run(0.55, (k) => { passed = ease(k); });
      await far.move(motion, [59, -71], 0.45, 2);
      void turn(-0.09, 0.5);
      void far.move(motion, RESTS[1], 0.6, 0, -1);
      await near.move(motion, OFFER, 0.6, 3, -1);
    },
    async settle() {
      await motion.run(0.45, (k) => { cup.alpha = 1 - k; });
      void turn(0, 0.9);
      await near.move(motion, RESTS[0], 0.8, 0, 1);
    },
    update(f) {
      motion.update(f.dt);
      cup.position.set(lerp(far.hand[0] + 6, near.hand[0] - 4, passed), lerp(far.hand[1], near.hand[1], passed) - 3);
      blink(f.dt);
      steam.update(f);
      lamp.update(f);
    },
  };
}
