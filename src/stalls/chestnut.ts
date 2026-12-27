import { Container } from 'pixi.js';
import type { Pt } from '../core/types';
import { curve, oval, pencil, rect, snowCap, wash, type Ctx, type Rng } from '../paint/brush';
import { INK, darker, lighter, mix } from '../paint/palette';
import { Arm, Motion, blinker, blush, drift, ease, eyesAt, lampStrength, lantern, lerp, part, shadowOnSnow, wisp, type StallParts } from './kit';

const GOWN = mix(INK.plum, INK.walnut, 0.35);
const SHAWL = mix(INK.sage, INK.plaster, 0.22);
const SKIN = INK.skin;
const NUT = mix(INK.walnutDark, INK.copper, 0.3);
const IRON = mix(INK.slate, INK.line, 0.72);
const PAPER = mix(INK.paper, INK.ochre, 0.24);
/** Middle of the pan. */
const PAN: Pt = [49, -34];
const RESTS: [Pt, Pt] = [[61, -45], [68, -41]];
const OFFER: Pt = [55, -66];

function nut(c: Ctx, r: Rng, x: number, y: number, size = 3): void {
  const a = (r() - 0.5) * 1.2;
  const turn = ([px, py]: Pt): Pt => [x + px * Math.cos(a) - py * Math.sin(a), y + px * Math.sin(a) + py * Math.cos(a)];
  const tone = mix(NUT, INK.copper, r() * 0.4);
  wash(c, r, curve([[-size, size * 0.3], [-size * 0.5, -size * 0.6], [0, -size], [size * 0.6, -size * 0.6], [size, size * 0.3], [0, size * 0.75]], true, 3).map(turn), tone, { loose: 0.3, wet: 0.5 });
  pencil(c, r, ([[-size * 0.3, -size * 0.35], [size * 0.3, -size * 0.25]] as Pt[]).map(turn), { colour: lighter(tone, 0.65), width: 1, alpha: 0.7, lift: 0, loose: 0.2 });
}

/** A twist of paper; open end up, tip at (x, y). */
function cone(c: Ctx, r: Rng, x: number, y: number, h: number, w: number, lean = 0): void {
  wash(c, r, [[x + lean - w, y - h], [x + lean + w, y - h - 1.5], [x + 0.9, y], [x - 0.9, y]], PAPER, { loose: 0.4, wet: 0.5, shade: 'left' });
  pencil(c, r, [[x + lean + w * 0.35, y - h], [x + 0.4, y - 2]], { alpha: 0.35, width: 0.9, lift: 0.1, loose: 0.3 });
  pencil(c, r, [[x + lean - w, y - h], [x + lean + w, y - h - 1.5]], { alpha: 0.5, width: 1, lift: 0.05, loose: 0.3 });
}

function drawUmbrella(c: Ctx, r: Rng): void {
  const cloth = mix(INK.slate, INK.line, 0.42);
  // The pole is pushed into the snow at a slant.
  wash(c, r, [[77, -186], [80.4, -187], [130, -2], [125.6, -2]], INK.walnutDark, { loose: 0.6 });
  // underside, then the canopy
  const rim: Pt[] = [[16, -141], [33, -146], [52, -152], [80, -155], [108, -160], [128, -162], [146, -163]];
  const inside: Pt[] = [[16, -141], [40, -138.6], [82, -144], [124, -155], [146, -163]];
  wash(c, r, [...curve(rim), ...curve(inside.slice().reverse())], darker(cloth, 0.4), { loose: 0.7 });
  wash(c, r, [...curve(rim), ...curve([[146, -163], [120, -169], [80, -164], [44, -154], [16, -141]])], darker(cloth, 0.3), { loose: 0.4, noEdge: true });
  const lip: Pt[] = [];
  const ribs: Pt[] = [[16, -141], [41, -144], [71, -148.4], [101, -154], [127, -160], [146, -163]];
  ribs.slice(0, -1).forEach((a, i) => { const b = ribs[i + 1]; lip.push(a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 4.5]); });
  lip.push(ribs[ribs.length - 1]);
  const dome = curve([[146, -163], [128, -181], [100, -190], [74, -188], [46, -176], [26, -158], [16, -141]]);
  wash(c, r, [...curve(lip, false, 4), ...dome], cloth, { loose: 0.8, shade: 'left' });
  pencil(c, r, curve(inside), { colour: darker(cloth, 0.45), width: 2.6, alpha: 0.9, lift: 0, loose: 0.5 });
  for (const [a, b] of [[ribs[0], [30, -146]], [ribs[5], [132, -163]]] as [Pt, Pt][]) pencil(c, r, [a, b], { colour: darker(cloth, 0.3), width: 3, alpha: 1, lift: 0, loose: 0.4 });
  for (const p of ribs.slice(1, -1)) pencil(c, r, curve([[77, -188], [(77 + p[0] * 2) / 3 + (p[0] - 77) * 0.12, (-190 + p[1]) / 2 - 1], p]), { alpha: 0.5, width: 1, lift: 0.1 });
  wash(c, r, curve([[30, -161], [46, -181], [72, -196], [102, -198], [130, -188], [143, -171], [126, -173], [108, -169], [90, -174], [70, -166], [52, -167], [42, -158]], true), INK.snow, { loose: 0.9, wet: 0.4, shade: 'left', noEdge: true });
  pencil(c, r, curve([[30, -161], [46, -181], [72, -196], [102, -198], [130, -188], [143, -171]]), { alpha: 0.22, lift: 0.08 });
  pencil(c, r, [[77, -195], [75.6, -202]], { width: 2.4, alpha: 0.8, lift: 0, loose: 0.3 });
}

function drawScale(c: Ctx, r: Rng): void {
  const metal = darker(INK.ochre, 0.32);
  pencil(c, r, curve([[-17, -2], [-15.6, -60], [-16.6, -118], [-24, -131], [-40, -131], [-46, -123]]), { colour: INK.walnutDark, width: 3.4, alpha: 0.95, lift: 0, loose: 0.8 });
  const thread = { width: 0.9, alpha: 0.6, lift: 0.04, loose: 0.3 };
  pencil(c, r, [[-46, -123], [-46, -113]], { ...thread, width: 1.3 });
  // The beam never hangs quite level.
  pencil(c, r, [[-67, -110], [-46, -112.4], [-27, -115]], { colour: metal, width: 2.6, alpha: 0.95, lift: 0, loose: 0.3 });
  wash(c, r, [[-47.6, -112], [-44.4, -112.4], [-45.8, -104]], metal, { loose: 0.3 });
  for (const [x, y] of [[-67, -110], [-27, -115]]) {
    for (const o of [-8.6, 1.5, 8.6]) pencil(c, r, [[x, y], [x + o, y + 27]], thread);
    if (x < -40) for (const o of [-4, 1.6, 6]) nut(c, r, x + o, y + 25.4, 2.7);
    wash(c, r, curve([[x - 10, y + 27], [x, y + 28], [x + 10, y + 26.6], [x + 6, y + 32], [x - 6, y + 32.4]], true, 4), metal, { loose: 0.4, wet: 0.7, shade: 'left' });
  }
}

function drawCrate(c: Ctx, r: Rng): void {
  shadowOnSnow(c, r, 8, 128);
  const wood = lighter(INK.walnut, 0.12);
  for (const x of [-112, -31]) wash(c, r, rect(x, -28, 7, 27), INK.walnutDark, { loose: 0.6 });
  for (const y of [-28, -15.5]) {
    wash(c, r, rect(-115, y, 95, 10.5), mix(wood, INK.clay, r() * 0.2), { loose: 0.8, shade: 'left' });
    pencil(c, r, curve([[-108, y + 6], [-70, y + 4.4], [-28, y + 6.4]]), { alpha: 0.2, lift: 0.3, width: 1 });
    pencil(c, r, [[-114, y + 11], [-21, y + 11]], { alpha: 0.45 });
  }
  // a jute sack with its mouth rolled down
  const jute = mix(INK.ochre, INK.plaster, 0.38);
  wash(c, r, curve([[-107, -50], [-98, -59], [-82, -65.5], [-66, -60], [-52, -50], [-80, -44]], true), darker(NUT, 0.35), { loose: 0.8 });
  for (let i = 0; i < 46; i++) {
    const t = r() * 2 - 1;
    nut(c, r, -80 + t * 24, -50 - (1 - t * t) * 16 * (1 - i / 46), 3.1);
  }
  wash(c, r, curve([[-109, -51], [-80, -47], [-51, -51], [-49, -38], [-54, -28], [-107, -28], [-111, -38]], true), jute, { loose: 0.9, shade: 'left' });
  wash(c, r, curve([[-111, -55], [-96, -50.4], [-80, -49], [-62, -50.6], [-49, -55], [-48, -50], [-62, -44.6], [-80, -43], [-98, -44.8], [-112, -50]], true), lighter(jute, 0.25), { loose: 0.7 });
  for (let i = 0; i < 6; i++) pencil(c, r, curve([[-104 + i * 9, -41], [-103 + i * 9, -36], [-104.6 + i * 9.4, -31]]), { alpha: 0.2, width: 0.9, lift: 0.3 });
  // paper twists waiting in a tin
  for (const [x, lean] of [[-36, -4], [-29, 3], [-33, 0]] as const) cone(c, r, x, -34, 19, 5, lean);
  wash(c, r, rect(-41, -41, 16, 13), INK.tin, { loose: 0.5, shade: 'left' });
  pencil(c, r, [[-41, -38], [-25, -38]], { alpha: 0.4, width: 1 });
  snowCap(c, r, -47, -28, -41, -28, 3);
  drift(c, r, -120, -66, 9);
  drift(c, r, -40, -8, 7);
}

function drawBrazier(c: Ctx, r: Rng): void {
  const [x, y] = PAN;
  const clay = mix(INK.brick, INK.copper, 0.25);
  // melted patch, because the fire has been going since noon
  wash(c, r, oval(x, -2, 33, 6), mix(INK.walnut, INK.snowDeep, 0.55), { body: 0.5, wet: 0.6, noEdge: true, loose: 1.6 });
  wash(c, r, curve([[x - 22, y + 3], [x + 22, y + 3], [x + 19, -15], [x + 12, -5], [x + 14, -1], [x - 14, -1], [x - 12, -5], [x - 19, -15]], true, 4), clay, { loose: 0.8, shade: 'left' });
  wash(c, r, curve([[x - 10, -9], [x - 9, -19], [x, -23], [x + 9, -19], [x + 10, -9]], false).concat([[x, -8]]), darker(clay, 0.75), { loose: 0.5, shade: 'top' });
  for (const [ex, ey] of [[-6, -10.6], [-1.4, -11.6], [3.6, -10.4], [7, -11.4], [1, -9.4]]) wash(c, r, oval(x + ex, ey, 2.7, 2, 8), mix(INK.copper, INK.line, 0.4), { loose: 0.5, wet: 0.4 });
  pencil(c, r, curve([[x - 20.4, -23], [x - 14, -25], [x - 11, -24.6]]), { alpha: 0.4 });
  pencil(c, r, curve([[x + 12, -25], [x + 16, -25.6], [x + 20, -23.6]]), { alpha: 0.4 });
  // pan
  wash(c, r, curve([[x - 28, y - 1], [x - 21, y + 5.6], [x, y + 8], [x + 21, y + 5.6], [x + 28, y - 1], [x, y - 5]], true, 5), IRON, { loose: 0.5, wet: 0.8 });
  wash(c, r, oval(x, y - 1.4, 26, 5.4), darker(IRON, 0.3), { loose: 0.5, wet: 0.6 });
  for (let i = 0; i < 26; i++) {
    const a = r() * 6.3;
    const d = Math.sqrt(r());
    nut(c, r, x + Math.cos(a) * d * 20, y - 3 + Math.sin(a) * d * 2.6 - (1 - d) * 3.4, 2.9);
  }
  pencil(c, r, curve([[x - 28, y - 1], [x - 21, y + 5.6], [x, y + 8], [x + 21, y + 5.6], [x + 28, y - 1]]), { alpha: 0.5, width: 1.2 });
}

function drawBody(c: Ctx, r: Rng): void {
  // stool, just its legs and a corner of the seat
  for (const [a, b] of [[94, 91], [118, 121]]) wash(c, r, [[a - 2, -20], [a + 2.6, -20], [b + 2, -1], [b - 1.6, -1]], INK.walnutDark, { loose: 0.5 });
  wash(c, r, rect(89, -23, 35, 5), INK.walnut, { loose: 0.6 });
  // boots
  for (const x of [73, 82]) wash(c, r, curve([[x + 5, -10], [x + 6, -1], [x - 6, -0.6], [x - 7.4, -3.6], [x - 1.4, -5.6], [x - 0.6, -10]], true, 4), darker(INK.walnutDark, 0.3), { loose: 0.4, wet: 0.5 });
  // gown: lap and skirts
  wash(c, r, curve([[88, -58], [82, -42], [72, -34], [68, -26], [68, -8], [80, -6], [95, -9], [112, -11], [121, -13], [120, -30], [114, -52], [102, -62]], true), GOWN, { loose: 1, shade: 'left' });
  pencil(c, r, curve([[70, -31], [72, -20], [70, -9]]), { alpha: 0.42 });
  pencil(c, r, curve([[84, -33], [88, -22], [85, -9]]), { alpha: 0.32 });
  pencil(c, r, curve([[69, -11.6], [82, -10], [98, -12.6], [118, -16]]), { colour: lighter(GOWN, 0.5), width: 1.7, alpha: 0.65, loose: 0.4 });
}

/** The shawl over head and shoulders, with her face looking out of it. */
function drawHead(c: Ctx, r: Rng): void {
  wash(c, r, curve([[86, -75], [82, -64], [83, -52], [96, -42], [112, -36], [122, -31], [121, -44], [115, -60], [106, -76]], true), SHAWL, { loose: 0.8, shade: 'left' });
  // face, set back inside
  wash(c, r, curve([[82, -83], [81, -76], [82.4, -68.6], [88, -64.4], [95, -67], [98, -77], [94, -87], [86, -88]], true, 5), SKIN, { loose: 0.4, wet: 0.4 });
  wash(c, r, curve([[82.4, -83], [87, -86.6], [94, -84], [95, -89], [88, -91], [82, -88]], true, 5), mix(INK.hair, INK.slate, 0.42), { loose: 0.5, wet: 0.5 });
  pencil(c, r, curve([[92.4, -87.6], [89.6, -86.4], [87.2, -86]]), { colour: INK.snowShade, width: 0.8, alpha: 0.5, lift: 0, loose: 0.2 });
  wash(c, r, curve([[83.6, -78.4], [80.8, -75], [81.2, -73.8], [84.2, -73.8]], true, 4), darker(SKIN, 0.05), { loose: 0.3, wet: 0.2, noEdge: true });
  const line = { colour: darker(SKIN, 0.6), width: 0.9, alpha: 0.7, lift: 0, loose: 0.2 };
  pencil(c, r, curve([[82.6, -78], [80.7, -75.2], [81.2, -73.8], [83, -73.6]]), line);
  pencil(c, r, curve([[82.4, -69.8], [84.6, -69], [87.6, -70]]), { ...line, colour: darker(INK.rose, 0.45), width: 1.2 });
  pencil(c, r, curve([[82, -81.8], [83.4, -82.4], [84.4, -82]]), { ...line, colour: INK.hair });
  pencil(c, r, curve([[88, -82.2], [90, -83], [92, -82]]), { ...line, colour: INK.hair });
  blush(c, r, [90.4, -73.4], 3);
  // hood, wrapping round and crossing under the chin
  const hood: Pt[] = [
    [80.6, -84], [82.6, -93], [91, -98.4], [101, -95], [108, -84], [110, -70], [107, -58], [94, -50], [82, -53],
    [80.6, -59], [86, -61.6], [93.4, -65.4], [96, -74], [94.6, -83], [89, -89], [84, -87.6],
  ];
  wash(c, r, curve(hood, true, 5), SHAWL, { loose: 0.6, shade: 'left' });
  pencil(c, r, curve([[81.4, -84.6], [84, -88.6], [89.6, -90], [95.6, -83.4], [97, -74], [94, -64.6], [86, -60.8]]), { alpha: 0.5, width: 1.2, loose: 0.4 });
  // woven edge: a rose line and small ticks
  pencil(c, r, curve([[83, -89.8], [90, -92], [97.4, -84.6], [99.2, -74], [96, -63], [86, -58]]), { colour: INK.rose, width: 1.6, alpha: 0.85, loose: 0.3, lift: 0.04 });
  pencil(c, r, curve([[104, -84], [106.4, -72], [103, -60]]), { alpha: 0.24 });
  pencil(c, r, curve([[98, -50], [108, -46], [119, -37]]), { alpha: 0.32 });
  pencil(c, r, curve([[86, -48], [98, -39.4], [120, -30]]), { colour: INK.rose, width: 1.6, alpha: 0.75, loose: 0.4 });
  for (let i = 0; i < 9; i++) pencil(c, r, [[92 + i * 3.4, -42.4 + i * 1.3], [90.6 + i * 3.4, -38 + i * 1.3]], { colour: lighter(SHAWL, 0.2), width: 1, alpha: 0.8, lift: 0, loose: 0.3 });
}

export function createChestnut(): StallParts {
  const view = new Container();
  const glow = new Container();
  const motion = new Motion();

  // Everything above the lap leans together from the hips.
  const upper = new Container();
  upper.pivot.set(106, -26);
  upper.position.set(106, -26);
  const eyes = eyesAt([83.4, -78.8], [89.6, -79], 206);
  const look = { upper: 16, fore: 14, sleeve: lighter(GOWN, 0.08), skin: SKIN, thick: 5.4 };
  const near = new Arm([89, -53], look, -1, RESTS[0], 210);
  const far = new Arm([87, -52], look, -1, RESTS[1], 214);

  const ladle = part([-5, -5, 42, 10], 218, (c, r) => {
    pencil(c, r, [[2, 0], [35, 0]], { colour: INK.walnutDark, width: 2.2, alpha: 0.95, lift: 0, loose: 0.3 });
    wash(c, r, oval(0.6, 0, 4.4, 2.6, 10), IRON, { loose: 0.4 });
  }, [0, 0]);
  const LADLE: { at: Pt; turn: number } = { at: [PAN[0] - 13, PAN[1] - 4], turn: -0.62 };
  const paperCone = part([-9, -14, 18, 26], 220, (c, r) => {
    for (const [x, y] of [[-3, -8], [2.6, -8.6], [0, -10]]) nut(c, r, x, y, 2.7);
    cone(c, r, 0, 10, 17, 5.6);
  }, [0, 0]);
  paperCone.alpha = 0;
  const loose = [0, 1, 2].map((i) => part([-5, -5, 10, 10], 222 + i, (c, r) => nut(c, r, 0, 0, 2.9), [0, 0]));

  const smoke = wisp([PAN[0] - 4, PAN[1] - 8], 46, 0.8, mix(INK.snow, INK.slate, 0.3), 6);
  const lamp = lantern([112, -152], 230);
  const face = part([74, -104, 54, 78], 205, drawHead);
  upper.addChild(far.view, paperCone, near.view, face, eyes);
  view.addChild(
    part([-136, -142, 280, 156], 201, (c, r) => { drawScale(c, r); drawCrate(c, r); }),
    part([8, -208, 146, 210], 202, drawUmbrella), lamp.view,
    part([62, -66, 66, 70], 204, drawBody), part([14, -48, 72, 56], 203, drawBrazier),
    ...loose, ladle, smoke.view, upper,
  );

  const embers = part([PAN[0] - 14, -20, 28, 16], 232, (c, r) => {
    const hot = mix(mix(INK.copper, INK.rose, 0.3), INK.lamp, 0.16);
    wash(c, r, oval(PAN[0], -11.6, 11, 5), hot, { loose: 0.8, wet: 0, body: 0.2, noEdge: true });
    for (const [x, y, s] of [[-6, -10.6, 1.9], [-1.4, -11.8, 2.2], [3.6, -10.4, 1.8], [7, -11.4, 1.4]]) wash(c, r, oval(PAN[0] + x, y, s, s * 0.7, 8), hot, { loose: 0.4, wet: 0.2, body: 0.85, noEdge: true });
  });
  glow.addChild(lamp.glow, embers);

  const blink = blinker(eyes, 9);
  let stir = 0;
  let stirring = 0;
  let holding = 0;
  const lean = (to: number, dur: number) => {
    const from = upper.rotation;
    return motion.run(dur, (k) => { upper.rotation = lerp(from, to, ease(k)); });
  };

  return {
    prompt: 'share some chestnuts', view, glow,
    async offer() {
      void lean(-0.03, 0.4);
      void near.move(motion, [84, -40], 0.4);
      void motion.run(0.4, (k) => { holding = ease(k); });
      await far.move(motion, [66, -52], 0.4, 2);
      await motion.run(0.95, (k) => {
        stirring = Math.sin(k * Math.PI);
        stir = ease(k) * Math.PI * 4;
      });
      // The paper comes up from her lap and the ladle tips into it.
      void motion.run(0.25, (k) => { paperCone.alpha = k; });
      await near.move(motion, [70, -50], 0.4);
      void motion.run(0.4, (k) => { holding = 1 - ease(k); });
      void far.move(motion, RESTS[1], 0.5);
      void lean(-0.1, 0.55);
      await near.move(motion, OFFER, 0.6, 2);
    },
    async settle() {
      await motion.run(0.45, (k) => { paperCone.alpha = 1 - k; });
      void lean(0, 0.9);
      await near.move(motion, RESTS[0], 0.85);
    },
    update(f) {
      motion.update(f.dt);
      if (stirring > 0) far.to([66 + Math.cos(stir) * 5 * stirring, -52 + Math.sin(stir) * 1.6 * stirring]);
      const grip = upper.toGlobal({ x: far.hand[0] + 1, y: far.hand[1] });
      const local = view.toLocal(grip);
      const bowl: Pt = [PAN[0] - 6 + Math.cos(stir) * 9 * stirring, PAN[1] - 3.5 + Math.sin(stir) * 2 * stirring];
      const aim = Math.atan2(local.y - bowl[1], local.x - bowl[0]);
      ladle.position.set(lerp(LADLE.at[0], bowl[0], holding), lerp(LADLE.at[1], bowl[1], holding));
      ladle.rotation = lerp(LADLE.turn, aim, holding);
      loose.forEach((n, i) => {
        const a = i * 2.1 + stir * 0.5;
        n.position.set(PAN[0] + Math.cos(a) * (9 + i * 3), PAN[1] - 5 + Math.sin(a) * 2);
        n.rotation = stir * (0.3 + i * 0.1);
      });
      paperCone.position.set(near.hand[0] - 2, near.hand[1] - 3);
      paperCone.rotation = -0.12 - upper.rotation;
      if (!f.calm) face.rotation = Math.sin(f.t * 0.31) * 0.004;
      blink(f.dt);
      smoke.update(f);
      lamp.update(f);
      const breath = f.calm ? 0 : Math.sin(f.t * 0.8) * 0.08 + Math.sin(f.t * 1.31) * 0.05;
      embers.alpha = Math.min(1, 0.25 + lampStrength(f.light) * 0.6) * (0.86 + breath);
    },
  };
}
