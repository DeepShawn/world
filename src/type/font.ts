// Text from outline data. Positions come from the measured bounds of each glyph, never from font-wide ascent guesses.
import geist from './geist.json';
import mono from './mono.json';
import han from './han.json';

interface FaceData { cap: number; x: number; asc: number; desc: number; g: Record<string, [number, string]>; k: Record<string, number> }
export type FaceId = 's6' | 's3' | 'm4' | 'm6' | 'h4';
/** Geist SemiBold and Light for words, JetBrains Mono Regular and SemiBold for code. */
export const FACES: Record<FaceId, { data: FaceData; res: number; name: string }> = {
  s6: { data: (geist as unknown as Record<string, FaceData>)['600']!, res: 224, name: 'Geist 600' }, s3: { data: (geist as unknown as Record<string, FaceData>)['300']!, res: 192, name: 'Geist 300' },
  m4: { data: (mono as unknown as Record<string, FaceData>)['400']!, res: 112, name: 'JetBrains Mono 400' }, m6: { data: (mono as unknown as Record<string, FaceData>)['600']!, res: 128, name: 'JetBrains Mono 600' },
  h4: { data: (han as unknown as Record<string, FaceData>)['400']!, res: 256, name: 'Noto Serif SC 400' },
};
/** The face that really holds a character: Geist has no Greek or logic signs, so those come from the bundled mono face. */
export const faceFor = (f: FaceId, ch: string): FaceId => (FACES[f].data.g[ch] ? f : FACES.h4.data.g[ch] ? 'h4' : f === 's6' || f === 'm6' ? 'm6' : 'm4');
export const hasGlyph = (ch: string): boolean => ch === ' ' || !!FACES.m4.data.g[ch] || !!FACES.s6.data.g[ch] || !!FACES.h4.data.g[ch];

export type Poly = [number, number][];
export interface Outline { adv: number; polys: Poly[]; x0: number; y0: number; x1: number; y1: number; path: string }
const cache = new Map<string, Outline>();
/** Flattened outline in em units, y pointing down, origin on the baseline. */
export function outline(f: FaceId, ch: string): Outline {
  const face = faceFor(f, ch), key = face + ch, hit = cache.get(key); if (hit) return hit;
  const [adv, path] = FACES[face].data.g[ch] ?? [600, ''], polys: Poly[] = []; let cur: Poly = [], x = 0, y = 0, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  const put = (a: number, b: number): void => { cur.push([a / 1000, -b / 1000]); x = a; y = b; if (a < x0) x0 = a; if (a > x1) x1 = a; if (b < y0) y0 = b; if (b > y1) y1 = b; };
  for (const [, op, args] of path.matchAll(/([MLQCZ])([^MLQCZ]*)/g)) {
    const n = args!.trim().split(/\s+/).map(Number);
    if (op === 'M') { cur = []; polys.push(cur); put(n[0]!, n[1]!); } else if (op === 'L') put(n[0]!, n[1]!);
    else if (op === 'Q') { const sx = x, sy = y; for (let i = 1; i <= 8; i++) { const t = i / 8, u = 1 - t; put(u * u * sx + 2 * u * t * n[0]! + t * t * n[2]!, u * u * sy + 2 * u * t * n[1]! + t * t * n[3]!); } }
    else if (op === 'C') { const sx = x, sy = y; for (let i = 1; i <= 10; i++) { const t = i / 10, u = 1 - t; put(u ** 3 * sx + 3 * u * u * t * n[0]! + 3 * u * t * t * n[2]! + t ** 3 * n[4]!, u ** 3 * sy + 3 * u * u * t * n[1]! + 3 * u * t * t * n[3]! + t ** 3 * n[5]!); } }
  }
  for (const p of polys) if (p.length > 2 && Math.hypot(p[0]![0] - p[p.length - 1]![0], p[0]![1] - p[p.length - 1]![1]) < 1e-6) p.pop();
  const o: Outline = path ? { adv: adv / 1000, polys, x0: x0 / 1000, y0: -y1 / 1000, x1: x1 / 1000, y1: -y0 / 1000, path } : { adv: adv / 1000, polys, x0: 0, y0: 0, x1: 0, y1: 0, path }; cache.set(key, o); return o;
}

export interface Glyph { ch: string; i: number; /** pen position in px, on the baseline */ x: number; y: number; face: FaceId; o: Outline }
export interface Layout { glyphs: Glyph[]; size: number; /** measured ink bounds relative to the anchor */ x0: number; y0: number; x1: number; y1: number; width: number; text: string }
export interface TypeSpec { size: number; face?: FaceId; /** letter spacing in em */ track?: number; align?: 'l' | 'c' | 'r'; /** which line of the ink sits on y: baseline, vertical middle, or top */ base?: 'base' | 'mid' | 'top'; /** line spacing in em; the last line is the anchored one */ lead?: number }
/** Lays out one or more lines. With several lines the last one sits on y and the others are worked out upwards from it. */
export function layout(text: string, s: TypeSpec): Layout {
  const f = s.face ?? 's6', tr = s.track ?? 0.06, lines = text.split('\n'), lead = (s.lead ?? 1.05) * s.size, out: Glyph[] = []; let X0 = 1e9, X1 = -1e9, Y0 = 1e9, Y1 = -1e9, n = 0;
  lines.forEach((line, li) => {
    const chars = Array.from(line), pos: number[] = []; let pen = 0; chars.forEach((c, i) => { if (i) pen += tr + (FACES[f].data.k[chars[i - 1]! + c] ?? 0) / 1000; pos.push(pen); pen += outline(f, c).adv; });
    let a = 1e9, b = -1e9; chars.forEach((c, i) => { const o = outline(f, c); if (o.path) { a = Math.min(a, pos[i]! + o.x0); b = Math.max(b, pos[i]! + o.x1); } }); if (a > b) { a = 0; b = pen; }
    const off = s.align === 'l' ? -a : s.align === 'r' ? -b : -(a + b) / 2, y = (li - lines.length + 1) * lead;
    chars.forEach((c, i) => { const o = outline(f, c); if (o.path) { out.push({ ch: c, i: n, x: (pos[i]! + off) * s.size, y, face: faceFor(f, c), o }); Y0 = Math.min(Y0, y + o.y0 * s.size); Y1 = Math.max(Y1, y + o.y1 * s.size); } n++; });
    X0 = Math.min(X0, (a + off) * s.size); X1 = Math.max(X1, (b + off) * s.size); n++;
  });
  if (!out.length) { Y0 = -s.size; Y1 = 0; }
  const dy = s.base === 'mid' ? -(Y0 + Y1) / 2 : s.base === 'top' ? -Y0 : 0; for (const g of out) g.y += dy;
  return { glyphs: out, size: s.size, x0: X0, x1: X1, y0: Y0 + dy, y1: Y1 + dy, width: X1 - X0, text };
}
/** Largest size that keeps a line inside `max` px. */
export const fitSize = (text: string, max: number, s: TypeSpec): number => { const w = layout(text, { ...s, size: 100 }).width; return Math.min(s.size, (max / w) * 100); };
/** The outlines of laid-out text in px, for turning letters into paths, particles or pieces. */
export const textPolys = (l: Layout, x = 0, y = 0): Poly[] => l.glyphs.flatMap((g) => g.o.polys.map((p) => p.map(([a, b]) => [x + g.x + a * l.size, y + g.y + b * l.size] as [number, number])));
/** Evenly spaced points along a closed or open polyline. */
export function resample(p: Poly, n: number, closed = true): Poly {
  const q = closed ? [...p, p[0]!] : p, d = [0]; for (let i = 1; i < q.length; i++) d.push(d[i - 1]! + Math.hypot(q[i]![0] - q[i - 1]![0], q[i]![1] - q[i - 1]![1])); const L = d[d.length - 1]!, out: Poly = []; let j = 0;
  for (let i = 0; i < n; i++) { const s = (L * i) / (closed ? n : Math.max(1, n - 1)); while (j < d.length - 2 && d[j + 1]! < s) j++; const t = d[j + 1]! > d[j]! ? (s - d[j]!) / (d[j + 1]! - d[j]!) : 0; out.push([q[j]![0] + (q[j + 1]![0] - q[j]![0]) * t, q[j]![1] + (q[j + 1]![1] - q[j]![1]) * t]); }
  return out;
}
export const inside = (polys: Poly[], x: number, y: number): boolean => { let w = 0; for (const p of polys) for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [ax, ay] = p[j]!, [bx, by] = p[i]!; if (ay <= y ? by > y && (bx - ax) * (y - ay) - (x - ax) * (by - ay) > 0 : by <= y && (bx - ax) * (y - ay) - (x - ax) * (by - ay) < 0) w += by > ay ? 1 : -1; } return w !== 0; };
/** Points on a square grid of `step` px that fall inside the letters: text as particles. */
export function textDots(l: Layout, step: number, x = 0, y = 0): Poly { const out: Poly = []; for (const g of l.glyphs) { const s = l.size, x0 = g.x + g.o.x0 * s, x1 = g.x + g.o.x1 * s, y0 = g.y + g.o.y0 * s, y1 = g.y + g.o.y1 * s; for (let b = Math.ceil(y0 / step) * step; b < y1; b += step) for (let a = Math.ceil(x0 / step) * step; a < x1; a += step) if (inside(g.o.polys, (a - g.x) / s, (b - g.y) / s)) out.push([x + a, y + b]); } return out; }
