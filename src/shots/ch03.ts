import { TAU } from '../gfx/exports';
import type { Shot } from '../film';
import { clamp, lerp, prog } from '../core/ease';
import { alive, P } from '../figure/poses';
import { pose } from '../figure/rig';
import { extrude, measure, param, place, polygon } from '../prims';
import { layout, type Poly, textPolys } from '../type/font';
import { shot } from './util';

// Chapter 3: it explains itself with mathematics: a dimension, a circle, a slope, and a border it may approach.
const beat = (n: number): number => 0.298 + n * 0.4615385;
export const surfing = pose({ ...P.float, rot: [0.12, 0, 0], flow: [0, 0.12, -1], spread: 0.25, wave: 0.2, push: [0, -0.7, -0.7], pushAmt: 0.45, flare: 0.1 });
export const striding = pose({ rot: [0.06, 0, 0], chest: [0.04, 0.08, 0], head: [0.02, 0, 0], legL: { at: [0.42, 1.05, 1.5], pole: [0.1, 0, 1], toe: -0.1 }, legR: { at: [-0.42, 1.3, -1.6], pole: [-0.1, 0, 1], toe: 0.6 }, L: { at: [2.5, 9.6, -0.9] }, R: { at: [-2.4, 9.7, 1.5] }, flow: [0, -0.62, -0.78], respond: 0.8, spread: 0.12, wave: 0.1, push: [0, -0.8, -0.6], pushAmt: 0.35 });
const LOOP = (t: number, a: number): [number, number] => { const s = Math.sin(t), c = Math.cos(t), d = 1 + s * s; return [(a * c) / d, (a * s * c) / d]; };
const waveY = (x: number, t: number, a: number): number => 600 - a * Math.cos(((x - 960) / 1080) * TAU - (t - 40.62) * 3.1);
const waveD = (x: number, t: number, a: number): number => a * (TAU / 1080) * Math.sin(((x - 960) / 1080) * TAU - (t - 40.62) * 3.1);

export const CH03: Shot[] = [
  shot({
    id: 10, ch: 3, from: 29.9, to: 33.6, seed: '751E4DA2', title: '升维', anchor: { lines: [12, 14], word: 'DIMENSION' },
    words: [{ text: 'DIMENSION', x: 960, y: 978, size: 230, track: 0.06, align: 'c', color: 'ice', from: 32.86, gap: 0.03, fade: 0.26 }],
    slot: { lines: [12, 14], x: 960, y: 150, size: 46, align: 'c', max: 1500 },
    phases: [{ a: 29.9, b: 30.26, ease: '强缓出', what: '点拉成线' }, { a: beat(65), b: beat(65) + 0.38, ease: '强缓出', what: '线扫成面' }, { a: beat(66), b: beat(66) + 0.5, ease: '强缓出', what: '面推成体' }, { a: beat(68), b: beat(68) + 0.7, ease: '强缓出', what: '体沿第四个方向拉开，成为超立方体，并在四维里翻转' }, { a: 32.86, b: 33.3, ease: '强缓出', what: '主词被同一个灭点拉出厚度' }, { a: 33.3, b: 33.6, ease: '缓入', what: '所有维度收回，只留一条线段' }],
    hud: { bl: (c) => `d:${[0, 1, 2, 3].filter((i) => c.p(i) > 0).length} · v:${2 ** [0, 1, 2, 3].filter((i) => c.p(i) > 0).length}`, br: 'EXTEND' }, look: { hues: ['cyan', 'ice', 'violet'], glow: 0.35, curve: '青白' },
    spec: { layout: '几何体以 (50%, 42%) 为中心，占画面高约 60%；主词在下方居中，基线在画面高 90.5%。', body: '超立方体 16 个顶点、32 条棱，棱宽 2.4；每次升维留下 5 道扫掠残影，线宽 1；顶点旁标注四位二进制坐标，字号 17。', beat: '第 65、66、68 拍各增加一维；其余拍点顶点半径跳一次。', note: '每多一个维度，坐标就多一位。' },
    take: '中心的一个点', give: '一条半径线段',
    draw(g, c) {
      const back = 1 - c.p(5), e = [c.p(0), c.p(1) * back, c.p(2) * back, c.p(3) * back], cx = 960, cy = lerp(540, 452, c.k(29.9, 31)), S = 168, spin = c.k(beat(66), 33.4, '匀速') * back, a1 = spin * 1.25 + 0.0, a2 = 0.42 * c.p(2) * back, a3 = Math.max(0, c.t - beat(68)) * 1.15 * back, a4 = Math.max(0, c.t - beat(68)) * 0.6 * back;
      const map = (v: readonly number[]): [number, number, number] => { let [x, y, z, w] = [v[0]! * e[0]!, v[1]! * e[1]!, v[2]! * e[2]!, v[3]! * e[3]!]; [x, w] = [x * Math.cos(a3) - w * Math.sin(a3), x * Math.sin(a3) + w * Math.cos(a3)]; [y, w] = [y * Math.cos(a4) - w * Math.sin(a4), y * Math.sin(a4) + w * Math.cos(a4)]; const p4 = 1 / (1 - w * 0.29); x *= p4; y *= p4; z *= p4; [x, z] = [x * Math.cos(a1) + z * Math.sin(a1), z * Math.cos(a1) - x * Math.sin(a1)]; [y, z] = [y * Math.cos(a2) - z * Math.sin(a2), y * Math.sin(a2) + z * Math.cos(a2)]; const p3 = 1 / (1 - z * 0.17); return [cx + x * p3 * S, cy + y * p3 * S, p3 * p4]; };
      const V = Array.from({ length: 16 }, (_, i) => [0, 1, 2, 3].map((b) => ((i >> b) & 1 ? 1 : -1))), Q = V.map(map), hue = ['ice', 'cyan', 'cyan', 'violet'] as const;
      // sweep marks: where the shape was while the newest direction was being pulled out
      [0, 1, 2, 3].forEach((d) => { const s = c.shot.phases[d]!, live = c.k(s.a, s.a + 0.1) * (1 - c.k(s.b, s.b + 0.45)); if (live <= 0) return; for (let q = 1; q < 6; q++) for (let i = 0; i < 16; i++) for (let b = 0; b < d; b++) if (!((i >> b) & 1) && i < 2 ** (d + 1)) { const lift = (v: number[]): number[] => v.map((x, k) => (k === d ? -1 + (2 * q) / 6 : x)); const A = map(lift(V[i]!)), B = map(lift(V[i | (1 << b)]!)); if ((i >> d) & 1) continue; g.line(A[0], A[1], B[0], B[1], 1, hue[d]!, live * 0.5); } });
      for (let i = 0; i < 16; i++) for (let b = 0; b < 4; b++) if (!((i >> b) & 1) && e[b]! > 0.002) { if ([0, 1, 2, 3].some((d) => (i >> d) & 1 && e[d]! < 0.002)) continue; const A = Q[i]!, B = Q[i | (1 << b)]!; g.line(A[0], A[1], B[0], B[1], 2.4 * clamp((A[2] + B[2]) / 2, 0.5, 1.7), hue[b]!, clamp(((A[2] + B[2]) / 2 - 0.45) * 1.2, 0.25, 1)); }
      const dim = [0, 1, 2, 3].filter((d) => e[d]! > 0.3).length; for (let i = 0; i < 16; i++) { if ([0, 1, 2, 3].some((d) => (i >> d) & 1 && e[d]! < 0.002)) continue; const q = Q[i]!; g.disc(q[0], q[1], (4.2 + 2.6 * c.beat) * clamp(q[2], 0.5, 1.6), 'ice'); if (i < 2 ** dim && back > 0.9) g.text(i.toString(2).padStart(dim, '0'), q[0] + 12, q[1] - 12, { size: 17, face: 'm4', track: 0, align: 'l', color: 'cyan', a: 0.75 * clamp(q[2], 0.3, 1) }); }
      const label = c.t < beat(65) ? 1 : c.t < beat(66) ? 2 : c.t < beat(68) ? 3 : 4, la = 1 - c.k(32.7, 32.9); g.text(`d = ${label}`, 960, 890, { size: 60, face: 'm4', track: 0.02, align: 'c', color: 'cyan', a: la * c.k(29.95, 30.1) });
      const l = c.layoutOf(0), z = c.p(4) * back; if (z > 0) extrude(g, c.once('polys', () => textPolys(l, 960, 978)), 960, 452, 0.42 * z, 1.2, 'cyan', 0.75 * z, 9); c.word(0, { a: back, mod: (_, a) => ({ a, scale: lerp(0.86, 1, a) }) });
    },
  }),
  shot({
    id: 11, ch: 3, from: 33.6, to: 37.28, seed: '7D9B03E6', title: '圆周', anchor: { lines: [15, 17], word: 'CIRCUMFERENCE' },
    words: [{ text: 'CIRCUMFERENCE', x: 960, y: 640, size: 158, track: 0, align: 'c', color: 'ice', from: 36.3, gap: 0.03, fade: 0.3 }],
    slot: { lines: [15, 17], x: 960, y: 960, size: 46, align: 'c', max: 1500 },
    phases: [{ a: 33.6, b: 34.9, ease: '缓入缓出', what: '线段绕一端转一圈，画出圆' }, { a: beat(76), b: beat(79), ease: '分步跳变', what: '内接多边形每半拍边数翻倍：3、6、12、24、48、96，直到贴住圆' }, { a: 36.05, b: 36.85, ease: '缓入缓出', what: '圆从顶端剪开，展成一条直线' }, { a: 36.3, b: 36.96, ease: '缓出', what: '字母沿圆周依次出现，随圆一起展平' }, { a: 36.8, b: 37.1, ease: '缓出', what: '直线下方标出长度' }],
    hud: { bl: (c) => { const n = 3 * 2 ** Math.max(0, Math.min(5, Math.floor((c.t - beat(76)) / 0.2307692))); return `n:${n} · p:${(n * Math.sin(Math.PI / n)).toFixed(5)}`; }, br: 'UNROLL' }, look: { hues: ['cyan', 'ice', 'violet'], glow: 0.33, curve: '青白' },
    spec: { layout: '圆心 (50%, 46%)，半径 275 像素；展开后成为宽 90% 的水平线，位于画面高 59%，字母立在线上。', body: '圆一条，线宽 2.6；半径线一条；内接多边形依次 6 个，线宽 1.6；圆外刻度 72 条；字母 13 个，沿圆周等距。', beat: '第 76 拍起，每半拍多边形边数翻倍。', note: '圆周长 2πr，展开后正好是画面宽度的 90%。' },
    take: '一条半径线段', give: '一条水平线',
    draw(g, c) {
      const R = 275, cx = 960, cy = lerp(452, 497, c.k(33.6, 34.4, '缓入缓出')), sweep = c.p(0) * TAU, open = c.p(2), kap = (1 - open) / R, L = TAU * R, yb = lerp(cy + R, 640, open), at = (s: number): [number, number, number] => (kap < 1e-6 ? [cx + s, yb, 0] : [cx + Math.sin(kap * s) / kap, yb - (1 - Math.cos(kap * s)) / kap, -kap * s]);
      const from = lerp(190, R, c.k(33.6, 34.0)), a0 = -Math.PI / 2; if (open <= 0) { const n = 160, k = c.p(0); g.path(Array.from({ length: n + 1 }, (_, i) => [cx + Math.cos(a0 + (sweep * i) / n) * R, cy + Math.sin(a0 + (sweep * i) / n) * R] as [number, number]), 2.6, 'cyan', (t) => 0.35 + 0.65 * (k >= 1 ? 1 : t ** 2)); const ra = 1 - c.k(35.4, 35.9), ang = lerp(0, a0, c.k(33.6, 33.9)) * (k > 0 ? 1 : 1) + sweep; g.line(cx, cy, cx + Math.cos(ang) * from, cy + Math.sin(ang) * from, 2, 'ice', ra); g.disc(cx + Math.cos(ang) * from, cy + Math.sin(ang) * from, 6, 'ice', ra).disc(cx, cy, 5, 'ice', ra); g.text('r', cx + Math.cos(ang) * from * 0.5 + 18, cy + Math.sin(ang) * from * 0.5 - 12, { size: 42, face: 'm4', align: 'c', color: 'ice', a: ra * 0.9 }); }
      else g.path(Array.from({ length: 161 }, (_, i) => { const p = at((i / 160 - 0.5) * L); return [p[0], p[1]] as [number, number]; }), 2.6, 'cyan', 1);
      for (let i = 0; i < 72; i++) { const s = (i / 72 - 0.5) * L, p = at(s), th = p[2] + Math.PI / 2, big = i % 6 === 0, on = c.k(33.7 + (((i + 36) % 72) / 72) * 1.15, 33.9 + (((i + 36) % 72) / 72) * 1.15), len = (big ? 26 : 13) * on; g.line(p[0] + Math.cos(th) * 12, p[1] + Math.sin(th) * 12, p[0] + Math.cos(th) * (12 + len), p[1] + Math.sin(th) * (12 + len), big ? 2 : 1.2, big ? 'cyan' : 'dim', on * (big ? 0.9 : 0.8)); }
      const st = (c.t - beat(76)) / 0.2307692, pa = 1 - c.k(36.0, 36.3); for (let i = 0; i < 6; i++) { if (st < i) continue; const n = 3 * 2 ** i, age = c.t - beat(76) - i * 0.2307692, last = i === Math.min(5, Math.floor(st)); g.path(polygon(cx, cy, R, n, a0), last ? 2 : 1.2, last ? 'ice' : 'violet', pa * (last ? clamp(age * 12, 0, 1) : 0.42), true); if (last && n <= 24) for (const v of polygon(cx, cy, R, n, a0)) g.disc(v[0], v[1], 4, 'ice', pa); }
      if (st > 0) g.text(`n = ${3 * 2 ** Math.min(5, Math.floor(st))}`, cx, cy + 18, { size: 54, face: 'm4', track: 0, align: 'c', color: 'cyan', a: pa * clamp(st * 6, 0, 1) });
      const w = c.shot.words[0]!, l = c.once('letters', () => layout(w.text, w)), N = 13; place(g, l, (i) => { const k = prog(c.t, w.from + i * w.gap, w.from + i * w.gap + w.fade), p = at(((i + 0.5) / N - 0.5) * L * 0.985), off = 20; return { x: p[0] + Math.cos(p[2] - Math.PI / 2) * off, y: p[1] + Math.sin(p[2] - Math.PI / 2) * off, rot: p[2], a: k, scale: lerp(0.8, 1, k) }; }, { color: 'ice' });
      const m = c.p(4); if (m > 0) measure(g, cx - L / 2, 742, cx + L / 2, 742, '', 'dim', m, m), g.text('2πr', cx, 800, { size: 56, face: 'm4', align: 'c', color: 'cyan', a: m });
    },
  }),
  shot({
    id: 12, ch: 3, from: 37.28, to: 40.94, seed: '86F25C1D', title: '切线', anchor: { lines: [18, 20], word: 'TANGENT' },
    words: [{ text: 'TANGENT', x: 960, y: 640, size: 216, track: 0.1, align: 'c', color: 'ice', from: 40.2, gap: 0.035, fade: 0.26 }],
    slot: { lines: [18, 20], x: 960, y: 985, size: 46, align: 'c', max: 1500 },
    phases: [{ a: 37.28, b: 38.3, ease: '缓入缓出', what: '直线鼓起，成为行进的正弦波' }, { a: 37.9, b: 39.6, ease: '缓出', what: '沿曲线逐点长出切线，织成包络' }, { a: 38.3, b: 38.9, ease: '缓出', what: '人形落在曲线上，随斜率倾斜前行' }, { a: 40.2, b: 40.7, ease: '缓出', what: '人形到达波峰，斜率归零，字母沿这一条切线排开' }],
    hud: { bl: (c) => `dy/dx:${(-waveD(960, c.t, 190 * c.p(0)) || 0).toFixed(3)} · lines:132`, br: 'SLOPE' }, look: { hues: ['cyan', 'ice', 'violet'], glow: 0.33, trail: 0.25, trailAt: [38, 40.1], curve: '青白' },
    spec: { layout: '波形横贯全宽，中线在画面高 55.5%，振幅 190 像素；人形始终在画面正中的切点上；主词紧贴切线下方。', body: '正弦曲线一条，线宽 3；切线段 132 条，长 360 像素，线宽 1；主切线一条，贯穿全宽；人形高约 330 像素。', beat: '每拍切点亮一次并向两侧各放出一段切线。', note: '主角站在曲线上，脚下永远只碰到一个点。' },
    take: '一条水平线', give: '一条水平线',
    draw(g, c) {
      const A = 190 * c.p(0), y = (x: number): number => waveY(x, c.t, A), d = (x: number): number => waveD(x, c.t, A), env = c.p(1), mid = c.p(2), end = c.p(3), base = lerp(640, 600, c.p(0));
      const n = 132; for (let i = 0; i < n; i++) { const x = -120 + (2160 * (i + 0.5)) / n, near = Math.abs(x - 960) / 1080, k = clamp(env * 1.6 - near, 0, 1); if (k <= 0) continue; const s = d(x), l = Math.hypot(1, s), h = (180 * k) / l, lit = Math.exp(-(((near * 1080 - ((c.t * 2.1667 - 0.6457) % 1) * 620) / 60) ** 2)) * c.k(38.3, 38.6); g.line(x - h, y(x) - s * h + (base - 600), x + h, y(x) + s * h + (base - 600), 1, lit > 0.4 ? 'cyan' : 'violet', (0.34 + 0.5 * lit) * k * (1 - 0.6 * end)); }
      g.path(Array.from({ length: 193 }, (_, i) => [i * 10, y(i * 10) + base - 600] as [number, number]), 3, 'cyan', (t) => Math.min(1, 14 * t, 14 * (1 - t)));
      const s = d(960), Y = y(960) + base - 600, l = Math.hypot(1, s), ux = 1 / l, uy = s / l, ext = mid * 940; g.line(960 - ux * ext, Y - uy * ext, 960 + ux * ext, Y + uy * ext, 2.2, 'ice', mid); g.disc(960, Y, 7 + 4 * c.beat, 'ice', mid); g.halo(960, Y, 90, 'cyan', 0.5 * mid * c.beat);
      const tilt = Math.atan(s) * 0.6, H = 390, f = c.fig('a', (t) => alive(surfing, t, 1), { x: 960 + Math.sin(tilt) * H * 0.455, y: Y - Math.cos(tilt) * H * 0.455, size: H * 1.24, span: 26, mid: 9.5, wide: 1.5, yaw: -1.15, roll: tilt, line: 2.4 }); g.figure(f, { a: mid, inner: 0.35 });
      if (mid > 0 && end < 1) g.text(`f'(x) = ${s <= 0 ? '+' : '−'}${Math.abs(s).toFixed(2)}`, 960, 905, { size: 44, face: 'm4', track: 0, align: 'c', color: 'cyan', a: mid * (1 - end) });
      const w = c.shot.words[0]!, L = c.layoutOf(0); place(g, L, (i) => { const q = L.glyphs[i]!, k = prog(c.t, w.from + Math.abs(i - 3) * w.gap, w.from + Math.abs(i - 3) * w.gap + w.fade), along = (q.x + ((q.o.x0 + q.o.x1) / 2) * L.size) * lerp(1.7, 1, k), off = 186; return { x: 960 + ux * along - uy * off, y: Y + uy * along + ux * off, rot: Math.atan(s), a: k }; }, { color: 'ice' });
    },
  }),
  shot({
    id: 13, ch: 3, from: 40.94, to: 44.54, seed: '8E47A9B3', title: '无穷与极限', anchor: { lines: [21, 23], word: 'LIMIT' },
    words: [{ text: 'LIMIT', x: 180, y: 640, size: 300, track: 0.12, align: 'l', color: 'ice', from: 43.7, gap: 0.05, fade: 0.26 }],
    slot: { lines: [21, 23], x: 960, y: 960, size: 46, align: 'c', max: 1500 },
    phases: [{ a: 40.94, b: 41.64, ease: '缓入缓出', what: '切线两端弯回，闭合成无穷符号' }, { a: 41.5, b: 42.5, ease: '缓入缓出', what: '镜头穿过一层套一层的无穷符号' }, { a: 42.45, b: 42.8, ease: '强缓出', what: '无穷符号拉平成数轴，右侧立起一条界线' }, { a: beat(92), b: 43.7, ease: '分步跳变', what: '人形每步走完剩余距离的一半，身后留下影子' }, { a: 43.7, b: 44.15, ease: '强缓出', what: '主词的笔画延长成边框，把人形关在界线之内' }, { a: 44.3, b: 44.54, ease: '强缓入', what: '边框压扁成一条线' }],
    hud: { bl: (c) => `eps:${(0.5 ** Math.max(0, Math.min(6, Math.floor((c.t - beat(92)) / 0.2307692) + 1))).toFixed(6)}`, br: 'APPROACH' }, look: { hues: ['violet', 'cyan', 'ice'], glow: 0.35, trail: 0.3, trailAt: [41.3, 42.6], curve: '青白' },
    spec: { layout: '前半以画面中心为灭点；后半数轴在画面高 59%，界线在画面宽 78%，人形从左向右逼近；主词左缘留白 9.4%。', body: '无穷符号 12 层，线宽 1 至 4；沿环流动的光点 160 颗；数轴一条，界线一条；人形高约 430 像素，影子 6 个，只留轮廓。', beat: '第 92 拍起每半拍迈一步，步长减半。', note: '可以无限靠近，不一定到达。结局在这里埋下。' },
    take: '一条水平线', give: '一条水平线',
    draw(g, c) {
      const curl = c.p(0), fly = c.p(1), flat = c.p(2), squash = 1 - c.p(5), y0 = 640, X = 1500;
      if (flat < 1) {
        const cy = lerp(410, 520, curl), zoom = fly * 5, a0 = 1 - flat;
        for (let i = 11; i >= 0; i--) { const s = 2.0 ** (zoom - i), only = i === 0 ? 1 : clamp(fly * 6 - i * 0.25, 0, 1); if (s > 9 || s < 0.01) continue; const A = 560 * s, al = clamp((9 - s) / 6, 0, 1) * clamp(s * 6, 0, 1) * only * a0, rot = (i % 2 ? 1 : -1) * 0.10 * fly * Math.log2(1 + i); g.path(param(150, (t) => { const q = LOOP(t * TAU, A), x = q[0] * Math.cos(rot) - q[1] * Math.sin(rot), y = q[0] * Math.sin(rot) + q[1] * Math.cos(rot), u = 960 + 940 * Math.cos(t * TAU); return [lerp(u, 960 + x, curl), lerp(410, cy + y, curl)]; }), clamp(3 * Math.sqrt(s), 1, 5), i % 3 === 0 ? 'cyan' : i % 3 === 1 ? 'violet' : 'ice', al * (i === 0 ? 1 : 0.8)); if (i < 6) for (let k = 0; k < 40; k++) { const t = ((k / 40 + c.t * 0.22 * (i % 2 ? -1 : 1)) % 1) * TAU, q = LOOP(t, A); g.disc(960 + q[0] * Math.cos(rot) - q[1] * Math.sin(rot), cy + q[0] * Math.sin(rot) + q[1] * Math.cos(rot), clamp(3 * Math.sqrt(s), 1, 7), 'ice', al * curl * 0.9 * (k % 4 === 0 ? 1 : 0.45)); } }
      }
      if (flat > 0) {
        g.push({ oy: y0 - 105, ox: 960, sy: Math.max(0.004, squash) }); g.line(96, y0, lerp(960, 1824, flat), y0, 2, 'cyan', flat * 0.9); const T = c.layoutOf(0), top = y0 + T.y0 - 0, up = c.p(4), h = lerp(520, y0 - top, up); g.line(X, y0, X, y0 - h * flat, 3, 'ice', flat); if (up < 1) g.dash(X, y0 - 520, X, 90, 1.4, 'dim', flat * (1 - up), 8, 10);
        const st = Math.floor((c.t - beat(92)) / 0.2307692) + 1, pos = (n: number): number => X - 92 - 1100 * 0.5 ** Math.max(0, n), k = st <= 0 ? 0 : c.k(beat(92) + (st - 1) * 0.2307692, beat(92) + (st - 1) * 0.2307692 + 0.16), x = st <= 0 ? pos(0) : lerp(pos(st - 1), pos(st), k);
        for (let i = 0; i <= Math.min(st, 7); i++) { const q = pos(i) + 92, a = clamp(c.k(42.5 + i * 0.1, 42.7 + i * 0.1), 0, 1) * flat; g.line(q, y0, q, y0 + 22, 1.6, 'violet', a); if (i < 5) g.text(i === 0 ? '0' : `${2 ** i - 1}/${2 ** i}`, q, y0 + 56, { size: 24, face: 'm4', align: 'c', color: 'violet', a }); }
        const H = lerp(500, 236, up), sit = (px: number): { x: number; y: number; size: number; yaw: number; span: number; mid: number; line: number } => ({ x: px, y: y0 - H * 0.4615, size: H, yaw: -1.25, span: 19.5, mid: 9.0, line: 2.2 }); for (let i = Math.max(0, st - 4); i < st; i++) { const f = c.fig('g' + (i % 5), () => striding, sit(pos(i))); g.figure(f, { color: 'violet', a: 0.5 * (1 - up) * flat * (1 - (st - i) * 0.18), inner: 0, fill: 0 }); } const f = c.fig('a', (t) => alive(striding, t, 0.6), sit(x)); g.figure(f, { a: flat, inner: 0.35 });
        if (up > 0) { const b: Poly = [[180 + T.x0, top], [X, top], [X, y0], [180 + T.x0, y0]]; g.line(180 + T.x1, top, lerp(180 + T.x1, X, up), top, 3, 'ice', up).line(180 + T.x0, y0, lerp(180 + T.x0, X, up), y0, 3, 'ice', up).line(180 + T.x0, y0, 180 + T.x0, lerp(y0, top, up), 3, 'ice', up).line(180 + T.x1, top, lerp(180 + T.x1, 180 + T.x0, up), top, 3, 'ice', up); for (let i = 1; i < 7; i++) { const d = 150 * 0.5 ** (i - 1), a = c.k(43.75 + i * 0.07, 43.95 + i * 0.07) * 0.6; g.path(b.map(([p, q], j) => [p + (j === 0 || j === 3 ? -d : d), q + (j < 2 ? -d : d)] as [number, number]), 1.2, 'violet', a, true); } }
        c.word(0, { mod: (_, a) => ({ a, dy: (1 - a) * 30 }) }); g.pop();
      }
    },
  }),
];
