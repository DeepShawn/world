import { type V3, TAU, clamp, mix, noise1, smooth } from '../core/math';
import { blend, type HandPose, pose, type Pose } from './rig';

type Curl = HandPose['curl'];
export const open: Curl = [0.05, 0.06, 0.1, 0.14, 0.2], soft: Curl = [0.2, 0.18, 0.28, 0.36, 0.42];
const hand = (at: V3, dir: V3, palm: V3, curl: Curl = soft, splay = 0.2, pole?: V3): HandPose => ({ at, dir, palm, curl, splay, pole: pole ?? [Math.sign(at[0]) * 0.6, -0.4, -1] });

/** Named attitudes. Hand positions are in the frame of the resting chest; +x is the character's own left. */
export const P = {
  stand: pose({}),
  /** on the back, falling: limbs and hair left behind by the drop */
  fall: pose({ rot: [-0.95, 0, 0], spine: [-0.12, 0, 0], chest: [-0.2, 0, 0], neck: [-0.05, 0, 0], head: [-0.1, 0.12, 0.05], L: hand([3.6, 14.3, 2.3], [0.5, 0.55, 0.75], [-0.2, 0.7, -0.5], soft, 0.35, [0.6, -1, 0.1]), R: hand([-3.3, 13.5, 2.9], [-0.35, 0.4, 0.9], [0.3, 0.75, -0.3], soft, 0.35, [-0.6, -1, 0.1]), legL: { at: [0.42, 1.2, 0.5], pole: [0.1, 0.3, 1], toe: 0.8 }, legR: { at: [-0.35, 1.7, 0.1], pole: [-0.1, 0.2, 1], toe: 0.9 }, flow: [0, 1, 0.12], spread: 0.55, wave: 0.28, flare: 0.04, push: [0, 0.35, 1], pushAmt: 0.42, ripple: 0.3, brow: 0.15, worry: 0.3, mouth: -0.1 }),
  /** head first, arms swept back */
  dive: pose({ rot: [2.5, 0, 0], chest: [-0.25, 0, 0], neck: [-0.25, 0, 0], head: [-0.38, 0, 0], L: hand([2.6, 10.2, -2.2], [0.35, -0.7, -0.6], [-0.6, 0.2, -0.6], open, 0.25), R: hand([-2.6, 10.2, -2.2], [-0.35, -0.7, -0.6], [0.6, 0.2, -0.6], open, 0.25), legL: { at: [0.42, 1.0, -0.5], pole: [0, 0, 1], toe: 0.9 }, legR: { at: [-0.42, 1.4, -1.0], pole: [0, 0, 1], toe: 0.9 }, flow: [0, 1, 0], spread: 0.3, wave: 0.22, flare: -0.02, push: [0, 1, 0], pushAmt: 0.05, ripple: 0.28, worry: 0.1 }),
  /** weightless, open arms, slightly arched */
  float: pose({ rot: [-0.1, 0, 0], spine: [-0.08, 0, 0], chest: [-0.12, 0, 0], head: [-0.12, 0, 0], L: hand([4.4, 12.6, 0.9], [0.92, 0.1, 0.3], [0, 0.6, 0.8], open, 0.4, [0.2, -1, -0.4]), R: hand([-4.4, 12.6, 0.9], [-0.92, 0.1, 0.3], [0, 0.6, 0.8], open, 0.4, [-0.2, -1, -0.4]), legL: { at: [0.45, 1.3, -0.4], pole: [0.1, 0, 1], toe: 0.7 }, legR: { at: [-0.4, 2.0, -1.0], pole: [-0.1, 0, 1], toe: 0.8 }, flow: [0, -0.35, -0.6], respond: 0.9, spread: 1.0, wave: 0.3, flare: 0.22, push: [0, -0.5, -0.5], pushAmt: 0.2, ripple: 0.25, worry: 0.05, mouth: 0 }),
  /** right arm reaching for something far above or ahead */
  reach: pose({ rot: [-0.25, 0.12, -0.08], spine: [-0.08, -0.05, 0.06], chest: [-0.14, 0.12, 0.08], head: [-0.32, -0.12, 0], L: hand([2.7, 10.4, -1.4], [0.5, -0.8, -0.3], [-0.6, 0, -0.6], soft, 0.25), R: hand([-1.5, 17.4, 2.7], [-0.1, 0.85, 0.5], [0.1, 0.45, -0.85], open, 0.35, [-1, -0.3, 0.2]), legL: { at: [0.42, 1.1, -0.6], pole: [0, 0, 1], toe: 0.7 }, legR: { at: [-0.42, 2.6, -1.3], pole: [0, 0, 1], toe: 0.8 }, flow: [0, -1, -0.35], spread: 0.35, wave: 0.18, flare: 0.05, push: [0, -0.9, -0.4], pushAmt: 0.4, ripple: 0.2, worry: 0.5, brow: 0.3 }),
  /** both hands around an open book held at the waist */
  read: pose({ spine: [0.03, 0, 0], chest: [0.06, 0, 0], neck: [0.14, 0, 0], head: [0.2, 0, 0], L: hand([0.95, 11.15, 1.95], [-0.45, 0.25, 0.85], [0.35, 0.9, -0.2], [0.5, 0.3, 0.32, 0.34, 0.36], 0.1, [1, -0.6, -0.4]), R: hand([-0.95, 11.15, 1.95], [0.45, 0.25, 0.85], [-0.35, 0.9, -0.2], [0.5, 0.3, 0.32, 0.34, 0.36], 0.1, [-1, -0.6, -0.4]), gaze: [0, -0.5], worry: 0.1, book: 1 }),
  /** folded around itself */
  curl: pose({ rot: [0.5, 0, 0], spine: [0.42, 0, 0], chest: [0.45, 0, 0], neck: [0.3, 0, 0], head: [0.35, 0, 0], L: hand([-0.5, 11.9, 1.7], [-0.75, -0.5, -0.1], [-0.1, -0.2, -0.95], soft, 0.15, [1, -0.8, 0.4]), R: hand([0.45, 12.2, 1.85], [0.75, -0.45, -0.15], [0.1, -0.2, -0.95], soft, 0.15, [-1, -0.8, 0.4]), legL: { at: [0.4, 1.9, -0.4], pole: [0.15, 0.6, 1], toe: 0.9 }, legR: { at: [-0.4, 2.3, -0.9], pole: [-0.15, 0.6, 1], toe: 0.9 }, eyeL: 0.12, eyeR: 0.12, worry: 0.8, mouth: -0.4, flow: [0, 0.4, -0.8], spread: 0.8, wave: 0.3, flare: 0.05, push: [0, -0.7, -0.5], pushAmt: 0.3, knees: 0.8, ripple: 0.25 }),
  tpose: pose({ L: hand([4.9, 13.28, 0.04], [1, 0, 0], [0, -1, 0], [0, 0, 0, 0, 0], 0, [0, 0, -1]), R: hand([-4.9, 13.28, 0.04], [-1, 0, 0], [0, -1, 0], [0, 0, 0, 0, 0], 0, [0, 0, -1]), eyeL: 1, eyeR: 1, worry: 0, mouth: 0, wave: 0, ripple: 0 }),
  /** rising: arms trailing, face lifted */
  rise: pose({ rot: [0.1, 0, 0], spine: [-0.1, 0, 0], chest: [-0.22, 0, 0], neck: [-0.2, 0, 0], head: [-0.42, 0, 0], L: hand([2.3, 9.4, -1.5], [0.3, -0.9, -0.3], [-0.6, 0, -0.7], open, 0.2), R: hand([-2.3, 9.4, -1.5], [-0.3, -0.9, -0.3], [0.6, 0, -0.7], open, 0.2), legL: { at: [0.3, 0.75, -0.3], pole: [0, 0, 1], toe: 1.0 }, legR: { at: [-0.3, 1.5, -0.9], pole: [0, 0, 1], toe: 1.0 }, flow: [0, -1, 0], spread: 0.12, wave: 0.12, flare: -0.1, push: [0, -1, 0], pushAmt: 0.7, ripple: 0.25, worry: 0.2, brow: 0.2 }),
  /** at rest: head bowed, hands folded */
  nap: pose({ rot: [0.04, 0, 0.02], chest: [0.10, 0, 0.02], neck: [0.16, 0, 0.03], head: [0.30, 0.06, 0.16], L: hand([0.42, 9.5, 2.15], [-0.80, -0.55, 0.12], [-0.15, -0.35, -0.92], soft, 0.12, [1, -0.5, -0.5]), R: hand([-0.46, 9.75, 2.0], [0.80, -0.55, 0.12], [0.15, -0.35, -0.92], soft, 0.12, [-1, -0.5, -0.5]), worry: 0, mouth: 0.35, eyeL: 0, eyeR: 0 }),
  /** both hands against a pane */
  press: pose({ head: [-0.04, 0, 0.03], chest: [-0.03, 0, 0], L: hand([2.35, 14.0, 2.35], [0.10, 0.99, 0.03], [0, 0.05, 1], [0.05, 0, 0, 0, 0.03], 0.6, [1, -0.8, -0.2]), R: hand([-2.35, 14.0, 2.35], [-0.10, 0.99, 0.03], [0, 0.05, 1], [0.05, 0, 0, 0, 0.03], 0.6, [-1, -0.8, -0.2]), worry: 0.4, mouth: 0 }),
  /** one hand held out low to the side, to be taken */
  beside: pose({ head: [0.02, 0.32, 0.06], chest: [0, 0.10, 0.02], R: hand([-4.0, 11.0, 0.6], [-0.86, -0.42, 0.18], [0.20, -0.85, 0.40], [0.2, 0.16, 0.24, 0.32, 0.38], 0.15, [-0.3, -0.7, -0.8]), worry: 0, mouth: 0.5 }),
  /** left palm laid on a sheet of glass in front */
  palm: pose({ head: [0.03, 0, 0.04], chest: [0.03, -0.08, 0], L: hand([1.25, 13.7, 2.95], [0.05, 0.99, 0.02], [0, 0, 1], [0.02, 0, 0, 0, 0.02], 0.55, [1, -0.9, -0.1]), worry: 0.35, mouth: 0 }),
} as const;

/** Poses on a timeline, eased from one to the next. */
export function act(keys: readonly (readonly [number, Pose])[], x: number): Pose {
  const n = keys.length; if (x <= keys[0]![0]) return keys[0]![1]; if (x >= keys[n - 1]![0]) return keys[n - 1]![1];
  let i = 0; while (x > keys[i + 1]![0]) i++; const a = keys[i]!, b = keys[i + 1]!; return blend(a[1], b[1], smooth(0, 1, (x - a[0]) / (b[0] - a[0])));
}

/** Breath, small sway and blinks on top of any pose; a pure function of time. */
export function alive(p: Pose, t: number, k = 1, seed = 0): Pose {
  const br = Math.sin(t * 1.55 + seed), sw = noise1(t * 0.45 + seed * 7) - 0.5, nod = noise1(t * 0.38 + 40 + seed * 5) - 0.5;
  const q: Pose = { ...p, chest: [p.chest[0] - 0.018 * br * k, p.chest[1] + 0.05 * sw * k, p.chest[2]], head: [p.head[0] + 0.05 * nod * k, p.head[1] + 0.09 * sw * k, p.head[2] + 0.03 * nod * k], L: { ...p.L, at: [p.L.at[0], p.L.at[1] + 0.05 * br * k, p.L.at[2]] }, R: { ...p.R, at: [p.R.at[0], p.R.at[1] + 0.05 * br * k, p.R.at[2]] } };
  const b = blink(t + seed * 3.1); q.eyeL = p.eyeL * b; q.eyeR = p.eyeR * b; return q;
}
/** 1 open, 0 closed; irregular, about every four seconds. */
export function blink(t: number): number { const P0 = 3.9, i = Math.floor(t / P0), x = t - i * P0 - 0.6 - 2.4 * noise1(i * 17.3 + 5); return x < 0 || x > 0.3 ? 1 : clamp(Math.abs(x - 0.12) / 0.13 - (x > 0.12 ? 0.25 : 0.05), 0, 1); }
/** Slow wander for weightless bodies: roll and pitch in radians. */
export const drift = (t: number, seed: number, k = 1): V3 => [k * 0.12 * Math.sin(t * 0.7 + seed), k * 0.2 * Math.sin(t * 0.43 + seed * 2), k * 0.1 * Math.sin(t * 0.57 + seed * 3)];
export { mix, smooth, TAU };

/** One stride of a run in place, u = 0…1; facing +z. */
export function run(u: number): Pose {
  const f = u * TAU, leg = (s: 1 | -1): { at: V3; pole: V3; toe: number } => { const a = f + (s > 0 ? 0 : Math.PI), c = Math.cos(a), k = Math.max(0, -Math.sin(a)), back = Math.max(0, -c); return { at: [0.3 * s, 1.05 + 3.4 * k * (0.45 + 0.75 * back) + 0.5 * back * (1 - k), 3.1 * c - 0.7 * k], pole: [0.05 * s, 0.2, 1], toe: 0.25 + 0.65 * back }; };
  const arm = (s: 1 | -1): HandPose => { const c = -Math.cos(f + (s > 0 ? 0 : Math.PI)); return hand([s * (2.0 - 0.5 * Math.max(0, c)), 10.6 + 1.7 * Math.max(0, c) - 0.5 * Math.max(0, -c), 0.5 + 2.7 * c], [-0.25 * s, 0.25 + 0.5 * c, 0.85], [-s, 0, 0.1], [0.55, 0.6, 0.65, 0.7, 0.72], 0.05, [s * 0.5, -0.4, -1]); };
  return pose({ pos: [0, 0.32 * Math.cos(2 * f + 0.5), 0], rot: [0.16, -0.10 * Math.cos(f), 0], spine: [0.05, 0, 0], chest: [0.05, 0.26 * Math.cos(f), 0], neck: [-0.05, 0, 0], head: [-0.1, -0.1 * Math.cos(f), 0], L: arm(1), R: arm(-1), legL: leg(1), legR: leg(-1), flow: [0, 0.05 + 0.12 * Math.sin(2 * f), -1], spread: 0.3, wave: 0.24, flare: -0.09, push: [0, -0.65, -0.75], pushAmt: 0.34, ripple: 0.05, knees: 0.5, worry: 0.2 });
}
/** One long step, seen from the side. */
export const striding = pose({ rot: [0.06, 0, 0], chest: [0.04, 0.08, 0], head: [0.02, 0, 0], legL: { at: [0.42, 1.05, 1.5], pole: [0.1, 0, 1], toe: -0.1 }, legR: { at: [-0.42, 1.3, -1.6], pole: [-0.1, 0, 1], toe: 0.6 }, L: { at: [2.5, 9.6, -0.9] }, R: { at: [-2.4, 9.7, 1.5] }, flow: [0, -0.62, -0.78], respond: 0.8, spread: 0.12, wave: 0.1, push: [0, -0.8, -0.6], pushAmt: 0.35 });
