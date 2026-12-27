/** The evening itself: who walks where, what is offered, and in what order. */
import { Container } from 'pixi.js';
import { PLACE, type Actor, type Frame, type Input, type Sound, type Stalls, type Story, type Street, type Ui } from '../core/types';
import { rng } from '../paint/brush';
import { Fight } from './fight';
import { Home } from './home';
import { Making } from './making';
import { footprints, tracks } from './marks';
import { Pair } from './pair';
import { Petting } from './petting';
import type { Cast, Scene } from './scene';
import { Snowballs } from './snowballs';
import { Snowman } from './snowman';
import { NEAR_STALL, Visit } from './visit';

export interface StoryDeps { me: Actor; you: Actor; stalls: Stalls; street: Street; sound: Sound; ui: Ui }

const HOW_TO_WALK = 'hold the arrow keys, or press and hold, to walk';

export function createStory({ me, you, stalls, street, sound, ui }: StoryDeps): Story {
  const view = new Container();
  const over = new Container();
  const chance = rng(5);
  const prints = footprints();
  const trail = tracks();
  const man = new Snowman();
  const balls = new Snowballs(chance);
  view.addChild(trail.view, prints.view, man.view);
  over.addChild(balls.view);

  const pair = new Pair(me, you, prints, sound);
  const cast: Cast = { me, you, pair, sound };
  const petting = new Petting(cast, street.cat);
  const visit = new Visit(cast, stalls);
  const making = new Making(cast, man, trail);
  const fight = new Fight(cast, balls, chance);
  const home = new Home(cast, street, ui, begin);
  const stallList = [stalls.kahwa, stalls.chestnut, stalls.shawl];

  /** What is going on just now; null while they simply stroll. */
  let scene: Scene | null = null;
  let walked = 0;
  /** Say how to do things only until it has been done once. */
  let knows = false;

  function begin(): void {
    scene = null;
    walked = 0;
    petting.leave();
    visit.leave();
    making.reset();
    fight.reset();
    home.reset();
    prints.clear();
    pair.reset();
    for (const who of [me, you]) {
      who.stance = 'stand';
      who.facing = 1;
      who.snow = 0;
      who.shawl(null);
      who.reach(null);
    }
    ui.hint(HOW_TO_WALK);
  }

  /** Walking along, with an eye out for things to do. Returns the hint. */
  function stroll(dt: number, input: Input): string | null {
    const from = me.x;
    pair.hands = true;
    pair.steer(input.walk, dt);
    walked += Math.abs(me.x - from);

    if (fight.arriving()) {
      scene = fight;
      fight.begin();
      return null;
    }
    const stall = stallList.find((s) => Math.abs(me.x - s.x) < NEAR_STALL);
    const offer = petting.near ? 'pet the cat' : stall ? stall.prompt : home.near ? 'go in' : making.invitation();
    if (input.act && offer) {
      knows = true;
      if (petting.near) { scene = petting; petting.begin(); }
      else if (stall) { scene = visit; visit.begin(stall); }
      else if (home.near) { scene = home; home.begin(); }
      else { scene = making; making.begin(); }
      return null;
    }
    if (walked < 90) return HOW_TO_WALK;
    return offer && !knows ? `${offer} (tap, or press space)` : offer;
  }

  function update(f: Frame, input: Input): void {
    const { dt } = f;
    let hint: string | null;
    if (scene) {
      const going = scene.update(dt, input);
      hint = scene.hint;
      if (!going) scene = null;
    } else hint = stroll(dt, input);
    pair.update(dt);
    man.update(dt);
    balls.update(dt);
    prints.update(dt);
    trail.update(dt);
    ui.hint(hint);
  }

  return {
    view,
    over,
    /** Both of them while they are apart in the snow fight, otherwise the visitor. */
    get focus() { return scene === fight ? (me.x + you.x) / 2 : Math.min(me.x, PLACE.homeDoor); },
    begin,
    update,
  };
}
