// The registered colours. Nothing in the film may use a colour that is not listed here (blending aside).
export const PALETTE = {
  deep: '#07111F', navy: '#0B1320', ice: '#EAF7FF', cyan: '#35D9E8', violet: '#7C83FF', purple: '#A88CFF', red: '#FF4668', warm: '#FFD166', dim: '#587083', black: '#000000',
} as const;
export type Hue = keyof typeof PALETTE;
export type RGB = readonly [number, number, number];
const parse = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as unknown as RGB;
export const INK = Object.fromEntries(Object.entries(PALETTE).map(([k, v]) => [k, parse(v)])) as Record<Hue, RGB>;
export type Color = Hue | RGB;
export const rgb = (c: Color): RGB => (typeof c === 'string' ? INK[c] : c);
export const blend = (a: Color, b: Color, t: number): RGB => { const p = rgb(a), q = rgb(b), k = t < 0 ? 0 : t > 1 ? 1 : t; return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k]; };
