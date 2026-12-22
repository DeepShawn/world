import * as THREE from 'three';
import { type Builder, Mat, type Vtx } from '../gfx/build';
import { type V3, TAU, mix, norm, smooth, spline } from '../core/math';
import { C } from './palette';
import { B, J } from './rig';

// Head profiles, y measured from the eye line, in model units. Taken from the front and side views.
const W = spline([[-0.757, 0.02], [-0.738, 0.1], [-0.665, 0.235], [-0.55, 0.37], [-0.42, 0.475], [-0.24, 0.56], [0, 0.625], [0.3, 0.695], [0.6, 0.745], [0.85, 0.73], [1.05, 0.64], [1.2, 0.5], [1.3, 0.33], [1.36, 0.02]]);
const F = spline([[-0.757, 0.7], [-0.72, 0.775], [-0.64, 0.812], [-0.55, 0.818], [-0.46, 0.86], [-0.38, 0.862], [-0.27, 0.885], [-0.1, 0.872], [0, 0.868], [0.15, 0.89], [0.35, 0.915], [0.6, 0.87], [0.85, 0.73], [1.05, 0.53], [1.2, 0.33], [1.3, 0.13], [1.36, -0.08]]);
const K = spline([[-0.757, 0.64], [-0.72, 0.55], [-0.64, 0.36], [-0.55, 0.16], [-0.42, -0.05], [-0.24, -0.38], [0, -0.7], [0.3, -0.92], [0.6, -0.96], [0.85, -0.87], [1.05, -0.7], [1.2, -0.5], [1.3, -0.32], [1.36, -0.12]]);
const Z0 = spline([[-0.757, 0.67], [-0.72, 0.665], [-0.64, 0.57], [-0.55, 0.45], [-0.42, 0.31], [-0.24, 0.17], [0, 0.06], [0.3, 0], [1.36, -0.1]]);

/** Depth of the face surface at head-local (x, y). */
export const faceZ = (x: number, y: number): number => {
  const w = W(y), z0 = Z0(y), n = mix(2.05, 2.5, smooth(-0.65, -0.2, y));
  const k = Math.max(0, 1 - Math.min(1, Math.abs(x) / w) ** n) ** (1 / n);
  let z = z0 + (F(y) - z0) * k;
  z += 0.175 * Math.exp(-(((y + 0.245) / (y > -0.245 ? 0.115 : 0.05)) ** 2)) * Math.exp(-((x / 0.07) ** 2)); // nose
  z += 0.05 * Math.exp(-(((y + 0.03) / 0.16) ** 2)) * Math.exp(-((x / 0.07) ** 2));
  z += 0.018 * Math.exp(-(((y + 0.47) / 0.05) ** 2)) * Math.exp(-((x / 0.11) ** 2));                             // lips
  z -= 0.03 * Math.exp(-(((Math.abs(x) - 0.34) / 0.17) ** 2) - ((y / 0.11) ** 2));                                // eye sockets
  return z;
};

export function buildHead(b: Builder): void {
  const keep = b.xf, eyes = new THREE.Matrix4().makeTranslation(...J.eyes); b.xf = eyes;
  const face: Vtx = { mat: Mat.Face, col: C.skin, bone: [B.head, B.head, 1], ink: 1 };
  const NV = 84;
  const yOf = (v: number): number => { // denser rows where the features are
    const t = v < 0.5 ? mix(-0.757, -0.1, (v / 0.5) ** 1.12) : mix(-0.1, 1.36, ((v - 0.5) / 0.5) ** 1.25); return t;
  };
  const soft = (x: number, y: number, z: number): V3 => norm([x * 1.25, (y - 0.1) * 0.55, z * 1.15]);
  b.grid(72, NV, (u, v) => {
    const y = yOf(1 - v), a = (u - 0.5) * Math.PI, w = W(y);
    const x = w * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.92, z = Math.abs(u - 0.5) > 0.4999 ? Z0(y) : faceZ(x, y);
    const shade = y < -0.7 ? -0.1 : 0;
    return { p: [x, y, z], n: soft(x, y, z), uv: [x, y], v: { bias: shade + 0.22 } };
  }, face);
  // back of the skull and underside of the jaw (skin, almost always hidden)
  b.grid(24, 30, (u, v) => {
    const y = yOf(1 - v), a = Math.PI * (0.5 + u), w = W(y), z0 = Z0(y);
    return { p: [w * Math.sin(a), y, z0 + (z0 - K(y)) * Math.cos(a)] };
  }, { ...face, mat: Mat.Skin, bias: -0.35 });
  // ears
  for (const s of [1, -1] as const) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(0.665 * s, -0.115, -0.02), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.62 * s, -0.16 * s)), new THREE.Vector3(1, 1, 1));
    b.xf = eyes.clone().multiply(m);
    b.grid(16, 8, (u, v) => {
      const a = u * TAU, r = v; const ex = 0.135 * (1 + 0.18 * Math.sin(a)), ey = 0.2 * (a < Math.PI ? 1 : 1);
      const x = Math.cos(a) * ex * r * s, y = Math.sin(a) * ey * r * (Math.sin(a) < 0 ? 1.05 : 0.95);
      return { p: [x + 0.09 * s, y, 0.05 - 0.07 * r * r + (r > 0.75 ? 0.02 : 0)] };
    }, { mat: Mat.Skin, col: C.skin, bone: [B.head, B.head, 1], ink: 0.8, bias: 0.05 }, { flip: s > 0, wrapU: true });
    const ln: Vtx = { mat: Mat.Skin, col: 0xc99a98, bone: [B.head, B.head, 1], ink: 0.25, bias: 0.4 };
    b.tube([[0.03 * s, 0.09, 0.055], [0.1 * s, 0.135, 0.05], [0.175 * s, 0.07, 0.035], [0.16 * s, -0.04, 0.04], [0.1 * s, -0.09, 0.05]], 14, 4, () => [0.008, 0.008], ln);
    b.tube([[0.07 * s, 0.07, 0.06], [0.12 * s, 0.03, 0.055], [0.09 * s, -0.04, 0.06], [0.05 * s, -0.045, 0.062]], 10, 4, () => [0.007, 0.007], ln);
    b.xf = eyes;
  }
  b.xf = keep;
  // neck
  const nk: Vtx = { mat: Mat.Skin, col: C.skin, ink: 0.9, bias: -0.18 };
  b.grid(24, 10, (u, v) => {
    const y = mix(14.72, 13.55, v), a = u * TAU, r = mix(0.255, 0.3, smooth(0.5, 1, v)) + 0.03 * smooth(0.25, 0, v);
    return { p: [Math.sin(a) * r, y, 0.13 - 0.1 * v + Math.cos(a) * r * 0.94], v: { bone: [B.neck, B.head, smooth(0.05, 0.45, v)] as [number, number, number], bias: -0.62 + 0.3 * v } };
  }, nk, { wrapU: true });
}
