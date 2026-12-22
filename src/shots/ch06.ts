import { type Gfx, TAU } from '../gfx/exports';
import type { Shot } from '../film';
import { clamp, lerp } from '../core/ease';
import { alive, P } from '../figure/poses';
import type { Pose } from '../figure/rig';
import { Cam, migrate, morph, param, turn, type P3 } from '../prims';
import type { Color } from '../gfx/palette';
import { type Poly, resample } from '../type/font';
import { standing } from './ch01';
import { shot } from './util';

// Chapter 6: the same outline is bent into other forms, each with something to give.
const still = (t: number): Pose => alive(standing, t, 0.8);
export const petting = (t: number): Pose => alive(P.palm, t, 0.7);
/** Solid of revolution with a bent axis: `r` is its profile from top (0) to bottom (1), `lobes` ripples it sideways. */
interface Solid { r: (v: number) => number; len: number; bend: number; lobes: number }
const LONG: Solid = { r: (v) => 0.86 * Math.max(0, Math.sin(Math.PI * v ** 1.3)) ** 0.5 * (0.52 + 0.48 * v), len: 3.8, bend: 0.8, lobes: 0 };
const ROUND: Solid = { r: (v) => 1.32 * Math.max(0, Math.sin(Math.PI * v)) ** 0.62, len: 2.15, bend: 0, lobes: 0.055 };
const mixS = (a: Solid, b: Solid, k: number): Solid => ({ r: (v) => lerp(a.r(v), b.r(v), k), len: lerp(a.len, b.len, k), bend: lerp(a.bend, b.bend, k), lobes: lerp(a.lobes, b.lobes, k) });
const surf = (s: Solid, u: number, v: number, k = 1): P3 => { const r = s.r(v) * k * (1 + s.lobes * Math.cos(5 * u) * Math.sin(Math.PI * v) ** 0.5), y = (0.5 - v) * s.len + s.lobes * 3.2 * Math.exp(-((v / 0.16) ** 2)) * -1; return [Math.cos(u) * r + s.bend * ((v - 0.5) ** 2 * 4 - 0.35), y, Math.sin(u) * r]; };
/** Draws the solid as meridians and parallels; `sweep` 0…1 turns the profile around its axis, `cut` opens a wedge toward the viewer. */
const solid = (g: Gfx, cam: Cam, s: Solid, o: { yaw: number; tilt: number; roll: number; sweep: number; cut: number; a: number; lo: Color; hi: Color; nu?: number; nv?: number }): void => {
  const nu = o.nu ?? 44, nv = o.nv ?? 20, T = (p: P3): P3 => turn(turn(p, o.yaw), 0, o.tilt, o.roll), face = (u: number, v: number): number => { const n = T([Math.cos(u), 0.35 * (0.5 - v), Math.sin(u)]); return n[2]; }, open = (u: number): number => { let d = ((u + o.yaw - Math.PI / 2 + Math.PI * 9) % TAU) - Math.PI; d = Math.abs(d); return o.cut <= 0 ? 1 : clamp((d - 0.95 * o.cut) * 9, 0, 1); }, al = (u: number, v: number): number => (0.16 + 0.84 * clamp(face(u, v) * 1.1 + 0.05, 0, 1)) * open(u) * o.a;
  for (let i = 0; i < nu * Math.min(1, o.sweep); i++) { const u = -Math.PI / 2 - o.yaw + (i / nu) * TAU, edge = o.sweep < 1 && i >= nu * o.sweep - 1.5; cam.path(g, Array.from({ length: 33 }, (_, k) => T(surf(s, u, k / 32))), edge ? 3 : 1.5, (t) => (edge ? 'ice' : t < 0.3 ? o.hi : o.lo), (t) => (edge ? 1 : al(u, t))); }
  for (let j = 1; j < nv; j++) { const v = j / nv, n = Math.max(2, Math.round(64 * Math.min(1, o.sweep))); cam.path(g, Array.from({ length: n + 1 }, (_, k) => T(surf(s, -Math.PI / 2 - o.yaw + (k / 64) * TAU, v))), 1.3, o.lo, (t) => al(-Math.PI / 2 - o.yaw + t * (n + 1) / 64 * TAU, v) * 0.9); }
};
/** The solid's own silhouette, for the outline to turn into. */
const rim = (cam: Cam, s: Solid, tilt: number, roll: number): Poly => { const f = (u: number, v: number): [number, number] => { const q = cam.at(turn(surf(s, u, v), 0, tilt, roll))!; return [q[0], q[1]]; }; return [...Array.from({ length: 60 }, (_, i) => f(Math.PI, 1 - i / 60)), ...Array.from({ length: 60 }, (_, i) => f(0, i / 60))]; };
/** A seated cat in one line, on a 200-wide board with the ground at 0. */
const CAT: readonly [number, number][] = [[-34, 0], [-41, -9], [-40, -24], [-33, -42], [-25, -56], [-21, -66], [-25, -73], [-28, -84], [-27, -97], [-26, -113], [-23, -118], [-17, -112], [-10, -105.5], [0, -104.5], [10, -105.5], [17, -112], [23, -118], [26, -113], [27, -97], [28, -84], [25, -73], [21, -66], [25, -56], [33, -42], [40, -24], [41, -9], [38, -2]];
const smooth = (p: readonly (readonly [number, number])[], n = 9): Poly => { const o: Poly = []; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)]!, b = p[i]!, c = p[i + 1]!, d = p[Math.min(p.length - 1, i + 2)]!; for (let k = 0; k < n; k++) { const t = k / n, f = (q: 0 | 1): number => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3); o.push([f(0), f(1)]); } } o.push([p[p.length - 1]![0], p[p.length - 1]![1]]); return o; };
const CX = 900, GY = 862, CS = 5.7;
/** The whole line: ground, cat, tail, ground. */
const catLine = (t: number, breathe: number): Poly => { const w = Math.sin(t * 2.2), tail: [number, number][] = [[38, -2], [54, 0], [70, -6], [80, -20 - 2 * w], [80, -38 - 4 * w], [70 - 3 * w, -50 - 5 * w], [60 - 7 * w, -46 - 3 * w]], body = smooth(CAT.map(([x, y]) => [x * (1 + breathe * 0.02 * Math.sin((-y / 118) * Math.PI)), y * (1 + breathe * 0.008)] as [number, number])), all = [...body, ...smooth(tail).slice(1)]; return all.map(([x, y]) => [CX + x * CS, GY + y * CS] as [number, number]); };
const zig = (x: number): number => 470 + (Math.abs(((x / 74) % 2) - 1) - 0.5) * 86;

export const CH06: Shot[] = [
  shot({
    id: 26, ch: 6, from: 74.2, to: 77.9, seed: 'F6D2487A', title: '养分', anchor: { lines: [44, 46], word: 'NUTRIENTS' },
    words: [{ text: 'NUTRIENTS', x: 960, y: 985, size: 210, track: 0.07, align: 'c', color: 'ice', from: 77.2, gap: 0.03, fade: 0.24 }],
    slot: { lines: [44, 46], x: 128, y: 200, size: 46, align: 'l', max: 900 },
    phases: [{ a: 74.2, b: 74.95, ease: '缓入缓出', what: '人形的外轮廓弯成一条长果实的剖面线' }, { a: 74.95, b: 75.7, ease: '缓入缓出', what: '剖面线绕轴转一圈，旋成线框实体' }, { a: 75.75, b: 76.2, ease: '强缓出', what: '正面切开一个口，露出里面的种子' }, { a: 76.15, b: 77.5, ease: '匀速', what: '种子逐颗飞向左侧，变成成分表上的长条' }],
    hud: { bl: () => 'r(v)=sin(pi v^1.3)^.5 · 44x20', br: 'LATHE' }, look: { hues: ['violet', 'purple', 'ice'], glow: 0.33, curve: '紫' },
    spec: { layout: '实体在右侧三分点，占画面高约 66%；成分表在左侧中部；主词在下方居中。', body: '旋转曲面一个：经线 44 条、纬线 19 条，线宽 1.5；种子 72 颗；成分条 5 根，最长 520 像素，条高 22 像素。', beat: '每拍实体沿轴自转一格，成分条随种子到达增长。', note: '只画公式旋出的线框，不画写实蔬菜。' },
    take: '轮廓线', give: '轮廓线',
    draw(g, c) {
      const cam = new Cam([0, 0, 8.4], [0, 0, 0], 40, 0, 1400, 455), tilt = 0.34, roll = -0.42, k = c.p(0), sweep = c.p(1), cut = c.p(2), me = c.once('me', () => c.contour('me', still, 74.2, { size: 700, span: 20, mid: 9 }).map(([x, y]) => [x + 960, y + 560] as [number, number])), prof = c.once('rim', () => rim(cam, LONG, tilt, roll));
      const yaw = c.k(74.95, 77.9, '匀速') * 1.6 + 0.05 * c.beat; if (sweep < 1) g.path(morph(me, prof, k, 260), 3, k > 0.5 ? 'purple' : 'ice', 1 - c.k(75.3, 75.7), true); if (k >= 1 && sweep < 1) { const a = cam.at(turn([0, 2.5, 0], 0, tilt, roll))!, b = cam.at(turn([0, -2.5, 0], 0, tilt, roll))!; g.dash(a[0], a[1], b[0], b[1], 1.6, 'cyan', 0.9 * (1 - sweep), 14, 8); }
      const T = (p: P3): P3 => turn(turn(p, yaw), 0, tilt, roll); if (sweep > 0) { solid(g, cam, LONG, { yaw, tilt, roll, sweep, cut, a: 1, lo: 'violet', hi: 'purple' }); for (let i = 0; i < 5; i++) cam.path(g, Array.from({ length: 14 }, (_, q) => { const u = (i / 5) * TAU + (q / 13 - 0.5) * 1.1, v = 0.02 + 0.16 * (1 - Math.abs(q / 13 - 0.5) * 2); return T(surf(LONG, u, v, 1.06)); }), 2, 'cyan', sweep * 0.8); cam.line(g, T([LONG.bend * 0.65, 1.85, 0]), T([LONG.bend * 0.9, 2.4, 0.1]), 6, 'cyan', sweep * 0.9); }
      const r = c.r('seed'), rows = ['K', 'Mg', 'C', 'Fe', 'N'], want = [520, 410, 330, 210, 140], got = [0, 0, 0, 0, 0], tab = c.k(75.9, 76.2); for (let i = 0; i < 72; i++) { const v = 0.32 + 0.58 * r(i), u = r(i, 1) * TAU, rr = 0.75 * Math.sqrt(r(i, 2)), p = cam.at(T(surf(LONG, u, v, rr)))!, row = i % 5, t0 = 76.15 + (i / 72) * 1.05, f = c.k(t0, t0 + 0.4, '缓入缓出'), len = (want[row]! * (Math.floor(i / 5) + 1)) / 15; if (f >= 1) got[row] = Math.max(got[row]!, len); const q = migrate([p[0], p[1]], [270 + len, 372 + row * 78], f, 0, r(i, 3)); if (f < 1) g.disc(q[0], q[1], 5, 'ice', cut).disc(q[0], q[1], 9, 'purple', cut * 0.35); }
      rows.forEach((s, i) => { const y = 372 + i * 78; g.text(s, 236, y + 14, { size: 40, face: 'm4', track: 0, align: 'r', color: 'ice', a: tab }); g.box(270 + 260, y, 520, 22, 'dim', 0.55 * tab, { stroke: 1.4 }); if (got[i]! > 0) g.box(270 + got[i]! / 2, y, got[i]!, 22, i % 2 ? 'violet' : 'purple', 1); g.text(`${Math.round((got[i]! / 520) * 100)}%`, 812, y + 11, { size: 28, face: 'm4', track: 0, align: 'l', color: 'dim', a: tab }); }); c.word(0);
    },
  }),
  shot({
    id: 27, ch: 6, from: 77.9, to: 81.56, seed: 'FD0B96C5', title: '抗氧化', anchor: { lines: [47, 49], word: 'ANTIOXIDANTS' },
    words: [{ text: 'ANTIOXIDANTS', x: 960, y: 985, size: 186, track: 0.05, align: 'c', color: 'ice', from: 80.64, gap: 0.025, fade: 0.22 }],
    slot: { lines: [47, 49], x: 960, y: 200, size: 46, align: 'c', max: 1500 },
    phases: [{ a: 77.9, b: 78.6, ease: '缓入缓出', what: '长实体收短鼓起，变成五瓣的圆形实体' }, { a: 79.0, b: 79.7, ease: '缓入', what: '镜头冲进表面，网格变成分子' }, { a: 79.5, b: 80.1, ease: '强缓出', what: '一条单双键交替的长链横贯画面' }, { a: 79.8, b: 80.64, ease: '缓入缓出', what: '缺一个电子的自由基抖动着靠近' }, { a: 80.64, b: 80.95, ease: '缓入缓出', what: '长链让出一个电子，自由基的缺口合上' }],
    hud: { bl: (c) => `bonds:26 · e:${c.p(4) >= 1 ? 'shared' : 'missing'}`, br: 'DONATE' }, look: { hues: ['purple', 'cyan', 'ice'], glow: 0.35, curve: '紫' },
    spec: { layout: '分子链在画面高 43%，横贯全宽；自由基在链的上方三分点；主词在下方居中。', body: '长链 26 段，每段水平 74 像素，双键间距 14 像素，线宽 4；电子 13 颗；自由基由一圈缺口圆环和 7 颗电子组成，半径 74 像素。', beat: '每拍电子沿双键整体移动一格。', note: '给出去的是自己的一个电子。' },
    take: '轮廓线', give: '一条横贯画面的线',
    draw(g, c) {
      const k = c.p(0), dive = c.p(1), chain = c.p(2), S = mixS(LONG, ROUND, k), z = lerp(8.4, 2.05, dive), cam = new Cam([0, 0, z], [0, 0, 0], 40, 0, lerp(1400, 960, c.k(77.9, 78.8, '缓入缓出')), lerp(455, 470, k)), a = 1 - c.k(79.35, 79.75); if (a > 0) solid(g, cam, S, { yaw: 1.6 + (c.t - 77.9) * 0.55, tilt: lerp(0.34, 0.42, k), roll: lerp(-0.42, 0.06, k), sweep: 1, cut: 1 - c.k(77.9, 78.4), a, lo: 'purple', hi: 'violet', nu: 50, nv: 22 }); if (a > 0) for (let i = 0; i < 5; i++) { const T = (p: P3): P3 => turn(turn(p, 1.6 + (c.t - 77.9) * 0.55), 0, lerp(0.34, 0.42, k), lerp(-0.42, 0.06, k)); cam.path(g, Array.from({ length: 14 }, (_, q) => { const u = (i / 5) * TAU + (q / 13 - 0.5) * 0.7, v = 0.02 + 0.2 * (1 - Math.abs(q / 13 - 0.5) * 2); return T(surf(S, u, v, 1.05)); }), 2.2, 'cyan', a * 0.9); }
      if (chain > 0) {
        const n = 26, X = (i: number): number => 960 + (i - n / 2) * 74, Y = (i: number): number => 470 + (i % 2 ? 43 : -43) + 5 * Math.sin(c.t * 5 + i * 0.7), w = (i: number): number => clamp(chain * 1.5 - Math.abs(i - n / 2) / n, 0, 1), sh = Math.floor((c.t - 0.298) / 0.4615385) % 2, slip = c.k(0.298 + Math.floor((c.t - 0.298) / 0.4615385) * 0.4615385, 0.298 + Math.floor((c.t - 0.298) / 0.4615385) * 0.4615385 + 0.2, '缓入缓出');
        for (let i = 0; i < n; i++) { const A = w(i), x0 = X(i), y0 = Y(i), x1 = X(i + 1), y1 = Y(i + 1), l = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / l, ny = (x1 - x0) / l, d = (i % 2 === sh ? slip : 1 - slip); g.line(x0, y0, x1, y1, 4, 'purple', A); if (d > 0.01) g.line(lerp(x0, x1, 0.16) + nx * 14, lerp(y0, y1, 0.16) + ny * 14, lerp(x0, x1, 0.84) + nx * 14, lerp(y0, y1, 0.84) + ny * 14, 4, 'cyan', A * d); g.disc(x0, y0, 9, 'deep', A).disc(x0, y0, 7, 'ice', A); if (i % 4 === 2) { const s = i % 2 ? 1 : -1; g.line(x0, y0, x0, y0 + s * 62, 3, 'purple', A * 0.8).disc(x0, y0 + s * 66, 5, 'violet', A); } }
        for (let i = 0; i < 13; i++) { const j = i * 2 + sh + slip, x = 960 + (j - n / 2) * 74, y = lerp(Y(Math.floor(j)), Y(Math.floor(j) + 1), j % 1); if (i === 8 && c.p(4) > 0) continue; g.halo(x, y, 34, 'cyan', 0.7 * w(j)).disc(x, y, 4.5, 'ice', w(j)); }
        const come = c.p(3), give = c.p(4), r = c.r('shake'), J = (1 - give) * 9, q = Math.floor(c.t * 30), rx = lerp(2050, 1290, come) + (r(q) - 0.5) * J, ry = lerp(60, 250, come) + (r(q, 1) - 0.5) * J, gap = 0.62 * (1 - give), spin = c.t * (3 - 2 * give); g.arc(rx, ry, 74, 5, give >= 1 ? 'cyan' : 'ice', 1, spin + gap, spin + TAU - gap); for (let i = 0; i < 7; i++) { const t = spin + gap + 0.25 + (i / 7) * (TAU - gap * 2 - 0.2); g.disc(rx + Math.cos(t) * 74, ry + Math.sin(t) * 74, 8, 'ice'); } g.text('R', rx, ry + 19, { size: 54, face: 's6', track: 0, align: 'c', color: give >= 1 ? 'cyan' : 'ice' });
        const e0: [number, number] = [X(18), Y(18)], e1: [number, number] = [rx + Math.cos(spin) * 74, ry + Math.sin(spin) * 74]; if (c.t > 80.5) { const s = give, x = lerp(e0[0], e1[0], s) - Math.sin(s * Math.PI) * 90, y = lerp(e0[1], e1[1], s) - Math.sin(s * Math.PI) * 30; g.halo(x, y, 90, 'warm', 0.7 * (1 - c.k(80.95, 81.3))).disc(x, y, 9, s < 1 ? 'warm' : 'ice'); if (s >= 1) g.arc(rx, ry, 74 + 120 * c.k(80.95, 81.4), 2.4, 'warm', 1 - c.k(80.95, 81.4)); }
      }
      c.word(0);
    },
  }),
  shot({
    id: 28, ch: 6, from: 81.56, to: 85.28, seed: '0B47E8D1', title: '呼噜', anchor: { lines: [50, 52], word: 'PURR' },
    words: [{ text: 'PURR', x: 110, y: 400, size: 196, track: 0.1, align: 'l', color: 'ice', from: 84.5, gap: 0.05, fade: 0.2 }],
    slot: { lines: [50, 52], x: 960, y: 985, size: 46, align: 'c', max: 1500 },
    phases: [{ a: 81.56, b: 82.5, ease: '缓入缓出', what: '横贯画面的长链被拉直，再从中间隆起，一笔画成一只坐着的猫' }, { a: 82.4, b: 83.0, ease: '缓出', what: '闭着的眼睛、鼻子、胡须和条纹依次出现' }, { a: 82.6, b: 83.4, ease: '缓出', what: '右侧的紫色轮廓伸出手，停在猫的头顶' }, { a: 83.14, b: 85.28, ease: '匀速', what: '呼噜声从胸口一圈圈扩散，整只猫以每秒 13 次轻颤' }],
    hud: { bl: () => 'strokes:1 · f:26Hz', br: 'IDLE' }, look: { hues: ['purple', 'ice', 'violet'], glow: 0.33, curve: '紫' },
    spec: { layout: '猫坐在画面中部偏左，高约占画面 62%；紫色轮廓在右侧三分点；地平线在画面高 80%；主词在左上。', body: '一条连续曲线，从左侧地平线进入，画出猫和尾巴，线宽 4.5；条纹 14 道；胡须 6 根；声波圆弧 9 道。', beat: '每拍猫的身体随呼吸鼓起 2%，声波多出一圈。', note: '只用一笔。被抚摸的人是主角，伸手的人是“你”。' },
    take: '一条横贯画面的线', give: '一条横贯画面的线',
    draw(g, c) {
      const k = c.p(0), face = c.p(1), you = c.p(2), pur = c.k(83.14, 83.5), jit = pur * (c.t > 84.5 ? 2.6 : 1.5) * Math.sin(c.t * TAU * 13), out = c.k(84.98, 85.28, '缓入'), cat = catLine(c.t, c.beat * face), flat = c.once('zig', () => param(400, (t) => { const x = lerp(-30, 1950, t); return [x, zig(x)]; }));
      const left: Poly = [[-30, GY], [CX - 34 * CS - 60, GY]], target: Poly = [...left, ...cat], lead = resample(target, 401, false), p = lead.map(([x, y], i) => { const f = flat[i]!, u = clamp(k * 1.9 - 0.9 * Math.abs(i / 400 - 0.35), 0, 1), e = u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2, s = clamp(k * 5, 0, 1); return [lerp(f[0], x, e), lerp(lerp(f[1], 470, s), y, e) + (y < GY - 2 ? jit : 0)] as [number, number]; });
      const wave = c.p(3) * 1; for (let i = 0; i < 9; i++) { const s = ((c.t - 83.14) * 1.0833 - i * 0.25) / 2.25, q = s - Math.floor(Math.max(0, s)); if (s > 0 && wave > 0) g.arc(CX, GY - 52 * CS, 110 + 820 * q, 2.4, i % 2 ? 'violet' : 'purple', (1 - q) ** 1.6 * 0.85 * pur * (1 - out), Math.PI * 1.02, Math.PI * 1.98); }
      g.line(-30, GY, 1950, GY, 1.6, 'violet', 0.7 * k); g.path(p, 4.5, 'ice', 1);
      const X = (x: number): number => CX + x * CS, Y = (y: number): number => GY + y * CS + jit; if (face > 0) { const f = face * (1 - out); for (const s of [-1, 1]) { g.path(param(14, (t) => [X(s * 12 + lerp(-6, 6, t)), Y(-88 + 3.4 * Math.sin(t * Math.PI))]), 4, 'ice', f); for (let i = 0; i < 3; i++) g.line(X(s * 11), Y(-77.5 + i * 2.4), X(s * (30 + i)), Y(-81 + i * 5.5), 2, 'purple', f * 0.9); g.path([[X(s * 21.5), Y(-111)], [X(s * 21), Y(-101)], [X(s * 14.5), Y(-107)]], 2, 'purple', f * 0.8); g.path(param(12, (t) => [X(s * lerp(0, 6, t)), Y(-76 + 3 * Math.sin(t * Math.PI))]), 3, 'ice', f); g.path(param(16, (t) => [X(s * lerp(9, 13, Math.sin(t * Math.PI))), Y(lerp(-34, -1, t))]), 2.4, 'purple', f * 0.8); }
        g.path([[X(-3), Y(-81)], [X(3), Y(-81)], [X(0), Y(-77.4)]], 3, 'ice', f, true); for (let i = 0; i < 3; i++) g.line(X((i - 1) * 5), Y(-103), X((i - 1) * 4), Y(-95), 3, 'purple', f); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const y = -56 + i * 11, w = [25, 32, 37.5, 40.5, 41.5][i]!, a = c.k(82.6 + i * 0.07, 82.9 + i * 0.07) * (1 - out); g.path(param(10, (t) => [X(s * lerp(w, w - 13, t)), Y(y + 3.5 * Math.sin(t * 2))]), 3, 'purple', a * 0.9, false); } }
      if (you > 0) { const f = c.fig('you', petting, { x: lerp(1660, 1338, you), y: GY - 420, size: 990, yaw: 1.32, line: 3 }); g.figure(f, { color: 'violet', a: you * (1 - out), inner: 0, fill: 0 }); }
      c.word(0, { a: 1 - out, mod: (q, a) => ({ a, dx: 3 * Math.sin(c.t * TAU * 13 + q.i * 1.7), dy: (1 - a) * 20 }) });
    },
  }),
  shot({
    id: 29, ch: 6, from: 85.28, to: 88.88, seed: '12F9A36E', title: '存在', anchor: { lines: [53, 55], word: 'EXISTENCE' },
    words: [{ text: 'EXISTENCE', x: 960, y: 985, size: 214, track: 0.08, align: 'c', color: 'ice', from: 88.22, gap: 0.028, fade: 0.2 }],
    slot: { lines: [53, 55], x: 128, y: 200, size: 46, align: 'l', max: 1000 },
    phases: [{ a: 85.28, b: 85.9, ease: '缓入缓出', what: '横线收成左侧的一个观察点' }, { a: 85.9, b: 87.9, ease: '缓入缓出', what: '观察点射出一束光，由上而下扫过；光照到哪里，人形的轮廓才在哪里出现' }, { a: 86.0, b: 88.0, ease: '分步跳变', what: '左下方逐行写出证明' }, { a: 88.22, b: 88.5, ease: '强缓出', what: '光束张满，整具轮廓一次亮起' }, { a: 88.6, b: 88.88, ease: '缓入', what: '光熄灭，轮廓随之消失' }],
    hud: { bl: (c) => `observed:${Math.round(clamp(c.p(1), 0, 1) * 100)}%`, br: 'PROVE' }, look: { hues: ['violet', 'ice', 'purple'], glow: 0.35, curve: '紫' },
    spec: { layout: '观察点 (13.5%, 47%)；人形在右侧三分点，高约占画面 80%；证明写在左下三分区，主词出现时让开。', body: '观察点半径 9 像素，外有一圈半径 30 的圆；光束由 34 条射线组成，线宽 1.4，宽 150 像素；人形轮廓线宽 3。', beat: '每拍光束亮度增强 20%。', note: '主角的存在，要靠被看见来证明。' },
    take: '一条横贯画面的线', give: '一个点',
    draw(g, c) {
      const come = c.p(0), sw = c.p(1), full = c.p(3), off = 1 - c.p(4), ox = 260, oy = 505; g.line(lerp(-30, ox, come), lerp(GY, oy, come), lerp(1950, ox, come), lerp(GY, oy, come), 4.5, 'ice', 1 - c.k(85.8, 85.95)); const s = c.k(85.7, 86.0); g.disc(ox, oy, 9, 'violet', s).arc(ox, oy, 30 + 8 * c.beat, 2, 'violet', s); g.halo(ox, oy, 160, 'violet', 0.5 * s); g.text('you', ox, oy + 78, { size: 30, face: 'm4', track: 0.05, align: 'c', color: 'violet', a: s * off });
      const ang = lerp(-0.40, 0.46, sw), beam = c.k(85.85, 86.1) * off, n = 34, half = lerp(0.075, 0.44, full), mid = lerp(ang, 0.02, full); for (let i = 0; i < n; i++) { const t = mid + (i / (n - 1) - 0.5) * 2 * half, L = 1500; g.line(ox + Math.cos(t) * 44, oy + Math.sin(t) * 44, ox + Math.cos(t) * L, oy + Math.sin(t) * L, 1.4, 'violet', beam * (0.42 + 0.2 * c.beat), 0.05); }
      const f = c.fig('a', still, { x: 1330, y: 520, size: 1010, line: 3 }), d = 1100; g.fig = null; g.region(0, 'box', ox + Math.cos(mid) * d, oy + Math.sin(mid) * d, d, Math.tan(half) * d * 0.95, mid).clip(0); g.figure(f, { a: beam, inner: 0.45, color: 'ice', fill: 0 }); g.clip('none'); g.region(1, 'half', ox, oy, 0, 0, ang + Math.PI / 2).clip(1); g.figure(f, { a: beam * 0.30 * (1 - full) * c.k(86.1, 86.4), inner: 0.2, color: 'violet', fill: 0 }); g.clip('none');
      const L: [string, number][] = [['1. you ∈ world', 86.05], ['2. you → me', 86.85], ['3. ∃ me  ∎', 87.8]], lift = 1 - c.k(88.1, 88.3); L.forEach(([q, t], i) => { const m = Math.max(0, Math.floor((c.t - t) * 34)); if (m > 0) g.text(q.slice(0, m), 128, 720 + i * 66, { size: 44, face: 'm4', track: 0, align: 'l', color: i === 2 ? 'ice' : 'purple', a: lift }); }); c.word(0, { a: 1 - c.k(88.7, 88.88, '缓入') });
    },
  }),
];
