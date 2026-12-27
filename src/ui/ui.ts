import type { Look, Sky, Sound, Ui } from '../core/types';
import { curve, rng, wash, type Pt } from '../paint/brush';
import { INK, darker, lighter, mix } from '../paint/palette';
import { COATS, HAIR, SCARVES, type Choice } from '../people/looks';
import { RING, SKY_ICON, SOUND_OFF, SOUND_ON } from './icons';
import { recall, remember } from './memory';
import { paper } from './paper';

export interface UiDeps { sound: Sound; looks: [Look, Look]; onLook(who: 0 | 1, look: Look): void; onSky(s: Sky): void; onBegin(): void }

type Part = keyof Look;
const PARTS: [Part, Choice[]][] = [['hair', HAIR], ['coat', COATS], ['scarf', SCARVES]];
const PEOPLE = [{ name: 'you', whose: 'your' }, { name: 'your person', whose: "your person's" }];
const SKIES: [Sky, string][] = [['day', 'day'], ['dusk', 'dusk'], ['night', 'starry night']];
const FADE_MS = 1000;
const HINT_MS = 320;
const ENDING_MS = 3200;

function make<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text) el.textContent = text;
  return el;
}

function button(text: string, seed: number): HTMLButtonElement {
  const b = make('button', 'plain');
  b.type = 'button';
  b.append(make('span', '', text));
  paper(b, seed, { edge: 'inked', rough: 1.8 });
  return b;
}

/** A test dab of paint, the way you would try a colour on the edge of the page. */
function dab(colour: string, seed: number): HTMLCanvasElement {
  const cv = make('canvas', 'dab');
  cv.width = cv.height = 96;
  const c = cv.getContext('2d')!;
  c.scale(3, 3);
  const r = rng(seed);
  const pts = Array.from({ length: 9 }, (_, i): Pt => {
    const a = (i / 9) * Math.PI * 2;
    const k = 0.9 + r() * 0.2;
    return [16 + Math.cos(a) * 13.6 * k, 16 + Math.sin(a) * 12.4 * k];
  });
  wash(c, r, curve(pts, true), colour, { loose: 0.6, wet: 0.9, shade: 'left' });
  return cv;
}

export function createUi(d: UiDeps): Ui {
  const root = document.getElementById('ui')!;
  const vars: Record<string, string> = {
    '--ink': darker(INK.line, 0.25),
    '--soft-ink': INK.line,
    '--sheet': INK.paper,
    '--fibre': lighter(INK.paper, 0.6),
    '--sheet-night': mix(INK.paper, INK.slate, 0.24),
    '--fibre-night': mix(INK.paper, INK.slate, 0.1),
    '--wash': mix(INK.paper, INK.clay, 0.32),
    '--wash-over': mix(INK.paper, INK.clay, 0.55),
  };
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);

  const saved = recall();
  const looks: [Look, Look] = saved.looks ?? [{ ...d.looks[0] }, { ...d.looks[1] }];
  let sky: Sky = saved.sky ?? 'day';
  const keep = () => remember({ looks, sky });

  type Phase = 'opening' | 'walk' | 'end';
  const enter = (p: Phase) => { root.dataset.phase = p; };

  // Where keyboard focus rests while walking, so arrows and Space belong to the walk.
  const lane = make('div', 'unseen');
  lane.tabIndex = -1;
  lane.setAttribute('role', 'group');
  lane.setAttribute('aria-label', 'The lane. Left and right arrows walk, space does things.');

  /* ---------- opening page ---------- */

  const opening = make('main', 'opening');
  const sheet = make('div', 'sheet');
  opening.append(sheet);
  const title = make('header', 'title');
  title.append(make('h1', '', 'Sheen/ش'));

  const chooser = (who: 0 | 1): HTMLElement => {
    const { name, whose } = PEOPLE[who];
    const box = make('section', 'person');
    box.dataset.who = String(who);
    box.setAttribute('aria-label', name);
    box.append(make('h2', '', name));
    PARTS.forEach(([part, choices], p) => {
      if (!choices.length) return;
      const row = make('div', 'row');
      row.setAttribute('role', 'radiogroup');
      row.setAttribute('aria-label', `${whose} ${part}`);
      const label = make('span', 'part', part);
      label.setAttribute('aria-hidden', 'true');
      row.append(label);
      choices.forEach((choice, i) => {
        const pick = make('label', 'pick');
        pick.title = choice.name;
        const radio = make('input');
        radio.type = 'radio';
        radio.name = `${part}-${who}`;
        radio.checked = looks[who][part] === i;
        radio.setAttribute('aria-label', choice.name);
        radio.addEventListener('change', () => {
          looks[who][part] = i;
          d.onLook(who, { ...looks[who] });
          keep();
        });
        pick.append(radio, dab(choice.swatch, 100 + who * 50 + p * 10 + i));
        pick.insertAdjacentHTML('beforeend', RING);
        row.append(pick);
      });
      box.append(row);
    });
    return box;
  };

  // Small screens show one person at a time.
  const turns = make('div', 'turns');
  turns.setAttribute('role', 'group');
  turns.setAttribute('aria-label', 'who to dress');
  const turn = (who: number) => {
    sheet.dataset.who = String(who);
    [...turns.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === who)));
  };
  PEOPLE.forEach(({ name }, who) => {
    const b = make('button', '', name);
    b.type = 'button';
    b.addEventListener('click', () => turn(who));
    turns.append(b);
  });
  turn(0);

  const people = make('div', 'people');
  people.append(chooser(0), chooser(1));
  const go = button('go for a walk', 31);
  go.classList.add('go');
  sheet.append(title, turns, people, go);
  paper(sheet, 12, { rough: 3 });
  go.addEventListener('click', () => {
    if (root.dataset.phase !== 'opening') return;
    enter('walk');
    opening.inert = true;
    lane.focus({ preventScroll: true });
    setTimeout(() => { opening.hidden = true; }, FADE_MS);
    d.onBegin();
  });

  /* ---------- corner: sky and sound ---------- */

  const corner = make('div', 'corner');
  corner.setAttribute('role', 'group');
  corner.setAttribute('aria-label', 'sky and sound');
  const iconButton = (label: string, art: string): HTMLButtonElement => {
    const b = make('button', 'icon');
    b.type = 'button';
    b.title = label;
    b.setAttribute('aria-label', label);
    b.innerHTML = art;
    // After a mouse click or tap, hand the keyboard back to the walk.
    b.addEventListener('click', (e) => { if (e.detail) b.blur(); });
    corner.append(b);
    return b;
  };
  const skyButtons = SKIES.map(([s, label]) => {
    const b = iconButton(label, SKY_ICON[s]);
    b.addEventListener('click', () => { showSky(s); d.onSky(s); keep(); });
    return [s, b] as const;
  });
  const showSky = (s: Sky) => {
    sky = s;
    root.dataset.sky = s;
    for (const [k, b] of skyButtons) b.setAttribute('aria-pressed', String(k === s));
  };
  const speaker = iconButton('sound', SOUND_OFF);
  speaker.classList.add('speaker');
  const showSound = () => {
    speaker.innerHTML = d.sound.on ? SOUND_ON : SOUND_OFF;
    speaker.title = d.sound.on ? 'sound is on' : 'sound is off';
    speaker.setAttribute('aria-pressed', String(d.sound.on));
  };
  speaker.addEventListener('click', () => { d.sound.toggle(); showSound(); });
  paper(corner, 57, { rough: 2 });

  /* ---------- hint ---------- */

  const hintBox = make('div', 'hint');
  const hintText = make('p');
  hintBox.setAttribute('aria-live', 'polite');
  hintBox.append(hintText);
  paper(hintBox, 73, { rough: 2 });
  let wanted: string | null = null;
  let hintTimer = 0;
  const hint = (text: string | null) => {
    text ||= null;
    if (text === wanted) return;
    wanted = text;
    clearTimeout(hintTimer);
    const show = () => {
      hintText.textContent = wanted;
      hintBox.classList.toggle('shown', !!wanted);
    };
    if (!hintBox.classList.contains('shown') && !hintText.textContent) return show();
    hintBox.classList.remove('shown');
    hintTimer = window.setTimeout(show, HINT_MS);
  };

  /* ---------- ending ---------- */

  const end = make('div', 'end');
  const last = make('p', '', 'Two pairs of boots by the door. Still snowing.');
  last.id = 'last-line';
  const again = button('walk again', 44);
  again.setAttribute('aria-describedby', last.id);
  end.append(last, again);
  end.inert = true;
  paper(end, 88, { rough: 2.4 });
  let onAgain: (() => void) | null = null;
  let endTimer = 0;
  again.addEventListener('click', () => {
    const next = onAgain;
    if (!next) return;
    onAgain = null;
    clearTimeout(endTimer);
    end.inert = true;
    enter('walk');
    lane.focus({ preventScroll: true });
    next();
  });

  root.append(lane, opening, corner, hintBox, end);
  enter('opening');
  showSky(sky);
  showSound();
  if (saved.looks) ([0, 1] as const).forEach((who) => d.onLook(who, { ...looks[who] }));
  if (saved.sky) d.onSky(sky);

  return {
    hint,
    ending(next) {
      if (root.dataset.phase === 'end') return;
      onAgain = next;
      hint(null);
      enter('end');
      end.inert = false;
      // Wait for the fade, so a key pressed for the walk does not land on the button.
      endTimer = window.setTimeout(() => again.focus({ preventScroll: true }), ENDING_MS);
    },
  };
}
