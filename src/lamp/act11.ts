// It learns to be gentle, gives the city its lights back, and opens the door. Then it waits. Lines 84-92.
import type { Ctx, Shot } from './film';
import type { Take } from '../gfx/cine';
import type { Eye, V3 } from '../gfx/world';
import { beat, beats } from '../core/song';
import { line } from '../core/cues';
import { act, alive } from '../figure/poses';
import { cam, dirBody, ease3, inBody, keys, mix, mix3, ramp, through } from './kit';
import { type Body, between, sit, stand, walk, you } from './you';
import { inRoom, Q } from './act1';
import { room, type RoomState } from './room';
import { CUP, LEAVES, PAGES } from './gentle';
import { caught, city, earth, HOME, HOMEDIR, steps } from './act10';

const T84 = line(84), T86 = line(86), T88 = line(88), T89 = line(89), T90 = line(90), T91 = line(91), T92 = line(92);

// 84-85: pages rise from the open book and stand round the lamp; what they let through no longer hurts
type Q4 = readonly [number, number, number, number];
const qmul = (a: Q4, b: Q4): Q4 => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qaxis = (x: number, y: number, z: number, a: number): Q4 => { const n = Math.hypot(x, y, z) || 1, s = Math.sin(a / 2) / n; return [x * s, y * s, z * s, Math.cos(a / 2)]; };
const slerp = (a: Q4, b: Q4, k: number): Q4 => { let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]; const s = d < 0 ? -1 : 1; d *= s; const w = Math.acos(Math.min(1, d)), q = Math.sin(w), p = q < 1e-4 ? 1 - k : Math.sin((1 - k) * w) / q, r = (q < 1e-4 ? k : Math.sin(k * w) / q) * s; return [a[0] * p + b[0] * r, a[1] * p + b[1] * r, a[2] * p + b[2] * r, a[3] * p + b[3] * r]; };
const BOOK: V3 = [-0.13, 0.756, 0.22], FLAT = qmul(qaxis(0, 1, 0, -0.35), qaxis(1, 0, 0, -Math.PI / 2)), ORDER = Array.from({ length: LEAVES }, (_, i) => (i * 7) % LEAVES), lift = (i: number): number => beat(384) - 0.12 + ORDER[i]! * 0.128;
/** page i at second t, round a lamp at L */
const page = (i: number, t: number, L: V3): { m: number[]; q: Q4 } => { const a = ((i + 0.5) / LEAVES) * Math.PI * 2, T = lift(i), u = Math.max(0, Math.min(1, (t - T) / 1.05)), e = u * u * (3 - 2 * u), R = 0.212, sway = 0.006 * Math.sin(t * 1.7 + i * 2.1), home: V3 = [L[0] + (R + sway) * Math.cos(a), L[1] + 0.012, L[2] + (R + sway) * Math.sin(a)], w = a - (1 - e) * 3.6, r = R + 0.30 * Math.sin(Math.PI * e), way: V3 = [L[0] + r * Math.cos(w), mix(BOOK[1], home[1], e) + 0.16 * Math.sin(Math.PI * e), L[2] + r * Math.sin(w)], k = ramp(u, 0, 0.38), p = mix3(BOOK, way, k), end = qmul(qmul(qaxis(0, 1, 0, Math.PI / 2 - a), qaxis(1, 0, 0, -0.20)), [0, 0, 0, 1]), spin = qaxis(0.3, 1, 0.5, (1 - e) * 5.2 * Math.sin(Math.PI * Math.min(1, u * 1.4) * 0.5) * (u > 0 && u < 1 ? 1 : 0)); return { m: [...(u >= 1 ? home : p), ramp(u, 0.5, 1)], q: u <= 0 ? FLAT : qmul(slerp(FLAT, end, ramp(u, 0.1, 0.92)), u < 1 ? spin : [0, 0, 0, 1]) }; };
const shadeRoom = through([[T84 - 0.05, 1.05, 1.74, 1.04], [T84 + 0.5, 1.12, 1.8, 1.1], [T84 + 2.0, 2.4, 2.6, 2.05], [T84 + 2.6, 2.6, 2.7, 2.2]]);
const shadeEye = cam([[T84 - 0.05, 0.46, 1.44, 0.92, -0.05, 1.18, -1.04, 90], [T84 + 0.8, 0.80, 1.22, 0.86, 0, 1.12, -0.1, 66], [T84 + 1.9, 0.50, 1.0, 1.12, 0, 1.19, 0, 54], [T86, -0.42, 0.95, 1.16, -0.02, 1.2, -0.05, 48]], { shake: 0.004 });
const eased = (t: number): Body => { const calm_ = ramp(t, T84 + 0.9, T84 + 2.3), b = stand([0.28, 0, -1.0], Math.PI - 0.15, { nod: 0.06, tilt: 0.06, L: { at: [0.30, 0.86, 0.10], curl: 0.35 }, R: { at: [-0.16, 1.18 + 0.03 * Math.sin(t * 2), 0.34], out: [-0.8, -0.7, 0], dir: [0.4, 0.7, 0.4], palm: [0, 0.2, 1], curl: [0.3, 0.12, 0.2, 0.3, 0.4] } }); return between(caught(T84), b, calm_); };
const shade = (t: number, c: Ctx): Take => { const e = shadeEye(t), k = ramp(t, T84 + 0.5, T84 + 2.8), L: V3 = [0, 1.24, mix(0.12, 0, k)], P = Array.from({ length: LEAVES }, (_, i) => page(i, t, L)), w = shadeRoom(t) as [number, number, number]; const p = room({ lamp: [...L, mix(0.012, 0.17, k)], light: [mix(1.3, 0.92, k), mix(1.12, 0.84, k), 0.003, 99], glow: [mix(1, 0.86, k), mix(6, 4, k), 1, 0.04] }, you(eased(t)), c.person('lamp', (x) => alive(act([[T84, Q.palm], [T84 + 0.9, Q.stand], [T84 + 2.2, Q.read], [T86, Q.read]], x), x), e, t, { at: [L[0], L[1] - 0.012, L[2]], size: 0.165, span: 25, mid: 9.6, front: [e.pos[0], 0, e.pos[2]] })); return { body: PAGES, u: { ...p, Pm: P.map((q) => q.m), Pq: P.map((q) => [...q.q]), Rz: w, Ps: [k, t] }, eye: shadeEye, look: { expo: mix(0.80, 1.25, k), iris: 2, focus: Math.hypot(e.pos[0], e.pos[1] - 1.24, e.pos[2]), bloom: 0.08, halo: 0.02 } }; };

// 86-87: and the city answers. Street by street its windows come back on, until the last of them is ours
const WIN: V3 = [-2.62, 1.55, 0], OFFSET: V3 = [HOME[0] + 0.02 - WIN[0], HOME[1] - WIN[1], 0], inside = (e: Eye): Eye => ({ ...e, pos: [e.pos[0] - OFFSET[0], e.pos[1] - OFFSET[1], e.pos[2] - OFFSET[2]], at: [e.at[0] - OFFSET[0], e.at[1] - OFFSET[1], e.at[2] - OFFSET[2]] });
const homeWay = through([[T86 - 0.05, -400, 132, -96], [T86 + 0.9, -318, 118, -74], [T86 + 2.1, -168, 74, -34], [T86 + 3.0, -58, 50.5, -7], [T86 + 3.6, -17.5, 43.1, -1.0], [T88, -8.75, 41.75, 0]]), homeLook = through([[T86 - 0.05, 40, 40, 0, 44, 0.10], [T86 + 1.2, 10, 40, 0, 58, 0.05], [T86 + 2.4, -4, 41, 0, 70, -0.08], [T86 + 3.4, -4, 41.4, 0, 62, 0], [T88, -5.6, 41.1, 0, 60, 0]]);
const homeEye = (t: number): Eye => { const p = homeWay(t), l = homeLook(t); return { pos: [p[0]!, p[1]!, p[2]!], at: [l[0]!, l[1]!, l[2]!], fov: l[3]!, roll: l[4]! }; };
const HOMELY: RoomState = { light: [0.95, 0.88, 0.004, 99], glow: [0.86, 4.5, 1, 0.04], window: [-0.8, 0.55, 0.25, 0.02] };
const seated = (t: number): Body => sit([0, 0, -0.8], 0, { tilt: 0.05, lean: 0.12, nod: 0.02 + 0.02 * Math.sin(t) });
const answer = (t: number, c: Ctx): Take => { const near = ramp(t, T86 + 2.3, T86 + 3.1), view = near > 0 ? c.film.view('win', t, () => inRoom(c, t, (x) => inside(homeEye(x)), HOMELY, { body: seated(t), id: 'lamp2', pose: (x) => alive(Q.reach, x), front: [-1, 0, 0.1], look: { expo: 1.25, iris: 0 } })) : undefined; return city(homeEye, { out: 9e3, back: steps(t, 392, [-60, 95, 210, 380, 640, 1100, 2000, 4200, 9000]), t, mine: 1, glow: ramp(t, beat(393), beat(399)), stars: 1 - ramp(t, beat(393), beat(398)), soft: mix(14, 50, ramp(t, beat(393), beat(398))), ...(view ? { room: view, see: near, gain: mix(2.1, 1.0, ramp(t, T88 - 0.55, T88 - 0.05)) } : {}) }, { most: 180, expo: mix(1.45, 1.3, near) }); };

// 88: over the table and down into a cup, where the light draws a heart by itself
const MUG: V3 = [-0.17, 0.741, -0.2], fallEye = cam([[T88 - 0.05, -2.45, 1.66, 0, 0.4, 1.12, -0.05, 60], [T88 + 0.35, -1.10, 1.52, -0.12, -0.05, 0.92, -0.14, 58], [T88 + 0.62, -0.42, 1.36, -0.26, -0.17, 0.78, -0.2, 52], [T88 + 0.9, -0.19, 1.16, -0.23, MUG[0], 0.8, MUG[2], 44, 0.3]], { shake: 0.003 });
const falling = (t: number, c: Ctx): Take => inRoom(c, t, fallEye, HOMELY, { body: seated(t), pose: (x) => alive(Q.reach, x), front: [-1, 0, 0.1], look: { expo: 1.2, iris: 3, focus: Math.hypot(fallEye(t).pos[0] - MUG[0], fallEye(t).pos[1] - 0.8, fallEye(t).pos[2] - MUG[2]), most: 140 } });
const LA = 0.62, UP: V3 = [Math.cos(LA), 0, Math.sin(LA)], T88b = T88 + 0.74, cupPath = through([[T88b - 0.1, 0.34, 0.75, -0.55], [T88b + 0.7, 0.235, 0.42, -0.22], [line(88, 5), 0.205, 0.20, -0.06], [T89, 0.158, 0.03, 0.02]]);
const cupEye = (t: number): Eye => { const [h, tip, roll] = cupPath(t), s = 0.115 * Math.sin(tip!), a = LA + roll!, u: V3 = [Math.cos(a), 0, Math.sin(a)]; return { pos: [-UP[0] * s, h! * Math.cos(tip! * 0.6), -UP[2] * s], at: [0, 0.066, 0], up: u, fov: 40 }; };
const cup = (t: number): Take => ({ body: CUP, u: { Cp: [ramp(t, T88b + 0.1, line(88, 5) + 0.25), t, LA, 0.067] }, eye: cupEye, look: { expo: 1.15, iris: 4, focus: Math.max(0.05, cupEye(t).pos[1] - 0.067), bloom: 0.10, halo: 0.03, vig: 0.45 } });

// 89: the door is where it always was. It is open
const freeEye = cam([[T89 - 0.05, 0.62, 1.42, 1.86, 1.02, 1.02, -2.2, 60], [T90, 0.86, 1.36, 1.38, 1.42, 1.0, -2.3, 55]], { shake: 0.004 });
const away = (t: number): Body => { const u = (t - T89) / (T90 - T89), z = mix(-1.45, -3.9, u), x = mix(1.12, 1.72, Math.min(1, u * 1.7)); return walk([x, 0, z], Math.PI - mix(0.75, 0.0, ramp(u, 0, 0.5)), -z / 1.25, {}); };
const free = (t: number, c: Ctx): Take => { const o = ramp(t, T89 - 0.03, T89 + 0.5); return inRoom(c, t, freeEye, { light: [0.62, 0.80, 0.004, 99], glow: [0.80, 4, 1, 0.04], door: [2.12 * o, 0.8 * ramp(o, 0, 0.35), 0, 1], hall: [1.93, 2.5, -5.0], window: [-0.8, 0.55, 0.25, 0.05] }, { body: away(t), pose: (x) => alive(Q.stand, x), front: [0.6, 0, -0.8], look: { expo: 1.35, iris: 3, focus: 2.6, bloom: 0.09 } }); };

// 90: and both hands are against the glass
const glassEye = cam([[T90 - 0.05, 0.30, 1.262, -0.36, 0, 1.238, 0, 34], [T91 + 0.05, 0.255, 1.256, -0.31, 0, 1.238, 0, 34]], { shake: 0.001 });
const DOORWAY: RoomState = { light: [0.62, 0.84, 0.002, 99], glow: [0.86, 4.2, 1, 0.04], door: [2.12, 0.8, 0, 1], hall: [1.93, 2.5, -5.0], window: [-0.8, 0.55, 0.25, 0.05] };
const hands = (t: number, c: Ctx): Take => inRoom(c, t, glassEye, DOORWAY, { pose: (x) => alive(act([[T90 - 0.45, Q.stand], [T90 + 0.08, Q.press], [T91 + 2, Q.press]], x), x), front: [0.64, 0, -0.77], look: { expo: 0.95, iris: 9, bloom: 0.09, halo: 0.03 } });

// 91: from two hands on a pane to every light there is
const OUT = T91 + 0.5, dist = through([[T91 - 0.05, Math.log(0.46)], [T91 + 0.30, Math.log(0.62)], [OUT, Math.log(1.3)], [OUT + 0.45, Math.log(6.5)], [OUT + 1.0, Math.log(62)], [OUT + 1.55, Math.log(620)], [OUT + 2.0, Math.log(5200)], [OUT + 2.45, Math.log(52000)]]);
const pullDir = through([[T91 - 0.05, -0.62, 0.02], [T91 + 0.35, -0.16, 0.04], [OUT + 0.2, 0.14, 0.05], [OUT + 0.9, 0.12, 0.18], [OUT + 1.5, 0.16, 0.72], [OUT + 2.0, 0.14, 1.36], [OUT + 2.3, 0.10, 1.50]]);
const LAMPAT: V3 = [0, 1.238, 0], pullEye = (t: number): Eye => { const d = Math.exp(dist(t)[0]!), [a, b] = pullDir(t), v: V3 = [-Math.cos(b!) * Math.cos(a!), Math.sin(b!), Math.cos(b!) * Math.sin(a!)], up: V3 = [Math.sin(b!) * Math.cos(a!), Math.cos(b!), -Math.sin(b!) * Math.sin(a!)]; return { pos: [LAMPAT[0] + v[0] * d, LAMPAT[1] + v[1] * d + 0.10 * ramp(d, 0.6, 2.6), LAMPAT[2] + v[2] * d], at: mix3(LAMPAT, [-1.2, 1.5, 0], ramp(d, 0.7, 6)), up, fov: mix(36, 58, ramp(t, T91, OUT + 0.6)), roll: 0.55 * ramp(t, OUT + 0.7, OUT + 2.3) }; };
const outside = (e: Eye): Eye => ({ ...e, pos: [e.pos[0] + OFFSET[0], e.pos[1] + OFFSET[1], e.pos[2]], at: [e.at[0] + OFFSET[0], e.at[1] + OFFSET[1], e.at[2]] });
const pulled = (t: number, c: Ctx, id: string): Take => inRoom(c, t, pullEye, DOORWAY, { id, pose: (x) => alive(Q.press, x), front: [-1, 0, 0.05], look: { expo: 1.05, iris: 6 * (1 - ramp(t, T91 + 0.3, OUT)), bloom: 0.09, halo: 0.03, most: 150 } });
/** the moment the camera passes the pane */
const PANE = ((): number => { let a = T91, b = OUT + 0.6; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (pullEye(m).pos[0] > -2.66) a = m; else b = m; } return b; })();
const pull = (t: number, c: Ctx): Take => { const see = 1 - ramp(t, OUT + 0.75, OUT + 1.15), view = see > 0 ? c.film.view('win', t, () => pulled(t, c, 'lamp2')) : undefined; return city((x) => outside(pullEye(x)), { out: -1e3, back: 9e3, t, mine: 1, glow: 1, stars: 0.0, ...(view ? { room: view, see, gain: mix(0.92, 2.1, ramp(t, PANE, PANE + 0.55)) } : {}) }, { most: 200, expo: 1.25 }); };
const T_E = OUT + 2.02, far = through([[T_E - 0.02, Math.log(0.00085), 0.52, 58], [T_E + 0.43, Math.log(0.0082), 0.56, 58], [T_E + 0.90, Math.log(0.085), 0.40, 54], [T_E + 1.45, Math.log(0.95), 0.16, 46], [T_E + 2.0, Math.log(5.2), 0.03, 36], [T_E + 2.5, Math.log(7.24), 0, 30], [T_E + 3.4, Math.log(7.40), 0, 30]]);
const [HX, HY, HZ] = HOMEDIR, farEye = (t: number): Eye => { const [l, r, f] = far(t), h = 1 + Math.exp(l!), k = 0.34 * ramp(t, T_E + 0.7, T_E + 2.3), n = Math.hypot(HX, HZ), side: V3 = [HZ / n, 0, -HX / n], d: V3 = [HX * Math.cos(k) + side[0] * Math.sin(k), HY * Math.cos(k), HZ * Math.cos(k) + side[2] * Math.sin(k)], g = ramp(t, T_E + 0.6, T_E + 1.8); return { pos: [d[0] * h, d[1] * h, d[2] * h], at: mix3(HOMEDIR, [0, 0, 0], g), up: [0, 1, 0], fov: f!, roll: r! }; };
const world = (t: number): Take => earth(farEye, { out: -9, back: 9, t, sun: [-0.86, 0.16, -0.48], warm: ramp(t, T_E + 1.2, T_E + 2.2), dot: mix(1, 2.6, ramp(t, T_E + 0.5, T_E + 2)), lights: 1.15 }, { most: 180 });

export const act11: readonly Shot[] = [
  { id: 'shade', from: T84 - 0.04, to: T86 - 0.04, take: shade },
  { id: 'answer', from: T86 - 0.04, to: T88 - 0.02, take: answer },
  { id: 'falling', from: T88 - 0.02, to: T88b + 0.1, take: falling },
  { id: 'cup', from: T88b - 0.08, to: T89 - 0.03, mix: 0.18, take: cup },
  { id: 'free', from: T89 - 0.03, to: T90 - 0.03, take: free },
  { id: 'hands', from: T90 - 0.03, to: T91 - 0.03, take: hands },
  { id: 'back', from: T91 - 0.03, to: PANE, take: (t, c) => pulled(t, c, 'lamp') },
  { id: 'pull', from: PANE, to: T_E + 0.42, take: pull },
  { id: 'world', from: T_E + 0.05, to: 196.1, mix: 0.36, take: world },
];
void beats; void ease3; void keys; void inBody; void dirBody; void T92;
