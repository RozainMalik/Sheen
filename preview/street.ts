// ?x=centre&sky=day|dusk|night&home=1&door=0..1&zoom=1&people=0
import { Application, Container, Sprite, Texture, TilingSprite } from 'pixi.js';
import { GROUND, PLACE, type Frame, type Light } from '../src/core/types';
import { curve, oval, paint, paperTexture, wash } from '../src/paint/brush';
import { INK } from '../src/paint/palette';
import { createStreet } from '../src/scene/street';

const q = new URLSearchParams(location.search);
const TINT = { day: [252, 248, 241], dusk: [226, 196, 188], night: [112, 122, 156] };
const sky = (q.get('sky') ?? 'day') as keyof Light;
const app = new Application();
await app.init({ resizeTo: window, background: '#e6e3da', antialias: true, autoDensity: true, resolution: Math.min(2, devicePixelRatio), preference: 'webgl' });
document.getElementById('stage')!.append(app.canvas);

const t0 = performance.now();
const street = createStreet();
const ms = Math.round(performance.now() - t0);
const root = new Container();
const world = new Container();
const over = new Container();
const tint = new Sprite(Texture.WHITE);
tint.blendMode = 'multiply';
world.addChild(street.lane);
over.addChild(street.glow);
const x0 = Number(q.get('x') ?? 600);
if (q.get('people') !== '0') {
  // Stand-ins, 122 tall, only to judge scale.
  const body = paint(60, 126, 1, (c, r) => {
    wash(c, r, curve([[12, 122], [16, 60], [24, 40], [36, 40], [44, 60], [48, 122]], true), INK.plum, { loose: 1 });
    wash(c, r, oval(30, 22, 13, 16), INK.hair, { loose: 0.8 });
  });
  for (const d of [-22, 24]) {
    const s = new Sprite(body);
    s.anchor.set(0.5, 1);
    s.position.set(x0 + d, GROUND + 2);
    world.addChild(s);
  }
}
root.addChild(street.behind, world, street.front, tint, over);
const grain = new TilingSprite({ texture: paperTexture(), width: 10, height: 10 });
grain.blendMode = 'multiply';
grain.alpha = 0.85;
app.stage.addChild(root, grain);

street.door(Number(q.get('door') ?? 0));
if (q.get('home')) void street.arriveHome();

const zoom = Number(q.get('zoom') ?? 1);
const frame = (dt: number, t: number) => {
  const W = app.screen.width;
  const H = app.screen.height;
  const scale = Math.min(H / 720, W / 540);
  const viewW = W / scale;
  const top = -(H / scale - 720) * 0.62;
  const light: Light = { day: 0, dusk: 0, night: 0 };
  light[sky] = 1;
  const camX = Math.max(0, Math.min(PLACE.end + 260 - viewW, x0 - viewW / 2));
  const f: Frame = { dt, t, camX, viewW, top, bottom: top + H / scale, light, calm: q.has('calm') };
  street.update(f);
  root.scale.set(scale * zoom);
  root.position.set(zoom > 1 ? W / 2 - (x0 - camX) * scale * zoom : 0, zoom > 1 ? H / 2 - Number(q.get('y') ?? 440) * scale * zoom : -top * scale);
  world.x = over.x = -camX;
  tint.tint = (TINT[sky][0] << 16) | (TINT[sky][1] << 8) | TINT[sky][2];
  tint.position.set(0, top);
  tint.setSize(viewW, H / scale);
  grain.width = W;
  grain.height = H;
};
// Settle four seconds of story in one go, then run normally.
for (let k = 0; k < 90; k++) frame(0.045, k * 0.045);
let t = 4;
app.ticker.add((tk) => frame(tk.deltaMS / 1000, (t += tk.deltaMS / 1000)));
Object.assign(window, { street, ms });
requestAnimationFrame(() => requestAnimationFrame(() => { document.title = 'ready'; }));
