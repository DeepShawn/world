import * as THREE from 'three';
import { type V3, clamp } from '../core/math';
import { BONES } from './toon';

/** Bone order used by the vertex shader. L is the character's own left (+x when facing +z). */
export const B = { hips: 0, spine: 1, chest: 2, neck: 3, head: 4, armL: 5, foreL: 6, handL: 7, armR: 8, foreR: 9, handR: 10, footL: 11, footR: 12, prop: 13 } as const;

/** Rest joints in model units (1 unit = 10 cm, feet at y = 0), measured from the turnaround sheet. */
export const J = {
  hips: [0, 10.7, 0.12] as V3, spine: [0, 11.1, 0.15] as V3, chest: [0, 12.1, 0.12] as V3, neck: [0, 13.75, 0.02] as V3, head: [0, 14.32, 0.06] as V3,
  shL: [1.02, 13.28, 0.04] as V3, elL: [1.92, 10.86, 0.02] as V3, wrL: [2.72, 8.92, 0.28] as V3,
  shR: [-1.02, 13.28, 0.04] as V3, elR: [-1.92, 10.86, 0.02] as V3, wrR: [-2.72, 8.92, 0.28] as V3,
  footL: [0.42, 1.0, -0.1] as V3, footR: [-0.42, 1.0, -0.1] as V3,
  /** eye line, centre of the head */ eyes: [0, 14.98, 0.05] as V3,
};

export type R3 = [number, number, number];
export interface HandPose { /** wrist target in chest space */ at: V3; /** where the fingers point */ dir: V3; /** palm normal */ palm: V3; /** elbow direction */ pole: V3; /** finger curls: thumb, index, middle, ring, little (0 straight, 1 fist) */ curl: [number, number, number, number, number]; /** fan of the fingers */ splay: number }

/** One complete state of the character. Plain numbers, so poses blend by interpolation. */
export interface Pose {
  /** hip position offset */ pos: V3; /** whole body: pitch, yaw, roll (radians) */ rot: R3;
  spine: R3; chest: R3; neck: R3; head: R3;
  L: HandPose; R: HandPose;
  eyeL: number; eyeR: number; gaze: [number, number];
  brow: number; worry: number; mouth: number; open: number; blush: number; tears: number; bloom: number; smile: number;
  /** wind direction * strength */ wind: V3; turb: number; swing: number;
  flare: number; lift: number; kneel: number; stepL: number; stepR: number;
  /** extra rotation of the free ends of hair and skirt: pitch, yaw, roll */ hair: R3; skirt: R3;
  footL: V3; footR: V3; toeL: number; toeR: number;
  /** book: 0 hidden, 1 in the right arm, 2 open in both hands */ book: number;
}

export const restHand = (side: 1 | -1): HandPose => ({ at: [2.72 * side, 8.92, 0.28], dir: [0.42 * side, -0.9, 0.12], palm: [-0.78 * side, -0.35, -0.2], pole: [0.5 * side, -0.1, -1], curl: [0.18, 0.12, 0.2, 0.28, 0.32], splay: 0.12 });

export const rest = (): Pose => ({
  pos: [0, 0, 0], rot: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0],
  L: restHand(1), R: restHand(-1),
  eyeL: 1, eyeR: 1, gaze: [0, 0], brow: 0, worry: 0.25, mouth: -0.12, open: 0, blush: 0, tears: 0, bloom: 0, smile: 0,
  wind: [0, 0, 0], turb: 0.35, swing: 0.5, flare: 0, lift: 0, kneel: 0, stepL: 0, stepR: 0, hair: [0, 0, 0], skirt: [0, 0, 0],
  footL: [0, 0, 0], footR: [0, 0, 0], toeL: 0, toeR: 0, book: 0,
});

type Deep<T> = { [K in keyof T]?: T[K] extends number ? number : T[K] extends readonly number[] ? T[K] : Deep<T[K]> };
/** A pose described by its differences from rest. */
export const pose = (d: Deep<Pose>): Pose => {
  const p = rest() as unknown as Record<string, unknown>;
  for (const [k, v] of Object.entries(d)) p[k] = v && typeof v === 'object' && !Array.isArray(v) ? { ...(p[k] as object), ...v } : v;
  return p as unknown as Pose;
};
/** Blend anything made of numbers. */
export const blend = <T>(a: T, b: T, t: number): T => {
  if (typeof a === 'number') return (a + ((b as unknown as number) - a) * t) as unknown as T;
  if (Array.isArray(a)) return a.map((x, i) => blend(x, (b as unknown as unknown[])[i], t)) as unknown as T;
  const o: Record<string, unknown> = {};
  for (const k of Object.keys(a as object)) o[k] = blend((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], t);
  return o as T;
};

const X = new THREE.Vector3(1, 0, 0);
const V = (a: V3): THREE.Vector3 => new THREE.Vector3(a[0], a[1], a[2]);
const euler = (r: R3): THREE.Quaternion => new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0], r[1], r[2], 'YXZ'));
const about = (pivot: V3, q: THREE.Quaternion, shift: V3 = [0, 0, 0]): THREE.Matrix4 =>
  new THREE.Matrix4().compose(V(pivot).add(V(shift)), q, new THREE.Vector3(1, 1, 1)).multiply(new THREE.Matrix4().makeTranslation(-pivot[0], -pivot[1], -pivot[2]));

/** Orthonormal frame with -y along `d` and +z close to `n`. */
const frame = (d: THREE.Vector3, n: THREE.Vector3): THREE.Matrix4 => {
  const y = d.clone().normalize().negate(), x = new THREE.Vector3().crossVectors(y, n);
  if (x.lengthSq() < 1e-6) x.crossVectors(y, X);
  x.normalize();
  return new THREE.Matrix4().makeBasis(x, y, new THREE.Vector3().crossVectors(x, y));
};

export interface Solved { bones: THREE.Matrix4[]; head: THREE.Matrix4; headRot: THREE.Quaternion; chestYaw: number; hipRot: THREE.Quaternion; hips: THREE.Matrix4; handL: THREE.Matrix4; handR: THREE.Matrix4 }

const restFrames = new Map<number, { up: THREE.Matrix4; fo: THREE.Matrix4; ha: THREE.Matrix4 }>();
const limb = (S: THREE.Vector3, E: THREE.Vector3, W: THREE.Vector3, h: HandPose): { up: THREE.Matrix4; fo: THREE.Matrix4; ha: THREE.Matrix4 } => {
  const n = new THREE.Vector3().crossVectors(E.clone().sub(S), W.clone().sub(E)); if (n.lengthSq() < 1e-5) n.set(1, 0, 0);
  const bend = n.normalize().clone().cross(E.clone().sub(S)).normalize().negate();
  return {
    up: frame(E.clone().sub(S), bend).setPosition(S), fo: frame(W.clone().sub(E), bend).setPosition(E),
    ha: frame(V(h.dir), V(h.palm)).setPosition(W),
  };
};

function arm(chest: THREE.Matrix4, side: 1 | -1, h: HandPose, out: THREE.Matrix4[], idx: [number, number, number]): THREE.Matrix4 {
  const s = side > 0 ? J.shL : J.shR, e = side > 0 ? J.elL : J.elR, w = side > 0 ? J.wrL : J.wrR;
  let r = restFrames.get(side);
  if (!r) { r = limb(V(s), V(e), V(w), restHand(side)); r.up.invert(); r.fo.invert(); r.ha.invert(); restFrames.set(side, r); }
  const L1 = V(e).distanceTo(V(s)), L2 = V(w).distanceTo(V(e)), S = V(s), T = V(h.at), d = T.clone().sub(S);
  const D = clamp(d.length(), 0.35, (L1 + L2) * 0.9985); d.normalize(); T.copy(S).addScaledVector(d, D);
  // two-bone reach: place the elbow on the side the pole points to
  const a = (L1 * L1 + D * D - L2 * L2) / (2 * D), hh = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  const p = V(h.pole); p.addScaledVector(d, -p.dot(d)); if (p.lengthSq() < 1e-6) p.set(side, 0, -1); p.normalize();
  const E = S.clone().addScaledVector(d, a).addScaledVector(p, hh), f = limb(S, E, T, h);
  out[idx[0]] = chest.clone().multiply(f.up).multiply(r.up); out[idx[1]] = chest.clone().multiply(f.fo).multiply(r.fo);
  const hand = chest.clone().multiply(f.ha); out[idx[2]] = hand.clone().multiply(r.ha);
  return hand;
}

export function solve(p: Pose): Solved {
  const m: THREE.Matrix4[] = Array.from({ length: BONES }, () => new THREE.Matrix4());
  const hipRot = euler(p.rot), hips = about(J.hips, hipRot, p.pos);
  const spine = hips.clone().multiply(about(J.spine, euler(p.spine))), chest = spine.clone().multiply(about(J.chest, euler(p.chest)));
  const neck = chest.clone().multiply(about(J.neck, euler(p.neck))), head = neck.clone().multiply(about(J.head, euler(p.head)));
  m[B.hips] = hips; m[B.spine] = spine; m[B.chest] = chest; m[B.neck] = neck; m[B.head] = head;
  const handL = arm(chest, 1, p.L, m, [B.armL, B.foreL, B.handL]), handR = arm(chest, -1, p.R, m, [B.armR, B.foreR, B.handR]);
  // feet stay under the hips, but keep their own offsets for steps
  const base = new THREE.Matrix4().makeTranslation(p.pos[0], p.pos[1], p.pos[2]).multiply(about(J.hips, hipRot));
  m[B.footL] = base.clone().multiply(about(J.footL, euler([p.toeL, 0.12, 0]), p.footL)); m[B.footR] = base.clone().multiply(about(J.footR, euler([p.toeR, -0.12, 0]), p.footR));
  const cr = new THREE.Quaternion().setFromRotationMatrix(chest), f = new THREE.Vector3(0, 0, 1).applyQuaternion(cr);
  return { bones: m, head, headRot: new THREE.Quaternion().setFromRotationMatrix(head), chestYaw: Math.atan2(f.x, f.z), hipRot, hips, handL, handR };
}

/** Follow-through: free ends look the pose up a little earlier in time, so motion trails off without any simulation state. */
export function trails(at: (t: number) => Pose, t: number, now: Solved, p: Pose): { hair: THREE.Matrix4[]; skirt: THREE.Matrix4[] } {
  const hair: THREE.Matrix4[] = [], skirt: THREE.Matrix4[] = [];
  const lagH = [0, 0.05, 0.13, 0.24, 0.38], lagS = [0, 0.04, 0.09, 0.16, 0.24], wH = [0, 0.3, 0.72, 0.95, 1], wS = [0, 0.18, 0.36, 0.5, 0.6];
  const headRest = J.head;
  for (let k = 0; k < 5; k++) {
    const s = k ? solve(at(t - lagH[k]!)) : now, pk = k ? at(t - lagH[k]!) : p;
    const g = euler([0, s.chestYaw, 0]).multiply(euler(pk.hair)), q = s.headRot.clone().slerp(g, wH[k]!);
    const at0 = V(headRest).applyMatrix4(s.head), nowAt = V(headRest).applyMatrix4(now.head); at0.lerp(nowAt, 1 - 0.55 * (k / 4));
    hair.push(new THREE.Matrix4().compose(at0, q, new THREE.Vector3(1, 1, 1)).multiply(new THREE.Matrix4().makeTranslation(-headRest[0], -headRest[1], -headRest[2])));
    const z = k ? solve(at(t - lagS[k]!)) : now, pz = k ? at(t - lagS[k]!) : p;
    const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(z.hipRot), up = euler([0, Math.atan2(fwd.x, fwd.z), 0]).multiply(euler(pz.skirt));
    const qs = z.hipRot.clone().slerp(up, wS[k]!), h0 = V(J.hips).applyMatrix4(z.hips), h1 = V(J.hips).applyMatrix4(now.hips); h0.lerp(h1, 1 - 0.5 * (k / 4));
    skirt.push(new THREE.Matrix4().compose(h0, qs, new THREE.Vector3(1, 1, 1)).multiply(new THREE.Matrix4().makeTranslation(-J.hips[0], -J.hips[1], -J.hips[2])));
  }
  return { hair, skirt };
}
