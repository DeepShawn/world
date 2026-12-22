// Opening, and lines 1-8: a dark room, a shadow at the switch, the wire, the one who wakes, the light that makes a world, the other's shadow.
import type { Ctx, Shot } from './film';
import type { Take } from '../gfx/cine';
import type { Eye, V3 } from '../gfx/world';
import { beat, beats } from '../core/song';
import { act, alive, P } from '../figure/poses';
import type { Pose } from '../figure/rig';
import { cam, dirBody, ease3, inBody, keys, mix, ramp } from './kit';
import { LAMP, room, ROOM, type RoomState } from './room';
import { acting, type Body, sit, stand, walk, you, type Sticks } from './you';
import { COIL, WIRING } from './inside';

/** One view of the room. */
export function inRoom(c: Ctx, t: number, eye: (t: number) => Eye, s: RoomState, o: { body?: Body | null; sticks?: Sticks; pose: (t: number) => Pose; front?: V3; line?: number; look?: Take['look']; id?: string; size?: number }): Take {
  const l = s.lamp ?? LAMP, h = s.hook ?? [0, 0], up: V3 = [h[0] - l[0], 2.7 - l[1], h[1] - l[2]], n = Math.hypot(...up), u: V3 = [up[0] / n, up[1] / n, up[2] / n];
  return { body: ROOM, u: room(s, o.sticks ?? (o.body ? you(o.body) : null), c.person(o.id ?? 'lamp', o.pose, eye(t), t, { at: [l[0] - u[0] * 0.012, l[1] - u[1] * 0.012, l[2] - u[2] * 0.012], size: o.size ?? 0.165, span: 25, mid: 9.6, head: u, front: o.front ?? [0, 0, 1], line: o.line ?? 2.6 })), eye, look: { focus: Math.hypot(...eye(t).pos.map((v, i) => v - l[i]!)), ...o.look } };
}
/** The same attitudes with hair and dress hanging quietly, as inside a bulb. */
const calm = (p: Pose, d: Partial<Pose> = {}): Pose => ({ ...p, flow: [0, -1, -0.12], spread: 0.1, wave: 0.12, ...d });
export const Q = { curl: calm(P.curl), rise: calm(P.rise), float: calm(P.float), stand: calm(P.stand), reach: calm(P.reach), palm: calm(P.palm), press: calm(P.press), nap: calm(P.nap), beside: calm(P.beside), read: calm(P.read, { book: 0 }) };
const asleep = (t: number): Pose => alive(Q.curl, t, 0.6), wake = (t: number): Pose => alive(act([[2.7, Q.curl], [3.9, Q.rise], [4.8, Q.float], [6.6, Q.stand]], t), t);
const OFF = [0, 0, 0.004, 99] as const, DARK = [0, 0, 1, 0] as const;

// the door
const nightCam = cam([[-16, 0.66, 1.29, 0.16, 0, 1.24, 0, 33], [-13, 0.8, 1.31, 0.32, -0.02, 1.23, -0.02, 37], [-11.2, 1.0, 1.33, 0.9, 0.35, 1.14, -0.6, 46], [-9.9, 0.78, 1.22, 1.65, 1.35, 0.8, -1.9, 50], [-9, 0.75, 1.2, 1.7, 1.45, 0.78, -2, 50]], { shake: 0.006 });
const doorCam = cam([[-9.3, 1.32, 1.62, 2.08, 1.02, 0.5, -1.3, 60], [-6.4, 1.32, 1.5, 2.02, 1.08, 0.46, -1.3, 58], [-4, 1.34, 1.36, 1.9, 1.3, 0.5, -1.5, 55]], { shake: 0.006 });
const comeIn = (t: number): Body => { const w = keys([[-8.1, 0], [-6.7, 1]])(t), g = keys([[-5.5, 0], [-4.2, 1]])(t), z = mix(mix(-4.0, -2.5, w), -1.55, g), x = mix(1.71, 1.98, g), going = Math.min(1, Math.abs(Math.sin(Math.PI * w)) * 1.6 + Math.sin(Math.PI * g) * 1.4), b = walk([x, 0, z], mix(-0.05, 0.75, g), (z + 4.3) / 1.25), s = stand([x, 0, z], mix(-0.05, 0.75, g), { nod: 0.05, turn: -0.15 * Math.sin((t + 6) * 1.1) }); return going > 0.98 ? b : { ...s, hip: mix(s.hip, b.hip, going), l: { at: s.l.at.map((v, i) => mix(v, b.l.at[i]!, going)) as unknown as V3, toe: (b.l.toe ?? 0) * going }, r: { at: s.r.at.map((v, i) => mix(v, b.r.at[i]!, going)) as unknown as V3, toe: (b.r.toe ?? 0) * going }, L: { at: s.L.at.map((v, i) => mix(v, b.L.at[i]!, going)) as unknown as V3 }, R: { at: s.R.at.map((v, i) => mix(v, b.R.at[i]!, going)) as unknown as V3 } }; };
// the switch
const SW: V3 = [2.584, 1.2, -1.05], switchCam = cam([[-4.1, 2.02, 1.27, -0.5, 2.6, 1.2, -0.98, 34], [-1.4, 2.14, 1.25, -0.62, 2.6, 1.2, -1.02, 32], [-0.25, 2.2, 1.24, -0.68, 2.6, 1.2, -1.04, 31], [0.02, 2.24, 1.235, -0.74, 2.6, 1.2, -1.045, 31], [0.3, 2.575, 1.203, -1.04, 2.7, 1.2, -1.075, 40]], { shake: 0.002 });
export const press = (t: number, d: V3 = [0.96, 0.06, -0.12]): Body => { const pos: V3 = [1.98, 0, -1.34], yaw = 1.42, go = ramp(t, -3.4, -1.5), wait = ramp(t, -1.5, -0.7) * 0.4 + ramp(t, -0.42, -0.02) * 0.6, tip: V3 = [mix(2.36, SW[0] + 0.004, go * (0.78 + 0.22 * wait)) + 0.004 * Math.sin(t * 3.1) * (1 - wait), mix(1.02, SW[1] + 0.006, go) + 0.003 * Math.sin(t * 2.3) * (1 - wait), mix(-1.0, SW[2], go)], wr: V3 = [tip[0] - d[0] * 0.166, tip[1] - d[1] * 0.166, tip[2] - d[2] * 0.166]; return stand(pos, yaw, { lean: 0.08, R: { at: [-0.26, 0.82, 0.06] }, L: { at: inBody(pos, yaw, wr), dir: dirBody(yaw, d), palm: dirBody(yaw, [0, -0.6, 0.8]), out: [0.4, -1, -0.2], curl: [0.45, 0.02, 0.62, 0.78, 0.9] } }); };
// the wire
const wz = (t: number): number => { const x = Math.max(0, t - 0.16); return 2 + 9 * x + 34 * x * x * x + 5 * Math.max(0, x - 1.1) ** 2 * 30; }, wp = (z: number): V3 => [Math.sin(z * 0.31) * 1.1 + Math.sin(z * 0.13 + 1) * 1.7, Math.cos(z * 0.27) * 0.9 + Math.sin(z * 0.17) * 1.5, z];
const wireEye = (t: number): Eye => { const z = wz(t), a = wp(z), b = wp(z + 3.2); return { pos: [a[0] + 0.1, a[1] - 0.12, z], at: b, fov: 84 + 24 * ramp(t, 0.9, 1.8), roll: 0.42 * z * 0.5 + 0.5 * Math.sin(z * 0.2) }; };
// waking
const wakeCam = cam([[2.55, 0.16, 1.2, 0.36, 0, 1.235, 0, 34], [3.9, 0.1, 1.25, 0.47, 0, 1.235, 0, 36], [4.8, 0.4, 1.34, 0.72, 0, 1.16, 0, 42], [5.7, 1.15, 1.56, 1.05, -0.02, 0.98, -0.05, 50], [6.7, 1.92, 1.78, 1.5, -0.2, 0.86, -0.25, 57], [7.6, 2.18, 1.86, 1.72, -0.28, 0.84, -0.32, 58]], { shake: 0.003 });
const front = (t: number): number => { const n = beats(t), i = Math.floor(n), R = [0.16, 0.62, 0.86, 1.2, 1.62, 2.15, 2.7, 3.4, 9]; if (i < 8) return 0.15; const k = Math.min(8, i - 7), a = R[k - 1]!, b = R[k]!; return mix(a, b, ease3((n - i) * 1.9)); };
const heat = (t: number): number => 0.05 + 0.3 * ramp(t, 2.0, 3.0) + 0.65 * ramp(t, 3.0, 3.95);
// the other one
const meetCam = cam([[9.1, 0.62, 1.2, 0.98, -0.18, 1.12, -1.4, 50], [10.2, 0.56, 1.2, 0.9, -0.14, 1.12, -1.4, 48], [11.3, 0.47, 1.21, 0.76, -0.08, 1.14, -1.4, 46]], { shake: 0.004 });
const S0 = sit([0, 0, -0.8], 0), arrive = acting([[9.0, stand([1.25, 0, -1.28], -1.35)], [9.7, stand([0.45, 0, -1.2], -1.2)], [10.25, S0], [10.9, { ...S0, nod: -0.02, tilt: 0.1, lean: 0.06 }], [11.6, { ...S0, tilt: 0.05, lean: 0.12, R: { at: [-0.12, 1.06, 0.42], out: [-1, -0.6, 0], dir: [0, 1, 0.12], palm: [0, 0, 1], curl: 0.05, fan: 0.12 } }], [15, { ...S0, tilt: 0.05, lean: 0.12, R: { at: [-0.12, 1.06, 0.42], out: [-1, -0.6, 0], dir: [0, 1, 0.12], palm: [0, 0, 1], curl: 0.05, fan: 0.12 } }]]);
const seen = (t: number): Pose => alive(act([[9.2, Q.stand], [10.6, Q.stand], [11.7, Q.reach]], t), t);
const touchCam = cam([[11.2, 0.17, 1.25, 0.46, 0.05, 1.235, -0.03, 40], [12.95, 0.13, 1.26, 0.42, 0.045, 1.24, -0.04, 38]], { shake: 0.002 });
const diveCam = cam([[12.9, 0.13, 1.26, 0.42, 0.045, 1.24, -0.04, 38], [13.45, 0.5, 1.36, 0.42, 0.05, 1.05, -0.1, 46], [14.15, 0.56, 1.02, 0.3, 0.12, 0.78, -0.12, 58, 0.25], [14.7, 0.4, 0.775, 0.17, 0, 0.77, -0.1, 68, 0.05], [15, 0.3, 0.757, 0.1, -0.3, 0.765, -0.12, 74, 0]], { shake: 0.002 });
const LIT = [1.35, 1, 0.006, 99] as const;

export const act1: readonly Shot[] = [
  { id: 'night', from: -16, to: -9.3, take: (t, c) => inRoom(c, t, nightCam, { light: OFF, door: [0, 0, 0.55 * ramp(t, -11.3, -11.2), 0], feet: [-0.16 + 0.05 * ramp(t, -9.9, -9.6), 0.02 + 0.1 * ramp(t, -10.1, -9.8), ramp(t, -10.7, -10.3), 0], window: [-0.8, 0.55, 0.25, 0.55], things: [11.69, 0.6, 1, 0], glow: DARK }, { pose: asleep, look: { expo: 2.6, focus: mix(0.67, 3.4, ramp(t, -12, -10.4)), iris: 13, fade: ramp(t, -16, -13.8), cold: 1.2 } }) },
  { id: 'door', from: -9.3, to: -4.1, take: (t, c) => inRoom(c, t, doorCam, { light: OFF, door: [1.72 * ramp(t, -8.6, -7.2), 0.62, 0.55 * (1 - ramp(t, -8.6, -8)), 0], hall: [1.93, 2.66, -4.35], feet: [-0.11, 0.12, 1, 0], window: [-0.8, 0.55, 0.25, 0.4], glow: DARK }, { body: comeIn(t), pose: asleep, look: { expo: 1.7, focus: 3.2, iris: 7, cold: 1.2 } }) },
  { id: 'switch', from: -4.1, to: 0.24, take: (t, c) => inRoom(c, t, switchCam, { light: t > 0.02 ? [0.02, 0.2, 0.004, 99] : OFF, door: [1.72, 0.42, 0, ramp(t, 0, 0.045)], hall: [0.6, 1.75, -4.2], window: [-0.8, 0.55, 0.25, 0.4], glow: DARK }, { body: press(t), pose: asleep, look: { expo: 1.25, focus: 0.56, iris: 5, cold: 1.1, burn: 0.5 * ramp(t, 0.14, 0.24) } }) },
  { id: 'wire', from: 0.24, to: 1.84, take: (t) => { const z = wz(t), v = (o: number, k: number): number[] => [z + o, 2.4 * k * (0.75 + 0.25 * Math.sin(t * 40 + o)), 1, 0]; return { body: WIRING, u: { Pu: [v(1.8 + 3 * ((t * 1.7) % 1), 0.8), v(6.4 + 2 * Math.sin(t * 5), 1.6), v(13 - 4 * ramp(t, 0.9, 1.8), 3.2), v(-1.2, 0.5)], Bn: ramp(t, 1.64, 1.84) + 0.35 * (1 - ramp(t, 0.24, 0.34)) }, eye: wireEye, look: { expo: 1.1, most: 90, bloom: 0.1, blur: 0.55 } }; } },
  { id: 'coil', from: 1.84, to: 2.72, take: (t) => ({ body: COIL, u: { He: [0.1 + 0.62 * ramp(t, 1.8, 2.75), 3.4 - 3.2 * ramp(t, 1.84, 2.7), 2.6, 0] }, eye: cam([[1.8, -1.2, 0.42, 1.0, 0.1, 0.05, 0.1, 42, 0.12], [2.75, 0.5, 0.75, 1.9, 0.75, 0, 0, 42, -0.05]], { shake: 0.002 }), look: { expo: 1, focus: mix(1.1, 1.9, ramp(t, 1.84, 2.72)), iris: 26, bloom: 0.12, halo: 0.05 } }) },
  { id: 'wake', from: 2.72, to: 3.88, mix: 0.12, take: (t, c) => inRoom(c, t, wakeCam, { light: [0.10 * ramp(t, 2.6, 3.8), heat(t), 0.004, 0.2], window: [-0.8, 0.55, 0.25, 0.012], sky: [0, 0.4, 0, 0], glow: [heat(t) * 0.86, 3.4, ramp(t, 2.3, 3.7), 0.03] }, { pose: wake, look: { expo: 0.95, focus: 0.45, iris: 10, bloom: 0.1, halo: 0.04 } }) },
  { id: 'grow', from: 3.88, to: 7.56, take: (t, c) => inRoom(c, t, wakeCam, { light: [1.35 * (0.85 + 0.35 * Math.exp(-(beats(t) % 1) * 5)), 1, mix(0.0025, 0.006, ramp(t, 4, 6)), front(t)], things: [11.69, mix(0.4, 0.55, ramp(t, 5, 7)), 1, 0], window: [-0.8, 0.55, 0.25, 0.1 * ramp(t, 6, 7.5)], sky: [0, ramp(t, 6.2, 7.5), 0, 0], glow: [0.86, mix(3.2, 5.5, ramp(t, 4, 6)), 1, 0.03] }, { pose: wake, look: { expo: mix(0.5, 1.15, ramp(t, 3.9, 6)), focus: mix(0.48, 2.6, ramp(t, 4, 6)), iris: mix(9, 4, ramp(t, 4, 6)), bloom: 0.08 } }) },
  { id: 'clock', from: 7.56, to: beat(18), take: (t, c) => inRoom(c, t, cam([[7.5, 1.98, 1.62, -0.02, 2.45, 1.545, -0.2, 34], [8.6, 2.06, 1.6, -0.1, 2.45, 1.545, -0.22, 32]], { shake: 0.002 }), { things: [11.69 - 1.25 + 0.0833 * (Math.floor(beats(t) * 2) + ease3(((beats(t) * 2) % 1) * 3)), 0.6, 1, 0] }, { pose: (x) => alive(Q.stand, x), look: { expo: 1.35, focus: 0.47, iris: 9 } }) },
  { id: 'leaf', from: beat(18), to: beat(19.5), take: (t, c) => inRoom(c, t, cam([[8.4, -0.95, 1.12, -0.35, -1.98, 0.92, -1.55, 50], [9.3, -1.08, 1.02, -0.5, -1.98, 0.98, -1.55, 50]], { shake: 0.003 }), { things: [11.8, 0.5 + 0.5 * ease3((t - beat(18)) / 0.62) + 0.06 * Math.sin((t - beat(18)) * 14) * Math.exp(-(t - beat(18)) * 5), 1, 0] }, { pose: (x) => alive(Q.stand, x), look: { expo: 1.3, focus: 1.4, iris: 5 } }) },
  { id: 'meet', from: beat(19.5), to: 11.24, take: (t, c) => inRoom(c, t, meetCam, { light: LIT }, { body: arrive(t), front: [-0.1, 0, -1], pose: seen, look: { expo: 1.0, focus: mix(2.6, 1.1, ramp(t, 10.3, 11.1)), iris: 5 } }) },
  { id: 'touch', from: 11.24, to: 12.92, take: (t, c) => inRoom(c, t, touchCam, { light: [1.35, 1, 0.002, 99], glow: [0.86, 3.6, 1, 0.03] }, { body: arrive(t), front: [-0.05, 0, -1], pose: seen, look: { expo: 0.7, iris: 7, bloom: 0.08, halo: 0.03 } }) },
  { id: 'dive', from: 12.92, to: 14.95, take: (t, c) => inRoom(c, t, diveCam, { light: [1.35, 1, 0.002, 99], glow: [0.86, 3.6, 1, 0.03] }, { body: arrive(t), front: [-0.05, 0, -1], pose: seen, look: { expo: mix(0.7, 0.62, ramp(t, 13, 14)), focus: mix(0.46, 0.4, ramp(t, 13.2, 14)), iris: mix(7, 3, ramp(t, 13.2, 14)), most: 200 } }) },
];
