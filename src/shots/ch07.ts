import { type Gfx, TAU } from '../gfx/exports';
import type { Shot } from '../film';
import { clamp, lerp } from '../core/ease';
import { alive, P } from '../figure/poses';
import type { Pose } from '../figure/rig';
import { Cam, ellipse, type P3 } from '../prims';
import type { Color } from '../gfx/palette';
import type { Poly } from '../type/font';
import { standing } from './ch01';
import { shot } from './util';

// Chapter 7: its settings are handed over one by one: a bit, an hour, a direction, and at last its attention.
const still = (t: number): Pose => alive(standing, t, 0.8);
type Stick = readonly [number, number, number, number];
/** Letters built from five sticks each, so that one can turn into another. Unit box 0…1 wide, 0…1.36 high. */
const STICKS: Record<string, readonly Stick[]> = {
  F: [[0, 0, 0, 1.36], [0, 0, 0.82, 0], [0, 0.64, 0.68, 0.64], [0, 0, 0, 1.36], [0, 0.64, 0.68, 0.64]],
  M: [[0, 0, 0, 1.36], [0, 0, 0.5, 0.8], [0.5, 0.8, 1, 0], [1, 0, 1, 1.36], [0.5, 0.8, 1, 0]],
  A: [[0, 1.36, 0.5, 0], [0.5, 0, 1, 1.36], [0.19, 0.88, 0.81, 0.88], [0, 1.36, 0.5, 0], [0.5, 0, 1, 1.36]],
  P: [[0, 0, 0, 1.36], [0, 0, 0.78, 0], [0, 0.72, 0.78, 0.72], [0.78, 0, 0.78, 0.72], [0, 0, 0, 1.36]],
};
const stick = (g: Gfx, a: string, b: string, k: number, x: number, y: number, s: number, w: number, c: Color, al = 1): void => { STICKS[a]!.forEach((p, i) => { const q = STICKS[b]![i]!, e = clamp(k * 1.5 - i * 0.12, 0, 1), m = e < 0.5 ? 4 * e ** 3 : 1 - (-2 * e + 2) ** 3 / 2, v = p.map((z, j) => lerp(z, q[j]!, m)); g.line(x + v[0]! * s, y + v[1]! * s, x + v[2]! * s, y + v[3]! * s, w, c, al); }); };

export const CH07: Shot[] = [
  shot({
    id: 30, ch: 7, from: 88.88, to: 92.18, seed: '1A5D0F92', title: '一个比特', anchor: { lines: [56, 57], word: 'F → M' },
    words: [],
    slot: { lines: [56, 57], x: 960, y: 985, size: 46, align: 'c', max: 1500 },
    phases: [{ a: 88.88, b: 89.7, ease: '缓出', what: '观察点成为一个比特，周围铺开 25×11 的比特阵' }, { a: 89.76, b: 90.4, ease: '强缓出', what: '五根笔画从中心甩出，拼成第一个字母' }, { a: 91.22, b: 91.74, ease: '缓入缓出', what: '笔画绕端点转动，拼成第二个字母；翻转从中心向外传，整片比特阵依次翻面' }, { a: 91.2, b: 91.9, ease: '缓入缓出', what: '人形同步转身，正面变成背面' }],
    hud: { bl: (c) => `state:${c.t < 91.5 ? '0' : '1'} · cells:275`, br: 'TOGGLE' }, look: { hues: ['purple', 'violet', 'ice'], glow: 0.33, curve: '紫' },
    spec: { layout: '字母在左侧三分点，高约占画面 48%；人形在右侧三分点，高约占画面 78%；比特阵作为低亮背景铺满全幅。', body: '字母由 5 根粗 56 像素的圆头直线拼成，高 517 像素；比特阵 275 格，每格一个字号 26 的 0 或 1；人形轮廓线宽 3。', beat: '翻转波每拍向外推进约 340 像素。', note: '只当作一个开关的两种状态，不做刻板印象式的表现。字母由笔画拼出，不用字体。' },
    take: '一个点', give: '一个光点',
    draw(g, c) {
      const field = c.p(0), form = c.p(1), k = clamp((c.t - 91.22) / 0.52, 0, 1), turnB = c.p(3), r = c.r('bits'); for (let j = 0; j < 11; j++) for (let i = 0; i < 25; i++) { const x = 60 + i * 75, y = 70 + j * 94, d = Math.hypot(x - 520, y - 520), on = clamp(field * 2.2 - d / 900, 0, 1), front = (c.t - 91.3) * 1700 - d, flip = clamp(front / 160, 0, 1), base = r(j * 25 + i) < 0.5 ? 0 : 1, bit = flip > 0.5 ? 1 - base : base, lit = flip > 0 && flip < 1 ? 1 : 0; if (on > 0) g.text(String(bit), x, y + 10, { size: 26, face: 'm4', track: 0, align: 'c', color: lit ? 'ice' : bit ? 'violet' : 'dim', a: on * (lit ? 1 : 0.42) }); }
      g.box(585, 520, 640, 700, 'deep', 0.86 * form, { rad: 30 }).box(1385, 540, 560, 900, 'deep', 0.86 * c.k(89.4, 90), { rad: 30 });
      const s = 380 * lerp(0.2, 1, form), x = 585 - 0.45 * s, y = 520 - 0.68 * s, ripe = c.t > 91.74 ? Math.exp(-(c.t - 91.74) * 7) : c.t > 90.86 && c.t < 91.2 ? Math.exp(-(c.t - 90.86) * 7) : 0; if (form < 1) { g.halo(lerp(260, 585, c.k(88.88, 89.76, '缓入缓出')), lerp(505, 520, c.k(88.88, 89.76, '缓入缓出')), 150, 'violet', 0.6 * (1 - form)).disc(lerp(260, 585, c.k(88.88, 89.76, '缓入缓出')), lerp(505, 520, c.k(88.88, 89.76, '缓入缓出')), 9, 'ice', 1 - form); } stick(g, 'F', 'M', k, x - 0.05 * s * k, y, s, 56 + 8 * ripe, k > 0 && k < 1 ? 'purple' : 'ice', form);
      const f = c.fig('a', still, { x: 1385, y: 540, size: 960, yaw: Math.PI * turnB, line: 3 }); g.figure(f, { a: c.k(89.5, 90.1), inner: 0.4, reveal: c.k(89.5, 90.3) * 1.05 }); const e = c.k(91.9, 92.18, '缓入'); if (e > 0) g.halo(960, 540, 200, 'ice', e * 0.6).disc(960, 540, 10 * e, 'ice', e);
      for (const [i, n] of ['0', '1'].entries()) { const on = i === (k > 0.5 ? 1 : 0), X = 505 + i * 160; g.arc(X, 925, 15, 2.4, on ? 'purple' : 'dim', form); if (on) g.disc(X, 925, 8, 'ice', form); g.text(n, X + 30, 937, { size: 34, face: 'm4', align: 'l', color: on ? 'ice' : 'dim', a: form }); }
    },
  }),
  shot({
    id: 31, ch: 7, from: 92.18, to: 95.9, seed: '21C8B743', title: '昼夜', anchor: { lines: [58, 59], word: 'AM → PM' },
    words: [{ text: 'AM', x: 128, y: 620, size: 230, track: 0.04, align: 'l', color: 'ice', from: 94.0, gap: 0.07, fade: 0.3 }, { text: 'PM', x: 1792, y: 620, size: 230, track: 0.04, align: 'r', color: 'ice', from: 94.0, gap: 0.07, fade: 0.3 }],
    slot: { lines: [58, 59], x: 960, y: 1010, size: 44, align: 'c', max: 1500 },
    phases: [{ a: 92.18, b: 92.9, ease: '强缓出', what: '光点升到轨道上成为太阳，下方长出经纬球与 24 小时刻度环' }, { a: 92.6, b: 95.7, ease: '缓入缓出', what: '太阳绕球一周走过半圈，晨昏线随之转动，球顶人形的影子由长变短再变长' }, { a: 94.52, b: 94.7, ease: '硬切', what: '左侧主词被点亮' }, { a: 95.36, b: 95.5, ease: '硬切', what: '太阳越过正午线，左侧熄灭，右侧点亮' }],
    hud: { bl: (c) => { const h = lerp(4, 20, c.p(1)); return `utc:${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')} · tilt:23.4`; }, br: 'CYCLE' }, look: { hues: ['violet', 'warm', 'ice'], glow: 0.35, curve: '紫' },
    spec: { layout: '球心 (50%, 54%)，半径 230 像素，刻度环半径 420 像素；两组主词在球的左右两侧，基线同在画面高 57%。', body: '经线 12 条、纬线 9 条；刻度 96 根，整点加长；太阳半径 24 像素，沿半径 330 的轨道运行；背光面用深蓝半圆压暗。', beat: '每拍刻度环走一格。', note: '太阳是全片第二次使用暖色。' },
    take: '一个光点', give: '一圈刻度环',
    draw(g, c) {
      const up = c.p(0), cx = 960, cy = 585, R = 230, go = c.k(95.6, 95.9, '缓入'), am = c.t >= 94.52 && c.t < 95.36, pm = c.t >= 95.36, th = lerp(Math.PI * 1.10, -Math.PI * 0.10, clamp((c.t - 92.6) / (95.36 - 92.6), 0, 1) * 0.5 + 0.5 * clamp((c.t - 95.36) / 0.5, 0, 1) * 0.55), sx = cx + Math.cos(th) * 330, sy = cy - Math.sin(th) * 330;
      for (let i = 0; i < 96; i++) { const t = (i / 96) * TAU - Math.PI / 2, big = i % 4 === 0, on = c.k(92.3 + i * 0.005, 92.6 + i * 0.005) * (1 - go * 0.0), l = (big ? 26 : 12) * on; g.line(cx + Math.cos(t) * 420, cy + Math.sin(t) * 420, cx + Math.cos(t) * (420 + l), cy + Math.sin(t) * (420 + l), big ? 2.6 : 1.4, big ? 'violet' : 'dim', on); if (big && i % 12 === 0) { const h = (i / 4 + 12) % 24; if (t < 0.4 && t > -Math.PI - 0.4) g.text(String(h).padStart(2, '0'), cx + Math.cos(t) * 474, cy + Math.sin(t) * 474 + 10, { size: 26, face: 'm4', track: 0, align: 'c', color: 'violet', a: on }); } }
      const lit = (nx: number, ny: number): number => clamp(0.30 + 0.9 * (nx * Math.cos(th) - ny * Math.sin(th)), 0.10, 1), q = up; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI + c.t * 0.25, w = Math.cos(a) * R * q; g.path(Array.from({ length: 41 }, (_, j) => { const v = -Math.PI / 2 + (j / 40) * Math.PI; return [cx + Math.cos(v) * w, cy + Math.sin(v) * R * q] as [number, number]; }), 1.5, 'purple', (_, j) => { const v = -Math.PI / 2 + (j / 40) * Math.PI; return lit(Math.cos(v) * Math.cos(a), Math.sin(v)) * 0.9; }); } for (let j = 1; j < 9; j++) { const v = -Math.PI / 2 + (j / 9) * Math.PI; g.path(ellipse(cx, cy + Math.sin(v) * R * q, Math.cos(v) * R * q, Math.cos(v) * 22 * q, 0, 60, 0, Math.PI), 1.5, 'purple', (t) => lit(Math.cos(v) * Math.cos(t * Math.PI), Math.sin(v)) * 0.8); } g.path(ellipse(cx, cy, R * q, R * q, 0, 140), 3, 'ice', (t) => lit(Math.cos(t * TAU), Math.sin(t * TAU)), true);
      g.path(ellipse(cx, cy, 16, R * q, -th, 60, -Math.PI / 2, Math.PI / 2), 2, 'cyan', 0.9 * up); const px = lerp(960, sx, up), py = lerp(540, sy, up); g.halo(px, py, 190, 'warm', 0.6 * up).disc(px, py, lerp(10, 24, up), 'warm', 1); for (let i = 0; i < 12; i++) { const t = (i / 12) * TAU + c.t * 0.4; g.line(px + Math.cos(t) * 34, py + Math.sin(t) * 34, px + Math.cos(t) * (46 + 6 * c.beat), py + Math.sin(t) * (46 + 6 * c.beat), 3, 'warm', up); } g.path(ellipse(cx, cy, 330, 330, 0, 90, -Math.PI, 0), 1.2, 'dim', 0.8 * up);
      const H = 170, f = c.fig('a', (t) => alive(P.palm, t, 0.8), { x: cx, y: cy - R - H * 0.4, size: H, yaw: lerp(1.3, -1.3, c.k(95.2, 95.6, '缓入缓出')), line: 2 }); const sh = -Math.cos(th) / Math.max(0.16, Math.sin(th)), len = clamp(Math.abs(sh), 0, 3.2) * 46 * Math.sign(sh); if (Math.sin(th) > 0) g.path(Array.from({ length: 16 }, (_, i) => { const a = -Math.PI / 2 + ((len / R) * i) / 15; return [cx + Math.cos(a) * (R + 4), cy + Math.sin(a) * (R + 4)] as [number, number]; }), 7, 'violet', (t) => (1 - t) * 0.9 * up); g.figure(f, { a: c.k(92.8, 93.3), inner: 0.3 });
      c.word(0, { mod: (_, a) => ({ a: a * 0.9, outline: 2.4, color: 'dim' }) }); c.word(1, { mod: (_, a) => ({ a: a * 0.9, outline: 2.4, color: 'dim' }) }); if (am) c.word(0, { mod: () => ({ color: 'warm' }) }); if (pm) c.word(1, { mod: () => ({ color: 'violet' }) });
    },
  }),
  shot({
    id: 32, ch: 7, from: 95.9, to: 99.46, seed: '29F06EBD', title: '方向', anchor: { lines: [60, 61], word: 'ROLE' },
    words: [{ text: 'ROLE', x: 960, y: 640, size: 240, track: 0.22, align: 'c', color: 'ice', from: 96.7, gap: 0.07, fade: 0.3 }],
    slot: { lines: [60, 61], x: 960, y: 1010, size: 44, align: 'c', max: 1500 },
    phases: [{ a: 95.9, b: 96.7, ease: '缓入缓出', what: '刻度环一分为二，上下两圈节点由 48 条直线相连' }, { a: 96.4, b: 98.2, ease: '匀速', what: '箭头沿直线由上圈流向下圈' }, { a: 98.22, b: 99.14, ease: '缓入缓出', what: '两圈相对扭转半周，直线束腰、交叉、再张开，上下位置互换' }, { a: 98.68, b: 99.46, ease: '匀速', what: '箭头全部反向' }],
    hud: { bl: () => 'nodes:96 · edges:48', br: 'REVERSE' }, look: { hues: ['violet', 'purple', 'ice'], glow: 0.33, curve: '紫' },
    spec: { layout: '两圈节点上下对置，构成直纹曲面，占画面宽 62%、高 74%；主词悬在束腰处。', body: '每圈 48 个节点，半径 5 像素；直线 48 条，线宽 1.6；每条线上 3 个箭头；主词背后压一层深蓝。', beat: '每拍箭头前进一格。', note: '本句涉及角色互换，按规范只画节点、连线和方向，不做具象。' },
    take: '一圈刻度环', give: '同心圆环',
    draw(g, c) {
      const split = c.p(0), tw = c.p(2), rev = c.t > 98.68, cam = new Cam([0, lerp(5.2, 1.7, split), lerp(0.3, 7.4, split)], [0, 0, 0], 46), n = 48, R = lerp(2.5, 2.75, split), hh = 1.85 * split * Math.cos(tw * Math.PI), spin = (c.t - 95.9) * 0.35, a0 = lerp(0.05, 0.62, split), tws = a0 + tw * Math.PI, top = (i: number): P3 => { const t = (i / n) * TAU + spin; return [Math.cos(t) * R, hh, Math.sin(t) * R]; }, bot = (i: number): P3 => { const t = (i / n) * TAU + spin + tws * 1.2 + 0.4; return [Math.cos(t) * R, -hh, Math.sin(t) * R]; };
      for (let i = 0; i < n; i++) { const A = top(i), B = bot(i), za = (A[2] + R) / (2 * R), zb = (B[2] + R) / (2 * R), mid = clamp((za + zb) / 2, 0.1, 1); cam.line(g, A, B, 1.6, i % 4 === 0 ? 'ice' : 'violet', split * (0.18 + 0.7 * mid)); const p = cam.at(A), q = cam.at(B); if (!p || !q) continue; g.disc(p[0], p[1], 5, 'purple', 0.3 + 0.7 * za).disc(q[0], q[1], 5, 'cyan', split * (0.3 + 0.7 * zb));
        if (i % 2 === 0) for (let k = 0; k < 3; k++) { let s = ((c.t - 0.298) / 0.4615385 / 3 + k / 3 + i * 0.013) % 1; if (rev) s = 1 - s; const x = lerp(p[0], q[0], s), y = lerp(p[1], q[1], s), d = Math.atan2(q[1] - p[1], q[0] - p[0]) + (rev ? Math.PI : 0), z = 11 * (0.5 + 0.7 * mid), al = c.k(96.4, 96.8) * (0.25 + 0.75 * mid) * Math.sin(s * Math.PI) ** 0.5; g.path([[x - Math.cos(d - 0.5) * z, y - Math.sin(d - 0.5) * z], [x, y], [x - Math.cos(d + 0.5) * z, y - Math.sin(d + 0.5) * z]] as Poly, 2.4, rev ? 'cyan' : 'purple', al); } }
      g.box(960, 556, 1010, 235, 'deep', 0.80 * c.k(96.6, 96.9) * (1 - c.k(99.1, 99.46)), { rad: 24 }); const out = c.k(99.2, 99.46, '缓入'); c.word(0, { a: 1 - out, mod: (_, a) => ({ a, scale: Math.max(0.02, Math.abs(Math.cos(tw * Math.PI))) }) }); const lab = (y: number, s: string, a: number): void => { g.text(s, 1520, y, { size: 34, face: 'm4', track: 0.02, align: 'l', color: s === 'out' ? 'purple' : 'cyan', a }); }; const la = c.k(96.4, 96.8) * (1 - out); lab(300, rev ? 'in' : 'out', la); lab(865, rev ? 'out' : 'in', la);
    },
  }),
  shot({
    id: 33, ch: 7, from: 99.46, to: 103.74, seed: '30B7D5A8', title: '出神', anchor: { lines: [62, 63], word: 'TRANCE' },
    words: [{ text: 'TRANCE', x: 960, y: 584, size: 122, track: 0.1, align: 'c', color: 'ice', from: 100.9, gap: 0.06, fade: 0.4, note: '特例：主词要放进圆环中央的空处' }],
    slot: { lines: [62, 63], x: 960, y: 1022, size: 40, align: 'c', max: 1500 },
    phases: [{ a: 99.46, b: 100.9, ease: '缓出', what: '圆环旋成对数螺线，不断流向中心' }, { a: 100.9, b: 101.76, ease: '缓入缓出', what: '螺线减速，凝成五圈相接的弯月图案' }, { a: 101.76, b: 103.5, ease: '硬切', what: '画面完全停住。图案一动不动，看上去却仍在转' }, { a: 103.5, b: 103.74, ease: '缓入', what: '图案碎成光点' }],
    hud: { bl: (c) => (c.t > 101.76 && c.t < 103.5 ? 'omega:0.000 rad/s' : 'omega:2.166 rad/s'), br: 'HOLD' }, look: { hues: ['violet', 'cyan', 'ice'], glow: 0.0, grain: 0, curve: '紫' },
    spec: { layout: '图案以画面中心为圆心，外径占画面高 94%；中心留出直径 700 像素的深色圆盘放主词。', body: '同心圆环 5 圈，每圈 36 组弯月，每组按深蓝、蓝紫、冰白、主青四级明度排列，相邻圆环方向相反；停住时关闭颗粒与辉光。', beat: '停住的 1.7 秒里没有任何节拍反应，这是全片唯一一处。', note: '静止的图案看起来在动，动作发生在观众眼里。效果因人而异。' },
    take: '同心圆环', give: '散开的光点',
    draw(g, c) {
      const set = c.p(1), out = c.p(3), t = Math.min(c.t, 101.76), u = t - 99.46, w = 2.1 * u - 0.35 * u * u + (t > 100.9 ? 0 : 0), hold = c.t >= 101.76;
      g.field(`vec2 q=p-vec2(960.,540.); vec3 s=vec3(0.); float al=0.; for(int j=0;j<3;j++) for(int i=0;i<3;i++){ vec2 z=q+(vec2(float(i),float(j))-1.)*uV.z*.34; float r=length(z),a=atan(z.y,z.x),lr=log(max(r,1.)/350.)/log(508./350.)*5.; float ring=floor(lr),v=fract(lr),d=mod(ring,2.)<.5?1.:-1.; float bow=(1.-pow(2.*v-1.,2.))*.42; float spin=K.x*d*(1.-K.y*0.)*1.; float ph=(a*36./TAU)+d*bow+spin*3.+ring*.5; float swirl=(a*12./TAU)+lr*1.2-K.x*3.; float f=fract(mix(swirl,ph,K.y)*d),e; float k=f*4.; vec3 col=k<1.?DEEP*.6:k<2.?VIOLET*.62:k<3.?ICE*.92:CYAN*.80; float edge=smoothstep(.0,.05,v)*smoothstep(1.,.95,v); col=mix(DEEP*.6,col,mix(1.,edge,K.y)); float on=step(0.,lr)*step(lr,5.); s+=col*on; al+=on; } c=vec4(al>0.?s/al:vec3(0.),al/9.*K.z*(1.-K.w));`, { K: [w, set, c.k(99.46, 100.1) * 0.86, out] });
      const r = c.r('burst'); if (out > 0) for (let i = 0; i < 900; i++) { const a = r(i) * TAU, d = lerp(350, 508, r(i, 1)) * (1 + out * 0.6 * (r(i, 2) - 0.2)); g.disc(960 + Math.cos(a) * d * (1 + out * 0.4), 540 + Math.sin(a) * d, 2.4, i % 3 ? 'violet' : 'ice', out); } g.arc(960, 540, 344, 2, 'violet', (1 - out) * c.k(100, 100.5)); if (!hold) g.arc(960, 540, 330 - 12 * c.beat, 1.4, 'purple', 0.7 * set); c.word(0, { a: 1 - out });
    },
  }),
];
