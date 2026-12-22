import { TAU } from '../gfx/exports';
import type { Shot } from '../film';
import { clamp, lerp } from '../core/ease';
import { alive, P } from '../figure/poses';
import { Cam, cover, lens, type P3 } from '../prims';
import { layout, textPolys } from '../type/font';
import { standing } from './ch01';
import { shot } from './util';

// Chapter 4: it tries out having senses: a current, an eye, a balance, a past, a second body.
const beat = (n: number): number => 0.298 + n * 0.4615385;
const NX = 217, NY = 46, RX = 96, RW = 1728, RY = 176, RH = 640;
const still = (t: number): ReturnType<typeof alive> => alive(standing, t, 0.8);

export const CH04: Shot[] = [
  shot({
    id: 14, ch: 4, from: 44.54, to: 47.86, seed: '9360D1F8', title: '交流与直流', anchor: { lines: [24, 25], word: 'AC / DC' },
    words: [{ text: 'AC', x: 960, y: 716, size: 620, track: 0.08, align: 'c', color: 'cyan', from: beat(100), gap: 0.06, fade: 0.2, note: '由线阵的振动拼出，字号为特例' }, { text: 'DC', x: 960, y: 716, size: 620, track: 0.08, align: 'c', color: 'ice', from: beat(102), gap: 0.0, fade: 0.12, note: '由线阵的平移拼出，字号为特例' }],
    slot: { lines: [24, 25], x: 960, y: 992, size: 44, align: 'c', max: 1500 },
    phases: [{ a: 44.54, b: 45.2, ease: '强缓出', what: '一条线分成 46 条平行线' }, { a: 45.0, b: beat(100), ease: '缓入缓出', what: '电流经过，线阵在人形范围内振动，显出一具身体' }, { a: beat(100), b: beat(101), ease: '缓出', what: '振动区域换成交流符号，线条成为行波' }, { a: beat(101), b: beat(101) + 0.2, ease: '回弹缓出', what: '开关拨向另一侧' }, { a: beat(102), b: beat(102) + 0.12, ease: '硬切', what: '振动停止，同样的线整体抬高一格，显出直流符号' }],
    hud: { bl: () => 'lines:46 · f:50Hz', br: 'SWITCH' }, look: { hues: ['cyan', 'ice', 'violet'], glow: 0.35, curve: '青白' },
    spec: { layout: '线阵占画面宽 90%、高 59%，两组主词先后出现在同一位置；开关符号在正下方，画面高 85%。', body: '水平线 46 条，线宽 1.6，每条 217 个采样点；交流区振幅 8.5 像素、波长 46 像素；直流区整体上移 8 像素；开关由 2 个触点、1 个支点、1 根拨杆组成。', beat: '第 100 拍显出 AC，第 101 拍拨动开关，第 102 拍显出 DC。', note: '交流是振动，直流是不变的偏移。同一组线，两种活法。' },
    take: '一条水平线', give: '一组水平线',
    draw(g, c) {
      const split = c.p(0), who = c.on(45.0, beat(100) + 0.12, 0.3), ac = c.k(beat(100), beat(100) + 0.16) * (1 - c.k(beat(101) + 0.1, beat(102) - 0.05)), dc = c.p(4);
      const body = c.covered('b', () => P.palm, 45.6, { x: 960, y: 500, size: 700, span: 18.4, mid: 8.7, yaw: 1.25 }), M = c.once('masks', () => { const o = { size: 620, track: 0.08, align: 'c' as const }; return { A: cover(textPolys(layout('AC', o), 960, 716), RX, RY, RW, RH, NX, NY), D: cover(textPolys(layout('DC', o), 960, 716), RX, RY, RW, RH, NX, NY), B: Float32Array.from({ length: NX * NY }, (_, k) => body(RX + ((k % NX) / (NX - 1)) * RW, RY + (Math.floor(k / NX) / (NY - 1)) * RH)) }; });
      for (let j = 0; j < NY; j++) { const y0 = RY + (j / (NY - 1)) * RH, y = lerp(640, y0, split), row = j * NX, m = (i: number): [number, number, number] => { const s = (q: ArrayLike<number>): number => (q[row + Math.max(0, i - 1)]! + 2 * q[row + i]! + q[row + Math.min(NX - 1, i + 1)]!) / 4; return [s(M.B) * who, s(M.A) * ac, M.D[row + i]! * dc]; }; const v = Array.from({ length: NX }, (_, i) => m(i));
        const p = v.map(([b, a, d], i) => { const x = RX + (i / (NX - 1)) * RW, pulse = Math.exp(-(((x - ((c.t * 2600 + j * 90) % 2600) + 300) / 60) ** 2)) * 3 * split; return [x, y + b * 8 * Math.sin((x / 40 - c.t * 7 + j * 0.13) * TAU) + a * 9 * Math.sin((x / 46 - c.t * 6) * TAU) - d * 8 + pulse * Math.sin(x * 0.2)] as [number, number]; });
        g.path(p, 1.7, (_, i) => { const q = v[Math.min(NX - 1, i)]!; return q[2] > 0.5 ? 'ice' : q[1] > 0.3 ? 'cyan' : q[0] > 0.4 ? 'ice' : 'violet'; }, (_, i) => { const q = v[Math.min(NX - 1, i)]!; return 0.42 + 0.58 * Math.max(q[0], q[1], q[2]); }); }
      const s = c.k(45.2, 45.6), up = c.p(3), ang = lerp(-0.42, 0.42, up), px = 860, py = 912; g.line(px - 150, py, px, py, 2.4, 'cyan', s).disc(px, py, 6, 'ice', s).line(px, py, px + Math.cos(ang) * 150, py + Math.sin(ang) * 150, 4, 'ice', s); for (const [i, n] of ['AC', 'DC'].entries()) { const y = py + (i ? 62 : -62), on = i === (up > 0.5 ? 1 : 0); g.disc(px + 146, y, 6, on ? 'ice' : 'dim', s).line(px + 152, y, px + 260, y, 2.4, on ? 'cyan' : 'dim', s); g.text(n, px + 282, y + 11, { size: 30, face: 'm4', align: 'l', color: on ? 'ice' : 'dim', a: s }); }
    },
  }),
  shot({
    id: 15, ch: 4, from: 47.86, to: 49.76, seed: '9B1E6F04', title: '视觉', anchor: { lines: [26, 26], word: 'SIGHT' },
    words: [{ text: 'SIGHT', x: 960, y: 985, size: 168, track: 0.32, align: 'c', color: 'ice', from: 48.3, gap: 0.04, fade: 0.2 }],
    slot: { lines: [26, 26], x: 960, y: 130, size: 46, align: 'c', max: 1500 },
    phases: [{ a: 47.86, b: 48.22, ease: '缓入缓出', what: '46 条线并成一条' }, { a: 48.28, b: 48.62, ease: '回弹缓出', what: '线从中间裂开，睁成一只眼' }, { a: 48.4, b: 49.1, ease: '缓出', what: '虹膜纤维向外长出，瞳孔里映着人形' }, { a: 49.14, b: 49.34, ease: '强缓入', what: '眼睑合上，主词只剩轮廓' }],
    hud: { bl: (c) => `iris:240 · pupil:${(84 + 10 * c.beat).toFixed(0)}px`, br: 'OPEN' }, look: { hues: ['cyan', 'ice', 'violet'], glow: 0.35, curve: '青白' },
    spec: { layout: '眼形居中，宽占画面 68%，最高处占画面高 56%；主词在正下方。', body: '上下眼睑两段圆弧，线宽 3.4；睫毛 41 根；虹膜半径 236 像素，纤维 240 根；瞳孔半径 84 像素，其中人形高 130 像素。', beat: '每拍瞳孔放大 10 像素后收回。', note: '睁开和闭上都落在歌词的词头上。' },
    take: '一组水平线', give: '一条水平线',
    draw(g, c) {
      const join = c.p(0), open = c.p(1) * (1 - c.p(3)), grow = c.p(2), h = 302 * open, a = 650, cy = 512; if (join < 1) for (let j = 0; j < NY; j++) { const y = lerp(RY + (j / (NY - 1)) * RH, cy, join); g.line(lerp(RX, 960 - a, join), y, lerp(RX + RW, 960 + a, join), y, 1.7, 'cyan', 0.45); }
      const [up, lo] = lens(960, cy, a, h); if (h > 1) {
        g.region(0, 'lens', 960, cy, a, h).clip(0); const R = 236, pr = 84 + 10 * c.beat, r = c.r('iris'); g.halo(960, cy, 420, 'cyan', 0.22, 3);
        for (let i = 0; i < 240; i++) { const t = (i / 240) * TAU + 0.012 * Math.sin(c.t * 2 + i), i0 = pr + 6 + 14 * r(i), i1 = lerp(i0, R - 12 * r(i, 1) - (i % 4 === 0 ? 0 : 40 * r(i, 2)), grow); g.line(960 + Math.cos(t) * i0, cy + Math.sin(t) * i0, 960 + Math.cos(t + 0.05 * (r(i, 3) - 0.5)) * i1, cy + Math.sin(t + 0.05 * (r(i, 3) - 0.5)) * i1, 1.6, i % 5 === 0 ? 'ice' : i % 2 ? 'cyan' : 'violet', 0.85, 0.25); }
        for (const [q, w, k] of [[R + 4, 3, 1], [R + 18, 1.2, 0.5], [pr + 3, 2.4, 1], [160, 1, 0.4]] as const) g.arc(960, cy, q, w, 'cyan', k); for (let i = 0; i < 90; i++) { const t = (i / 90) * TAU + c.t * 0.15; g.line(960 + Math.cos(t) * (R + 24), cy + Math.sin(t) * (R + 24), 960 + Math.cos(t) * (R + (i % 5 ? 32 : 42)), cy + Math.sin(t) * (R + (i % 5 ? 32 : 42)), 1.2, 'dim', 0.9); }
        g.disc(960, cy, pr, 'deep', 1); const f = c.fig('a', () => P.palm, { x: 960, y: cy, size: 156, yaw: 1.3, line: 2 }); g.figure(f, { inner: 0.3, a: grow }); g.disc(960 + 38, cy - 42, 9, 'ice', 0.85 * grow); g.clip('none');
        for (let i = 0; i < 41; i++) { const q = i / 40, p = up[Math.round(q * 80)]!, d = (q - 0.5) * 1.9, l = (26 + 34 * Math.sin(q * Math.PI)) * open; g.line(p[0], p[1], p[0] + Math.sin(d) * l, p[1] - Math.cos(d) * l, 2, 'ice', 0.85, 0.05); }
      }
      if (join >= 1 || h > 1) { g.path(up, 3.4, 'ice', 1).path(lo, 3.4, 'ice', 1); }
      const shut = c.p(3); c.word(0, { mod: (_, k) => ({ a: k * (1 - shut) }) }); c.word(0, { mod: (_, k) => ({ a: k * shut * 0.8, outline: 2, color: 'dim' }) });
    },
  }),
  shot({
    id: 16, ch: 4, from: 49.76, to: 51.6, seed: 'A5C83F29', title: '失衡', anchor: { lines: [27, 27], word: 'DIZZY' },
    words: [{ text: 'DIZZY', x: 960, y: 625, size: 240, track: 0.06, align: 'c', color: 'ice', from: 49.95, gap: 0.05, fade: 0.25 }],
    slot: { lines: [27, 27], x: 960, y: 1000, size: 46, align: 'c', max: 1500 },
    phases: [{ a: 49.76, b: 50.4, ease: '缓入', what: '闭合的线绕中心旋转，越转越快' }, { a: 49.9, b: 51.6, ease: '匀速', what: '写满同一个词的圆环一圈套一圈，相邻的反向旋转，整体不断向镜头扩大' }, { a: 50.1, b: 51.5, ease: '缓入缓出', what: '主词左右分成两个重影，再合回' }, { a: 51.3, b: 51.6, ease: '缓入', what: '圆环散开' }],
    hud: { bl: () => 'rings:9 · dir:±1', br: 'SPIN' }, look: { hues: ['violet', 'cyan', 'ice'], glow: 0.33, trail: 0.45, curve: '青白' },
    spec: { layout: '主词居中，圆环以画面中心为圆心充满画面；中心半径 330 像素以内不放圆环，保证主词可读。', body: '圆环 9 圈，每圈 20 个字母，相邻两圈大小相差 1.5 倍；旋转的长线一条，线宽 3；重影两层，线宽 2。', beat: '每拍圆环旋转方向上轻推一次，不改变主词位置。', note: '眩晕靠相反的旋转和不断放大，不靠闪烁。' },
    take: '一条水平线', give: '同心圆环',
    draw(g, c) {
      const u = c.t - 49.76, go = c.k(49.9, 50.4), out = c.p(3), rot = 9 * u ** 2 * 0.6; const spin = clamp(u / 0.64, 0, 1); g.line(960 - Math.cos(rot) * 960 * 1.1, 540 - Math.sin(rot) * 960 * 1.1, 960 + Math.cos(rot) * 1056, 540 + Math.sin(rot) * 1056, 3, 'ice', (1 - c.k(50.2, 50.7)) * (0.6 + 0.4 * spin));
      const l = c.once('ring', () => layout('DIZZY', { size: 100, track: 0, align: 'c' })); for (let i = 0; i < 9; i++) { const ph = i + ((u * 0.95) % 1), s = 1.5 ** (ph - 1.6), R = 250 * s, z = 84 * s, dir = (i + Math.floor(u * 0.95)) % 2 ? 1 : -1; const a = go * clamp((R - 330) / 90, 0, 1) * clamp((1500 - R) / 400, 0, 1) * (1 - out); if (a <= 0) continue; const w = dir * (0.55 * u + 0.35 * u * u) + dir * 0.03 * c.beat + i * 1.7; for (let k = 0; k < 20; k++) { const t = (k / 20) * TAU + w, q = l.glyphs[k % 5]!, e = { ...l, size: z, glyphs: [{ ...q, x: (-(q.o.x0 + q.o.x1) / 2) * z, y: 0 }] }; g.type(e, 960 + Math.cos(t) * R, 540 + Math.sin(t) * R, { rot: t + Math.PI / 2, color: dir > 0 ? 'cyan' : 'violet', a: a * 0.75, outline: k % 5 === 0 ? 0 : 2 }); } g.arc(960, 540, R - 12 * s, 1.2, dir > 0 ? 'cyan' : 'violet', a * 0.4); }
      const d = 74 * Math.sin(Math.PI * c.p(2)) * (0.8 + 0.2 * Math.sin(u * 9)), tilt = 0.10 * Math.sin(u * 5.2) * (1 - out); for (const s of [-1, 1]) c.word(0, { rot: tilt * s * 0.5, mod: (_, a) => ({ a: a * 0.9 * (1 - out), outline: 2.2, dx: s * d, color: s > 0 ? 'cyan' : 'violet' }) }); c.word(0, { rot: tilt, a: 1 - out });
    },
  }),
  shot({
    id: 17, ch: 4, from: 51.6, to: 55.3, seed: 'AE07B45C', title: '年代', anchor: { lines: [28, 29], word: 'AD / BC' },
    words: [{ text: 'AD', x: 1800, y: 640, size: 280, track: 0.02, align: 'r', color: 'ice', from: 53.92, gap: 0.05, fade: 0.2 }, { text: 'BC', x: 1800, y: 640, size: 280, track: 0.02, align: 'r', color: 'violet', from: 54.74, gap: 0.0, fade: 0.1 }],
    slot: { lines: [28, 29], x: 960, y: 992, size: 46, align: 'c', max: 1500 },
    phases: [{ a: 51.6, b: 52.1, ease: '缓出', what: '圆环变成一道道年代之门，镜头向后退，门向远处缩去' }, { a: beat(112), b: beat(117) + 0.23, ease: '分步跳变', what: '年份每半拍减半：从 2048 退到 1' }, { a: 54.36, b: 54.74, ease: '缓入', what: '纪元字母翻面' }, { a: 54.74, b: 55.3, ease: '分步跳变', what: '越过零点，年份加速退向负数' }],
    hud: { bl: () => 'op:year>>=1 · bits:12', br: 'REWIND' }, look: { hues: ['cyan', 'ice', 'violet'], glow: 0.33, trail: 0.2, curve: '青白' },
    spec: { layout: '年份数字居左，纪元字母居右，基线同在画面高 59%；12 位寄存器在下方，画面高 77%；年代之门以画面中心为灭点。', body: '矩形门 14 道，线宽 1.8；年份 4 位等宽数字，字号 280；寄存器 12 格，每格 74 像素，亮起的一格逐次右移。', beat: '每半拍右移一位，年份减半。', note: '时间倒流就是把年份不断右移一位。' },
    take: '同心圆环', give: '一个点',
    draw(g, c) {
      const u = c.t - 51.6, enter = c.p(0), cam = new Cam([0, 0, 0], [0, 0, -1], 62), go = u * 1.6 + 1.1 * Math.max(0, c.t - 54.74) ** 2 * 4; const H8 = 0.2307692, idx = Math.floor((c.t - beat(112)) / H8 + 1e-6), neg = c.t >= 54.74, yr = neg ? -(8 ** Math.min(4, Math.floor((c.t - 54.74) / 0.1153846))) : 2 ** (11 - clamp(idx, 0, 11));
      for (let i = 0; i < 14; i++) { const z = 0.75 + ((i * 1.35 + go) % 18.9), a = enter * clamp((z - 0.75) * 1.6, 0, 1) * clamp((19 - z) / 14, 0, 1) ** 1.4, w = 1.05, h = 0.6, q: P3[] = [[-w, -h, -z], [w, -h, -z], [w, h, -z], [-w, h, -z]]; cam.path(g, q, 1.8, i % 2 ? 'cyan' : 'violet', a * 0.9, true); const p = cam.at([-w, h, -z]); if (p && p[2] > 45) g.text(String(Math.round(Math.abs(yr) * (1 + (z * 0.06)))), p[0] + 8, p[1] - 8, { size: clamp(p[2] * 0.045, 12, 40), face: 'm4', track: 0, align: 'l', color: 'cyan', a: a * 0.8 }); }
      for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) cam.line(g, [x * 1.05, y * 0.6, -0.8], [x * 1.05, y * 0.6, -19], 1.2, 'dim', 0.7 * enter, 0);
      const step = c.t < beat(112) ? 1 : neg ? clamp(((c.t - 54.74) % 0.1153846) / 0.09, 0, 1) : clamp(((c.t - beat(112)) % H8) / 0.13, 0, 1), k = idx >= 12 && !neg ? 1 : 1 - (1 - step) ** 3, prev = neg ? (yr === -1 ? 1 : -Math.abs(yr) / 8) : idx <= 0 ? 2048 : Math.min(2048, yr * 2), S = 280, cell = S * 0.6, X0 = 178; const show = (n: number, off: number, a: number): void => { const s = String(Math.abs(n)).padStart(4, ' '); [...s].forEach((ch, i) => { if (ch !== ' ') g.text(ch, X0 + i * cell + cell / 2, 640 + off, { size: S, face: 'm6', track: 0, align: 'c', color: neg ? 'violet' : 'ice', a }); }); };
      g.region(1, 'box', X0 + cell * 2, 538, cell * 2 + 30, 150).clip(1); show(yr, -(1 - k) * 260, enter * k); show(prev, k * 260, enter * (1 - k)); g.clip('none'); if (neg) g.box(X0 - 50, 540, 74, 20, 'violet', 1);
      const bx = 960 - 6 * 82 + 41, by = 830; for (let i = 0; i < 12; i++) { const on = neg ? 1 : i === clamp(idx, 0, 11) ? 1 : 0, x = bx + i * 82, a = c.k(51.8 + i * 0.03, 52.0 + i * 0.03); g.box(x, by, 74, 74, on ? (neg ? 'violet' : 'cyan') : 'dim', a * (on ? 1 : 0.8), { stroke: on ? 0 : 1.6 }); g.text(on ? '1' : '0', x, by + 13, { size: 36, face: 'm6', track: 0, align: 'c', color: on ? 'deep' : 'dim', a }); }
      g.text('>> 1', bx + 12 * 82 - 10, by + 13, { size: 36, face: 'm4', track: 0, align: 'l', color: 'cyan', a: enter * 0.9 }); if (!neg) c.word(0, { a: 1, mod: (_, a) => ({ a: a * (1 - c.p(2)), scale: 1 - 0.3 * c.p(2) }) }); else c.word(1);
    },
  }),
  shot({
    id: 18, ch: 4, from: 55.3, to: 59.44, seed: 'B7F2609D', title: '合一', anchor: { lines: [30, 31], word: 'UNITE' },
    words: [{ text: 'UNITE', x: 960, y: 1000, size: 190, track: 0.3, align: 'c', color: 'ice', from: 56.66, gap: 0.05, fade: 0.3 }],
    slot: { lines: [30, 31], x: 960, y: 120, size: 46, align: 'c', max: 1500 },
    phases: [{ a: 55.3, b: 56.0, ease: '缓出', what: '一个点分成两个，各自长出一具轮廓和一圈圈等距线' }, { a: 55.7, b: 56.9, ease: '缓入缓出', what: '两组等距线互相靠近，先弯向对方，再连成一圈' }, { a: 57.4, b: 58.44, ease: '缓入缓出', what: '轮廓完全重合，镜头开始推进' }, { a: 58.44, b: 59.44, ease: '缓入', what: '镜头沿等距线落进内部，剩下一个点' }],
    hud: { bl: () => 'fields:2 · op:smin', br: 'MERGE' }, look: { hues: ['cyan', 'violet', 'ice'], glow: 0.35, curve: '青白' },
    spec: { layout: '两具轮廓从画面宽 30% 和 70% 处走向中央，高约占画面 74%；主词在下方。', body: '两具人形轮廓，左侧有内部线条，右侧只有外轮廓；等距线间隔 27 像素、线宽 1.6，向外 14 圈，随距离变淡。', beat: '每拍等距线整体向外推一格。', note: '只画两个场怎样连成一个，不画接触。' },
    take: '一个点', give: '中心节点',
    draw(g, c) {
      const born = c.p(0), near = c.p(1), one = c.p(2), dive = c.p(3), sep = lerp(400, 96, near) * (1 - one), zoom = 1 + 0.35 * one + 9 * dive, S = 800, cx = 960, cy = 470, sy = 614, dy = lerp(sy, 540, dive), v = (x: number, flip = false): { x: number; y: number; size: number; flip: boolean; line: number } => ({ x, y: cy, size: S, flip, line: 2.4 });
      const a = c.aura('me', still, 56, v(cx - sep)), b = c.aura('me', still, 56, v(cx + sep));
      g.field(`vec2 q=(p-vec2(C.x,E))/C.z+C.xy; vec2 ua=(q-A.xy)/A.zw,ub=(q-B.xy)/B.zw; ub.x=1.-ub.x; float da=texture(T,ua).r,db=texture(T,ub).r; float s=K.y,h=clamp(.5+.5*(db-da)/s,0.,1.),d=mix(db,da,h)-s*h*(1.-h);
        float w=fwidth(d)+1e-6,ph=K.x,f=d*30.-ph,l=abs(fract(f+.5)-.5)/ (w*30.); float ln=sat(1.35-l)*sat(1.2-w*30.*1.3); float far=exp(-max(d,0.)*5.2)*step(0.,d),deepIn=step(d,0.)*K.w; vec3 col=mix(CYAN,VIOLET,sat(.5+(da-db)*2.2)); float lit=exp(-pow((d-.02)/.03,2.)); c=vec4(mix(col,ICE,lit*.6),ln*(far*.95+deepIn*.8)*K.z);`, { T: a.tex, A: a.box, B: b.box, C: [cx, sy, zoom], E: dy, K: [c.t * 2.1667 - 0.6457 + 0.25 * c.beat, lerp(0.02, 0.26, near), born, one] });
      const fade = (1 - c.k(57.5, 58.3)) * born; g.push({ ox: cx, oy: sy, y: dy - sy, scale: zoom }); const f2 = c.fig('you', still, v(cx + sep, true), { at: 56 }); g.figure(f2, { color: 'violet', inner: 0, fill: 0, a: fade, reveal: born < 1 ? born : 1 }); const f1 = c.fig('me', still, v(cx - sep), { at: 56 }); g.figure(f1, { color: 'ice', inner: 0.35, fill: 0, a: born * (1 - c.k(58.3, 58.9)), reveal: born < 1 ? born : 1 }); g.pop();
      const lb = born * (1 - c.k(56.5, 56.9)); g.text('me', cx - sep, 890, { size: 30, face: 'm4', track: 0.05, align: 'c', color: 'cyan', a: lb }); g.text('you', cx + sep, 890, { size: 30, face: 'm4', track: 0.05, align: 'c', color: 'violet', a: lb }); c.word(0, { a: 1 - c.k(58.3, 58.7) }); const z = c.k(58.9, 59.4); g.halo(cx, dy, 100 + 80 * z, 'cyan', 0.6 * z).disc(cx, dy, 8 * z, 'ice', z);
    },
  }),
];
