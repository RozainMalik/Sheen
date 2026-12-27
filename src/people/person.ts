import { Container, Sprite, Texture } from 'pixi.js';
import { GROUND, type Actor, type Frame, type Gesture, type Item, type Look, type Stance } from '../core/types';
import { rng, type Pt } from '../paint/brush';
import { INK, lighter } from '../paint/palette';
import { ARM, HEM, HIP_Y, LEG, SHOULDER_FAR, SHOULDER_NEAR, TAIL, boot, coat, scarfTail, scarfWrap, shawl, shoulderSnow, sleeve, trouser } from './clothes';
import { NECK, crown, eyes, face, hanging, headSnow, smile } from './head';
import { COATS, HAIR, SCARVES } from './looks';
import { CYCLE, KEYS, LENGTH, PASSING, RELEASE, SOFT, clamp, ease, gesture, stance, standing, turn, type Key, type Mood, type Pose } from './pose';
import { hand as handScrap, item as itemScrap, shadow, steam } from './props';
import { Sheet, bendLimb, pin, solve } from './sheet';

const STANCES: Stance[] = ['stand', 'push', 'kneel', 'flop'];
/** Wrist to the middle of the closed hand. */
const GRIP = 4;
const NECK_AT: Pt = [1, -98.5];
/** Heads are drawn larger than they are worn, for the detail. */
const HEAD = 0.96;
const SCARF_AT: Pt = [0.8, -97];
const NAPE: Pt = [-8.2, 5];
/** Limbs on the far side sit a tone back. */
const BACK_TINT = 0xd9d5dc;

class Limb {
  readonly view = new Container();
  readonly cloth = new Sheet(3, 14);
  readonly tip = new Sprite(Texture.EMPTY);
  constructor(far: boolean) {
    this.view.addChild(this.tip, this.cloth);
    if (far) { this.cloth.tint = BACK_TINT; this.tip.tint = 0xe6e0e2; }
  }
}

export function createPerson(look: Look, seed: number): Actor {
  const r = rng(seed);
  /** Two people are never quite the same height or colouring. */
  const size = 0.985 + ((seed * 7) % 10) * 0.004;
  const skin = r() < 0.5 ? lighter(INK.skin, 0.3) : lighter(INK.skin, 0.16);

  const view = new Container();
  const farArm = new Limb(true);
  const nearArm = new Limb(false);
  const farLeg = new Limb(true);
  const nearLeg = new Limb(false);
  // Boots go over trousers; hands go under sleeves.
  for (const l of [farLeg, nearLeg]) l.view.addChild(l.tip);
  const body = new Sheet(7, 22);
  const tail = new Sheet(3, 9);
  const plain = () => new Sprite(Texture.EMPTY);
  const [ground, wrap, faceS, open, shut, grin, crownS, hang, flakes, wool, dust] = Array.from({ length: 11 }, plain);
  const skull = new Container();
  skull.addChild(faceS, open, shut, grin, crownS, flakes);
  const held = new Container();
  const thing = plain();
  const wisps = [plain(), plain()];
  held.addChild(...wisps, thing);
  view.addChild(ground, farArm.view, farLeg.view, nearLeg.view, body, tail, skull, wrap, nearArm.view, hang, wool, dust);

  pin(ground, shadow(seed));
  pin(open, eyes(true, seed));
  pin(shut, eyes(false, seed + 1));
  pin(grin, smile(seed));
  pin(dust, shoulderSnow(seed + 2));
  for (const l of [farArm, nearArm]) pin(l.tip, handScrap(skin, seed + 3));
  for (const l of [farLeg, nearLeg]) pin(l.tip, boot(seed + 4));
  for (const s of wisps) pin(s, steam(seed + 5));
  grin.visible = shut.visible = false;
  skull.scale.set(HEAD);
  hang.scale.set(HEAD);

  let worn: Partial<Look> = {};
  let hem = HEM.pheran;
  let holding: Item | null = null;
  let stride = PASSING;
  let walking = 0;
  let moved = 0;
  let speed = 0;
  let swing = 0;
  let swingV = 0;
  let pushF = 0;
  let pushB = 0;
  let flip = 1;
  let blinkAt = 2 + r() * 3;
  let flopT = 9;
  const weight: Record<Stance, number> = { stand: 1, push: 0, kneel: 0, flop: 0 };
  let act: { g: Gesture; t: number; done: () => void } | null = null;
  let goal: Pt | null = null;
  let grip = 0;
  let nearReach = false;
  let heldBase = 0;
  let last: Pose | null = null;
  /** Leftover difference after a sudden change of plan; it fades, so nothing jumps. */
  const residue = Object.fromEntries(SOFT.map((k) => [k, 0])) as Record<Key, number>;
  let jolt = false;
  let sinceJolt = 1;
  let grabAt: Pt = [0, -52];

  const leadIsFar = () => goal !== null && nearReach && holding !== null;

  const me: Actor = {
    view, x: 0, facing: 1, stance: 'stand', snow: 0,
    wear(l) {
      const hair = HAIR[l.hair % HAIR.length];
      const c = COATS[l.coat % COATS.length];
      const s = SCARVES[l.scarf % SCARVES.length];
      if (l.hair !== worn.hair) {
        pin(faceS, face(skin, hair.style, seed + 10));
        pin(crownS, crown(hair, seed + 11));
        pin(hang, hanging(hair, seed + 12));
        pin(flakes, headSnow(hair.style, seed + 13));
      }
      if (l.coat !== worn.coat) {
        body.dress(coat(c, seed + 20));
        const arm = sleeve(c, seed + 21);
        nearArm.cloth.dress(arm);
        farArm.cloth.dress(arm, false);
        const leg = trouser(c, seed + 22);
        nearLeg.cloth.dress(leg);
        farLeg.cloth.dress(leg, false);
        hem = HEM[c.cut];
      }
      if (l.scarf !== worn.scarf) {
        pin(wrap, scarfWrap(s, seed + 30));
        tail.dress(scarfTail(s, seed + 31));
      }
      worn = { ...l };
    },
    walk(dx, keepFacing) {
      if (!dx) return;
      me.x += dx;
      if (!keepFacing) me.facing = dx > 0 ? 1 : -1;
      moved += (dx * me.facing) / size;
    },
    play(g) {
      act?.done();
      jolt = true;
      return new Promise((done) => { act = { g, t: 0, done }; });
    },
    hold(kind) {
      if (kind === holding) return;
      holding = kind;
      jolt = true;
      if (kind) pin(thing, itemScrap(kind, seed + 40));
      held.visible = kind !== null;
      for (const s of wisps) s.visible = kind === 'cup';
    },
    shawl(colour) {
      pin(wool, colour ? shawl(colour, seed + 50) : null);
      wool.visible = colour !== null;
    },
    reach(p) {
      if (p) {
        const lx = ((p[0] - me.x) * me.facing) / size;
        if (!goal || Math.abs(lx) > 3) {
          const want = lx < 0;
          if (goal && want !== nearReach) { jolt = true; grip = 0; }
          nearReach = want;
        }
      } else if (goal) jolt = true;
      goal = p;
    },
    hand: () => [me.x + grabAt[0] * me.facing * size, GROUND + grabAt[1] * size],
    update,
  };

  function planPose(f: Frame, mood: Mood): Pose {
    const busy = Math.max(heldBase, nearReach ? grip : 0);
    const base = standing(stride, ease(walking), busy);
    const p = { ...base };
    for (const k of KEYS) p[k] = 0;
    let sum = 0;
    for (const s of STANCES) sum += ease(weight[s]);
    for (const s of STANCES) {
      const w = ease(weight[s]) / sum;
      if (w <= 0) continue;
      const q = stance(s, base, flopT);
      for (const k of KEYS) p[k] += q[k] * w;
    }
    // Carried things ride in front of the chest, or low for snow.
    if (holding) {
      const [x, y] = holding === 'snowball' ? [17, 25] : [19, 16];
      const k = heldBase * (1 - ease(weight.push));
      const arm = leadIsFar() ? (['fx', 'fy'] as const) : (['nx', 'ny'] as const);
      p[arm[0]] += (x - (leadIsFar() ? 5 : 0) - p[arm[0]]) * k;
      p[arm[1]] += (y - p[arm[1]]) * k;
    }
    if (!f.calm) p.shrug -= Math.sin(f.t * 1.5 + seed) * 0.22;
    if (act) gesture(act.g, act.t / LENGTH[act.g], p, mood, holding === 'cup' || holding === 'cone');
    if (weight.flop > 0.7 && flopT < 2.4) { mood.eyes = 1; mood.smile = 1; }
    return p;
  }

  function update(f: Frame): void {
    const { dt } = f;
    // Stride: distance in, phase out.
    const going = moved !== 0;
    if (going && walking <= 0) stride = PASSING + (r() < 0.5 ? 0 : 0.5);
    stride += moved / CYCLE;
    walking = clamp(walking + (going ? dt / 0.14 : -dt / 0.25));
    speed += ((dt > 0 ? moved / dt : 0) - speed) * (1 - Math.exp(-8 * dt));
    moved = 0;

    for (const s of STANCES) weight[s] = clamp(weight[s] + (s === me.stance ? dt / 0.42 : -dt / 0.42));
    if (me.stance !== 'flop') flopT = 0;
    else flopT += dt;
    heldBase = clamp(heldBase + (holding ? dt / 0.3 : -dt / 0.3));
    grip = clamp(grip + (goal ? dt / 0.35 : -dt / 0.35));

    if (act) {
      act.t += dt;
      if (act.g === 'throw' && holding === 'snowball' && act.t > LENGTH.throw * RELEASE) { holding = null; held.visible = false; }
      if (act.t >= LENGTH[act.g]) {
        const { done } = act;
        act = null;
        jolt = true;
        done();
      }
    }

    const mood: Mood = { eyes: 0, smile: 0, farOver: false };
    const p = planPose(f, mood);
    sinceJolt = jolt ? 0 : sinceJolt + dt;
    const left = 1 - ease(sinceJolt, 0, 0.3);
    for (const k of SOFT) {
      if (jolt && last) residue[k] = last[k] - p[k];
      p[k] += residue[k] * left;
    }
    jolt = false;
    last = { ...p };

    draw(p, mood, f);
  }

  function draw(p: Pose, mood: Mood, f: Frame): void {
    const { dt } = f;
    const hip: Pt = [p.hipX, p.hipY];
    /** Standing body coordinates to leaning ones. */
    const at = ([x, y]: Pt): Pt => { const q = turn([x, y - HIP_Y], p.lean); return [q[0] + hip[0], q[1] + hip[1]]; };

    const place = (s: Sprite | Container, q: Pt, a: number) => { s.position.set(q[0], q[1]); s.rotation = a; };

    // Legs
    const legs = ([[nearLeg, -1.6, p.ax, p.ay, p.ap], [farLeg, 1.4, p.bx, p.by, p.bp]] as const).map(([l, ox, x, y, pitch]) => {
      const top: Pt = [hip[0] + ox * Math.cos(p.lean * 0.5), hip[1]];
      const [knee, ankle] = solve(top, [x, -y], LEG[0], LEG[1], -1);
      bendLimb(l.cloth, top, knee, ankle, LEG[0], LEG[1], 6);
      place(l.tip, ankle, pitch);
      return { top, knee, ankle };
    });

    // The skirt of the coat follows the legs with a little delay.
    const soft = (rate: number) => 1 - Math.exp(-rate * dt);
    const still = f.calm ? 0.35 : 1;
    const target = clamp(-speed * 0.0042, -0.5, 0.5) * still + Math.sin(stride * Math.PI * 4) * 0.06 * ease(walking) * still;
    swingV += ((target - swing) * 70 - swingV * 9.5) * dt;
    swing += swingV * dt;
    const legX = (y: number) => legs.map(({ top, knee, ankle }) => {
      const [a, b] = y < knee[1] ? [top, knee] : [knee, ankle];
      return a[0] + (b[0] - a[0]) * clamp((y - a[1]) / (b[1] - a[1] || 1));
    });
    const upright = 1 - p.lap;
    const drop = hem - HIP_Y;
    const halfHem = 12;
    const flare = (d: number) => clamp(d / drop, 0, 1.2) ** 1.1;
    // How far the skirt must open so that no knee pokes through, checked at a few heights.
    let [needF, needB] = [0, 0];
    for (const u of [0.35, 0.55, 0.75, 1]) {
      const xs = legX(hip[1] + drop * u);
      const k = Math.max(0.6, flare(drop * u));
      needF = Math.max(needF, (Math.max(...xs) + 4.5 - halfHem - hip[0]) / k - swing * 5);
      needB = Math.max(needB, (hip[0] - Math.min(...xs) + 4 - halfHem) / k);
    }
    pushF += (needF * upright - pushF) * soft(30);
    pushB += (needB * upright - pushB) * soft(16);
    const thigh = legs.reduce((s, l) => s + Math.atan2(-(l.knee[0] - l.top[0]), l.knee[1] - l.top[1]), 0) / 2;
    const hang0 = thigh * p.lap + p.lean * 0.12 * upright;
    body.bend((x, y) => {
      const d = y - HIP_Y;
      let q: Pt;
      if (d <= 0) q = at([x, y]);
      else {
        // Turn gradually from the back's angle to the skirt's.
        let [cx, cy] = hip;
        const n = 8;
        let a = p.lean;
        for (let i = 0; i < n; i++) {
          a = p.lean + (hang0 - p.lean) * ease((d * (i + 0.5)) / n, 0, 20);
          cx -= Math.sin(a) * (d / n);
          cy += Math.cos(a) * (d / n);
        }
        const e = p.lean + (hang0 - p.lean) * ease(d, 0, 20);
        q = [cx + Math.cos(e) * x, cy + Math.sin(e) * x];
        const k = flare(d);
        q[0] += k * (x > 0 ? pushF * clamp(x / halfHem, 0, 1.3) : -pushB * clamp(-x / halfHem, 0, 1.3)) + swing * 9 * k * upright;
      }
      // Cloth that reaches the snow spreads on it.
      const under = q[1] + 1;
      if (under > 0) { q[0] += Math.sign(x) * under * 0.3; q[1] = -1 + under * 0.06; }
      return q;
    });

    // Head
    const neck = at([NECK_AT[0], NECK_AT[1] - p.shrug * 0.4]);
    const nod = p.lean + p.head;
    const off = turn([NECK[0] * HEAD, NECK[1] * HEAD], nod);
    const mid: Pt = [neck[0] - off[0], neck[1] - off[1]];
    place(skull, mid, nod);
    const nape = turn([NAPE[0] * HEAD, NAPE[1] * HEAD], nod);
    place(hang, [mid[0] + nape[0], mid[1] + nape[1]], clamp(nod, -0.3, 0.3) * 0.5 - swing * 0.55 + (p.lean < 0 ? p.lean * 0.6 : 0));
    place(wrap, at([SCARF_AT[0], SCARF_AT[1] - p.shrug * 0.5]), p.lean + p.head * 0.25);

    // Scarf tail: falls straight down from the knot whatever the body does.
    const knot = at([7.2, -88]);
    tail.bend((x, y) => {
      const k = clamp(y / TAIL, 0, 1.2);
      const a = -swing * k * 1.05 + p.lean * 0.25 * (1 - k);
      const lap = p.lean < 0 ? p.lean * 0.9 : 0;
      return [knot[0] - Math.sin(a + lap) * y + Math.cos(a) * x, knot[1] + Math.cos(a + lap) * y + Math.sin(a) * x];
    });

    // Arms
    const lift = (s: Pt): Pt => at([s[0], s[1] - p.shrug]);
    const aim = goal ? ([((goal[0] - me.x) * me.facing) / size, (goal[1] - GROUND) / size] as Pt) : null;
    const lead = leadIsFar() ? farArm : nearArm;
    for (const [l, joint, hx, hy, reaching] of [[farArm, SHOULDER_FAR, p.fx, p.fy, !nearReach], [nearArm, SHOULDER_NEAR, p.nx, p.ny, nearReach]] as const) {
      const s = lift(joint);
      const to: Pt = [s[0] + hx, s[1] + hy];
      let give = 1;
      if (aim && reaching) {
        const k = ease(grip);
        to[0] += (aim[0] - to[0]) * k;
        to[1] += (aim[1] - to[1]) * k;
        // Arms draw in or stretch a touch so that joined hands hang from nearly straight sleeves.
        const d = Math.hypot(to[0] - s[0], to[1] - s[1]);
        give += (clamp((d * 1.02) / (ARM[0] + ARM[1] + GRIP), 0.82, 1.12) - 1) * k;
      }
      const [elbow, end] = solve(s, to, ARM[0] * give, (ARM[1] + GRIP) * give, 1);
      const k = ARM[1] / (ARM[1] + GRIP);
      const wrist: Pt = [elbow[0] + (end[0] - elbow[0]) * k, elbow[1] + (end[1] - elbow[1]) * k];
      bendLimb(l.cloth, s, elbow, wrist, ARM[0], ARM[1]);
      place(l.tip, wrist, Math.atan2(-(end[0] - elbow[0]), end[1] - elbow[1]));
      if (l === lead) {
        grabAt = end;
        if (held.parent !== l.view) l.view.addChildAt(held, 0);
        place(held, [end[0], end[1] - (holding === 'cup' ? 2 : 1)], 0);
        thing.rotation = p.tip + (holding === 'cone' ? 0.16 : 0);
      }
    }
    // Long hair falls over a resting arm, and under a raised one.
    const hairOver = view.getChildIndex(hang) > view.getChildIndex(nearArm.view);
    if (hairOver !== p.ny > -4) view.swapChildren(hang, nearArm.view);
    // A far hand busy in front of the chest: sleeve over the coat, fingers over the face.
    const over = farArm.tip.parent === view;
    if (over !== mood.farOver) {
      if (mood.farOver) {
        view.setChildIndex(farArm.view, view.getChildIndex(body));
        view.addChildAt(farArm.tip, view.getChildIndex(wrap) + 1);
      } else {
        view.setChildIndex(farArm.view, 1);
        farArm.view.addChildAt(farArm.tip, 0);
      }
    }

    wisps.forEach((s, i) => {
      const u = f.calm ? 0.35 + i * 0.2 : (f.t * 0.32 + i * 0.5) % 1;
      s.position.set(i * 2 - 1, -5 - u * 7);
      s.alpha = Math.sin(u * Math.PI) * 0.4 * heldBase;
    });

    for (const s of [wool, dust]) place(s, at([0, 0]), p.lean);
    dust.alpha = flakes.alpha = clamp(me.snow);

    // Face
    blinkAt -= dt;
    if (blinkAt < -0.11) blinkAt = 2.6 + r() * 4;
    const closed = mood.eyes > 0 || blinkAt < 0;
    open.visible = !closed;
    shut.visible = closed;
    grin.visible = mood.smile > 0;

    ground.position.set((p.ax + p.bx + hip[0]) / 3 + 1, 0);
    ground.scale.set(1 + clamp((Math.abs(p.ax - p.bx) - 10) / 90) + p.lap * 0.5, 1);

    // Turning around is a quick turn of the paper.
    flip = f.calm ? me.facing : clamp(flip + me.facing * (dt / 0.09), -1, 1);
    view.scale.set((Math.abs(flip) < 0.2 ? 0.2 * me.facing : flip) * size, size);
    view.position.set(me.x, GROUND);
  }

  held.visible = false;
  wool.visible = false;
  me.wear(look);
  return me;
}
