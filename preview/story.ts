import { Application, Container, Sprite } from 'pixi.js';
import { GROUND, PLACE, type Frame } from '../src/core/types';
import { paint, wash } from '../src/paint/brush';
import { INK } from '../src/paint/palette';
import { createStory } from '../src/story/story';
import { createPerson } from '../src/people/person';
import { createStalls } from '../src/stalls/stalls';
import { createStreet } from '../src/scene/street';
import { fakeActor, fakeWorld, type FakeActor } from './story-fakes';

const app = new Application();
await app.init({ resizeTo: window, background: '#dfe1df', antialias: true, resolution: devicePixelRatio, autoDensity: true, preference: 'webgl' });
document.getElementById('stage')!.append(app.canvas);
const rig = fakeWorld();
/** ?real puts the finished people, stalls and street in place of the stand-ins. */
const real = location.search === '?real';
const me = real ? (createPerson({ hair: 0, coat: 0, scarf: 0 }, 11) as FakeActor) : fakeActor(INK.denim, 31);
const you = real ? (createPerson({ hair: 2, coat: 2, scarf: 1 }, 23) as FakeActor) : fakeActor(INK.rose, 41);
if (real) Object.assign(rig, { stalls: createStalls(), street: createStreet() });
const { stalls, street } = rig;
const every = [stalls.kahwa, stalls.chestnut, stalls.shawl];
const story = createStory({ me, you, ...rig });
const world = new Container();
const snow = paint(1300, 180, 3, (c, r) => wash(c, r, [[-20, 10], [1320, 6], [1320, 200], [-20, 200]], INK.snow, { wet: 0.5 }));
for (let i = 0; i < 4; i++) {
  const s = new Sprite(snow);
  s.position.set(i * 1280, GROUND - 40);
  world.addChild(s);
}
if (real) world.addChild(street.lane, ...every.map((s) => s.view));
world.addChild(story.view, you.view, me.view, story.over);
app.stage.addChild(world);

const light = { day: 1, dusk: 0, night: 0 };
const view = { zoom: 1, y: 0, x: null as number | null };
let t = 0;
/** Advance by a fixed step. The await lets finished gestures be noticed, as they would between real frames. */
async function step(walk = 0, act = false, dt = 1 / 60): Promise<void> {
  t += dt;
  const f: Frame = { dt, t, camX: story.focus - 600, viewW: 1200, top: 0, bottom: 720, light, calm: false };
  story.update(f, { walk, act });
  you.update(f);
  me.update(f);
  if (real) for (const p of [street, ...every]) p.update(f);
  rig.tick(dt);
  await null;
  await null;
}
async function run(sec: number, walk = 0, act: boolean | ((i: number) => boolean) = false, dt = 1 / 60): Promise<void> {
  const n = Math.round(sec / dt);
  for (let i = 0; i < n; i++) await step(walk, typeof act === 'function' ? act(i) : act, dt);
}
async function goTo(x: number, limit = 60): Promise<void> {
  const dir = Math.sign(x - me.x);
  for (let i = 0; i < limit * 60 && (x - me.x) * dir > 0; i++) await step(dir);
  await run(0.8);
}
function show(): void {
  world.scale.set(view.zoom);
  world.position.set(app.screen.width / 2 - (view.x ?? story.focus) * view.zoom, -view.y * view.zoom);
  document.getElementById('hint')!.textContent = rig.ui.text;
  app.render();
}
/** Lay several close-ups side by side: a contact sheet of the evening. */
const sheet = document.createElement('div');
sheet.style.cssText = 'position:absolute;inset:0;display:flex;flex-wrap:wrap;align-content:flex-start;background:#fff';
function snap(x: number, w = 300, h = 300, zoom = 2, y = GROUND - 130): void {
  if (!sheet.parentNode) document.body.append(sheet);
  Object.assign(view, { zoom, x, y });
  show();
  const d = devicePixelRatio;
  const c = document.createElement('canvas');
  c.width = w * d;
  c.height = h * d;
  c.style.cssText = `width:${w}px;height:${h}px;outline:1px solid #fff`;
  c.getContext('2d')!.drawImage(app.canvas, (app.screen.width / 2 - w / 2) * d, 0, w * d, h * d, 0, 0, w * d, h * d);
  sheet.append(c);
}
/** Walk until a certain hint is offered. */
async function until(hint: string, walk: number): Promise<boolean> {
  for (let i = 0; i < 1500 && rig.ui.text !== hint; i++) await step(walk);
  return rig.ui.text === hint;
}
story.begin();
await step();
app.ticker.add(show);
Object.assign(window, { T: { me, you, story, rig, step, run, goTo, until, snap, show, view, PLACE } });
document.title = 'ready';
