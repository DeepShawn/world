// Second verse and what leads out of it, lines 33-48.
import type { Ctx, Shot } from './film';
import type { Take } from '../gfx/cine';
import type { Eye, V3 } from '../gfx/world';
import { beat, beats } from '../core/song';
import { line } from '../core/cues';
import { act, alive } from '../figure/poses';
import type { Pose } from '../figure/rig';
import { cam, dirBody, ease3, inBody, keys, mix, mix3, ramp, through } from './kit';
import { acting, type Body, both, sit, stand, walk, you } from './you';
import { cat } from './cat';
import { inRoom, Q } from './act1';
import { place } from './act3';
import { room } from './room';
import { GLASS, PLAIN, TWOFOLD } from './verse2';
import { TRANCE } from './trance';

const quiet = (p: Pose) => (t: number): Pose => alive(p, t);
// 33-36: splinters of coloured glass; on the wall they are fruit, and only a shadow can pick them
const T33 = line(33), T34 = line(34), T35 = line(35), T36 = line(36), LG: V3 = [0.35, 1.38, 0.95], ZW = -2.2;
/** where the shadow of the hand is on the wall */
const grab = through([[T34 - 0.1, 2.6, 1.2], [T34 + 0.62, 0.36, 1.86], [T34 + 0.86, 0.30, 1.80], [T34 + 1.7, 1.55, 1.42], [T35 + 0.1, 2.9, 1.3], [T36 - 0.15, 2.7, 1.2], [T36 + 0.52, 0.44, 1.70], [T36 + 0.74, 0.40, 1.66], [T36 + 1.35, 0.94, 1.66], [T36 + 2.3, 0.98, 1.70]]);
const picks = (t: number): Body => { const [u, v] = grab(t), z = -1.92, s = (z - LG[2]) / (ZW - LG[2]), h: V3 = [LG[0] + (u! - LG[0]) * s, LG[1] + (v! - LG[1]) * s, z], eat = ramp(t, T36 + 0.8, T36 + 1.4), pos: V3 = [h[0] + mix(0.60, 0.30, eat), 0, z - 0.2], yaw = -1.52, hb = inBody(pos, yaw, h), d = dirBody(yaw, [-0.9, 0.42 - 0.2 * eat, 0]); return stand(pos, yaw, { lean: 0.06, nod: 0.02 - 0.12 * eat, L: { at: [hb[0] - d[0] * 0.13, hb[1] - d[1] * 0.13, hb[2] - d[2] * 0.13], dir: d, out: [0.2, -1, 0.2], palm: [0, -0.7, 0.3], curl: mix(0.18, 0.5, ramp(t, (t < T35 ? T34 : T36) + 0.6, (t < T35 ? T34 : T36) + 0.8)) }, R: { at: [-0.26, 0.82, 0.02] } }); };
const glassEye = cam([[T33 - 0.05, 2.35, 1.75, 0.1, -0.5, 1.35, -1.35, 58, 0.02], [T33 + 0.8, 1.75, 1.6, 0.75, -0.25, 1.35, -1.6, 54, 0], [T34 + 0.5, 0.95, 1.52, 1.55, 0.25, 1.32, -2.2, 50, 0], [T35, 0.55, 1.5, 1.75, 0.3, 1.32, -2.2, 50, 0], [T35 + 0.7, -1.2, 1.7, 0.95, 0.35, 1.32, -1.8, 54, -0.03], [T36 + 0.4, -0.85, 1.58, 1.3, 0.42, 1.34, -2.2, 50, -0.01], [line(37), -0.6, 1.5, 0.7, 0.72, 1.42, -2.2, 48, 0]], { shake: 0.004 });
const glass = (t: number, c: Ctx): Take => { const second = t >= T35 - 0.12, T = second ? T36 : T34, S = second ? T35 : T33, [u, v] = grab(t), [u0, v0] = grab(T + 0.82), on = t > T + 0.82, dx = on ? u! - u0! : 0, dy = on ? v! - v0! : 0, sw = 0.03 * Math.sin(t * 2.2) + (on ? 0.16 * Math.sin((t - T - 0.82) * 9) * Math.exp(-(t - T - 0.82) * 2.4) : 0), bite = second ? 1 - 0.22 * (ramp(t, T36 + 1.45, T36 + 1.55) + ramp(t, T36 + 1.85, T36 + 1.95)) : 1; return place(c, t, GLASS, glassEye, { lamp: [LG[0], LG[1], LG[2], 0.03], light: [1.6, 1, 0.004, 99], glow: [0.92, 5, 1, 0.04] }, { body: picks(t), pose: quiet(Q.stand), front: [0, 0, -1], extra: { Go: [0.12 + dx, 1.34 + dy, (second ? 1.04 : 1.12) * bite, sw], Gt: [second ? 1 : 0, second ? ramp(t, S - 0.35, S + 0.95) : ramp(t, S - 0.75, S + 0.95), 0, 0] }, look: { expo: 1.38, iris: 3, focus: 3.1, bloom: 0.08 } }); };

// 37-38: a house cat, eight times its size, striped by the blinds; then as small as it is, on your knees
const T37 = line(37), T38 = line(38), pawEye = cam([[T37 - 0.05, 0.55, 1.12, 2.0, -0.35, 1.2, -2.2, 64, 0], [T38, 0.75, 1.06, 1.75, -0.05, 1.24, -2.2, 62, 0.02]], { shake: 0.004 });
const paw = (t: number, c: Ctx): Take => { const x = (t - T37 + 0.05) / (T38 - T37 + 0.05); return inRoom(c, t, pawEye, { lamp: [0, 0.882, 0, 0.012], light: [0.8, 1, 0.004, 99], window: [-0.62, 0.115, 0.78, 1.1], sky: [0.85, 0.3, 0, 0], things: [5.6, 1, 0, 1], glow: [0.9, 5, 1, 0.03] }, { sticks: cat([mix(-0.40, 0.14, x), 0.744, -0.40], Math.PI / 2, x * 2.6, 0, { tail: 1, t, head: 0.4 * Math.sin(t * 2) }), pose: quiet(Q.stand), front: [0, 0, -1], look: { expo: 1.15, iris: 0, bloom: 0.07 } }); };
const LAP: V3 = [-0.62, 0, -1.68], lapEye = cam([[T38 - 0.05, -1.15, 1.3, 1.15, -0.42, 0.98, -2.2, 52, 0], [line(39), -0.95, 1.18, 0.72, -0.5, 0.92, -2.2, 48, 0]], { shake: 0.004 });
const lap = (t: number, c: Ctx): Take => { const s = 1 + 0.12 * Math.sin(t * 2.6), st = 0.5 + 0.5 * Math.sin((t - T38) * 3.4), b = sit(LAP, Math.PI / 2, { lean: 0.0, nod: 0.32, hip: 0.53, L: { at: [0.06, mix(1.03, 0.86, st), mix(0.24, 0.44, st)], out: [0.7, -0.4, -0.5], dir: [-0.1, mix(0.1, -0.5, st), 1], palm: [0, -1, 0], curl: 0.3 }, R: { at: [-0.1, 0.66, 0.2], out: [-0.8, -0.4, -0.4], dir: [0.5, -0.1, 0.6], palm: [0, -1, 0], curl: 0.4 }, l: { at: [0.1, 0, 0.42] }, r: { at: [-0.1, 0, 0.34] } }); return inRoom(c, t, lapEye, { lamp: [0, 1.24, 0, 0.022], light: [1.2, 1, 0.005, 99], window: [-0.62, 0.115, 0.78, 0.22], sky: [0.85, 0.3, 0, 0], things: [5.65, 1, 1, 1], chairs: [[0.02, 0.86, Math.PI, 0], [LAP[0], LAP[2], -Math.PI / 2, 0]], glow: [0.9, 5, 1, 0.03] }, { sticks: both(you(b), cat([LAP[0] + 0.33, 0.6, LAP[2] + 0.02], -Math.PI / 2, 0, s, { t, tail: 0.6, size: 1.05, head: 0.6 * Math.sin(t * 1.9) })), pose: quiet(Q.read), front: [-0.4, 0, -1], look: { expo: 1.05, iris: 5, focus: 3, bloom: 0.07 } }); };

// 39-40: the walls lie down; the lamp becomes the sun of an endless floor on which there is nothing but one shadow
const T39 = line(39), T40 = line(40), fallen = (n: number, at: number): number => { const x = Math.max(0, (n - at) / 1.15); return x < 1 ? (Math.PI / 2) * x * x * x : Math.PI / 2 - 0.09 * Math.abs(Math.sin((x - 1) * 9)) * Math.exp(-(x - 1) * 5); };
const far = (t: number): number => ramp(t, beat(185.0), beat(189.2)) ** 2.4, plainEye = (t: number): Eye => { const k = ramp(t, beat(185.2), beat(190.4)), e = k * k; return { pos: [mix(0.35, 3.4, e), mix(1.45, 7.6, k), mix(1.95, 33.5, e)], at: [mix(0, 0.6, k), mix(1.3, 0.6, k), mix(-2.2, -30, k)], fov: mix(66, 50, k), roll: 0 }; };
const alone = (t: number): Body => { const w = ramp(t, T40 + 0.3, T40 + 0.8); return stand([-1.2, 0, 1.5], 0.15 + Math.PI, { L: { at: [mix(0.27, 0.42, w), mix(0.8, 1.72, w), 0.05], out: [1, -0.2, 0], dir: [0.1 + 0.4 * Math.sin(t * 7) * w, w > 0.3 ? 1 : -1, 0], curl: 0.1, fan: 0.12 } }); };
const plain = (t: number, c: Ctx): Take => { const n = beats(t), k = far(t), z = -300 * k, S = 1 + 330 * k, y = mix(1.24, mix(12, 27, ramp(t, beat(187), beat(192))), ramp(t, beat(184.8), beat(187.4)) * (k > 0 ? 1 : 0)), L: V3 = [0, mix(1.24, y, Math.min(1, k * 6)), z], e = plainEye(t), near: Eye = { ...e, pos: [L[0] + (e.pos[0] - L[0]) / S, L[1] + (e.pos[1] - L[1]) / S, L[2] + (e.pos[2] - L[2]) / S], at: [L[0], L[1], L[2]] }; const dist = Math.hypot(L[1], L[2]), soft = 1.2 + 0.6 * dist * dist, p = room({ lamp: [L[0], L[1], L[2], 0.05 + 1.2 * k], light: [1.35, 1, mix(0.004, 0.0035, k), 99], glow: [0.92, mix(5, 4, k), 1, 0.05] }, you(alone(t)), c.person('lamp', (x) => alive(act([[T39, Q.stand], [beat(188), Q.stand], [beat(190), Q.float]], x), x), near, t, { at: [L[0], L[1] - 0.012, L[2]], size: 0.165, span: 25, mid: 9.6, front: [0, 0, 1], most: 1400 })); return { body: PLAIN, u: { ...p, Wa2: [fallen(n, 185.9), fallen(n, 185.6), Math.PI / 2, fallen(n, 185.15)], Ls: S, Lr: [0.62 * (dist * dist + soft) * Math.min(11, (dist / L[1]) ** 0.95), soft], Fg: mix(900, 420, k), Hc: 30, Rz: [2.6, 2.7, 2.2], Tp2: 0 }, eye: plainEye, look: { expo: mix(1.05, 1.25, k), iris: 0, bloom: 0.09, halo: 0.03 } }; };

// 41-43: one body, two people
const T41 = line(41), T43 = line(43), T44 = line(44), turnAt = (t: number): number => { const n = beats(t) - 192, m = beats(T43) - 192, i = Math.floor(n); return n < m ? (Math.PI / 2) * (i + ease3((n - i) * 1.6)) : (Math.PI / 2) * (Math.floor(m) + ease3((m - Math.floor(m)) * 1.6)) + (n - m) * 1.15 + 0.12 * (n - m) ** 2; };
const twoEye = cam([[T41 - 0.05, 1.75, 1.75, 1.35, -0.1, 1.2, -1.2, 56, 0.02], [T43, -0.6, 1.62, 1.85, 0.0, 1.22, -1.4, 54, -0.02], [T44, 0.35, 1.45, 1.95, 0.3, 1.25, -1.6, 58, 0]], { shake: 0.004 });
const partner = (t: number): Body => { const k = ramp(t, T43 - 0.3, T43 + 0.5), a = Math.sin((t - T43) * 4.4), p: V3 = [mix(2.5, 1.02, k) + 0.05 * a, 0, -1.5]; return stand(p, -1.3 + 0.35 * a, { side: 0.08 * a, nod: 0.03, L: { at: [0.30, 1.18, 0.42 + 0.04 * a], out: [0.7, -0.8, 0], dir: [0, 0.35, 1], palm: [0, -1, 0], curl: 0.2 }, R: { at: [-0.18, 1.42 + 0.05 * a, 0.46], out: [-0.7, -0.8, 0], dir: [0, 0.5, 1], palm: [0, -1, 0], curl: 0.2 }, l: { at: [0.12, 0.05 * Math.max(0, a), 0.05] }, r: { at: [-0.12, 0.05 * Math.max(0, -a), -0.05] } }); };
const twofold = (t: number, c: Ctx): Take => place(c, t, TWOFOLD, twoEye, { lamp: [0.05, 1.42, 1.0, 0.02], light: [1.5, 1, 0.004, 99], glow: [0.92, 5, 1, 0.03] }, { body: t > T43 - 0.4 ? partner(t) : null, pose: quiet(Q.read), front: [0, 0, -1], extra: { Tp: [-0.05, 1.32, -0.42], Tw: [turnAt(t), 0.74] }, look: { expo: 1.1, iris: 4, focus: 2.6, bloom: 0.07 } });

// 44: a whole day in four beats
const T45 = line(45), dayEye = cam([[T44 - 0.05, 2.15, 2.3, 1.7, -0.75, 0.45, -0.25, 60, 0], [T45, 1.95, 2.15, 1.5, -0.7, 0.5, -0.25, 58, 0.04]], { shake: 0.003 });
const day = (t: number, c: Ctx): Take => { const x = (t - T44 + 0.05) / (T45 - T44), sun = Math.sin(Math.PI * Math.min(1, x * 1.12)), up = Math.max(0, sun), az = mix(1.15, -1.15, x), el = 0.10 + 0.72 * up, night = ramp(x, 0.80, 0.92); return inRoom(c, t, dayEye, { light: [1.35 * night, 1, 0.005, 99], window: [-Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el), 1.9 * up ** 0.5 * (1 - night)], sky: [Math.min(1, up * 2.2) * (1 - night), night, 0, 0], things: [11 + 12 * x, 1 + 0.03 * Math.sin(t * 9), 1, 0], glow: [0.9 * night, 5, 1, 0.03 * night] }, { body: stand([-1.75, 0, 0.02 + 0.05 * Math.sin(t * 8)], -Math.PI / 2, { nod: 0.03 * Math.sin(t * 13), turn: 0.3 * Math.sin(t * 5), L: { at: [0.33, 1.02, 0.02], out: [1, -0.2, -0.4], dir: [-0.8, -0.3, 0.1], curl: 0.5 } }), pose: quiet(Q.curl), look: { expo: 1.35, iris: 0, bloom: 0.07 } }); };

// 45-46: on the negative the lamp is black and the shadow shines
const T46 = line(46), T47 = line(47), flips = keys([[T45 - 0.05, 0], [T45 + 0.08, 1], [beat(211) - 0.06, 1], [beat(211) + 0.06, 0], [beat(212) - 0.06, 0], [beat(212) + 0.06, 1], [T47, 1]]);
const negEye = cam([[T45 - 0.05, 1.5, 1.4, 1.7, -0.3, 1.2, -1.2, 60, 0], [T46 + 0.2, 0.7, 1.3, 1.35, -0.12, 1.22, -1.4, 54, 0], [T47 + 0.05, 0.12, 1.26, 0.72, 0.02, 1.25, -1.2, 50, 0]], { shake: 0.004 });
const swapped = acting([[T45, stand([-0.25, 0, -1.25], 0, {})], [T46, stand([-0.15, 0, -1.0], 0, { L: { at: [0.5, 1.45, 0.1], out: [0.7, -0.6, 0], dir: [0.3, 1, 0], curl: 0.1, fan: 0.12 }, R: { at: [-0.5, 1.45, 0.1], out: [-0.7, -0.6, 0], dir: [-0.3, 1, 0], curl: 0.1, fan: 0.12 } })], [T47, stand([-0.05, 0, -0.62], 0, { lean: 0.1, L: { at: [0.42, 1.35, 0.42], out: [0.7, -0.6, 0], dir: [-0.2, 1, 0.2], curl: 0.15, fan: 0.1 }, R: { at: [-0.42, 1.35, 0.42], out: [-0.7, -0.6, 0], dir: [0.2, 1, 0.2], curl: 0.15, fan: 0.1 } })]]);
const negative = (t: number, c: Ctx): Take => inRoom(c, t, negEye, { lamp: [0, 1.24, 0, 0.03], light: [1.5, 1, 0.012, 99], glow: [0.95, 6, 1, 0.05], sky: [0, 1, 0, 0] }, { body: swapped(t), pose: (x) => alive(act([[T45, Q.stand], [T46, Q.curl], [T47, Q.curl]], x), x), front: [0, 0, 1], look: { expo: 1.15, iris: 4, bloom: 0.09, neg: flips(t), cold: 0.4 } });

// 47-48: round and round
const T49 = line(49), tranceEye = (t: number): Eye => { const x = t - T47; return { pos: [0, 0, 0], at: [0.10 * Math.sin(x * 0.9), 0.10 * Math.cos(x * 0.9), -1], fov: mix(70, 96, ramp(t, T47, T49)), roll: 0.18 * x + 0.10 * x * x }; };
const trance = (t: number, c: Ctx): Take => { const x = t - T47, e = tranceEye(t); return place(c, t, TRANCE, tranceEye, { lamp: [0, 0, -1.1, 0.05], light: [1, 1, 0.004, 99], glow: [0.95, 4.6 * (1 - ramp(t, beat(222), beat(223.8))), 1, 0.05] }, { pose: (y) => alive(act([[T47, Q.curl], [T47 + 1, Q.float], [T49, Q.float]], y), y), head: [Math.sin(e.roll!), Math.cos(e.roll!), 0], front: [0, 0, 1], size: 0.32, extra: { Tr: [x, 0.35 * x + 0.32 * x * x, ramp(t, T47, beat(219)), ramp(t, beat(221.6), beat(223.9))] }, look: { expo: 1.1, iris: 0, bloom: 0.10, halo: 0.03 } }); };

export const act6: readonly Shot[] = [
  { id: 'glass', from: T33 - 0.04, to: T37 - 0.04, take: glass },
  { id: 'paw', from: T37 - 0.04, to: T38 - 0.04, take: paw },
  { id: 'lap', from: T38 - 0.04, to: T39 - 0.04, take: lap },
  { id: 'plain', from: T39 - 0.04, to: T41 - 0.04, take: plain },
  { id: 'twofold', from: T41 - 0.04, to: T44 - 0.04, take: twofold },
  { id: 'day', from: T44 - 0.04, to: T45 - 0.04, take: day },
  { id: 'negative', from: T45 - 0.04, to: T47 - 0.04, take: negative },
  { id: 'trance', from: T47 - 0.04, to: T49 - 0.04, take: trance },
];
void mix3; void walk;
