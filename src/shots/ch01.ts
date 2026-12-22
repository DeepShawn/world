import { type Gfx, TAU } from '../gfx/exports';
import type { Ctx, Shot } from '../film';
import { lerp } from '../core/ease';
import { P, alive } from '../figure/poses';
import { pose } from '../figure/rig';
import { Cam, cloud, corners, cross, measure, type P3, polygon, terminal } from '../prims';
import type { Poly } from '../type/font';
import { shot } from './util';

// Chapter 1: something is switched on, put together, filled with values, and given a world to stand in.
const Y0 = 583; // the conductor, 54% down
/** The conductor with its charge: handed from shot 1 to shot 2. */
const conductor = (g: Gfx, c: Ctx, k: number, a: number): void => { const L = 883 * k; g.line(960 - L, Y0, 960 + L, Y0, 2, 'cyan', a * (0.82 + 0.18 * c.beat)); };
const charge = (g: Gfx, c: Ctx, k: number, a: number): void => { const r = c.r('charge'); for (let i = 0; i < 240; i++) { const s = r(i) < 0.5 ? -1 : 1, d = ((r(i, 1) + c.t * (0.10 + 0.22 * r(i, 2))) % 1) * 883; if (d < 883 * k) g.disc(960 + s * d, Y0 + (r(i, 3) - 0.5) * 7, 1.3, r(i, 4) < 0.2 ? 'ice' : 'cyan', a * 0.9 * (1 - (d / 883) ** 4), 0, 1); } };
export const standing = pose({ ...P.stand, flow: [0.35, -0.9, -0.2], respond: 0.35, spread: 0.12, wave: 0.12, head: [0.02, 0.1, 0] });
const still = (t: number): ReturnType<typeof alive> => alive(standing, t, 0.8);
const fingerprints = (i: number): string => ['0', '1'][i % 2]!;

export const CH01: Shot[] = [
  shot({
    id: 1, ch: 1, from: 0, to: 1.92, seed: '0C5A11E1', title: '通电', anchor: { lines: [0, 0], word: 'POWER' },
    words: [{ text: 'POWER', x: 960, y: 475, size: 260, track: 0.1, align: 'c', color: 'ice', from: 0.3, gap: 0.07, fade: 0.4 }],
    slot: { lines: [0, 0], x: 960, y: 700, size: 56, align: 'c', max: 1500 },
    phases: [{ a: 0, b: 0.24, ease: '缓出', what: '画面正中亮起一个点' }, { a: 0.24, b: 1.0, ease: '强缓出', what: '导体带从点向两侧生长到全宽，电荷随之流出' }, { a: 0.3, b: 0.98, ease: '缓出', what: '主词先出轮廓，电流经过哪个字母，哪个字母就被填满' }, { a: 1.22, b: 1.92, ease: '缓出', what: '通电完成，导体带与字母之间拉起细弧' }],
    hud: { bl: () => 'seed:0C5A11E1 · q:240', br: 'INIT' }, look: { hues: ['cyan', 'ice', 'dim'], glow: 0.35, curve: '冷静蓝' },
    spec: { layout: '主词水平居中，占画面上部；导体带横贯全宽，在画面高 54%；光点位于正中。', body: '导体带一条，粗 2 像素，横向 4% 至 96%；接触点一个，半径 6 像素；电荷 240 颗，半径 1.3 像素，沿带上下 3.5 像素内流动；字母与带之间 5 组竖向细弧，粗 1 像素。', beat: '每拍导体带亮度增强 18%，不触及主词。', note: '主角还不存在，先有电。' },
    take: '全黑', give: '导体带与中央光点',
    draw(g, c) {
      const on = c.p(0), k = c.p(1), arc = c.p(3), l = c.layoutOf(0); conductor(g, c, k, 1); charge(g, c, k, c.k(0.4, 0.8));
      c.word(0, { mod: (_, a) => ({ dy: 0, outline: 2, a: a * 0.55 }) }); const reach = 883 * k; c.word(0, { mod: (q) => { const d = Math.abs(q.x + (q.o.x1 / 2) * l.size), f = c.k(0.34 + d / 1500, 0.62 + d / 1500); return { a: d < reach ? f : 0 }; } });
      for (const [i, q] of l.glyphs.entries()) { const x = 960 + q.x + ((q.o.x0 + q.o.x1) / 2) * l.size, a = arc * (1 - c.k(1.5, 1.92)) * (0.4 + 0.6 * c.beat), r = c.r('arc'); const p: Poly = []; for (let j = 0; j <= 12; j++) p.push([x + Math.sin((j / 12) * Math.PI) * (r(i * 40 + j, Math.floor(c.t * 20)) - 0.5) * 26, lerp(Y0, 487, j / 12)]); g.path(p, 1.2, 'cyan', a * 0.8); }
      const s = on * (1 + 0.35 * c.beat); g.halo(960, Y0, 120 * s, 'cyan', 0.5 * on).disc(960, Y0, 6 * s, 'ice', on);
    },
  }),
  shot({
    id: 2, ch: 1, from: 1.92, to: 4, seed: '1F2B66D2', title: '护罩', anchor: { lines: [1, 2], word: 'SHIELD' },
    words: [{ text: 'SHIELD', x: 128, y: 608, size: 190, track: 0.08, align: 'l', color: 'ice', from: 2.5, gap: 0.06, fade: 0.36 }],
    slot: { lines: [1, 2], x: 128, y: 730, size: 48, align: 'l', max: 860 },
    phases: [{ a: 1.92, b: 2.7, ease: '缓入缓出', what: '导体带以光点为中心折成六段，闭合为六边形' }, { a: 2.66, b: 3.5, ease: '强缓出', what: '外圈六边形逐个扣上，形成护罩' }, { a: 2.8, b: 4.0, ease: '匀速', what: '外来的噪点撞上护罩，改道流走' }, { a: 3.3, b: 3.75, ease: '回弹缓出', what: '护罩收紧一次，锁定' }],
    hud: { bl: () => 'n:19 · side:294px', br: 'LOCK' }, look: { hues: ['cyan', 'ice', 'violet'], curve: '冷静蓝' },
    spec: { layout: '主词靠左，左缘留白 6.7%；护罩在右侧三分点，圆心 (64.6%, 50%)。', body: '主六边形边长 294 像素、线宽 2；外圈 18 个六边形，线宽 1.2，不透明度随圈数降低；噪点 160 颗，半径 1.6。', beat: '每拍护罩线宽脉冲一次，噪点不进入护罩内部。', note: '先给它一层保护，再给它内容。' },
    take: '导体带与中央光点', give: '六边形与中心点',
    draw(g, c) {
      const k = c.p(0), cx = lerp(960, 1240, k), cy = lerp(Y0, 540, k), S = 883 / 3, by = lerp(Y0, 540 + S * 0.866, k), tight = 1 - 0.05 * Math.sin(c.p(3) * Math.PI);
      const half = (d: number): Poly => { const p: Poly = [[cx, by]]; let a = d > 0 ? 0 : Math.PI, x = cx, y = by; for (let i = 0; i < 3; i++) { const l = i ? S : S / 2; x += Math.cos(a) * l; y += Math.sin(a) * l; p.push([x, y]); a -= d * k * (Math.PI / 3); } p.push([x + Math.cos(a) * (S / 2), y + Math.sin(a) * (S / 2)]); return p; };
      g.push({ ox: cx, oy: cy, scale: tight }); const w = 2 + 1.4 * c.beat * k; if (k > 0.999) g.path(polygon(cx, cy, S, 6, 0), w, 'cyan', 1, true); else { g.path(half(1), w, 'cyan').path(half(-1), w, 'cyan'); }
      const step = S * Math.sqrt(3); let n = 0; for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) { const d = Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)); if (!d || d > 2) continue; const x = cx + step * (q + r / 2) * 0.866 * 2 * 0.5 * 1.1547 * 0.866, y = cy + step * (r * 0.866 + 0) * 1; const X = cx + S * 1.5 * q, Y = cy + step * (r + q / 2); void x; void y; const a = c.k(2.62 + 0.03 * n + d * 0.1, 3.0 + 0.03 * n + d * 0.1, '强缓出'); n++; if (a > 0) g.path(polygon(X, Y, S * (0.94 - 0.5 * (1 - a)), 6, 0), 1.2, d === 1 ? 'cyan' : 'violet', a * (d === 1 ? 0.5 : 0.24) * (0.8 + 0.4 * c.beat), true); } g.pop();
      const r = c.r('noise'), flow = c.k(2.6, 3.0); for (let i = 0; i < 160; i++) { const v = 0.35 + 0.4 * r(i, 1), s = (r(i) + c.t * v) % 1, y0 = (r(i, 2) - 0.5) * 1300, x = cx + 1100 - s * 2300, R = S * 1.06, d = Math.hypot(x - cx, y0), push = Math.exp(-((d / R) ** 2) * 0.9) * R * 1.25, side = y0 >= 0 ? 1 : -1; const y = y0 + side * push * Math.exp(-((y0 / R) ** 2) * 0.8); if (Math.hypot(x - cx, y) > R) g.disc(x, cy + y, 1.6, 'dim', flow * 0.9 * Math.sin(s * Math.PI)); }
      g.halo(cx, cy, 130, 'cyan', 0.4).disc(cx, cy, 6, 'ice'); c.word(0, { mod: (_, a) => ({ dx: (1 - a) * -40 }) });
    },
  }),
  shot({
    id: 3, ch: 1, from: 4, to: 7.64, seed: '27C09A3F', title: '拼装', anchor: { lines: [3, 5], word: 'OBJECT' },
    words: [{ text: 'OBJECT', x: 128, y: 480, size: 196, track: 0.07, align: 'l', color: 'ice', from: 5.66, gap: 0.05, fade: 0.36 }],
    slot: { lines: [3, 5], x: 128, y: 620, size: 48, align: 'l', max: 900 },
    phases: [{ a: 4, b: 4.6, ease: '缓入缓出', what: '六边形缩成胸口的核心' }, { a: 4.1, b: 4.9, ease: '缓出', what: '人形的部件以线稿形式散布在核心周围，每件带编号引线' }, { a: 4.91, b: 6.8, ease: '分步跳变', what: '每拍合拢一段距离，直到拼成完整的人' }, { a: 6.4, b: 7.5, ease: '缓出', what: '引线收起，留下完整轮廓与身高标尺' }],
    hud: { bl: (c) => `parts:18 · gap:${(1 - c.p(2)).toFixed(2)}`, br: 'BUILD' }, look: { hues: ['ice', 'cyan', 'dim'], curve: '冷静蓝' },
    spec: { layout: '人形在右侧三分点，高约占画面 88%；主词靠左，基线在画面高 44%；标尺紧贴人形右侧。', body: '人形线稿一具，外轮廓 2.6 像素、内部线条淡一半，按头、躯干、双臂、双手、裙、双腿拆开；引线 6 条，粗 1 像素；标尺一条。', beat: '每拍部件向内跳一格，跳完即停。', note: '人形只有轮廓与线条，不画五官。' },
    take: '六边形与中心点', give: '人形轮廓',
    draw(g, c) {
      const beat = (c.t - 4.913) / 0.4615, apart = c.t < 4.913 ? 1 : Math.max(0, 1 - (Math.min(4, Math.floor(beat)) + (beat < 4 ? c.k(4.913 + Math.floor(beat) * 0.4615, 4.913 + Math.floor(beat) * 0.4615 + 0.2, '强缓出') : 1)) / 5 - (beat >= 4 ? 0.2 * c.k(4.913 + 4 * 0.4615, 4.913 + 4 * 0.4615 + 0.3, '回弹缓出') * 1 : 0)), x = 1330, y = 560, in_ = c.p(1), s = c.p(0);
      const f = c.fig('a', still, { x, y, size: 1000, span: lerp(20, 27, apart), mid: 9 + apart * 1.2 }, { apart }); g.figure(f, { a: in_, reveal: in_ < 1 ? in_ * 1.05 : 1, inner: 0.5, color: 'ice' });
      const u = 1000 / lerp(20, 27, apart), at = (h: number): number => y - (h - 9 - apart * 1.2) * u, core: [number, number] = [x, at(12.6 + 2 * apart)]; const R = lerp(294, 13, s); g.path(polygon(lerp(1240, core[0], s), lerp(540, core[1], s), R, 6, 0), 2, 'cyan', 1, true); g.disc(lerp(1240, core[0], s), lerp(540, core[1], s), lerp(6, 3, s), 'ice'); g.halo(core[0], core[1], 90, 'cyan', 0.35 * s);
      const lab = in_ * (1 - c.p(3)), T: [string, number, number, number][] = [['head', 15.6 + 4.8 * apart, 1.2, 1], ['core', 12.6 + 2 * apart, 1.0, -1], ['arm.0', 11.5 + 1.6 * apart, 3.0 + 3.6 * apart, 1], ['arm.1', 11.5 + 1.6 * apart, 3.0 + 3.6 * apart, -1], ['cloth', 5.5, 3.6, 1], ['step', 0.9 - 3 * apart, 1.2 + 0.9 * apart, -1]];
      T.forEach(([n, h, dx, d], i) => { const a = lab * c.k(4.5 + i * 0.07, 4.8 + i * 0.07), X = x + d * dx * u, Y = at(h), E = x + d * 460; g.disc(X, Y, 3, 'cyan', a).path([[X, Y], [X + d * 26, Y - 22], [E, Y - 22]], 1.2, 'dim', a); g.text(n, E, Y - 32, { size: 20, face: 'm4', track: 0.02, align: d > 0 ? 'r' : 'l', color: 'cyan', a }); });
      const m = c.p(3); if (m > 0) measure(g, x + 330, at(0.1), x + 330, at(17.1), '1.0', 'dim', 0.9 * m, m); c.word(0, { mod: (_, a) => ({ dx: (1 - a) * -40 }) });
    },
  }),
  shot({
    id: 4, ch: 1, from: 7.64, to: 11.32, seed: '3E71D0B4', title: '填入参数', anchor: { lines: [6, 7], word: 'DATA' },
    words: [{ text: 'DATA', x: 128, y: 392, size: 300, track: 0.05, align: 'l', color: 'ice', from: 8.4, gap: 0.07, fade: 0.4 }],
    slot: { lines: [6, 7], x: 128, y: 960, size: 46, align: 'l', max: 900 },
    phases: [{ a: 7.64, b: 8.4, ease: '缓出', what: '参数表逐行打出，人形轮廓转为青色' }, { a: 8.4, b: 10.6, ease: '匀速', what: '数值离开表格，弯着飞向人形' }, { a: 8.6, b: 10.9, ease: '缓入缓出', what: '人形内部由下而上被数字填满' }, { a: 10.28, b: 10.9, ease: '强缓出', what: '填满的瞬间整具人形亮一次' }],
    hud: { bl: (c) => `args:${Math.min(8, Math.floor(c.p(2) * 8.9))}/8 · fill:${Math.round(c.p(2) * 100)}%`, br: 'LOAD' }, look: { hues: ['cyan', 'ice', 'dim'], glow: 0.35, curve: '冷静蓝' },
    spec: { layout: '主词在左上，参数表在主词下方；人形在右侧三分点不动。', body: '参数表 8 行等宽字，字号 26；飞行数字 90 个；人形内部数字网格约 1400 个，字号 17，只出现在轮廓以内。', beat: '每拍一行参数被确认，行首亮起青色方块。', note: '参数名是自拟的，与歌词无关。' },
    take: '人形轮廓', give: '人形轮廓与脚下的点',
    draw(g, c) {
      const x = 1330, y = 560, fill = c.p(2), f = c.fig('a', still, { x, y, size: 1000 }), done = c.p(3) * (1 - c.k(10.9, 11.3)), top = y + 450 - fill * 900; g.fig = f;
      const r = c.r('bits'); g.clip('figure'); for (let j = 0; j < 46; j++) for (let i = 0; i < 34; i++) { const Y = 116 + j * 21, X = x - 330 + i * 20; if (Y < top) continue; const q = Math.floor(c.t * (2 + 4 * r(i * 60 + j, 3)) + r(i * 60 + j) * 9), near = Math.exp(-(Y - top) / 70); g.text(fingerprints(q + Math.floor(r(i * 60 + j, 1) * 9)), X, Y, { size: 17, face: 'm4', track: 0, align: 'c', color: near > 0.4 ? 'ice' : 'cyan', a: 0.30 + 0.7 * near + 0.5 * done }); } g.clip('none');
      if (fill > 0 && fill < 1) { g.clip('figure'); g.line(x - 380, top, x + 380, top, 2, 'ice', 0.9); g.clip('none'); } g.figure(f, { color: done > 0 ? 'ice' : 'cyan', fill: 0, inner: 0.35, a: 0.9 });
      const rows = ['dim      = 3', 'pulse    = 130', 'seed     = 3E71D0B4', 'memory   = []', 'light    = 1.0', 'near     = 0.05', 'far      = Infinity', 'you      = ?']; terminal(g, c.t, 128, 500, 26, rows.map((s, i) => ({ text: s, at: 7.7 + i * 0.16, cps: 60, color: i === 7 ? 'violet' : 'ice' })), { a: 0.92, cursor: false }); rows.forEach((_, i) => { const a = c.k(8.6 + i * 0.27, 8.75 + i * 0.27); g.box(104, 500 + i * 44.2 - 8, 9, 20, i === 7 ? 'violet' : 'cyan', a); });
      const q = c.r('fly'); for (let i = 0; i < 90; i++) { const t0 = 8.45 + q(i) * 2.0, k = c.k(t0, t0 + 0.75, '缓入缓出'); if (k <= 0 || k >= 1) continue; const row = Math.floor(q(i, 1) * 8), X0 = 330 + q(i, 2) * 120, Y0_ = 492 + row * 44.2, X1 = x + (q(i, 3) - 0.5) * 180, Y1 = y + 430 - 860 * Math.min(1, fill + 0.02); const X = lerp(X0, X1, k), Yq = lerp(Y0_, Y1, k) - Math.sin(k * Math.PI) * (120 + 160 * q(i, 4)); g.text(String(Math.floor(q(i, 5) * 10)), X, Yq, { size: 22, face: 'm6', align: 'c', color: 'cyan', a: Math.sin(k * Math.PI) }); }
      c.word(0);
    },
  }),
  shot({
    id: 5, ch: 1, from: 11.32, to: 15.1, seed: '44A8E5C7', title: '立起世界', anchor: { lines: [8, 10], word: 'WORLD' },
    words: [{ text: 'WORLD', x: 960, y: 640, size: 300, track: 0.1, align: 'c', color: 'ice', from: 13.0, gap: 0.05, fade: 0.4 }],
    slot: { lines: [8, 10], x: 960, y: 850, size: 52, align: 'c', max: 1500 },
    phases: [{ a: 11.32, b: 12.6, ease: '强缓出', what: '网格从人形脚下铺到地平线，镜头后退' }, { a: 12.3, b: 13.3, ease: '缓入缓出', what: '平面卷成一颗经纬球' }, { a: 13.0, b: 13.7, ease: '缓出', what: '其余字母从球的两侧滑入，球成为字母 O' }, { a: 14.12, b: 14.6, ease: '缓出', what: '状态行打出，模拟开始' }],
    hud: { bl: () => 'grid:36x28 · R:1.00', br: 'RUN' }, look: { hues: ['cyan', 'ice', 'violet'], glow: 0.33, curve: '冷静蓝' },
    spec: { layout: '前半地平线在画面高 46%，人形居中；后半主词居中，经纬球占据字母 O 的位置。', body: '网格 36×28 条，线宽 1.3，远处变淡；经纬球半径 118 像素；人形缩到 96 像素高，站在球顶。', beat: '每拍一圈亮度从脚下沿网格向外传。', note: '世界是可以计算的，所以先是网格。' },
    take: '人形轮廓与脚下的点', give: '经纬球',
    draw(g, c) {
      const open = c.p(0), roll = c.p(1), l = c.layoutOf(0), o = l.glyphs[1]!, ox = 960 + o.x + ((o.o.x0 + o.o.x1) / 2) * l.size, oy = 640 + o.y + ((o.o.y0 + o.o.y1) / 2) * l.size, away = c.k(11.32, 13.2, '缓入缓出');
      const cam = new Cam([0, lerp(1.1, 3.4, away), lerp(4.2, 15, away)], [0, lerp(0.9, 0.2, away) + roll * 1.4, 0], 44, 0, lerp(lerp(1330, 960, open), ox, roll), lerp(540, oy, roll)), spin = c.t * 0.5 - 6, R = 1.55, pt = (u: number, v: number): P3 => { const lo = u * Math.PI + spin * roll, la = v * Math.PI * 0.5, s: P3 = [Math.sin(lo) * Math.cos(la) * R, Math.sin(la) * R + 1.6, Math.cos(lo) * Math.cos(la) * R], e = open * 24, p: P3 = [u * e, 0, v * e - 6 * open]; return [lerp(p[0], s[0], roll), lerp(p[1], s[1], roll), lerp(p[2], s[2], roll)]; };
      const wave = (d: number): number => Math.exp(-(((d - ((c.t - 11.2) % 0.923) * 1.35) / 0.10) ** 2)), al = (u: number, v: number): number => { const d = Math.hypot(u, v), back = roll > 0.5 ? (Math.cos(u * Math.PI + spin * roll) * Math.cos(v * Math.PI * 0.5) > -0.05 ? 1 : 0.22) : 1; return (0.55 * Math.exp(-d * 1.7 * (1 - roll)) + 0.10 + wave(d) * 0.8 * (1 - roll)) * back; };
      for (let i = 0; i <= 36; i++) { const u = (i / 36) * 2 - 1; cam.path(g, Array.from({ length: 37 }, (_, k) => pt(u, (k / 36) * 2 - 1)), 1.3, 'cyan', (q) => al(u, q * 2 - 1)); } for (let j = 0; j <= 28; j++) { const v = (j / 28) * 2 - 1; cam.path(g, Array.from({ length: 49 }, (_, k) => pt((k / 48) * 2 - 1, v)), 1.3, 'cyan', (q) => al(q * 2 - 1, v)); }
      const foot = cam.at([0, roll * (R + 1.6), 0])!, H = lerp(foot[2] * 1.72, 96, roll) * (20 / 17), shrink = H; const f = c.fig('a', (t) => alive(P.palm, t, 0.8), { x: foot[0], y: foot[1] - shrink * 0.45, size: shrink, yaw: -1.3 * c.k(11.9, 12.7, '缓入缓出'), line: lerp(2.6, 1.8, c.k(11.3, 12.6)) }); g.figure(f, { color: 'ice', inner: 0.4 }); if (roll < 1) g.halo(foot[0], foot[1], 120, 'cyan', 0.35 * (1 - roll));
      const k = c.p(2); c.word(0, { mod: (q, a) => ({ skip: q.i === 1, dx: (q.i < 1 ? -1 : 1) * (1 - k) * 260, a }) }); const s = c.t >= 14.12 ? c.k(14.12, 14.3) : 0; if (s > 0) { corners(g, 960, 556, 1330, 420, 40, 2, 'cyan', s * 0.9); terminal(g, c.t, 660, 800, 26, [{ text: 'simulation.state = RUNNING', at: 14.14, cps: 60, color: 'cyan' }], { a: 0.9 }); }
      void cross; void cloud; void TAU;
    },
  }),
];
