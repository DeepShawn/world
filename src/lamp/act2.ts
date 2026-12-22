// The first instrumental: the tabletop as a city, the lamp as its sun, and one shadow that belongs to nothing in it.
import type { Ctx, Shot } from './film';
import type { Eye, V3 } from '../gfx/world';
import { beat, beats } from '../core/song';
import { alive } from '../figure/poses';
import { cam, ease3, mix, mix3, ramp } from './kit';
import { Q } from './act1';
import { room } from './room';
import { CITY } from './city';
import { type Body, walk, you } from './you';

const hop = (t: number, at: (n: number) => V3, k = 2.1): V3 => { const n = beats(t), i = Math.floor(n); return mix3(at(i - 1), at(i), ease3((n - i) * k)); };
/** where the lamp hangs on beat n, centimetres */
const sun = (n: number): V3 => { const i = n - 32; if (i < 8) return [[-46, 34, 60], [52, 40, 95], [-70, 30, 150], [40, 36, 190], [-30, 44, 235], [80, 34, 270], [-60, 38, 330], [30, 46, 380]][Math.max(0, i)] as unknown as V3; if (i < 16) { const a = (i - 8) * (Math.PI / 4) - 0.6; return [100 * Math.cos(a), 45, 470 + 100 * Math.sin(a)]; } return [100 * Math.cos(7 * (Math.PI / 4) - 0.6), 45, 470 + 100 * Math.sin(7 * (Math.PI / 4) - 0.6)]; };
/** somebody very tall walks down the avenue; the lamp goes with them, high up and a little behind */
const way = (t: number): number => { const v = 74, a = beat(49), b = beat(60); return 300 + (t < a ? 0 : t < b ? v * (t - a) : v * (b - a) + 20 * ease3((t - b) / 0.9)); };
const giant = (t: number): Body => { const z = way(t), go = ramp(t, beat(48.8), beat(49.6)) * (1 - ramp(t, beat(60), beat(61.6))), b = walk([10, 0, z], 0.05, (z - 300) / 98, { scale: 76 }), still = ramp(t, beat(60.4), beat(62)); return { ...b, nod: -0.25 * still, turn: -0.5 * still, l: { at: mix3([0.1, 0, 0.02], b.l.at, go), toe: (b.l.toe ?? 0) * go }, r: { at: mix3([-0.1, 0, -0.02], b.r.at, go), toe: (b.r.toe ?? 0) * go }, L: { at: mix3([0.27, 0.8, 0.05], b.L.at, go) }, R: { at: mix3([-0.27, 0.8, 0.05], b.R.at, go) } }; };
const moon = (t: number): V3 => mix3(mix3(hop(t, sun), [-58, 46, way(t) - 118], ramp(t, beat(48), beat(49.4))), [10 - 78, 240, way(t) - 118], ramp(t, beat(52.2), beat(55.4)));
const flight = cam([[14.9, 0, 5.2, -30, 1, 7, 40, 74], [15.8, 1, 4.4, 34, -2, 8, 110, 78, 0.05], [16.75, -1, 7, 112, 6, 10, 190, 80, -0.2], [17.5, 3, 15, 196, -6, 12, 270, 80, 0.32], [18.2, 2, 48, 290, 0, 10, 400, 76, 0.1], [18.75, 0, 150, 420, 0, 0, 466, 66, 0]], { shake: 0.05 });
const above = (t: number): Eye => { const k = ramp(t, beat(39.6), beat(41)), a = 0.42 * (t - beat(40)); return { pos: [2 * Math.sin(a), mix(150, 262, k) - 60 * ramp(t, beat(46.5), beat(48)), 470], at: [0, 0, 470.01], up: [Math.sin(a), 0, Math.cos(a)], fov: 62 }; };
/** measured from the walker: down into the street, up over the roofs, along with the shadow, and into it */
const beside = cam([[beat(48) - 0.05, 0, 202, 170, 0, 0, 170.6, 62, 0], [beat(49), 1, 40, 66, 3, 5, 130, 74, 0], [beat(50), 2, 8, 30, 5, 12, 140, 80, 0], [beat(52.2), 0, 9, -40, 12, 18, 90, 80, -0.05], [beat(53.8), 4, 90, -96, 30, 4, 60, 70, -0.1], [beat(55.6), 26, 232, -84, 52, 0, 62, 58, -0.06], [beat(57.6), 44, 268, -26, 56, 0, 72, 52, 0.02], [beat(60), 52, 252, 6, 58, 0, 76, 50, 0.1], [beat(61.8), 66, 210, 40, 74, 0, 96, 48, 0.3], [beat(64), 94, 13, 121, 95, 0, 123, 52, 1.5]], { shake: 0.05 });
const fall = (t: number): Eye => { const e = beside(t), z = way(t); return { ...e, pos: [e.pos[0], e.pos[1], e.pos[2] + z], at: [e.at[0], e.at[1], e.at[2] + z] }; };
const show = (t: number, c: Ctx, eye: (t: number) => Eye, o: { expo?: number; body?: Body; fade?: number; far?: number; at?: V3 }) => { const L = o.at ?? hop(t, sun), m = (e: Eye): Eye => ({ ...e, pos: [e.pos[0] / 100, e.pos[1] / 100, e.pos[2] / 100], at: [e.at[0] / 100, e.at[1] / 100, e.at[2] / 100] }), k = 1 + 0.22 * Math.exp(-(beats(t) % 1) * 5), La = [L[0] / 100, L[1] / 100, L[2] / 100, 0.028] as const; const u = room({ lamp: La, light: [1.0 * k, 1, 0.012, 99], glow: [0.9, 5, 1, 0.05] }, o.body ? you(o.body) : null, c.person('sun', (x) => alive(Q.stand, x), m(eye(t)), t, { at: [La[0], La[1] - 0.012, La[2]], size: 0.165, span: 25, mid: 9.6, front: [m(eye(t)).pos[0] - La[0], 0, m(eye(t)).pos[2] - La[2]] })); return { body: CITY, u: { ...u, St: 0, Fo: o.far ?? 5200 }, eye: (x: number): Eye => eye(x), look: { expo: o.expo ?? 1.15, iris: 0, most: 120, blur: 1, bloom: 0.08, fade: o.fade ?? 1 } }; };
export const act2: readonly Shot[] = [
  { id: 'streets', from: beat(32), to: beat(40), take: (t, c) => show(t, c, flight, {}) },
  { id: 'above', from: beat(40), to: beat(48), take: (t, c) => show(t, c, above, { expo: 1.25 }) },
  { id: 'giant', from: beat(48), to: beat(64), take: (t, c) => show(t, c, fall, { body: giant(t), expo: 1.2, at: moon(t), far: mix(5200, 80000, ramp(t, beat(50), beat(54))), fade: 1 - ramp(t, beat(63.3), beat(64)) }) },
];
