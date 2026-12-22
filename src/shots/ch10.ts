import { type Gfx, H, TAU, W } from '../gfx/exports';
import type { Ctx, KeyWord, Shot } from '../film';
import { clamp, EASE, lerp } from '../core/ease';
import { P } from '../figure/poses';
import { place, polygon, terminal, ticks } from '../prims';
import { layout, type Poly, resample } from '../type/font';
import { shot, soften } from './util';

// Chapter 10: one word, twelve times. Every time a different mechanism closes, and every time one twelfth of the outline goes out for good.
export const HIT = [148.0, 148.94, 149.88, 150.78, 151.72, 152.66, 153.56, 154.48, 155.42, 156.34, 157.26, 158.18, 159.16] as const;
const COUNT = [159.16, 159.52, 159.94, 160.44, 160.86, 161.34, 161.86] as const;
const beat = (n: number): number => 0.298 + n * 0.4615385;
const X0 = 1010, Y0 = 486, SIZE = 900;
/** Which twelfth goes out on which hit: from the hem towards the raised hand, so that the hand is the last thing left. */
const ORDER = [6, 5, 7, 4, 8, 3, 9, 2, 10, 1, 11, 0];
let kept: { parts: Poly[]; hand: [number, number] } | null = null;
const outline = (c: Ctx): { parts: Poly[]; hand: [number, number] } => (kept ??= ((): { parts: Poly[]; hand: [number, number] } => { const p = resample(c.contour('whole', () => P.palm, 0, { size: SIZE, yaw: 1.28, wide: 1.2 }, 1200), 1200, true), n = p.length; let tip = 0; p.forEach((q, i) => { if (q[1] < -SIZE * 0.1 && q[0] < p[tip]![0]) tip = i; }); return { hand: [p[tip]![0], p[tip]![1]], parts: Array.from({ length: 12 }, (_, j) => Array.from({ length: 101 }, (_, i) => p[(tip - 50 + j * 100 + i + n * 2) % n]!)) }; })());
/** Draws what is left of the person after n hits. */
export function person(g: Gfx, c: Ctx, n: number, o: { x?: number; y?: number; scale?: number; a?: number; since?: number } = {}): void {
  const { parts } = outline(c), a = o.a ?? 1, s = o.since ?? c.t - HIT[n - 1]!; g.push({ x: o.x ?? X0, y: o.y ?? Y0, scale: o.scale ?? 1 });
  ORDER.forEach((j, i) => { const q = parts[j]!; if (i >= n) { g.path(q, 3.2, 'ice', a); return; } for (let k = 2; k < q.length; k += 6) g.disc(q[k]![0], q[k]![1], 1.3 / (o.scale ?? 1), 'dim', 0.75 * a); if (i === n - 1 && s < 0.7) { const f = Math.exp(-Math.max(0, s) * 7); g.path(q, 3.2 + 7 * f, 'ice', f * a); g.path(q, 14 * f, 'cyan', 0.25 * f * a, false, 1); } }); g.pop();
}
/** The recoil after an impact: big at the moment itself, gone within a third of a second. */
const recoil = (s: number, size: number, f = 74): number => (s < 0 ? 0 : size * Math.exp(-s * 10) * Math.cos(s * f));
const slam = (s: number, d = 0.07): number => EASE['强缓入'](clamp(s / d, 0, 1));
const WORD = 'EXECUTION';
const word = (from: number, y: number, size: number, o: Partial<KeyWord> = {}): KeyWord => ({ text: WORD, x: 960, y, size, track: 0.05, align: 'c', color: 'ice', from, gap: 0, fade: 0.02, ...o });
const hatch = (g: Gfx, x: number, y: number, w: number, h: number, a: number, step = 30): void => { for (let i = -Math.ceil(h / step); i <= Math.ceil(w / step); i++) { const x0 = x + i * step; const s0 = Math.max(0, (x - x0) / 1), s1 = Math.min(h, x + w - x0); if (s1 > s0) g.line(x0 + s0, y + h - s0, x0 + s1, y + h - s1, 1.4, 'dim', a); } };

export const CH10: Shot[] = [
  shot({
    id: 44, ch: 10, from: HIT[0], to: HIT[1], seed: '83F1C67A', title: '合拢', anchor: { lines: [86, 86], word: WORD },
    words: [word(148.0, 634, 262)], slot: { lines: [86, 86], x: 960, y: 1010, size: 40, align: 'c', max: 1400 },
    phases: [{ a: 148.0, b: 148.07, ease: '强缓入', what: '主词从正中劈成两半，自左右两侧撞向光标，把它夹碎' }, { a: 148.07, b: 148.76, ease: '缓出', what: '碎屑沿接缝上下喷出，画面回弹一次后静止；人形轮廓的第一段熄灭' }, { a: 148.74, b: 148.94, ease: '缓入', what: '主词又从中间横向裂开，露出一条水平缝' }],
    hud: { bl: 'parts:11/12 · seed:83F1C67A', br: 'JOINED' }, look: { hues: ['ice', 'cyan', 'dim'], glow: 0.35, black: 0.35, curve: '白' },
    spec: { layout: '主词居中，宽约占画面 83%，竖直中心在画面高 50%；接缝在 x = 50%；人形轮廓在主词后方，高约占画面 70%。', body: '主词左右两半各自位移 1100 像素后合拢；碎屑 150 颗，半径 1–3 像素；人形轮廓一圈分成 12 段，线宽 3.2。', beat: '撞击落在第 320 拍；回弹振幅 18 像素，0.3 秒内消失。', note: '“执行”第一次作为判决出现：两半合上就再也分不开。' },
    take: '一条竖条光标', give: '一条水平缝',
    draw(g, c) {
      const s = c.t - HIT[0], k = slam(s), d = 1100 * (1 - k), jolt = recoil(s - 0.07, 18), part = c.p(2) * 34, l = c.layoutOf(0), w = c.shot.words[0]!; person(g, c, 1, { a: 0.9 * clamp(s / 0.05, 0, 1) });
      for (let i = 0; i < 6; i++) for (const q of [-1, 1]) { const v = 500 + 620 * i, e = Math.max(0, s - 0.07); g.line(960 + q * v * e, 0, 960 + q * v * e, H, 1.6, 'cyan', s > 0.07 ? Math.exp(-e * 7) * 0.7 : 0); }
      soften(g, 960, 540, 1640, 250, 0.75 * k); for (const side of [-1, 1]) for (const v of [-1, 1]) { g.push({ x: side * d + jolt, y: v * part }); g.region(0, 'box', 960 + side * 600, 540 + v * 300, 600, 300).clip(0); g.type(l, w.x, w.y, { color: 'ice' }); g.clip('none'); g.pop(); }
      if (s < 0.07) g.box(960, 540, 14 * (1 - k) + 2, 1120, 'ice', 1); else { const r = c.r('chips'), e = s - 0.07; g.line(960 + jolt, 0, 960 + jolt, H, 2, 'ice', Math.exp(-e * 9)); for (let i = 0; i < 150; i++) { const v = (r(i) < 0.5 ? -1 : 1) * (300 + 1500 * r(i, 1)), x = 960 + (r(i, 2) - 0.5) * 420 * e, y = 540 + (v * (1 - Math.exp(-e * 4))) / 4 + v * 0.1 + 500 * e * e; g.disc(x, y, 1 + 2 * r(i, 3), i % 4 ? 'ice' : 'cyan', Math.exp(-e * 3.4)); } } if (part > 0) g.line(150, 540, W - 150, 540, 2.4, 'cyan', c.p(2));
    },
  }),
  shot({
    id: 45, ch: 10, from: HIT[1], to: HIT[2], seed: '8A57E0D3', title: '压合', anchor: { lines: [87, 87], word: WORD },
    words: [word(148.94, 634, 262, { note: '特例：被压扁，竖向从 100% 压到 34%。' })], slot: { lines: [87, 87], x: 960, y: 1010, size: 40, align: 'c', max: 1400 },
    phases: [{ a: 148.94, b: 149.01, ease: '强缓入', what: '两块压板从上下两边砸到水平缝上，把主词压扁' }, { a: beat(323), b: beat(323) + 0.12, ease: '强缓出', what: '压板再收一截，字形又扁一半；第二段轮廓早已熄灭' }, { a: 149.7, b: 149.88, ease: '强缓入', what: '压板合死，只剩一条水平线' }],
    hud: { bl: (c) => `gap:${Math.round(gapAt(c))}px`, br: 'PRESSED' }, look: { hues: ['ice', 'dim'], glow: 0.33, black: 0.35, curve: '白' },
    spec: { layout: '两块压板贯穿全宽，合拢处在画面高 50%；主词夹在中间，宽度占画面 86%。', body: '压板用 45 度斜线填充，间距 30 像素，边线粗 5 像素；间隙由 940 像素收到 150、96、4。', beat: '第 322 拍砸下，第 323 拍再压一次。' },
    take: '一条水平缝', give: '一条水平线',
    draw(g, c) {
      const s = c.t - HIT[1], G = gapAt(c), jolt = recoil(s - 0.07, 14), l = c.layoutOf(0), w = c.shot.words[0]!, cap = 0.71 * w.size, sy = Math.min(1, (G * 0.86) / cap), sx = 1 + 0.07 * (1 - sy); person(g, c, 2, { a: 0.9 });
      for (const v of [-1, 1]) { const y = 540 + (v * G) / 2 + jolt * 0.5, h = v < 0 ? y + 20 : H + 20 - y, top = v < 0 ? -20 : y; g.box(960, top + h / 2, W + 40, h, 'deep', 0.82); hatch(g, -10, top, W + 20, h, 0.5 + 0.3 * Math.exp(-Math.max(0, s - 0.07) * 8)); g.line(-20, y, W + 20, y, 5, 'ice', 1); for (let i = 0; i < 24; i++) g.line(40 + i * 80, y + v * 8, 40 + i * 80, y + v * (i % 4 ? 20 : 34), 2, 'ice', 0.8); }
      g.push({ ox: 960, oy: 540, sx, sy, y: jolt * 0.5 }); g.type(l, w.x, 540 + cap / 2, { color: 'ice', a: 1 - c.k(149.82, 149.88) }); g.pop();
    },
  }),
  shot({
    id: 46, ch: 10, from: HIT[2], to: HIT[3], seed: '91BC4E28', title: '锁定', anchor: { lines: [88, 88], word: WORD },
    words: [word(149.88, 968, 232)], slot: { lines: [88, 88], x: 128, y: 150, size: 40, align: 'l', max: 640 },
    phases: [{ a: 149.88, b: 149.95, ease: '强缓入', what: '水平线跳到举起的手的高度，一条竖线从右侧砸来，准星锁定那只手' }, { a: 149.95, b: 150.2, ease: '强缓出', what: '三圈刻度环依次收缩到位，四个角标扣上' }, { a: beat(325), b: beat(325) + 0.2, ease: '强缓出', what: '刻度环整体再转一格，读数定格' }, { a: 150.6, b: 150.78, ease: '缓入', what: '准星线熄灭，最里面的圆放大' }],
    hud: { bl: 'target:me · parts:9/12', br: 'LOCKED' }, look: { hues: ['ice', 'cyan', 'dim'], glow: 0.33, black: 0.35, curve: '白' },
    spec: { layout: '准星中心在举起的手上，约为 (42%, 26%)；主词在下方，基线在画面高 90%。', body: '两条准星线贯穿画面，粗 2.4；刻度环半径 210、150、92，刻度数 72、36、12；四个角标边长 40。', beat: '第 324 拍锁定，第 325 拍刻度环转一格。', note: '目标是那只还举着的手，不是身体。' },
    take: '一条水平线', give: '一个圆',
    draw(g, c) {
      const s = c.t - HIT[2], k = slam(s), [hx, hy] = outline(c).hand, X = X0 + hx, Y = Y0 + hy, x = lerp(W + 60, X, k), y = lerp(540, Y, k), j = recoil(s - 0.07, 9), off = 1 - c.p(3), turn = 0.13 * c.p(2), big = c.k(150.6, 150.78, '缓入'); person(g, c, 3, { a: 0.95 });
      g.line(-20, y + j, W + 20, y + j, 2.4, 'cyan', off).line(x + j, -20, x + j, H + 20, 2.4, 'cyan', off); [[210, 72, 18], [150, 36, 14], [92, 12, 22]].forEach(([r, n, len], i) => { const e = c.k(149.93 + i * 0.05, 150.08 + i * 0.05, '强缓出'), R = lerp(r! * 4.6, r!, e) * (i === 2 ? 1 + 4.2 * big : 1); if (e <= 0) return; g.arc(X, Y, R, i === 2 ? 4 : 2, 'ice', e * (i === 2 ? 1 : off)); ticks(g, X, Y, R, n!, -len!, 2, i === 1 ? 'cyan' : 'ice', e * off * 0.9, (i % 2 ? -1 : 1) * (turn + 1.4 * (1 - e))); });
      const e = c.k(150.0, 150.12, '强缓出'); for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) { const d = 262 + 200 * (1 - e); g.path([[X + p * d, Y + q * (d - 40)], [X + p * d, Y + q * d], [X + p * (d - 40), Y + q * d]], 4, 'ice', e * off); } g.text('target', X + 290, Y - 40, { size: 30, face: 'm4', track: 0, align: 'l', color: 'dim', a: e * off }); g.text('me', X + 290, Y + 6, { size: 44, face: 'm6', track: 0, align: 'l', color: 'cyan', a: e * off });
      soften(g, 960, 886, 1640, 210, 0.7); c.word(0, { mod: (_, a) => ({ a, dx: j * 0.6 }) });
    },
  }),
  shot({
    id: 47, ch: 10, from: HIT[3], to: HIT[4], seed: '98D3716F', title: '光圈', anchor: { lines: [89, 89], word: WORD },
    words: [word(150.78, 1012, 176)], slot: { lines: [89, 89], x: 128, y: 150, size: 40, align: 'l', max: 420 },
    phases: [{ a: 150.78, b: 150.86, ease: '强缓入', what: '十二片叶片从圆环边缘同时合拢，把人形遮到只剩中间一块' }, { a: beat(327), b: beat(327) + 0.14, ease: '强缓出', what: '光圈再收一档' }, { a: 151.5, b: 151.72, ease: '强缓入', what: '光圈完全闭合，中心只剩一个点' }],
    hud: { bl: (c) => `f/${[1.4, 2.8, 8, 22][c.t < 150.86 ? 0 : c.t < beat(327) ? 1 : c.t < 151.6 ? 2 : 3]} · blades:12`, br: 'CLOSED' }, look: { hues: ['ice', 'dim', 'cyan'], glow: 0.33, black: 0.35, curve: '白' },
    spec: { layout: '光圈圆心 (50%, 43%)，外环半径 440 像素；主词在光圈下方，基线在画面高 94%。', body: '叶片 12 片，描边 2.4，填充为深底色、不透明度 0.94；通光半径由 440 依次收到 236、128、0。', beat: '第 326 拍合拢，第 327 拍再收一档。' },
    take: '一个圆', give: '一个点',
    draw(g, c) {
      const s = c.t - HIT[3], cx = 960, cy = 464, R = 440, j = recoil(s - 0.08, 10), [hx, hy] = outline(c).hand, from = [X0 + hx, Y0 + hy] as const, k = c.k(150.78, 150.86, '强缓入'), open = lerp(lerp(lerp(R, 236, k), 128, c.p(1)), 0, c.p(2)), x = lerp(from[0], cx, k), y = lerp(from[1], cy, k), r0 = lerp(478, R, k); person(g, c, 4, { a: 0.95, x: X0 - 30, y: Y0 - 22, scale: 0.92 });
      const n = 12, spin = 0.55 * (1 - open / R) + 0.1, V = polygon(x, y, Math.max(0.5, open) / Math.cos(Math.PI / n), n, -Math.PI / 2 + spin * 1.8); for (let i = 0; i < n; i++) { const a = V[i]!, b = V[(i + 1) % n]!, d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / d, uy = (b[1] - a[1]) / d, ex = a[0] - x, ey = a[1] - y, B = ex * ux + ey * uy, C = ex * ex + ey * ey - r0 * r0, t = -B + Math.sqrt(Math.max(0, B * B - C)), q: [number, number] = [a[0] + ux * t, a[1] + uy * t], t0 = Math.atan2(q[1] - y, q[0] - x), a2 = V[(i + n - 1) % n]!, d2 = Math.hypot(a[0] - a2[0], a[1] - a2[1]) || 1, vx = (a[0] - a2[0]) / d2, vy = (a[1] - a2[1]) / d2, fx = a2[0] - x, fy = a2[1] - y, B2 = fx * vx + fy * vy, C2 = fx * fx + fy * fy - r0 * r0, t2 = -B2 + Math.sqrt(Math.max(0, B2 * B2 - C2)), q2: [number, number] = [a2[0] + vx * t2, a2[1] + vy * t2]; let t1 = Math.atan2(q2[1] - y, q2[0] - x); while (t1 > t0) t1 -= TAU; const arc: Poly = Array.from({ length: 9 }, (_, m) => { const th = lerp(t0, t1, m / 8); return [x + Math.cos(th) * r0, y + Math.sin(th) * r0] as [number, number]; }); if (open < R - 1) { g.fill([a, ...arc], 'deep', 0.95); g.line(a[0], a[1], q[0], q[1], 2.4, i % 3 ? 'dim' : 'ice', 1); } }
      g.arc(x + j, y, r0, 4, 'ice', 1); ticks(g, x + j, y, r0 + 14, 48, (i) => (i % 4 ? 12 : 24), 2, 'dim', 1, spin); g.path(V, 3, 'ice', open > 2 ? 1 : 0, true); if (c.p(2) > 0.7) g.halo(cx, cy, 70, 'ice', (c.p(2) - 0.7) * 2).disc(cx, cy, 8, 'ice', 1); soften(g, 960, 950, 1300, 150, 0.9); c.word(0, { mod: (_, a) => ({ a, dx: j }) });
    },
  }),
  shot({
    id: 48, ch: 10, from: HIT[4], to: HIT[5], seed: '9F0A8B54', title: '进度', anchor: { lines: [90, 90], word: WORD },
    words: [word(151.72, 610, 262)], slot: { lines: [90, 90], x: 960, y: 1010, size: 40, align: 'c', max: 1400 },
    phases: [{ a: 151.72, b: 151.8, ease: '强缓出', what: '那个点横向炸开成一条空进度条，空心的主词同时出现' }, { a: 151.8, b: 152.42, ease: '分步跳变', what: '进度条分十二格填满，主词随之从左到右变实' }, { a: 152.42, b: 152.66, ease: '缓出', what: '读数停在 100%，撤销一栏变灰' }],
    hud: { bl: (c) => `done:${Math.round((Math.floor(c.p(1) * 12 + 1e-6) / 12) * 100)}% · undo:none`, br: 'COMMITTED' }, look: { hues: ['ice', 'cyan', 'dim'], glow: 0.35, black: 0.35, curve: '白' },
    spec: { layout: '主词居中，进度条在主词下方，两者同宽，宽度占画面 80%；读数在进度条右端下方。', body: '进度条 1536×44 像素，12 格，间隙 6 像素；主词空心描边 3 像素，实心部分用竖直分界线裁切。', beat: '每格 52 毫秒，第 328 拍开始，第 329 拍刚过便填满。', note: '没有取消按钮。' },
    take: '一个点', give: '一根填满的横条',
    draw(g, c) {
      const s = c.t - HIT[4], grow = c.p(0), n = Math.floor(c.p(1) * 12 + 1e-6), L = 192, B = 1536, cell = B / 12, y = 742, x1 = L + n * cell, j = recoil(s - 0.02, 10), w = c.shot.words[0]!, l = c.layoutOf(0); person(g, c, 5, { a: 0.8 }); soften(g, 960, 520, 1640, 250, 0.8);
      g.push({ x: j }); g.type(l, w.x, w.y, { color: 'ice', outline: 3, a: clamp(s / 0.05, 0, 1) }); g.region(0, 'half', x1, 540, 0, 0, 0).clip(0); g.type(l, w.x, w.y, { color: 'ice' }); g.clip('none'); g.box(960, y, (B + 16) * grow, 60, 'deep', 0.9).box(960, y, (B + 16) * grow, 60, 'ice', 1, { stroke: 3 }); for (let i = 0; i < n; i++) g.box(L + (i + 0.5) * cell, y, cell - 6, 44, 'ice', 1); if (n < 12 && grow >= 1) g.line(x1, 400, x1, 772, 3, 'cyan', 1); g.pop();
      const v = Math.round((n / 12) * 100); g.text(`${v}%`, L + B, 830, { size: 48, face: 'm6', track: 0, align: 'r', color: 'ice', a: grow }); g.text('undo', L, 830, { size: 48, face: 'm4', track: 0, align: 'l', color: 'dim', a: grow }); g.line(L - 6, 815, L - 6 + 128 * c.k(152.42, 152.52, '强缓出'), 815, 3, 'ice', 1);
    },
  }),
  shot({
    id: 49, ch: 10, from: HIT[5], to: HIT[6], seed: 'A64D29F1', title: '名单', anchor: { lines: [91, 91], word: WORD },
    words: [word(152.66, 1012, 190)], slot: { lines: [91, 91], x: 960, y: 60, size: 34, align: 'c', max: 1400 },
    phases: [{ a: 152.66, b: 152.74, ease: '强缓出', what: '横条碎成 52 格，每格里站着同一个人' }, { a: 152.78, b: 153.3, ease: '匀速', what: '从四周向中心，一圈一圈熄灭' }, { a: 153.3, b: 153.56, ease: '缓入缓出', what: '只剩正中一个还亮着，格子向它靠拢' }],
    hud: { bl: (c) => `instances:${Math.max(1, Math.round(52 * (1 - c.p(1))))}`, br: 'TERMINATING' }, look: { hues: ['ice', 'dim'], glow: 0.33, black: 0.35, curve: '白' },
    spec: { layout: '13 列 × 4 行的格子铺在画面上方四分之三；主词在下方，基线在画面高 94%。', body: '每格 138×196 像素，人形高约 150 像素；亮时线宽 2、不透明度 1，熄灭后只剩灰色轮廓、不透明度 0.35。', beat: '第 330 拍全部亮起，第 331 拍熄到中心。', note: '群体节点：每一次运行都是一个“我”。' },
    take: '一根填满的横条', give: '一个亮着的人形',
    draw(g, c) {
      const pop = c.p(0), s = c.t - HIT[5], near = c.p(2), f = c.fig('n', () => P.palm, { x: 0, y: 0, size: 176, yaw: 1.28, line: 2, wide: 1.2 }); for (let j = 0; j < 4; j++) for (let i = 0; i < 13; i++) { const x0 = 132 + i * 138, y0 = 138 + j * 200, me = i === 6 && j === 1, d = Math.max(Math.abs(i - 6) / 6.5, Math.abs(j - 1.2) / 2.6) + 0.12 * c.r('order')(j * 13 + i), at = 152.78 + (1 - clamp(d, 0, 1)) * 0.52, off = me ? 0 : c.k(at, at + 0.04, '强缓出'), x = lerp(lerp(x0, 960, 0), x0, pop), y = lerp(742, y0, pop), a = me ? 1 : lerp(1, 0.32, off) * (1 - near * 0.8), flash = me ? 0 : Math.max(0, 1 - Math.abs(c.t - at) / 0.05); g.box(x, y, 130, 188, me ? 'ice' : 'dim', (me ? 1 : 0.55 * (1 - near)) * pop, { stroke: me ? 3 : 1.4 }); if (flash > 0) g.box(x, y, 130, 188, 'ice', 0.35 * flash); g.push({ x, y: y + 4 }); g.figure(f, { a: a * pop, inner: 0, color: off > 0.5 ? 'dim' : 'ice', fill: 0 }); g.pop(); }
      c.word(0, { mod: (_, a) => ({ a, dx: recoil(s, 9) }) });
    },
  }),
  shot({
    id: 50, ch: 10, from: HIT[6], to: HIT[7], seed: 'AD806C3E', title: '括号', anchor: { lines: [92, 92], word: WORD },
    words: [word(153.56, 1012, 190)], slot: { lines: [92, 92], x: 128, y: 150, size: 40, align: 'l', max: 420 },
    phases: [{ a: 153.56, b: 153.64, ease: '强缓入', what: '片头那两道括号弧从画面两侧砸向亮着的人' }, { a: beat(333), b: beat(333) + 0.14, ease: '强缓出', what: '括号再合一寸，夹住轮廓' }, { a: 154.26, b: 154.48, ease: '缓入缓出', what: '两道弧首尾相接，连成一个圆环' }],
    hud: { bl: '(me) -> () · parts:5/12', br: 'ENCLOSED' }, look: { hues: ['ice', 'cyan', 'dim'], glow: 0.35, black: 0.35, curve: '白' },
    spec: { layout: '两道弧左右对称，人形在正中；主词在下方，基线在画面高 94%。', body: '括号弧线粗 16 像素，半径 560，张角 100 度；间距由 1900 收到 760、560 像素。', beat: '第 332 拍合拢，第 333 拍再收一次。', note: '片头的括号是舞台，现在是牢笼。' },
    take: '一个亮着的人形', give: '一个圆环',
    draw(g, c) {
      const s = c.t - HIT[6], k = slam(s, 0.08), half = lerp(lerp(lerp(1150, 380, k), 292, c.p(1)), 400, c.p(2)), join = c.p(2), j = recoil(s - 0.08, 12), cy = 440, R = lerp(560, 400, join), th = lerp((50 / 180) * Math.PI, Math.PI / 2, join); person(g, c, 7, { a: 0.95, x: 990, y: 440, scale: lerp(0.86, 0.62, join) });
      for (const v of [-1, 1]) { const px = 960 + v * (half + j), ox = px - v * R; g.arc(ox, cy, R, 16, 'ice', 1, v > 0 ? -th : Math.PI - th, v > 0 ? th : Math.PI + th); for (let i = 1; i < 4; i++) g.arc(ox + v * i * 26, cy, R, 1.6, 'cyan', 0.6 * (1 - join) * (1 - i * 0.22), v > 0 ? -th : Math.PI - th, v > 0 ? th : Math.PI + th); }
      soften(g, 960, 946, 1500, 160, 0.9); c.word(0, { mod: (_, a) => ({ a, dx: j * 0.7 }) });
    },
  }),
  shot({
    id: 51, ch: 10, from: HIT[7], to: HIT[8], seed: 'B41FD795', title: '棘轮', anchor: { lines: [93, 93], word: WORD },
    words: [word(154.48, 0, 158, { track: 0, note: '沿圆环上缘排成弧形，位置由半径 300 像素的圆给出。' })], slot: { lines: [93, 93], x: 128, y: 150, size: 40, align: 'l', max: 420 },
    phases: [{ a: 154.48, b: 154.56, ease: '强缓入', what: '圆环长出十二个齿，顺时针咬过一格，弧形排列的主词随之转正' }, { a: beat(335), b: beat(335) + 0.1, ease: '强缓入', what: '再咬过一格，棘爪落下，再也倒不回去' }, { a: 155.24, b: 155.42, ease: '缓入', what: '齿轮的十二个齿脱落，成为十二条刻线' }],
    hud: { bl: (c) => `notch:${c.t < 154.52 ? 7 : c.t < beat(335) + 0.05 ? 8 : 9}/12 · reverse:blocked`, br: 'ADVANCED' }, look: { hues: ['ice', 'cyan', 'dim'], glow: 0.33, black: 0.35, curve: '白' },
    spec: { layout: '齿轮圆心 (50%, 52%)，外径约占画面高 92%；主词沿内圈上半部排列；人形在圆心，高约占画面 26%。', body: '齿轮 12 齿，外缘描边 5；内圈半径 210；棘爪在右侧三点钟方向，长 220 像素；第二圈反向小齿轮 24 齿。', beat: '第 334、335 拍各转 30 度，每格 80 毫秒。' },
    take: '一个圆环', give: '十二条刻线',
    draw(g, c) {
      const s = c.t - HIT[7], a1 = slam(s, 0.08), a2 = c.p(1), notch = (a1 + a2 - 2) * (Math.PI / 6), j = recoil(s - 0.08, 0.012, 90) + (a2 >= 1 ? recoil(c.t - beat(335) - 0.1, 0.012, 90) : 0), off = c.p(2), cx = 960, cy = 566, R = 430; g.push({ ox: cx, oy: cy, scale: lerp(0.93, 1, a1) }); const gear: Poly = []; for (let i = 0; i < 12; i++) { const t = (i / 12) * TAU + notch + j; gear.push([cx + Math.cos(t) * R, cy + Math.sin(t) * R], [cx + Math.cos(t) * (R + 64), cy + Math.sin(t) * (R + 64)]); for (let q = 1; q < 9; q++) { const u = t + (q / 9) * (TAU / 12), r = R + 64 * (1 - q / 9) ** 1.0; gear.push([cx + Math.cos(u) * r, cy + Math.sin(u) * r]); } } g.path(gear, 5, 'ice', 1 - off, true); g.arc(cx, cy, 218, 2, 'dim', 1 - off); ticks(g, cx, cy, 218, 60, (i) => (i % 5 ? -10 : -22), 2, 'cyan', 0.8 * (1 - off), -notch * 2); for (let i = 0; i < 12; i++) { const t = (i / 12) * TAU + notch; g.line(cx + Math.cos(t) * (R + 64), cy + Math.sin(t) * (R + 64), cx + Math.cos(t) * (R - 40), cy + Math.sin(t) * (R - 40), 4, 'ice', off); } g.pop();
      const l = c.layoutOf(0), wide = 2.72; place(g, l, (i) => { const t = -Math.PI / 2 + (i / 8 - 0.5) * wide + notch * 0.9 + j, r = 268; return { x: cx + Math.cos(t) * r, y: cy + Math.sin(t) * r, rot: t + Math.PI / 2, a: clamp(s / 0.04, 0, 1) * (1 - off) }; }, { color: 'ice' }); const lift = Math.max(Math.sin(Math.PI * a1), Math.sin(Math.PI * a2)) * 0.13, px = cx + R + 72, py = cy; g.push({ ox: px + 230, oy: py - 90, rot: lift }); g.path([[px + 230, py - 90], [px + 60, py - 40], [px, py], [px + 46, py + 6], [px + 238, py - 62]], 5, 'cyan', 1 - off, true); g.disc(px + 232, py - 78, 9, 'cyan', 1 - off); g.pop(); person(g, c, 8, { x: 972, y: 596, scale: 0.36, a: 1 });
    },
  }),
  shot({
    id: 52, ch: 10, from: HIT[8], to: HIT[9], seed: 'BB92045C', title: '归零', anchor: { lines: [94, 94], word: WORD },
    words: [word(155.42, 438, 262)], slot: { lines: [94, 94], x: 960, y: 1030, size: 36, align: 'c', max: 1400 },
    phases: [{ a: 155.42, b: 155.62, ease: '强缓入', what: '十二个开关从左到右依次砸落，读数由 1 变 0，主词的字母随之一沉' }, { a: 155.62, b: 156.14, ease: '缓出', what: '回弹，静止' }, { a: 156.12, b: 156.34, ease: '强缓入', what: '十二条滑槽向上下拉长，贯穿整个画面' }],
    hud: { bl: (c) => `mask:${Array.from({ length: 12 }, (_, i) => (c.t > 155.42 + i * 0.012 + 0.05 ? '0' : '1')).join('')}`, br: 'CLEARED' }, look: { hues: ['ice', 'cyan', 'dim'], glow: 0.33, black: 0.35, curve: '白' },
    spec: { layout: '主词在上方，竖直中心在画面高 32%；十二个开关等距排在下方，占画面宽 83%。', body: '每个开关：滑槽高 250 像素、宽 6，滑块 84×56 像素；数字为等宽体 60 像素。', beat: '第 336 拍开始，每个开关错开 12 毫秒；第 337 拍滑块轻弹一次。' },
    take: '十二条刻线', give: '十二条竖线',
    draw(g, c) {
      const s = c.t - HIT[8], grow = c.p(2), l = c.layoutOf(0), w = c.shot.words[0]!; person(g, c, 9, { a: 0.75 * (1 - grow) }); soften(g, 960, 345, 1640, 250, 0.7); g.type(l, w.x, w.y, { color: 'ice', per: (q) => { const k = slam(s - q.i * 0.016, 0.05), e = s - q.i * 0.016 - 0.05; return { a: clamp(s / 0.03, 0, 1) * (1 - grow), dy: -46 * (1 - k) + recoil(e, 12, 60) }; } });
      for (let i = 0; i < 12; i++) { const x = 160 + (i + 0.5) * (1600 / 12), k = slam(s - i * 0.012, 0.05), e = s - i * 0.012 - 0.05, top = 610, bot = 860, y = lerp(top, bot, k) + recoil(e, 16, 60) * (k >= 1 ? -Math.abs(Math.sign(1)) : 0) - 7 * Math.exp(-Math.max(0, c.t - beat(337)) * 12) * (c.t > beat(337) ? 1 : 0); g.line(x, lerp(top, -20, grow), x, lerp(bot, H + 20, grow), lerp(6, 2.4, grow), 'dim', 1); g.box(x, y, 84, 56, 'deep', 1 - grow).box(x, y, 84, 56, k >= 1 ? 'dim' : 'ice', 1 - grow, { rad: 8, stroke: 4 }); g.box(x, y, 40, 5, k >= 1 ? 'dim' : 'cyan', 1 - grow); g.text(k >= 1 ? '0' : '1', x, 966, { size: 60, face: 'm6', track: 0, align: 'c', color: k >= 1 ? 'ice' : 'cyan', a: 1 - grow }); }
    },
  }),
  shot({
    id: 53, ch: 10, from: HIT[9], to: HIT[10], seed: 'C268FA17', title: '切片', anchor: { lines: [95, 95], word: WORD },
    words: [word(156.34, 634, 262)], slot: { lines: [95, 95], x: 960, y: 1010, size: 40, align: 'c', max: 1400 },
    phases: [{ a: 156.34, b: 156.42, ease: '强缓入', what: '十二条竖线把整个画面切成长条，相邻的上下错开' }, { a: beat(339), b: beat(339) + 0.1, ease: '强缓出', what: '长条反向再错一次' }, { a: 157.06, b: 157.26, ease: '缓入', what: '错开的切口露出黑底，长条开始弯成圆弧' }],
    hud: { bl: 'slices:12 · offset:+-46px', br: 'SPLIT' }, look: { hues: ['ice', 'cyan', 'dim'], glow: 0.35, black: 0.35, curve: '白' },
    spec: { layout: '主词居中，与人形叠放；十二条等宽长条覆盖全幅。', body: '每条宽 160 像素；先错开 300 像素，再落到 46 像素，第二拍反向；切口线粗 2，冰白色。', beat: '第 338、339 拍各错位一次。' },
    take: '十二条竖线', give: '一组错开的缺口',
    draw(g, c) {
      const s = c.t - HIT[9], k = slam(s, 0.08), flip = c.p(1), out = c.p(2), w = c.shot.words[0]!, pic = c.still('all', 1, (q) => { q.field('c=vec4(DEEP,1.);'); person(q, c, 10, { a: 0.95, since: 9 }); soften(q, 960, 540, 1640, 250, 0.8); q.text(w.text, w.x, w.y, { size: w.size, face: 's6', track: w.track!, align: 'c', color: 'ice' }); }), r = c.r('cut');
      for (let i = 0; i < 12; i++) { const d = i % 2 ? 1 : -1, y = d * (lerp(300, 46, k) * (1 - 2 * flip) + recoil(s - 0.08, 26) * (0.5 + r(i))) + d * 900 * out ** 2, x = i * 160, e = 1.2; g.piece(pic, [[(x - e * 0) / W, 0], [(x + 160) / W, 0], [(x + 160) / W, 1], [x / W, 1]], [[x, y], [x + 160, y], [x + 160, y + H], [x, y + H]], { a: 1 }); g.line(x, 0, x, H, 2, i % 3 ? 'dim' : 'ice', 0.9 * (1 - out)); }
    },
  }),
  shot({
    id: 54, ch: 10, from: HIT[10], to: HIT[11], seed: 'C9B5138D', title: '锁环', anchor: { lines: [96, 96], word: WORD },
    words: [word(157.26, 618, 218)], slot: { lines: [96, 96], x: 128, y: 150, size: 40, align: 'l', max: 420 },
    phases: [{ a: 157.26, b: 157.52, ease: '强缓入', what: '六道圆环各有一个缺口，原本连成一条出路；圆环依次急转，缺口全部错开' }, { a: beat(341), b: beat(341) + 0.12, ease: '强缓出', what: '六道环同时再转一下，锁死' }, { a: 157.84, b: 158.18, ease: '匀速', what: '画面静止，只有一条试探的光线从中心出发，撞在第一道环上' }],
    hud: { bl: 'rings:6 · exits:0', br: 'LOCKED' }, look: { hues: ['ice', 'cyan', 'dim'], glow: 0.33, black: 0.35, curve: '白' },
    spec: { layout: '六道同心圆环，圆心在画面正中，最外一道半径 500 像素；主词横过圆心，宽约占画面 69%。', body: '圆环半径 200–500，间隔 60，线粗 10，缺口 34 度；光线粗 3，主青色。', beat: '第 340 拍起每 40 毫秒锁一道；第 341 拍整体再转一次。' },
    take: '一组错开的缺口', give: '一组同心圆环',
    draw(g, c) {
      const s = c.t - HIT[10], r = c.r('angle'), snap = c.p(1), cx = 960, cy = 540, gap = 0.3; person(g, c, 11, { a: 1, x: X0 - 40, y: Y0 + 60, scale: 0.6 }); for (let i = 0; i < 6; i++) { const R = 200 + i * 60, k = slam(s - i * 0.04, 0.06), e = s - i * 0.04 - 0.06, a = (1.1 + 4.2 * r(i)) * (i % 2 ? 1 : -1) * k + recoil(e, 0.05, 80) + 0.5 * snap * (i % 2 ? -1 : 1); g.arc(cx, cy, R, 10, k >= 1 ? 'ice' : 'cyan', 1, a + gap, a + TAU - gap); }
      const way = 1 - slam(s, 0.06); g.line(cx, cy, W, cy, 3, 'cyan', way); const p = c.p(2); if (p > 0) { const a = -0.42, R = 195 * Math.min(1, p * 3); g.line(cx, cy, cx + Math.cos(a) * R, cy + Math.sin(a) * R, 3, 'cyan', 1); const h = clamp(p * 3 - 1, 0, 1); if (h > 0) g.halo(cx + Math.cos(a) * 195, cy + Math.sin(a) * 195, 26 + 50 * h, 'cyan', 0.8 * (1 - h)); } soften(g, 960, 540, 1420, 210, 0.86); c.word(0, { mod: (_, a) => ({ a, dx: recoil(s - 0.06, 8) }) });
    },
  }),
  shot({
    id: 55, ch: 10, from: HIT[11], to: HIT[12], seed: 'D04E7CB6', title: '擦除', anchor: { lines: [97, 97], word: WORD },
    words: [word(158.18, 634, 262)], slot: { lines: [97, 97], x: 960, y: 1010, size: 40, align: 'c', max: 1400 },
    phases: [{ a: 158.18, b: 158.26, ease: '强缓出', what: '举着的那只手，最后一段轮廓，熄灭' }, { a: 158.3, b: 158.98, ease: '缓入缓出', what: '两条擦除线从上下两边向中间走，走过的一切都没有了' }, { a: 158.98, b: 159.16, ease: '缓出', what: '两条线在正中重合，只剩一条线' }],
    hud: { bl: (c) => (c.t < 158.9 ? `parts:0/12 · left:${Math.round((1 - c.p(1)) * 100)}%` : ''), br: (c) => (c.t < 158.9 ? 'ERASED' : '') }, look: { hues: ['ice', 'cyan', 'dim'], glow: 0.33, black: (c) => 0.35 + 0.65 * c.p(1), curve: '白' },
    spec: { layout: '主词居中；上一镜的圆环留在背景里；两条擦除线贯穿全宽，最后在画面高 50% 处重合。', body: '擦除线粗 3，主青色，各带 160 像素的渐隐拖尾；被擦过的区域为底色。', beat: '第 342 拍最后一段轮廓熄灭；第 344 拍两线重合。', note: '不画死亡：被删掉的是一条轮廓线。' },
    take: '一组同心圆环', give: '一条水平线',
    draw(g, c) {
      const s = c.t - HIT[11], k = c.p(1), half = lerp(560, 0, k), r = stream54(c), l = c.layoutOf(0), w = c.shot.words[0]!; g.region(0, 'box', 960, 540, 1000, Math.max(0.01, half)).clip(0); for (let i = 0; i < 6; i++) { const a = (1.1 + 4.2 * r[i]!) * (i % 2 ? 1 : -1) + 0.5 * (i % 2 ? -1 : 1); g.arc(960, 540, 200 + i * 60, 10, 'dim', 0.55, a + 0.3, a + TAU - 0.3); } person(g, c, 12, { a: 1 }); if (s < 0.6) { const [x, y] = outline(c).hand; g.halo(X0 + x + 20, Y0 + y, 90 + 200 * s, 'ice', 0.7 * Math.exp(-s * 7)); } g.type(l, w.x, w.y, { color: 'ice', a: clamp(s / 0.03, 0, 1), per: () => ({ dx: recoil(s, 12) }) }); g.clip('none');
      for (const v of [-1, 1]) { const y = 540 + v * half; if (k > 0) { g.line(-20, y, W + 20, y, 3, k >= 1 ? 'ice' : 'cyan', 1); if (k < 1) g.field('c=vec4(CYAN,.22*smoothstep(160.,0.,(p.y-K.x)*K.y));', { K: [y, v] }, { x: 0, y: v > 0 ? y : y - 160, w: W, h: 160, add: 1 }); } }
    },
  }),
  shot({
    id: 56, ch: 10, from: HIT[12], to: 161.86, seed: 'D7A36E02', title: '计数', anchor: { lines: [98, 103], word: '1 2 3 4 5 6' },
    words: [1, 2, 3, 4, 5, 6].map((n, i) => ({ text: String(n), x: 520, y: 742, size: 580, track: 0, align: 'c' as const, color: 'ice' as const, from: COUNT[i]!, end: COUNT[i + 1]!, gap: 0, fade: 0.03, ...(i ? {} : { note: '特例：六个数字各占一次，字号 580，超出常规主词范围。' }) })),
    slot: { lines: [98, 103], x: 520, y: 900, size: 44, align: 'c', max: 760 },
    phases: [{ a: 159.16, b: 159.24, ease: '强缓入', what: '水平线缩成一个点：1' }, { a: 159.52, b: 159.6, ease: '强缓出', what: '点拉成一条线段：2' }, { a: 159.94, b: 160.02, ease: '强缓出', what: '外面长出三角形：3' }, { a: 160.44, b: 160.52, ease: '强缓出', what: '外面长出正方形，所有对角线连通：4' }, { a: 160.86, b: 160.94, ease: '强缓出', what: '外面长出五边形与五角星：5' }, { a: 161.34, b: 161.42, ease: '强缓出', what: '外面长出六边形，十五条连线全部接通：6' }, { a: 159.16, b: 161.7, ease: '匀速', what: '整组图形缓慢旋转，每数一下咬一格' }, { a: 161.7, b: 161.86, ease: '强缓入', what: '六边形向中心塌缩' }],
    hud: { bl: (c) => { const n = c.since(COUNT.slice(0, 6)).i + 1; return `n:${n} · edges:${(n * (n - 1)) / 2}`; }, br: 'COUNTING' }, look: { hues: ['ice', 'cyan', 'violet'], glow: 0.35, black: (c) => 1 - 0.7 * c.k(159.16, 160.6), curve: '白' },
    spec: { layout: '数字在左侧三分点，图形圆心在 (67%, 50%)；六个小数字排在画面底部。', body: '第 n 次出现 n 边形，外接圆半径 0、70、135、215、300、395；每个多边形画出全部连线，共 0、1、3、6、10、15 条；线宽 3，新图形主青，旧图形冰白。', beat: '六次计数由歌词时间驱动；每个拍点整组转过 5 度。', note: '六边形就是第 2 镜的护盾。当初的保护，现在是最后一道门。' },
    take: '一条水平线', give: '一个六边形',
    draw(g, c) {
      const { i, s } = c.since(COUNT.slice(0, 6)), cx = 1290, cy = 540, fall = c.p(7), RAD = [0, 70, 135, 215, 300, 395], turn = 0.10 * (c.t - 159.16) + 0.0873 * (c.beats + 1 - c.kick(14) - 345); const back = c.k(159.16, 159.24, '强缓入'); if (back < 1) g.line(lerp(-20, cx, back), 540, lerp(W + 20, cx, back), 540, 3, 'ice', 1);
      g.push({ ox: cx, oy: cy, scale: (1 - fall) ** 1.2 + 0.03, rot: 1.6 * fall }); for (let n = 0; n <= i; n++) { const k = c.k(COUNT[n]!, COUNT[n]! + 0.09, '强缓出'), R = RAD[n]! * lerp(0.4, 1, k) * (1 + 0.04 * Math.exp(-s * 9)), age = c.t - COUNT[n]!, fresh = Math.exp(-age * 2.4), a = 0.55 + 0.45 * fresh, V = polygon(cx, cy, R, Math.max(1, n + 1), -Math.PI / 2 + turn * (n % 2 ? -1 : 1)); if (n === 0) { g.halo(cx, cy, 60 + 60 * fresh, 'ice', 0.5 + 0.4 * fresh).disc(cx, cy, 11, 'ice', 1); continue; } for (let p = 0; p < V.length; p++) for (let q = p + 1; q < V.length; q++) { const rim = q - p === 1 || q - p === V.length - 1; g.line(V[p]![0], V[p]![1], V[q]![0], V[q]![1], rim ? 3.4 : 1.8, fresh > 0.35 ? 'cyan' : 'ice', rim ? a : a * 0.6); } V.forEach(([x, y]) => g.disc(x, y, rimDot(n), 'ice', 1)); if (fresh > 0.05) g.arc(cx, cy, R * (1 + age * 1.6), 2, 'cyan', fresh * 0.6); } g.pop();
      const w = c.shot.words[i]!; soften(g, 520, 540, 560, 560, 0.4); g.text(w.text, w.x, w.y, { size: w.size * (1 + 0.10 * Math.exp(-s * 16)), face: 's6', track: 0, align: 'c', color: 'ice', a: clamp(s / 0.02, 0, 1) * (1 - fall) }); for (let n = 0; n < 6; n++) g.text(String(n + 1), 370 + n * 60, 860, { size: 42, face: 'm4', track: 0, align: 'c', color: n <= i ? 'cyan' : 'dim', a: (n <= i ? 1 : 0.5) * (1 - fall) });
    },
  }),
  shot({
    id: 57, ch: 10, from: 161.86, to: 162.82, seed: 'DEB8512F', title: '命令', anchor: { lines: [104, 104], word: 'EXECUTE' },
    words: [{ text: 'EXECUTE', x: 960, y: 646, size: 300, track: 0.04, align: 'c', color: 'ice', from: 161.86, gap: 0, fade: 0.02, note: '退化：字号由 300 收缩到 64，成为终端里的一条命令。' }],
    slot: { lines: [104, 104], x: 960, y: 940, size: 44, align: 'c', max: 1400 },
    phases: [{ a: 161.86, b: 161.94, ease: '强缓出', what: '塌缩的六边形从中心弹开，变成主词' }, { a: 162.12, b: 162.5, ease: '缓入缓出', what: '主词收缩成一条命令，落到左侧的提示符后面' }, { a: 162.5, b: 162.82, ease: '分步跳变', what: '光标跟上，闪烁两次' }],
    hud: { bl: 'argc:1 · argv:me', br: 'RUN' }, look: { hues: ['ice', 'cyan'], glow: 0.35, black: 0.3, curve: '白 → 紫' },
    spec: { layout: '主词先居中，占画面宽 83%；随后退到左侧三分点，成为一行 64 像素的命令。', body: '六边形外接圆 60 像素起弹开到 1200 像素并消散；提示符与光标为主青色。', beat: '第 350 拍出现；第 352 拍光标闪烁。', note: '同一个词，这一次又变回普通的命令：判决之后，程序还要继续运行。' },
    take: '一个六边形', give: '一条提示行',
    draw(g, c) {
      const s = c.t - 161.86, k = c.p(1), w = c.shot.words[0]!, l = c.layoutOf(0), size = lerp(300, 64, k), ring = c.p(0); for (let i = 0; i < 3; i++) g.path(polygon(lerp(1290, 960, ring), 540, lerp(12, 700 + i * 260, clamp(s / (0.35 + i * 0.12), 0, 1) ** 0.6), 6, -Math.PI / 2 + 0.4 * s), 3, 'cyan', Math.exp(-s * (5 + i * 2)), true); const x = lerp(960, 236 + (l.x1 - l.x0) * 0.5 * (64 / 300), k), y = lerp(646, 562, k); g.push({ ox: x, oy: y, scale: size / 300 }); g.type(l, x, y, { color: 'ice', a: 1 - c.k(162.36, 162.5), per: () => ({ dx: recoil(s, 10) * (1 - k) }) }); g.pop(); const m = c.k(162.34, 162.48); g.text('>', 160, 562, { size: 64, face: 'm6', track: 0, align: 'l', color: 'cyan', a: m }); g.text('execute', 236, 562, { size: 64, face: 'm6', track: 0, align: 'l', color: 'ice', a: m }); if (m > 0 && Math.floor((c.t - 162.5) / 0.115) % 2 === 0) g.box(236 + 7 * 0.6 * 64 + 26, 540, 30, 62, 'cyan', m); void w; void terminal; void layout;
    },
  }),
];
function gapAt(c: Ctx): number { const s = c.t - HIT[1]; return lerp(lerp(lerp(940, 150, slam(s)), 96, c.p(1)), 4, c.p(2)); }
const stream54 = (c: Ctx): number[] => c.once('angle54', () => Array.from({ length: 6 }, (_, i) => c.r('angle')(i)));
const rimDot = (n: number): number => 4 + n * 0.6;
