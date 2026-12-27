/** Every colour in the game comes from here: dusty, low-chroma pigments on warm paper. */
export const INK = {
  paper: '#f1ece1',
  snow: '#f3f0e9',
  snowShade: '#cdd2d6',
  snowDeep: '#b3bcc4',
  line: '#4f4a52',
  walnut: '#87705f',
  walnutDark: '#64544b',
  brick: '#b0917f',
  clay: '#c4a894',
  plaster: '#d9cbb6',
  slate: '#8895a1',
  tin: '#9aa3a6',
  hill: '#b4bfc7',
  sage: '#8f9c89',
  pine: '#73827a',
  ochre: '#c3a16c',
  rose: '#b98983',
  plum: '#85707f',
  denim: '#71839a',
  copper: '#b07f5f',
  lamp: '#ecc98b',
  skin: '#d3a88c',
  hair: '#4b403d',
} as const;

export type Rgb = [number, number, number];

export const toRgb = (hex: string): Rgb => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];

export const rgba = (hex: string, a: number): string => {
  const [r, g, b] = toRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
};

/** Blend two hex colours; t = 0 gives a, t = 1 gives b. */
export function mix(a: string, b: string, t: number): string {
  const A = toRgb(a);
  const B = toRgb(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

export const darker = (c: string, t = 0.25): string => mix(c, '#3d3a48', t);
export const lighter = (c: string, t = 0.25): string => mix(c, '#fbf7ee', t);
