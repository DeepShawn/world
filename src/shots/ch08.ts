import { type Gfx, TAU } from '../gfx/exports';
import type { Ctx, Shot } from '../film';
import { clamp, lerp } from '../core/ease';
import { alive, P } from '../figure/poses';
import { blend as between, type Pose } from '../figure/rig';
import { Cam, ellipse, place, polygon } from '../prims';
import type { Color } from '../gfx/palette';
import { layout, type Poly } from '../type/font';
import { standing } from './ch01';
import { striding } from './ch03';
import { shot } from './util';

// Chapter 8: everything built so far closes into one figure, and then one line of it walks away.
const beat = (n: number): number => 0.298 + n * 0.4615385;
export const touching = (t: number): Pose => alive(P.palm, t, 0.5);
/** The two of them, palm against palm: board centre, height of the pictures, ground. */
export const PAIR = { x: 960, y: 440, size: 720, yaw: 1.28, ground: 764 } as const;
/** Where the raised palm is, measured on the outline itself: offset from the body's axis to the left, and up. */
export const palm = (c: Ctx): [number, number] => c.once('palm', () => { const p = c.contour('palm', () => P.palm, 0, { size: PAIR.size, yaw: PAIR.yaw }), up = p.filter((q) => q[1] < -PAIR.size * 0.12), m = up.reduce((a, b) => (b[0] < a[0] ? b : a)); return [-m[0], m[1]]; });
export const pairX = (c: Ctx): [number, number] => { const d = palm(c)[0]; return [PAIR.x - d - 3, PAIR.x + d + 3]; };
export const pairViews = (c: Ctx, line = 2.8): { you: Parameters<Ctx['fig']>[2]; me: Parameters<Ctx['fig']>[2] } => { const [a, b] = pairX(c), v = { y: PAIR.y, size: PAIR.size, yaw: PAIR.yaw, line }; return { you: { ...v, x: a, flip: true }, me: { ...v, x: b } }; };

const NAMES = 'WORLD  TIME  MEMORY  SPACE  LIMIT  TANGENT  SIGHT  CURRENT  HAPPY  RUN  PURR  STATE  TRANCE  ';
/** The great rose: seven rings, one for each kind of thing the film has built. `on` 0…1 per ring, `rot` its turn away from the locked position. */
export function rose(g: Gfx, c: Ctx, on: (ring: number) => number, rot: (ring: number) => number, o: { a?: number; x?: number; y?: number; hot?: number; mono?: Color } = {}): void {
  const X = o.x ?? PAIR.x, Y = o.y ?? PAIR.y, A = o.a ?? 1, hot = o.hot ?? 0, col = (k: Color): Color => o.mono ?? k, grow = (i: number): number => { const k = on(i); return k >= 1 ? 1 : lerp(0.82, 1, k); };
  let k = on(0); if (k > 0) { const R = 250 * grow(0), r = rot(0); for (let i = 0; i < 60; i++) { const t = (i / 60) * TAU - Math.PI / 2 + r, b = i % 5 === 0; g.line(X + Math.cos(t) * R, Y + Math.sin(t) * R, X + Math.cos(t) * (R - (b ? 26 : 12)), Y + Math.sin(t) * (R - (b ? 26 : 12)), b ? 2.6 : 1.4, col(b ? 'ice' : 'cyan'), A * k * (b ? 0.95 : 0.7)); } g.arc(X, Y, R + 8, 1.6, col('cyan'), A * k * 0.8); }
  k = on(1); if (k > 0) for (let i = 0; i < 4; i++) g.path(polygon(X, Y, 336 * grow(1), 6, -Math.PI / 2 + (i * Math.PI) / 12 + rot(1)), 2, col(i % 2 ? 'violet' : 'cyan'), A * k * (0.62 + 0.3 * hot), true);
  k = on(2); if (k > 0) { const l = c.once('names', () => layout(NAMES, { size: 27, face: 'm4', track: 0 })), n = NAMES.length, R = 372 * grow(2), r = rot(2); place(g, l, (i) => { const t = (i / n) * TAU - Math.PI / 2 + r; return { x: X + Math.cos(t) * R, y: Y + Math.sin(t) * R, rot: t + Math.PI / 2, a: A * k * 0.95 }; }, { color: col('ice') }); }
  k = on(3); if (k > 0) for (const s of [0, 1, 2]) { const r = rot(3) * (s === 1 ? -1 : 1), R = 452 * grow(3); g.path(Array.from({ length: 432 }, (_, i) => { const t = (i / 432) * TAU, q = R + 27 * Math.sin(36 * t + (s * TAU) / 3 + 5 * r); return [X + Math.cos(t + r) * q, Y + Math.sin(t + r) * q] as [number, number]; }), 1.7, col(s === 1 ? 'ice' : 'purple'), A * k * (s === 1 ? 0.75 : 0.5), true); }
  k = on(4); if (k > 0) { const n = 72, R = 610 * grow(4), r = rot(4); for (let i = 0; i < n; i++) { const a = (i / n) * TAU + r, b = ((i + 25) / n) * TAU + r; g.line(X + Math.cos(a) * R, Y + Math.sin(a) * R, X + Math.cos(b) * R, Y + Math.sin(b) * R, 1.1, col('violet'), A * k * (0.32 + 0.22 * hot)); } g.arc(X, Y, R, 1.6, col('violet'), A * k * 0.8); }
  k = on(5); if (k > 0) for (let i = 0; i < 12; i++) { const t = (i / 12) * TAU + rot(5), R = 726 * grow(5), x = X + Math.cos(t) * R, y = Y + Math.sin(t) * R, q = 56; g.arc(x, y, q, 2, col('cyan'), A * k * 0.9); for (let j = 1; j < 4; j++) { g.path(ellipse(x, y, q * Math.abs(Math.cos((j / 4) * Math.PI + c.t * 0.6)), q, 0, 30), 1.1, col('cyan'), A * k * 0.6, true); const v = (j / 4 - 0.5) * 2 * q; g.line(x - Math.sqrt(q * q - v * v), y + v, x + Math.sqrt(q * q - v * v), y + v, 1.1, col('cyan'), A * k * 0.6); } }
  k = on(6); if (k > 0) { const n = 96, r = rot(6); for (let i = 0; i < n; i++) { const t = (i / n) * TAU + r, a = 815 * grow(6), b = 1130, w = 0.05 * Math.sin(Math.PI * ((i % 8) / 8)); g.line(X + Math.cos(t) * a, Y + Math.sin(t) * a, X + Math.cos(t + w) * b, Y + Math.sin(t + w) * b, i % 8 ? 1.3 : 2.6, col(i % 8 ? 'violet' : 'ice'), A * k * (i % 8 ? 0.55 : 0.9), 0); } }
}
/** Darkens the lower part of the picture so that a word can stand there. */
export const shade = (g: Gfx, a: number, from = 740, to = 880): void => { if (a > 0) g.field('c=vec4(DEEP,smoothstep(K.x,K.y,p.y)*K.z);', { K: [from, to, a] }, { y: from, h: 1080 - from }); };

const MODES: readonly (readonly [number, number, number])[] = [[2, 3, 1], [5, 3, -1], [7, 4, 1]], PX = 270;
const wave = (m: number, x: number, y: number): number => { const [p, q, s] = MODES[m]!, a = (x / 1917 + 0) * Math.PI, b = (y / 1080) * Math.PI; return Math.cos(p * a) * Math.cos(q * b) + s * Math.cos(q * a) * Math.cos(p * b); };
const N = 6400;
/** Where every grain lies once it has slid to the still places of each vibration, and last to the lines around the two outlines. */
const grains = (c: Ctx): Float32Array[] => c.once('grains', () => {
  const r = c.r('sand'), out: Float32Array[] = []; let cur = new Float32Array(N * 2); for (let i = 0; i < N; i++) { cur[i * 2] = r(i) * 1900 + 10; cur[i * 2 + 1] = r(i, 1) * 1060 + 10; } out.push(cur);
  for (let m = 0; m < 3; m++) { const nx = new Float32Array(N * 2); for (let i = 0; i < N; i++) { let x = cur[i * 2]! + (r(i, 3 + m) - 0.5) * 150, y = cur[i * 2 + 1]! + (r(i, 6 + m) - 0.5) * 150; for (let s = 0; s < 14; s++) { const u = wave(m, x, y), gx = (wave(m, x + 1, y) - wave(m, x - 1, y)) / 2, gy = (wave(m, x, y + 1) - wave(m, x, y - 1)) / 2, q = gx * gx + gy * gy + 1e-7, k = clamp(1, 0, 26 / (Math.abs(u) / Math.sqrt(q) + 1e-6)); x = clamp(x - (u * gx * k) / q, 4, 1916); y = clamp(y - (u * gy * k) / q, 4, 1076); } nx[i * 2] = x + (r(i, 10) - 0.5) * 7; nx[i * 2 + 1] = y + (r(i, 11) - 0.5) * 7; } out.push(nx); cur = nx; }
  const v = pairViews(c), A = c.away('you', touching, 106.45, v.you), B = c.away('me', touching, 106.45, v.me), d = (x: number, y: number): number => Math.min(A(x, y), B(x, y)), last = new Float32Array(N * 2), ca = c.contour('pair', touching, 106.45, { size: PAIR.size, yaw: PAIR.yaw }, 1200);
  for (let i = 0; i < N; i++) { let x = 960 + (r(i, 16) + r(i, 17) - 1) * 900, y = 60 + r(i, 18) * 720; if (i % 3 === 0) { const j = Math.floor(r(i, 12) * 1200), [a, b] = ca[j]!, me = r(i, 13) < 0.5; x = (me ? v.me.x : v.you.x) + (me ? a : -a); y = PAIR.y + b; } else for (let s = 0; s < 4; s++) { const e = d(x, y), gx = (d(x + 3, y) - d(x - 3, y)) / 6, gy = (d(x, y + 3) - d(x, y - 3)) / 6, k = Math.max(1, Math.round((Math.sqrt(36 + 5.2 * Math.max(0, e)) - 6) / 2.6)), want = ((k * 2.6 + 6) ** 2 - 36) / 5.2, q = gx * gx + gy * gy + 1e-3; x += (gx * (want - e)) / q; y += (gy * (want - e)) / q; } last[i * 2] = x + (r(i, 14) - 0.5) * 3; last[i * 2 + 1] = y + (r(i, 15) - 0.5) * 3; } out.push(last); return out;
});
const HITS = [112.0, 112.92, 113.9, 114.8, 115.72, 116.6];

export const CH08: Shot[] = [
  shot({
    id: 34, ch: 8, from: 103.74, to: 107.4, seed: '38E2A41C', title: '震动', anchor: { lines: [64, 66], word: 'VIBRATION' },
    words: [{ text: 'VIBRATION', x: 960, y: 985, size: 214, track: 0.08, align: 'c', color: 'ice', from: 106.4, gap: 0.03, fade: 0.2 }],
    slot: { lines: [64, 66], x: 960, y: 120, size: 44, align: 'c', max: 1500 },
    phases: [{ a: 103.74, b: 104.4, ease: '缓出', what: '光点落在一块振动的薄板上，薄板以网线的形式起伏' }, { a: beat(226), b: beat(227), ease: '缓入缓出', what: '频率改变，沙粒滑向第二种振型的静止线' }, { a: beat(228), b: beat(229), ease: '缓入缓出', what: '第三种振型，纹路更密；镜头升到薄板正上方' }, { a: beat(230) - 0.2, b: 106.95, ease: '缓入缓出', what: '沙粒最后一次移动，排成两个人的轮廓，和围绕他们的一圈圈等距线' }, { a: 104.4, b: 106.4, ease: '缓入缓出', what: '镜头由斜视转为俯视' }],
    hud: { bl: (c) => `grains:${N} · f:${[261, 440, 783, 1046][clamp(Math.floor((c.t - beat(224)) / 0.923), 0, 3)]}Hz`, br: 'RESONATE' }, look: { hues: ['violet', 'purple', 'ice'], glow: 0.33, curve: '紫' },
    spec: { layout: '薄板铺满全幅；结束时两个人形在画面中央相对而立，合占画面高 58%；主词在下方居中。', body: '沙粒 6400 颗，半径 1.9 像素；薄板网线 34 条，线宽 1.2；振型依次为 (2,3)、(5,3)、(7,4)；最后 2100 颗落在两条轮廓线上，其余落在间距渐宽的等距线上。', beat: '每拍沙粒按所在位置的振幅弹起，静止线上的沙粒不动。', note: '克拉尼图形：沙子只会停在不动的地方。这里不动的地方是两个人。' },
    take: '散开的光点', give: '两个相对的人形',
    draw(g, c) {
      const G = grains(c), rise = c.p(4), ks = [c.p(0), c.p(1), c.p(2), c.p(3)], stage = ks[3]! > 0 ? 3 : ks[2]! > 0 ? 2 : ks[1]! > 0 ? 1 : 0, k = ks[stage]!, cam = new Cam([0, lerp(1.55, 1080 / PX / 2 / Math.tan((20 * Math.PI) / 180), rise), lerp(5.1, 0.001, rise)], [0, 0, lerp(0.15, 0, rise)], 40), amp = 0.30 * (0.35 + 0.65 * c.kick(3)) * (1 - 0.92 * rise), osc = Math.sin(c.t * TAU * 6.5), m = Math.min(2, stage), bed = (x: number, y: number): number => amp * osc * lerp(m > 0 && k < 1 && stage < 3 ? wave(m - 1, x, y) : wave(m, x, y), wave(m, x, y), stage < 3 ? k : 1);
      const net = 0.62 * (1 - c.k(105.6, 106.6)); if (net > 0) { for (let j = 0; j <= 33; j++) { const y = (j / 33) * 1080; cam.path(g, Array.from({ length: 97 }, (_, i) => { const x = (i / 96) * 1920; return [(x - 960) / PX, bed(x, y), (y - 540) / PX]; }), 1.2, 'violet', net * ks[0]!); } }
      const A = G[stage]!, B = G[stage + 1]!, r = c.r('hop'), end = stage === 3 ? k : 0; for (let i = 0; i < N; i++) { const lag = r(i) * 0.35, s0 = clamp((k - lag) / (1 - 0.35), 0, 1), x = lerp(A[i * 2]!, B[i * 2]!, s0), y = lerp(A[i * 2 + 1]!, B[i * 2 + 1]!, s0), u = Math.abs(wave(m, x, y)), hop = (0.30 * u * c.kick(4) * r(i, 1) + 0.5 * Math.sin(s0 * Math.PI) * r(i, 2)) * (1 - 0.6 * rise), q = cam.at([(x - 960) / PX, bed(x, y) + hop, (y - 540) / PX]); if (!q) continue; const line = i % 3 === 0, fade = end > 0 ? lerp(1, y > 770 ? 0 : line ? 1 : 0.95 * Math.exp(-(((x - 960) / 620) ** 2)), end) : 1; if (fade > 0.01) g.disc(q[0], q[1], line && end > 0.5 ? 2.1 : 1.9, line ? 'ice' : i % 3 === 1 ? 'purple' : 'violet', fade * (0.5 + 0.5 * clamp(q[2] / PX, 0, 1)) * ks[0]!); }
      const show = c.k(106.6, 107.2); if (show > 0) { const v = pairViews(c), you = c.fig('you', touching, v.you), a = show; g.figure(you, { color: 'violet', a, inner: 0.2, fill: 0.6 }); const me = c.fig('me', touching, v.me); g.figure(me, { a, inner: 0.3, fill: 0.6 }); } c.word(0, { mod: (q, a) => ({ a, dy: (1 - a) * 20 + 5 * Math.sin(c.t * 60 + q.i * 2.1) * c.kick(4), dx: 3 * Math.sin(c.t * 47 + q.i) * c.kick(4) }) });
    },
  }),
  shot({
    id: 35, ch: 8, from: 107.4, to: 111.04, seed: '3F96C05B', title: '完整', anchor: { lines: [67, 69], word: 'COMPLETE' },
    words: [{ text: 'COMPLETE', x: 960, y: 990, size: 222, track: 0.1, align: 'c', color: 'ice', from: 110.3, gap: 0.0, fade: 0.12 }],
    slot: { lines: [67, 69], x: 960, y: 90, size: 40, align: 'c', max: 1300 },
    phases: [{ a: 107.4, b: 110.34, ease: '缓入缓出', what: '镜头从相触的手掌一路拉远' }, { a: beat(232), b: beat(239), ease: '分步跳变', what: '每一拍长出一圈：时刻、六边形、名字、电流、切线、世界、空间，各自以不同速度旋转' }, { a: 110.0, b: 110.34, ease: '缓入', what: '七圈同时减速，对齐' }, { a: 110.34, b: 111.04, ease: '强缓出', what: '全部锁定，一圈波纹从手掌之间传出，画面第一次完全静止' }],
    hud: { bl: (c) => `rings:${clamp(Math.floor((c.t - beat(232)) / 0.4615385) + 1, 0, 7)}/7 · open:${c.t < 110.34 ? 1 : 0}`, br: 'LOCKED' }, look: { hues: ['violet', 'cyan', 'ice', 'warm'], glow: 0.35, curve: '紫' },
    spec: { layout: '两个人形居中，合占画面高 58%；七圈结构以画面 (50%, 41%) 为圆心，最外圈半径 1130 像素，越出画面；主词在下方居中，背后压暗。', body: '60 根时刻线（半径 250）；4 个六边形（336）；名字一圈 91 个等宽字符（372）；3 条正弦环（452）；72 条弦线（610）；12 个小经纬球（726）；96 条放射线（815–1130）；手掌之间一点暖色。', beat: '每拍长出一圈；第 239 拍前后全部对齐。', note: '全片前半的最高点：之前出现过的每一类图形，在这里各占一圈。' },
    take: '两个相对的人形', give: '两个相对的人形',
    draw(g, c) {
      const out = c.p(0), z = lerp(3.1, 1, out), [, py] = palm(c), lock = c.t >= 110.34, w = [0.9, -0.55, 0.42, -0.5, 0.33, -0.26, 0.16], ang = (i: number): number => { if (lock) return 0; const s = 110.34 - c.t, e = s > 0.34 ? s - 0.17 : (s * s) / 0.68; return -w[i]! * e * 1.6; }, on = (i: number): number => c.k(beat(232 + i), beat(232 + i) + 0.4), pulse = c.p(3), hot = lock ? 1 - 0.75 * pulse : 0.12 * c.beat;
      g.push({ ox: 960, oy: PAIR.y + py, scale: z }); rose(g, c, on, ang, { hot, a: 0.8 + 0.2 * (lock ? 1 - pulse : 0) }); const v = pairViews(c); g.pop(); shade(g, 0.94 * c.k(109.8, 110.3), 780, 850);
      const at = (x: number, y: number): [number, number] => [960 + (x - 960) * z, PAIR.y + py + (y - PAIR.y - py) * z], big = (q: typeof v.you): typeof v.you => { const [x, y] = at(q.x, q.y); return { ...q, x, y, size: q.size * z }; }, you = c.fig('you', touching, { ...big(v.you), wide: 1.4 }); g.figure(you, { color: 'violet', inner: 0.35, fill: 0.92 }); const me = c.fig('me', touching, { ...big(v.me), wide: 1.4 }); g.figure(me, { inner: 0.4, fill: 0.92 });
      const cy = PAIR.y + py; g.halo(960, cy, 150 + 40 * c.beat, 'warm', 0.62).disc(960, cy, 6 + 2 * c.beat, 'warm'); if (lock) for (let i = 0; i < 3; i++) g.arc(960, cy, 40 + (900 - i * 210) * pulse, 3 - i * 0.6, i ? 'ice' : 'warm', (1 - pulse) * 0.9); c.word(0, { mod: (_, a) => ({ a, scale: lerp(1.12, 1, a) }) });
    },
  }),
  shot({
    id: 36, ch: 8, from: 111.04, to: 117.58, seed: '4783FB2E', title: '离开', anchor: { lines: [70, 75], word: 'LEFT' },
    words: [{ text: 'LEFT', x: 960, y: 1000, size: 250, track: 0.08, align: 'c', color: 'ice', from: 111.96, gap: 0.0, fade: 0.05 }],
    slot: { lines: [70, 75], x: 1792, y: 120, size: 44, align: 'r', max: 1100 },
    phases: [{ a: 111.04, b: 112.0, ease: '匀速', what: '完整的画面静止不动' }, ...HITS.map((t, i) => ({ a: t, b: t + 0.42, ease: '强缓出' as const, what: ['紫色的人把手收回，退开一步；最外两圈熄灭；两只手之间拉出一根线', '紫色的人转过身，再退一步；切线熄灭；主词跟着向左移', '开始走；电流熄灭；主词只剩轮廓', '继续走；名字熄灭；线绷直', '走到画面边缘；六边形熄灭', '走出画面；时刻熄灭；线断开，回弹，垂下来'][i]! })), { a: 116.95, b: 117.58, ease: '缓入缓出', what: '留下来的人慢慢放下手，断线滑落到地上' }],
    hud: { bl: (c) => `links:${c.t < HITS[5]! ? 1 : 0} · distance:${Math.round([0, 190, 380, 590, 810, 1040, 9999][c.since(HITS).i + 1]!)}`, br: 'LEAVING' }, look: { hues: ['violet', 'ice', 'black'], glow: 0.33, black: (c) => clamp((c.since(HITS).i + 1) / 6, 0, 1), curve: '紫 → 纯黑' },
    spec: { layout: '留下的人在画面 57% 处，始终不动；离开的人每次向左跨一大步，直到走出画面；主词在下方，随离开的人一起向左移出。', body: '离开者每一步留下一个残影，不透明度逐次减半；两只手之间一根线，由粗 4.5 像素拉到 1.2 像素；背景分六级变为纯黑。', beat: '六个重音各走一步，步与步之间画面完全静止。', note: '全片第一件真正发生的事。主词自己也在离开。' },
    take: '两个相对的人形', give: '人形轮廓',
    draw(g, c) {
      const { i, s } = c.since(HITS), n = i + 1, v = pairViews(c), [hx, hy] = palm(c), cy = PAIR.y + hy, X = [v.you.x, 706, 516, 300, 82, -148, -420], jump = clamp(s / 0.16, 0, 1), ez = 1 - (1 - jump) ** 3, x = n > 0 ? lerp(X[n - 1]!, X[n]!, ez) : X[0]!;
      const gone = (ring: number): number => { const last = [6, 5, 4, 3, 2, 1, 1][ring]! - 1; if (i < last) return 1; if (i > last) return 0; return 1 - c.k(HITS[last]!, HITS[last]! + 0.45); }; rose(g, c, gone, (r) => { const last = [6, 5, 4, 3, 2, 1, 1][r]! - 1; return i >= last ? (r % 2 ? -1 : 1) * 0.2 * c.k(HITS[last]!, HITS[last]! + 0.45, '缓入') : 0; }, { a: 0.8 });
      if (n < 6) shade(g, 0.94 * (1 - n / 6), 780, 850); const gy = PAIR.ground; g.line(-20, gy, 1940, gy, 1.6, 'dim', 0.5 * c.k(112, 112.3));
      const you = [c.fig('y0', touching, v.you), n >= 2 ? c.fig('y1', (t) => alive(standing, t, 0.4), { ...v.you, flip: false, yaw: 1.4 }) : null, n >= 3 ? c.fig('y2', () => striding, { ...v.you, flip: false, yaw: 1.4 }) : null], which = (k: number): number => (k <= 1 ? 0 : k === 2 ? 1 : 2);
      for (let j = Math.max(0, n - 4); j < n; j++) { const a = 0.6 * 0.5 ** (n - j) * (1 - c.k(HITS[5]! + 0.1, HITS[5]! + 0.7)); if (a > 0.01) g.figure({ ...you[which(j)]!, x: X[j]! }, { color: 'violet', a, inner: 0, fill: 0 }); } if (x > -300) g.figure({ ...you[which(n)]!, x }, { color: 'violet', inner: 0.35, fill: 0.92 });
      // the line between the two hands: it stretches, tightens, and breaks
      const h0: [number, number] = [v.me.x - hx, cy], cut = c.t - HITS[5]!, w = lerp(4.5, 1.3, clamp((n - 1 + ez) / 5, 0, 1)); if (n === 0) g.halo(960, cy, 150, 'warm', 0.62 * (1 - c.k(111.7, 112, '缓入'))).disc(960, cy, 7, 'warm', 1 - c.k(111.8, 112, '缓入')); else if (cut < 0) { const hand = (k: number): [number, number] => (k <= 1 ? [X[k]! + hx, cy] : k === 2 ? [X[k]! + 40, PAIR.y + 30] : [X[k]! + 70, PAIR.y + 10]), a = hand(n - 1), b = hand(n), h1: [number, number] = [lerp(a[0], b[0], ez), lerp(a[1], b[1], ez)], sag = [0, 120, 70, 34, 10, 0][n]!, buzz = 26 * Math.exp(-s * 6) * Math.sin(s * 70); g.path(Array.from({ length: 41 }, (_, q) => { const u = q / 40; return [lerp(h0[0], h1[0], u), lerp(h0[1], h1[1], u) + 4 * u * (1 - u) * (sag + buzz * Math.sin(u * Math.PI * 3))] as [number, number]; }), w, (u) => (u < 0.5 ? 'ice' : 'violet'), 1); }
      else { const back = 1 - Math.exp(-cut * 7), L = lerp(620, 300, back), th = Math.PI / 2 + (Math.PI / 2) * Math.exp(-cut * 3.2) * Math.cos(cut * 8.5), curl = 1.5 * Math.exp(-cut * 3.6) * Math.sin(cut * 15); let px = h0[0], py = h0[1]; const rope: Poly = [[px, py]]; for (let q = 1; q <= 40; q++) { const a = th + curl * (q / 40) ** 1.6; px += (Math.cos(a) * L) / 40; py += (Math.sin(a) * L) / 40; rope.push([px, py]); } const fall = Math.max(0, c.t - 116.98), dy = 1500 * fall * fall; g.path(rope.map(([a, b], q) => { const y0 = b + dy, floor = gy - 2 - 9 * Math.abs(Math.sin(q * 0.42)); return y0 < floor ? [a, y0] : [a - (Math.min(1, (y0 - floor) / 260)) * q * 5.2, floor]; }) as Poly, 2.6, 'ice', 1); if (cut < 0.35) { const e = cut / 0.35, x1 = lerp(h0[0] - 640, -200, e); g.path(Array.from({ length: 21 }, (_, q) => [lerp(x1, -260, q / 20), cy + 30 * Math.sin(q * 0.9 + e * 20) * (1 - q / 20)] as [number, number]), 2, 'violet', 1 - e); } }
      const drop = c.p(7), me = c.fig('me', (t) => between(touching(t), alive(standing, t, 0.5), drop), v.me); g.figure(me, { inner: 0.4, fill: 0.92 });
      const wx = [960, 960, 770, 560, 330, 78, -420], at = n > 0 ? lerp(wx[n - 1]!, wx[n]!, ez) : 960; if (n > 0 && at > -400) c.word(0, { mod: (_, a) => ({ a, dx: at - 960, outline: n >= 3 ? [0, 0, 0, 4, 3, 2, 1.4][n] : 0, color: n < 2 ? 'ice' : 'violet' }) });
    },
  }),
  shot({
    id: 37, ch: 8, from: 117.58, to: 119.46, seed: '4E1AD968', title: '孤立', anchor: { lines: [76, 77], word: 'ISOLATION' },
    words: [{ text: 'ISOLATION', x: 960, y: 640, size: 250, track: 0.1, align: 'c', color: 'ice', from: 117.58, gap: 0.0, fade: 0.1 }],
    slot: { lines: [76, 77], x: 960, y: 985, size: 40, align: 'c', max: 1500 },
    phases: [{ a: 117.58, b: 117.95, ease: '强缓出', what: '镜头骤然拉远，人形缩小，正好站进单词里第二个 I 的位置' }, { a: 118.1, b: 119.05, ease: '缓入缓出', what: '其余八个字母向两侧离开，走出画面；人形独自移到中央，继续变小' }, { a: 119.0, b: 119.46, ease: '缓入缓出', what: '轮廓被压扁、拉长，成为一条贯穿画面的竖线' }],
    hud: { bl: () => '', br: '' }, look: { hues: ['ice', 'black'], glow: 0.33, black: 1, curve: '纯黑' },
    spec: { layout: '全黑。主词居中，基线在画面高 59%；人形顶替第二个 I，与字母同高；字母离开后人形停在正中，高约占画面 9%。', body: '主词 8 个字母加一个人形轮廓；最后剩一条竖线，线宽 2.6，贯穿全高。', beat: '不响应节拍。', note: '减熵：左下、右下两处微信息故意留空。英文的“我”就是 I，字母都走了以后，剩下的是人。' },
    take: '人形轮廓', give: '一条竖线',
    draw(g, c) {
      const far = c.p(0), part = c.p(1), thin = c.p(2), [, bx] = pairX(c), l = c.layoutOf(0), q6 = l.glyphs[6]!, w0 = c.shot.words[0]!, ix = w0.x + q6.x + ((q6.o.x0 + q6.o.x1) / 2) * l.size, S1 = (-l.y0 * 20) / 17.4, S = part > 0 ? lerp(S1, 118, part) : lerp(PAIR.size, S1, far), x = part > 0 ? lerp(ix, 960, part) : lerp(bx, ix, far), foot = part > 0 ? lerp(w0.y, 600, part) : lerp(PAIR.ground, w0.y, far), v = { x, y: foot - S * 0.45, size: S, yaw: PAIR.yaw, line: lerp(2.8, 2.2, far) };
      c.word(0, { mod: (q, a) => { const mx = q.x + ((q.o.x0 + q.o.x1) / 2) * l.size - q6.x; return { skip: q.i === 6, a: a * far * (1 - 0.7 * part), dx: Math.sign(mx) * part ** 1.4 * 1750 + mx * part * 0.6 }; } });
      if (thin <= 0) { const f = c.fig('me', (t) => alive(standing, t, 0.4), v); g.figure(f, { inner: 0.4 * (1 - far), fill: 0.5 }); } else { const p = c.once('line', () => c.contour('me', () => standing, 0, { size: 118, yaw: PAIR.yaw }, 260)), cy = foot - S * 0.45; g.path(p.map(([a, b]) => [960 + a * (1 - thin), lerp(cy, 540, thin) + b * lerp(1, 11.5, thin)] as [number, number]), lerp(2.2, 1.3, thin), 'ice', 1, true); }
    },
  }),
];
