// First chorus, lines 25-32: every world there is for two chairs; a theatre with one listener; a lantern of running horses; rooms in lamps in rooms.
import type { Ctx, Shot } from './film';
import type { Take } from '../gfx/cine';
import type { Eye, V3 } from '../gfx/world';
import { beat, beats } from '../core/song';
import { line } from '../core/cues';
import { act, alive } from '../figure/poses';
import type { Pose } from '../figure/rig';
import { cam, ease3, mix, mix3, ramp } from './kit';
import { acting, type Body, sit, stand, walk, you } from './you';
import { Q } from './act1';
import { place } from './act3';
import { room } from './room';
import { world } from './worlds';
import { LANTERN, NEST, THEATRE } from './chorus1';

const quiet = (p: Pose) => (t: number): Pose => alive(p, t);
// 25-27: one camera going round two chairs, and everything else is exchanged
const PLAN: readonly (readonly [number, number, number])[] = [[128, 0, 1.0], [130, 1, 1.0], [132, 2, 1.45], [133, 3, 1.0], [134, 5, 1.1], [135, 4, 1.5], [136, 6, 1.7], [138, 7, 0.9]];
const now = (t: number): readonly [number, number, number] => { const n = beats(t) + 1e-4; let k = PLAN[0]!; for (const p of PLAN) if (n >= p[0]) k = p; return k; };
const roundEye = (t: number): Eye => { const n = beats(t) - 128, k = now(t), f = beats(t) - k[0], a = -0.62 + 0.108 * n, r = 4.75 - 0.5 * ease3(f * 0.9) + 0.02 * n, y = [1.5, 1.6, 1.6, 1.5, 2.3, 1.5, 0.8, 1.35][k[1]]!; return { pos: [r * Math.sin(a), y, r * Math.cos(a)], at: [0.18 * Math.cos(a), 1.32 + (k[1] === 6 ? 0.35 : k[1] === 7 ? 0.2 : 0), -0.18 * Math.sin(a)], fov: 56 + (k[1] === 6 ? 8 : 0), roll: 0.03 * Math.sin(n * 0.7) }; };
/** what the other one does in each world; the place turns with the camera so that the shadow always lies open in front of it */
const guest = (t: number): Body => { const k = now(t), w = k[1], f = beats(t) - k[0], a = -0.62 + 0.108 * (beats(t) - 128) + 1.32, r = 1.2, p: V3 = [r * Math.sin(a), 0, r * Math.cos(a)];
  if (w === 6) return sit([0.8, 0, -0.02], -1.42, { nod: -0.18, tilt: 0.06 * Math.sin(t * 0.9), L: { at: [0.24, 0.45, 0.1], curl: 0.4 }, R: { at: [-0.24, 0.45, 0.1], curl: 0.4 } });
  if (w === 0) return stand(p, a + 0.15, { L: { at: [0.17, 0.86, 0.1], curl: 0.9 }, R: { at: [-0.24, 1.66, 0.14], out: [-1, 0.1, 0], dir: [0.8, 0.25, 0.3], palm: [0, -1, 0.2], curl: 0.05 }, turn: 0.1 });
  if (w === 1) return stand(p, a, { L: { at: [0.66, 1.12 + 0.05 * Math.sin(t * 3), 0.02], out: [0, -1, -0.3], dir: [1, 0.05, 0], palm: [0, -1, 0], curl: 0.08, fan: 0.12 }, R: { at: [-0.66, 1.12 + 0.05 * Math.sin(t * 3 + 1), 0.02], out: [0, -1, -0.3], dir: [-1, 0.05, 0], palm: [0, -1, 0], curl: 0.08, fan: 0.12 }, nod: -0.1 });
  if (w === 2) return stand(p, a + 0.2, { nod: -0.42, L: { at: [0.42, 1.3, 0.3], out: [0.6, -1, 0], dir: [0.5, 0.5, 0.6], palm: [0, 1, 0], curl: 0.15, fan: 0.1 }, R: { at: [-0.42, 1.3, 0.3], out: [-0.6, -1, 0], dir: [-0.5, 0.5, 0.6], palm: [0, 1, 0], curl: 0.15, fan: 0.1 } });
  if (w === 3) return walk(p, a + 1.2, t * 1.1);
  if (w === 5) return stand(p, a, { nod: -0.5, lean: -0.06, L: { at: [0.2, 0.84, -0.1], curl: 0.5 }, R: { at: [-0.2, 0.84, -0.1], curl: 0.5 } });
  if (w === 4) return stand(p, a, { L: { at: [0.3, 1.86, 0.05], out: [1, 0, 0], dir: [0.2, 1, 0], curl: 0.06, fan: 0.14 }, R: { at: [-0.3, 1.86, 0.05], out: [-1, 0, 0], dir: [-0.2, 1, 0], curl: 0.06, fan: 0.14 } });
  const u = Math.min(1, Math.max(0, f / 1.9)), h = 4 * u * (1 - u); return stand([p[0], 0.62 * h, p[2]], a, { L: { at: [0.5, 1.2 + 0.4 * h, 0.05], out: [0.6, -0.8, -0.3], dir: [0.8, 0.6, 0], curl: 0.1, fan: 0.12 }, R: { at: [-0.5, 1.2 + 0.4 * h, 0.05], out: [-0.6, -0.8, -0.3], dir: [-0.8, 0.6, 0], curl: 0.1, fan: 0.12 }, l: { at: [0.16, 0.28 * h, 0.14 * h], toe: -0.4 * h }, r: { at: [-0.16, 0.36 * h, -0.2 * h], toe: -0.5 * h } }); };
const worlds = (t: number, c: Ctx): Take => { const k = now(t); return place(c, t, world(k[1]), roundEye, { lamp: [0, k[1] === 6 ? 1.95 : 2.75, 0, 0.045], light: [(k[1] === 3 || k[1] === 7 ? 2.4 : 3.2) * (k[1] === 6 ? 0.6 : 1), 1, 0.004, 0], glow: [0.92, 5, 1, 0.04] }, { body: guest(t), pose: quiet(Q.float), front: [0.2, 0, 1], extra: { Kt: t }, look: { expo: k[2], iris: 5, focus: 3.9, bloom: 0.08 } }); };

// 28: an empty house, one seat taken
const SEAT: V3 = [0, 0.13 * 6, 1.2 + 0.94 * 6.5], T28 = line(28), ONE: V3 = [SEAT[0], SEAT[1], SEAT[2] - 0.12], CLAP = (t: number): number => 0.035 + 0.13 * Math.abs(Math.sin((t - T28) * 11.5)), listener = (t: number): Body => { const s0 = sit(ONE, Math.PI, { hip: 0.57, lean: 0.02, nod: -0.05, L: { at: [0.24, 0.7, 0.2], out: [0.8, -0.4, -0.4], dir: [0, 0, 1], palm: [0, -1, 0], curl: 0.3 }, R: { at: [-0.24, 0.7, 0.2], out: [-0.8, -0.4, -0.4], dir: [0, 0, 1], palm: [0, -1, 0], curl: 0.3 }, l: { at: [0.13, 0, 0.2] }, r: { at: [-0.13, 0, 0.18] } }), q = CLAP(t), s1 = stand(ONE, Math.PI, { l: { at: [0.13, 0, 0.1] }, r: { at: [-0.13, 0, 0.08] }, L: { at: [q + 0.02, 1.52, 0.33], out: [1, -0.5, 0], dir: [-0.25, 0.85, 0.4], palm: [-1, 0, 0], curl: 0.08 }, R: { at: [-q - 0.02, 1.5, 0.33], out: [-1, -0.5, 0], dir: [0.25, 0.85, 0.4], palm: [1, 0, 0], curl: 0.08 } }); return acting([[T28 + 0.62, s0], [T28 + 1.12, s1]])(t); };
const houseEye = cam([[T28 - 0.1, 0.12, 3.62, -2.55, 0, 3.05, 4, 58], [T28 + 0.45, 0.2, 3.7, -2.35, 0, 2.7, 5, 58], [T28 + 1.05, 0.7, 3.7, 1.4, 0.05, 1.95, 8.2, 50, 0.03], [line(29) + 0.02, 0.4, 3.3, 3.3, 0, 1.85, 8.3, 42, 0.0]], { shake: 0.01 });
const house = (t: number, c: Ctx): Take => place(c, t, THEATRE, houseEye, { lamp: [0, 3.45, -1.75, 0.05], light: [1.35, 1, 0.012, 99], glow: [0.92, 5, 1, 0.04] }, { body: listener(t), pose: (x) => alive(act([[T28, Q.stand], [T28 + 0.8, Q.palm], [T28 + 2, Q.reach]], x), x), front: [0, 0, -1], extra: { Se: [0, 6] }, look: { expo: 1.2, focus: mix(0.9, 5.6, ramp(t, T28 + 0.35, T28 + 1.0)), iris: 6, bloom: 0.08 } });

// 29-30: a lantern full of horses
const T29 = line(29), T31 = line(31), ring = (t: number): number => 2.3 + (t - T29) * 1.15 + 0.22 * (t - T29) ** 2, bobs = (t: number): number => (beats(t) * Math.PI) / 1;
const horseman = (t: number): Body => { const a = ring(t), y = 0.98 + 0.13 * Math.sin(bobs(t)); return { pos: [1.18 * Math.cos(a), y - 0.21, 1.18 * Math.sin(a)], yaw: -a, hip: 0.53, lean: 0.04, nod: 0, scale: 0.78, L: { at: [0.05, 0.98, 0.3], out: [0.9, -0.5, 0], dir: [-0.4, 0.8, 0.2], curl: 0.8 }, R: { at: [-0.34, 1.22 + 0.1 * Math.sin(bobs(t)), 0.05], out: [-0.6, -0.6, -0.3], dir: [-0.4, 1, 0], curl: 0.15, fan: 0.1 }, l: { at: [0.24, 0.08, 0.1], knee: [0.5, 0, 1] }, r: { at: [-0.24, 0.08, 0.1], knee: [-0.5, 0, 1] } }; };
const lanternEye = (t: number): Eye => { const a = ring(t) - 0.62, k = ramp(t, T29 + 0.9, line(30) + 0.55), b = mix(a, 0.6 + 0.13 * (t - T29), k), r = mix(1.86, 6.4, k), y = mix(1.35, 1.95, k), f = ring(t) + 0.25, at0: V3 = [1.05 * Math.cos(f), 1.18, 1.05 * Math.sin(f)]; return { pos: [r * Math.cos(b), y, r * Math.sin(b)], at: mix3(at0, [0, 1.3, 0], ramp(t, T29 + 0.7, T29 + 1.7)), fov: mix(78, 46, k), roll: 0.05 * Math.sin(t * 2) * (1 - k) }; };
const lantern = (t: number, c: Ctx): Take => place(c, t, LANTERN, lanternEye, { lamp: [0, 1.52, 0, 0.035], light: [1.35, 1, 0.010, 99], glow: [0.92, 5, 1, 0.04] }, { body: horseman(t), pose: quiet(Q.float), front: [Math.cos(ring(t)), 0, Math.sin(ring(t))], extra: { Ro2: [ring(t), bobs(t)] }, look: { expo: 1.1, iris: 0, bloom: 0.08, most: 120 } });

// 31-32: out of the room, which is in a lamp, which is in a room
const K = 32, L0: V3 = [0, 1.24, 0], C0: V3 = [0, 1.35, 0], D: V3 = [0.32, 0.14, 2.02], T33 = line(33);
const level = (t: number): number => { const x = (t - T31 + 0.05) / (T33 - T31 + 0.05); return 0.12 + 3.6 * x + 0.42 * x * x; };
const nestEye = (t: number): Eye => { const v = level(t), u = v - Math.floor(v), s = K ** (u - 1), w = ramp(u, 0.25, 1), p: V3 = [L0[0] + D[0] * s + (C0[0] - L0[0]) * w, L0[1] + D[1] * s + (C0[1] - L0[1]) * w, L0[2] + D[2] * s], a: V3 = [L0[0], mix(L0[1], C0[1], w) - 0.02 * s, L0[2] - 1.2 * s]; return { pos: p, at: a, fov: 78, roll: v * 0.55 }; };
const nest = (t: number, c: Ctx): Take => { const e = nestEye(t), p = room({ light: [1.35, 1, 0.0, 99], window: [-0.8, 0.55, 0.25, 0.1] }, you(sit([0, 0, -0.8], 0, { tilt: 0.05 })), c.person('lamp', quiet(Q.float), e, t, { at: [0, -50, 0], size: 0.165, span: 25, mid: 9.6 })); return { body: NEST, u: { ...p, Nn: K, Nk: 0, Nb: 1.25 }, eye: nestEye, look: { expo: 1.05, iris: 0, most: 90, blur: 0.6, bloom: 0.07 } }; };

export const act5: readonly Shot[] = [
  { id: 'worlds', from: line(25) - 0.05, to: T28 - 0.03, take: worlds },
  { id: 'house', from: T28 - 0.03, to: T29 - 0.03, take: house },
  { id: 'lantern', from: T29 - 0.03, to: T31 - 0.05, take: lantern },
  { id: 'nest', from: T31 - 0.05, to: T33 - 0.04, take: nest },
];
void beat;
