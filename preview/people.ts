/** Contact sheets for the two people. ?m=looks|walk|poses|gestures|pair, &z=zoom, &x=&y= scroll in screen px. */
import { Application, Container, Graphics } from 'pixi.js';
import { GROUND, type Actor, type Frame, type Gesture, type Item, type Look, type Stance } from '../src/core/types';
import { createPerson } from '../src/people/person';

const q = new URLSearchParams(location.search);
const mode = q.get('m') ?? 'looks';
const zoom = +(q.get('z') ?? 1);
const app = new Application();
await app.init({ width: innerWidth, height: innerHeight, background: '#dfdfda', antialias: true, autoDensity: true, resolution: devicePixelRatio || 1, preference: 'webgl' });
document.getElementById('stage')!.append(app.canvas);
const page = new Container();
page.scale.set(zoom);
page.position.set(-+(q.get('x') ?? 0), -+(q.get('y') ?? 0));
app.stage.addChild(page);

let t = 0;
const frame = (dt: number): Frame => ({ dt, t, camX: 0, viewW: 1200, top: 0, bottom: 720, light: { day: 1, dusk: 0, night: 0 }, calm: false });
const run = (a: Actor[], secs: number, each?: () => void) => {
  for (let i = 0; i < Math.round(secs * 60); i++) { t += 1 / 60; each?.(); a.forEach((p) => p.update(frame(1 / 60))); }
};
/** Stand actors with their feet at (x, y) on the page. */
const spot = (x: number, y: number, ...a: Actor[]) => {
  const c = new Container();
  c.position.set(x, y - GROUND);
  c.addChild(new Graphics().rect(-45, GROUND + 0.5, 90, 0.6).fill({ color: 0xb3bcc4, alpha: 0.6 }), ...a.map((p) => p.view));
  page.addChild(c);
};
const L = (hair: number, coat: number, scarf: number): Look => ({ hair, coat, scarf });

if (mode === 'looks') {
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
    const p = createPerson(L(i, j, (i + j * 2) % 5), 11 + ((i + j) % 2) * 12);
    if (j === 3) p.snow = 1;
    if (j === 4 && i % 2) p.shawl(['#8f9c89', '#c3a16c', '#b98983'][i % 3]);
    run([p], 0.6);
    spot(60 + i * 90 + (j > 2 ? 480 : 0), 140 + (j % 3) * 150, p);
  }
  for (let k = 0; k < 5; k++) {
    const p = createPerson(L(k, k, k), 11);
    p.shawl(['#8f9c89', '#c3a16c', '#b98983', '#85707f', '#71839a'][k]);
    p.snow = k % 2;
    run([p], 0.6);
    spot(540 + k * 90, 440, p);
  }
} else if (mode === 'walk') {
  for (let k = 0; k < 8; k++) for (const row of [0, 1]) {
    const p = createPerson(row ? L(2, 2, 1) : L(0, 0, 0), row ? 23 : 11);
    run([p], 1.6, () => p.walk(1.5));
    // Line phases up: the cycle is 72 units long.
    let at = (p.x / 72) % 1;
    while (Math.abs(((at - k / 8 + 1.5) % 1) - 0.5) > 0.011) { t += 1 / 60; p.walk(1.5); p.update(frame(1 / 60)); at = (p.x / 72) % 1; }
    const wx = p.x;
    spot(70 + k * 115 - wx, 150 + row * 160, p);
  }
} else if (mode === 'poses' || mode === 'gestures') {
  type Shot = [Gesture | null, number, Stance, Item | null, string | null];
  const shots: Shot[] = mode === 'poses' ? [
    [null, 0, 'stand', null, null], [null, 0, 'push', null, null], [null, 0, 'kneel', null, null], [null, 0, 'flop', null, null],
    [null, 0, 'stand', 'cup', null], [null, 0, 'stand', 'cone', null], [null, 0, 'stand', 'snowball', null],
    [null, 0, 'push', null, '#8f9c89'], [null, 0, 'kneel', null, '#c3a16c'], [null, 0, 'flop', null, '#b98983'],
  ] : [
    ['take', 0.52, 'stand', null, null], ['sip', 0.75, 'stand', 'cup', null], ['eat', 0.36, 'stand', 'cone', null], ['eat', 0.85, 'stand', 'cone', null],
    ['give', 0.6, 'stand', 'cup', null], ['scoop', 0.55, 'stand', null, null], ['throw', 0.33, 'stand', 'snowball', null], ['throw', 0.48, 'stand', 'snowball', null],
    ['throw', 0.7, 'stand', null, null], ['pat', 0.5, 'stand', null, null], ['pat', 0.5, 'kneel', null, null], ['laugh', 0.55, 'stand', null, null], ['duck', 0.4, 'stand', null, null], ['sip', 0.75, 'stand', 'cup', '#b98983'],
  ];
  shots.forEach(([g, at, stance, item, wool], k) => [0, 1].forEach((row) => {
    const p = createPerson(row ? L(2, 2, 1) : L(0, 0, 0), row ? 23 : 11);
    p.stance = stance;
    p.hold(item);
    p.shawl(wool);
    if (stance === 'push') run([p], 1.13, () => p.walk(0.8));
    else run([p], 1);
    if (g) { void p.play(g); run([p], at); }
    spot(60 + (k % 7) * 118 - p.x, 145 + Math.floor(k / 7) * 160 + row * 320, p);
  }));
} else {
  const pair = (x: number, y: number, a: Look, b: Look, walk: number, face = false, item: Item | null = null) => {
    const you = createPerson(b, 23);
    const me = createPerson(a, 11);
    me.x = 22; you.x = -22;
    if (face) { me.facing = -1; }
    me.hold(item); you.hold(item);
    run([you, me], 1.2, () => {
      if (walk) { me.walk(walk); you.walk(walk); }
      const p: [number, number] = [(me.x + you.x) / 2, GROUND - 55];
      me.reach(p); you.reach(p);
    });
    spot(x - (me.x + you.x) / 2, y, you, me);
  };
  pair(90, 150, L(0, 0, 0), L(2, 2, 1), 0);
  pair(240, 150, L(0, 0, 0), L(2, 2, 1), 1.5);
  pair(390, 150, L(1, 1, 3), L(4, 3, 4), 1.55);
  pair(540, 150, L(3, 4, 2), L(2, 1, 0), 0, true);
  pair(690, 150, L(3, 3, 2), L(4, 4, 1), 0, false, 'cup');
  if (q.has('live')) {
    const me = createPerson(L(0, 0, 0), 11);
    spot(100, 400, me);
    Object.assign(window, { me, step: (dx: number, n: number) => run([me], n / 60, () => { if (dx) me.walk(dx); }) });
  }
}
document.title = 'ready';
