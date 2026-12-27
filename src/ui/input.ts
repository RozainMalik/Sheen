import type { Input } from '../core/types';

/** A press shorter than this is a tap. */
const HOLD_MS = 140;
/** A slower press still counts as a tap if it never moved the person. */
const SLOW_TAP_MS = 400;
const DRAG_PX = 8;
/** Stop this close to the finger; start again only a little further out, so nobody dithers. */
const STOP_PX = 14;
const START_PX = 22;

const WALK_KEYS: Record<string, -1 | 1> = { arrowleft: -1, a: -1, arrowright: 1, d: 1 };
const ACT_KEYS = new Set([' ', 'enter', 'e', 'arrowup']);

interface Press { id: number; x: number; x0: number; y0: number; since: number; dragged: boolean; dir: number; walked: boolean }

/** `personX` gives the walker's position on screen in CSS pixels, so holding to either side of them walks that way. */
export function createInput(target: HTMLElement, personX: () => number): { read(): Input } {
  /** Physical key to direction, in the order pressed; the latest wins. */
  const held = new Map<string, -1 | 1>();
  let press: Press | null = null;
  let act = false;

  const release = () => {
    held.clear();
    press = null;
    act = false;
  };

  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const key = e.key.toLowerCase();
    const on = e.target instanceof Element ? e.target : null;
    if (on?.closest('input, select, textarea')) return;
    const dir = WALK_KEYS[key];
    if (dir) {
      e.preventDefault();
      if (!e.repeat) held.set(e.code, dir);
    } else if (ACT_KEYS.has(key) && !on?.closest('button, a')) {
      e.preventDefault();
      if (!e.repeat) act = true;
    }
  });
  addEventListener('keyup', (e) => {
    held.delete(e.code);
    // macOS swallows the keyup of anything released while Command is down.
    if (e.key === 'Meta') held.clear();
  });

  target.addEventListener('pointerdown', (e) => {
    if (press || e.button !== 0) return;
    press = { id: e.pointerId, x: e.clientX, x0: e.clientX, y0: e.clientY, since: performance.now(), dragged: false, dir: 0, walked: false };
    try { target.setPointerCapture(e.pointerId); } catch { /* the finger has already gone */ }
  });
  target.addEventListener('pointermove', (e) => {
    if (press?.id !== e.pointerId) return;
    press.x = e.clientX;
    if (Math.hypot(e.clientX - press.x0, e.clientY - press.y0) > DRAG_PX) press.dragged = true;
  });
  target.addEventListener('pointerup', (e) => {
    if (press?.id !== e.pointerId) return;
    const ms = performance.now() - press.since;
    if (!press.dragged && !press.walked && ms < SLOW_TAP_MS) act = true;
    press = null;
  });
  const lost = (e: PointerEvent) => { if (press?.id === e.pointerId) press = null; };
  target.addEventListener('pointercancel', lost);
  target.addEventListener('lostpointercapture', lost);
  target.addEventListener('contextmenu', (e) => e.preventDefault());

  addEventListener('blur', release);
  document.addEventListener('visibilitychange', () => { if (document.hidden) release(); });

  const pointerWalk = (): number => {
    if (!press || (!press.dragged && performance.now() - press.since < HOLD_MS)) return 0;
    const dx = press.x - target.getBoundingClientRect().left - personX();
    const side = Math.sign(dx);
    press.dir = Math.abs(dx) > (press.dir === side ? STOP_PX : START_PX) ? side : 0;
    if (press.dir) press.walked = true;
    return press.dir;
  };

  return {
    read() {
      const walk = [...held.values()].pop() ?? pointerWalk();
      const now = { walk, act };
      act = false;
      return now;
    },
  };
}
