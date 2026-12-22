// Small deterministic maths kit. Everything on screen is a pure function of time,
// so there is no Math.random() anywhere in this project.

export type V3 = [number, number, number];
export const TAU = Math.PI * 2;

export const clamp = (x: number, a = 0, b = 1): number => (x < a ? a : x > b ? b : x);
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
export const unmix = (a: number, b: number, x: number): number => clamp((x - a) / (b - a));
export const smooth = (a: number, b: number, x: number): number => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const remap = (x: number, a: number, b: number, c: number, d: number): number => mix(c, d, unmix(a, b, x));

export const v3 = (x = 0, y = 0, z = 0): V3 => [x, y, z];
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
export const mad = (a: V3, b: V3, s: number): V3 => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a: V3): number => Math.hypot(a[0], a[1], a[2]);
export const norm = (a: V3): V3 => {
  const l = len(a);
  return l > 1e-9 ? [a[0] / l, a[1] / l, a[2] / l] : [0, 1, 0];
};
export const mix3 = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

/** Rotate p around a unit axis by angle a (Rodrigues). */
export const rotAxis = (p: V3, k: V3, a: number): V3 => {
  const c = Math.cos(a), s = Math.sin(a), d = dot(k, p) * (1 - c), x = cross(k, p);
  return [p[0] * c + x[0] * s + k[0] * d, p[1] * c + x[1] * s + k[1] * d, p[2] * c + x[2] * s + k[2] * d];
};

// --- hashing / noise -------------------------------------------------------

/** Integer hash to [0,1). */
export const hash1 = (n: number): number => {
  let x = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b);
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
};
export const hash2 = (a: number, b: number): number => hash1(Math.imul(a | 0, 0x1f123bb5) ^ Math.imul(b | 0, 0x5f356495));

/** Seeded stream for geometry building. */
export const rng = (seed: number): (() => number) => {
  let i = 0;
  return () => hash2(seed, ++i * 7 + 3);
};

/** Smooth 1D value noise in [-1,1]. */
export const noise1 = (x: number, seed = 0): number => {
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  return mix(hash2(i, seed), hash2(i + 1, seed), u) * 2 - 1;
};
export const fbm1 = (x: number, seed = 0): number => noise1(x, seed) * 0.6 + noise1(x * 2.1 + 7.3, seed + 1) * 0.28 + noise1(x * 4.3 + 1.7, seed + 2) * 0.12;

// --- curves ----------------------------------------------------------------

/** Catmull-Rom through points, t in [0,1] over the whole curve (centripetal-ish, clamped ends). */
export const crom = (pts: readonly V3[], t: number): V3 => {
  const n = pts.length - 1, x = clamp(t) * n, i = Math.min(n - 1, Math.floor(x)), f = x - i;
  const p1 = pts[i]!, p2 = pts[i + 1]!, p0 = pts[i - 1] ?? mad(p1, sub(p2, p1), -1), p3 = pts[i + 2] ?? mad(p2, sub(p2, p1), 1);
  const f2 = f * f, f3 = f2 * f, o: V3 = [0, 0, 0];
  for (let k = 0; k < 3; k++) {
    const a = p0[k]!, b = p1[k]!, c = p2[k]!, d = p3[k]!;
    o[k] = 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f2 + (3 * b - a - 3 * c + d) * f3);
  }
  return o;
};

/** Monotone-ish cubic through (x,y) knots — used for body profiles. Knots must ascend in x. */
export const spline = (knots: readonly (readonly [number, number])[]): ((x: number) => number) => {
  const n = knots.length, xs = knots.map((k) => k[0]), ys = knots.map((k) => k[1]);
  const d: number[] = [], m: number[] = [];
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1]! - ys[i]!) / (xs[i + 1]! - xs[i]!));
  m.push(d[0]!);
  for (let i = 1; i < n - 1; i++) m.push(d[i - 1]! * d[i]! <= 0 ? 0 : (d[i - 1]! + d[i]!) / 2);
  m.push(d[n - 2]!);
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
    const a = m[i]! / d[i]!, b = m[i + 1]! / d[i]!, s = a * a + b * b;
    if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]!; m[i + 1] = t * b * d[i]!; }
  }
  return (x) => {
    if (x <= xs[0]!) return ys[0]!;
    if (x >= xs[n - 1]!) return ys[n - 1]!;
    let i = 0;
    while (x > xs[i + 1]!) i++;
    const h = xs[i + 1]! - xs[i]!, t = (x - xs[i]!) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i]! + (t3 - 2 * t2 + t) * h * m[i]! + (-2 * t3 + 3 * t2) * ys[i + 1]! + (t3 - t2) * h * m[i + 1]!;
  };
};

// --- easing ----------------------------------------------------------------

export const ease = {
  in2: (t: number): number => { t = clamp(t); return t * t; },
  out2: (t: number): number => { t = 1 - clamp(t); return 1 - t * t; },
  out3: (t: number): number => { t = 1 - clamp(t); return 1 - t * t * t; },
  in3: (t: number): number => { t = clamp(t); return t * t * t; },
  out5: (t: number): number => { t = 1 - clamp(t); return 1 - t ** 5; },
  io2: (t: number): number => { t = clamp(t); return t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2; },
  io3: (t: number): number => { t = clamp(t); return t < 0.5 ? 4 * t ** 3 : 1 - 4 * (1 - t) ** 3; },
  ioS: (t: number): number => { t = clamp(t); return 0.5 - 0.5 * Math.cos(Math.PI * t); },
  /** overshoots once, then settles */
  back: (t: number): number => { t = clamp(t) - 1; return 1 + t * t * (2.70158 * t + 1.70158); },
  /** damped spring from 0 to 1 */
  spring: (t: number, f = 2.2, d = 5): number => (t <= 0 ? 0 : 1 - Math.exp(-d * t) * Math.cos(f * TAU * t)),
};
