// ?sky=day|dusk|night  &at=seconds into serve  &only=kahwa|chestnut|shawl  &zoom=2  &calm  &couple=0  &round=n (serves before the one shown)
import { Application, Container, Sprite, Texture } from 'pixi.js';
import { GROUND, type Frame, type Light } from '../src/core/types';
import { oval, wash } from '../src/paint/brush';
import { INK } from '../src/paint/palette';
import { picture as paint } from '../src/stalls/kit';
import { createStalls } from '../src/stalls/stalls';

const q = new URLSearchParams(location.search);
const sky = (q.get('sky') ?? 'day') as keyof Light;
const TINT = { day: [252, 248, 241], dusk: [226, 196, 188], night: [112, 122, 156] };
const light: Light = { day: 0, dusk: 0, night: 0, [sky]: 1 };
const calm = q.has('calm');

const app = new Application();
await app.init({ width: innerWidth, height: innerHeight, background: '#dcdedb', antialias: true, autoDensity: true, resolution: devicePixelRatio, preference: 'webgl' });
document.body.append(app.canvas);
const root = new Container();
const world = new Container();
const glow = new Container();
app.stage.addChild(root);

const ground = new Sprite(paint(1300, 200, 1, (c, r) => wash(c, r, [[-20, 42], [500, 36], [1320, 40], [1320, 220], [-20, 220]], INK.snow, { wet: 0.4, noEdge: true }), 1));
ground.y = GROUND - 60;
world.addChild(ground);
const stalls = createStalls();
const only = q.get('only') as 'kahwa' | 'chestnut' | 'shawl' | null;
const list = only ? [stalls[only]] : [stalls.kahwa, stalls.chestnut, stalls.shawl];
const block = paint(44, 124, 2, (c, r) => {
  wash(c, r, [[8, 36], [36, 36], [40, 120], [4, 120]], INK.slate, { body: 0.8 });
  wash(c, r, oval(22, 18, 12, 15), INK.clay);
});
list.forEach((s, i) => {
  const x = only ? 200 : 170 + i * 420;
  const stand = new Container();
  stand.x = x - s.x;
  stand.addChild(s.view);
  if (q.get('couple') !== '0') for (const dx of only ? [-70, 10] : [-70 - 90]) {
    const p = new Sprite(block);
    p.anchor.set(0.5, 1);
    p.position.set(s.x + dx, GROUND + 2);
    p.alpha = 0.7;
    stand.addChild(p);
  }
  world.addChild(stand);
  const g = new Container();
  g.x = stand.x;
  g.addChild(s.glow);
  glow.addChild(g);
});
const tint = new Sprite(Texture.WHITE);
tint.blendMode = 'multiply';
tint.setSize(4000, 2000);
tint.tint = (TINT[sky][0] << 16) | (TINT[sky][1] << 8) | TINT[sky][2];
root.addChild(world, tint, glow);
const zoom = Number(q.get('zoom') ?? 1);
root.scale.set(zoom);
root.y = innerHeight - (GROUND + 30) * zoom;

let t = 5;
const step = (dt: number) => {
  t += dt;
  const f: Frame = { dt, t, camX: 0, viewW: innerWidth, top: 0, bottom: 720, light, calm };
  for (const s of list) s.update(f);
};
const run = async (seconds: number) => {
  for (let k = 0; k < seconds * 60; k++) { step(1 / 60); await Promise.resolve(); await new Promise((r) => { queueMicrotask(() => r(null)); }); }
};
await run(1);
for (let n = Number(q.get('round') ?? 0); n > 0; n--) {
  void Promise.all(list.map((s) => s.serve())).then(() => stalls.shawl.nextColour());
  await run(6);
}
if (q.has('at')) {
  for (const s of list) void s.serve();
  await run(Number(q.get('at')));
}
app.render();
Object.assign(window, { stalls, run, app });
app.ticker.stop();
document.title = 'ready';
