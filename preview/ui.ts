import { Application, Container, Graphics } from 'pixi.js';
import '@fontsource/kalam/400.css';
import '../src/style.css';
import type { Frame, Light, Look, Sky } from '../src/core/types';
import { INK, darker, mix } from '../src/paint/palette';
import { COATS, HAIR, SCARVES } from '../src/people/looks';
import { createWeather } from '../src/scene/weather';
import { createInput } from '../src/ui/input';
import { createSound } from '../src/ui/sound';
import { createUi } from '../src/ui/ui';

const sample = (...c: string[]) => c.map((swatch, i) => ({ name: `sample ${i + 1}`, swatch }));
if (!HAIR.length) HAIR.push(...sample(INK.hair, INK.walnutDark, INK.copper, INK.tin, INK.line));
if (!COATS.length) COATS.push(...sample(INK.walnut, INK.denim, INK.plum, INK.sage, INK.brick));
if (!SCARVES.length) SCARVES.push(...sample(INK.rose, INK.ochre, INK.pine, INK.slate, INK.plaster));

const holder = document.getElementById('stage')!;
const app = new Application();
await app.init({ resizeTo: holder, background: '#d8dbd9', antialias: true, autoDensity: true, resolution: devicePixelRatio, preference: 'webgl' });
holder.append(app.canvas);
const root = new Container();
const ground = new Graphics();
const couple = new Graphics();
const weather = createWeather();
root.addChild(ground, couple, weather.view);
app.stage.addChild(root);
const sound = createSound();
const calls: unknown[] = [];
let sky: Sky = 'day';
const looks: [Look, Look] = [{ hair: 0, coat: 0, scarf: 0 }, { hair: 2, coat: 2, scarf: 1 }];
const ui = createUi({
  sound, looks,
  onLook: (who, look) => calls.push(['look', who, look]),
  onSky: (s) => { sky = s; calls.push(['sky', s]); },
  onBegin: () => calls.push('begin'),
});
let personX = 0;
const input = createInput(app.canvas, () => personX);
const g = { ui, sound, calls, input, weather, personX: () => personX, cam: 0, calm: false, fps: 60 };
let t = 0;
const light: Light = { day: 1, dusk: 0, night: 0 };
const BACK: Record<Sky, string> = { day: '#d8dbd9', dusk: '#cdb9b4', night: '#5c647e' };
app.ticker.add((tk) => {
  const W = app.screen.width, H = app.screen.height;
  const dt = Math.min(0.05, tk.deltaMS / 1000);
  t += dt;
  const scale = Math.min(H / 720, W / 540), viewW = W / scale, viewH = H / scale, top = -(viewH - 720) * 0.62;
  for (const k of ['day', 'dusk', 'night'] as const) light[k] = k === sky ? 1 : 0;
  const f: Frame = { dt, t, camX: g.cam, viewW, top, bottom: top + viewH, light, calm: g.calm };
  root.scale.set(scale);
  root.y = -top * scale;
  app.renderer.background.color = BACK[sky];
  const x = viewW / 2;
  personX = x * scale;
  // stand-ins for the couple, so the clear space can be judged
  ground.clear().rect(0, 540, viewW, 900).fill(mix(BACK[sky], INK.snow, sky === 'night' ? 0.25 : 0.7));
  couple.clear().roundRect(x - 18, 468, 36, 122, 14).fill(darker(INK.walnut, 0.1)).roundRect(x - 64, 474, 36, 116, 14).fill(INK.denim);
  weather.update(f);
  sound.update(f);
});
Object.assign(window, { P: g });
document.body.classList.add('ready');
await document.fonts.ready;
setTimeout(() => { document.title = 'ready'; }, 1700);
