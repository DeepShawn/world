// Pre-chorus, lines 19-24: hands over the eyes, the room goes round, back through all ages, and two become one in the first fire.
import type { Ctx, Shot } from './film';
import type { Take } from '../gfx/cine';
import type { Eye, V3 } from '../gfx/world';
import { beat, beats } from '../core/song';
import { line } from '../core/cues';
import { act, alive } from '../figure/poses';
import type { Pose } from '../figure/rig';
import { cam, ease3, keys, mix, mix3, ramp, through } from './kit';
import { acting, between, type Body, type Limb, sit, stand } from './you';
import { inRoom, Q } from './act1';
import { place } from './act3';
import { ERAS } from './eras';

const T19 = line(19), T20 = line(20), T21 = line(21), T23 = line(23), quiet = (p: Pose) => (t: number): Pose => alive(p, t);

// 19: two hands close around the lamp; seen from inside it they close over the eyes
const hand = (s: 1 | -1, k: number, f: number): Limb => ({ at: [s * mix(0.46, mix(0.075, 0.045, f), k), mix(1.0, 1.135, k) + 0.01 * s, mix(0.52, mix(0.585, 0.652, f), k) - 0.012 * (s + 1) * f], out: [s, -0.9, 0], dir: [s * mix(-0.2, 0.22 - 0.42 * f, k), 1, mix(0.2, 0.06, k)], palm: [0, 0, 1], curl: [0.1, mix(0.02, 0.1, f), mix(0.02, 0.1, f), mix(0.02, 0.1, f), mix(0.03, 0.12, f)], fan: mix(0.2, 0.015, f) });
const cover = (t: number): Body => { const k = ramp(t, T19 - 0.1, T19 + 0.8), f = ramp(t, T19 + 0.62, T19 + 1.4), o = ramp(t, T20 - 0.1, T20 + 0.35); return stand([0, 0, -0.7], 0, { lean: 0.12, L: hand(1, k * (1 - o), f * (1 - o)), R: hand(-1, k * (1 - o), f * (1 - o)) }); };
const inEye = cam([[T19 - 0.02, 0.62, 1.5, 1.25, 0, 1.25, -0.5, 66, 0], [T19 + 0.42, 0.24, 1.32, 0.52, 0, 1.24, -0.7, 74, -0.04], [T19 + 0.72, 0.005, 1.243, -0.026, 0, 1.25, -1, 92, 0], [T20, 0, 1.24, -0.03, 0, 1.25, -1, 88, 0.03]], { shake: 0.002 });
const blind = (t: number, c: Ctx): Take => inRoom(c, t, inEye, { lamp: [0, 1.24, 0, 0.011], light: [1.3 * (1 - 0.95 * ramp(t, T19 + 1.6, T20)), 1, 0.003 * (1 - ramp(t, T19 + 0.3, T19 + 0.6)), 99], glow: [0.9, 5 * (1 - ramp(t, T19 + 0.42, T19 + 0.66)), 1, 0], window: [-0.8, 0.55, 0.25, 0.04] }, { body: cover(t), pose: quiet(Q.stand), look: { expo: 1.2, iris: 0, bloom: 0.05, most: 60 } });

// 20: the lamp runs around you; you stand still and everything else turns
const whirl = (t: number): number => { const n = beats(t) - beats(T20); return Math.PI * 2 * (0.16 * n + 0.155 * n * n) + 1.2; };
const spinEye = (t: number): Eye => { const a = whirl(t - 0.03) + Math.PI, k = ramp(t, T20 - 0.02, T20 + 0.4), p: V3 = [0.12 * Math.cos(a + 2), 1.32, 0.12 * Math.sin(a + 2)]; return { pos: p, at: [p[0] + Math.cos(a) * 2, 1.32 - 0.12 * k, p[2] + Math.sin(a) * 2], fov: mix(88, 80, k), roll: 0.16 * Math.sin(t * 5) * k }; };
const spin = (t: number, c: Ctx): Take => { const a = whirl(t), r = 0.72 * ramp(t, T20 - 0.1, T20 + 0.5) + 0.1; return inRoom(c, t, spinEye, { lamp: [r * Math.cos(a), 1.55, r * Math.sin(a), 0.03], light: [1.4 * ramp(t, T20 - 0.02, T20 + 0.22), 1, 0.004, 99], glow: [0.9, 5, 1, 0.03] }, { body: stand([0, 0, 0], -a + Math.PI / 2, { L: { at: [0.42, 1.02, 0.12], out: [0.6, -0.5, -0.6], dir: [0.6, 0.1, 0.3], curl: 0.1, fan: 0.12 }, R: { at: [-0.42, 1.02, 0.12], out: [-0.6, -0.5, -0.6], dir: [-0.6, 0.1, 0.3], curl: 0.1, fan: 0.12 } }), pose: quiet(Q.float), look: { expo: 1.1, iris: 0, most: 190 } }); };

// 21-22: backwards, one age on every beat
const SZ = 5, back = (t: number): number => { const n = beats(t) - beats(T21), i = Math.floor(n), f = n - i; return n < 0 ? 0 : -SZ * Math.min(7, 0.75 * n + 0.25 * (i + ease3(f * 1.6))); };
const eraEye = (t: number): Eye => { const z = back(t) - 1.75, n = beats(t) - beats(T21), e = ramp(t, T23 - 0.35, T23 + 0.7); const go: Eye = { pos: [0.12 * Math.sin(n * 1.3), 1.42, z], at: [0.05, 1.3, z + 4], fov: 82, roll: 0.12 * Math.sin(n * 0.8) }, c = caveEye(t); return { pos: mix3(go.pos, c.pos, e), at: mix3(go.at, c.at, e), fov: mix(go.fov!, c.fov!, e), roll: mix(go.roll!, 0, e) }; };
const Z7 = -35, caveEye = cam([[T23 - 0.4, -1.15, 1.35, Z7 - 1.45, 0.75, 1.1, Z7 + 0.25, 76], [beat(122), -1.62, 0.98, Z7 - 0.95, 1.6, 1.06, Z7 + 0.0, 70], [beat(125), -1.55, 0.86, Z7 - 0.62, 1.7, 1.02, Z7 - 0.02, 62], [beat(126.6), -1.2, 0.9, Z7 - 0.5, 1.8, 1.06, Z7 + 0.0, 60], [beat(128), 1.25, 1.12, Z7 + 0.0, 2.6, 1.12, Z7 + 0.1, 80]], { shake: 0.008 });
const guest = acting([[T21, stand([0.62, 0, 0.12], -1.75, { L: { at: [0.27, 0.86, 0.1], curl: 0.4 } })], [T23, stand([0.62, 0, 0.12], -1.75, {})], [beat(122.5), stand([0.52, 0, 0.02], -1.8, { nod: 0.12, L: { at: [0.2, 1.16, 0.42], out: [0.7, -1, 0], dir: [0, 0.35, 1], palm: [0, -1, 0.3], curl: 0.1, fan: 0.1 }, R: { at: [-0.2, 1.12, 0.42], out: [-0.7, -1, 0], dir: [0, 0.35, 1], palm: [0, -1, 0.3], curl: 0.1, fan: 0.1 } })], [beat(127), stand([0.1, 0, -0.12], -1.9, { nod: 0.2, lean: 0.12, L: { at: [0.24, 1.05, 0.38], out: [0.7, -1, 0], dir: [-0.4, 0.3, 1], palm: [-1, 0, 0.2], curl: 0.2 }, R: { at: [-0.24, 1.05, 0.38], out: [-0.7, -1, 0], dir: [0.4, 0.3, 1], palm: [1, 0, 0.2], curl: 0.2 } })]]);
const inFire = (t: number): Pose => alive(act([[T23 - 1, Q.curl], [beat(121), Q.rise], [beat(123), Q.float], [beat(125.5), Q.reach]], t), t);
const eras = (t: number, c: Ctx): Take => { const flick = (a: number): number => Math.sin(t * 9.1 + a) * 0.5 + Math.sin(t * 14.7 + a * 2) * 0.3, dim = 1 - ramp(t, beat(125.6), beat(127.6)); return place(c, t, ERAS, eraEye, { lamp: [-0.55, 0.62 + 0.01 * flick(0), Z7 - 0.35, 0.05], light: [mix(0.12, 1, dim), 1, 0, 99], glow: [0.86, 3.4 * ramp(t, T23 - 0.2, T23 + 0.9) * (1 - ramp(t, beat(126.8), beat(127.9))), 1, 0.02] }, { body: guest(t), pose: inFire, front: [1, 0, 0.1], size: 0.62, line: 2.6, id: 'fire', extra: { Er: [0, t, 0] }, look: { expo: 1.15, iris: 0, most: 150, bloom: 0.09, fade: 1 - ramp(t, beat(127.2), beat(127.95)) } }); };

export const act4: readonly Shot[] = [
  { id: 'blind', from: T19, to: T20 - 0.02, take: blind },
  { id: 'spin', from: T20 - 0.02, to: T21, take: spin },
  { id: 'eras', from: T21, to: line(25) - 0.05, take: eras },
];
void between; void keys; void sit; void through;
