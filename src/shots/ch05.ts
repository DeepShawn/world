import { type FigDraw, type Gfx, TAU, W } from '../gfx/exports';
import type { Shot } from '../film';
import { clamp, lerp, prog } from '../core/ease';
import { alive, P } from '../figure/poses';
import { pose, type Pose } from '../figure/rig';
import { Cam, type Node, type P3, param } from '../prims';
import type { Poly } from '../type/font';
import { standing } from './ch01';
import { shot } from './util';

// Chapter 5: a condition, a signal, the reward for it, and the room the reward is given in.
const beat = (n: number): number => 0.298 + n * 0.4615385;
/** Running on the spot, two steps to a beat. */
export const running = (t: number): Pose => { const w = (t - 0.298) * TAU * 1.0833, s = Math.sin(w), c = Math.cos(w); return pose({ pos: [0, 0.32 * Math.abs(c), 0], rot: [0.24, 0, 0], chest: [0.1, 0.22 * s, 0], head: [-0.12, -0.1 * s, 0], legL: { at: [0.42, 1.15 + 1.3 * Math.max(0, c), 2.3 * s], pole: [0.1, 0.1, 1], toe: 0.5 * Math.max(0, c) }, legR: { at: [-0.42, 1.15 + 1.3 * Math.max(0, -c), -2.3 * s], pole: [-0.1, 0.1, 1], toe: 0.5 * Math.max(0, -c) }, L: { at: [2.3, 10.8, -2.0 * s], dir: [0.1, 0.3, 0.9], curl: [0.7, 0.7, 0.8, 0.8, 0.8] }, R: { at: [-2.3, 10.8, 2.0 * s], dir: [-0.1, 0.3, 0.9], curl: [0.7, 0.7, 0.8, 0.8, 0.8] }, flow: [0, -0.18, -1], respond: 1, spread: 0.2, wave: 0.2, flare: 0.15, push: [0, -0.7, -0.75], pushAmt: 0.5, ripple: 0.14 }); };
const bend = (a: readonly [number, number], b: readonly [number, number], t: number): [number, number] => { const m = (a[0] + b[0]) / 2, u = 1 - t; return [u ** 3 * a[0] + 3 * u * u * t * m + 3 * u * t * t * m + t ** 3 * b[0], u ** 3 * a[1] + 3 * u * u * t * a[1] + 3 * u * t * t * b[1] + t ** 3 * b[1]]; };
const DEPTH = 7;
/** The fork that grows out of the two arms of the letter F. */
const fork = (x0: number, ya: number, yb: number): Node[] => { const n: Node[] = [{ x: x0, y: ya, d: 0, up: -1 }, { x: x0, y: yb, d: 0, up: -1 }]; let row = [0, 1]; for (let d = 1; d <= DEPTH - 1; d++) { const next: number[] = []; const c = 2 ** (d + 1); row.forEach((p, i) => { for (let j = 0; j < 2; j++) { n.push({ x: x0 + 150 + (1810 - x0 - 150) * (1 - (1 - d / (DEPTH - 1)) ** 1.35), y: 540 + ((i * 2 + j + 0.5) / c - 0.5) * 900, d, up: p }); next.push(n.length - 1); } }); row = next; } return n; };
/** One nerve impulse, seconds after it was set off. */
const spike = (s: number): number => (s < 0 ? 0 : 1.05 * Math.exp(-(((s - 0.035) / 0.014) ** 2)) - 0.30 * Math.exp(-(((s - 0.10) / 0.045) ** 2)));
/** Box around the listener's one room: handed from shot 23 to 24 to 25. */
const room = (g: Gfx, cam: Cam, w: number, h: number, d: number, a: number, n = 8, inner = 0.4): void => { const f = (x: number, y: number, z: number): P3 => [(x * w) / 2, y * h, (z * d) / 2]; for (let i = 0; i <= n; i++) { const t = (i / n) * 2 - 1, u = i / n, k = i === 0 || i === n ? 1 : inner, lw = i === 0 || i === n ? 2.6 : 1.3, c = i === 0 || i === n ? 'cyan' : 'violet'; cam.line(g, f(t, 0, -1), f(t, 0, 1), lw, c, a * k); cam.line(g, f(t, 1, -1), f(t, 1, 1), lw, c, a * k); cam.line(g, f(t, 0, -1), f(t, 1, -1), lw, c, a * k); cam.line(g, f(-1, 0, t), f(1, 0, t), lw, c, a * k); cam.line(g, f(-1, 1, t), f(1, 1, t), lw, c, a * k); for (const s of [-1, 1]) { cam.line(g, f(s, 0, t), f(s, 1, t), lw, c, a * k); cam.line(g, f(s, u, -1), f(s, u, 1), lw, c, a * k); } cam.line(g, f(-1, u, -1), f(1, u, -1), lw, c, a * k); } };

export const CH05: Shot[] = [
  shot({
    id: 19, ch: 5, from: 59.44, to: 62.06, seed: 'C06D3B7E', title: '如果', anchor: { lines: [32, 33], word: 'IF' },
    words: [{ text: 'IF', x: 128, y: 640, size: 300, track: 0.06, align: 'l', color: 'ice', from: 59.46, gap: 0.12, fade: 0.25 }],
    slot: { lines: [32, 33], x: 128, y: 800, size: 40, align: 'l', max: 620 },
    phases: [{ a: 59.44, b: 59.8, ease: '缓出', what: '中心节点飞到左侧，写出主词' }, { a: 59.7, b: 60.2, ease: '强缓出', what: '字母 F 的两条横臂伸长，成为真与假两条分支' }, { a: 59.95, b: 61.4, ease: '分步跳变', what: '每半拍分叉一次，直到 128 条路' }, { a: 60.3, b: 62.06, ease: '匀速', what: '每拍有一束光从头走到某一条路的尽头，走过的留亮' }],
    hud: { bl: (c) => `depth:${Math.min(7, Math.max(0, Math.floor((c.t - 59.95) / 0.2307692) + 2))} · paths:${2 ** Math.min(7, Math.max(0, Math.floor((c.t - 59.95) / 0.2307692) + 2))}`, br: 'BRANCH' }, look: { hues: ['cyan', 'violet', 'ice'], glow: 0.33, curve: '青白' },
    spec: { layout: '主词靠左，左缘留白 6.7%，基线在画面高 59%；分支从字母 F 的横臂向右展开，占画面宽 65%。', body: '节点 254 个、连线 252 条，层数越深线越细（2.6 至 1 像素）；末端 128 个叶节点；每拍一束亮线。', beat: '每半拍分叉一层；每拍选中一条路。', note: '每说一次“如果”，世界就多出一条路。' },
    take: '中心节点', give: '一排平行的末端',
    draw(g, c) {
      const l = c.layoutOf(0), F = l.glyphs[1]!, x0 = 128 + F.x + F.o.x1 * l.size, cap = F.o.y0 * l.size, ya = 640 + cap + 0.052 * l.size, yb = 640 + cap * 0.49, N = c.once('fork', () => fork(x0 + 90, ya, yb)), arm = c.p(1), fly = c.p(0);
      if (fly < 1) g.disc(lerp(960, 160, fly), lerp(540, 600, fly), lerp(8, 5, fly), 'ice', 1 - fly); g.line(x0 - 30, ya, x0 + 90 * arm, ya, 2.6, 'ice', arm).line(x0 - 60, yb, x0 + 90 * arm, yb, 2.6, 'ice', arm);
      const r = c.r('choice'), pick = Math.floor((c.t - 60.298) / 0.4615385), path = new Map<number, number>(); for (let k = Math.max(0, pick - 2); k <= pick; k++) { let n = N.length - 1 - Math.floor(r(k) * 128); while (n >= 0) { path.set(n, Math.max(path.get(n) ?? 0, k === pick ? 1 : 0.45)); n = N[n]!.up; } } const run = pick >= 0 ? clamp(((c.t - 60.298) % 0.4615385) / 0.3, 0, 1) : 0;
      N.forEach((q, i) => { if (q.up < 0) { g.disc(q.x, q.y, 5, 'ice', arm); g.text(i ? 'false' : 'true', q.x + 6, q.y - 16, { size: 22, face: 'm4', track: 0, align: 'l', color: 'cyan', a: arm * 0.9 }); return; } const born = c.k(59.95 + (q.d - 1) * 0.2307692 + 0.02, 59.95 + (q.d - 1) * 0.2307692 + 0.24, '强缓出'); if (born <= 0) return; const u = N[q.up]!, m = Math.ceil(12 * born), p: Poly = Array.from({ length: m + 1 }, (_, k) => bend([u.x, u.y], [q.x, q.y], (k / m) * born)), on = path.get(i) ?? 0; g.path(p, clamp(2.8 - q.d * 0.28, 1.1, 2.8) + on * 0.9, on > 0.6 ? 'ice' : on > 0 ? 'cyan' : 'violet', on ? 1 : clamp(0.95 - q.d * 0.09, 0.4, 1)); if (born >= 1) g.disc(q.x, q.y, q.d === DEPTH - 1 ? 2.2 : 3, on ? 'ice' : 'cyan', 0.85); if (on >= 1) { const s = run * (DEPTH - 1) - (q.d - 1); if (s > 0 && s < 1) { const z = bend([u.x, u.y], [q.x, q.y], s); g.halo(z[0], z[1], 60, 'cyan', 0.9).disc(z[0], z[1], 6, 'ice'); } } });
      c.word(0);
    },
  }),
  shot({
    id: 20, ch: 5, from: 62.06, to: 65.78, seed: 'C9A4E815', title: '刺激', anchor: { lines: [34, 36], word: 'STIMULUS' },
    words: [{ text: 'STIMULUS', x: 128, y: 396, size: 186, track: 0.05, align: 'l', color: 'ice', from: 62.08, gap: 0.045, fade: 0.22 }],
    slot: { lines: [34, 36], x: 128, y: 516, size: 44, align: 'l', max: 1000 },
    phases: [{ a: 62.06, b: 62.6, ease: '缓入缓出', what: '末端拉成 44 条导线，汇向右侧的人' }, { a: 62.2, b: 63.0, ease: '缓出', what: '人物侧脸轮廓由下而上显出' }, { a: beat(134), b: 65.78, ease: '匀速', what: '每拍所有导线同时送来一次脉冲，下方留下一次神经放电的波形' }, { a: 65.3, b: 65.78, ease: '缓入', what: '脉冲越来越密，波形连成一片' }],
    hud: { bl: (c) => `ch:44 · mV:${(-70 + 110 * Math.max(0, spike(((c.t - 0.298) % 0.4615385) - 0.0))).toFixed(0)}`, br: 'FIRE' }, look: { hues: ['cyan', 'ice', 'violet'], glow: 0.35, curve: '青白' },
    spec: { layout: '主词在左上，波形在左下，基线在画面高 81%；人物侧脸近景在右侧，占画面宽 40%。', body: '导线 44 条，线宽 1.4，汇入头部中心；脉冲为 70 像素长的亮段；波形一条，线宽 3，显示最近 2.6 秒；侧脸轮廓线宽 3。', beat: '每拍一次放电，波峰高 190 像素；最后一小节加倍。', note: '第一次给人物近景，仍然只有轮廓。' },
    take: '一排平行的末端', give: '一次放电',
    draw(g, c) {
      const go = c.p(0), f = c.fig('a', (t) => alive(standing, t, 1), { x: 1470, y: 560, size: 1130, span: 7.6, mid: 13.9, yaw: 1.5, line: 3.2 }), head: [number, number] = [1440, 400], r = c.r('wire');
      for (let j = 0; j < 44; j++) { const y0 = lerp(90 + (j / 43) * 900, 120 + (j / 43) * 860, go), x0 = lerp(1810, -40, go), a = (j / 43 - 0.5) * 2.6, e: [number, number] = [head[0] - Math.cos(a) * 60, head[1] + Math.sin(a) * 60], p: Poly = param(40, (t) => bend([x0, y0], e, t)); g.path(p, 1.4, 'violet', (t) => 0.55 * (0.35 + 0.65 * t)); const dens = c.t > 64.9 ? 2 : 1, ph = (((c.t - 0.298) / 0.4615385) * dens) % 1, s0 = ph * 1.5 - 0.25 - 0.18 * r(j); for (let k = 0; k < 7; k++) { const s = s0 - k * 0.012; if (s < 0 || s > 1) continue; const A = bend([x0, y0], e, s), B = bend([x0, y0], e, Math.max(0, s - 0.012)); g.line(A[0], A[1], B[0], B[1], 3 - k * 0.3, k < 2 ? 'ice' : 'cyan', go * (1 - k / 7)); } }
      const hit = c.beat, near = c.r('cell'); for (let i = 0; i < 26; i++) { const t = near(i) * TAU, d = 20 + 90 * Math.sqrt(near(i, 1)), x = head[0] + Math.cos(t) * d, y = head[1] + Math.sin(t) * d * 0.9, t2 = near((i * 7 + 3) % 26) * TAU, d2 = 20 + 90 * Math.sqrt(near((i * 7 + 3) % 26, 1)); g.line(x, y, head[0] + Math.cos(t2) * d2, head[1] + Math.sin(t2) * d2 * 0.9, 1.2, 'cyan', c.p(1) * (0.25 + 0.6 * hit)); g.disc(x, y, 3.4 + 2 * hit * near(i, 2), 'ice', c.p(1) * (0.5 + 0.5 * hit)); } g.halo(head[0], head[1], 260, 'cyan', 0.55 * hit * c.p(1), 4);
      g.figure(f, { fill: 0, inner: 0.35, reveal: c.p(1), a: 1 });
      const X0 = 128, X1 = 1010, yb = 880, win = 2.6, fam = (t: number): number => { if (t < beat(134) - 0.01) return 0; const d2 = t > 64.9 ? 2 : 1, b = 0.4615385 / d2, s = (t - 0.298) % b; return spike(s) + 0.02 * Math.sin(t * 60); }; g.line(X0, yb, X1, yb, 1.2, 'dim', 0.7); g.path(param(620, (q) => { const t = c.t - win * (1 - q); return [lerp(X0, X1, q), yb - 190 * fam(t)]; }), 3, 'cyan', (q) => clamp(q * 5, 0.1, 1)); g.disc(X1, yb - 190 * fam(c.t), 7, 'ice'); for (let i = 0; i <= 4; i++) g.text(['-70', '-40', '-10', '+20', '+40'][i]!, X0 - 14, yb - i * 47 + 6, { size: 17, face: 'm4', track: 0, align: 'r', color: 'dim', a: 0.9 }); c.word(0);
    },
  }),
  shot({
    id: 21, ch: 5, from: 65.78, to: 66.84, seed: 'D3510FA2', title: '满足', anchor: { lines: [37, 37], word: 'SATISFACTION' },
    words: [{ text: 'SATISFACTION', x: 960, y: 978, size: 180, track: 0.05, align: 'c', color: 'ice', from: 65.82, gap: 0.022, fade: 0.2 }],
    slot: { lines: [37, 37], x: 960, y: 90, size: 40, align: 'c', max: 1500 },
    phases: [{ a: 65.78, b: 66.3, ease: '强缓出', what: '放电绕成一圈，刻度从 0 充到 100%' }, { a: 66.3, b: 66.5, ease: '回弹缓出', what: '圆环闭合的一刻转为暖色，读数到顶' }, { a: 66.5, b: 66.84, ease: '缓出', what: '余波向外散开' }],
    hud: { bl: (c) => `reward:${(c.p(0)).toFixed(3)}`, br: 'FULL' }, look: { hues: ['warm', 'ice', 'cyan'], glow: 0.35, curve: '青白' },
    spec: { layout: '圆环圆心 (50%, 43%)，半径 300 像素，读数在环心；主词在下方居中。', body: '刻度 100 根，长 46 像素；外圈两道，线宽 3；读数字号 190；闭合后 4 道余波。', beat: '圆环在第 143 拍闭合，全片第一次出现暖色。', note: '暖色只留给峰值。' },
    take: '一次放电', give: '圆环',
    draw(g, c) {
      const k = c.p(0), full = c.p(1), out = c.p(2), cx = 960, cy = 462, R = 300, n = Math.round(k * 100); for (let i = 0; i < 100; i++) { const t = -Math.PI / 2 + (i / 100) * TAU, on = i < n, near = clamp(1 - (n - i) / 14, 0, 1), l = on ? 46 + 26 * near * (1 - full) : 16; g.line(cx + Math.cos(t) * R, cy + Math.sin(t) * R, cx + Math.cos(t) * (R - l), cy + Math.sin(t) * (R - l), 5, on ? (full > 0 ? 'warm' : near > 0.5 ? 'ice' : 'cyan') : 'dim', on ? 1 : 0.6); }
      g.arc(cx, cy, R + 22, 3, full > 0 ? 'warm' : 'cyan', 1, -Math.PI / 2, -Math.PI / 2 + TAU * k); g.arc(cx, cy, R + 34, 1.2, 'dim', 0.8); for (let i = 0; i < 4; i++) { const o = clamp(out * 1.4 - i * 0.12, 0, 1); if (o > 0) g.arc(cx, cy, R + 34 + o * (180 + i * 70), 2, 'warm', (1 - o) * 0.8); } g.halo(cx, cy, 420, 'warm', 0.32 * full * (1 - out * 0.6), 3);
      g.text(`${n}%`, cx, cy + 66 + 0, { size: 190 * (1 + 0.06 * Math.sin(full * Math.PI)), face: 's6', track: 0, align: 'c', color: full > 0 ? 'warm' : 'ice' }); c.word(0);
    },
  }),
  shot({
    id: 22, ch: 5, from: 66.84, to: 69.58, seed: 'D8E7624C', title: '快乐与奔跑', anchor: { lines: [38, 39], word: 'HAPPY / RUN' },
    words: [{ text: 'HAPPY', x: 960, y: 700, size: 300, track: 0.12, align: 'c', color: 'ice', from: 66.86, gap: 0.03, fade: 0.2 }, { text: 'RUN', x: 128, y: 480, size: 300, track: 0.1, align: 'l', color: 'ice', from: 68.72, gap: 0.05, fade: 0.2 }],
    slot: { lines: [38, 39], x: 960, y: 985, size: 46, align: 'c', max: 1500 },
    phases: [{ a: 66.84, b: 67.1, ease: '缓出', what: '圆环缩成一颗小球，主词站上地平线' }, { a: beat(144) + 0.23, b: beat(146) + 0.46, ease: '分步跳变', what: '小球每半拍跳到下一个字母，被踩中的字母下沉再弹起，抛物线留在空中' }, { a: 68.3, b: 68.74, ease: '缓入', what: '小球跳下地面，变成播放符号，主词向左飞走' }, { a: 68.6, b: 69.58, ease: '匀速', what: '人形沿地平线奔跑，地面刻度快速后退' }],
    hud: { bl: (c) => `hop:${clamp(Math.floor((c.t - beat(144) - 0.23) / 0.2307692) + 1, 0, 5)}/5 · v:${(c.k(68.6, 69.4) * 9.8).toFixed(1)}`, br: 'PLAY' }, look: { hues: ['ice', 'cyan', 'warm'], glow: 0.33, trail: 0.25, trailAt: [68.4, 69.58], curve: '青白' },
    spec: { layout: '主词居中，站在画面高 65% 的地平线上；后半人形在右侧三分点奔跑，第二个主词在左上。', body: '地平线一条；抛物线 5 段，线宽 2；小球半径 15 像素；播放符号边长 120 像素；人形高约 560 像素；地面刻度 60 根。', beat: '小球每半拍落在一个字母上。', note: '快乐在这里是一条可以计算的抛物线。' },
    take: '圆环', give: '一条提示行',
    draw(g, c) {
      const yb = 700, l = c.layoutOf(0), H8 = 0.2307692, t0 = beat(144) + H8, leave = c.p(2), run = c.k(68.6, 68.95), hx = l.glyphs.map((q) => 960 + q.x + ((q.o.x0 + q.o.x1) / 2) * l.size), top = yb + l.y0 - 15, stops: [number, number][] = [[960, 462], ...hx.map((x) => [x, top] as [number, number]), [1700, yb - 15]], times = [66.84, ...hx.map((_, i) => t0 + i * H8), 68.37], gy = lerp(yb, 880, c.k(68.45, 68.9, '缓入缓出'));
      const seg = clamp(times.findIndex((x) => x > c.t) - 1, 0, times.length - 2), done = c.t >= times[times.length - 1]!, hop = (i: number, k: number): [number, number] => { const a = stops[i]!, b = stops[i + 1]!, h = i === 0 ? 30 : i === 5 ? 260 : 150; return [lerp(a[0], b[0], k), lerp(a[1], b[1], k) - h * 4 * k * (1 - k)]; };
      g.line(0, gy, W, gy, 2.4, 'cyan', c.k(66.84, 67.1)); for (let i = 1; i < 6; i++) { const live = c.t >= times[i]!; if (!live) break; const k = clamp((c.t - times[i]!) / (times[i + 1]! - times[i]!), 0, 1); g.path(param(24, (s) => hop(i, s * k)), 2, i === 5 ? 'warm' : 'cyan', (1 - leave) * 0.8); }
      const pos = done ? stops[6]! : hop(seg, clamp((c.t - times[seg]!) / (times[seg + 1]! - times[seg]!), 0, 1)), R = lerp(300, 15, c.p(0)); if (c.p(0) < 1) g.arc(960, 462, R, 3, 'warm', 1 - c.p(0) * 0.5); if (c.p(0) > 0.6 && run <= 0) g.halo(pos[0], pos[1], 90, 'warm', 0.5).disc(pos[0], pos[1], 15, 'warm');
      c.word(0, { mod: (q, a) => { const s = c.t - times[q.i + 1]!, press = s > 0 ? Math.exp(-s * 9) * Math.cos(s * 26) : 0; return { a: a * (1 - leave), dy: press * 26, dx: -leave * (700 + q.i * 120), scale: 1 - 0.05 * press, color: s > 0 && s < 0.12 ? 'warm' : 'ice' }; } });
      if (run > 0) { const v = c.k(68.6, 69.2, '缓入缓出'), px = lerp(1700, 1360, run), sh = (c.t - 68.6) * 1500; for (let i = 0; i < 60; i++) { const x = W + 60 - ((sh + i * 67) % 4020) * 0.5; g.line(x, gy, x - 26 * v, gy + 22, 2, i % 5 ? 'dim' : 'cyan', run); } const r = c.r('wind'); for (let i = 0; i < 26; i++) { const y = 250 + 600 * r(i), len = 120 + 420 * r(i, 1), x = ((r(i, 2) * 2600 - (c.t - 68.6) * (1800 + 1400 * r(i, 3))) % 2600 + 2600) % 2600 - 300; g.line(x, y, x + len, y, 1.6, 'violet', run * 0.55, 0); }
        const f = c.fig('r', running, { x: px, y: gy - 297, size: 780, span: 22, mid: 9.4, wide: 1.6, yaw: -1.35, line: 2.8 }); g.figure(f, { a: run, inner: 0.35 }); const tri = 70, tx = 900, ty = 372; g.path([[tx - tri * 0.6, ty - tri], [tx + tri * 1.1, ty], [tx - tri * 0.6, ty + tri]], 4, 'warm', run * (1 - c.k(69.3, 69.58)), true); }
      c.word(1, { a: 1 - c.k(69.4, 69.58, '缓入') });
    },
  }),
  shot({
    id: 23, ch: 5, from: 69.58, to: 71.34, seed: 'E14F98B0', title: '运行指令', anchor: { lines: [40, 41], word: 'EXECUTE' },
    words: [{ text: 'EXECUTE', x: 236, y: 610, size: 250, face: 'm6', track: 0, align: 'l', color: 'ice', from: 69.62, gap: 0.05, fade: 0.05 }],
    slot: { lines: [40, 41], x: 128, y: 985, size: 46, align: 'l', max: 1600 },
    phases: [{ a: 69.58, b: 70.0, ease: '匀速', what: '提示符后逐字敲出主词' }, { a: beat(151), b: 71.0, ease: '分步跳变', what: '日志逐行滚出，每行一个结果' }, { a: 70.95, b: 71.34, ease: '强缓入', what: '方块光标膨胀，边框罩住整个画面' }],
    hud: { bl: () => 'pid:1 · tty0', br: 'RUN' }, look: { hues: ['ice', 'cyan', 'dim'], glow: 0.33, curve: '青白' },
    spec: { layout: '一行等宽主词靠左，基线在画面高 56%；上方是命令回显，下方是滚动日志。', body: '提示符一个；主词 7 个等宽字符；光标 150×200 像素；日志 6 行，字号 28。', beat: '每拍滚出一行日志，光标随拍闪烁。', note: '第一种“执行”：普通的运行指令，命令行加光标。' },
    take: '一条提示行', give: '矩形边框',
    draw(g, c) {
      const w = c.shot.words[0]!, n = clamp(Math.floor((c.t - w.from) / w.gap) + 1, 0, 7), grow = c.p(2); g.push({ a: 1 - c.k(71.1, 71.34) }); g.text('>', 128, 610, { size: 160, face: 'm6', align: 'l', color: 'cyan' }); c.word(0, { mod: (_, a) => ({ a }) });
      const L = ['world: loaded', 'args: [me]', 'permission: granted', 'loop: while (you)', 'exit condition: none', 'status: running']; L.forEach((s, i) => { const t = beat(151) + i * 0.2307692 * 0.9; if (c.t >= t) { g.text(s, 236, 716 + i * 44, { size: 28, face: 'm4', track: 0, align: 'l', color: i === 4 ? 'violet' : 'ice', a: 0.9 }); g.text('ok', 1500, 716 + i * 44, { size: 28, face: 'm4', track: 0, align: 'r', color: 'cyan' }); g.dash(760, 708 + i * 44, 1440, 708 + i * 44, 1.4, 'dim', 0.8, 3, 9); } }); g.text('tty0  130 bpm  00:01:09', 236, 330, { size: 28, face: 'm4', track: 0, align: 'l', color: 'dim' }); g.pop();
      const cx = 236 + n * 150 + 78, blink = grow > 0 || c.t < 70 || (c.t - 0.298) % 0.4615385 < 0.24; if (blink) g.box(lerp(cx, 960, grow), lerp(520, 540, grow), lerp(136, 1720, grow), lerp(212, 968, grow), 'cyan', 1, { stroke: grow > 0.02 ? lerp(40, 3, Math.min(1, grow * 1.6)) : 0 });
    },
  }),
  shot({
    id: 24, ch: 5, from: 71.34, to: 73.2, seed: 'E8B05D37', title: '房间', anchor: { lines: [41, 42], word: 'TRAPPED' },
    words: [{ text: 'TRAPPED', x: 960, y: 300, size: 200, track: 0.14, align: 'c', color: 'ice', from: 71.36, gap: 0.04, fade: 0.22 }],
    slot: { lines: [41, 42], x: 960, y: 992, size: 46, align: 'c', max: 1500 },
    phases: [{ a: 71.34, b: 71.7, ease: '强缓出', what: '矩形边框向后退，拉出一间线框房间，人形站在里面' }, { a: beat(154), b: 73.2, ease: '分步跳变', what: '每拍四面墙同时向内跳一格，最后停在手掌前' }, { a: 72.2, b: 72.7, ease: '缓出', what: '人形侧身抬手，抵住逼近的墙' }],
    hud: { bl: (c) => `room:${lerp(9, 1.6, clamp((c.t - 71.375) / 1.85, 0, 1)).toFixed(1)}m`, br: 'CLOSED' }, look: { hues: ['cyan', 'violet', 'ice'], glow: 0.33, curve: '青白' },
    spec: { layout: '一点透视，灭点 (50%, 52%)；人形居中，高约占画面 44%；主词在上方。', body: '房间 12 条外棱，线宽 2.6；六面各 8×8 网格，线宽 1.3；人形高约 480 像素。', beat: '第 154、155、156、157 拍各收紧一次。', note: '满足之后才发现，这是一间房。' },
    take: '矩形边框', give: '人形与边框',
    draw(g, c) {
      const back = c.p(0), n = clamp(Math.floor((c.t - beat(154)) / 0.4615385 + 1e-6) + 1, 0, 4), k = n > 0 ? c.k(beat(154) + (n - 1) * 0.4615385, beat(154) + (n - 1) * 0.4615385 + 0.2, '强缓出') : 0, S = [1, 0.62, 0.36, 0.17, 0.045], s = lerp(S[Math.max(0, n - 1)]!, S[n]!, k), cam = new Cam([0, 1.2, 5.6], [0, 1.0, 0], 46), h = Math.max(2.02, 4.4 * s + 0.6);
      room(g, cam, 11 * s + 0.42, h, 8 * s + 0.5, back, 8, 0.42); const q = cam.at([0, 0, 0])!, hand = c.p(2), who = c.once('hold', () => ({ a: standing, b: P.palm })); const f = c.fig('a', (t) => { const m = prog(t, 72.2, 72.7, '缓入缓出'); return alive(m <= 0 ? who.a : m >= 1 ? who.b : { ...who.b, L: { ...who.b.L, at: [lerp(2.72, 1.25, m), lerp(8.92, 13.7, m), lerp(0.28, 2.95, m)] } }, t, 1); }, { x: q[0], y: q[1] - q[2] * 1.72 * 0.4615, size: q[2] * 1.72 * 1.176, yaw: 1.3, line: 2.8 }); g.figure(f, { a: back, inner: 0.4 }); if (hand > 0) { const p: [number, number] = [q[0] - q[2] * 0.33, q[1] - q[2] * 1.42]; for (let i = 0; i < 3; i++) { const e = clamp(hand * 1.5 - i * 0.25, 0, 1); if (e > 0 && e < 1) g.arc(p[0], p[1], 12 + e * 90, 2, 'cyan', 1 - e); } } c.word(0, { a: 1 });
    },
  }),
  shot({
    id: 25, ch: 5, from: 73.2, to: 74.2, seed: 'EF9C1A63', title: '模拟', anchor: { lines: [43, 43], word: 'SIMULATION' },
    words: [{ text: 'SIMULATION', x: 960, y: 620, size: 232, track: 0.05, align: 'c', color: 'ice', from: 73.24, gap: 0.028, fade: 0.2 }],
    slot: { lines: [43, 43], x: 960, y: 992, size: 46, align: 'c', max: 1500 },
    phases: [{ a: 73.2, b: 74.0, ease: '强缓出', what: '镜头急退，同一间房排成无数个格子' }, { a: 73.24, b: 73.7, ease: '缓出', what: '主词横跨所有格子出现' }, { a: 73.95, b: 74.2, ease: '缓入', what: '其余格子熄灭，只留轮廓线' }],
    hud: { bl: (c) => `instances:${Math.round(1 + c.p(0) * 624)}`, br: 'NESTED' }, look: { hues: ['cyan', 'violet', 'ice'], glow: 0.33, curve: '青白' },
    spec: { layout: '格子铺满画面，中心格与上一镜的房间重合；主词居中，背后有一条压暗的横带。', body: '格子 25×25，画面内可见约 170 个，框线宽 1.4；每格一具相同的人形；主词 10 个字母。', beat: '第 158 拍急退，第 159 拍全部格子亮度跳一次。', note: '这间房只是许多次运行里的一次。' },
    take: '人形与边框', give: '轮廓线',
    draw(g, c) {
      const z = Math.exp(lerp(0, Math.log(0.112), c.p(0))), out = c.p(2), cw = 1180, ch = 700, f = c.fig('a', () => P.palm, { x: 960, y: 560, size: 700, yaw: 1.3, line: 2.8 * Math.min(2.6, 1 / Math.sqrt(z)) }), nx = Math.min(12, Math.ceil(960 / (cw * z))), ny = Math.min(12, Math.ceil(540 / (ch * z))); const draw = (F: FigDraw, x: number, y: number, a: number, col: 'ice' | 'violet' | 'cyan'): void => { g.figure({ ...F, x, y: y + 10 * z, hw: F.hw * z, hh: F.hh * z }, { a, color: col, inner: z > 0.4 ? 0.35 : 0 }); };
      for (let j = -ny; j <= ny; j++) for (let i = -nx; i <= nx; i++) { const x = 960 + i * cw * z, y = 540 + j * ch * z, mid = !i && !j, a = (mid ? 1 : 0.85 * (1 - out)) * (0.75 + 0.25 * c.beat); if (Math.abs(x - 960) > 960 + cw * z || Math.abs(y - 540) > 540 + ch * z) continue; g.box(x, y, cw * z * 0.94, ch * z * 0.92, mid ? 'ice' : 'cyan', a * 0.8, { stroke: 1.6 }); draw(f, x, y, a, mid ? 'ice' : 'violet'); }
      g.box(960, 540, W, 250, 'deep', 0.78 * c.p(1) * (1 - out)); c.word(0, { a: 1 - c.k(74.0, 74.2, '缓入') });
    },
  }),
];
