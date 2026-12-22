import * as THREE from 'three';
import { type Builder, type Dyn, DynKind, Mat, type Vtx } from '../gfx/build';
import { type V3, TAU, clamp, crom, cross, mad, mix, norm, smooth, spline, sub } from '../core/math';
import { bow } from './hair';
import { C } from './palette';
import { B, J } from './rig';
import { skirtHalf } from './shape';

const D2R = Math.PI / 180, WAIST = 10.95;
const half = skirtHalf;
/** A point on the skirt: angle from the front toward the character's left, height, distance above the surface. */
const onSkirt = (th: number, y: number, off = 0): V3 => { const a = half(y) + off; return [a * Math.sin(th), y, mix(0.2, -0.25, clamp((WAIST - y) / 9)) + a * 0.76 * Math.cos(th)]; };
const rootOf = (th: number, off = 0): V3 => onSkirt(th, WAIST, off);
const sOf = (y: number): number => clamp((WAIST - y) / 9.2);
const sk = (y: number, ph = 0, amp = 1, swing = 0): Dyn => ({ kind: DynKind.Skirt, s: sOf(y), ph, amp, swing });

/** Cloth hanging from the waist between two borders. */
function panel(b: Builder, nu: number, nv: number, th: (u: number, v: number) => number, y: (u: number, v: number) => number, off: (u: number, v: number, t: number, yy: number) => number, base: Vtx, o: { uv?: (u: number, v: number, t: number, yy: number) => [number, number]; edge?: (u: number, v: number, t: number, yy: number) => number; ph?: number; amp?: number } = {}): void {
  b.grid(nu, nv, (u, v) => { const t = th(u, v), yy = y(u, v), f = off(u, v, t, yy); return { p: onSkirt(t, yy, f), uv: o.uv?.(u, v, t, yy), edge: o.edge?.(u, v, t, yy), v: { root: rootOf(t, Math.min(f, 0.12)), dyn: sk(yy, o.ph ?? 0, o.amp ?? 1) } }; }, base);
}

export function buildSkirt(b: Builder): void {
  const ivory: Vtx = { mat: Mat.Cloth, col: C.ivory, back: C.ivoryShade };
  // pleated white skirt with the vine hem, flounce under it
  const N = 44, saw = (k: number): number => { const f = k - Math.floor(k); return Math.abs(f - 0.5) * 2; };
  panel(b, N * 6, 26, (u) => u * TAU, (_u, v) => mix(WAIST, 2.35, v ** 0.92), (u, v, _t, y) => -0.05 - (0.02 + 0.17 * sOf(y)) * (1 - saw(u * N)) + 0.03 * v * Math.sin(u * TAU * 7), { ...ivory, back: 0xc9aea6, pat: 1 }, { uv: (u, _v, _t, y) => [u * 24, y - 2.35], edge: (u) => u * N });
  panel(b, 52 * 5, 7, (u) => u * TAU, (u, v) => mix(2.95, 1.75 + 0.05 * Math.cos(u * TAU * 52), v), (u, v) => -0.12 + 0.17 * v * Math.cos(u * TAU * 52) + 0.05 * v, { ...ivory, pat: 14 }, { uv: (u) => [u * 52, 0] });
  // petticoat: ruffles close the bell from below, only the boots pass through
  for (const [y0, lift] of [[2.05, 0], [2.5, 0.2]] as const) b.grid(44 * 4, 10, (u, v) => { const t = u * TAU, r = mix(1, 0.2, v), p = onSkirt(t, y0, -0.2), w = 0.1 * Math.cos(u * TAU * 44) * (1 - v * 0.6); return { p: [p[0] * r, y0 + lift + 0.5 * v + w + 0.12 * Math.sin(v * 16), (p[2] + 0.25) * r - 0.1], uv: [u * 44, 0], v: { root: rootOf(t, -0.05), dyn: sk(y0, 0, (1 - v) ** 0.8) } }; }, { ...ivory, col: 0xd9c4bb, back: 0xd9c4bb, pat: 14, ink: 0.5, bias: -0.25 }, { wrapU: true });
  // dark side panels, gold trimmed
  for (const [a, z] of [[-108, -27], [42, 108]] as const) {
    const w = (z - a) * D2R, bot = (u: number): number => 2.72 + 0.1 * Math.sin(u * 9);
    panel(b, 40, 22, (u) => mix(a, z, u) * D2R, (u, v) => mix(9.6, bot(u), v), (u, v) => 0.1 + 0.09 * v * Math.sin(u * w * 9 + 1), { mat: Mat.Cloth, col: C.black, back: C.blackShade, pat: 2 }, { edge: (u, _v, _t, y) => Math.min(Math.min(u, 1 - u) * w * half(y) * 0.88, y - bot(u)), ph: 0.3 });
    const c = mix(a, z, a < 0 ? 0.62 : 0.4) * D2R, y = 4.05, p = onSkirt(c, y, 0.24), m = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.42, c, 0, 'YXZ')), new THREE.Vector3(1, 1, 0.12));
    b.flower(m, 0.5, { col: C.petal, core: C.petal, petals: 12, bone: [0, 0, 1], dyn: sk(y, 0.3), root: rootOf(c, 0.12), ink: 0.2 });
  }
  // vermilion panel in front
  { const bot = (u: number): number => mix(2.2, 3.45, u) + 0.05 * Math.sin(u * 12); panel(b, 22, 24, (u) => mix(20, 47, u) * D2R, (u, v) => mix(10.2, bot(u), v), (u, v) => 0.17 + 0.06 * v * Math.sin(u * 9 + 0.5), { mat: Mat.Cloth, col: C.orange, back: C.orangeShade, pat: 3 }, { edge: (u, _v, _t, y) => Math.min(Math.min(u, 1 - u) * 0.47 * half(y) * 0.88, (y - bot(u)) * 0.9), ph: 0.6 }); }
  // ivory overskirt, open in front, lined with vermilion; its hem falls in steps toward the back
  const hem = spline([[26, 8.6], [38, 8.1], [45, 7.7], [51, 6.9], [57, 5.9], [65, 5.15], [78, 4.75], [88, 4.4], [100, 3.75], [122, 3.35], [132, 2.95], [155, 2.65], [180, 2.5]]);
  for (const s of [1, -1] as const) {
    const TH = (u: number, v: number): number => mix(mix(24, 47, v ** 0.8), 180, u), low = (u: number): number => hem(mix(47, 180, u)) + 0.1 * Math.sin(u * 23);
    const fold = (q: number, v: number, t: number): number => 0.2 + v * (0.1 * Math.sin(t * 13 + 0.6) + 0.07 * Math.sin(t * 23) + 0.2 * smooth(0.25, 0, q));
    const arc: number[] = [0]; for (let i = 1; i <= 90; i++) { const p = onSkirt(TH((i - 1) / 90, 1) * D2R, low((i - 1) / 90)), q = onSkirt(TH(i / 90, 1) * D2R, low(i / 90)); arc.push(arc[i - 1]! + Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])); }
    panel(b, 90, 30, (u, v) => s * TH(s > 0 ? u : 1 - u, v) * D2R, (u, v) => mix(WAIST, low(s > 0 ? u : 1 - u), v), (u, v, t) => fold(s > 0 ? u : 1 - u, v, t),
      { mat: Mat.Cloth, col: C.ivory, back: C.orange, pat: 12 }, { uv: (u, _v, _t, y) => { const q = s > 0 ? u : 1 - u; return [arc[Math.round(q * 90)]!, Math.min((y - low(q)) * 0.94, q * 9 + 0.0 + (y - low(q)) * 0.02 + 0.0)]; }, ph: s > 0 ? 0.15 : 0.75 });
    { const deg = (q: number): number => mix(47, 150, q), l = (q: number): number => hem(deg(q)), drop = (q: number): number => 0.34 * Math.sin(Math.PI * q) ** 0.5 * (0.75 + 0.25 * Math.sin(q * 25)); // lining that shows under the stepped hem
      panel(b, 60, 10, (u) => s * deg(s > 0 ? u : 1 - u) * D2R, (u, v) => { const q = s > 0 ? u : 1 - u; return mix(l(q) + 1.4, l(q) - drop(q), v); }, (u, _v, t, y) => { const q = s > 0 ? u : 1 - u; return fold((deg(q) - 47) / 133, clamp((WAIST - y) / (WAIST - l(q))), t) - 0.07; }, { mat: Mat.Cloth, col: C.orange, back: C.orangeShade, bias: -0.2 }, { ph: s > 0 ? 0.15 : 0.75, edge: (_u, v) => (1 - v) * 1.4 }); }
    // black band that ties the overskirt back
    const band: readonly [number, number][] = [[15, 10.86], [38, 10.35], [58, 9.5], [72, 8.5], [92, 7.35]], pt = (v: number, d: number): V3 => { const x = v * 4, i = Math.min(3, Math.floor(x)), f = x - i, t = mix(band[i]![0], band[i + 1]![0], f), y = mix(band[i]![1], band[i + 1]![1], f); return onSkirt(s * t * D2R, y + d, 0.27); };
    b.grid(4, 30, (u, v) => { const p = pt(v, (0.5 - (s > 0 ? 1 - u : u)) * -0.34), x = v * 4, i = Math.min(3, Math.floor(x)), t = mix(band[i]![0], band[i + 1]![0], x - i) * s * D2R; return { p, edge: Math.min(u, 1 - u) * 0.34, v: { root: rootOf(t, 0.12), dyn: sk(p[1], 0.2) } }; }, { mat: Mat.Cloth, col: C.black, back: C.blackShade, pat: 11, ink: 0.8 });
    // flower, bow, ribbon and tassel that gather the cloth
    const th = s * 45 * D2R, y = 7.82, r = rootOf(th, 0.12), dyn = sk(y, 0.4, 1, 0.4), p = onSkirt(th, y, 0.42), M = (dx: number, dy: number, dz: number, k = 1): THREE.Matrix4 => new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.3, th * 0.8, 0, 'YXZ')), new THREE.Vector3(k, k, k)).multiply(new THREE.Matrix4().makeTranslation(dx, dy, dz));
    const bone: [number, number, number] = [0, 0, 1], hold = { root: r, dyn };
    const keep = b.xf; b.xf = M(0, 0, 0);
    for (const [x, w, L] of [[-0.12, 0.3, 1.5], [0.24, 0.26, 1.15]] as const) b.strip(6, 10, (v) => [x - w * (0.4 + 0.7 * v), -0.35 - v * L, -0.04], (v) => [x + w * (0.4 + 0.8 * v), -0.35 - v * (L - 0.35), 0], { mat: Mat.Cloth, col: C.orange, back: C.orangeShade, pat: 3, bone, ...hold, ink: 0.8 }, { trim: true, bulge: (u, v) => [0, 0, 0.09 * Math.sin(u * 7) * v] });
    b.xf = keep;
    bow(b, M(0, -0.38, 0.06), 0.82, { mat: Mat.Cloth, col: C.black, back: C.blackShade, pat: 11, ink: 0.9 }, bone, hold, 1.25);
    b.flower(M(0, 0, 0.16), 0.48, { col: C.petal, core: C.core, bone, ...hold }); b.xf = M(0, 0, 0); b.tassel([0.02, -0.72, 0.24], 0.95, 0.12, C.tassel, { bone, ...hold }); b.xf = keep;
    b.chain([onSkirt(s * 14 * D2R, 10.55, 0.32), onSkirt(s * 26 * D2R, 9.6, 0.38), onSkirt(s * 38 * D2R, 8.6, 0.42), onSkirt(th, 8.2, 0.46)], 30, 0.036, { mat: Mat.Metal, col: C.gold, bone, root: r, ink: 0.5 }, (t) => sk(mix(10.55, 8.2, t), 0.4, 1, 0.2));
  }
  // folded sash with tassel and black ribbon, front left
  { const bone: [number, number, number] = [0, 0, 1], g = (x: number, y: number, o: number): V3 => { const t = Math.asin(clamp(x / (half(y) + o), -1, 1)); return onSkirt(t, y, o); };
    const cloth = (a: (v: number) => V3, c: (v: number) => V3, col: number, back: number, ph: number, pat = 3): void => b.strip(8, 20, a, c, { mat: Mat.Cloth, col, back, pat, bone, root: rootOf(0.55, 0.12), ink: 0.9 }, { trim: true, bulge: (u, v) => [0, 0, 0.06 * Math.sin(u * 8 + 1) * v], v: (_u, v) => ({ dyn: sk(mix(10.8, 6.6, v), ph, 1.1, 0.3) }) });
    cloth((v) => g(mix(0.3, 0.1, v), mix(10.85, 6.7, v), 0.36), (v) => g(mix(0.8, 1.2, v), mix(10.85, 7.75, v), 0.36), C.orange, C.orangeShade, 0.5); cloth((v) => g(mix(0.56, 0.62, v), mix(10.8, 7.1, v), 0.42), (v) => g(mix(0.84, 1.1, v), mix(10.8, 6.35, v), 0.42), 0xc65430, C.orangeShade, 0.62);
    cloth((v) => g(mix(0.44, 0.5, v), mix(10.8, 8.65, v), 0.5), (v) => g(mix(0.62, 0.74, v), mix(10.8, 8.65, v), 0.5), C.black, C.blackShade, 0.4, 11);
    const top = g(0.58, 10.55, 0.56); b.chain([top, g(0.56, 9.7, 0.58)], 8, 0.035, { mat: Mat.Metal, col: C.gold, bone, root: rootOf(0.55, 0.12), ink: 0.5 }, (t) => sk(mix(10.5, 9.7, t), 0.5, 1, 0.5)); b.tassel(g(0.56, 9.75, 0.58), 0.95, 0.13, C.tassel, { bone, root: rootOf(0.55, 0.12) }, (t) => sk(mix(9.7, 8.8, t), 0.5, 1, 0.7)); }
}

const bodyW = spline([[10.7, 0.86], [11.0, 0.81], [11.4, 0.755], [11.85, 0.79], [12.3, 0.88], [12.8, 0.95], [13.2, 0.98], [13.55, 0.86], [13.78, 0.52], [13.95, 0.36]]), bodyD = spline([[10.7, 0.62], [11.0, 0.58], [11.4, 0.54], [11.85, 0.57], [12.3, 0.68], [12.75, 0.72], [13.2, 0.6], [13.55, 0.46], [13.78, 0.37], [13.95, 0.33]]), bodyZ = spline([[10.7, 0.12], [11.4, 0.12], [12.4, 0.14], [13.0, 0.08], [13.95, 0.04]]);
const trunk = (y: number): [number, number, number] => y < 11.6 ? [B.spine, B.hips, smooth(10.7, 11.3, y)] : [B.chest, B.spine, smooth(11.5, 12.2, y)];

export function buildTorso(b: Builder): void {
  const body = (y0: number, y1: number, off: number, v: Vtx, o: { nv?: number; fold?: (a: number, y: number) => number; edge?: boolean } = {}): void => b.grid(56, o.nv ?? 24, (u, t) => { const y = mix(y0, y1, t), a = u * TAU, f = off + (o.fold?.(a, y) ?? 0); return { p: [(bodyW(y) + f) * Math.sin(a), y, bodyZ(y) + (bodyD(y) + f) * Math.cos(a)], edge: o.edge ? Math.min(y0 - y, y - y1) : undefined, v: { bone: trunk(y) } }; }, v, { wrapU: true });
  body(13.95, 11.6, 0, { mat: Mat.Cloth, col: C.ivory, back: C.ivoryShade }, { fold: (a, y) => 0.012 * Math.sin(a * 26) * smooth(13.2, 12, y) });
  body(11.92, 10.78, 0.05, { mat: Mat.Cloth, col: C.black, back: C.blackShade, pat: 11, ink: 1 }, { nv: 12, edge: true });
  for (const [x, y] of [[-0.36, 11.66], [0.32, 11.66], [-0.36, 11.3], [0.32, 11.3], [-0.36, 10.98], [0.32, 10.98]] as const) { const a = Math.asin(x / (bodyW(y) + 0.05)); b.ellipsoid([x, y, bodyZ(y) + (bodyD(y) + 0.07) * Math.cos(a)], [0.075, 0.075, 0.04], 10, 6, { mat: Mat.Metal, col: C.gold, bone: trunk(y), ink: 0.6 }); }
  const gold: Vtx = { mat: Mat.Metal, col: C.gold, bone: [B.hips, B.spine, 0.6], ink: 0.5 };
  b.chain([[-0.78, 11.05, 0.34], [-0.4, 10.86, 0.76], [0, 10.72, 0.86], [0.4, 10.86, 0.78], [0.76, 11.05, 0.4]], 34, 0.04, gold);
  { const ring: V3[] = []; for (let i = 0; i <= 16; i++) { const a = (i / 16) * TAU; ring.push([0.84 + 0.1 * Math.sin(a), 10.95 + 0.26 * Math.cos(a), 0.42 - 0.12 * Math.sin(a)]); } b.tube(ring, 32, 6, () => [0.035, 0.035], gold); }
  // stand-up ruffle at the throat
  for (const [y, r, h, n, ph] of [[13.86, 0.35, 0.5, 26, 0], [13.84, 0.39, 0.34, 24, 1.5]] as const) b.grid(n * 5, 8, (u, v) => { const a = u * TAU, w = 0.07 * (1 - v) * Math.cos(a * n + ph), q = r + 0.07 * (1 - v) + w; return { p: [q * Math.sin(a), y + h * (1 - v) + 0.03 * (1 - v) * Math.cos(a * n + ph + 1), 0.05 + q * 0.98 * Math.cos(a)], edge: (1 - v) * 0 + v * h + 0.001 }; }, { mat: Mat.Cloth, col: C.ivory, back: C.ivoryShade, bone: [B.neck, B.chest, 0.5], ink: 0.7 }, { wrapU: true });
  // flat collar with a double vermilion line, two points in front
  for (const s of [1, -1] as const) b.grid(26, 9, (u, v) => { const q = s > 0 ? u : 1 - u, a = s * mix(0.12, 3.1, q), pt = Math.exp(-(((q - 0.13) / 0.12) ** 2)), R = mix(0.34, 1.02 + 0.32 * pt - 0.12 * smooth(0.6, 1, q), v), x = R * Math.sin(a), z = 0.02 + R * 0.66 * Math.cos(a) + 0.2 * v * Math.max(0, Math.cos(a)); return { p: [x, 13.93 - 0.2 * v - 0.42 * v * v * (0.55 + 0.45 * Math.abs(Math.cos(a))) - 0.3 * pt * v, z], edge: (1 - v) * 0.7 }; }, { mat: Mat.Cloth, col: C.ivory, back: C.ivoryShade, pat: 13, bone: [B.chest, B.chest, 1], ink: 0.8, bias: 0.06 });
  // jabot in three tiers, black cravat, brooch
  for (const [y, w, h, z] of [[13.2, 0.44, 0.62, 0.78], [12.86, 0.38, 0.56, 0.82], [12.5, 0.3, 0.56, 0.84]] as const) b.grid(40, 9, (u, v) => { const x = (u - 0.5) * 2, r = 0.09 * v * Math.sin(u * 26 + y * 7); return { p: [x * w * (0.5 + 0.62 * v), y - v * h * (1 - 0.32 * Math.abs(x)) + 0.03 * Math.sin(u * 26) * v, z + r + 0.03 * v - 0.1 * x * x], edge: (1 - v) * h }; }, { mat: Mat.Cloth, col: C.ivory, back: C.ivoryShade, bone: [B.chest, B.chest, 1], ink: 0.75 });
  for (const [dx, s] of [[-0.02, 0], [0.03, 1]] as const) b.strip(8, 14, (v) => [-0.12 - 0.26 * v + dx, 13.68 - v * (1.02 - 0.14 * s), 0.7 + 0.2 * Math.sin(v * 1.9) + 0.02 * s], (v) => [0.12 + 0.3 * v + dx, 13.68 - v * (0.9 + 0.2 * s), 0.7 + 0.2 * Math.sin(v * 1.9) + 0.02 * s], { mat: Mat.Cloth, col: C.black, back: C.blackShade, pat: 3, bone: [B.chest, B.chest, 1], root: [0, 13.68, 0.7], ink: 0.9 }, { trim: true, bulge: (u, v) => [0, -0.1 * Math.abs(u - 0.5) * v * -1, 0.05 * Math.cos(u * 9) * v + 0.03] });
  b.flower(new THREE.Matrix4().compose(new THREE.Vector3(0, 13.72, 0.8), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.18, 0, 0)), new THREE.Vector3(1, 1, 1)), 0.33, { col: C.petal, core: C.core, bone: [B.chest, B.chest, 1] });
}

export function buildSleeves(b: Builder): void {
  for (const s of [1, -1] as const) {
    const S = s > 0 ? J.shL : J.shR, E = s > 0 ? J.elL : J.elR, W = s > 0 ? J.wrL : J.wrR, up = s > 0 ? B.armL : B.armR, fo = s > 0 ? B.foreL : B.foreR, ha = s > 0 ? B.handL : B.handR;
    const ivory: Vtx = { mat: Mat.Cloth, col: C.ivory, back: C.ivoryShade };
    const line: V3[] = [[S[0] - 0.12 * s, S[1] + 0.05, S[2]], [mix(S[0], E[0], 0.5), mix(S[1], E[1], 0.5), mix(S[2], E[2], 0.5)], E, [mix(E[0], W[0], 0.5), mix(E[1], W[1], 0.5), mix(E[2], W[2], 0.5)], W];
    const axis = (t: number): { p: V3; a: V3; c: V3 } => { const p = crom(line, t), d = norm(sub(crom(line, Math.min(1, t + 0.02)), crom(line, Math.max(0, t - 0.02)))), a = norm(cross([0, 0, 1], d)); return { p, a, c: cross(a, d) }; };
    const sleeve = (t0: number, t1: number, r: (t: number, a: number) => number, v: Vtx, nu = 40, nv = 24, extra?: (u: number, v: number) => Partial<Vtx> & { e?: number }): void => b.grid(nu, nv, (u, q) => { const t = mix(t0, t1, q), { p, a, c } = axis(t), an = u * TAU, R = r(t, an), k = mad(mad(p, a, Math.sin(an) * R * s), c, -Math.cos(an) * R), w = smooth(0.42, 0.58, t), e = extra?.(u, q); return { p: k, edge: e?.e, v: { bone: t > 0.96 && t1 > 0.97 ? [ha, fo, 0.35] : [fo, up, w], ...e } }; }, v, { wrapU: true, flip: s < 0 });
    const puff = spline([[0, 0.34], [0.12, 0.46], [0.3, 0.5], [0.45, 0.56], [0.54, 0.6], [0.6, 0.5], [0.635, 0.3]]);
    sleeve(0, 0.635, (t, a) => puff(t) * (1 + 0.05 * Math.sin(a * 11 + 1) * smooth(0.3, 0.6, t)) + 0.06 * Math.max(0, Math.sin(a + 0.5)) * smooth(0.3, 0.55, t), ivory, 44, 30);
    sleeve(0.6, 0.675, (t, a) => 0.3 + 0.07 * Math.sin(((t - 0.6) / 0.075) * Math.PI) + 0.03 * Math.cos(a * 22), { ...ivory, ink: 0.7 }, 66, 5);
    const cuff = spline([[0.64, 0.335], [0.8, 0.285], [0.97, 0.235]]); sleeve(0.65, 0.97, cuff, ivory, 24, 14);
    for (const [r0, r1, n, t1] of [[0.24, 0.5, 15, 1.06], [0.22, 0.4, 13, 1.03]] as const) b.grid(n * 6, 7, (u, q) => { const { p, a, c } = axis(1), d = norm(sub(W, line[3]!)), an = u * TAU, o = mix(-0.1, (t1 - 1) * 6, q), R = mix(r0, r1, q ** 0.9) * (1 + 0.15 * q * Math.cos(an * n)); return { p: mad(mad(mad(p, d, o), a, Math.sin(an) * R * s), c, -Math.cos(an) * R), edge: (1 - q) * 0.4, v: { bone: [fo, ha, 0.6] } }; }, { ...ivory, ink: 0.7 }, { wrapU: true, flip: s < 0 });
    // lacing on the outer side of the cuff, with small gold eyelets
    const at = (t: number, an: number, o = 0.02): V3 => { const { p, a, c } = axis(t), R = cuff(t) + o; return mad(mad(p, a, Math.sin(an) * R * s), c, -Math.cos(an) * R); };
    for (let i = 0; i < 6; i++) { const t = 0.69 + i * 0.042; for (const q of [1, -1]) { b.tube([at(t, 1.2 - 0.36 * q), at(t + 0.02, 1.2, 0.045), at(t + 0.04, 1.2 + 0.36 * q)], 6, 4, () => [0.014, 0.014], { mat: Mat.Cloth, col: 0x4a3632, bone: [fo, fo, 1], ink: 0.25 }); b.ellipsoid(at(t, 1.2 - 0.4 * q), [0.022, 0.022, 0.022], 6, 4, { mat: Mat.Metal, col: C.gold, bone: [fo, fo, 1], ink: 0.2 }); } }
    // shoulder cape with the emblem
    b.grid(44, 18, (u, v) => {
      const q = s > 0 ? u : 1 - u, a = mix(-0.42, 3.5, q), out = Math.sin(clamp(a, 0, Math.PI)), top: V3 = [s * (0.34 + 0.2 * out), 13.9 + 0.02 * out, 0.02 + 0.32 * Math.cos(a)], low: V3 = [s * (0.86 + 1.36 * out + (a < 0 ? 0.55 * a : 0)), 12.0 + 0.16 * Math.cos(a) ** 2, 0.02 + 0.92 * Math.cos(a) + 0.04 * Math.sin(a * 6)], k = v ** 0.92, dome = Math.sin(Math.PI * v ** 0.8);
      return { p: [mix(top[0], low[0], k) + s * 0.2 * dome * out, mix(top[1], low[1], v ** 1.55) + 0.1 * dome * out, mix(top[2], low[2], k) + 0.16 * dome * Math.cos(a) + 0.03 * v * Math.sin(a * 7)], uv: [clamp((q - 0.5) * 1.25 + 0.5), (1 - v) * 2.0], v: { bone: [B.chest, up, 1 - 0.62 * smooth(0.25, 1, v) * out ** 0.7] } };
    }, { mat: Mat.Cloth, col: C.ivory, back: C.ivoryShade, pat: 5, bone: [B.chest, B.chest, 1] });
  }
}

/** Bow at the small of the back with two long embroidered tails. */
export function buildBackBow(b: Builder): void {
  const bone: [number, number, number] = [B.spine, B.spine, 1], m = new THREE.Matrix4().compose(new THREE.Vector3(0, 11.25, -0.62), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI, 0)), new THREE.Vector3(1, 1, 1));
  bow(b, m, 1.0, { mat: Mat.Cloth, col: C.black, back: C.blackShade, pat: 11 }, bone, {}, 0); b.ellipsoid([0, 11.25, -0.82], [0.13, 0.16, 0.05], 12, 8, { mat: Mat.Metal, col: C.gold, bone, ink: 0.6 });
  for (const s of [1, -1] as const) {
    const root: V3 = [0.08 * s, 11.15, -0.72], P = (v: number, u: number): V3 => { const w = mix(0.17, 0.4, v), X = s * (0.12 + 1.6 * v ** 1.15) + (u - 0.5) * 2 * w, y = 11.15 - 6.4 * v - (v > 0.88 ? (v - 0.88) * 7 * (0.5 + (u - 0.5) * s) : 0), yy = Math.min(y, WAIST), a = half(yy) + 0.62; return [X, y, Math.min(-0.72, mix(0.2, -0.25, (WAIST - yy) / 9) - 0.76 * Math.sqrt(Math.max(0.01, a * a - X * X))) - 0.04 * Math.sin(u * 5 + v * 9)]; };
    b.grid(8, 36, (u, v) => ({ p: P(v, 1 - u), edge: Math.min(Math.min(u, 1 - u) * 2 * mix(0.16, 0.38, v), (1 - v) * 6.4), v: { dyn: { kind: DynKind.Strand, s: v * 0.8, ph: s > 0 ? 0.2 : 0.7, amp: 0.95 } } }), { mat: Mat.Cloth, col: C.black, back: C.blackShade, pat: 3, bone, root });
    b.strip(6, 14, (v) => onSkirt(Math.PI - s * mix(0.12, 0.2, v), 10.6 - 4.1 * v, 0.3), (v) => onSkirt(Math.PI - s * mix(0.3, 0.52, v), 10.6 - 3.1 * v, 0.3), { mat: Mat.Cloth, col: C.orange, back: C.orangeShade, pat: 3, bone: [0, 0, 1], root: rootOf(Math.PI), ink: 0.8 }, { trim: true, v: (_u, v) => ({ dyn: sk(mix(10.6, 7.2, v), 0.5) }) });
  }
}
