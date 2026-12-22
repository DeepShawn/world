import * as THREE from 'three';
import { type V3, clamp } from '../core/math';
import { BONES } from './shader';

/** Bone order used by the vertex shader. L is the character's own left (+x when facing +z). */
export const B = { hips: 0, spine: 1, chest: 2, neck: 3, head: 4, armL: 5, foreL: 6, handL: 7, armR: 8, foreR: 9, handR: 10, footL: 11, footR: 12, prop: 13, thighL: 14, shinL: 15, thighR: 16, shinR: 17 } as const;

/** Rest joints in model units (1 unit = 10 cm, feet at y = 0), measured from the turnaround sheet. */
export const J = {
  hips: [0, 10.7, 0.12] as V3, spine: [0, 11.1, 0.15] as V3, chest: [0, 12.1, 0.12] as V3, neck: [0, 13.75, 0.02] as V3, head: [0, 14.32, 0.06] as V3,
  shL: [1.02, 13.28, 0.04] as V3, elL: [1.92, 10.86, 0.02] as V3, wrL: [2.72, 8.92, 0.28] as V3,
  shR: [-1.02, 13.28, 0.04] as V3, elR: [-1.92, 10.86, 0.02] as V3, wrR: [-2.72, 8.92, 0.28] as V3,
  footL: [0.42, 1.0, -0.1] as V3, footR: [-0.42, 1.0, -0.1] as V3,
  hipL: [0.42, 10.1, 0] as V3, knL: [0.44, 5.7, 0.12] as V3, hipR: [-0.42, 10.1, 0] as V3, knR: [-0.44, 5.7, 0.12] as V3,
  /** eye line, centre of the head */ eyes: [0, 14.98, 0.05] as V3,
};

export type R3 = [number, number, number];
export interface HandPose { /** wrist target in chest space */ at: V3; /** where the fingers point */ dir: V3; /** palm normal */ palm: V3; /** elbow direction */ pole: V3; /** finger curls: thumb, index, middle, ring, little (0 straight, 1 fist) */ curl: [number, number, number, number, number]; /** fan of the fingers */ splay: number }

export interface LegPose { /** ankle, relative to the resting body */ at: V3; /** knee direction */ pole: V3; /** foot pitch, positive points the toes down */ toe: number }
/** One complete state of the character. Plain numbers, so poses blend by interpolation. */
export interface Pose {
  /** hip position offset */ pos: V3; /** whole body: pitch, yaw, roll (radians) */ rot: R3;
  spine: R3; chest: R3; neck: R3; head: R3;
  L: HandPose; R: HandPose; legL: LegPose; legR: LegPose;
  eyeL: number; eyeR: number; gaze: [number, number];
  brow: number; worry: number; mouth: number; open: number; blush: number; tears: number; bloom: number; smile: number;
  /** direction loose hair and ribbons stream to, in the space the figure stands in */ flow: V3;
  /** how fully they follow it */ respond: number; spread: number; wave: number;
  /** skirt opening angle, sideways push and its strength, ripple height, knee pressure */ flare: number; push: V3; pushAmt: number; ripple: number; knees: number;
  /** book: 0 hidden, 1 open between the hands, 2 closed in the left arm */ book: number;
}

export const restHand = (side: 1 | -1): HandPose => ({ at: [2.72 * side, 8.92, 0.28], dir: [0.42 * side, -0.9, 0.12], palm: [-0.78 * side, -0.35, -0.2], pole: [0.5 * side, -0.1, -1], curl: [0.18, 0.12, 0.2, 0.28, 0.32], splay: 0.12 });

export const restLeg = (side: 1 | -1): LegPose => ({ at: [0.42 * side, 1.0, -0.1], pole: [0.1 * side, 0, 1], toe: 0 });
export const rest = (): Pose => ({
  pos: [0, 0, 0], rot: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0],
  L: restHand(1), R: restHand(-1), legL: restLeg(1), legR: restLeg(-1),
  eyeL: 1, eyeR: 1, gaze: [0, 0], brow: 0, worry: 0.25, mouth: -0.12, open: 0, blush: 0, tears: 0, bloom: 0, smile: 0,
  flow: [0, -1, 0], respond: 1, spread: 0, wave: 0.05, flare: 0, push: [0, -1, 0], pushAmt: 0.6, ripple: 0.05, knees: 0, book: 0,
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

export interface Solved { bones: THREE.Matrix4[]; prop: THREE.Matrix4; head: THREE.Matrix4; handL: THREE.Matrix4; handR: THREE.Matrix4 }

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
  leg(hips, 1, p.legL, m, [B.thighL, B.shinL, B.footL]); leg(hips, -1, p.legR, m, [B.thighR, B.shinR, B.footR]);
  // the open book rests on both palms; the closed one lies against the left forearm
  const prop = new THREE.Matrix4();
  if (p.book > 0.5 && p.book < 1.5) { const a = V(p.L.at), b = V(p.R.at), c = a.clone().add(b).multiplyScalar(0.5), up = V(p.L.palm).add(V(p.R.palm)).normalize(), x = a.clone().sub(b).normalize(), y = new THREE.Vector3().crossVectors(up, x).normalize(); prop.copy(chest).multiply(new THREE.Matrix4().makeBasis(x, y, new THREE.Vector3().crossVectors(x, y)).setPosition(c.addScaledVector(up, 0.14).addScaledVector(y, 0.55))); }
  else if (p.book > 1.5) prop.copy(handL).multiply(new THREE.Matrix4().makeTranslation(0.1, -0.55, 0.32));
  m[B.prop] = prop; return { bones: m, prop, head, handL, handR };
}

function leg(hips: THREE.Matrix4, side: 1 | -1, h: LegPose, out: THREE.Matrix4[], idx: [number, number, number]): void {
  const s = side > 0 ? J.hipL : J.hipR, k = side > 0 ? J.knL : J.knR, w = side > 0 ? J.footL : J.footR, up = V([0, 0, 1]);
  const f = (a: THREE.Vector3, b: THREE.Vector3, n: THREE.Vector3): THREE.Matrix4 => frame(b.clone().sub(a), n).setPosition(a);
  const S = V(s), T = V(h.at), L1 = V(k).distanceTo(S), L2 = V(w).distanceTo(V(k)), d = T.clone().sub(S), D = clamp(d.length(), 0.6, (L1 + L2) * 0.9995); d.normalize(); T.copy(S).addScaledVector(d, D);
  const a = (L1 * L1 + D * D - L2 * L2) / (2 * D), hh = Math.sqrt(Math.max(0, L1 * L1 - a * a)), p = V(h.pole); p.addScaledVector(d, -p.dot(d)); if (p.lengthSq() < 1e-6) p.set(0, 0, 1); p.normalize();
  const K = S.clone().addScaledVector(d, a).addScaledVector(p, hh);
  const n = hh > 0.05 ? p : up, thigh = f(S, K, n), shin = f(K, T, n), foot = shin.clone().setPosition(T).multiply(new THREE.Matrix4().makeRotationX(h.toe));
  out[idx[0]] = hips.clone().multiply(thigh).multiply(f(S, V(k), up).invert()); out[idx[1]] = hips.clone().multiply(shin).multiply(f(V(k), V(w), up).invert());
  out[idx[2]] = hips.clone().multiply(foot).multiply(f(V(k), V(w), up).setPosition(V(w)).invert());
}

/** Follow-through without simulation: the free ends of hair look the pose up a little earlier in time. */
export const LAG = [0, 0.07, 0.16, 0.28, 0.42];
export function flows(at: (t: number) => Pose, t: number, now: Pose): THREE.Vector4[] {
  return LAG.map((l) => { const p = l ? at(t - l) : now, f = V(p.flow).normalize(); return new THREE.Vector4(f.x, f.y, f.z, clamp(p.rot[1] - now.rot[1], -2.4, 2.4)); });
}
