// First verse, lines 9-18.
import type { Ctx, Shot } from './film';
import type { Take } from '../gfx/cine';
import type { Eye, V3 } from '../gfx/world';
import { beat, beats } from '../core/song';
import { line } from '../core/cues';
import { act, alive } from '../figure/poses';
import type { Pose } from '../figure/rig';
import { cam, ease3, keys, mix, ramp, through } from './kit';
import type { Val } from '../gfx/stage';
import { LAMP, room, type RoomState } from './room';
import { acting, type Body, between, sit, stand, walk, you, type Sticks } from './you';
import { inRoom, Q } from './act1';
import { HALL, SEA, SHEET, TOWER, WHEEL } from './verse1';

const len = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** any space that is not the room, with the lamp somewhere in it */
export function place(c: Ctx, t: number, bodyText: string, eye: (t: number) => Eye, s: RoomState, o: { body?: Body | null; sticks?: Sticks; pose: (t: number) => Pose; front?: V3; head?: V3; id?: string; extra?: Record<string, Val>; look?: Take['look']; size?: number; line?: number }): Take {
  const l = s.lamp ?? LAMP, u = o.head ?? [0, 1, 0];
  return { body: bodyText, u: { ...room(s, o.sticks ?? (o.body ? you(o.body) : null), c.person(o.id ?? 'lamp', o.pose, eye(t), t, { at: [l[0] - u[0] * 0.012, l[1] - u[1] * 0.012, l[2] - u[2] * 0.012], size: o.size ?? 0.165, span: 25, mid: 9.6, head: u, front: o.front ?? [0, 0, 1], line: o.line ?? 2.6 })), ...(o.extra ?? {}) }, eye, look: { focus: len(eye(t).pos, [l[0], l[1], l[2]]), ...o.look } };
}
const quiet = (p: Pose) => (t: number): Pose => alive(p, t);

// 9-10: a drawing with no thickness gives away the third dimension
const T9 = line(9), T10 = line(10), sheetAt: V3 = [-0.62, 0.95, 0], other: V3 = [0.62, 0, 0.02];
const orbit = through([[beat(64), 90, 1.5, 0.95, 0.95, 44], [T9 + 0.35, 90, 1.7, 0.95, 0.95, 46], [beat(66.5), 60, 3.0, 1.0, 1.05, 44], [T10, 18, 3.35, 1.25, 0.98, 42], [beat(69.5), -52, 3.2, 1.35, 0.98, 43], [beat(71), -90, 3.0, 1.1, 0.98, 43], [beat(72), -122, 2.5, 1.02, 1.0, 46]]);
const orbitEye = (t: number): Eye => { const [a, r, y, ty, fov] = orbit(t), q = (a! * Math.PI) / 180, k = ramp(t, T9 + 0.3, beat(67)); return { pos: [mix(sheetAt[0], 0, k) + r! * Math.sin(q), y!, r! * Math.cos(q)], at: [mix(sheetAt[0], 0, k), ty!, 0], fov: fov! }; };
const learn = acting([[beat(64), stand(other, -1.45, { nod: 0.1 })], [T10 + 0.1, stand(other, -1.5, { nod: 0.05 })], [beat(70), stand(other, -1.57, { nod: 0.02, lean: 0.06, R: { at: [-0.16, 1.32, 0.52], out: [-0.6, -1, 0], dir: [0.02, 0.25, 1], palm: [0.4, -0.2, 0.3], curl: 0.12, fan: 0.08 } })], [beat(72), stand(other, -1.57, { nod: 0.02, lean: 0.09, R: { at: [-0.12, 1.36, 0.6], out: [-0.6, -1, 0], dir: [0.02, 0.3, 1], palm: [0.4, -0.2, 0.3], curl: 0.06, fan: 0.12 } })]]);
const giving = (t: number): Pose => alive(act([[beat(64), Q.stand], [T10 - 0.2, Q.stand], [beat(70), Q.reach]], t), t);
const sheet = (t: number, c: Ctx): Take => { const e = orbitEye, grow = ramp(t, beat(64.4), T9 + 0.5), b = learn(t), solid = ramp(t, beat(66.6), beat(67.8)); const base = room({ lamp: [sheetAt[0], 1.2, 0, 0.1], light: [1.5 * (0.12 + 0.88 * ramp(t, T9 + 0.3, beat(67.4))), 0.95, 0, 99], glow: [0.9, 4.2, 1, 0.03] }, { ...you(b), ...(solid < 0.01 ? { Yc: [0, -90, 0, 0.1] } : {}) }, c.person('sheet', giving, e(t), t, { at: sheetAt, size: 2.0, front: [1, 0, 0.35], span: 24, mid: 9.5, line: 2.0, most: 1500, card: [[1, 0, 0], [0, 1, 0]] })); return { body: SHEET, u: { ...base, Rg: [Math.max(0.002, grow), 1.6] }, eye: e, look: { expo: 1.25, iris: 0, bloom: 0.09, halo: 0.03, fade: ramp(t, beat(64) - 0.02, beat(64) + 0.1) } }; };

// 11-12: wherever you walk, the light stays exactly as far away
const T11 = line(11), RIM = 3, angle = (t: number): number => { const n = beats(t) - 72; return -0.9 + 0.42 * n + 0.03 * n * n; };
const round = (t: number): Body => { const a = angle(t); return walk([0.9, -RIM * Math.cos(a), RIM * Math.sin(a)], 0, (a * RIM) / 1.9, { tip: [-a, 0], scale: 1.36 }); };
const wheelEye = (t: number): Eye => { const k = ramp(t, T11 - 0.1, beat(76.4)), r = -0.35 - 0.16 * (beats(t) - 72); return { pos: [mix(-2.05, -6.5, k) + 0.12 * Math.max(0, beats(t) - 76.4), 0.02, mix(0.34, 0.0, k)], at: [2.3, 0, mix(-0.5, 0, k)], up: [0, Math.cos(r), Math.sin(r)], fov: mix(60, 58, k) }; };
const wheel = (t: number, c: Ctx): Take => { const a = angle(t), u: V3 = [0, Math.cos(a), -Math.sin(a)]; return place(c, t, WHEEL, wheelEye, { lamp: [-1.35, 0, 0, 0.05], light: [1.35 * (1 + 0.12 * Math.exp(-(beats(t) % 1) * 5)), 1, 0.005, 99], glow: [0.9, 4.6, 1, 0.03] }, { body: round(t), pose: quiet(Q.float), head: u, front: [-1, 0, 0.1], extra: { Hg: [-1.35, RIM * u[1], RIM * u[2]] }, look: { expo: 1.15, iris: 0, bloom: 0.08 } }); };

// 13-14: the floor runs like the sea; whoever sits on it always touches it in exactly one point
const WAVE = [2.05, (Math.PI * 2) / 17] as const, hz = (z: number): number => WAVE[0] * Math.sin(z * WAVE[1]), slope = (z: number): number => WAVE[0] * WAVE[1] * Math.cos(z * WAVE[1]);
const ride = (t: number): number => { const n = beats(t) - 80; return 17 * (n / 4 - 0.18 + 0.09 * Math.sin((n / 4 - 0.1) * Math.PI * 2)); };
const seatAt = (t: number): V3 => { const z = ride(t); return [0, hz(z), z]; }, rider = (t: number): Body => { const z = ride(t), w = Math.atan(slope(z)), p = seatAt(t); return { ...sit([p[0], p[1], p[2]], 0, { L: { at: [0.27, 0.42, 0.06], out: [0.9, 0.2, -0.8], dir: [0, -1, 0.1], curl: 0.8 }, R: { at: [-0.27, 0.42, 0.06], out: [-0.9, 0.2, -0.8], dir: [0, -1, 0.1], curl: 0.8 }, lean: 0.02 + 0.2 * w, nod: -0.1 - 0.2 * w }), tip: [-w, 0] }; };
const seaView = through([[beat(80), 0.75, 1.45, -2.3, 0, 0.9, 3.2, 82, 0], [beat(82), 0.5, 1.25, -1.9, 0, 0.7, 3, 88, 0.12], [beat(83.4), 1.5, 1.2, -2.4, 0, 0.8, 1.6, 80, -0.05], [beat(84.6), 5.6, 1.5, 1.2, 0, 0.7, 1.0, 62, 0], [beat(86.4), 6.4, 1.2, 2.4, 0, 0.6, 1.2, 60, 0.05], [beat(88), 3.0, 0.9, 5.6, 0, 1.0, -0.6, 72, 0.1]]);
const seaEye = (t: number): Eye => { const [x, y, z, a, b, c, fov, roll] = seaView(t), p = seatAt(t), lag = hz(p[2] + z!) , gy = mix(p[1], lag, 0.55), w = Math.atan(slope(p[2])); return { pos: [x!, Math.max(gy + y!, hz(p[2] + z!) + 0.55), p[2] + z!], at: [a!, p[1] + b! + 0.6 * w * c!, p[2] + c!], fov: fov!, roll: roll! }; };
const sea = (t: number, c: Ctx): Take => { const p = seatAt(t), L: V3 = [-1.7, p[1] * 0.55 + 3.5, p[2] + 2.7]; return place(c, t, SEA, seaEye, { lamp: [L[0], L[1], L[2], 0.06], light: [1.35, 1, 0.012, 99], glow: [0.92, 5, 1, 0.04] }, { body: rider(t), pose: quiet(Q.float), front: [0.6, 0, -1], extra: { Wv: [WAVE[0], WAVE[1]], Sp: [p[0], p[1], p[2], Math.atan(slope(p[2]))] }, look: { expo: 1.2, iris: 0, most: 140, bloom: 0.09 } }); };

// 15-16: a corridor in which every step leaves half of the way; only the other's shadow is an end
const T16 = line(16), END = 3.2 * 40, HOLD = 0.62;
const left = (t: number): number => (t < T16 + 0.18 ? 92 - 6 * (t - beat(88)) - 13 * (t - beat(88)) ** 2 : Math.max(1.75, (92 - 6 * (T16 + 0.18 - beat(88)) - 13 * (T16 + 0.18 - beat(88)) ** 2) * 2 ** (-(t - T16 - 0.18) / 0.33)));
const hallEye = (t: number): Eye => { const d = left(t), k = ramp(t, T16 - 0.12, T16 + 0.2), wide = 84, tight = (2 * Math.atan(1.3 / (HOLD * Math.max(1.7, d))) * 180) / Math.PI, fov = Math.exp(mix(Math.log(wide), Math.log(Math.min(104, tight)), k)), w = 1 - k; return { pos: [0.07 * Math.sin(t * 2.1) * w, 1.36 + 0.03 * Math.sin(t * 9) * w, END - d], at: [0.02 * w, 1.3, END], fov, roll: 0.25 * Math.sin((t - beat(88)) * 1.9) * w }; };
const S16 = stand([0.02, 0, END - 0.62], 0, { nod: 0.02 }), stop = acting([[T16 + 0.5, S16], [T16 + 1.35, { ...S16, L: { at: [0.2, 1.42, 0.36], out: [0.7, -1, -0.2], dir: [0, 1, 0.1], palm: [0, 0, 1], curl: 0.04, fan: 0.13 }, lean: 0.03 }]]);
const hall = (t: number, c: Ctx): Take => place(c, t, HALL, hallEye, { light: [1.0, 1, 0, 99] }, { body: stop(t), pose: quiet(Q.stand), extra: { Ed: [END, 0.05, t * 3.4] }, look: { expo: 0.95, iris: 0, most: 150, bloom: 0.09 } });

// 17: the current changes its mind on every beat; 18: then it only goes one way
const T17 = line(17), T18 = line(18), swing = (t: number): number => { const n = beats(t) - 96, i = Math.floor(n), s = i % 2 ? -1 : 1; return n < 0 ? 0 : mix(-s, s, ease3((n - i) * 1.5)) * (i === 0 ? ramp(n, 0, 0.8) : 1); };
const flipEye = (t: number): Eye => { const n = Math.max(0, beats(t) - 96), i = Math.floor(n), r = Math.PI * (i + ease3((n - i) * 1.35)); return { pos: [0.05, 1.35, 2.02], at: [0.02, 1.35, -1], fov: 84, roll: r }; };
const flip = (t: number, c: Ctx): Take => { const s = swing(t), L = [0.62 * s, 1.24 + 0.14 * s * s, 0.0, 0.05] as const; return inRoom(c, t, flipEye, { lamp: L, light: [1.35, 1, 0.006, 99], glow: [0.9, 5, 1, 0.03] }, { body: sit([0, 0, -0.8], 0, { nod: 0.05, tilt: 0.1 * s }), pose: quiet(Q.float), look: { expo: 1.05, iris: 0, most: 130 } }); };
const FLOOR = 3.02, drop = (t: number): number => { const x = Math.max(0, t - T18 + 0.06); return 1.35 - 1.5 * x - 9.5 * x * x; };
const towerEye = (t: number): Eye => { const y = drop(t), x = Math.max(0, t - T18 + 0.06), v = Math.min(1, x / 0.9); return { pos: [0.05 + 1.3 * v, y, 2.02 + 2.9 * ramp(t, T18 - 0.05, T18 + 0.55)], at: [0.02 - 0.3 * v, y - 1.9 * v, -1], fov: mix(84, 76, v), roll: Math.PI * 4 + 0.3 * v }; };
const tower = (t: number, c: Ctx): Take => place(c, t, TOWER, towerEye, { light: [1.35, 1, 0.004, 99], glow: [0.9, 5, 1, 0.03], sky: [0, 1, 0, 0] }, { body: sit([0, 0, -0.8], 0), pose: quiet(Q.float), extra: { Fl: Math.floor((drop(beat(103.4)) + 0.2) / FLOOR) }, look: { expo: 1.05, iris: 0, most: 170 } });

export const act3: readonly Shot[] = [
  { id: 'sheet', from: beat(64), to: T11 - 0.04, take: sheet },
  { id: 'wheel', from: T11 - 0.04, to: line(13) - 0.05, take: wheel },
  { id: 'sea', from: line(13) - 0.05, to: line(15) - 0.03, take: sea },
  { id: 'corridor', from: line(15) - 0.03, to: T17 + 0.05, take: hall },
  { id: 'flip', from: T17 + 0.05, to: T18 - 0.05, take: flip },
  { id: 'tower', from: T18 - 0.05, to: line(19), take: tower },
];
void between; void keys; void T10; void cam;
