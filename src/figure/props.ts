import * as THREE from 'three';
import { Builder, Mat, type Vtx } from '../gfx/build';
import { mix } from '../core/math';
import { C } from './palette';
import { B } from './rig';

/** The book, in its own space: spine along y at the origin, the reader's side is +z. Open lies flat like a tray; closed is a slab. */
export const PAGE_W = 1.12, PAGE_H = 1.72;
/** Height of the open page above the cover at x (0 = spine). */
export const pageZ = (x: number): number => 0.07 + 0.17 * Math.sin(Math.PI * Math.min(1, x / PAGE_W + 0.08)) ** 0.8 * (1 - 0.35 * x / PAGE_W);
export function bookGeometry(open: boolean): THREE.BufferGeometry {
  const b = new Builder(), bone: [number, number, number] = [B.prop, B.prop, 1], cover: Vtx = { mat: Mat.Leather, col: C.cover, back: C.cover, pat: 7, bone, ink: 0.9 }, page: Vtx = { mat: Mat.Cloth, col: C.page, back: C.page, bone, ink: 0.6, bias: 0.2 };
  if (open) for (const s of [1, -1] as const) {
    b.grid(8, 10, (u, v) => { const x = mix(0, PAGE_W + 0.1, s > 0 ? u : 1 - u); return { p: [s * x, mix(PAGE_H / 2 + 0.09, -PAGE_H / 2 - 0.09, v), 0.02 + 0.02 * x], uv: [s > 0 ? u : u, 1 - v] }; }, cover, { flip: true });
    b.grid(14, 8, (u, v) => { const x = mix(0, PAGE_W, s > 0 ? u : 1 - u); return { p: [s * x, mix(PAGE_H / 2, -PAGE_H / 2, v), pageZ(x)] }; }, page);
    b.grid(14, 3, (u, v) => { const x = mix(0, PAGE_W, u); return { p: [s * x, -PAGE_H / 2, mix(pageZ(x), 0.03, v)], uv: [u, v * 0.2] }; }, { ...page, pat: 8, bias: -0.1 }, { flip: s < 0 });
    b.grid(8, 3, (u, v) => ({ p: [s * PAGE_W, mix(PAGE_H / 2, -PAGE_H / 2, u), mix(pageZ(PAGE_W), 0.03, v)], uv: [u, v * 0.2] }), { ...page, pat: 8, bias: -0.1 }, { flip: s > 0 });
  } else {
    for (const s of [1, -1] as const) b.grid(6, 8, (u, v) => ({ p: [mix(-0.58, 0.58, s > 0 ? u : 1 - u), mix(0.94, -0.94, v), 0.17 * s], uv: [u, 1 - v] }), cover);
    b.grid(3, 8, (u, v) => ({ p: [-0.58 - 0.05 * Math.sin(Math.PI * u), mix(0.94, -0.94, v), mix(-0.17, 0.17, u)] }), { ...cover, pat: 0 });
    for (const [n, f] of [[1, (u: number, v: number) => [0.54, mix(0.9, -0.9, u), mix(0.15, -0.15, v)]], [2, (u: number, v: number) => [mix(-0.55, 0.54, u), 0.9, mix(0.15, -0.15, v)]], [3, (u: number, v: number) => [mix(0.54, -0.55, u), -0.9, mix(0.15, -0.15, v)]]] as const) b.grid(6, 3, (u, v) => ({ p: f(u, v) as [number, number, number], uv: [u, v * 0.35] }), { ...page, pat: 8, ink: 0.5, bias: n === 1 ? 0 : -0.1 });
  }
  return b.geometry();
}
