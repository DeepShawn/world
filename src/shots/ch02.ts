import { type Gfx, H, TAU, W } from '../gfx/exports';
import type { Shot } from '../film';
import { clamp, lerp, prog } from '../core/ease';
import { bar, BEAT } from '../core/timeline';
import { alive, P } from '../figure/poses';
import { pose } from '../figure/rig';
import { Cam, cross, dots, ellipse, migrate, type P3, spiral, ticks, turn } from '../prims';
import { layout, textDots } from '../type/font';
import { shot } from './util';

// Chapter 2: the command is given, and it returns a world: space, time, memory.
export const drifting = pose({ ...P.float, flow: [0.7, 0.35, -0.6], spread: 0.5, wave: 0.2 });
const afloat = (t: number): ReturnType<typeof alive> => alive(drifting, t, 1);
const CMD = 'world.execute(me);', B = bar;
/** The two brackets, grown until they frame the picture: handed from shot 6 to shot 7. */
const brackets = (g: Gfx, r: number, open: number, a: number, w = 3): void => { g.arc(W / 2, H / 2, r, w, 'cyan', a, Math.PI - open, Math.PI + open).arc(W / 2, H / 2, r, w, 'cyan', a, -open, open); };

export const CH02: Shot[] = [
  shot({
    id: 6, ch: 2, from: 15.1, to: B(10), seed: '52D6B90E', title: '下达命令', anchor: { lines: [11, 11], word: 'EXECUTE' },
    words: [{ text: CMD, x: 960, y: 590, size: 146, face: 'm6', track: 0, align: 'c', color: 'ice', from: 15.2, gap: 0.045, fade: 0.12 }],
    phases: [{ a: 15.1, b: 15.6, ease: '缓入缓出', what: '经纬球缩成命令里的那个句点' }, { a: 15.2, b: 16.09, ease: '匀速', what: '命令逐字敲出，光标跟随' }, { a: 16.9, b: 17.1, ease: '强缓出', what: '按下回车，整行亮一次' }, { a: 17.05, b: 18.7, ease: '缓入缓出', what: '镜头钻进括号之间，字符从两侧掠过，括号长成环绕画面的两道弧' }],
    hud: { bl: () => 'argc:1 · argv:[me]', br: 'EXEC' }, look: { hues: ['ice', 'cyan'], glow: 0.35, trail: 0.35, trailAt: [17.05, B(10)], curve: '冷静蓝' },
    spec: { layout: '一行等宽命令水平居中，基线在画面高 54.6%；推进后只剩正中的参数和两侧括号。', body: '命令 18 个字符；句点由经纬球缩成，半径 11 像素；推进结束时两道弧半径 430 像素、线宽 3。', beat: '敲字落在八分音符上；回车落在第 9 小节第一拍。', note: '歌名本身就是一条命令，参数只有一个。上方的 HALT 是这支片子自己的名字：停机。' },
    take: '经纬球', give: '两道括号弧与中心点',
    draw(g, c) {
      const l = c.layoutOf(0), w = c.shot.words[0]!, dot = l.glyphs[5]!, me = l.glyphs[14]!, dx = 960 + dot.x + ((dot.o.x0 + dot.o.x1) / 2) * l.size, dy = 590 + dot.y + ((dot.o.y0 + dot.o.y1) / 2) * l.size, mx = 960 + me.x + me.o.adv * l.size, my = 590 - 0.27 * l.size, z = c.p(3), k = Math.exp(z * 3.4) - 0, s = c.p(0), hit = c.k(16.9, 16.96) * (1 - c.k(16.96, 17.5));
      const ox = 657, oy = 540, R = lerp(118, 11, s), X = lerp(ox + 0, dx, s), Y = lerp(oy, dy, s); g.push({ ox: mx, oy: my, x: (960 - mx) * z, y: (540 - my) * z, scale: k });
      if (s < 1) { for (let i = 0; i < 9; i++) g.path(ellipse(X, Y, R * Math.abs(Math.cos((i / 9) * Math.PI + c.t * 0.5)), R, 0, 60), 1.3, 'cyan', 0.7 * (1 - s), true); for (let i = 1; i < 8; i++) { const q = Math.cos((i / 8) * Math.PI); g.path(ellipse(X, Y + q * R, R * Math.sqrt(1 - q * q), R * 0.02, 0, 60), 1.3, 'cyan', 0.7 * (1 - s), true); } g.disc(X, Y, R, 'cyan', 0.15 + 0.85 * s); }
      const fade = 1 - c.k(17.9, 18.55, '缓入'); c.word(0, { mod: (q, a) => ({ a: q.i === 5 ? s : q.i === 13 || q.i === 16 ? a * (1 - c.k(17.5, 18.1)) : a * (q.i === 14 || q.i === 15 ? 1 - c.k(17.6, 18.3) : fade), dy: 0, color: q.i === 14 || q.i === 15 || q.i === 13 || q.i === 16 ? 'cyan' : hit > 0.3 ? 'ice' : 'ice' }) }); g.pop();
      const own = c.k(16.2, 16.6) * (1 - c.k(17.0, 17.25)); g.text('HALT', 960 + l.x0, 372, { size: 60, face: 's6', track: 0.42, align: 'l', color: 'cyan', a: own }); g.text('an unofficial, code-drawn visual', 960 + l.x1, 372, { size: 28, face: 'm4', track: 0, align: 'r', color: 'dim', a: own });
      const n = Math.min(18, Math.floor((c.t - w.from) / w.gap) + 1), end = l.x1 + 960, cx = c.t < 16.1 ? 960 + l.x0 + (n / 18) * l.width + 30 : end + 52; if (z <= 0) { g.box(cx, 590 - 46, 62, 136, 'cyan', c.t < 16.1 || c.t % 0.923 < 0.5 ? 0.95 : 0); if (hit > 0) g.box(960, 706, l.width * c.k(16.9, 17.05), 4, 'ice', hit); }
      const b = c.k(17.35, 18.7, '缓入缓出'); if (b > 0) brackets(g, lerp(60, 430, b), lerp(0.85, 1.05, b), b); g.halo(960, 540, 150, 'cyan', 0.5 * c.k(17.9, 18.5)).disc(960, 540, 6, 'ice', c.k(17.8, 18.3));
    },
  }),
  shot({
    id: 7, ch: 2, from: B(10), to: B(12), seed: '5B0F3A71', title: '空间', anchor: { lines: null, word: 'SPACE' },
    words: [{ text: 'SPACE', x: 960, y: 612, size: 230, track: 0.42, align: 'c', color: 'ice', from: 19.2, gap: 0.08, fade: 0.5 }],
    phases: [{ a: B(10), b: B(10) + 0.8, ease: '缓入缓出', what: '两道弧合成一圈轨道并倾倒，三条坐标轴从中心伸出' }, { a: B(10) + 0.2, b: B(11), ease: '强缓出', what: '格点从中心一层层向外生成' }, { a: B(10) + 0.4, b: B(11), ease: '缓入缓出', what: '五个字母分散在不同深度，镜头绕到唯一能把它们对齐的位置' }, { a: B(11) + 0.35, b: B(12), ease: '缓入缓出', what: '镜头继续绕行，字母重新散开，纵深拉直' }],
    hud: { bl: () => 'lattice:15x7x15 · d:3', br: 'ALLOC' }, look: { hues: ['cyan', 'ice', 'violet'], glow: 0.33, curve: '冷静蓝' },
    spec: { layout: '空间格点充满画面，人形悬在中心；字母横跨全宽，只在第 11 小节第一拍对齐成词。', body: '格点 15×7×15，半径随深度 0.8 至 3 像素；坐标轴 3 条，线宽 1.6；轨道 3 圈；人形高约 300 像素。', beat: '每拍一层格点亮起，由内向外。', note: '同一组字母，只有站在对的位置才读得出来。' },
    take: '两道括号弧与中心点', give: '纵深方向的一条直线',
    draw(g, c) {
      const m = c.p(0), grow = c.p(1), al = c.p(2), away = c.p(3), yaw = lerp(-1.15, 0, al) + away * 1.25, pit = lerp(0.5, 0, al) - 0.22 * Math.sin(away * Math.PI), dist = lerp(17, 13, al) - away * 3.2, eye: P3 = [Math.sin(yaw) * Math.cos(pit) * dist, Math.sin(pit) * dist, Math.cos(yaw) * Math.cos(pit) * dist], cam = new Cam(eye, [0, 0, 0], 52, (1 - al) * 0.12 - away * 0.2), pre = 1 - m;
      if (pre > 0) brackets(g, 430, lerp(1.05, Math.PI / 2, c.k(B(10), B(10) + 0.35)), pre * (1 - c.k(B(10) + 0.3, B(10) + 0.7)));
      const beatShell = ((c.t - B(10)) / BEAT) % 4; for (let x = -7; x <= 7; x++) for (let y = -3; y <= 3; y++) for (let z = -7; z <= 7; z++) { const r = Math.hypot(x, y * 1.3, z) / 10.5, a = clamp((grow * 1.15 - r) * 6, 0, 1); if (a <= 0) continue; const q = cam.at([x * 1.5, y * 1.5, z * 1.5]); if (!q || q[0] < -20 || q[0] > W + 20 || q[1] < -20 || q[1] > H + 20) continue; const lit = Math.exp(-(((r * 4 - beatShell) / 0.42) ** 2)), depth = clamp(q[2] / 95, 0.12, 1); g.disc(q[0], q[1], clamp(q[2] * 0.022, 0.8, 5) * (1 + lit * 0.8), lit > 0.35 ? 'ice' : 'cyan', a * depth * (0.35 + 0.65 * lit)); }
      const L = 12 * m; for (const [d, n] of [[[1, 0, 0], 'x'], [[0, 1, 0], 'y'], [[0, 0, 1], 'z']] as [P3, string][]) { const e: P3 = [d[0] * L, d[1] * L * 0.6, d[2] * L]; cam.line(g, [-e[0], -e[1], -e[2]], e, 1.6, n === 'z' ? 'ice' : 'cyan', 0.7 * m); const q = cam.at([e[0] * 0.55, e[1] * 0.55, e[2] * 0.55]); if (q) g.text(n, q[0] + 16, q[1] - 12, { size: 26, face: 'm4', color: 'ice', a: m * 0.8, align: 'l' }); }
      for (let i = 0; i < 3; i++) { const R = 3.2 + i * 1.9, tl = 0.4 + i * 0.75, p: P3[] = Array.from({ length: 90 }, (_, k) => turn([Math.cos((k / 90) * TAU) * R, 0, Math.sin((k / 90) * TAU) * R], i * 1.1 + c.t * 0.12, tl)); cam.path(g, p, 1.5, 'violet', (t) => m * (0.18 + 0.75 * Math.max(0, Math.cos((t - c.t * 0.35 - i * 0.3) * TAU)) ** 10), true); }
      const f = c.fig('a', afloat, { x: 960, y: 540, size: 560 * (13 / dist), span: 28, mid: 10, yaw: yaw * 0.8, pitch: pit * 0.5, line: 2 }); g.figure(f, { color: 'ice', a: m, inner: 0.35, fill: 0.85 });
      // each letter hangs at its own depth; seen from the front they line up
      const l = c.layoutOf(0), front = new Cam([0, 0, 13], [0, 0, 0], 52), u = front.at([0, 0, 0])![2]; l.glyphs.forEach((q, i) => { const z = [-6, 3.2, -2.5, 5, -7.5][i]!, s = (13 - z) / 13, gx = q.x + ((q.o.x0 + q.o.x1) / 2) * l.size, gy = 612 - 540 + q.y + ((q.o.y0 + q.o.y1) / 2) * l.size, p = cam.at([(gx / u) * s, (-gy / u) * s, z]); if (!p) return; const k = prog(c.t, 19.2 + i * 0.08, 19.7 + i * 0.08), size = l.size * s * (p[2] / u), e = layout(q.ch, { size, align: 'c', base: 'mid', track: 0 }); g.type(e, p[0], p[1], { color: 'ice', a: k * clamp(2.2 - size / 420, 0, 1), outline: Math.abs(yaw) > 0.06 ? 2.2 : 0 }); });
    },
  }),
  shot({
    id: 8, ch: 2, from: B(12), to: B(14), seed: '63A1C8F5', title: '时间', anchor: { lines: null, word: 'TIME' },
    words: [{ text: 'TIME', x: 960, y: 634, size: 290, track: 0.16, align: 'c', color: 'ice', from: B(12) + 0.25, gap: 0.08, fade: 0.4 }],
    phases: [{ a: B(12), b: B(12) + 0.9, ease: '缓入缓出', what: '纵深直线盘成一条螺旋' }, { a: B(12), b: B(14), ease: '匀速', what: '镜头沿螺旋内部前进，每拍穿过一圈刻度' }, { a: B(13), b: B(14), ease: '缓出', what: '主词留下五层拍后的影子，一层比一层晚' }, { a: B(14) - 0.55, b: B(14), ease: '缓入', what: '螺旋散成光点' }],
    hud: { bl: (c) => `tick:${c.beats} · rev:${((c.t - B(12)) / 1.846).toFixed(2)}`, br: 'CLOCK' }, look: { hues: ['cyan', 'violet', 'ice'], glow: 0.35, curve: '冷静蓝' },
    spec: { layout: '螺旋隧道以画面中心为灭点，主词居中，影子沿纵深向后退。', body: '螺旋 14 圈，每圈 60 个刻度，每 5 个加长；经线 4 条；主词影子 5 层，线宽 1.6。', beat: '每拍恰好穿过一圈刻度，该圈亮一次。', note: '拍子就是这个世界的时钟。' },
    take: '纵深方向的一条直线', give: '散开的光点',
    draw(g, c) {
      const m = c.p(0), go = (c.t - B(12)) / BEAT, out = c.p(3), R = lerp(0.02, 2.5, m), cam = new Cam([0, 0, 0], [0, 0, -1], 74, c.t * 0.25), pitch = 2.2, z0 = -(go * pitch); const at = (s: number): P3 => { const a = s * TAU; return [Math.cos(a) * R, Math.sin(a) * R, -s * pitch - z0]; };
      const s0 = Math.max(0, go - 0.9), n = 14; for (let i = 0; i < n * 60; i++) { const s = Math.floor(s0 * 60) / 60 + i / 60, p = at(s); if (p[2] > -0.12) continue; const far = clamp(1 + p[2] / (n * pitch), 0, 1), k = Math.round(s * 60), big = k % 5 === 0, q = cam.at(p), e = cam.at([p[0] * (big ? 0.80 : 0.90), p[1] * (big ? 0.80 : 0.90), p[2]]); if (!q || !e) continue; const ring = Math.floor(s), lit = ring === Math.floor(go) + 1 ? c.beat : 0; g.line(q[0], q[1], e[0], e[1], big ? 2.4 : 1.4, lit > 0.3 ? 'ice' : big ? 'cyan' : 'violet', far ** 1.5 * (big ? 0.95 : 0.55) * (1 - out) * m + lit * 0.4); }
      const p: P3[] = []; for (let i = 0; i <= n * 48; i++) p.push(at(s0 + i / 48)); cam.path(g, p, 1.8, 'cyan', (t) => (1 - t) ** 1.3 * 0.9 * (1 - out), false);
      const l = c.layoutOf(0), ech = c.p(2); for (let i = 5; i > 0; i--) { const s = 1 / (1 + i * 0.22 * (0.4 + 0.6 * ech)), a = clamp(ech * 5 - (i - 1) * 0.6, 0, 1) * (1 - i / 6.5) * 0.8 * (1 - out); if (a > 0) g.type(l, 960, 540 + 94 * s, { color: i % 2 ? 'violet' : 'cyan', a, outline: 1.6, per: () => ({}) }), void s; }
      c.word(0, { a: 1 - out, mod: (_, a) => ({ scale: lerp(1.35, 1, a), a }) }); const r = c.r('burst'); if (out > 0) dots(g, Array.from({ length: 700 }, (_, i) => { const a = r(i) * TAU, d = (0.25 + r(i, 1)) * 460 * (0.5 + out * 0.9); return [960 + Math.cos(a) * d * 1.5, 540 + Math.sin(a) * d]; }), 2, (i) => (i % 3 ? 'cyan' : 'ice'), out * 0.9);
    },
  }),
  shot({
    id: 9, ch: 2, from: B(14), to: 29.9, seed: '6C74E20B', title: '记忆', anchor: { lines: null, word: 'MEMORY' },
    words: [{ text: 'MEMORY', x: 960, y: 625, size: 300, track: 0.06, align: 'c', color: 'cyan', from: 27.0, gap: 0, fade: 0.01, note: '以粒子拼出，不画实心字' }],
    phases: [{ a: B(14), b: B(15) - 0.3, ease: '缓入缓出', what: '光点聚拢，拼成主词' }, { a: B(15) - 0.3, b: 28.5, ease: '匀速', what: '主词停留，扫描线逐列读过' }, { a: 28.4, b: 29.84, ease: '缓入', what: '所有光点沿螺旋被吸入中心，剩下一个点' }],
    hud: { bl: (c) => `pts:${c.once('n', () => textDots(layout('MEMORY', { size: 300, track: 0.06, align: 'c' }), 9).length)} · step:9px`, br: 'STORE' }, look: { hues: ['cyan', 'ice', 'violet'], glow: 0.35, trail: 0.4, curve: '青白' },
    spec: { layout: '主词由光点组成，横跨画面 80%，垂直居中；最后只剩正中一个点。', body: '按 9 像素步长在字形内采样得到约 2700 个光点，半径 2.6；每点有自己的出发时间和弯道；扫描线 1 条。', beat: '停留期间每拍整词呼吸一次，幅度 1.5%。', note: '能存下来的，都先变成点。' },
    take: '散开的光点', give: '中心的一个点',
    draw(g, c) {
      const P2 = c.once('dots', () => textDots(c.layoutOf(0), 9, 960, 625)), r = c.r('home'), k = c.p(0), s = c.p(2), scan = c.k(27.6, 28.5, '缓入缓出') * 1900, br = 1 + 0.015 * c.beat * (1 - s);
      P2.forEach((q, i) => { const a = r(i) * TAU, d = (0.25 + r(i, 1)) * 640, from: [number, number] = [960 + Math.cos(a) * d * 1.5, 540 + Math.sin(a) * d]; let p = migrate(from, q, k, 0.7, r(i, 2)); p = [960 + (p[0] - 960) * br, 540 + (p[1] - 540) * br]; const z = clamp(s * 1.6 - r(i, 3) * 0.6, 0, 1); if (z >= 1) return; if (z > 0) p = spiral(p[0], p[1], 960, 540, z, 0.9); const lit = Math.exp(-(((q[0] - scan) / 40) ** 2)); g.disc(p[0], p[1], 2.6 * (1 - 0.5 * z) + lit * 1.6, lit > 0.3 || i % 9 === 0 ? 'ice' : i % 5 === 0 ? 'violet' : 'cyan', 0.45 + 0.55 * k); });
      if (scan > 100 && scan < 1850) g.line(scan, 370, scan, 660, 2, 'ice', 0.5); const e = c.k(28.6, 29.8); g.halo(960, 540, 70 + 120 * e, 'cyan', 0.6 * e).disc(960, 540, 3 + 6 * e, 'ice', e); void cross; void ticks;
    },
  }),
];
