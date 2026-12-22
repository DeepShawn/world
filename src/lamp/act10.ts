// If every other light were out, mine would be the only one to come home to. Lines 76-83.
import type { Ctx, Shot } from './film';
import type { Take } from '../gfx/cine';
import type { Eye, V3 } from '../gfx/world';
import { beat, beats } from '../core/song';
import { line } from '../core/cues';
import { act, alive } from '../figure/poses';
import { cam, ease3, keys, mix, mix3, ramp, through } from './kit';
import { type Body, between, stand, walk, you } from './you';
import { inRoom, Q } from './act1';
import { room } from './room';
import { PLAIN } from './verse2';
import { EARTH, NIGHTCITY } from './night';
import type { Val } from '../gfx/stage';

/** our window, seen from outside */
export const HOME: V3 = [-8.02, 41.6, 0];
/** in steps, one for every beat */
export const steps = (t: number, from: number, v: readonly number[], k = 1.7): number => { const n = beats(t) - from, i = Math.floor(n); if (i < 0) return v[0]!; if (i >= v.length - 1) return v[v.length - 1]!; return mix(v[i]!, v[i + 1]!, ease3((n - i) * k)); };
export const city = (eye: (t: number) => Eye, o: { out?: number; back?: number; t: number; mine?: number; glow?: number; dawn?: number; soft?: number; stars?: number; /** the room as seen through our window, and how much of it shows */ room?: Val; see?: number; gain?: number }, look: Take['look'] = {}): Take => ({ body: o.room ? NIGHTCITY : NIGHTCITY.replace('textureLod(RV,sc,0.).rgb', 'vec3(0.)'), u: { ...(o.room ? { RV: o.room } : {}), Rv: o.see ?? 0, Rk: o.gain ?? 1, Nw: [o.out ?? -1e3, o.back ?? -1e3, o.t + 40, o.mine ?? 1], Ns: [o.glow ?? 1, o.dawn ?? 0, o.soft ?? 16, o.stars ?? 0], Hm: HOME }, eye, look: { expo: 1.35, iris: 0, bloom: 0.10, halo: 0.025, vig: 0.4, ...look } });
export const HOMEDIR: V3 = [0.2182, 0.4364, 0.8729];
export const earth = (eye: (t: number) => Eye, o: { out?: number; back?: number; t: number; mine?: number; sun?: V3; lights?: number; clouds?: number; warm?: number; dot?: number }, look: Take['look'] = {}): Take => { const s = o.sun ?? [-0.5, 0.35, -0.79], n = Math.hypot(...s); return { body: EARTH, u: { Ev: [o.out ?? -1, o.back ?? -1, o.t, o.mine ?? 1], Eh: HOMEDIR, Ed: s.map((v) => v / n), Es_: [o.lights ?? 1, o.clouds ?? 0.7, o.warm ?? 0, o.dot ?? 1] }, eye, look: { expo: 1.3, iris: 0, bloom: 0.09, halo: 0.02, vig: 0.35, blur: 1, ...look } }; };

// 76-77: from the window to the horizon, block after block
const T76 = line(76), T77 = line(77), T78 = line(78), T79 = line(79), T80 = line(80);
const outWay = through([[T76 - 0.05, -8.3, 41.7, 0.05], [T76 + 0.45, -26, 45, -2], [T77 - 0.35, -170, 66, -30], [T77 + 0.25, -300, 128, -60], [T77 + 0.95, -392, 300, -50], [T78, -470, 660, 40]]), outLook = through([[T76 - 0.05, 0, -0.06, 66, 0], [T76 + 0.5, 0.06, -0.13, 78, -0.06], [T77 - 0.3, 0.16, -0.26, 88, 0.22], [T77 + 0.25, 0.75, -0.62, 84, 0.42], [T77 + 0.95, 2.72, -0.60, 66, 0.12], [T78, 3.05, -0.86, 48, 0]]);
const outEye = (t: number): Eye => { const [x, y, z] = outWay(t), [a, p, f, r] = outLook(t); return { pos: [x!, y!, z!], at: [x! - Math.cos(a!) * Math.cos(p!), y! + Math.sin(p!), z! - Math.sin(a!) * Math.cos(p!)], fov: f!, roll: r! }; };
const outward = (t: number): Take => city(outEye, { out: steps(t, 352, [-60, 80, 190, 340, 560, 900, 1500, 2700, 9000]), t, glow: 1 - ramp(t, beat(354), beat(359.4)), stars: ramp(t, beat(355.5), beat(360)), soft: mix(14, 60, ramp(t, beat(353), beat(359))) }, { most: 160, fade: ramp(t, T76 - 0.05, T76 + 0.05) });
// 78-79: seen from far out there is exactly one light left. Back down into it
const dirOf = (a: number, b: number): V3 => [Math.cos(b) * Math.sin(a), Math.sin(b), Math.cos(b) * Math.cos(a)], A0 = Math.atan2(HOMEDIR[0], HOMEDIR[2]), B0 = Math.asin(HOMEDIR[1]);
const orbitKeys = through([[T78 - 0.05, 0.62, -0.42, Math.log(0.16), 62, 0.35, 0.72], [T78 + 0.8, 0.40, -0.22, Math.log(0.55), 54, 0.12, 0.35], [T79 - 0.2, 0.16, -0.06, Math.log(1.55), 50, 0, 0.05], [T79 + 0.15, 0.10, -0.02, Math.log(1.45), 50, 0, 0], [T79 + 0.75, 0.01, 0, Math.log(0.030), 58, 0.5, 0], [T79 + 1.0, 0, 0, Math.log(0.004), 60, 0.9, 0]]);
const orbitEye = (t: number): Eye => { const [a, b, l, f, r, lift] = orbitKeys(t), d = dirOf(A0 + a!, B0 + b!), h = 1 + Math.exp(l!), up = dirOf(A0 + a!, B0 + b! + Math.PI / 2); const at: V3 = [HOMEDIR[0] * (1 - lift!) + up[0] * lift! * 0.75, HOMEDIR[1] * (1 - lift!) + up[1] * lift! * 0.75, HOMEDIR[2] * (1 - lift!) + up[2] * lift! * 0.75]; return { pos: [d[0] * h, d[1] * h, d[2] * h], at, up, fov: f!, roll: r! }; };
const orbit = (t: number): Take => earth(orbitEye, { out: steps(t, 360, [0.02, 0.16, 0.42, 0.95, 2.0, 3.4], 1.4), t, dot: mix(0.9, 2.4, ramp(t, T79, T79 + 0.9)) }, { most: 120 });
const downEye = cam([[T79 + 0.8, -1500, 5200, 300, -8, 41, 0, 62, 0.9], [T79 + 1.15, -760, 1650, 150, -8, 41, 0, 60, 0.5], [T79 + 1.5, -210, 330, 36, -8, 41.6, 0, 54, 0.2], [T80 - 0.06, -10.2, 41.8, 0.1, 4, 40.6, 0, 58, 0]], { shake: 0 });
const down = (t: number): Take => city(downEye, { out: 9e3, t, glow: 0, stars: 1, soft: 60 }, { most: 200 });

// 80-81: the shadow is back and dances. Only the wall has no door any more
const T81 = line(81), T82 = line(82), T83 = line(83), T84 = line(84), W3 = (Math.PI * 2) / 3, ph = (t: number): number => (beats(t) - 368) * W3;
const dance = (t: number): Body => { const a = 0.55 * ph(t) + 2.4, turn = ph(t) * 0.75, p: V3 = [1.05 * Math.cos(a), 0, 1.02 * Math.sin(a)], u = (beats(t) - 368) / 3, s = Math.sin(u * Math.PI * 2), k = Math.abs(Math.sin(u * Math.PI)), w = walk(p, turn, u * 1.5, {}); return { ...w, hip: 0.90 + 0.03 * k, lean: -0.02, side: 0.07 * s, tilt: 0.1 * s, nod: -0.04, l: { ...w.l, at: [0.09, w.l.at[1] * 0.4, w.l.at[2] * 0.6] }, r: { ...w.r, at: [-0.09, w.r.at[1] * 0.4, w.r.at[2] * 0.6] }, L: { at: [0.52, 1.42 + 0.04 * s, 0.24], out: [0.6, -1, 0], dir: [0.7, 0.5, 0.2], palm: [0, -0.3, 1], curl: 0.3 }, R: { at: [-0.12, 1.16, 0.36], out: [-1, -0.2, 0], dir: [0.8, 0.1, 0.4], palm: [0, 0, -1], curl: 0.25 } }; };
const bob = (t: number): V3 => { const r = 0.50 * ramp(t, T80 - 0.4, T80 + 0.8), a = ph(t) * 1.0 + 0.6; return [r * Math.cos(a), 2.7 - Math.sqrt(1.46 ** 2 - r * r), 0.8 * r * Math.sin(a)]; };
const waltzEye = (t: number): Eye => { const u = ramp(t, T81 + 0.75, T82 - 0.1), q = dance(t - 0.12).pos, a = Math.atan2(-q[0], -q[2]), p: V3 = [1.5 * Math.sin(a), 1.42 + 0.1 * Math.sin(t * 1.6), 1.35 * Math.cos(a)], f = mix(76, 56, u); return { pos: mix3(p, [0.35, 1.45, 1.35], u), at: mix3([-1.6 * Math.sin(a), 1.25, -1.6 * Math.cos(a)], [1.45, 1.18, -2.2], u), fov: f, roll: 0.07 * Math.sin(ph(t)) * (1 - u) }; };
const waltz = (t: number, c: Ctx): Take => inRoom(c, t, waltzEye, { lamp: [...bob(t), 0.035], light: [1.5, 1, 0.005, 99], sky: [0, 0, 1, 0], things: [11.69, 1, 0, 0], chairs: [[2.2, 1.7, -2.3, 0], [-1.35, -1.75, 0.6, 0]], glow: [0.95, 5, 1, 0.04] }, { body: dance(t), pose: (x) => alive(act([[T80, Q.rise], [T80 + 0.5, Q.float], [T81, Q.reach], [T81 + 0.9, Q.float], [T82, Q.stand]], x), x), front: [Math.sin(ph(t) * 0.5), 0, Math.cos(ph(t) * 0.5)], look: { expo: 1.15, iris: 0, bloom: 0.08 } });

// 82-83: a box without a way out, and it gets smaller
const shut = through([[T82 - 0.05, 2.6, 2.7, 2.2], [T82 + 0.35, 2.45, 2.6, 2.1], [T83, 1.75, 2.22, 1.62], [T83 + 1.0, 1.28, 1.92, 1.24], [T84, 1.05, 1.74, 1.04]]);
export const caught = (t: number): Body => { const [, , z] = shut(t), try_ = keys([[T82, 0.2], [T82 + 0.45, 1.05], [T82 + 0.8, 1.0], [T83 - 0.1, -0.85], [T83 + 0.35, -0.8], [T83 + 1.0, 0], [T84, 0]])(t), k = ramp(t, T83 + 0.7, T83 + 1.25), side = Math.sign(try_) * (1 - k), a = stand([try_, 0, -Math.min(0.92, z! - 0.28)], Math.PI, { L: { at: [-0.12 - 0.3 * side, 1.35, 0.3], out: [0.6, -0.8, 0], dir: [-0.2, 1, 0.2], palm: [0, 0, 1], curl: 0.1, fan: 0.12 }, R: { at: [-0.35 - 0.2 * side, 1.4, 0.26], out: [-0.6, -0.8, 0], dir: [0, 1, 0.2], palm: [0, 0, 1], curl: 0.1, fan: 0.12 } }), b = stand([0, 0, -Math.min(0.92, z! - 0.28)], Math.PI, { L: { at: [0.62, 1.44, 0.1], out: [0.5, -0.8, 0], dir: [0.5, 0.9, 0], palm: [0, 0, 1], curl: 0.05, fan: 0.16 }, R: { at: [-0.62, 1.44, 0.1], out: [-0.5, -0.8, 0], dir: [-0.5, 0.9, 0], palm: [0, 0, 1], curl: 0.05, fan: 0.16 }, l: { at: [0.17, 0, 0] }, r: { at: [-0.17, 0, 0] } }); return between(a, b, k); };
const boxEye = (t: number): Eye => { const [x, y, z] = shut(t); return { pos: [0.55 * x! * 0.8, Math.min(1.5, y! - 0.3), z! - 0.12], at: [-0.05, 1.18, -z!], fov: mix(72, 92, ramp(t, T83, T84)), roll: 0.03 * Math.sin(t * 5) }; };
const box = (t: number, c: Ctx): Take => { const w = shut(t) as [number, number, number], e = boxEye(t), hard = ramp(t, T83 + 0.4, T84), L: V3 = [0, Math.min(1.24, w[1] - 0.42), 0.12]; const p = room({ lamp: [...L, mix(0.04, 0.008, hard)], light: [mix(1.2, 1.3, hard), mix(1, 1.18, hard), 0.004, 99], glow: [1, mix(5, 7, hard), 1, 0.04] }, you(caught(t)), c.person('lamp', (x) => alive(act([[T82, Q.stand], [T83, Q.reach], [T83 + 1, Q.palm], [T84, Q.palm]], x), x), e, t, { at: [L[0], L[1] - 0.012, L[2]], size: 0.165, span: 25, mid: 9.6, front: [0, 0, -1] })); return { body: PLAIN, u: { ...p, Wa2: [0, 0, 0, 0], Ls: 1, Lr: [1, 0.05], Fg: 900, Hc: w[1] - L[1], Rz: w, Tp2: 1 }, eye: boxEye, look: { expo: mix(1.05, 0.62, hard), iris: 0, bloom: 0.08 } }; };

export const act10: readonly Shot[] = [
  { id: 'outward', from: T76 - 0.04, to: T78 - 0.04, take: outward },
  { id: 'orbit', from: T78 - 0.04, to: T79 + 1.02, take: orbit },
  { id: 'down', from: T79 + 0.86, to: T80 - 0.04, mix: 0.16, take: down },
  { id: 'waltz', from: T80 - 0.04, to: T82 - 0.04, take: waltz },
  { id: 'box', from: T82 - 0.04, to: T84 - 0.04, take: box },
];
