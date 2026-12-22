// The one time light and shadow fit, and then: gone. Lines 49-58.
import type { Ctx, Shot } from './film';
import type { Take } from '../gfx/cine';
import type { Eye, V3 } from '../gfx/world';
import { beat } from '../core/song';
import { line } from '../core/cues';
import { alive } from '../figure/poses';
import type { Pose } from '../figure/rig';
import { cam, dirBody, inBody, keys, mix, ramp, through } from './kit';
import { acting, type Body, sit, stand, walk, you } from './you';
import { inRoom, Q } from './act1';
import { place } from './act3';
import { room, type RoomState } from './room';
import { PLAIN } from './verse2';
import { CRESCENTS, LAND } from './eclipse';

const quiet = (p: Pose) => (t: number): Pose => alive(p, t);
// 49-50: under the trees every patch of sun on the ground has a piece missing
const T49 = line(49), T50 = line(50), T51 = line(51), T52 = line(52), T53 = line(53);
const shadeEye = cam([[T49 - 0.05, -2.15, 0.42, 2.0, -0.35, 0.02, 0.2, 58, 0.05], [T50, -1.75, 1.15, 2.25, -0.4, 0.15, 0.1, 54, 0], [T51, -1.1, 2.05, 2.3, -0.5, 0.05, 0.25, 52, -0.03]], { shake: 0.005 });
const watcher = acting([[T49, sit([-0.83, 0, 0.03], Math.PI / 2, {})], [T49 + 0.9, sit([-0.83, 0, 0.03], Math.PI / 2, { nod: -0.42, lean: -0.05, R: { at: [-0.16, 1.40, 0.24], out: [-1, -0.3, 0], dir: [0.9, 0.35, 0.1], palm: [0, -0.6, -0.8], curl: 0.1 } })], [T51, sit([-0.83, 0, 0.03], Math.PI / 2, { nod: -0.5, lean: -0.08, R: { at: [-0.16, 1.41, 0.24], out: [-1, -0.3, 0], dir: [0.9, 0.35, 0.1], palm: [0, -0.6, -0.8], curl: 0.1 } })]]);
const covered = (t: number): number => mix(0.30, 0.93, ramp(t, T49 - 0.9, T51 + 0.3));
const crescents = (t: number, c: Ctx): Take => place(c, t, CRESCENTS, shadeEye, { lamp: [0, -40, 0, 0.02], light: [0, 1, 0, 99] }, { body: watcher(t), pose: quiet(Q.stand), extra: { Ec: [covered(t), ramp(t, T50 - 0.3, T50 + 0.7), t - T49] }, look: { expo: mix(1.15, 1.7, covered(t)), iris: 5, focus: 2.3, bloom: 0.07 } });

// 51-52: from the mountains one sees it coming
const EN: V3 = (() => { const v = [0.10, 0.44, -0.9], n = Math.hypot(...v); return v.map((x) => x / n) as unknown as V3; })(), RIDGE = 4.6;
const landLook = through([[T51 - 0.05, -0.32, 58, 0], [T51 + 0.9, -0.30, 60, 0.01], [T52 - 0.35, 0.02, 60, 0.02], [T52 + 0.35, 0.36, 50, 0], [T52 + 1.0, 0.446, 34, 0], [T53, 0.4537, 3.4, 0]]);
const landEye = (t: number): Eye => { const [p, f, r] = landLook(t), z = -3.2 * (t - T51), a = Math.atan2(EN[0], -EN[2]) * ramp(t, T51 + 0.6, T52 + 0.3); return { pos: [0, RIDGE, z], at: [Math.sin(a) * Math.cos(p!), RIDGE + Math.sin(p!), z - Math.cos(a) * Math.cos(p!)], fov: f!, roll: r! }; };
const land = (t: number, c: Ctx): Take => { const x = (t - T51) / (T52 - 0.1 - T51), sz = mix(-165, 6, Math.min(1, x) ** 1.35), o = keys([[T51, 1.4], [T52 - 0.5, 0.35], [T52 - 0.06, 0.075], [T52 + 0.10, 0.03], [T52 + 0.16, 0], [T53, 0]])(t), k = ramp(t, T52 - 0.25, T52 + 0.35); return place(c, t, LAND, landEye, { lamp: [0, -90, 0, 0.02], light: [0, 1, 0, 99] }, { pose: quiet(Q.stand), extra: { En: EN, Em: [0.93 * o, 0.36 * o, k, k], Es: [2, sz, 17, mix(1, 0.30, ramp(t, T51 + 0.4, T52))], Eb: 1.5 }, look: { expo: mix(0.95, 1.12, k), iris: 0, bloom: 0.10, halo: 0.03, most: 60, fade: 1 - ramp(t, T53 - 0.12, T53 - 0.04) } }); };

// 53-58: gone. Six pictures that hold still, and in each of them one thing goes.
const T54 = line(54), T55 = line(55), T56 = line(56), T57 = line(57), T58 = line(58), go = (n: number): number => line(n, n === 53 ? 3 : 2), still = (p: V3, at: V3, fov: number) => (): Eye => ({ pos: p, at, fov });
const LAMPLIGHT: RoomState = { light: [1.35, 1, 0.005, 99], glow: [0.9, 5, 1, 0.03] };
const SEAT = sit([0.02, 0, -0.8], 0), up = acting([[go(53) - 0.12, SEAT], [go(53) + 0.10, stand([0.30, 0, -1.0], 0.5, { lean: 0.2 })], [go(53) + 0.42, stand([2.35, 0, -1.25], 1.4, { lean: 0.12 })]]);
const chair = (t: number, c: Ctx): Take => inRoom(c, t, still([-0.75, 1.32, 1.35], [0.12, 1.12, -2.2], 50), LAMPLIGHT, { body: t < go(53) + 0.42 ? up(t) : null, pose: quiet(Q.reach), front: [0, 0, -1], look: { expo: 1.1, iris: 0, fade: ramp(t, T53 - 0.04, T53 + 0.3) } });
const SITS: V3 = [0.0, 0, -0.80], grip = (k: number): Body => { const r: V3 = [mix(-0.268, -0.31, k), mix(0.795, 0.90, k), mix(-0.305, -0.70, k)], l: V3 = [mix(-0.066, 0.04, k), mix(0.795, 0.90, k), mix(-0.300, -0.70, k)], cl = mix(0.34, 0.10, Math.min(1, k * 2.2)); return sit(SITS, 0, { lean: 0.18 - 0.16 * k, nod: 0.06, R: { at: inBody(SITS, 0, r), dir: [0.30, -0.04, 0.95], out: [-0.8, -0.6, -0.2], palm: [0.55, -0.8, -0.15], curl: cl, fan: 0.10 + 0.08 * k }, L: { at: inBody(SITS, 0, l), dir: [-0.30, -0.04, 0.95], out: [0.8, -0.6, -0.2], palm: [-0.55, -0.8, -0.15], curl: cl, fan: 0.10 + 0.08 * k } }); };
const cup = (t: number, c: Ctx): Take => inRoom(c, t, still([-0.20, 1.30, 0.06], [-0.165, 0.74, -0.275], 42), { ...LAMPLIGHT, light: [0.80, 1, 0.005, 99], lamp: [0.02, 1.24, 0.02, 0.018], things: [11.69, 0, 1, 0] }, { body: grip(ramp(t, go(54) - 0.04, go(54) + 0.34)), pose: quiet(Q.reach), front: [-0.4, 0, -1], look: { expo: 1.05, iris: 0 } });
const HOOK: V3 = [1.02, 1.62, -2.05], takeAt: V3 = [0.30, 0, -1.5], takes = (k: number): Body => { const yaw = 2.35, h: V3 = [mix(HOOK[0], 0.72, k), mix(HOOK[1], 1.25, k), mix(HOOK[2], -1.7, k)]; return stand([takeAt[0] - 0.5 * k, 0, takeAt[2] + 0.5 * k], yaw, { R: { at: inBody(takeAt, yaw, h), dir: dirBody(yaw, [0.9, 0.15, -0.4]), palm: dirBody(yaw, [0.2, -0.9, 0.2]), out: [-0.6, -0.8, 0], curl: [0.55, 0.3, 0.36, 0.42, 0.5] } }); };
const coat = (t: number, c: Ctx): Take => inRoom(c, t, still([0.62, 1.5, -0.42], [0.92, 1.42, -2.2], 46), { ...LAMPLIGHT, lamp: [-0.35, 1.42, 0.05, 0.05], things: [11.69, 1, t < go(55) ? 1 : 0, 0] }, { body: takes(ramp(t, go(55) - 0.02, go(55) + 0.3)), pose: quiet(Q.stand), look: { expo: 1.05, iris: 0 } });
const leave = (t: number): Body => walk([1.72, 0, mix(-2.3, -3.5, ramp(t, T56 - 0.3, go(56) + 0.35))], Math.PI, (t - T56) * 1.1);
const door = (t: number, c: Ctx): Take => { const a = mix(1.15, 0, ramp(t, go(56) - 0.12, go(56) + 0.2)); return inRoom(c, t, still([1.36, 1.5, 1.75], [1.42, 0.52, -1.5], 56), { ...LAMPLIGHT, light: [0.30, 1, 0.005, 99], door: [a, 1.6 * Math.min(1, a * 9), 0.9 * (1 - Math.min(1, a * 9)), 1], hall: [1.93, 2.66, -4.35], things: [11.69, 1, 0, 0] }, { body: leave(t), pose: quiet(Q.reach), look: { expo: 1.1, iris: 0 } }); };
const under = (t: number, c: Ctx): Take => { const k = ramp(t, go(57) - 0.04, go(57) + 0.32), l = ramp(t, T58 - 0.16, T58 - 0.08); return inRoom(c, t, still([1.22, 0.17, -1.12], [1.7, 0.05, -2.2], 38), { ...LAMPLIGHT, light: [0.22, 1, 0.004, 99], door: [0, 0, 1.5 * (1 - l), 1], feet: [-0.13 + 0.62 * k, 0.05 + 0.55 * k * k, 1 - ramp(t, go(57) + 0.24, go(57) + 0.34), 0], things: [11.69, 1, 0, 0] }, { pose: quiet(Q.stand), look: { expo: 1.35, iris: 0 } }); };
// 58: what is left is one lamp, and everything it could shine on runs away from it
const T59 = line(59), run = (t: number): number => 1 + 90 * ramp(t, T58 + 0.35, T59 + 0.8) ** 2.6;
const awayEye = cam([[T58 - 0.05, 0.5, 1.5, 1.5, 0, 1.18, 0, 60], [T58 + 0.6, 0.55, 1.55, 1.7, 0, 1.15, 0, 60], [T58 + 1.4, 1.2, 2.5, 5.2, 0, 1.0, 0, 52], [T59, 3.6, 9.5, 24, 0, 0.6, 0, 42]], { shake: 0.003 });
const away = (t: number, c: Ctx): Take => { const e = awayEye(t), w = run(t), L: V3 = [0, 1.24, 0], p = room({ lamp: [...L, 0.05], light: [1.35, 1, 0.004, 99], glow: [0.92, 5, 1, 0.04] }, null, c.person('lamp', quiet(Q.curl), e, t, { at: [0, 1.228, 0], size: 0.165, span: 25, mid: 9.6, front: [0.3, 0, 1] })); return { body: PLAIN, u: { ...p, Wa2: [0, 0, 0, 0], Ls: 1, Lr: [1, 0.05], Fg: 60, Hc: 1.46 * w, Rz: [2.6 * w, 2.7 * w, 2.2 * w], Tp2: 1 }, eye: awayEye, look: { expo: 1.15, iris: 0, bloom: 0.08, halo: 0.02 } }; };
void you; void beat;

export const act7: readonly Shot[] = [
  { id: 'crescents', from: T49 - 0.04, to: T51 - 0.04, take: crescents },
  { id: 'land', from: T51 - 0.04, to: T53 - 0.04, take: land },
  { id: 'gone1', from: T53 - 0.04, to: T54 - 0.04, take: chair },
  { id: 'gone2', from: T54 - 0.04, to: T55 - 0.04, take: cup },
  { id: 'gone3', from: T55 - 0.04, to: T56 - 0.04, take: coat },
  { id: 'gone4', from: T56 - 0.04, to: T57 - 0.04, take: door },
  { id: 'gone5', from: T57 - 0.04, to: T58 - 0.04, take: under },
  { id: 'gone6', from: T58 - 0.04, to: T59 - 0.04, take: away },
];
