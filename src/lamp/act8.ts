// Looking for you: in what is remembered, along the wires, down the stairs. Lines 59-65 and the bridge.
import type { Ctx, Shot } from './film';
import type { Take } from '../gfx/cine';
import type { Eye, V3 } from '../gfx/world';
import { cross, unit } from '../gfx/world';
import { beat, beats } from '../core/song';
import { line } from '../core/cues';
import { act, alive, P, run } from '../figure/poses';
import { cam, ease3, mix, mix3, ramp, through } from './kit';
import { type Body, stand } from './you';
import { inRoom, Q } from './act1';
import { place } from './act3';
import { LINES_, MIRROR, PIECES, seedOf } from './shards';
import { AT, DOOR, LAST as DOORS, STAIRS, TURN } from './stairs';

const fr = (x: number): number => x - Math.floor(x);
type Q4 = [number, number, number, number];
/** turns +z towards n, with some roll */
function facing(n: V3, roll: number): Q4 { const z = unit(n), x0 = unit(cross([0, 1, 0], z)), y0 = cross(z, x0), c = Math.cos(roll), s = Math.sin(roll), x = x0.map((v, i) => v * c + y0[i]! * s) as unknown as V3, y = cross(z, x), T = x[0] + y[1] + z[2]; const q: Q4 = T > 0 ? [(y[2] - z[1]), (z[0] - x[2]), (x[1] - y[0]), T + 1] : x[0] > y[1] && x[0] > z[2] ? [1 + x[0] - y[1] - z[2], y[0] + x[1], z[0] + x[2], y[2] - z[1]] : y[1] > z[2] ? [y[0] + x[1], 1 + y[1] - x[0] - z[2], z[1] + y[2], z[0] - x[2]] : [z[0] + x[2], z[1] + y[2], 1 + z[2] - x[0] - y[1], x[1] - y[0]]; const l = Math.hypot(...q); return q.map((v) => v / l) as Q4; }
const nlerp = (a: Q4, b: Q4, k: number): Q4 => { const s = a.reduce((v, x, i) => v + x * b[i]!, 0) < 0 ? -1 : 1, q = a.map((x, i) => mix(x, b[i]! * s, k)), l = Math.hypot(...q); return q.map((v) => v / l) as Q4; };

// 59-60: moments, each in its splinter; one after the other goes dark. 61-62: together they make a mirror
const T59 = line(59), T61 = line(61), T62 = line(62), T63 = line(63), ZM = -0.35, MID = 1.27;
export const MOMENTS = [6.9, 10.8, 12.5, 24.2, 33.6, 36.4, 41.2, 45.2, 53.2, 57.9, 60.4, 64.2, 67.9, 70.6, 76.9, 87.6] as const;
const CRACK = line(62, 5), BURST = T63 - 0.30, shardEye = cam([[T59 - 0.05, 2.6, 3.7, 8.4, 0, 1.0, 0, 46], [T59 + 0.75, 1.75, 1.6, 2.9, 0, 1.2, 0, 56, 0.06], [T59 + 1.9, -0.9, 1.05, 2.5, 0, 1.25, 0, 58, -0.08], [T61 - 0.5, -0.7, 1.42, 2.15, 0, 1.26, -0.1, 56, 0], [T61 + 0.7, 0.44, 1.36, 1.5, 0.02, 1.26, -0.35, 52, 0], [T62, 0.40, 1.34, 1.38, 0.02, 1.26, -0.35, 52, 0], [T63, 0.34, 1.32, 1.18, 0.03, 1.27, -0.35, 52, 0]], { shake: 0.004 });
const order = Array.from({ length: PIECES }, (_, i) => i).sort((a, b) => fr(a * 0.7321 + 0.2) - fr(b * 0.7321 + 0.2)), outAt = Array.from({ length: PIECES }, (_, i) => beat(258 + Math.floor((order.indexOf(i) / PIECES) * 12.5) / 2));
const behind = (t: number): Body => { const k = ramp(t, T62 + 0.25, T62 + 0.95); return stand([mix(0.36, 2.9, k * k), 0, 1.32], Math.PI + 0.35 + 1.2 * k, { nod: 0.04 }); };
const shards = (t: number, c: Ctx): Take => {
  const at = c.film.memories(MOMENTS), e = shardEye(t), late = t > T61 - 0.4, dim = 1 - ramp(t, CRACK - 0.05, CRACK + 0.25) * 0.55, burst = Math.max(0, t - BURST);
  const rf = c.film.view('mirror', late ? t : T61, () => { const x = late ? t : T61, m = (q: number): Eye => { const v = shardEye(q); return { pos: [v.pos[0], v.pos[1], 2 * ZM - v.pos[2]], at: [v.at[0], v.at[1], 2 * ZM - v.at[2]], fov: v.fov, roll: 0 }; }; return inRoom(c, x, m, { light: [1.3 * dim, 1, 0.004, 99], glow: [0.9, 5, 1, 0.03], chairs: [[0.02, 0.86, Math.PI, 0], [1.7, -1.0, 0.6, 0]] }, { body: x < T62 + 0.95 ? behind(x) : null, pose: (y) => alive(act([[T61, Q.stand], [T61 + 0.8, Q.palm], [T62 + 0.3, Q.palm], [T62 + 1.1, Q.reach]], y), y), front: [0, 0, -1], id: 'lamp2', look: { expo: 1.1, iris: 0, bloom: 0.07, blur: 0 } }); });
  const Mp: number[][] = [], Mq: number[][] = [], Mk: number[][] = [], Ms: number[][] = [];
  for (let i = 0; i < PIECES; i++) {
    const s = seedOf(i), y = 1 - (2 * (i + 0.5)) / PIECES, a = i * 2.39996 + 0.32 * (t - T59) + 0.6, r = 0.95 + 1.35 * fr(i * 0.618), h = Math.sqrt(1 - y * y), away: V3 = [r * h * Math.cos(a), MID + r * 0.66 * y + 0.05 * Math.sin(t * 1.3 + i), r * h * Math.sin(a)], T = line(61, i % 4), k = ramp(t, T - 0.42, T + 0.04), home: V3 = [s[0], MID + s[1], ZM];
    const n: V3 = [e.pos[0] - away[0] + 1.1 * Math.sin(i * 5.1 + t * 0.7), e.pos[1] - away[1] + 0.8 * Math.sin(i * 3.3 + t * 0.6), e.pos[2] - away[2] + 0.4], q = nlerp(facing(n, 0.7 * Math.sin(i * 2.7) + 0.15 * t), [0, 0, 0, 1], k), cr = ramp(t, CRACK - 0.02, CRACK + 0.06), kick = ease3(burst * 1.2);
    const p = mix3(away, home, k); const v: V3 = [s[0] * 2.6, s[1] * 1.8 + 0.5, 0.9 + 1.5 * fr(i * 0.37)]; Mp.push([p[0] + v[0] * kick * 0.6, p[1] + v[1] * kick * 0.6 - 4.9 * burst * burst, p[2] + v[2] * kick * 0.6, mix(t < outAt[i]! ? 0.95 : 0.95 * Math.exp(-(t - outAt[i]!) * 16) + 1.3 * Math.max(0, 1 - Math.abs(t - outAt[i]! - 0.03) * 25), dim, ramp(t, T - 0.1, T + 0.12)) * (1 - ramp(t, BURST + 0.05, BURST + 0.28))]);
    const w = burst * 7, ax = unit([Math.sin(i * 4.3), Math.cos(i * 2.9), 0.4]), sp: Q4 = [ax[0] * Math.sin(w / 2), ax[1] * Math.sin(w / 2), ax[2] * Math.sin(w / 2), Math.cos(w / 2)], tilt: Q4 = [0.012 * Math.sin(i * 7.7) * cr, 0.012 * Math.cos(i * 5.3) * cr, 0, 1]; Mq.push(burst > 0 ? sp : k >= 1 ? tilt : q); Mk.push([(i * 5 + 1) % MOMENTS.length, ramp(t, T - 0.1, T + 0.12), 0.018 * Math.sin(i * 9.1) * cr, 0.018 * Math.cos(i * 6.7) * cr]); Ms.push(s);
  }
  return place(c, t, MIRROR, shardEye, { lamp: [0, 1.24, 0, 0.05], light: [1.2, 1, 0.004, 99], glow: [0.92, 5, 1, 0.04] }, { pose: (y) => alive(act([[T59, Q.curl], [T59 + 1.2, Q.rise], [T61, Q.stand], [T61 + 0.8, Q.palm], [T62 + 0.3, Q.palm], [T62 + 1.1, Q.reach]], y), y), front: [0, 0, t < T61 - 0.4 ? 1 : -1], extra: { AT: at, RF: rf, Mp: Mp, Mq: Mq, Mk: Mk, Ms: Ms, Rw: Math.ceil(MOMENTS.length / 4) }, look: { expo: 1.15, iris: 0, bloom: 0.08 } });
};

// 63-64: out through the cord and along the wires, as far as they go
const T64 = line(64), END = line(64, 3), n0 = beats(T63) - 0.2, LAST = 600;
const way = (t: number): number => { const n = beats(t) - n0, N = beats(END) - n0; return t < END ? LAST * mix(n / N, (n / N) ** 1.35, 0.6) : LAST; }, sagOf = (z: number): number => { const u = fr(z / 60); return 4 * u * (1 - u); }, wire = (z: number): number => 30.1 - 4.2 * sagOf(Math.min(z, LAST));
const SIZE = 2.5, leap = (t: number): V3 => { const x = Math.max(0, t - END); return [0, 5 * x - 14 * x * x, 46 * x]; };
const lineEye = (t: number): Eye => { const over = ramp(t, END - 0.12, END + 0.5), z = way(t) - mix(4.6, 5.2, over), n = beats(t) - n0, a = 1.12 * Math.sin(n * 0.5 - 1.2) * (1 - over) + 0.35 * over, r = 3.0, y = wire(z) + 0.9 + r * Math.cos(a), l = leap(t); return { pos: [r * 1.25 * Math.sin(a), y, z], at: mix3([0.5 * Math.sin(a), wire(z + 15) - 0.4, z + 15], [0, wire(LAST) + 0.6 + l[1], LAST + 4 + l[2]], over), fov: mix(76 + 12 * ramp(t, T63, T64), 66, over), roll: -0.36 * a + 0.05 * Math.sin(n * 3.1) }; };
const FLASH: readonly (readonly [number, number])[] = [[T63 + 0.02, 0.55], [line(63, 1), -0.5], [line(63, 2), 0.18], [T64, -0.28], [line(64, 2), 0.62], [END, 0.02]];
const storm = (t: number, c: Ctx): Take => { let b = 0, az = 0.55; for (const [x, a] of FLASH) if (t >= x - 0.01) { b = Math.exp(-(t - x) * 7.5) * (0.72 + 0.28 * Math.cos((t - x) * 46)); az = a; } const z = way(t), l = leap(t), y = wire(z) + (9.6 / 20) * SIZE; return place(c, t, LINES_, lineEye, { lamp: [0, y + l[1], z + l[2], 0.05], glow: [1, 3.2, 1, 0.10] }, { pose: (x) => (x < END ? run((x - T63) * 3.1) : act([[END, run((END - T63) * 3.1)], [END + 0.25, P.dive], [END + 2, P.dive]], x)), front: [0, 0, 1], size: SIZE, line: 3.2, id: 'runner', extra: { St: [t - T63, LAST, b, az], Cz0: z }, look: { expo: 1.2, iris: 0, most: 200, bloom: 0.09, halo: 0.03, sat: 1.0 } }); };

// 65: nobody at the other end. The voltage sinks, then it blows
const T65 = line(65), BANG = line(65, 1), CUT = beat(289.5), swing = (t: number): V3 => { const x = t - T65, a = 0.62 * Math.sin(x * 5.2 + 0.4) * Math.exp(-Math.max(0, x - 1.3) * 0.5), b = 0.3 * Math.sin(x * 4.1), r = 1.46, drop = Math.max(0, t - (CUT - 0.62)); return [r * Math.sin(a), 2.7 - r * Math.cos(a) * Math.cos(b) - 4.9 * drop * drop, r * Math.sin(b) * 0.6]; };
const alarmEye = cam([[T65 - 0.05, 1.5, 1.6, 1.55, -0.1, 1.2, -0.3, 60, 0.12], [T65 + 0.7, 1.0, 1.42, 1.25, 0, 1.25, -0.2, 58, -0.14], [BANG, 0.5, 1.32, 0.9, 0, 1.25, 0, 52, 0.05], [CUT, 0.32, 1.28, 0.72, 0, 1.18, 0, 52, 0]], { shake: 0.03 });
const alarm = (t: number, c: Ctx): Take => { const x = t - BANG, on = x < 0, pulse = 0.62 + 0.38 * Math.cos(beats(t) * Math.PI * 2), pop = on ? 0 : Math.max(0, 1 - x / 0.14), sag_ = mix(0.60, 0.44, ramp(t, T65, BANG - 0.1)), p = swing(t), I = on ? 2.0 * pulse : 5 * pop; return inRoom(c, t, alarmEye, { lamp: [...p, 0.05], light: [I, on ? sag_ : 1.2, 0.008, 99], glow: [on ? sag_ + 0.12 * pulse : x < 0.14 ? 1.15 : 0.52 * Math.exp(-(x - 0.14) * 0.9), on ? 5 : 4, 1, 0.03], sky: [0, on ? 0.5 * pulse : 0, 0, 0] }, { pose: (y) => alive(act([[T65, Q.curl], [BANG - 0.15, Q.curl], [BANG, Q.float], [CUT - 0.7, Q.float], [CUT, P.fall]], y), y), look: { expo: 1.2, iris: 0, bloom: on ? 0.09 : 0.12, burn: 0.32 * pop, halo: 0.04 } }); };

// the bridge: down, and down. Three floors every two beats, later faster. A lit door on each of them, and each shuts just before the lamp gets there; then no more doors
const FELL = through([[CUT - 0.05, 0], [beat(292), 0.7], [beat(294), 1.8], [beat(296), 4], [beat(300), 10], [beat(304), 16], [beat(308), 22], [beat(312), 28.6], [beat(315), 35.4], [beat(317.4), 40.6], [beat(319), 43], [147.95, 43.6]]), fell = (t: number): number => FELL(t)[0]!, deep = (t: number): number => TURN[1] * fell(t) - DOOR;
const off = through([[CUT, 0.5, 4.4, 5.5, 46], [beat(293), 0.55, 4.6, 6.5, 44], [beat(295.6), 0.6, 4.7, 7, 43], [beat(297.3), 1.05, 1.5, 6, 99], [beat(300), 1.0, 1.75, 7, 94], [beat(302.4), 1.05, 1.4, 6, 92], [beat(304), 1.25, 0.0, 0.3, 84], [beat(305.6), 1.0, -2.2, -6, 82], [beat(308), 0.95, -2.7, -7, 88], [beat(310.2), 1.0, -2.4, -6, 86], [beat(312), 1.25, 0.1, 0.2, 86], [beat(313.4), 0.95, 1.8, 6, 101], [beat(316.2), 0.9, 1.6, 5, 98], [beat(317.4), 0.76, 0.75, 2.2, 66], [147.0, 0.63, 0.12, 0.25, 48], [147.3, 0.607, 0.031, 0, 46], [147.95, 0.607, 0.031, 0, 46]]);
const round = through([[CUT, -0.4], [beat(293), -0.8], [beat(296), -1.5], [beat(300), -3.5], [beat(303), -5.2], [beat(304.6), -5.6], [beat(306), -5.1], [beat(310), -2.2], [beat(311.8), -1.6], [beat(313), -2.3], [beat(317), -7.0], [147.95, -8.6]]);
const stairEye = (t: number): Eye => { const [r, y, look, fov] = off(t), a = round(t)[0]!, Y = -deep(t), w = ramp(Math.abs(look!), 0.6, 2.8), c = Math.cos(a + 1.9), s = Math.sin(a + 1.9), k = mix(0.35, 1, w) * (1 - ramp(t, beat(317), 147.25)); return { pos: [r! * Math.cos(a), Y + y!, r! * Math.sin(a)], at: [0.02 * w * Math.cos(a), Y - look!, 0.02 * w * Math.sin(a)], up: [k * c, mix(1, 0.25, w), k * s], fov: fov!, roll: 0 }; };
/** on every third landing somebody is just going through the door */
const gone = (t: number): Body | null => { const F = fell(t), f = Math.ceil((F - 0.08 - 1) / 3) * 3 + 1, d = TURN[1] * (f - F), y = DOOR - TURN[1] * f, go = 1 - ramp(d, 0.9, 7.6), r = mix(2.7, 3.42, go); if (f > DOORS) return null; return stand([r * Math.cos(AT), y, r * Math.sin(AT)], Math.atan2(Math.cos(AT), Math.sin(AT)) + 0.4 * (1 - go), { lean: 0.05 + 0.1 * go, L: { at: [0.3, 1.05, 0.3 + 0.1 * go], dir: [0, 0.2, 1], curl: 0.3 }, l: { at: [0.1, 0, 0.25 * go] }, r: { at: [-0.1, 0.03 * go, -0.25 * go] } }); };
/** which way the shaft leans, how much, and how far it is wrung: a turn of the wrist every bar */
const lean = (t: number): [number, number, number] => { const n = beats(t), b = 0.9 + 0.62 * (t - CUT), k = 0.052 * ramp(t, beat(296), beat(299)) * (1 - ramp(t, beat(317), beat(319))), w = ramp(t, beat(297), beat(301)) * (1 - ramp(t, beat(317), beat(319))); return [k * Math.cos(b), k * Math.sin(b), 0.085 * w * Math.sin(((n - 296) / 8) * Math.PI * 2)]; };
const stairs = (t: number, c: Ctx): Take => { const Y = -deep(t), on = ramp(t, CUT + 0.1, CUT + 0.9), n = beats(t), k = 1 + 0.14 * Math.exp(-fr(n) * 5), end = 1 - ramp(t, 146.1, 147.2), a = round(t)[0]!; return place(c, t, STAIRS, stairEye, { lamp: [0, Y, 0, 0.03], light: [1.5 * on * k, mix(0.55, 1, on), 0.006, 99], glow: [mix(0.35, 0.92, on), 5, 1, 0.04] }, { body: gone(t), pose: (x) => act([[CUT, P.fall], [136, P.fall], [138.4, P.dive], [140, P.float], [142.4, P.float], [144, P.fall], [146.4, P.fall], [147.6, Q.float]], x), front: [Math.cos(a + 0.6 * (1 - ramp(t, 146.4, 147.3))), 0, Math.sin(a + 0.6 * (1 - ramp(t, 146.4, 147.3)))], extra: { Sw: [3.55, end, 1.1, t], Bn: [...lean(t), fell(t)] }, look: { expo: 1.3, iris: 0, bloom: 0.08, most: 160 } }); };

export const act8: readonly Shot[] = [
  { id: 'shards', from: T59 - 0.04, to: T63 - 0.04, take: shards },
  { id: 'storm', from: T63 - 0.04, to: T65 - 0.04, take: storm },
  { id: 'alarm', from: T65 - 0.04, to: CUT, take: alarm },
  { id: 'stairs', from: CUT, to: line(66) - 0.04, take: stairs },
];

