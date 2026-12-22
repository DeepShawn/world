// The film's twelve families of building blocks. Every one is a pure function of its arguments.
import { type Gfx, H, TAU, W } from '../gfx/exports';
import type { Color } from '../gfx/palette';
import { type FaceId, inside, type Layout, type Poly, resample } from '../type/font';
import type { TextOpt } from '../gfx/draw';
import type { Rand } from '../core/rng';
import { clamp, EASE, lerp } from '../core/ease';

export type P3 = readonly [number, number, number];
// ---- 1 point clouds ----
/** n points in or on a shape given by a function of three random numbers. */
export const cloud = (n: number, r: Rand, f: (a: number, b: number, c: number, i: number) => [number, number]): Poly => Array.from({ length: n }, (_, i) => f(r(i), r(i, 1), r(i, 2), i));
export const dots = (g: Gfx, p: Poly, size: number, c: Color | ((i: number) => Color), a: number | ((i: number) => number) = 1, add = 0): void => { p.forEach(([x, y], i) => g.disc(x, y, size, typeof c === 'function' ? c(i) : c, typeof a === 'function' ? a(i) : a, 0, add)); };
// ---- 2 orbits and concentric circles ----
export const ellipse = (cx: number, cy: number, rx: number, ry: number, rot = 0, n = 120, from = 0, to = TAU): Poly => { const c = Math.cos(rot), s = Math.sin(rot), full = Math.abs(to - from) > TAU - 1e-6; return Array.from({ length: full ? n : n + 1 }, (_, i) => { const t = from + ((to - from) * i) / n, x = Math.cos(t) * rx, y = Math.sin(t) * ry; return [cx + x * c - y * s, cy + x * s + y * c] as [number, number]; }); };
export const ticks = (g: Gfx, cx: number, cy: number, r: number, n: number, len: number | ((i: number) => number), w: number, c: Color, a: number | ((i: number) => number) = 1, rot = 0): void => { for (let i = 0; i < n; i++) { const t = (i / n) * TAU + rot, l = typeof len === 'function' ? len(i) : len, x = Math.cos(t), y = Math.sin(t); g.line(cx + x * r, cy + y * r, cx + x * (r + l), cy + y * (r + l), w, c, typeof a === 'function' ? a(i) : a); } };
// ---- 3 migrating particles ----
/** Where particle i is on its way from a to b: each leaves at its own time and bends off the straight line. */
export const migrate = (a: readonly [number, number], b: readonly [number, number], k: number, lag: number, bend: number): [number, number] => { const x = EASE['缓入缓出'](clamp(k * (1 + lag) - lag * bend, 0, 1)), dx = b[0] - a[0], dy = b[1] - a[1], s = Math.sin(x * Math.PI) * (bend - 0.5) * 0.5; return [a[0] + dx * x - dy * s, a[1] + dy * x + dx * s]; };
// ---- 4 spiral inflow ----
export const spiral = (x: number, y: number, cx: number, cy: number, k: number, turns: number): [number, number] => { const r = Math.hypot(x - cx, y - cy) * (1 - k), t = Math.atan2(y - cy, x - cx) + turns * TAU * k * k; return [cx + Math.cos(t) * r, cy + Math.sin(t) * r]; };
// ---- 5 waveforms ----
export const curve = (x0: number, x1: number, n: number, f: (x: number, t: number) => number): Poly => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, x = lerp(x0, x1, t); return [x, f(x, t)] as [number, number]; });
// ---- 6 spectrum columns ----
export const columns = (g: Gfx, x: number, y: number, w: number, h: number, n: number, v: (i: number) => number, c: Color | ((i: number) => Color), a = 1, gap = 0.4): void => { const s = w / n; for (let i = 0; i < n; i++) { const k = Math.max(0.004, v(i)); g.box(x + s * (i + 0.5), y - (h * k) / 2, s * (1 - gap), h * k, typeof c === 'function' ? c(i) : c, a); } };
// ---- 7 grids, and space ----
/** A pinhole camera for lines and points in space. Units are free; +y is up. */
export class Cam {
  private f: number; private m: number[]; near = 0.05;
  constructor(readonly pos: P3, at: P3, fov = 50, roll = 0, private cx = W / 2, private cy = H / 2) { const z = unit(sub3(at, pos)), up: P3 = Math.abs(z[1]) > 0.999 ? [0, 0, -1] : [0, 1, 0], x0 = unit(cross3(z, up)), y0 = cross3(x0, z), c = Math.cos(roll), s = Math.sin(roll), x = [0, 1, 2].map((i) => x0[i]! * c + y0[i]! * s), y = [0, 1, 2].map((i) => y0[i]! * c - x0[i]! * s); this.m = [...x, ...y, ...z]; this.f = H / 2 / Math.tan((fov * Math.PI) / 360); }
  view(p: P3): [number, number, number] { const a = p[0] - this.pos[0], b = p[1] - this.pos[1], c = p[2] - this.pos[2], m = this.m; return [a * m[0]! + b * m[1]! + c * m[2]!, a * m[3]! + b * m[4]! + c * m[5]!, a * m[6]! + b * m[7]! + c * m[8]!]; }
  /** Board position and scale (px per unit), or null when behind the lens. */
  at(p: P3): [number, number, number] | null { const v = this.view(p); return v[2] < this.near ? null : [this.cx + (v[0] * this.f) / v[2], this.cy - (v[1] * this.f) / v[2], this.f / v[2]]; }
  line(g: Gfx, a: P3, b: P3, w: number, c: Color, al = 1, al1 = al, add = 0): void { let p = this.view(a), q = this.view(b); const n = this.near; if (p[2] < n && q[2] < n) return; if (p[2] < n || q[2] < n) { const t = (n - p[2]) / (q[2] - p[2]), m: [number, number, number] = [lerp(p[0], q[0], t), lerp(p[1], q[1], t), n]; if (p[2] < n) p = m; else q = m; } g.line(this.cx + (p[0] * this.f) / p[2], this.cy - (p[1] * this.f) / p[2], this.cx + (q[0] * this.f) / q[2], this.cy - (q[1] * this.f) / q[2], w, c, al, al1, add); }
  /** Polyline in space; breaks where it passes behind the lens. */
  path(g: Gfx, p: readonly P3[], w: number, c: Color | ((t: number, i: number) => Color), a: number | ((t: number, i: number) => number) = 1, closed = false, add = 0): void { let run: Poly = [], s = 0; const n = p.length, out = (): void => { const k = s; if (run.length > 1) g.path(run, w, typeof c === 'function' ? (_, i) => c((k + i) / n, k + i) : c, typeof a === 'function' ? (_, i) => a((k + i) / n, k + i) : a, closed && run.length === n, add); run = []; }; for (let i = 0; i < n; i++) { const q = this.at(p[i]!); if (!q || Math.abs(q[0]) > 9e4 || Math.abs(q[1]) > 9e4) { out(); s = i + 1; } else run.push([q[0], q[1]]); } out(); }
  dot(g: Gfx, p: P3, r: number, c: Color, a = 1, add = 0): void { const q = this.at(p); if (q) g.disc(q[0], q[1], Math.min(60, r * q[2]), c, a, 0, add); }
}
export const sub3 = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; export const cross3 = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; export const unit = (a: P3): P3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const turn = (p: P3, yaw: number, pitch = 0, roll = 0): P3 => { let [x, y, z] = p; const c = Math.cos(yaw), s = Math.sin(yaw); [x, z] = [x * c + z * s, z * c - x * s]; const d = Math.cos(pitch), e = Math.sin(pitch); [y, z] = [y * d - z * e, y * e + z * d]; const f = Math.cos(roll), q = Math.sin(roll); return [x * f - y * q, x * q + y * f, z]; };
/** Flat grid of nx by ny cells, each line growing from its middle. */
export const grid = (g: Gfx, x: number, y: number, w: number, h: number, nx: number, ny: number, lw: number, c: Color, a: number, k: (i: number, n: number) => number = () => 1): void => { for (let i = 0; i <= nx; i++) { const q = k(i, nx), X = x + (w * i) / nx; if (q > 0) g.line(X, y + h / 2 - (h / 2) * q, X, y + h / 2 + (h / 2) * q, lw, c, a); } for (let i = 0; i <= ny; i++) { const q = k(i, ny), Y = y + (h * i) / ny; if (q > 0) g.line(x + w / 2 - (w / 2) * q, Y, x + w / 2 + (w / 2) * q, Y, lw, c, a); } };
// ---- 8 parametric curves ----
export const param = (n: number, f: (t: number) => readonly [number, number], from = 0, to = 1): Poly => Array.from({ length: n + 1 }, (_, i) => { const p = f(from + ((to - from) * i) / n); return [p[0], p[1]] as [number, number]; });
// ---- 9 polygon pieces ----
/** Voronoi cells of the given seeds inside a box. */
export function voronoi(s: Poly, x: number, y: number, w: number, h: number): Poly[] {
  return s.map((a, i) => { let c: Poly = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; for (let j = 0; j < s.length && c.length; j++) { if (j === i) continue; const b = s[j]!, nx = b[0] - a[0], ny = b[1] - a[1], m = (nx * (a[0] + b[0]) + ny * (a[1] + b[1])) / 2, o: Poly = []; for (let k = 0; k < c.length; k++) { const p = c[k]!, q = c[(k + 1) % c.length]!, d = nx * p[0] + ny * p[1] - m, e = nx * q[0] + ny * q[1] - m; if (d <= 0) o.push(p); if ((d < 0 && e > 0) || (d > 0 && e < 0)) { const t = d / (d - e); o.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } c = o; } return c; });
}
export const centre = (p: Poly): [number, number] => { let x = 0, y = 0; for (const q of p) { x += q[0]; y += q[1]; } return [x / p.length, y / p.length]; };
export const polygon = (cx: number, cy: number, r: number, n: number, rot = -Math.PI / 2): Poly => Array.from({ length: n }, (_, i) => [cx + Math.cos(rot + (i / n) * TAU) * r, cy + Math.sin(rot + (i / n) * TAU) * r] as [number, number]);
// ---- 10 letters as geometry ----
/** Between two outlines, point by point. */
export const morph = (a: Poly, b: Poly, k: number, n = 120, closed = true): Poly => { const p = resample(a, n, closed), q = resample(b, n, closed); return p.map(([x, y], i) => [lerp(x, q[i]![0], k), lerp(y, q[i]![1], k)] as [number, number]); };
/** Letters as solid blocks in one-point perspective: the front, a smaller copy behind it toward (vx, vy), and edges joining the two. */
export const extrude = (g: Gfx, polys: readonly Poly[], vx: number, vy: number, depth: number, w: number, c: Color, a: number, rib = 7): void => { for (const p of polys) { const n = p.length, b = p.map(([x, y]) => [x + (vx - x) * depth, y + (vy - y) * depth] as [number, number]); g.path(b, w, c, a * 0.55, true); for (let i = 0; i < n; i++) { const o = p[(i + n - 1) % n]!, q = p[i]!, r = p[(i + 1) % n]!, d = Math.abs(Math.atan2((q[0] - o[0]) * (r[1] - q[1]) - (q[1] - o[1]) * (r[0] - q[0]), (q[0] - o[0]) * (r[0] - q[0]) + (q[1] - o[1]) * (r[1] - q[1]))); if (d > 0.45 || i % rib === 0) g.line(q[0], q[1], b[i]![0], b[i]![1], w, c, a * (d > 0.45 ? 0.9 : 0.35), a * 0.1); } } };
/** Letters placed one by one at positions of your choice; f gives x, y and turn for letter i with half its width. */
export const place = (g: Gfx, l: Layout, f: (i: number, w: number) => { x: number; y: number; rot?: number; a?: number; scale?: number; color?: Color; outline?: number } | null, o: Omit<TextOpt, 'size'> = {}): void => { for (const q of l.glyphs) { const w = (q.o.x1 - q.o.x0) * l.size, m = f(q.i, w); if (!m) continue; const e: Layout = { ...l, glyphs: [{ ...q, x: -((q.o.x0 + q.o.x1) / 2) * l.size * (m.scale ?? 1), y: 0 }], size: l.size * (m.scale ?? 1) }; g.type(e, m.x, m.y, { ...o, color: m.color ?? o.color, a: (o.a ?? 1) * (m.a ?? 1), outline: m.outline ?? o.outline, rot: m.rot ?? 0 }); } };
/** Is a grid point inside the letters? Row by row, `nx` by `ny` points over a rectangle. */
export const cover = (polys: Poly[], x: number, y: number, w: number, h: number, nx: number, ny: number): Uint8Array => { const o = new Uint8Array(nx * ny); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) o[j * nx + i] = inside(polys, x + (w * i) / (nx - 1), y + (h * j) / Math.max(1, ny - 1)) ? 1 : 0; return o; };
// ---- 11 terminal ----
export interface TermLine { text: string; at: number; color?: Color; /** letters per second */ cps?: number }
/** Lines typed out one after the other, with a block cursor behind the newest letter. */
export function terminal(g: Gfx, t: number, x: number, y: number, size: number, lines: readonly TermLine[], o: { a?: number; lead?: number; cursor?: boolean; face?: FaceId; color?: Color } = {}): void {
  const lead = size * (o.lead ?? 1.7); let cx = x, cy = y, cw = size * 0.6; lines.forEach((l, i) => { if (t < l.at) return; const n = Math.floor((t - l.at) * (l.cps ?? 40)), s = l.text.slice(0, n), ly = y + i * lead; if (s.trim()) g.text(s, x + (s.length - s.trimStart().length) * cw, ly, { size, face: o.face ?? 'm4', track: 0, align: 'l', color: l.color ?? o.color ?? 'ice', a: o.a ?? 1 }); cx = x + Math.min(n, l.text.length) * cw; cy = ly; }); if (o.cursor !== false && t % 0.9231 < 0.52) g.box(cx + cw * 0.62, cy - size * 0.33, cw * 0.86, size * 1.02, 'cyan', o.a ?? 1);
}
export const cursor = (g: Gfx, x: number, y: number, h: number, c: Color = 'cyan', a = 1, w = h * 0.5): void => { g.box(x, y, w, h, c, a); };
// ---- 12 node graphs ----
export interface Node { x: number; y: number; d: number; up: number }
/** A tree that forks `b` ways for `d` levels, laid out top to bottom or left to right. */
export function tree(d: number, b: number, x: number, y: number, w: number, h: number, sideways = false): Node[] { const out: Node[] = [{ x, y, d: 0, up: -1 }]; let row = [0]; for (let l = 1; l <= d; l++) { const next: number[] = [], n = b ** l; row.forEach((p, i) => { for (let j = 0; j < b; j++) { const s = (i * b + j + 0.5) / n - 0.5, q = l / d; out.push(sideways ? { x: x + w * q, y: y + s * h, d: l, up: p } : { x: x + s * w, y: y + h * q, d: l, up: p }); next.push(out.length - 1); } }); row = next; } return out; }
/** Nearest-neighbour links of a point set. */
export function links(p: Poly, max: number): [number, number][] { const o: [number, number][] = []; for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) if (Math.hypot(p[i]![0] - p[j]![0], p[i]![1] - p[j]![1]) < max) o.push([i, j]); return o; }
/** The two lids of an eye: arcs through (cx ± a, cy) that rise h above and below. */
export const lens = (cx: number, cy: number, a: number, h: number, n = 80): [Poly, Poly] => { const R = (a * a + h * h) / (2 * Math.max(0.01, h)), th = Math.asin(Math.min(1, a / R)), f = (s: number): Poly => Array.from({ length: n + 1 }, (_, i) => { const t = -th + (2 * th * i) / n; return [cx + Math.sin(t) * R, cy + s * (Math.cos(t) * R - (R - h))] as [number, number]; }); return h < 0.05 ? [[[cx - a, cy], [cx + a, cy]], [[cx - a, cy], [cx + a, cy]]] : [f(-1), f(1)]; };
// ---- drafting marks ----
export const cross = (g: Gfx, x: number, y: number, s: number, w: number, c: Color, a = 1): void => { g.line(x - s, y, x + s, y, w, c, a).line(x, y - s, x, y + s, w, c, a); };
export const corners = (g: Gfx, x: number, y: number, w: number, h: number, l: number, lw: number, c: Color, a = 1): void => { for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) { const X = x + (sx * w) / 2, Y = y + (sy * h) / 2; g.path([[X - sx * l, Y], [X, Y], [X, Y - sy * l]], lw, c, a); } };
/** A measured length: two end marks, a line, and a label in the middle. */
export const measure = (g: Gfx, x0: number, y0: number, x1: number, y1: number, label: string, c: Color, a = 1, k = 1, size = 20): void => { const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, X0 = lerp(mx, x0, k), Y0 = lerp(my, y0, k), X1 = lerp(mx, x1, k), Y1 = lerp(my, y1, k), l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = (-(y1 - y0) / l) * 8, ny = ((x1 - x0) / l) * 8; g.line(X0, Y0, X1, Y1, 1.5, c, a).line(X0 - nx, Y0 - ny, X0 + nx, Y0 + ny, 1.5, c, a).line(X1 - nx, Y1 - ny, X1 + nx, Y1 + ny, 1.5, c, a); if (label) { const v = Math.abs(y1 - y0) > Math.abs(x1 - x0); g.text(label, mx + (v ? 16 : 0), my + (v ? size * 0.35 : -14), { size, face: 'm4', track: 0, align: v ? 'l' : 'c', color: c, a: a * k }); } };
export { clamp, lerp };
