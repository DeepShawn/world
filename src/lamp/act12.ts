// Waiting, coming home, switching off. And the morning after. Line 92 and everything beyond the song.
import type { Ctx, Shot } from './film';
import type { Take } from '../gfx/cine';
import type { Eye, V3 } from '../gfx/world';
import { HEAD, SONG, TAIL, beat, beats } from '../core/song';
import { line } from '../core/cues';
import { noise1 } from '../core/math';
import { act, alive } from '../figure/poses';
import { cam, dirBody, inBody, keys, mix, mix3, ramp } from './kit';
import { acting, type Body, between, stand, walk, you } from './you';
import { inRoom, press, Q } from './act1';
import { room, ROOM_TWO, type RoomState } from './room';

const T92 = line(92), W0 = 195.45, KNOCK = beat(440), END = SONG + TAIL;
void HEAD;

// one year of nights and days in front of one lamp, a bar for every season
const WIDE: Eye & { fov: number } = { pos: [0.95, 1.45, 1.98], at: [-0.25, 1.0, -1.2], fov: 66 }, AT: V3 = [0, 1.24, 0], CLOSE: V3 = [0.449, 1.339, 0.936];
const waitEye = (t: number): Eye => { const k = ramp(t, 195.95, 201.2), z = Math.exp(mix(0, Math.log(2.206 / 1.043), k)) * 1.043, u = (z - 1.043) / (2.206 - 1.043), s = 0.004 * k; return { pos: [mix(CLOSE[0], WIDE.pos[0], u) + s * Math.sin(t * 0.9), mix(CLOSE[1], WIDE.pos[1], u) + s * Math.sin(t * 0.7 + 1), mix(CLOSE[2], WIDE.pos[2], u)], at: mix3(AT, WIDE.at, k), fov: mix(30, WIDE.fov, k) }; };
const SEASON: readonly { sun: number; high: number; tint: V3; fall: readonly [number, number, number] }[] = [{ sun: 1.5, high: 0.60, tint: [1, 0.95, 0.95], fall: [0, 0.9, 0] }, { sun: 1.8, high: 0.80, tint: [1, 0.97, 0.84], fall: [0, 0, 0] }, { sun: 1.4, high: 0.46, tint: [1.08, 0.80, 0.56], fall: [0, 0.95, 1] }, { sun: 0.95, high: 0.30, tint: [0.80, 0.93, 1.16], fall: [0.9, 0, 0] }];
const strength = keys([[195.4, 0.95], [197.7, 0.92], [199.6, 0.8], [201.4, 0.66], [203.1, 0.42], [203.75, 0.40], [204.35, 1.30], [T92, 1.25]]);
/** small dips of a lamp that has been on for too long */
const tired = (t: number): number => { const x = (t - 200.6) * 2.6, i = Math.floor(x), f = x - i, on = noise1(i * 7.3 + 2) > -0.1 ? 1 : 0; return 1 - 0.55 * on * Math.sin(Math.PI * f) ** 6 * ramp(t, 200.4, 201.6) * (1 - ramp(t, 203.7, 204.0)); };
const year = (t: number): RoomState => { const n = (beats(t) - 424) / 4, i = Math.max(0, Math.min(3, Math.floor(n))), x = n < 0 || n >= 4 ? 0 : n - i, S = SEASON[i]!, s = Math.max(0, Math.sin((Math.PI * (x - 0.05)) / 0.62)) * (x > 0.05 && x < 0.67 ? 1 : 0), az = mix(1.0, -1.05, (x - 0.05) / 0.62), el = 0.07 + S.high * s, d = Math.min(1, s * 2.4), I = strength(t) * tired(t), next = SEASON[Math.min(3, i + (n - i > 0.86 ? 1 : 0))]!, fall: readonly [number, number, number] = n < 0 ? [0, 0, 0] : [mix(S.fall[0], next.fall[0], ramp(n - i, 0.86, 1)), mix(S.fall[1], next.fall[1], ramp(n - i, 0.86, 1)), next.fall[2]]; return { light: [I, mix(0.80, 0.98, Math.min(1, I)), 0.004, 99], glow: [mix(0.62, 0.93, Math.min(1, I)), mix(2.6, 5, Math.min(1, I)), 1, 0.04], window: s > 0 ? [-Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el), S.sun * Math.sqrt(s)] : [-0.8, 0.55, 0.25, 0.06], sky: [d, (1 - d) * 0.8, 0, 0], things: [9.2 + 7.5 * Math.max(0, Math.min(4, n)), 1 + 0.16 * Math.sin(Math.max(0, Math.min(4, n)) * 1.35) - 0.30 * ramp(n, 2.4, 3.8), 0, 0], season: [fall[0], fall[1], fall[2], t * 1.5], tint: S.tint }; };
const waiting = (t: number): ReturnType<typeof alive> => alive(act([[195.4, Q.press], [197.2, Q.press], [198.4, Q.stand], [200.0, Q.curl], [203.45, Q.curl], [203.95, Q.rise], [204.3, Q.press], [T92, Q.press]], t), t);
/** steps outside, the door, somebody in it */
const enter = (t: number): Body => { const u = ramp(t, 203.95, 205.0), z = mix(-3.15, -1.62, u), w = walk([mix(1.66, 1.74, u), 0, z], 0.1, z / 1.25), s = stand([mix(1.66, 1.74, u), 0, z], 0.1, { nod: 0.04 }); return between(s, w, Math.sin(Math.PI * Math.min(1, u * 1.02)) ** 0.5); };
const come = (t: number): RoomState => { const s = year(t); return { ...s, door: [1.72 * ramp(t, 203.82, 204.62), 0.85 * ramp(t, 203.80, 204.0), 0.6 * ramp(t, 203.28, 203.36) * (1 - ramp(t, 203.85, 204.05)), 1], hall: [1.93, 2.55, -4.7], feet: [-0.13 + 0.03 * ramp(t, 203.55, 203.7), 0.10, ramp(t, 203.38, 203.5), 0], sky: [0, 0.8, 0, 0] }; };
const wait = (t: number, c: Ctx): Take => { const at_home = t > KNOCK - 0.01, e = waitEye(t); return inRoom(c, t, waitEye, at_home ? come(t) : year(t), { ...(at_home && t > 203.8 ? { body: enter(t) } : {}), pose: waiting, front: [e.pos[0], 0, e.pos[2]], look: { expo: 1.22, iris: 3 * (1 - ramp(t, 196, 198)), bloom: 0.08, fade: 1 } }); };
// somebody is glad
const gladEye = cam([[204.5, -0.235, 1.268, 0.322, 0.02, 1.238, -0.02, 37], [205.3, -0.215, 1.262, 0.300, 0.03, 1.238, -0.03, 36]], { shake: 0.0015 });
const near = (t: number): Body => { const u = ramp(t, 204.4, 205.2); return walk([1.5, 0, mix(-1.75, -1.35, u)], -0.45, u * 0.55, {}); };
const glad = (t: number, c: Ctx): Take => inRoom(c, t, gladEye, { ...come(t), light: [1.15, 0.98, 0.003, 99], door: [1.72, 0.85, 0, 1], glow: [0.93, 4.6, 1, 0.04] }, { body: near(t), pose: (x) => alive(act([[204.2, Q.rise], [204.75, Q.press], [207, Q.press]], x), x), front: [0.62, 0, -0.78], look: { expo: 1.0, iris: 8, bloom: 0.09, halo: 0.03 } });
// the same switch, the same hand
const offEye = cam([[205.2, 2.05, 1.265, -0.52, 2.6, 1.2, -1.0, 33], [T92, 2.20, 1.24, -0.68, 2.6, 1.2, -1.04, 31], [T92 + 0.1, 2.20, 1.24, -0.68, 2.6, 1.2, -1.04, 31]], { shake: 0.002 });
const off = (t: number, c: Ctx): Take => inRoom(c, t, offEye, { ...come(t), light: [1.25, 0.98, 0.004, 99], door: [1.72, 0.30, 0, 1 - ramp(t, T92 - 0.045, T92)] }, { body: press(Math.min(0, (t - T92) * 2.3), [0.62, 0.05, 0.78]), pose: waiting, look: { expo: 1.12, focus: 0.56, iris: 5 } });
// and what is left of the light goes home as well
const ember = keys([[T92, 0.95], [T92 + 0.16, 0.66], [T92 + 0.9, 0.47], [T92 + 2.0, 0.31], [T92 + 3.3, 0.17], [T92 + 4.6, 0.0]]), day = (t: number): number => ramp(t, 210.9, 215.2);
const restEye = cam([[T92, 0.60, 1.285, 0.19, 0, 1.238, 0, 33], [210.2, 0.63, 1.25, 0.15, 0, 1.24, 0, 33], [213.4, 0.68, 1.178, 0.075, 0, 1.246, 0, 34], [216, 0.70, 1.172, 0.065, 0, 1.248, 0, 34]], { shake: 0.0015 });
const sunAt = (t: number): V3 => { const k = (t - 214) / 20, e = mix(0.020, 0.075, k), a = mix(0.215, 0.196, k); return [-Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)]; };
const rest = (t: number, c: Ctx): Take => { const h = ember(t), d = day(t); return inRoom(c, t, restEye, { light: [0.55 * h ** 3, h * 1.05, 0.004, 99], glow: [h, mix(5, 2.6, ramp(t, T92, T92 + 1.5)), 1, 0.03], door: [1.72 * (1 - ramp(t, 207.0, 208.2)), 0.30 * (1 - ramp(t, 206.9, 208.0)), 0, 0], hall: [1.93, 2.55, -4.7], window: d > 0 ? [...sunAt(214), 0.9 * d] : [-0.8, 0.55, 0.25, 0.22], sky: [d, 0.6 * (1 - d), 0, 0], tint: [1.15, 0.86, 0.72], things: [6.2, 1, 1, 0], season: [0, 0, 0, 0] }, { pose: (x) => alive(act([[T92, Q.press], [T92 + 0.9, Q.stand], [T92 + 2.6, Q.nap]], x), x, 0.6), front: [0.9, 0, 0.3], look: { expo: mix(1.5, 1.15, d), iris: 11, focus: 0.67, bloom: 0.08, halo: 0.03, cold: 1 - d } }); };

// in the morning light comes from outside. It is off, and it has a shadow of its own
const T2 = 214.7, twoEye = cam([[T2 - 0.4, -1.38, 1.33, 0.04, 2.6, 1.14, -0.98, 36], [216.8, -1.12, 1.32, -0.10, 2.6, 1.16, -1.03, 37], [220.0, 0.28, 1.27, -0.60, 2.6, 1.17, -1.06, 45], [225, 0.58, 1.25, -0.78, 2.6, 1.14, -1.06, 43], [END, 0.78, 1.23, -0.87, 2.6, 1.10, -1.06, 40]], { shake: 0.003 });
const HAND: V3 = [2.6, 1.0, -1.335];
/** the unseen one walks in, turns round, and holds out a hand */
const morning = (t: number): Body => { const u = ramp(t, 215.7, 217.7), p: V3 = [1.92, 0, mix(-2.35, -1.47, u)], going = Math.sin(Math.PI * u) ** 0.6, turn = ramp(t, 217.2, 218.2), yaw = mix(0, -Math.PI / 2, turn), s = sunAt(t), k = (2.6 - 1.86) / -s[0], hand: V3 = [1.86, HAND[1] + s[1] * k, HAND[2] + s[2] * k], w = walk(p, yaw, u * 1.35 + 0.1, {}), idle = stand(p, yaw, { nod: 0.05 * ramp(t, 218.6, 219.4), tilt: 0.09 * ramp(t, 218.6, 219.4) + 0.015 * Math.sin(t * 0.9), side: 0.012 * Math.sin(t * 0.7) }), give: Body = { ...idle, L: { at: inBody(p, yaw, hand), dir: dirBody(yaw, [0, -0.10, 0.99]), palm: dirBody(yaw, [-0.3, 0.95, 0.1]), out: [-0.2, -0.7, -0.7], curl: [0.3, 0.25, 0.32, 0.4, 0.45], fan: 0.05 } }; return between(between(idle, w, going * (1 - turn)), give, ramp(t, 221.0, 222.3)); };
/** where the lamp's shadow falls on the wall */
const cast = (t: number): V3 => { const s = sunAt(t), k = 2.6 / -s[0]; return [2.6, 1.228 - s[1] * k, -s[2] * k]; };
const two = (t: number, c: Ctx): Take => { const e = twoEye(t), g = ramp(t, 219.5, 221.1), S0 = 0.206, unit = 0.0905, S1 = unit * 25, q = cast(t), size = Math.exp(mix(Math.log(S0), Math.log(S1), g)), y = mix(q[1], 9.6 * unit, g), z = mix(q[2], -0.905, g), sleep = (x: number): ReturnType<typeof alive> => alive(Q.nap, x, 0.5), big = c.person('second', (x) => alive(act([[214, Q.nap], [218.5, Q.nap], [219.3, Q.rise], [220.0, Q.stand], [221.0, Q.stand], [222.1, Q.beside], [END, Q.beside]], x), x, 0.8), e, t, { at: [2.59, y, z], size: size * 0.8, span: 25, mid: 9.6, card: [[0, 0, 1], [0, 1, 0]], most: 1500, line: mix(2.6, 5.0, g) }); const s: RoomState = { light: [0, 0, 0.004, 99], glow: [0, 0, 1, 0], window: [...sunAt(t), 1.35], sky: [1, 0, 0, 0], tint: [mix(1.18, 1.05, ramp(t, 215, 230)), mix(0.80, 0.94, ramp(t, 215, 230)), mix(0.58, 0.80, ramp(t, 215, 230))], things: [6.25 + (t - 215) / 60, 1, 1, 0] }; const u = room(s, t > 215.6 ? you(morning(t)) : null, c.person('lamp', sleep, e, t, { at: [0, 1.228, 0], size: 0.165, span: 25, mid: 9.6, front: [-1, 0, 0.1] })); return { body: ROOM_TWO, u: { ...u, FB: big.FG!, Bp: [z, y, size, 0.96] }, eye: twoEye, look: { expo: 1.25, iris: mix(9, 3, ramp(t, 217, 220)), focus: mix(1.4, 2.6 - e.pos[0], ramp(t, 215.6, 217.2)), bloom: 0.07, halo: 0.02, fade: 1 - ramp(t, END - 2.4, END - 0.5) } }; };
void acting;

export const act12: readonly Shot[] = [
  { id: 'wait', from: W0, to: 204.55, mix: 0.6, take: wait },
  { id: 'glad', from: 204.55, to: 205.27, take: glad },
  { id: 'off', from: 205.27, to: T92 + 0.05, take: off },
  { id: 'rest', from: T92 + 0.05, to: T2 + 0.8, take: rest },
  { id: 'two', from: T2, to: END + 1, mix: 0.8, take: two },
];
