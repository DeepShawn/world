import * as THREE from 'three';
import { type Builder, DynKind, Mat, type Vtx } from '../gfx/build';
import { type V3, TAU, mix, spline } from '../core/math';
import { C } from './palette';
import { B, J } from './rig';

const wide = spline([[0.25, 0.17], [0, 0.185], [-0.2, 0.235], [-0.5, 0.325], [-0.78, 0.35], [-0.9, 0.33], [-0.97, 0.2]]), thick = spline([[0.25, 0.14], [0, 0.135], [-0.3, 0.14], [-0.7, 0.115], [-0.9, 0.085], [-0.97, 0.04]]);
/** Finger roots in hand space for the left hand: x toward the thumb, -y toward the tips, +z out of the palm. */
export const KNUCKLE: V3[] = [[0.2, -0.26, 0.05], [0.245, -0.84, 0], [0.085, -0.9, 0], [-0.08, -0.87, 0], [-0.24, -0.78, 0]];
const LEN = [0.72, 0.78, 0.87, 0.8, 0.62], RADIUS = [0.092, 0.075, 0.078, 0.073, 0.062];

/** Fingers and palm live in hand space; the shader places them with the wrist matrix and curls them joint by joint. */
export function buildHands(b: Builder): void {
  for (const hand of [0, 1] as const) {
    const sd = hand ? -1 : 1, skin: Vtx = { mat: Mat.Skin, col: C.skin, ink: 0.62, bias: 0.12 };
    const pin = (fi: number): Partial<Vtx> => ({ bone: [hand, fi, 0] });
    b.grid(20, 16, (u, v) => {
      const y = mix(0.25, -0.97, v), a = u * TAU, w = wide(y), h = thick(y), c = Math.cos(a), s = Math.sin(a), x = Math.sign(s) * Math.abs(s) ** 0.8 * w * sd;
      const mound = 0.075 * Math.exp(-(((s * w - 0.17) / 0.12) ** 2) - ((y + 0.38) / 0.22) ** 2) * Math.max(0, c), hollow = 0.035 * Math.exp(-((s * w) ** 2) / 0.02 - ((y + 0.55) / 0.2) ** 2) * Math.max(0, c);
      return { p: [x, y, Math.sign(c) * Math.abs(c) ** 0.85 * h + mound - hollow] };
    }, { ...skin, ...pin(2), root: [0, 0, 0], dyn: { kind: DynKind.Finger, s: -1, ph: 0, swing: 0 } }, { wrapU: true, flip: sd < 0 });
    for (let f = 0; f < 5; f++) {
      const k = KNUCKLE[f]!, root: V3 = [k[0] * sd, k[1], k[2]], L = LEN[f]!, r = RADIUS[f]!, d: V3 = f ? [0, -1, 0] : new THREE.Vector3(0.6 * sd, -0.74, 0.28).normalize().toArray() as V3;
      const P = (t: number): V3 => [root[0] + d[0] * L * t, root[1] + d[1] * L * t, root[2] + d[2] * L * t];
      b.tube([P(-0.14), P(0.25), P(0.6), P(1)], 20, 10, (t) => { const tt = -0.14 + 1.14 * t, tip = tt > 0.84 ? Math.sqrt(Math.max(0, 1 - ((tt - 0.84) / 0.165) ** 2)) : 1, kn = 1 + 0.05 * Math.exp(-(((tt - 0.46) / 0.07) ** 2)) + 0.04 * Math.exp(-(((tt - 0.74) / 0.06) ** 2)); const q = r * mix(1, 0.7, Math.max(0, tt)) * kn * tip + 0.001; return [q, q * 0.94]; },
        { ...skin, ...pin(f), root }, { up: [0, 0, 1], dyn: (t) => ({ kind: DynKind.Finger, s: -0.14 + 1.14 * t, ph: 0, amp: 1, swing: L }) });
    }
  }
}

/** Legs in ivory tights and laced heeled boots (the sheet hides the legs; this is the addition). */
export function buildLegs(b: Builder): void {
  for (const s of [1, -1] as const) {
    const h = s > 0 ? J.hipL : J.hipR, k = s > 0 ? J.knL : J.knR, f = s > 0 ? J.footL : J.footR, th = s > 0 ? B.thighL : B.thighR, sh = s > 0 ? B.shinL : B.shinR, ft = s > 0 ? B.footL : B.footR;
    const legR = spline([[0, 0.62], [0.15, 0.6], [0.4, 0.46], [0.5, 0.36], [0.56, 0.36], [0.68, 0.38], [0.85, 0.27], [1, 0.21]]);
    b.grid(16, 28, (u, v) => { const a = u * TAU, up = v < 0.5, q = up ? v * 2 : v * 2 - 1, A = up ? h : k, D = up ? k : f, r = legR(v), y = mix(A[1], D[1], q); return { p: [mix(A[0], D[0], q) + Math.sin(a) * r, y, mix(A[2], D[2], q) + Math.cos(a) * r - (v > 0.5 && v < 0.85 ? 0.05 * Math.sin(((v - 0.5) / 0.35) * Math.PI) : 0)], v: { bone: v < 0.44 ? [th, th, 1] : v > 0.56 ? [sh, sh, 1] : [th, sh, (0.56 - v) / 0.12] } }; }, { mat: Mat.Cloth, col: C.ivory, back: C.ivoryShade, ink: 0.8 }, { wrapU: true });
    const boot: Vtx = { mat: Mat.Cloth, col: C.boot, back: C.ivoryShade, bias: 0.3, bone: [ft, ft, 1], ink: 0.9 }, X = f[0];
    // shaft
    b.grid(18, 14, (u, v) => { const a = u * TAU, y = mix(3.3, 0.55, v), r = mix(0.36, 0.25, smoothstep(v * 1.15)), z = -0.12 + (v > 0.75 ? 0.05 * (v - 0.75) * 4 : 0); return { p: [X + Math.sin(a) * r * 0.92, y, z + Math.cos(a) * r * 1.05], v: { bone: v > 0.8 ? [ft, ft, 1] : [sh, ft, 1 - 0.6 * Math.max(0, v - 0.5)] } }; }, { ...boot, bone: [sh, sh, 1] }, { wrapU: true });
    // foot: toe forward, arched over the heel
    b.grid(18, 20, (u, v) => { const a = u * TAU, z = mix(-0.4, 0.92, v), arch = mix(0.5, 0.16, smoothstep(Math.min(1, v * 1.5))), top = mix(0.78, 0.26, smoothstep(v * 1.05)), w = 0.27 * Math.sin(Math.PI * Math.min(0.985, 0.2 + v * 0.8)) ** 0.5, c = Math.cos(a), sn = Math.sin(a); return { p: [X + sn * w, c > 0 ? mix(arch, top, c) : arch + 0.06 * c, z] }; }, boot, { wrapU: true, flip: true });
    b.grid(18, 3, (u, v) => { const a = u * TAU, z = 0.36 + Math.cos(a) * 0.56, w = 0.26 * Math.sqrt(Math.max(0, 1 - Math.cos(a) ** 2 * 0.9)); return { p: [X + Math.sin(a) * w * 1.04, mix(0.17, 0.05, v), z] }; }, { ...boot, col: C.sole }, { wrapU: true });
    b.grid(10, 5, (u, v) => { const a = u * TAU, r = mix(0.19, 0.13, v); return { p: [X + Math.sin(a) * r, mix(0.52, 0.02, v), -0.32 + Math.cos(a) * r * 0.9 - 0.03 * v] }; }, { ...boot, col: C.sole }, { wrapU: true });
    const lace: Vtx = { mat: Mat.Cloth, col: C.lace, bone: [sh, ft, 0.8], ink: 0.3 };
    for (let i = 0; i < 9; i++) { const y = 0.95 + i * 0.22, z = 0.2 + 0.012 * i, w = 0.1 + 0.004 * i; for (const q of [1, -1]) b.tube([[X - w * q, y, z], [X, y + 0.11, z + 0.045], [X + w * q, y + 0.22, z + 0.012]], 6, 4, () => [0.016, 0.016], lace); }
  }
}
const smoothstep = (t: number): number => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
