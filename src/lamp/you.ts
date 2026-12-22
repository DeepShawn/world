// "You": a body nobody ever sees. It exists only as something that stands in the light, so all the film shows of it is shadow.
import type { V3 } from '../gfx/world';
import { clamp } from '../core/math';

export interface Limb { /** hand, metres, in the body's own space (x: its left, y up, z: forward) */ at: V3; /** where the elbow points */ out?: V3; /** where the fingers point */ dir?: V3; /** palm normal */ palm?: V3; /** 0 open … 1 fist, or one value per finger, thumb first */ curl?: number | readonly number[]; fan?: number }
export interface Leg { at: V3; knee?: V3; toe?: number }
export interface Body { /** ground point under the hips */ pos: V3; /** turn around the vertical: 0 faces +z */ yaw: number; /** hip height */ hip: number; /** forward lean of the trunk, radians */ lean?: number; side?: number; twist?: number; nod?: number; tilt?: number; turn?: number; L: Limb; R: Limb; l: Leg; r: Leg; /** whole-body tilt about the feet: pitch, roll */ tip?: readonly [number, number]; scale?: number; coat?: number }
type M = readonly [V3, V3, V3];
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a: V3, b: V3): V3 => add(a, b, -1), dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a: V3): number => Math.hypot(...a), unit = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const ax = (a: number): M => { const c = Math.cos(a), s = Math.sin(a); return [[1, 0, 0], [0, c, s], [0, -s, c]]; }, ay = (a: number): M => { const c = Math.cos(a), s = Math.sin(a); return [[c, 0, -s], [0, 1, 0], [s, 0, c]]; }, az = (a: number): M => { const c = Math.cos(a), s = Math.sin(a); return [[c, s, 0], [-s, c, 0], [0, 0, 1]]; };
/** columns are the images of x, y, z */
const go = (m: M, p: V3): V3 => add(add(add([0, 0, 0], m[0], p[0]), m[1], p[1]), m[2], p[2]), mul = (a: M, b: M): M => [go(a, b[0]), go(a, b[1]), go(a, b[2])];
const bend = (a: V3, b: V3, l1: number, l2: number, pole: V3): [V3, V3] => { let d = sub(b, a), n = len(d); const max = (l1 + l2) * 0.999; if (n > max) { d = [d[0] * max / n, d[1] * max / n, d[2] * max / n]; n = max; } const u = unit(d), c = clamp((l1 * l1 + n * n - l2 * l2) / (2 * l1 * n), -1, 1), s = Math.sqrt(1 - c * c), q = unit(add(pole, u, -dot(pole, u))); return [add(add(a, u, l1 * c), q, l1 * s), add(a, d)]; };

export const LIMBS = 64;
export interface Sticks { Ya: number[][]; Yb: number[][]; Yc: number[]; Yn: number }
/** Fills the lists up and puts a ball around everything that is really there. */
export function pack(A: number[][], B: number[][]): Sticks { while (A.length > LIMBS) { A.pop(); B.pop(); } let c: V3 = [0, 0, 0]; const n = A.length; for (const p of [...A, ...B]) c = add(c, [p[0]!, p[1]!, p[2]!], 1 / (2 * n)); let r = 0; for (const p of [...A, ...B]) r = Math.max(r, Math.hypot(p[0]! - c[0], p[1]! - c[1], p[2]! - c[2]) + p[3]!); while (A.length < LIMBS) { A.push([...A[0]!]); B.push([...B[0]!]); } return { Ya: A, Yb: B, Yc: [...c, r], Yn: n }; }
/** Two unseen bodies as one. */
export const both = (a: Sticks, b: Sticks): Sticks => pack([...a.Ya.slice(0, a.Yn), ...b.Ya.slice(0, b.Yn)], [...a.Yb.slice(0, a.Yn), ...b.Yb.slice(0, b.Yn)]);
/** The body as rounded sticks: two lists of points with thickness, ready for the shaders, and a ball around everything. */
export function you(b: Body): Sticks {
  const A: number[][] = [], B: number[][] = [], S = b.scale ?? 1, coat = b.coat ?? 1, world = mul(ay(b.yaw), mul(ax(b.tip?.[0] ?? 0), az(b.tip?.[1] ?? 0))), W = (p: V3): V3 => add(b.pos, go(world, [p[0] * S, p[1] * S, p[2] * S]));
  const put = (p: V3, r: number, q: V3, s: number): void => { A.push([...W(p), r * S]); B.push([...W(q), s * S]); };
  const hip: V3 = [0, b.hip, 0], T = mul(ax(b.lean ?? 0), mul(az(b.side ?? 0), ay(b.twist ?? 0))), up = (p: V3): V3 => add(hip, go(T, p)), H = mul(T, mul(ay(b.turn ?? 0), mul(ax(b.nod ?? 0), az(b.tilt ?? 0)))), neck = up([0, 0.512, -0.008]), hd = (p: V3): V3 => add(neck, go(H, p));
  // skull, jaw, nose, short untidy hair, neck, collar
  put(hd([0, 0.168, 0.0]), 0.094, hd([0, 0.098, 0.036]), 0.057); put(hd([0, 0.182, -0.02]), 0.104, hd([0, 0.115, -0.045]), 0.078); put(hd([0, 0.152, 0.078]), 0.016, hd([0, 0.122, 0.099]), 0.0125); put(hd([0.045, 0.225, 0.03]), 0.056, hd([0.088, 0.13, 0.0]), 0.022); put(hd([-0.045, 0.225, 0.03]), 0.056, hd([-0.09, 0.14, -0.01]), 0.02); put(hd([-0.01, 0.245, -0.03]), 0.05, hd([0.05, 0.292, -0.075]), 0.006); put(up([0, 0.41, -0.01]), 0.07, hd([0, 0.09, -0.005]), 0.055); put(up([0.075, 0.455, -0.045]), 0.066, up([-0.075, 0.455, -0.045]), 0.066);
  // trunk in a loose jacket
  put(up([0.085, 0.33, 0]), 0.112, up([0.07, 0.08, 0]), 0.104); put(up([-0.085, 0.33, 0]), 0.112, up([-0.07, 0.08, 0]), 0.104); put(up([0.15, 0.405, 0]), 0.07, up([-0.15, 0.405, 0]), 0.07); put(up([0.075, 0.04, 0]), 0.112, up([0.085, -0.1 * coat, 0.01]), 0.108); put(up([-0.075, 0.04, 0]), 0.112, up([-0.085, -0.1 * coat, 0.01]), 0.108);
  const arm = (h: Limb, s: 1 | -1): void => {
    const sh = up([0.182 * s, 0.4, 0]), [el, wr] = bend(sh, h.at, 0.285, 0.255, h.out ?? [0.5 * s, -0.5, -0.8]); put(sh, 0.058 + 0.01 * coat, el, 0.045 + 0.011 * coat); put(el, 0.044 + 0.011 * coat, wr, 0.031 + 0.01 * coat);
    const d = unit(h.dir ?? sub(wr, el)), n0 = h.palm ?? [-s, 0, 0.2], n = unit(add(n0, d, -dot(n0, d))), w = cross(d, n), c = h.curl ?? 0.32, fan = h.fan ?? 0.04, k = (i: number): number => (typeof c === 'number' ? c : c[i]!), at = (a: number, b2: number, e: number): V3 => add(add(add(wr, w, a), d, b2), n, e), side = dot(w, cross([0, 1, 0], [0, 0, 1])) * 0 + 1;
    put(at(0.019 * side, 0.02, 0), 0.022, at(0.023 * side, 0.076, 0), 0.0185); put(at(-0.019 * side, 0.02, 0), 0.022, at(-0.021 * side, 0.072, 0), 0.0175);
    for (let i = 0; i < 4; i++) { const u = (1.5 - i) * 0.0185 * side, L = [0.074, 0.082, 0.076, 0.06][i]!, a = k(i + 1) * 1.45, f = (1.5 - i) * fan, base = at(u, 0.085 - Math.abs(1.2 - i) * 0.004, 0), d1 = unit(add(add([0, 0, 0], d, Math.cos(a) * Math.cos(f)), add([n[0] * Math.sin(a), n[1] * Math.sin(a), n[2] * Math.sin(a)], w, Math.sin(f) * side))), a2 = a * 2.1, d2 = unit(add(add([0, 0, 0], d, Math.cos(a2) * Math.cos(f)), add([n[0] * Math.sin(a2), n[1] * Math.sin(a2), n[2] * Math.sin(a2)], w, Math.sin(f) * side))), mid = add(base, d1, L * 0.52); if (typeof c === 'number' && c > 0.85) { put(base, 0.0105, mid, 0.0098); } else { put(base, 0.0112, mid, 0.0102); put(mid, 0.0102, add(mid, d2, L * 0.5), 0.0082); } }
    const t = k(0), td = unit(add(add([0, 0, 0], d, 0.72 + t * 0.2), add([n[0] * (0.25 + t * 0.7), n[1] * (0.25 + t * 0.7), n[2] * (0.25 + t * 0.7)], w, (0.75 - t * 0.55) * side))), tb = at(0.034 * side, 0.02, 0.004); put(tb, 0.0145, add(tb, td, 0.066), 0.0092);
  };
  arm(b.L, 1); arm(b.R, -1);
  const leg = (l: Leg, s: 1 | -1): void => { const h: V3 = [0.092 * s, b.hip, 0], [kn, an] = bend(h, add(l.at, [0, 0.075, 0]), 0.43, 0.42, l.knee ?? [0.12 * s, 0, 1]); put(h, 0.094, kn, 0.066); put(kn, 0.064, an, 0.05); const e = l.toe ?? 0; put(add(an, [0, -0.032, -0.025]), 0.043, add(an, [0.02 * s, -0.04 + Math.sin(e) * 0.17, Math.cos(e) * 0.15]), 0.034); };
  leg(b.l, 1); leg(b.r, -1);
  return pack(A, B);
}
/** Everything between two attitudes; angles and points simply blend. */
export function between(a: Body, b: Body, k: number): Body { const f = (x: unknown, y: unknown): unknown => (typeof x === 'number' && typeof y === 'number' ? x + (y - x) * k : Array.isArray(x) && Array.isArray(y) ? x.map((v, i) => f(v, y[i])) : x && y && typeof x === 'object' && typeof y === 'object' ? Object.fromEntries([...new Set([...Object.keys(x), ...Object.keys(y)])].map((q) => [q, f((x as Record<string, unknown>)[q], (y as Record<string, unknown>)[q])])) : x ?? y); return f(a, b) as Body; }
/** Attitudes through time: [second, attitude], eased between neighbours. */
export function acting(keys: readonly (readonly [number, Body])[]): (t: number) => Body { return (t) => { if (t <= keys[0]![0]) return keys[0]![1]; for (let i = 1; i < keys.length; i++) if (t < keys[i]![0]) { const [a, p] = keys[i - 1]!, [b, q] = keys[i]!, x = (t - a) / (b - a); return between(p, q, x * x * x * (x * (6 * x - 15) + 10)); } return keys[keys.length - 1]![1]; }; }

export const stand = (pos: V3, yaw: number, d: Partial<Body> = {}): Body => ({ pos, yaw, hip: 0.918, lean: 0.015, L: { at: [0.27, 0.8, 0.05] }, R: { at: [-0.27, 0.8, 0.05] }, l: { at: [0.115, 0, 0.02] }, r: { at: [-0.115, 0, -0.03] }, ...d });
/** Sitting on a chair, hands resting on the table in front. */
export const sit = (pos: V3, yaw: number, d: Partial<Body> = {}): Body => ({ pos, yaw, hip: 0.53, lean: 0.1, nod: 0.05, L: { at: [0.16, 0.8, 0.4], out: [0.8, -0.5, -0.4], dir: [-0.6, -0.05, 0.6], palm: [0, -1, 0], curl: 0.3 }, R: { at: [-0.16, 0.8, 0.4], out: [-0.8, -0.5, -0.4], dir: [0.6, -0.05, 0.6], palm: [0, -1, 0], curl: 0.3 }, l: { at: [0.13, 0, 0.42] }, r: { at: [-0.13, 0, 0.4] }, ...d });
/** Walking; `u` counts strides (one stride is two steps, 1.3 m). */
export function walk(pos: V3, yaw: number, u: number, d: Partial<Body> = {}): Body { const a = u * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), foot = (p: number): Leg => { const q = Math.sin(p), v = Math.cos(p); return { at: [0, Math.max(0, v) * 0.11 * (1 - 0.2 * q), q * 0.33], toe: v > 0 ? -0.5 * Math.max(0, -q) - 0.1 : q > 0.6 ? 0.25 : 0 }; }, l = foot(a), r = foot(a + Math.PI); return { pos, yaw, hip: 0.893 + 0.016 * Math.cos(2 * a), lean: 0.06, twist: -0.1 * s, L: { at: [0.27, 0.83 + 0.03 * Math.abs(s), -0.24 * s + 0.05] }, R: { at: [-0.27, 0.83 + 0.03 * Math.abs(s), 0.24 * s + 0.05] }, l: { ...l, at: [0.09, l.at[1], l.at[2]] }, r: { ...r, at: [-0.09, r.at[1], r.at[2]] }, side: 0.015 * c, ...d }; }
