import { curve, rng, type Pt } from '../paint/brush';

const NS = 'http://www.w3.org/2000/svg';

export interface PaperOpts {
  /** How far the edge wanders, in pixels. */
  rough?: number;
  /** 'torn' shows a paler fibre edge; 'inked' is a pencilled box with a loose wash inside. */
  edge?: 'torn' | 'inked';
}

const d = (pts: Pt[]) => 'M' + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L') + 'Z';

function sheet(w: number, h: number, inset: number, rough: number, step: number, seed: number): Pt[] {
  const r = rng(seed);
  const lean = () => (r() - 0.5) * rough * 1.6;
  const c: Pt[] = [
    [inset + lean(), inset + lean()], [w - inset + lean(), inset + lean()],
    [w - inset + lean(), h - inset + lean()], [inset + lean(), h - inset + lean()],
  ];
  const out: Pt[] = [];
  let drift = 0;
  c.forEach(([x0, y0], i) => {
    const [x1, y1] = c[(i + 1) % 4];
    const len = Math.hypot(x1 - x0, y1 - y0) || 1;
    const n = Math.max(2, Math.round(len / step));
    for (let k = 0; k < n; k++) {
      // Keep a little away from the corners so they come out worn, not sharp.
      const t = Math.max(5 / len, Math.min(1 - 5 / len, (k + r() * 0.3) / (n - 0.7)));
      drift = drift * 0.75 + (r() - 0.5) * rough;
      const off = drift + (r() - 0.5) * rough * 0.4;
      out.push([x0 + (x1 - x0) * t - ((y1 - y0) / len) * off, y0 + (y1 - y0) * t + ((x1 - x0) / len) * off]);
    }
  });
  return out;
}

/** Lay an uneven sheet of paper behind an element's contents and keep it the right size. */
export function paper(el: HTMLElement, seed: number, { rough = 2.4, edge = 'torn' }: PaperOpts = {}): void {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', `paper ${edge}`);
  svg.setAttribute('aria-hidden', 'true');
  el.prepend(svg);
  const add = (cls: string, path: string) => {
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('class', cls);
    p.setAttribute('d', path);
    svg.append(p);
  };
  const draw = () => {
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    if (!w || !h) return;
    svg.replaceChildren();
    if (edge === 'inked') {
      add('wash', d(curve(sheet(w, h, 6, rough, 30, seed + 1), true)));
      add('line', d(curve(sheet(w, h, 4, rough * 0.8, 34, seed), true)));
      return;
    }
    add('fibre', d(sheet(w, h, 3, rough, 7, seed)));
    add('sheet', d(sheet(w, h, 5, rough * 0.9, 9, seed + 1)));
  };
  new ResizeObserver(draw).observe(el);
}
