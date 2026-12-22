import * as THREE from 'three';
import { type Builder, DynKind, Mat, type Vtx } from '../gfx/build';
import { type V3, TAU, clamp, mix, rng, smooth } from '../core/math';
import { C } from './palette';
import { B } from './rig';
import { skirtHalf } from './shape';

const HEAD: [number, number, number] = [B.head, B.head, 1];
const tone = (c: number, k: number): number => { const f = (s: number): number => clamp(Math.round(((c >> s) & 255) * k), 0, 255) << s; return f(16) | f(8) | f(0); };

interface Lock { w: number; th: number; col: number; ph: number; amp?: number; segs?: number; sides?: number; out?: V3; blunt?: number; swing?: number; bias?: number; ink?: number }
/** One tapered lock along `pts` (root to tip). */
function lock(b: Builder, pts: V3[], o: Lock): void {
  const root = pts[0]!, up = o.out ?? [root[0], 0.15, root[2] + 0.05];
  b.tube(pts, o.segs ?? 20, o.sides ?? 5, (t) => { const k = Math.min(1, 0.45 + t * 5) * (1 - t ** (o.blunt ?? 2.4)) ** 0.85 + 0.004; return [o.w * k, o.th * k]; },
    { mat: Mat.Hair, col: o.col, bone: HEAD, root, ink: o.ink ?? 0.85, bias: o.bias ?? 0, pat: Math.floor(o.ph * 200) }, { up, ridge: 0.7, uvLen: 1, dyn: (t) => ({ kind: DynKind.Strand, s: t, ph: o.ph, amp: o.amp ?? 1, swing: o.swing ?? 0 }) });
}

export function buildHair(b: Builder): void {
  const R = rng(4021), col = (k = 1): number => tone(C.hair, k * (0.95 + 0.1 * R()));
  // scalp: a close shell, so the head is covered however the long hair moves
  b.grid(56, 26, (u, v) => {
    const a = (u - 0.5) * TAU, f = Math.abs(a) / Math.PI, low = mix(0.42, mix(-0.55, -1.0, smooth(0.6, 1, f)), smooth(0.13, 0.4, f)), y = mix(1.47, low, v ** 0.8), k = Math.sqrt(Math.max(0, 1 - (Math.min(y, 1.4699) / 1.47) ** 2));
    const seam = 0.035 * Math.exp(-((Math.abs(a) / 0.09) ** 2)) * (y > 0.7 ? 1 : 0);
    return { p: [0.86 * k * Math.sin(a), 15 + y - seam, -0.02 + (Math.cos(a) > 0 ? 0.98 : 1.03) * k * Math.cos(a)], uv: [u * 9, v] };
  }, { mat: Mat.Hair, col: tone(C.hair, 0.97), bone: HEAD, ink: 0.7, dyn: { kind: DynKind.Rigid, s: 0.05, ph: 0 } }, { wrapU: true });
  // crown: hair combed outward from the double parting
  for (let i = 0; i < 22; i++) {
    const s = i % 2 ? 1 : -1, f = (i >> 1) / 10, a = s * mix(1.05, 3.05, f), x = Math.sin(a), z = Math.cos(a);
    lock(b, [[0.0, 16.38, mix(0.1, -0.25, f)], [x * 0.42, 16.31, z * 0.46 - 0.04], [x * 0.74, 15.98, z * 0.82 - 0.04], [x * 0.9, 15.4, z * 1.0 - 0.04], [x * 0.94, 14.8 - 0.35 * f, z * 1.04 - 0.05]], { w: 0.23, th: 0.05, col: col(1.0), ph: R(), amp: 0.02, blunt: 5, out: [x, 0.8, z], segs: 18, ink: i < 16 ? 0.25 : 0 });
  }
  // fringe: a few broad tufts under a double-arched parting; the middle ones cross between the brows, the outer ones sweep over the temples
  const F: [number, number, number, number, number, number][] = [ // x at the parting, x at the brow, x at the tip, y of the tip, half width, layer
    [-0.02, -0.12, -0.2, 14.98, 0.155, 0], [0.04, 0.03, -0.07, 14.8, 0.12, 1], [0.03, 0.13, 0.13, 14.94, 0.15, 0], [-0.1, -0.27, -0.33, 15.14, 0.14, 0], [0.1, 0.29, 0.35, 15.16, 0.14, 0], [-0.03, 0.05, 0.06, 15.06, 0.09, 1],
    [-0.16, -0.45, -0.57, 15.0, 0.15, 1], [0.16, 0.47, 0.61, 15.02, 0.15, 1],
  ];
  F.forEach(([x0, x1, x2, y, w, l], i) => lock(b, [[x0, 16.36, 0.4], [mix(x0, x1, 0.5), 16.17, 0.8], [x1, 15.76, 1.02 + 0.02 * l], [mix(x1, x2, 0.6), mix(15.76, y, 0.55), 1.05 + 0.03 * l], [x2, y, 0.98 + 0.03 * l]], { w, th: 0.05, col: col(1.02 + 0.03 * l), ph: 0.1 + i * 0.11, amp: 0.05, swing: 1.6, out: [x1, 0.2, 1], segs: 22, blunt: 1.45, ink: 0.7 }));
  for (const s of [1, -1] as const) {
    // the two arches of the parting run on into sweeps that frame the face and turn in at the cheek
    lock(b, [[0.0, 16.36, 0.28], [0.2 * s, 16.34, 0.42], [0.46 * s, 16.12, 0.7], [0.66 * s, 15.7, 0.84], [0.75 * s, 15.15, 0.82], [0.7 * s, 14.68, 0.78], [0.55 * s, 14.3, 0.8]], { w: 0.17, th: 0.07, col: col(1.04), ph: 0.3 + 0.1 * s, amp: 0.09, swing: 1, out: [0.7 * s, 0.4, 0.8], blunt: 1.7, segs: 28 });
    lock(b, [[0.0, 16.37, 0.1], [0.32 * s, 16.3, 0.2], [0.64 * s, 15.96, 0.5], [0.84 * s, 15.4, 0.62], [0.9 * s, 14.8, 0.6], [0.82 * s, 14.2, 0.64], [0.68 * s, 13.8, 0.72]], { w: 0.2, th: 0.07, col: col(1.0), ph: 0.4 + 0.1 * s, amp: 0.16, swing: 0.6, out: [s, 0.3, 0.5], blunt: 1.8, segs: 28 });
    lock(b, [[0.0, 16.38, -0.08], [0.38 * s, 16.26, 0.0], [0.72 * s, 15.9, 0.28], [0.9 * s, 15.3, 0.42], [0.96 * s, 14.6, 0.44], [0.92 * s, 13.9, 0.54], [0.82 * s, 13.35, 0.68]], { w: 0.21, th: 0.07, col: col(0.98), ph: 0.5 + 0.1 * s, amp: 0.4, out: [s, 0.2, 0.3], blunt: 2, segs: 28 });
    // long front locks down to the corset
    for (let k = 0; k < 4; k++) {
      const o = k * 0.07, end = [10.7, 11.5, 12.2, 10.2][k]!;
      lock(b, [[0.5 * s, 16.1, 0.3 - o], [0.84 * s, 15.4, 0.42 - o], [(0.92 + o) * s, 14.5, 0.46 - o], [(0.9 + o) * s, 13.6, 0.68], [(0.98 + o * 1.5) * s, 12.5, 0.98], [(0.9 + o) * s, mix(12.5, end, 0.6), 1.02], [(0.74 + o * 2) * s, end, 0.94]], { w: 0.15 - k * 0.018, th: 0.07, col: col(1.02), ph: 0.2 + k * 0.17 + (s > 0 ? 0.4 : 0), amp: 0.9, out: [s, 0, 0.5], segs: 22 });
    }
  }
  // the long back hair: two spreading masses, outer locks light, inner ones deep; it always lies outside the skirt
  const clear = (x: number, y: number, o: number): number => { const a = skirtHalf(y) + 0.2; return Math.abs(x) < a ? Math.min(-0.35, mix(0.2, -0.25, (10.95 - y) / 9) - 0.76 * Math.sqrt(a * a - x * x)) - o : -0.35 - o; };
  const path = (s: number, a: number, h: number, xt: number, yt: number, o: number, curl: number): V3[] => {
    const x = Math.sin(a), z = Math.cos(a), g = Math.asin(Math.min(1, h / 1.46)), scalp = (e: number, l: number): V3 => [x * 0.86 * l * Math.cos(e), 15 + 1.46 * l * Math.sin(e), z * 1.03 * l * Math.cos(e) - 0.02], q = (f: number, y: number, dx = 0): V3 => { const X = xt * f + dx; return [X, y, Math.min(clear(X, y, o), -(0.95 + (13.4 - y) * 0.31) * (1 - 0.13 * Math.abs(X)) - o)]; };
    return [scalp(g, 1), scalp(g * 0.72, 1.05), scalp(g * 0.36, 1.08), [x * 0.97, 14.75, z * 1.1 - 0.04], [x * 0.96 + s * 0.05, 13.6, Math.min(z * 0.95 - 0.3, -0.45)], [mix(x, xt, 0.34), 12.0, -1.2 - o], q(0.7, 10.3), q(0.94, mix(10.3, yt, 0.45)), q(1.04, mix(10.3, yt, 0.75)), q(1, yt + 0.35, -s * curl * 0.12), q(1, yt - 0.12, -s * curl * 0.55), q(1, yt - 0.1, -s * curl * 1.05), q(1, yt + 0.3 * curl, -s * curl * 1.35)];
  };
  const back = (n: number, shade: number, w: number, reach: number, vary: number, seed: number, o: number): void => {
    const Q = rng(seed);
    for (let i = 0; i < n; i++) {
      const s = i % 2 ? 1 : -1, f = ((i >> 1) + 0.5) / (n / 2), a = s * mix(1.5, 3.02, f), out = Q() < 0.5 ? -1 : 1;
      lock(b, path(s, a, 0.2 + 1.2 * Q() ** 0.7, s * (0.55 + reach * (1 - f) ** 0.8 + 0.3 * Q()), mix(7.5, 7.1, f) + vary * (Q() - 0.5) * 3.6, o + 0.35 * Q(), out * (0.25 + 0.75 * Q())),
        { w: w * (0.8 + 0.5 * Q()), th: Math.min(0.08, w * 0.45), col: tone(C.hair, shade * (0.9 + 0.2 * Q())), ph: Q(), out: [Math.sin(a), 0.1, Math.cos(a)], segs: 26, sides: 4, blunt: 1.9 });
    }
  };
  back(34, 0.7, 0.26, 2.5, 0.35, 71, 0.05); back(84, 1.0, 0.17, 3.2, 0.55, 72, 0.18); back(56, 1.07, 0.1, 3.45, 0.8, 73, 0.3);
  // a few thin strands that escape in wide loops, and a haze of single hairs
  const S = rng(99);
  for (let i = 0; i < 16 + 190; i++) {
    const thin = i >= 16; b.tier = thin ? 1 : 0; const s = S() < 0.5 ? 1 : -1, f = S(), a = s * mix(1.35, 3.05, f), w = thin ? 0.009 + 0.007 * S() : 0.034, c = (S() < 0.6 ? 1 : -1) * (0.5 + 0.9 * S());
    lock(b, path(s, a, 0.2 + 1.2 * S(), s * (0.6 + 3.5 * (1 - f) ** 0.75), 7.1 + 1.5 * (S() - 0.5), 0.2 + 0.5 * S(), c), { w, th: w * 0.8, col: tone(C.hair, 0.9 + 0.35 * S()), ph: S(), out: [Math.sin(a), 0.1, Math.cos(a)], segs: thin ? 18 : 34, sides: 3, blunt: 6, ink: thin ? 0 : 0.7, swing: 0.25 });
  }
  b.tier = 0;
}

/** Flower, bow, veil and tassels on the character's left temple; one earring. */
export function buildOrnament(b: Builder): void {
  const bone = HEAD, at = (p: V3, ry: number, rx = 0, rz = 0): THREE.Matrix4 => new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1));
  b.flower(at([0.94, 15.74, 0.3], 0.78, -0.12), 0.34, { col: C.petal, core: C.core, bone });
  const black: Vtx = { mat: Mat.Cloth, col: C.black, back: C.blackShade, pat: 11, bone, ink: 0.8 }, root: V3 = [1.0, 15.42, 0.1];
  bow(b, at([1.05, 15.3, 0.16], 0.85), 0.5, black, bone, {}, 1.15);
  for (const [dx, L, w, c, ph] of [[-0.1, 1.15, 0.17, C.ivory, 0.2], [0.14, 0.95, 0.16, C.ivory, 0.6]] as const) // short veil
    b.strip(6, 12, (v) => [0.94 - dx * 0.4, 15.25 - v * L, dx + 0.08 + w * 0.6], (v) => [1.12 - dx * 0.4 + 0.12 * v, 15.25 - v * (L - 0.14), dx + 0.02 - w * 0.6], { mat: Mat.Cloth, col: c, back: C.ivoryShade, bone, root, ink: 0.7 }, { bulge: (u, v) => [0.05 * Math.sin(u * 9) * v, 0, 0], v: (_u, v) => ({ dyn: { kind: DynKind.Strand, s: v * 0.55, ph, amp: 0.6 } }) });
  for (const [z, L, ph] of [[-0.12, 1.25, 0.1], [0.12, 1.05, 0.7]] as const) {
    const top: V3 = [1.14 + 0.5 * Math.abs(z), 15.2, z + 0.12], dyn = (t: number) => ({ kind: DynKind.Strand, s: t * 0.6, ph, amp: 0.8 });
    b.chain([top, [1.15 + 0.5 * Math.abs(z), 15.2 - L * 0.55, z + 0.12]], 7, 0.022, { mat: Mat.Metal, col: C.gold, bone, root: top, ink: 0.4 }, (t) => dyn(t * 0.55)); b.tassel([1.15 + 0.5 * Math.abs(z), 15.2 - L * 0.55, z + 0.12], L * 0.5, 0.075, C.tassel, { bone, root: top }, (t) => dyn(0.55 + 0.45 * t));
  }
  const ear: V3 = [0.8, 14.72, 0.02], ed = (t: number) => ({ kind: DynKind.Strand, s: t * 0.4, ph: 0.3, amp: 0.7 });
  b.chain([ear, [0.81, 14.5, 0.02]], 4, 0.018, { mat: Mat.Metal, col: C.gold, bone, root: ear, ink: 0.4 }, ed); b.tassel([0.81, 14.5, 0.02], 0.3, 0.05, C.gold, { bone, root: ear }, (t) => ed(0.5 + 0.5 * t));
}

/** Two loops, a knot and (optionally) tails; faces +z before `m`. */
export function bow(b: Builder, m: THREE.Matrix4, r: number, v: Vtx, bone: [number, number, number], extra: Partial<Vtx> = {}, tails = 0.9): void {
  const keep = b.xf; b.xf = keep ? keep.clone().multiply(m) : m; const base: Vtx = { ...v, bone, ...extra };
  for (const s of [1, -1] as const) {
    for (const f of [1, -1] as const) b.grid(10, 7, (u, t) => { const x = u * r, w = r * (0.16 + 0.46 * Math.sin(Math.PI * Math.min(1, u * 0.72 + 0.04)) ** 0.9), y = (t - 0.5) * 2; return { p: [s * x, y * w + 0.08 * r * u - 0.05 * r * u * u, f * r * 0.24 * Math.sin(Math.PI * Math.min(1, u * 0.98)) * Math.sqrt(Math.max(0, 1 - y * y * 0.9)) + 0.03 * r * Math.cos(y * 5) * u], edge: Math.min((1 - Math.abs(y)) * w, 9) }; }, base, { flip: s * f < 0 });
    if (tails) b.grid(6, 9, (u, t) => { const w = r * (0.1 + 0.26 * t), x = (u - 0.5) * 2; return { p: [s * (r * 0.1 + t * r * 0.42) + x * w, -t * r * tails * (1.05 - 0.14 * s) - (t > 0.99 ? Math.abs(x) * r * 0.14 : 0), 0.05 * r + 0.05 * r * Math.sin(x * 3 + t * 5)], edge: Math.min((1 - Math.abs(x)) * w, (1 - t) * r) }; }, base);
  }
  b.ellipsoid([0, 0, r * 0.1], [r * 0.17, r * 0.19, r * 0.17], 10, 8, { ...base, pat: 0 }); b.xf = keep;
}
