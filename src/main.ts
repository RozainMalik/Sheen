import { Application, Container, Sprite, Texture, TilingSprite } from 'pixi.js';
import '@fontsource/kalam/400.css';
import '@fontsource/kalam/700.css';
import './style.css';
import { PLACE, type Frame, type Light, type Look, type Sky } from './core/types';
import { paperTexture } from './paint/brush';
import { createPerson } from './people/person';
import { createStreet } from './scene/street';
import { createWeather } from './scene/weather';
import { createStalls } from './stalls/stalls';
import { createStory } from './story/story';
import { createInput } from './ui/input';
import { createSound } from './ui/sound';
import { createUi } from './ui/ui';

/** Multiplied over the painted scene for each sky. Kept gentle so nothing glares. */
const TINT: Record<Sky, [number, number, number]> = { day: [255, 253, 249], dusk: [238, 212, 202], night: [130, 140, 172] };
const VIEW_H = 720;
/** Tall phones zoom out so at least this much of the lane is visible. */
const MIN_W = 540;

async function start(): Promise<void> {
  const holder = document.getElementById('stage')!;
  const app = new Application();
  await app.init({ resizeTo: holder, background: '#e6e3da', antialias: true, autoDensity: true, resolution: Math.min(2, devicePixelRatio || 1), preference: 'webgl' });
  holder.append(app.canvas);

  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const looks: [Look, Look] = [{ hair: 0, coat: 0, scarf: 0 }, { hair: 2, coat: 2, scarf: 1 }];
  const me = createPerson(looks[0], 11);
  const you = createPerson(looks[1], 23);
  const street = createStreet();
  const stalls = createStalls();
  const weather = createWeather();
  const sound = createSound();

  let sky: Sky = 'day';
  let begun = false;
  const light: Light = { day: 1, dusk: 0, night: 0 };
  const ui = createUi({
    sound, looks,
    onLook: (who, look) => (who ? you : me).wear(look),
    onSky: (s) => { sky = s; },
    onBegin: () => { begun = true; story.begin(); },
  });
  // Open under the sky they last chose, without a sunset on the way.
  for (const k of ['day', 'dusk', 'night'] as const) light[k] = k === sky ? 1 : 0;
  const story = createStory({ me, you, stalls, street, sound, ui });

  const every = [stalls.kahwa, stalls.chestnut, stalls.shawl];
  const root = new Container();
  const world = new Container();
  const glow = new Container();
  const tint = new Sprite(Texture.WHITE);
  tint.blendMode = 'multiply';
  world.addChild(street.lane, ...every.map((s) => s.view), story.view, you.view, me.view, story.over);
  glow.addChild(street.glow, ...every.map((s) => s.glow));
  root.addChild(street.behind, world, street.front, tint, glow, weather.view);
  const grain = new TilingSprite({ texture: paperTexture(), width: 10, height: 10 });
  grain.blendMode = 'multiply';
  grain.alpha = 0.6;
  app.stage.addChild(root, grain);

  me.x = PLACE.start;
  you.x = PLACE.start - 46;
  let cam = 0;
  let t = 0;
  let scale = 1;
  const input = createInput(app.canvas, () => (me.x - cam) * scale);

  app.ticker.add((tk) => {
    const dt = Math.min(0.05, tk.deltaMS / 1000);
    t += dt;
    const W = app.screen.width;
    const H = app.screen.height;
    scale = Math.min(H / VIEW_H, W / MIN_W);
    const viewW = W / scale;
    const viewH = H / scale;
    // Spare height on tall screens goes mostly to the sky.
    const top = -(viewH - VIEW_H) * 0.62;
    for (const k of ['day', 'dusk', 'night'] as const) {
      light[k] += ((k === sky ? 1 : 0) - light[k]) * (calm ? 1 : 1 - Math.exp(-1.6 * dt));
    }
    const want = Math.max(-220, Math.min(PLACE.end + 260 - viewW, story.focus - viewW * 0.5));
    // Starting over is a new page, not a race back down the lane.
    cam = t < 0.2 || Math.abs(want - cam) > viewW ? want : cam + (want - cam) * (1 - Math.exp(-2.6 * dt));
    const f: Frame = { dt, t, camX: cam, viewW, top, bottom: top + viewH, light, calm };

    const i = input.read();
    if (begun) story.update(f, i);
    you.update(f);
    me.update(f);
    street.update(f);
    for (const s of every) s.update(f);
    weather.update(f);
    sound.update(f);

    root.scale.set(scale);
    root.y = -top * scale;
    world.x = glow.x = -cam;
    const c = [0, 1, 2].map((n) => Math.round(TINT.day[n] * light.day + TINT.dusk[n] * light.dusk + TINT.night[n] * light.night));
    tint.tint = (c[0] << 16) | (c[1] << 8) | c[2];
    tint.position.set(0, top);
    tint.setSize(viewW, viewH);
    grain.width = W;
    grain.height = H;
  });

  document.body.classList.add('ready');
  if (import.meta.env.DEV) Object.assign(window, { __ready: true, game: { me, you, street, stalls, story, light, setSky: (s: Sky) => { sky = s; }, begin: () => { begun = true; story.begin(); } } });
}

start().catch((e) => {
  console.error(e);
  document.getElementById('sorry')!.hidden = false;
});
