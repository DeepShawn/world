import type { Poly } from '../type/font';

/** A small picture of a silhouette, top row first, 0…1. */
export interface Mask { w: number; h: number; v: Float32Array }

/** The longest outline of a silhouette, clockwise, in fractions of the picture's height measured from its centre. Starts at its lowest point. */
export function trace(m: Mask, n = 900, soft = 2): Poly {
  const { w, h, v } = m, at = (x: number, y: number): number => (x < 0 || y < 0 || x >= w || y >= h ? 0 : v[y * w + x]!), next = new Map<string, [number, number, string]>(), key = (e: 0 | 1, x: number, y: number): string => `${e} ${x} ${y}`;
  // marching squares: every cell links the edge where the outline comes in to the edge where it leaves
  const cut = (a: number, b: number): number => { const d = b - a; return Math.abs(d) < 1e-6 ? 0.5 : Math.min(0.999, Math.max(0.001, (0.5 - a) / d)); };
  for (let y = -1; y < h; y++) for (let x = -1; x < w; x++) {
    const a = at(x, y), b = at(x + 1, y), c = at(x + 1, y + 1), d = at(x, y + 1), k = (a >= 0.5 ? 1 : 0) | (b >= 0.5 ? 2 : 0) | (c >= 0.5 ? 4 : 0) | (d >= 0.5 ? 8 : 0); if (k === 0 || k === 15) continue;
    const T = (): [string, number, number] => [key(0, x, y), x + cut(a, b), y], R = (): [string, number, number] => [key(1, x + 1, y), x + 1, y + cut(b, c)], B = (): [string, number, number] => [key(0, x, y + 1), x + cut(d, c), y + 1], L = (): [string, number, number] => [key(1, x, y), x, y + cut(a, d)], go = (p: [string, number, number], q: [string, number, number]): void => { next.set(p[0], [p[1], p[2], q[0]]); };
    if (k === 1) go(T(), L()); else if (k === 2) go(R(), T()); else if (k === 3) go(R(), L()); else if (k === 4) go(B(), R()); else if (k === 5) { go(T(), R()); go(B(), L()); } else if (k === 6) go(B(), T()); else if (k === 7) go(B(), L()); else if (k === 8) go(L(), B()); else if (k === 9) go(T(), B()); else if (k === 10) { go(L(), T()); go(R(), B()); } else if (k === 11) go(R(), B()); else if (k === 12) go(L(), R()); else if (k === 13) go(T(), R()); else go(L(), T());
  }
  let best: Poly = [], len = 0; const seen = new Set<string>(); for (const s of next.keys()) { if (seen.has(s)) continue; const p: Poly = []; let q: string | undefined = s, l = 0; while (q && !seen.has(q)) { seen.add(q); const e = next.get(q); if (!e) break; const z = p[p.length - 1]; if (z) l += Math.hypot(e[0] - z[0], e[1] - z[1]); p.push([e[0], e[1]]); q = e[2]; } if (l > len) { len = l; best = p; } }
  if (!best.length) return []; let lo = 0; best.forEach((p, i) => { if (p[1] > best[lo]![1]) lo = i; }); best = [...best.slice(lo), ...best.slice(0, lo)]; if (area(best) < 0) best = [best[0]!, ...best.slice(1).reverse()];
  for (let k = 0; k < soft; k++) best = best.map((p, i) => { const a = best[(i + best.length - 1) % best.length]!, b = best[(i + 1) % best.length]!; return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4] as [number, number]; });
  // evenly spaced points
  const d = [0]; for (let i = 1; i <= best.length; i++) d.push(d[i - 1]! + Math.hypot(best[i % best.length]![0] - best[i - 1]![0], best[i % best.length]![1] - best[i - 1]![1])); const out: Poly = []; let j = 0; for (let i = 0; i < n; i++) { const s = (d[best.length]! * i) / n; while (d[j + 1]! < s) j++; const f = (s - d[j]!) / Math.max(1e-9, d[j + 1]! - d[j]!), a = best[j % best.length]!, b = best[(j + 1) % best.length]!; out.push([(a[0] + (b[0] - a[0]) * f + 0.5 - w / 2) / h, (a[1] + (b[1] - a[1]) * f + 0.5 - h / 2) / h]); } return out;
}
const area = (p: Poly): number => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i]!, b = p[(i + 1) % p.length]!; s += a[0] * b[1] - b[0] * a[1]; } return s; };

/** Signed distance from the silhouette's edge in fractions of its height: negative inside. The margin around the picture is `pad` heights wide. */
export function distance(m: Mask, n = 192, pad = 0.75): { w: number; h: number; pad: number; v: Float32Array } {
  const H = Math.round(n * (1 + 2 * pad)), W = Math.round(n * (m.w / m.h + 2 * pad)), inn = new Float64Array(W * H), out = new Float64Array(W * H), o = Math.round(n * pad); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = Math.floor(((x - o + 0.5) / n) * m.h), v = Math.floor(((y - o + 0.5) / n) * m.h), a = u < 0 || v < 0 || u >= m.w || v >= m.h ? 0 : m.v[v * m.w + u]!, i = y * W + x; if (a >= 0.999) { out[i] = 0; inn[i] = 1e12; } else if (a <= 0.001) { out[i] = 1e12; inn[i] = 0; } else { const d = 0.5 - a; out[i] = d > 0 ? d * d : 0; inn[i] = d < 0 ? d * d : 0; } }
  squares(out, W, H); squares(inn, W, H); const v = new Float32Array(W * H); for (let i = 0; i < v.length; i++) v[i] = (Math.sqrt(out[i]!) - Math.sqrt(inn[i]!)) / n; return { w: W, h: H, pad, v };
}
function squares(g: Float64Array, w: number, h: number): void {
  const n = Math.max(w, h), v = new Int32Array(n), z = new Float64Array(n + 1), f = new Float64Array(n);
  const run = (off: number, st: number, len: number): void => { for (let i = 0; i < len; i++) f[i] = g[off + i * st]!; let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20; for (let q = 1; q < len; q++) { let s: number; do { const r = v[k]!; s = (f[q]! - f[r]! + q * q - r * r) / (q - r) / 2; } while (s <= z[k]! && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = 1e20; } k = 0; for (let q = 0; q < len; q++) { while (z[k + 1]! < q) k++; const r = v[k]!; g[off + q * st] = f[r]! + (q - r) * (q - r); } };
  for (let x = 0; x < w; x++) run(x, w, h); for (let y = 0; y < h; y++) run(y * w, 1, w);
}
