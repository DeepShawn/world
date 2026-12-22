// Small helpers for staging: camera paths, eased values, and the unseen body's hands.
import type { Eye, V3 } from '../gfx/world';
import { clamp } from '../core/math';
/** Smooth curve through keys [second, ...values] that never swings past them (monotone cubic). */
export function through(k: readonly (readonly number[])[]): (t: number) => number[] {
  const n = k.length, m = k[0]!.length - 1, h = k.slice(1).map((b, i) => b[0]! - k[i]![0]!), d = k.map((_, i) => Array.from({ length: m }, (_, j) => { const s = (q: number): number => (k[q + 1]![j + 1]! - k[q]![j + 1]!) / h[q]!; if (n === 1) return 0; if (i === 0) return s(0) * (n > 2 ? 0.6 : 1); if (i === n - 1) return s(n - 2) * (n > 2 ? 0.6 : 1); const a = s(i - 1), b = s(i); if (a * b <= 0) return 0; const w1 = 2 * h[i]! + h[i - 1]!, w2 = h[i]! + 2 * h[i - 1]!; return (w1 + w2) / (w1 / a + w2 / b); }));
  return (t) => { if (t <= k[0]![0]!) return k[0]!.slice(1); if (t >= k[n - 1]![0]!) return k[n - 1]!.slice(1); let i = 0; while (t > k[i + 1]![0]!) i++; const H = h[i]!, x = (t - k[i]![0]!) / H, x2 = x * x, x3 = x2 * x; return Array.from({ length: m }, (_, j) => (2 * x3 - 3 * x2 + 1) * k[i]![j + 1]! + (x3 - 2 * x2 + x) * H * d[i]![j]! + (3 * x2 - 2 * x3) * k[i + 1]![j + 1]! + (x3 - x2) * H * d[i + 1]![j]!); };
}
export type CamKey = readonly [number, number, number, number, number, number, number, number, number?];
/** Camera path: [second, position xyz, target xyz, field of view, roll]. */
export const cam = (keys: readonly CamKey[], o: { shake?: number; seed?: number } = {}): ((t: number) => Eye) => { const f = through(keys.map((k) => [...k.slice(0, 8), k[8] ?? 0] as number[])), s = o.shake ?? 0.004, q = o.seed ?? 0, w = (t: number, a: number): number => Math.sin(t * 1.13 + a * 5.1 + q) * 0.6 + Math.sin(t * 2.31 + a * 2.7 + q * 3) * 0.3 + Math.sin(t * 4.7 + a * 8.3) * 0.1; return (t) => { const [x, y, z, a, b, c, fov, roll] = f(t); return { pos: [x! + w(t, 1) * s, y! + w(t, 2) * s, z! + w(t, 3) * s], at: [a! + w(t, 4) * s, b! + w(t, 5) * s, c!], fov: fov!, roll: roll! }; }; };
/** 0 before a, 1 after b, smooth in between. */
export const ramp = (t: number, a: number, b: number): number => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); };
export const ease3 = (x: number): number => 1 - (1 - clamp(x)) ** 3;
export const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
export const mix3 = (a: V3, b: V3, k: number): V3 => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
/** Values through time: [second, value], smooth between neighbours. */
export const keys = (k: readonly (readonly [number, number])[]) => (t: number): number => { if (t <= k[0]![0]) return k[0]![1]; for (let i = 1; i < k.length; i++) if (t < k[i]![0]) return mix(k[i - 1]![1], k[i]![1], ramp(t, k[i - 1]![0], k[i]![0])); return k[k.length - 1]![1]; };
/** A point or direction of the room in the unseen body's own space. */
export const inBody = (pos: V3, yaw: number, w: V3): V3 => { const c = Math.cos(yaw), s = Math.sin(yaw), x = w[0] - pos[0], z = w[2] - pos[2]; return [x * c - z * s, w[1] - pos[1], x * s + z * c]; };
export const dirBody = (yaw: number, d: V3): V3 => inBody([0, 0, 0], yaw, d);
