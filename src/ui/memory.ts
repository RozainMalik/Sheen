import type { Look, Sky } from '../core/types';
import { COATS, HAIR, SCARVES } from '../people/looks';

const KEY = 'sheen';
export interface Saved { looks: [Look, Look]; sky: Sky }

/** What the visitor chose last time; empty where nothing usable was kept. */
export function recall(): Partial<Saved> {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Saved>;
    const within = (n: unknown, list: unknown[]) => Number.isInteger(n) && (n as number) >= 0 && (n as number) < list.length;
    const fine = (l: Look | undefined) => !!l && within(l.hair, HAIR) && within(l.coat, COATS) && within(l.scarf, SCARVES);
    return {
      looks: Array.isArray(s.looks) && fine(s.looks[0]) && fine(s.looks[1]) ? s.looks : undefined,
      sky: s.sky === 'day' || s.sky === 'dusk' || s.sky === 'night' ? s.sky : undefined,
    };
  } catch {
    return {};
  }
}

export function remember(s: Saved): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch { /* private window or storage full: simply forget */ }
}
