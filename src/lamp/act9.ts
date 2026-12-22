// The others: every lamp that ever waited for somebody. Twelve words, twelve lights; then six; then one. Lines 66-75.
import type { Ctx, Shot } from './film';
import type { Take } from '../gfx/cine';
import type { Eye, V3 } from '../gfx/world';
import { line } from '../core/cues';
import { act, alive, P, run, striding } from '../figure/poses';
import type { Pose } from '../figure/rig';
import { ease3, mix, mix3, ramp } from './kit';
import { Q } from './act1';
import { place } from './act3';
import { BULBS } from './bulbs';

const HITS: readonly number[] = [66, 67, 68, 69, 70, 71].flatMap((n) => [line(n), line(n, 1)]), COUNT: readonly number[] = [line(72), line(72, 1), line(73), line(73, 1), line(74), line(74, 1)], LASTONE = line(75), T76 = line(76);
/** where the twelve hang, and from which side one comes to them */
const SPOT: readonly V3[] = (() => { const p: V3[] = [[0, 0, 0]]; let a = 0.4; for (let k = 1; k < 13; k++) { a += [1.35, -1.9, 1.15, 2.2, -1.5, 1.75, -2.1, 1.2, 1.9, -1.45, 2.0, -1.3][k - 1]!; const q = p[k - 1]!, y = [0.7, -1.0, 0.5, 1.1, -0.9, -0.6, 1.2, -0.7, 0.8, -1.1, 0.4, 0.6][k - 1]!; p.push([q[0] + 2.7 * Math.cos(a), q[1] + y, q[2] + 2.7 * Math.sin(a)]); } return p; })();
const VIEW: readonly (readonly [number, number, number])[] = [[0.2, 0.05, 0.62], [1.5, 0.22, 0.5], [-1.2, -0.28, 0.46], [2.6, 0.1, 0.42], [0.6, 0.38, 0.55], [-2.2, -0.12, 0.4], [1.1, -0.34, 0.5], [3.0, 0.16, 0.44], [-0.7, 0.3, 0.42], [2.1, -0.2, 0.38], [-1.7, 0.05, 0.36], [0.3, 0.0, 0.32], [0.9, 0.05, 1.0]];
const seat = (k: number): V3 => { const s = SPOT[k]!, [a, b, r] = VIEW[k]!; return [s[0] + r * Math.cos(b) * Math.sin(a), s[1] + r * Math.sin(b), s[2] + r * Math.cos(b) * Math.cos(a)]; };
const WHO: readonly Pose[] = [Q.stand, Q.reach, Q.curl, Q.palm, Q.read, P.fall, Q.rise, striding, Q.float, P.dive, run(0.3), Q.reach];
/** k: the one in front; it changes while the camera is on its way */
const at = (t: number): { k: number; x: number } => { let k = 0; while (k < 12 && t > HITS[k]! + 0.34) k++; return { k, x: k === 0 ? 1 : 0 }; };
const hallEye = (t: number): Eye => { let j = 0; while (j < 12 && t > HITS[j]!) j++; const from = Math.max(0, j - 1), T0 = j === 0 ? 146 : HITS[j - 1]! + 0.13, T1 = j < 12 ? HITS[j]! - 0.10 : HITS[11]! + 0.95, u = Math.max(0, Math.min(1, (t - T0) / (T1 - T0))), e = j === 0 ? 1 : u * u * u * (u * (6 * u - 15) + 10), a = seat(from), b = seat(Math.min(12, j)), arc = Math.sin(Math.PI * e) * 0.5, p = mix3(a, b, e), s = mix3(SPOT[from]!, SPOT[Math.min(12, j)]!, Math.min(1, e * 1.25)), push = j < 12 ? 0.12 * ramp(t, T1 - 0.2, HITS[j]! + 0.13) : 0; return { pos: [p[0], p[1] + arc, p[2]], at: s, fov: mix(46, 74, Math.sin(Math.PI * e)) - 10 * push, roll: (j % 2 ? 0.5 : -0.5) * Math.sin(Math.PI * e) + 0.05 * Math.sin(t) }; };
const gone = (t: number, T: number): number => (t < T ? 1 : Math.exp(-(t - T) * 11));
const hall = (t: number, c: Ctx): Take => { const { k } = at(t), e = hallEye(t), L = SPOT[Math.min(11, k)]!, T = HITS[Math.min(11, k)]!, b = gone(t, T), wake = ramp(t, 147.0, 147.8), pose = (x: number): Pose => alive(WHO[Math.min(11, k)]!, x), many = c.person('many', (x) => alive(Q.stand, x), e, t, { at: L, size: 0.165, span: 25, mid: 9.6, most: 320, front: [e.pos[0] - L[0], 0, e.pos[2] - L[2]], line: 3.2 }); const p = place(c, t, BULBS, hallEye, { lamp: [...L, 0.05], light: [1.35 * b, 1, 0.0022, 99], glow: [t < T ? 0.95 : 0.95 * Math.exp(-(t - T) * 3.2), mix(5, 3, ramp(t, T, T + 0.3)), 1, 0.04 * b] }, { pose, front: [e.pos[0] - L[0], 0.2 * (e.pos[1] - L[1]), e.pos[2] - L[2]], extra: { FM: many.FG!, Bo: Array.from({ length: 12 }, (_, i) => [gone(t, HITS[i]!), 0]).map((v) => v as [number, number]), Rg: Array.from({ length: 6 }, () => [0, -900, 0, -1]), Gm: [t, wake, 0.3 * b, 0] }, look: { expo: 1.25, iris: 4, focus: Math.hypot(e.pos[0] - L[0], e.pos[1] - L[1], e.pos[2] - L[2]), bloom: 0.09, halo: 0.03, sat: 1.18, most: 150, fade: 1 } }); return p; };
// six round one
const ME: V3 = [0, 0, 0], ring = (i: number, t: number): V3 => { const a = (i * Math.PI) / 3 + 0.35 * (t - COUNT[0]!), r = 0.62; return [r * Math.sin(a), 0.10 * Math.sin(i * 2.1), r * Math.cos(a)]; };
const sixEye = (t: number): Eye => { const n = COUNT.filter((x) => x <= t).length, last = n ? COUNT[n - 1]! : COUNT[0]! - 0.5, k = Math.max(0, n - 1 + ease3((t - last) * 3.4)), end = ramp(t, LASTONE - 0.25, LASTONE + 0.5), a = 0.35 + 0.72 * k + 0.12 * (t - COUNT[0]!), r = mix(mix(3.1, 1.75, k / 6), 0.62, end), h = mix(mix(1.7, 0.5, k / 6), 0.03, end); return { pos: [r * Math.sin(a), h, r * Math.cos(a)], at: [0, 0.02, 0], fov: mix(50, 42, end), roll: 0.12 * Math.sin(k * 1.3) * (1 - end) }; };
const six = (t: number, c: Ctx): Take => { const e = sixEye(t), many = c.person('many', (x) => alive(Q.stand, x), e, t, { at: ME, size: 0.165, span: 25, mid: 9.6, most: 520, front: [e.pos[0], 0, e.pos[2]], line: 3.0 }), k = ramp(t, LASTONE - 0.02, LASTONE + 0.25); return place(c, t, BULBS, sixEye, { lamp: [...ME, 0.05], light: [mix(1.0, 1.4, k), 1, 0.0026, 99], glow: [0.95, 5, 1, 0.04] }, { pose: (x) => alive(act([[COUNT[0]! - 0.4, Q.stand], [COUNT[3]!, Q.curl], [LASTONE, Q.curl], [LASTONE + 0.6, Q.rise]], x), x), front: [Math.sin(0.9), 0, Math.cos(0.9)], extra: { FM: many.FG!, Bo: Array.from({ length: 12 }, () => [0, 0]), Rg: Array.from({ length: 6 }, (_, i) => [...ring(i, t), gone(t, COUNT[i]!)]), Gm: [t, 0.0, 1, 0] }, look: { expo: 1.25, iris: 3, focus: Math.hypot(...e.pos), bloom: 0.09, halo: 0.03, fade: ramp(t, COUNT[0]! - 0.42, COUNT[0]! - 0.05) } }); };
export const act9: readonly Shot[] = [
  { id: 'lamps', from: line(66) - 0.04 - 0.5, to: COUNT[0]! - 0.12, mix: 0.45, take: hall },
  { id: 'six', from: COUNT[0]! - 0.12, to: T76 - 0.04, take: six },
];
