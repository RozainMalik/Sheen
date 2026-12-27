import { curve, oval, pencil, rect, snowCap, wash, type Ctx, type Pt, type Rng } from '../paint/brush';
import { INK, darker, lighter, mix } from '../paint/palette';

/**
 * What stands in each bay, read left to right:
 * w window, p papered window, c closed shutters, b carved window-seat (neighbouring
 * b's join up), s shuttered shop, D door, G open doorway, T the couple's window, . bare wall
 */
export type Bay = 'w' | 'p' | 'c' | 'b' | 's' | 'D' | 'G' | 'T' | '.';

export interface HouseOpts {
  wall: string;
  timber?: string;
  /** Number of window bays across, when no plan is given. */
  bays: number;
  storeys: number;
  balcony?: boolean;
  /** One string of bays per storey, top storey first. Storeys may have different numbers of bays. */
  plan?: string[];
  roof?: 'hip' | 'gable';
  /** Diagonal braces in the top storey. */
  braced?: boolean;
  /** Something put out over the window-seat rail. */
  hang?: 'chillies' | 'rug';
}

export const STOREY = 104;
export const ROOF = 120;
export const houseHeight = (storeys: number): number => storeys * STOREY + ROOF + 20;

export interface Opening { x: number; y: number; w: number; h: number }
/** Opening centres in house coordinates, so lamplight and doors can be placed over them. */
export interface HouseInfo { w: number; h: number; windows: Opening[]; doors: Opening[] }

const glass = mix(INK.slate, INK.walnutDark, 0.42);

export function archShape({ x, y, w, h }: Opening): Pt[] {
  return curve([
    [x - w / 2, y + h / 2], [x - w / 2, y - h * 0.22], [x - w * 0.3, y - h * 0.41], [x, y - h * 0.52],
    [x + w * 0.3, y - h * 0.41], [x + w / 2, y - h * 0.22], [x + w / 2, y + h / 2],
  ]);
}

/** Window bars: a plain cross above, a tighter lattice below. Also used to cut the bars out of lamplight. */
export function lattice(c: Ctx, r: Rng, { x, y, w, h }: Opening, colour: string, alpha = 0.8): void {
  const l = x - w / 2;
  const b = y + h / 2;
  const sill = y + h * 0.04;
  const o = { colour, alpha, width: 1.3, loose: 0.35, lift: 0.03 };
  pencil(c, r, [[x, y - h * 0.5], [x, b]], { ...o, width: 1.9 });
  pencil(c, r, [[l, sill], [l + w, sill]], { ...o, width: 1.9 });
  for (const k of [0.25, 0.75]) pencil(c, r, [[l + w * k, sill], [l + w * k, b]], o);
  for (const k of [0.33, 0.66]) pencil(c, r, [[l, sill + (b - sill) * k], [l + w, sill + (b - sill) * k]], o);
}

/** A plank door leaf standing on y = bottom. */
export function drawLeaf(c: Ctx, r: Rng, cx: number, bottom: number, w: number, h: number, colour: string): void {
  wash(c, r, rect(cx - w / 2, bottom - h, w, h), colour, { loose: 0.7, wet: 0.7, shade: 'top' });
  for (const k of [-0.18, 0.17]) pencil(c, r, [[cx + w * k, bottom - h + 2], [cx + w * k, bottom - 2]], { alpha: 0.42, width: 1 });
  for (const k of [0.24, 0.72]) wash(c, r, rect(cx - w / 2 + 1.5, bottom - h + h * k, w - 3, 4.5), darker(colour, 0.2), { loose: 0.5, wet: 0.4 });
  pencil(c, r, oval(cx + w * 0.33, bottom - h * 0.48, 2, 2.6, 8), { closed: true, alpha: 0.8, width: 1.1, loose: 0.2 });
}

/** Dried red chillies on a string, put out before winter. */
function chillies(c: Ctx, r: Rng, x: number, y: number, len: number): void {
  pencil(c, r, [[x, y - 5], [x + 0.6, y + len]], { alpha: 0.6, width: 0.9, loose: 0.3 });
  const red = mix(INK.brick, '#96504a', 0.72);
  for (let k = 0; k < len / 3.1; k++) {
    const s = k % 2 ? 1 : -1;
    const y0 = y + k * 3.1;
    wash(c, r, curve([[x, y0], [x + s * 4.4, y0 + 2 + r() * 1.5], [x + s * (4 + r() * 2.4), y0 + 8], [x + s * 1.2, y0 + 4]], true, 3), r() < 0.35 ? darker(red, 0.2) : red, { loose: 0.3, wet: 0.4, noEdge: true });
  }
}

function rug(c: Ctx, r: Rng, x: number, y: number): void {
  const body = mix(INK.rose, INK.plaster, 0.25);
  wash(c, r, [[x, y], [x + 42, y - 0.6], [x + 41, y + 33], [x + 21, y + 34.5], [x + 1, y + 33]], body, { loose: 0.8, shade: 'left', wet: 0.7 });
  for (const [dy, col] of [[5, INK.denim], [9, INK.plaster], [25, INK.plaster], [28.5, INK.denim]] as const)
    wash(c, r, rect(x + 1, y + dy, 40, 2.4), col, { loose: 0.4, body: 0.75, noEdge: true, wet: 0.3 });
  for (const dx of [10, 21, 32]) wash(c, r, [[x + dx, y + 13], [x + dx + 4, y + 18], [x + dx, y + 23], [x + dx - 4, y + 18]], darker(body, 0.25), { loose: 0.4, body: 0.7, noEdge: true });
  for (let k = 0; k < 10; k++) pencil(c, r, [[x + 2 + k * 4.1, y + 34], [x + 2.4 + k * 4.1, y + 37.5]], { alpha: 0.4, width: 0.9, lift: 0 });
}

function icicles(c: Ctx, r: Rng, x: number, y: number, n: number): void {
  for (let k = 0; k < n; k++) {
    const l = 5 + r() * 11;
    wash(c, r, [[x - 1.4, y], [x + 1.4, y], [x + 0.2, y + l]], mix(INK.snow, INK.hill, 0.4), { loose: 0.2, wet: 0.2, body: 0.85, noEdge: true });
    x += 5 + r() * 7;
  }
}

function hipRoof(c: Ctx, r: Rng, L: number, R: number, eave: number): void {
  const W = R - L;
  const top = eave - ROOF + 32;
  const a = L + W * (0.25 + r() * 0.08);
  const b = L + W * (0.62 + r() * 0.1);
  const outline: Pt[] = [
    ...curve([[L - 27, eave - 1], [L + (a - L) * 0.3, eave - 32], [a - 5, top + 5]]), [a + 2, top],
    [(a + b) / 2, top + 2.5], [b - 2, top + 1], ...curve([[b + 5, top + 6], [R - (R - b) * 0.32, eave - 31], [R + 27, eave]]),
  ];
  wash(c, r, [...outline, [R + 25, eave + 6], [L - 25, eave + 6]], INK.tin, { shade: 'left', loose: 1.2 });
  // Corrugations, where the snow has already slid away.
  for (let x = L + 6; x < R - 4; x += 7.5) pencil(c, r, [[x + (x < (L + R) / 2 ? 3 : -3), eave - 26], [x, eave + 4]], { alpha: 0.28, width: 0.9, loose: 0.3 });
  const slip = L + W * (0.2 + r() * 0.5);
  const lower: Pt[] = [];
  for (let k = 0; k <= 8; k++) {
    const x = R + 24 - ((W + 48) * k) / 8;
    const gone = Math.exp(-(((x - slip) / 34) ** 2));
    lower.push([x, eave - 3 - r() * 7 - gone * 24]);
  }
  const lift = outline.map(([x, y]): Pt => [x, y - 7 + Math.abs((x - (L + R) / 2) / W) * 6]);
  wash(c, r, [...lift, ...curve(lower)], INK.snow, { wet: 0.4, shade: 'left', loose: 1.1, noEdge: true });
  pencil(c, r, lift, { alpha: 0.32, lift: 0.22 });
  pencil(c, r, curve([[b, top + 2], [b + 12, eave - 52], [b + 22, eave - 30]]), { alpha: 0.2, lift: 0.3 });
  pencil(c, r, [[L - 26, eave + 6], [R + 26, eave + 6]], { alpha: 0.6, width: 1.5 });
  icicles(c, r, slip - 24, eave + 5, 5);
}

/** The gable faces the lane: a plank attic, open to the air for drying things. */
function gableRoof(c: Ctx, r: Rng, L: number, R: number, eave: number, timber: string): void {
  const top = eave - ROOF + 26;
  const m = (L + R) / 2 + (r() - 0.5) * 14;
  const plank = lighter(timber, 0.16);
  wash(c, r, [[L + 2, eave + 6], [m, top + 8], [R - 2, eave + 6]], plank, { shade: 'left', loose: 1 });
  for (let x = L + 16; x < R - 10; x += 11 + r() * 3) {
    const t = x < m ? (x - L) / (m - L) : (R - x) / (R - m);
    pencil(c, r, [[x, eave + 4], [x, eave + 6 - (eave - top - 4) * t]], { alpha: 0.36, width: 1 });
  }
  const o: Opening = { x: m, y: eave - 24, w: 30, h: 42 };
  wash(c, r, archShape(o), darker(timber, 0.45), { loose: 0.6, shade: 'top' });
  wash(c, r, curve([[m - 14, eave - 4], [m - 8, eave - 15], [m + 3, eave - 11], [m + 13, eave - 16], [m + 14, eave - 4]]), mix(INK.ochre, INK.plaster, 0.35), { loose: 1.2, wet: 0.8 });
  pencil(c, r, archShape(o), { alpha: 0.5 });
  const side = (x0: number, dir: number) => {
    const band: Pt[] = [[m - dir, top - 3], [x0 + dir * 30, eave + 3], [x0 + dir * 25, eave + 12], [m - dir * 2, top + 11]];
    wash(c, r, band, INK.tin, { loose: 0.8 });
    const snow = curve([[m - dir, top - 9], [(m + x0) / 2 + dir * 6, (top + eave) / 2 - 15 - r() * 3], [x0 + dir * 24, eave - 11], [x0 + dir * 32, eave + 1], [(m + x0) / 2 + dir * 14, (top + eave) / 2 + 3], [m, top + 4]], true);
    wash(c, r, snow, INK.snow, { loose: 0.8, wet: 0.4, noEdge: true, shade: dir < 0 ? 'left' : 'none' });
    pencil(c, r, [[x0 + dir * 27, eave + 10], [m, top + 12]], { alpha: 0.5 });
  };
  side(L, -1);
  side(R, 1);
  // One soft lump over the ridge, where the two slopes meet.
  wash(c, r, curve([[m - 17, top + 1], [m - 9, top - 6], [m, top - 10], [m + 9, top - 6], [m + 17, top + 1], [m + 7, top + 3], [m, top], [m - 7, top + 3]], true), INK.snow, { loose: 0.5, wet: 0.3, noEdge: true });
}

/**
 * An old-city Kashmiri house: brick or plaster laced with timber, small lattice windows,
 * a projecting carved window-seat, and a tin roof under snow.
 * Drawn with its base line at y = h - 6 and 34 units of eave either side.
 */
export function drawHouse(c: Ctx, r: Rng, w: number, o: HouseOpts): HouseInfo {
  const timber = o.timber ?? INK.walnut;
  const plan = o.plan ?? Array.from({ length: o.storeys }, (_, s) =>
    Array.from({ length: o.bays }, (_, b) => (s === o.storeys - 1 && b === o.bays >> 1 ? 'D' : o.balcony && s === 0 && b < 2 ? 'b' : 'w')).join(''));
  const h = houseHeight(o.storeys);
  const L = 34;
  const R = w - 34;
  const base = h - 6;
  const wallTop = base - o.storeys * STOREY;
  const info: HouseInfo = { w, h, windows: [], doors: [] };

  const cx = r() < 0.5 ? L + (R - L) * 0.2 : R - (R - L) * 0.24;
  wash(c, r, rect(cx - 11, wallTop - ROOF + 30, 21, 70), mix(o.wall, INK.brick, 0.6), { loose: 1.1, shade: 'left' });
  wash(c, r, rect(cx - 14, wallTop - ROOF + 28, 27, 6), INK.brick, { loose: 0.7 });
  snowCap(c, r, cx - 15, wallTop - ROOF + 28, cx + 15, wallTop - ROOF + 28, 8);

  wash(c, r, rect(L, wallTop + 3, R - L, base - wallTop - 3), o.wall, { shade: 'left' });
  // Brick shows in a few patches, courses lined up within each; the rest is left to the eye.
  for (let k = 0; k < 4 + o.storeys * 2; k++) {
    const px = L + 8 + r() * (R - L - 50);
    const py = wallTop + 16 + Math.floor(r() * ((base - wallTop - 60) / 6)) * 6;
    const rows = 2 + Math.floor(r() * 4);
    for (let j = 0; j < rows; j++) for (let i = 0; i < 2 + r() * 3; i++) {
      const x = px + i * 12 + (j % 2) * 6 + r() * 1.5;
      if (x < R - 14 && r() < 0.85) wash(c, r, rect(x, py + j * 6, 10, 4), r() < 0.5 ? darker(mix(o.wall, INK.brick, 0.6), 0.2) : lighter(mix(o.wall, INK.brick, 0.5), 0.16), { loose: 0.5, body: 0.62, noEdge: true, wet: 0.2 });
    }
  }

  // Timber lacing: two thin beams with the joist ends showing between them.
  const beam = (pts: Pt[], tone = timber) => wash(c, r, pts, tone, { loose: 0.8, wet: 0.7 });
  for (let s = 1; s < o.storeys; s++) {
    const y = wallTop + s * STOREY - 3;
    for (let x = L + 7 + r() * 4; x < R - 6; x += 13 + r() * 2) wash(c, r, rect(x, y + 3, 5, 5.5), darker(timber, 0.22), { loose: 0.5, wet: 0.4, noEdge: true });
    beam(rect(L - 3, y - 1, R - L + 6, 4.6));
    beam(rect(L - 3, y + 8, R - L + 6, 4.6));
  }
  beam(rect(L - 2, base - 7, R - L + 4, 7), darker(o.wall, 0.3));
  for (const x of [L, R]) beam(rect(x - 3, wallTop + 6, 6, base - wallTop - 8));
  if (o.braced) {
    const y0 = wallTop + 10;
    const y1 = wallTop + STOREY - 6;
    const n = plan[0].length;
    const bw = (R - L) / n;
    for (let k = 1; k < n; k++) beam(rect(L + k * bw - 2.5, y0, 5, y1 - y0));
    for (const [x0, x1] of [[L + 4, L + bw * 0.27], [R - 4, R - bw * 0.27]]) beam([[x0 - 2, y1], [x0 + 2.5, y1], [x1 + 2, y0], [x1 - 2.5, y0]], lighter(timber, 0.1));
  }

  const frame = lighter(timber, 0.2);
  const window = (win: Opening, kind: 'w' | 'p' | 'c' | 'T') => {
    const { x, y, w: ww, h: wh } = win;
    const out = rect(x - ww / 2 - 4.5, y - wh / 2 - 6, ww + 9, wh + 10);
    if (kind === 'T') for (const d of [-1, 1]) {
      // Shutters folded back against the wall.
      const e = x + d * (ww / 2 + 4);
      const sh: Pt[] = [[e, y - wh / 2 - 3], [e + d * 19, y - wh / 2], [e + d * 19, y + wh / 2 + 1], [e, y + wh / 2 + 3]];
      wash(c, r, sh, mix(INK.sage, INK.walnut, 0.25), { loose: 0.7, shade: 'left', wet: 0.7 });
      for (const k of [0.36, 0.7]) pencil(c, r, [[e + d * 3, y - wh / 2 + wh * k], [e + d * 17, y - wh / 2 + wh * k]], { alpha: 0.45, width: 1 });
      pencil(c, r, sh, { closed: true, alpha: 0.4, width: 1 });
    }
    wash(c, r, out, frame, { loose: 0.8, wet: 0.7 });
    if (kind === 'c') {
      wash(c, r, rect(x - ww / 2, y - wh / 2, ww, wh), darker(frame, 0.13), { loose: 0.6, shade: 'left', wet: 0.7 });
      for (const k of [-0.25, 0, 0.25]) pencil(c, r, [[x + ww * k, y - wh / 2 + 1], [x + ww * k, y + wh / 2 - 1]], { alpha: k ? 0.3 : 0.65, width: k ? 0.9 : 1.4 });
      for (const k of [-0.28, 0.24]) pencil(c, r, [[x - ww / 2 + 2, y + wh * k], [x + ww / 2 - 2, y + wh * k]], { alpha: 0.4, width: 1.1 });
    } else {
      wash(c, r, archShape(win), kind === 'p' ? mix(INK.plaster, INK.hill, 0.45) : glass, { loose: 0.5, shade: 'top', wet: 0.8 });
      lattice(c, r, win, kind === 'p' ? timber : lighter(timber, 0.45));
      if (kind === 'w' && r() < 0.3) wash(c, r, [[x + ww * 0.08, y - wh * 0.36], [x + ww * 0.3, y - wh * 0.26], [x - ww * 0.12, y + wh * 0.02], [x - ww * 0.34, y + wh * 0.02]], INK.snowShade, { loose: 0.5, body: 0.16, noEdge: true });
    }
    pencil(c, r, out, { closed: true, alpha: 0.42, width: 1.1, lift: 0.2 });
  };

  const door = (x: number, open: boolean) => {
    const o2: Opening = { x, y: base - 41.5, w: 44, h: 83 };
    wash(c, r, rect(x - 28, base - 91, 56, 91), lighter(timber, 0.12), { loose: 0.9 });
    if (open) wash(c, r, rect(x - 22, base - 83, 44, 83), darker(INK.walnutDark, 0.4), { loose: 0.4, shade: 'top' });
    else drawLeaf(c, r, x, base, 44, 83, darker(mix(timber, INK.slate, r() * 0.5), 0.14));
    for (let k = -22; k < 22; k += 7.4) pencil(c, r, curve([[x + k, base - 85], [x + k + 3.7, base - 89.5], [x + k + 7.4, base - 85]]), { alpha: 0.4, width: 0.9, loose: 0.2 });
    snowCap(c, r, x - 32, base - 91, x + 32, base - 91.5, 8);
    info.doors.push(o2);
  };

  const shop = (x0: number, x1: number, top: number) => {
    // A shut-up shop: loose planks slotted in, a plank bench, a dented tin awning.
    const y0 = base - 74;
    wash(c, r, rect(x0, y0 - 4, x1 - x0, 58), darker(timber, 0.12), { loose: 0.8, shade: 'top' });
    const n = Math.round((x1 - x0) / 13);
    for (let k = 0; k < n; k++) {
      const pw = (x1 - x0 - 6) / n;
      wash(c, r, rect(x0 + 3 + k * pw, y0 + (r() < 0.2 ? 4 : 0), pw - 1.2, 50), mix(INK.sage, k % 3 ? timber : INK.plaster, 0.35 + r() * 0.2), { loose: 0.5, wet: 0.7 });
    }
    wash(c, r, rect(x0 - 5, base - 21, x1 - x0 + 10, 7), lighter(timber, 0.15), { loose: 0.8 });
    wash(c, r, rect(x0, base - 14, x1 - x0, 13), darker(o.wall, 0.22), { loose: 0.8 });
    wash(c, r, [[x0 - 1, top + 5], [x1 + 1, top + 4], [x1 + 11, top + 17], [x0 - 11, top + 18]], INK.tin, { loose: 0.9, shade: 'left' });
    snowCap(c, r, x0 - 8, top + 12, x1 + 8, top + 11, 13);
    snowCap(c, r, x0 - 6, base - 20, x0 + (x1 - x0) * 0.6, base - 20, 5);
  };

  const seats: { x: number; y: number; w: number }[] = [];
  plan.forEach((row, s) => {
    const y = wallTop + 5 + s * STOREY;
    const bay = (R - L) / row.length;
    for (let b = 0; b < row.length; b++) {
      const x = L + (b + 0.5) * bay + (r() - 0.5) * 5;
      const kind = row[b] as Bay;
      if (kind === '.') continue;
      if (kind === 'D' || kind === 'G') door(x, kind === 'G');
      else if (kind === 's') shop(L + b * bay + 9, L + (b + 1) * bay - 9, y + 5);
      else if (kind === 'b') {
        if (row[b - 1] === 'b') continue;
        let n = 1;
        while (row[b + n] === 'b') n++;
        seats.push({ x: L + b * bay + (b ? 5 : -13), y: y + 13, w: n * bay + (b && b + n < row.length ? -10 : 8) });
      } else {
        const win: Opening = kind === 'T' ? { x, y: y + 51, w: 58, h: 60 } : { x, y: y + 54 + (r() - 0.5) * 4, w: Math.min(34, bay * 0.5) - r() * 3, h: 52 - r() * 5 };
        window(win, kind);
        snowCap(c, r, x - win.w / 2 - 8, y + 54 + win.h / 2 + 4, x + win.w / 2 + 8, y + 54 + win.h / 2 + 4, 5.5);
        info.windows.push(win);
      }
    }
  });

  if (o.roof === 'gable') gableRoof(c, r, L, R, wallTop, timber);
  else hipRoof(c, r, L, R, wallTop);

  for (const { x: bx, y: by, w: bw } of seats) {
    // The zoon dub: a carved window-seat hanging out over the lane.
    for (const x of [bx + 16, bx + bw - 20]) wash(c, r, curve([[x - 4, by + 72], [x + 6, by + 72], [x + 4, by + 84], [x - 1, by + 96], [x - 4, by + 94]], true, 4), darker(timber, 0.18), { loose: 0.6 });
    wash(c, r, rect(bx, by, bw, 76), lighter(timber, 0.1), { loose: 1, shade: 'left' });
    const n = Math.max(2, Math.round(bw / 36));
    for (let k = 0; k < n; k++) {
      const win: Opening = { x: bx + 4 + ((bw - 8) * (k + 0.5)) / n, y: by + 28, w: (bw - 8) / n - 12, h: 35 };
      if (k === n - 1 && n > 2) window(win, 'c');
      else {
        wash(c, r, archShape(win), glass, { loose: 0.5, shade: 'top', wet: 0.8 });
        lattice(c, r, win, lighter(timber, 0.45));
        pencil(c, r, archShape(win), { alpha: 0.4, width: 1 });
        info.windows.push(win);
      }
    }
    pencil(c, r, [[bx, by + 51], [bx + bw, by + 50.5]], { alpha: 0.55, width: 1.5 });
    for (let x = bx + 5; x < bx + bw - 8; x += 9.5) pencil(c, r, oval(x + 4.6, by + 58, 3, 4.4, 9), { closed: true, alpha: 0.32, width: 0.9, loose: 0.2 });
    for (let x = bx + 2; x < bx + bw - 6; x += 9.5) wash(c, r, curve([[x, by + 73], [x + 9, by + 73], [x + 4.7, by + 82]], true, 3), lighter(timber, 0.04), { loose: 0.3, wet: 0.4 });
    pencil(c, r, [[bx, by + 1], [bx, by + 75]], { alpha: 0.45 });
    snowCap(c, r, bx - 7, by + 1, bx + bw + 7, by + 1, 11);
    if (o.hang === 'chillies') [0.16, 0.24, 0.31].forEach((k, i) => chillies(c, r, bx + bw * k, by + 80, 22 + i * 5 - (i === 2 ? 12 : 0)));
    if (o.hang === 'rug') rug(c, r, bx + bw * 0.42, by + 49);
  }
  pencil(c, r, [[L - 3, wallTop + 9], [L - 3, base]], { alpha: 0.45 });
  pencil(c, r, [[R + 3, wallTop + 9], [R + 3, base]], { alpha: 0.35, lift: 0.25 });
  return info;
}
