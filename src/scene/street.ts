import { Container, Graphics, Sprite, type Texture } from 'pixi.js';
import { GROUND, PLACE, type Frame, type Street } from '../core/types';
import { curve, oval, paint, pencil, rng, wash, type Pt } from '../paint/brush';
import { INK, darker, lighter, mix, rgba } from '../paint/palette';
import { createFront } from './front';
import { createGround, melt } from './ground';
import { archShape, drawHouse, drawLeaf, houseHeight, lattice, type HouseInfo, type HouseOpts, type Opening } from './house';
import { createCat } from './cat';
import { LAMP, firewood, lampPost, pigeon, shovel, sledge, stoneWall } from './props';
import { createSky } from './sky';
import { TREE, treeTexture } from './tree';

/** Houses are drawn small and enlarged, so that a door suits a person 122 units tall. */
const S = 1.5;
const FROM = -300;
const TO = PLACE.end + 700;

interface Plot extends HouseOpts {
  /** Left wall and width between walls, in world units. */
  x: number;
  wide: number;
  seed: number;
  /** Stretch and lean, so floors never line up from one house to the next. */
  tall: number;
  tilt?: number;
  /** Which of its windows have someone home. Upper storeys only: lamplight lies over passers-by. */
  lit?: number[];
}

const clay = mix(mix(INK.clay, INK.ochre, 0.3), INK.plaster, 0.4);
const pale = mix(INK.plaster, INK.hill, 0.22);

const PLOTS: Plot[] = [
  { x: -290, wide: 330, seed: 21, tall: 0.96, wall: clay, bays: 3, storeys: 2, plan: ['w.w', 'wDp'], tilt: 0.004 },
  { x: 92, wide: 345, seed: 5, tall: 1.02, wall: INK.brick, bays: 3, storeys: 2, plan: ['bbw', 'pDw'], hang: 'chillies', tilt: -0.005, lit: [3, 4] },
  { x: 470, wide: 300, seed: 9, tall: 0.95, wall: INK.plaster, timber: INK.walnutDark, bays: 2, storeys: 2, plan: ['w.p', '.c'], roof: 'gable', braced: true, tilt: 0.006, lit: [1] },
  { x: 808, wide: 400, seed: 14, tall: 1.0, wall: mix(INK.brick, INK.clay, 0.4), bays: 3, storeys: 3, plan: ['.bb', 'w.pw', 'c.Dw'], hang: 'rug', tilt: 0.003, lit: [6, 7] },
  { x: 1290, wide: 310, seed: 33, tall: 0.97, wall: pale, timber: INK.walnut, bays: 2, storeys: 2, plan: ['bb', 'Dw'], tilt: -0.004, lit: [1, 2] },
  { x: 1650, wide: 330, seed: 27, tall: 1.04, wall: INK.brick, timber: INK.walnutDark, bays: 2, storeys: 2, plan: ['w.w', 's.'], roof: 'gable', tilt: 0.005 },
  { x: 2070, wide: 415, seed: 38, tall: 0.96, wall: clay, bays: 3, storeys: 3, plan: ['pcww', 'w..c', '.cD.'], tilt: -0.003, lit: [2] },
  { x: 2526, wide: 236, seed: 46, tall: 1.03, wall: INK.plaster, timber: INK.walnut, bays: 2, storeys: 2, plan: ['wp', 'D.'], roof: 'gable', tilt: 0.004, lit: [0] },
  { x: 4398, wide: 292, seed: 52, tall: 0.95, wall: mix(INK.brick, INK.clay, 0.3), timber: INK.walnutDark, bays: 2, storeys: 2, plan: ['c.w', '.D'], roof: 'gable', tilt: -0.004, lit: [1] },
  { x: 5136, wide: 320, seed: 58, tall: 1.02, wall: pale, bays: 2, storeys: 3, plan: ['bb', 'w.w', 'c.D'], tilt: 0.004, lit: [1] },
  { x: 5500, wide: 300, seed: 63, tall: 0.97, wall: INK.brick, bays: 3, storeys: 2, plan: ['w.w', 'Dw'] },
];
const HOME: HouseOpts & { wide: number; seed: number } = { wide: 372, seed: 12, wall: mix(INK.plaster, INK.clay, 0.4), bays: 3, storeys: 2, plan: ['w.T.', 'pGw'] };

function house(o: HouseOpts, wide: number, seed: number): { tex: Texture; info: HouseInfo } {
  const w = wide / S + 68;
  let info!: HouseInfo;
  const tex = paint(w * S, houseHeight(o.storeys) * S, seed, (c) => {
    c.scale(S, S);
    info = drawHouse(c, rng(seed), w, o);
  });
  return { tex, info };
}

/** Lamplight through a lattice: the bars stay dark. */
function pane(o: Opening, seed: number): Texture {
  const w = (o.w + 4) * S;
  const h = (o.h + 6) * S;
  return paint(w, h, seed, (c, r) => {
    c.scale(S, S);
    const here: Opening = { x: o.w / 2 + 2, y: o.h / 2 + 3, w: o.w - 2, h: o.h - 2 };
    wash(c, r, archShape(here), mix(mix(INK.lamp, INK.rose, 0.3), INK.copper, 0.12), { loose: 0.5, wet: 0.9, shade: 'top', noEdge: true });
    c.globalCompositeOperation = 'destination-out';
    lattice(c, r, here, INK.line, 0.85);
  });
}

/** Two people at their window, heads together. Plain shapes, so they suit whichever looks were chosen. */
function pair(): [Texture, Texture] {
  const tone = darker(mix(INK.walnutDark, INK.plum, 0.25), 0.62);
  const one = (seed: number, body: Pt[], head: Pt[]) => paint(76, 88, seed, (c, r) => {
    const o = { loose: 0.6, wet: 0.35, noEdge: true };
    wash(c, r, curve(body, true), tone, o);
    wash(c, r, curve(head, true), tone, o);
    // A breath of lamplight along the edge, so the two stay two where they overlap.
    pencil(c, r, curve([...body.slice(1, 4), ...head.slice(1, 4)]), { colour: INK.copper, alpha: 0.36, width: 1, loose: 0.3, lift: 0.1 });
  });
  return [
    one(101, [[4, 92], [7, 62], [18, 50], [32, 43], [34, 34], [44, 34], [46, 43], [60, 50], [70, 62], [74, 92]], [[39, 40], [30, 34], [27, 22], [31, 10], [40, 6], [49, 11], [51, 23], [47, 35]]),
    one(102, [[8, 92], [11, 70], [20, 59], [31, 52], [32, 44], [42, 44], [43, 52], [55, 59], [65, 70], [68, 92]], [[37, 49], [28, 45], [24, 34], [27, 22], [37, 17], [47, 22], [50, 35], [46, 46]]),
  ];
}

const ease = (t: number): number => t * t * (3 - 2 * t);

export function createStreet(): Street {
  const lane = new Container();
  const glow = new Container();
  const sky = createSky();
  const front = createFront();
  const ground = createGround(FROM, TO);
  lane.addChild(ground.back);

  const put = (t: Texture, x: number, y = GROUND, flip = false): Sprite => {
    const s = new Sprite(t);
    s.anchor.set(0.5, 1);
    s.position.set(x, y);
    if (flip) s.scale.x = -1;
    lane.addChild(s);
    return s;
  };

  const haloTexture = paint(128, 128, 1, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [at, a] of [[0, 0.5], [0.3, 0.27], [0.65, 0.07], [1, 0]]) g.addColorStop(at, rgba(INK.lamp, a));
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  }, 0.5);
  /** Lights that follow the evening. Each breathes a little, never together. */
  const lamps: { s: Sprite; full: number; phase: number }[] = [];
  const light = (box: Container, t: Texture, x: number, y: number, full: number, w = t.width, h = t.height) => {
    const s = new Sprite(t);
    s.anchor.set(0.5);
    s.position.set(x, y);
    s.setSize(w, h);
    box.addChild(s);
    lamps.push({ s, full, phase: lamps.length * 1.7 });
  };

  // --- the square, behind everything else that stands on the ground ---
  const square = new Container();
  lane.addChild(square);
  const far = paint(900, 60, 72, (c, r) => {
    const crest = curve([[0, 40], [160, 22], [360, 27], [600, 16], [780, 26], [900, 42]]);
    wash(c, r, [...crest, [900, 70], [0, 70]], mix(INK.snow, INK.snowShade, 0.42), { wet: 0.4, loose: 1.4, noEdge: true });
    pencil(c, r, crest, { alpha: 0.18, lift: 0.5 });
    melt(c, 900, 60, 34);
  }, 1);
  for (const x of [2660, 3300, 3940]) {
    const s = new Sprite(far);
    s.position.set(x, GROUND - 62);
    square.addChild(s);
  }
  const wallA = stoneWall(430, 73);
  const wallB = stoneWall(330, 74);
  put(wallA, 2990, GROUND - 8);
  put(wallB, 3372, GROUND - 7);
  put(wallB, 4010, GROUND - 8, true);
  const birds = pigeon();
  put(birds, 3268, GROUND - 64);
  put(birds, 3311, GROUND - 65);
  lane.addChild(ground.bank(2790, 3040), ground.bank(3041, 3330), ground.bank(3352, 3560), ground.bank(3830, 4110));

  // --- houses ---
  for (const p of PLOTS) {
    const { tex, info } = house(p, p.wide, p.seed);
    const s = put(tex, p.x + p.wide / 2, GROUND + 2);
    s.rotation = p.tilt ?? 0;
    s.scale.y = p.tall;
    const box = new Container();
    box.position.copyFrom(s.position);
    box.rotation = s.rotation;
    box.scale.y = p.tall;
    glow.addChild(box);
    for (const i of p.lit ?? []) {
      const o = info.windows[i];
      const x = (o.x - info.w / 2) * S;
      const y = (o.y - info.h) * S;
      light(box, haloTexture, x, y, 0.3, o.w * S * 3.4, o.h * S * 2.6);
      light(box, pane(o, p.seed + i), x, y, 0.66);
    }
    const d = info.doors[0];
    const gapL = d ? p.x + (d.x - 34 - 30) * S : p.x + p.wide;
    const gapR = d ? p.x + (d.x - 34 + 30) * S : p.x + p.wide;
    if (gapL - p.x > 50) lane.addChild(ground.bank(p.x - 18, gapL));
    if (p.x + p.wide - gapR > 50) lane.addChild(ground.bank(gapR, p.x + p.wide + 16));
  }

  // --- home ---
  const home = house(HOME, HOME.wide, HOME.seed);
  const way = home.info.doors[0];
  const homeMid = PLACE.homeDoor + (home.info.w / 2 - way.x) * S;
  put(home.tex, homeMid, GROUND + 6 * S);
  const leafW = way.w * S;
  const leafH = way.h * S;
  const leaf = new Sprite(paint(leafW, leafH, 112, (c, r) => {
    c.scale(S, S);
    drawLeaf(c, r, way.w / 2, way.h, way.w, way.h, mix(INK.sage, INK.walnut, 0.3));
  }));
  leaf.anchor.set(0, 1);
  leaf.position.set(PLACE.homeDoor - leafW / 2, GROUND);
  lane.addChild(leaf);
  const homeL = homeMid - HOME.wide / 2;
  lane.addChild(ground.bank(homeL - 16, PLACE.homeDoor - 48), ground.bank(PLACE.homeDoor + 48, homeL + HOME.wide + 16));

  const T = home.info.windows.reduce((a, b) => (b.w > a.w ? b : a));
  const wx = homeMid + (T.x - home.info.w / 2) * S;
  const wy = GROUND + 6 * S + (T.y - home.info.h) * S;
  const theirs = new Container();
  theirs.position.set(wx, wy);
  const halo = new Sprite(haloTexture);
  halo.anchor.set(0.5);
  halo.setSize(T.w * S * 2.7, T.h * S * 2.6);
  const room = new Sprite(paint(T.w * S, T.h * S + 4, 113, (c, r) => {
    c.scale(S, S);
    wash(c, r, archShape({ x: T.w / 2, y: T.h / 2 + 1, w: T.w - 2, h: T.h - 2 }), mix(INK.lamp, INK.ochre, 0.18), { loose: 0.5, wet: 0.8, shade: 'top', noEdge: true });
  }));
  room.anchor.set(0.5);
  const shape = new Graphics().poly(archShape({ x: 0, y: 0, w: (T.w - 3) * S, h: (T.h - 3) * S }).flat()).fill(0xffffff);
  const two = new Container();
  const [taller, shorter] = pair().map((t) => {
    const s = new Sprite(t);
    s.anchor.set(0.5, 1);
    two.addChild(s);
    return s;
  });
  two.mask = shape;
  theirs.addChild(halo, room, shape, two);
  glow.addChild(theirs);

  // --- things left out in the lane ---
  put(firewood(), 556, GROUND - 2);
  const cat = createCat(578, GROUND - 74);
  lane.addChild(cat.view);
  put(sledge(), 1452, GROUND - 1).rotation = 0.07;
  put(shovel(), 1994, GROUND + 3);
  put(treeTexture(), 4170 + TREE.w / 2 - TREE.foot[0], GROUND + 12);
  lane.addChild(ground.bank(4070, 4262));

  const post = lampPost();
  const pool = paint(240, 40, 2, (c) => {
    c.scale(1, 40 / 240);
    const g = c.createRadialGradient(120, 120, 0, 120, 120, 120);
    g.addColorStop(0, rgba(INK.lamp, 0.4));
    g.addColorStop(1, rgba(INK.lamp, 0));
    c.fillStyle = g;
    c.fillRect(0, 0, 240, 240);
  }, 0.5);
  const bulb = paint(16, 18, 4, (c, r) => wash(c, r, oval(8, 9, 5, 6.6, 12), lighter(INK.lamp, 0.2), { loose: 0.4, wet: 0.4, noEdge: true }));
  for (const [x, flip] of [[1264, false], [2792, true], [5096, true]] as const) {
    put(post, x, GROUND + 1, flip);
    const lx = x + (LAMP[0] - 50) * (flip ? -1 : 1);
    const ly = GROUND + 1 - 262 + LAMP[1];
    light(glow, haloTexture, lx, ly + 6, 0.5, 130, 120);
    light(glow, bulb, lx, ly, 0.85);
    light(glow, pool, lx, GROUND + 14, 0.34, 260, 46);
  }

  let warm = 0;
  let lean = 0;
  let inside = false;
  let settled: (() => void) | null = null;
  const door = (open: number) => {
    const k = Math.max(0, Math.min(1, open));
    leaf.scale.x = 1 - 0.8 * ease(k);
  };

  return {
    cat,
    behind: sky.view,
    lane,
    front: front.view,
    glow,
    door,
    arriveHome() {
      inside = true;
      return new Promise((done) => { settled = done; });
    },
    reset() {
      inside = false;
      warm = lean = 0;
      cat.pet(false);
      settled?.();
      settled = null;
      door(0);
    },
    update(f: Frame) {
      sky.update(f);
      front.update(f);
      const evening = f.light.day * 0.05 + f.light.dusk * 0.95 + f.light.night;
      for (const { s, full, phase } of lamps) {
        const breath = f.calm ? 1 : 0.97 + 0.03 * Math.sin(f.t * 1.3 + phase) * Math.sin(f.t * 0.47 + phase);
        s.alpha = full * evening * breath;
      }
      cat.update(f);

      if (inside) {
        warm = Math.min(1, warm + f.dt / 2);
        if (warm === 1) lean = Math.min(1, lean + f.dt / 1.6);
        if (lean === 1 && settled) {
          settled();
          settled = null;
        }
      }
      theirs.visible = warm > 0;
      const w = ease(warm);
      room.alpha = w * (0.86 - 0.12 * f.light.night);
      halo.alpha = w * (0.1 + 0.3 * f.light.dusk + 0.42 * f.light.night);
      const a = ease(lean);
      const b = ease(Math.max(0, lean * 1.35 - 0.35));
      const foot = (T.h * S) / 2 + 2;
      taller.position.set(-13 - 34 * (1 - a), foot + 60 * (1 - a));
      taller.rotation = 0.07 * a;
      shorter.position.set(17 + 34 * (1 - b), foot + 4 + 56 * (1 - b));
      shorter.rotation = -0.24 * b;
    },
  };
}
