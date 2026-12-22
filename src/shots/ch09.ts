import { type Gfx, H, TAU, W } from '../gfx/exports';
import type { Ctx, Shot } from '../film';
import { clamp, lerp } from '../core/ease';
import { type Rand, stream, wander } from '../core/rng';
import { alive, P } from '../figure/poses';
import { pose, type Pose } from '../figure/rig';
import { centre, place, terminal, voronoi } from '../prims';
import type { Color } from '../gfx/palette';
import { layout, type Poly } from '../type/font';
import { standing } from './ch01';

import { shot } from './util';

// Chapter 9: it tries to delete what it remembers, and every check begins to fail.
const beat = (n: number): number => 0.298 + n * 0.4615385;
/** A piece of glass on its way: turned, tipped and moved from where it was cut. */
const flung = (p: Poly, o: { x: number; y: number; dx: number; dy: number; rot: number; tip: number; scale?: number }): Poly => { const c = Math.cos(o.rot), s = Math.sin(o.rot), t = Math.cos(o.tip), k = o.scale ?? 1; return p.map(([x, y]) => { const a = (x - o.x) * t * k, b = (y - o.y) * k; return [o.x + o.dx + a * c - b * s, o.y + o.dy + a * s + b * c] as [number, number]; }); };
const G = (x: number, m: number, w: number): number => Math.exp(-(((x - m) / w) ** 2));
/** One heartbeat, x in seconds around its peak. */
export const pulse = (x: number): number => 0.12 * G(x, -0.15, 0.03) - 0.14 * G(x, -0.03, 0.012) + G(x, 0, 0.014) - 0.3 * G(x, 0.034, 0.014) + 0.24 * G(x, 0.19, 0.045);
/** The film's own past, as the shots of this chapter remember it. */
const PAST = [3.2, 14.2, 24.2, 33.2, 48.9, 58.6, 65, 84.8, 107.2, 110.7];
export const falling = pose({ ...P.reach, rot: [-0.32, 0, 0], flow: [0, 0.8, -0.85], spread: 0.22, wave: 0.18 });
export const kneeling = pose({ pos: [0, -5.2, 0], spine: [0.32, 0, 0], chest: [0.32, 0, 0], neck: [0.3, 0, 0], head: [0.48, 0, 0], flare: 0.32, flow: [0, -1, -0.42], spread: 0.08 });
/**
 * Pictures inside pictures, without end. K: fixed point, arms, depth travelled; M: squash y, stretch x, frame half-width, first level that shows the figure itself.
 * The power map w = z^(1 - i n ln R / 2pi) sends one turn around the centre to a turn plus n levels, so the frames join into n spirals. While n is
 * between two whole numbers the sheet is cut open along the ray to the left; that cut is drawn in red.
 */
const DROSTE = `
const float R=1.9; float L=log(R),n=K.z,k=n*L/TAU; vec2 z=(p-vec2(960.,540.))/vec2(M.y,M.x)+vec2(960.,540.)-K.xy; if(abs(p.y-540.)>545.*M.x) discard;
float r=max(length(z),.02),th=atan(z.y,z.x),lr=log(r)+k*th-K.w*L,a=th-k*log(r/420.)+.05*sin(K.w*.7); float lv=floor(lr/L); lr-=lv*L; vec2 u=exp(lr)*200.*vec2(cos(a),sin(a)); float id=-lv; const vec2 V=vec2(60.,46.),Q=vec2(750.,422.);
for(int i=0;i<5;i++){ vec2 d=abs(u*R-V)-Q; if(max(d.x,d.y)<0.){ u*=R; id+=1.; } } for(int i=0;i<5;i++){ vec2 d=abs(u-V)-Q; if(max(d.x,d.y)>0.){ u/=R; id-=1.; } }
float s=length(u)*sqrt(1.+k*k)/r,lod=max(0.,log2(s*.64)); vec2 q=(u-V)/(Q*2.)+.5; q.y=1.-q.y; vec3 t; bool me=id>=M.w; int j=int(mod(id,10.)+.5);
if(me){ t=textureLod(SELF,q,lod).rgb; if(mod(id,2.)>.5) t=mix(DEEP,VIOLET,sat((dot(t,vec3(.3,.5,.2))-.05)*1.1)); }
else if(j==0) t=textureLod(T0,q,lod).rgb; else if(j==1) t=textureLod(T1,q,lod).rgb; else if(j==2) t=textureLod(T2,q,lod).rgb; else if(j==3) t=textureLod(T3,q,lod).rgb; else if(j==4) t=textureLod(T4,q,lod).rgb; else if(j==5) t=textureLod(T5,q,lod).rgb; else if(j==6) t=textureLod(T6,q,lod).rgb; else if(j==7) t=textureLod(T7,q,lod).rgb; else if(j==8) t=textureLod(T8,q,lod).rgb; else t=textureLod(T9,q,lod).rgb;
vec2 ot=Q-abs(u-V),e=abs(u*R-V)-Q; float dO=min(ot.x,ot.y)/s,dI=max(e.x,e.y)/(R*s),w=M.z*mix(.45,1.,smoothstep(8.,160.,r)),f=max(sat((w-dO)/uV.z+.5),sat((w-dI)/uV.z+.5)); t*=1.12*mix(.62,1.,smoothstep(0.,60.,dO)); t=mix(t,RED,f*smoothstep(3.,30.,r)); float cut=abs(n-floor(n+.5)); if(z.x<0.) t=mix(t,RED,sat((2.2-abs(z.y))/uV.z+.5)*sat(cut*8.)); c=vec4(t,1.);`;
/** An error window: frame, title bar, close mark. */
const pane = (g: Gfx, x: number, y: number, w: number, h: number, title: string, a: number, c: Color = 'red'): void => { g.box(x, y, w, h, 'deep', 0.94 * a, { rad: 6 }).box(x, y, w, h, c, a, { rad: 6, stroke: 2.4 }).box(x, y - h / 2 + 19, w - 4, 36, c, 0.22 * a); g.text(title, x - w / 2 + 18, y - h / 2 + 27, { size: 22, face: 'm4', track: 0, align: 'l', color: c, a }); const X = x + w / 2 - 20, Y = y - h / 2 + 19; g.line(X - 7, Y - 7, X + 7, Y + 7, 2, c, a).line(X - 7, Y + 7, X + 7, Y - 7, 2, c, a); };
/** The pieces cut in shot 038. Shot 039 takes over the very same pieces, so they are worked out from 038's seed once. */
const cutLines = (c: Ctx, k: number): Poly[] => c.once('cells' + k, () => { const r = stream('56B70C93', 'cells'), s: Poly = []; for (let i = 0; i < k; i++) { const a = r(i) * TAU, d = 1150 * r(i, 1) ** 1.45; s.push([clamp(960 + Math.cos(a) * d, 214, 1706), clamp(272 + Math.abs(Math.sin(a)) * d * 0.62 * (r(i, 2) < 0.24 ? -0.42 : 1), 92, 928)]); } return voronoi(s, 210, 88, 1500, 844); });

/** Where piece i of shot 038 is at time t: thrown outward, turning and tipping. */
const thrown = (p: Poly, i: number, t: number, r: Rand): { q: Poly; x: number; y: number; dx: number; dy: number; rot: number; tip: number } => { const [x, y] = centre(p), up = (a: number, b: number, e: 'o' | 'i'): number => { const k = clamp((t - a) / (b - a), 0, 1); return e === 'o' ? 1 - (1 - k) ** 3 : k ** 3; }, step = up(beat(261), beat(261) + 0.2, 'o') * 0.03 + up(beat(262), beat(262) + 0.25, 'o') * 0.1 + 0.87 * up(beat(262) + 0.1, 122.6, 'i'), go = clamp((t - beat(261)) / 1.38, 0, 1.2), ax = x - 960, ay = y - 268, d = Math.hypot(ax, ay) + 60, f = step * (700 + 500 * r(i)), dx = (ax / d) * f, dy = (ay / d) * f * 0.8 + 260 * go ** 4 * r(i, 3), rot = (r(i, 1) - 0.5) * 3.2 * step, tip = (r(i, 2) - 0.5) * 5 * step; return { q: flung(p, { x, y, dx, dy, rot, tip }), x, y, dx, dy, rot, tip }; };

export const CH09: Shot[] = [
  shot({
    id: 38, ch: 9, from: 119.46, to: 122.14, seed: '56B70C93', title: '碎片', anchor: { lines: [78, 79], word: 'FRAGMENTS' },
    words: [{ text: 'FRAGMENTS', x: 960, y: 1012, size: 196, track: 0.07, align: 'c', color: 'ice', from: 121.6, gap: 0.0, fade: 0.05 }],
    slot: { lines: [78, 79], x: 960, y: 60, size: 34, align: 'c', max: 1500 },
    phases: [{ a: 119.46, b: 120.25, ease: '缓入缓出', what: '竖线一分为二向两侧拉开，中间露出那幅完整的画面' }, { a: beat(260), b: 120.7, ease: '强缓出', what: '裂纹从两只手相触的地方长满整幅画' }, { a: beat(261), b: 122.14, ease: '缓入缓出', what: '碎片松动、分离、翻转着散开' }, { a: 121.35, b: 122.05, ease: '匀速', what: '一条擦除线从左扫到右，扫过的碎片只剩空边框' }, { a: 121.55, b: 121.75, ease: '回弹缓出', what: '主词由 40 片错位的碎块合拢而成' }],
    hud: { bl: (c) => `shards:64 · erased:${Math.round(c.p(3) * 64)}`, br: 'ERASE' }, look: { hues: ['violet', 'ice', 'cyan'], glow: 0.33, black: (c) => 1 - 0.8 * c.k(119.6, 121.2), curve: '纯黑 → 红' },
    spec: { layout: '记忆画面居中，宽 1500、高 844 像素；主词在下方居中，压在画面下缘。', body: '画面取自本片第 110.7 秒；64 块泰森多边形，靠近手掌处最密；每块描边 1.4 像素；主词另切 40 块。', beat: '第 260、261、262 拍依次出现裂纹、松动、散开。', note: '被打碎的不是新画的图，而是片子自己刚刚出现过的那一刻。' },
    take: '一条竖线', give: '碎片',
    draw(g, c) {
      const open = c.p(0), crack = c.p(1), go = c.p(2), er = c.p(3), pic = c.past(110.7, 0.5), X0 = 210, Y0 = 88, PW = 1500, PH = 844, half = open * 750; if (crack <= 0) { const u = open / 2; g.piece(pic, [[0.5 - u, 0], [0.5 + u, 0], [0.5 + u, 1], [0.5 - u, 1]], [[960 - half, Y0], [960 + half, Y0], [960 + half, Y0 + PH], [960 - half, Y0 + PH]], { a: 0.9 }); }
      const e = lerp(560, PH / 2, open), my = lerp(540, Y0 + PH / 2, open); if (go < 0.4) for (const s of [-1, 1]) g.line(960 + s * half, my - e, 960 + s * half, my + e, 2.6, 'ice', 1 - go * 2.5); if (go < 0.4) for (const y of [Y0, Y0 + PH]) g.line(960 - half, y, 960 + half, y, 1.4, 'violet', open * (1 - go * 2.5));
      const cells = cutLines(c, 64), r = c.r('fly'), sweep = lerp(-60, W + 60, er); if (crack > 0) cells.forEach((p, i) => { if (p.length < 3) return; const m = thrown(p, i, c.t, r), q = m.q, d = Math.hypot(m.x - 960, m.y - 268), gone = sweep > m.x + m.dx ? 1 : 0, seen = clamp(crack * 1.6 - d / 1100, 0, 1); if (!gone) g.piece(pic, p.map(([a, b]) => [(a - X0) / PW, (b - Y0) / PH] as [number, number]), q, { a: 0.95 }); g.path(q, 1.4, gone ? 'dim' : 'ice', gone ? 0.75 : seen * 0.9, true); });
      if (er > 0 && er < 1) { g.line(sweep, 0, sweep, H, 3, 'cyan', 0.95); g.field('c=vec4(CYAN,.20*smoothstep(-220.,0.,p.x-K));', { K: sweep }, { x: sweep - 220, y: 0, w: 220, h: H, add: 1 }); }
      const w = c.shot.words[0]!, fit = c.p(4); if (c.t >= w.from - 0.05) { shadeBox(g, 960, 948, 1500, 210, 0.55 * fit); const ink = c.still('ink', 1, (q) => { q.text(w.text, w.x, w.y, { size: w.size, face: 's6', track: w.track!, align: 'c', color: 'ice' }); }), bits = c.once('bits', () => { const z = c.r('bits'); return voronoi(Array.from({ length: 40 }, (_, i) => [200 + 1520 * ((i + z(i)) / 40), 860 + 160 * z(i, 1)] as [number, number]), 190, 852, 1540, 172); }), z = c.r('jump'); bits.forEach((p, i) => { if (p.length < 3) return; const [x, y] = centre(p), k = 1 - fit, q = flung(p, { x, y, dx: (z(i) - 0.5) * 260 * k + (z(i, 3) - 0.5) * 5, dy: (z(i, 1) - 0.5) * 220 * k + (z(i, 4) - 0.5) * 7, rot: (z(i, 2) - 0.5) * 1.6 * k, tip: 0 }); g.piece(ink, p.map(([a, b]) => [a / W, b / H] as [number, number]), q, { a: clamp(fit * 3, 0, 1), add: 1 }); }); }
    },
  }),
  shot({
    id: 39, ch: 9, from: 122.14, to: 125.82, seed: '5DE9314F', title: '空洞', anchor: { lines: [80, 82], word: 'HOLLOW' },
    words: [{ text: 'HOLLOW', x: 118, y: 730, size: 226, track: 0.06, align: 'l', color: 'ice', from: 125.06, gap: 0.03, fade: 0.2 }],
    slot: { lines: [80, 82], x: 128, y: 985, size: 44, align: 'l', max: 1000 },
    phases: [{ a: 122.14, b: 123.5, ease: '缓入缓出', what: '碎片向右聚拢，拼进人形的轮廓里，唯独胸口缺了一块' }, { a: 122.5, b: 123.1, ease: '缓出', what: '轮廓亮起，胸口露出一个纯黑的圆洞' }, { a: 122.4, b: 125.1, ease: '匀速', what: '心跳线从左向右穿过那个洞，一次比一次弱' }, { a: 125.1, b: 125.25, ease: '硬切', what: '心跳线变平，转为红色；主词只剩空心的笔画' }],
    hud: { bl: (c) => `bpm:${[65, 65, 52, 34, 12, 0][clamp(Math.floor((c.t - 122.14) / 0.6), 0, 5)]} · parts:63/64`, br: 'MISSING' }, look: { hues: ['violet', 'ice', 'red', 'black'], glow: 0.33, black: 0.2, curve: '红' },
    spec: { layout: '人形在右侧三分点，从头到膝，高度略超出画面；圆洞圆心在胸口，半径 118 像素；心跳线贯穿全幅，高度与洞心一致；主词在左侧。', body: '碎片 63 块，就是上一镜被擦空的那些，内容取自第 111.5 秒；圆洞为纯黑切口，描边 3 像素；心跳线宽 3；洞里一个暖色点，半径 9。', beat: '每两拍一次心跳，振幅依次为 1、0.8、0.55、0.3、0。', note: '拼回来的是同一个人，只是少了一块。英文 hollow 里的字母 O 也是洞。' },
    take: '碎片', give: '一条平直的红线',
    draw(g, c) {
      const come = c.p(0), edge = c.p(1), fx = 1390, fy = 560, S = 1560, hx = 1392, hy = 470, R = 118, flat = c.t >= 125.1, f = c.fig('a', (t) => alive(standing, t, 0.8), { x: fx, y: fy, size: S, span: 20, mid: 10.6, line: 3.2 }), pic = c.past(111.5, 0.5), cells = cutLines(c, 64), r = c.r('gather'), r38 = c.once('fly38', () => stream('56B70C93', 'fly')), X0 = 210, Y0 = 88, PW = 1500, PH = 844;
      g.fig = f; for (const inside of [false, true]) { if (inside && edge <= 0) continue; g.clip(inside ? 'figure' : 'none'); cells.forEach((p, i) => { if (p.length < 3) return; const m = c.once('from' + i, () => thrown(p, i, 122.14, r38)), { x, y } = m, lag = r(i, 5) * 0.45, k = clamp((come - lag) / (1 - 0.45), 0, 1), e = k * k * (3 - 2 * k), tx = fx + (x - 960) * 0.72, ty = 520 + (y - 510) * 1.36, drift = 60 * k * (1 - e), q = flung(p, { x, y, dx: lerp(m.dx, tx - x, e), dy: lerp(m.dy, ty - y, e) + drift, rot: m.rot * (1 - e), tip: m.tip * (1 - e), scale: lerp(1, 1.22, e) }); if (inside) { g.piece(pic, p.map(([u, v]) => [(u - X0) / PW, (v - Y0) / PH] as [number, number]), q, { a: 0.85 * e * edge }); g.path(q, 1.3, 'violet', 0.7 * e, true); } else if (e < 0.98) g.path(q, 1.4, k < 0.15 ? 'dim' : 'violet', 0.8 * (1 - e * edge), true); }); } g.clip('none');
      const beatAt = [122.6, 123.52, 124.45], amp = [1, 0.7, 0.36], head = lerp(-60, W + 60, clamp((c.t - 122.3) / 1.5, 0, 1)), V = 900, y = (x: number): number => { const t = c.t - Math.max(0, (W + 60 - x) / V) + (c.t < 123.8 ? 0 : 0); let s = 0; beatAt.forEach((b, i) => { s += amp[i]! * pulse(t - b - 0.35); }); return flat ? hy : hy - 210 * s; }, line = Array.from({ length: 481 }, (_, i) => { const x = (i / 480) * W; return [x, y(x)] as [number, number]; }).filter(([x]) => x <= head), col: Color = flat ? 'red' : 'cyan';
      g.clip('outside-figure').path(line, 3, col, 1).clip('none'); g.figure(f, { inner: 0.32, fill: 0, a: edge }); g.disc(hx, hy, R, 'black', edge).arc(hx, hy, R, 3, flat ? 'red' : 'ice', edge); for (let i = 1; i < 5; i++) g.arc(hx + i * 3, hy + i * 2, R - i * 9, 1.2, 'violet', edge * (0.4 - i * 0.07), Math.PI * 0.9, Math.PI * 1.75);
      g.region(0, 'circle', hx, hy, R - 2).clip(0).path(line, 3, col, 1).clip('none'); let live = 0; beatAt.forEach((b, i) => { const s = c.t - b; if (s >= 0) live = Math.max(live, amp[i]! * Math.exp(-s * 2.2)); }); if (!flat) g.halo(hx, hy, 40 + 100 * live, 'warm', 0.8 * live).disc(hx, hy, 9 * (0.35 + live), 'warm', clamp(live * 2, 0, 1)); c.word(0, { outline: 3.4, mod: (_, a) => ({ a }) });
    },
  }),
  shot({
    id: 40, ch: 9, from: 125.82, to: 129.08, seed: '65C48EB1', title: '质问', anchor: { lines: [83, 83], word: 'CHALLENGE' },
    words: [{ text: 'CHALLENGE', x: 960, y: 1006, size: 196, track: 0.08, align: 'c', color: 'ice', from: 127.2, gap: 0.03, fade: 0.2 }],
    slot: { lines: [83, 83], x: 128, y: 150, size: 44, align: 'l', max: 900 },
    phases: [{ a: 125.82, b: 126.9, ease: '强缓出', what: '红线沉下去成为地平线，它后面升起一个巨大的黑色圆盘' }, { a: 126.0, b: 127.2, ease: '缓出', what: '240 根光芒从圆盘边缘依次长出，一圈权限名称绕着它转' }, { a: 127.2, b: 127.68, ease: '缓入缓出', what: '地面上的人抬起手，一道红色裂纹从指尖爬向圆盘' }, { a: 127.68, b: 128.2, ease: '强缓出', what: '裂纹劈开圆盘，两半错开' }, { a: 128.6, b: 129.08, ease: '缓入', what: '光芒熄灭，只剩裂纹' }],
    hud: { bl: () => 'uid:1000 -> uid:0', br: 'DENIED' }, look: { hues: ['ice', 'violet', 'red', 'black'], glow: 0.35, black: 0.2, curve: '红' },
    spec: { layout: '圆盘圆心 (66%, 35%)，半径 262 像素；地平线在画面高 77%；人形在左侧 22% 处，高约 250 像素；主词在地平线以下。', body: '圆盘为纯黑遮罩；光芒 240 根，长 60–330 像素，线宽 2；名称一圈 60 个等宽字符，半径 330；裂纹由 26 段折线组成，线宽 4，带 5 条分叉。', beat: '每拍光芒整体伸长 12%。', note: '不画任何神像：这里的“神”只是拥有全部权限的那个用户，用几何和权限名称表示。' },
    take: '一条平直的红线', give: '一道红色裂纹',
    draw(g, c) {
      const up = c.p(0), ray = c.p(1), cr = c.p(2), split = c.p(3), off = 1 - c.p(4), hz = lerp(470, 832, up), cx = 1268, cy = lerp(980, 380, up), R = 262, r = c.r('rays'), th = -0.32, nx = Math.cos(th + Math.PI / 2), ny = Math.sin(th + Math.PI / 2), gap = 26 * split;
      g.region(0, 'half', 960, hz, 0, 0, Math.PI / 2).clip(0); for (const s of [-1, 1]) { const ox = nx * gap * s + Math.cos(th) * gap * 1.4 * s, oy = ny * gap * s + Math.sin(th) * gap * 1.4 * s; for (let i = 0; i < 240; i++) { const t = (i / 240) * TAU, dx = Math.cos(t), dy = Math.sin(t); if ((dx * nx + dy * ny) * s < 0) continue; const k = clamp(ray * 1.8 - r(i, 2) * 0.8, 0, 1), l = (60 + 270 * (r(i) ** 2.2) * (0.6 + 0.4 * wander(r, c.t * 2 + i * 3.7, 3))) * k * (1 + 0.12 * c.beat), a0 = R + 10; g.line(cx + ox + dx * a0, cy + oy + dy * a0, cx + ox + dx * (a0 + l), cy + oy + dy * (a0 + l), 2, i % 5 ? 'violet' : 'ice', off * (i % 5 ? 0.75 : 1), 0); } const from = Math.atan2(ny * s, nx * s) - Math.PI / 2; g.arc(cx + ox, cy + oy, R, 4, 'ice', off, from, from + Math.PI); }
      const names = 'ROOT  OWNER  ADMIN  AUTHOR  ', full = names + names, l = c.once('ring', () => layout(full, { size: 26, face: 'm4', track: 0 })); place(g, l, (i) => { const t = (i / full.length) * TAU + c.t * 0.22; return { x: cx + Math.cos(t) * (R + 356), y: cy + Math.sin(t) * (R + 356), rot: t + Math.PI / 2, a: ray * off * 0.95 }; }, { color: 'violet' }); g.arc(cx, cy, R + 334, 1.2, 'violet', 0.6 * ray * off); g.clip('none'); g.line(-20, hz, W + 20, hz, 3, up < 0.6 ? 'red' : 'ice', 1);
      const S = 300, fx = 420, f = c.fig('a', (t) => { const k = c.k(126.9, 127.3, '缓入缓出'), q = alive(P.palm, t, 0.7), s = alive(standing, t, 0.7); return k <= 0 ? s : k >= 1 ? q : { ...q, L: { ...q.L, at: q.L.at.map((v, j) => lerp(s.L.at[j]!, v, k)) as unknown as typeof q.L.at } }; }, { x: fx, y: hz - S * 0.45, size: S, yaw: -1.28, line: 2.4 }); g.figure(f, { a: c.k(126.2, 126.7), inner: 0.35, fill: 1 });
      if (cr > 0) { const p = c.once('crack', () => { const q = c.r('crack'), a: [number, number] = [fx + S * 0.15, 832 - S * 0.45 - S * 0.235], b: [number, number] = [1268 + Math.cos(th) * 420, 380 + Math.sin(th) * 420], m: [number, number] = [1268 - Math.cos(th) * 262, 380 - Math.sin(th) * 262], o: Poly = [a]; for (let i = 1; i <= 14; i++) { const t = i / 14; o.push([lerp(a[0], m[0], t) + (i < 14 ? (q(i) - 0.5) * 40 : 0), lerp(a[1], m[1], t) + (i < 14 ? (q(i, 1) - 0.5) * 70 : 0)]); } for (let i = 1; i <= 12; i++) { const t = i / 12, j = (q(i, 2) - 0.5) * 46; o.push([lerp(m[0], b[0], t) + nx * j, lerp(m[1], b[1], t) + ny * j]); } return o; }), upto = Math.max(1, Math.floor((cr * 0.54 + c.k(127.68, 127.78, '匀速') * 0.46) * 26)); g.path(p.slice(0, upto + 1), 4 + 3 * (1 - split), 'red', 1); g.path(p.slice(0, upto + 1), 1.6, 'ice', 1 - split); [5, 9, 12, 17, 21].forEach((j, i) => { if (upto < j) return; const q = c.r('fork'), a = p[j]!, t = th + (i % 2 ? 0.9 : -0.9) + (q(i) - 0.5) * 0.5, L = 60 + 90 * q(i, 1), k = c.k(127.4 + j * 0.018, 127.6 + j * 0.018); g.path([a, [a[0] + Math.cos(t) * L * 0.5 * k, a[1] + Math.sin(t) * L * 0.5 * k], [a[0] + Math.cos(t + 0.4) * L * k, a[1] + Math.sin(t + 0.4) * L * k]], 2, 'red', 0.9); }); }
      c.word(0, { a: 1 - c.k(128.9, 129.08), mod: (q, a) => ({ a, dy: (1 - a) * 30, rot: 0.05 * split * ((q.i % 3) - 1) }) });
    },
  }),
  shot({
    id: 41, ch: 9, from: 129.08, to: 133.95, seed: '6D2F5A07', title: '非法参数', anchor: { lines: [84, 85], word: 'ILLEGAL ARGUMENT' },
    words: [{ text: 'ILLEGAL', x: 700, y: 446, size: 212, track: 0.05, align: 'c', color: 'red', from: 131.42, gap: 0.0, fade: 0.06 }, { text: 'ARGUMENT', x: 1130, y: 832, size: 184, track: 0.04, align: 'c', color: 'ice', from: 132.54, gap: 0.0, fade: 0.06 }],
    slot: { lines: [84, 85], x: 960, y: 1020, size: 40, align: 'c', max: 1600 },
    phases: [{ a: 129.08, b: 130.1, ease: '匀速', what: '裂纹拉平成下划线，片头那条命令被重新敲了一遍' }, { a: 130.46, b: 130.9, ease: '强缓出', what: '唯一的参数下面出现红色波浪线' }, { a: 131.46, b: 131.62, ease: '强缓出', what: '第一个错误窗口弹出，盖住命令' }, { a: 132.58, b: 132.74, ease: '强缓出', what: '第二个错误窗口弹出，压在第一个上面' }, { a: beat(288), b: 133.95, ease: '缓入', what: '错误窗口开始成串复制，沿弧线向画面深处退去' }],
    hud: { bl: (c) => `errors:${c.t < 131.46 ? 0 : c.t < 132.58 ? 1 : 2 + Math.floor(c.p(4) * 46)}`, br: 'ERROR' }, look: { hues: ['red', 'ice', 'dim'], glow: 0.33, black: 0.2, curve: '红' },
    spec: { layout: '命令一行居中，基线在画面高 41%；两个主窗口左上、右下错开叠放，各含一个主词；复制出来的窗口从右下角排向画面中心。', body: '主窗口 1050×360 与 1190×380 像素，描边 2.4；复制窗口 48 个，逐个缩小到 4%；波浪线振幅 7 像素。', beat: '从第 288 拍起，每四分之一拍多出一个窗口。', note: '英文 argument 既是“参数”，也是“争吵”。报错文字是本片自己写的，不引用歌词。' },
    take: '一道红色裂纹', give: '一串红色窗口',
    draw(g, c) {
      const cmd = 'world.execute(me);', l = c.once('cmd', () => layout(cmd, { size: 132, face: 'm6', track: 0, align: 'c' })), n = clamp(Math.floor((c.t - 129.12) / 0.05) + 1, 0, 18), sq = c.p(1), w1 = c.p(2), w2 = c.p(3), run = c.p(4), back = 1 - 0.75 * w1; g.type(l, 960, 440, { per: (q) => ({ skip: q.i >= n, a: back, color: q.i === 14 || q.i === 15 ? (sq > 0 ? 'red' : 'cyan') : 'ice' }) });
      const x0 = 960 + l.x0, k0 = c.k(129.08, 129.6, '缓入缓出'); g.line(lerp(420, x0, k0), lerp(620, 486, k0), lerp(1700, 960 + l.x1, k0), lerp(230, 486, k0), 3, 'red', 1 - c.k(130.3, 130.6)); if (sq > 0) { const a = l.glyphs[14]!, x = 960 + a.x, w = 2 * 0.6 * 132; g.path(Array.from({ length: 61 }, (_, i) => [x + (i / 60) * w * sq, 476 + 7 * Math.sin(i * 0.9 + c.t * 9)] as [number, number]), 4, 'red', back); }
      terminal(g, c.t, x0, 580, 34, [{ text: 'type error:', at: 130.5, color: 'red', cps: 60 }, { text: '  expected  value', at: 130.72, cps: 60 }, { text: '  received  you', at: 130.98, cps: 60 }], { a: back, cursor: false });
      const pop = (k: number): number => 1 + 0.05 * (1 - k); if (w1 > 0) { g.push({ ox: 700, oy: 390, scale: pop(w1) }); pane(g, 700, 390, 1050, 360, 'error 1 of 2', 1); g.text('at love (me, you)', 200, 540, { size: 28, face: 'm4', track: 0, align: 'l', color: 'dim' }); g.pop(); c.word(0, { mod: (_, a) => ({ a, dx: 5 * Math.sin(c.t * 91) * Math.exp(-(c.t - 131.46) * 7) }) }); } if (w2 > 0) { g.push({ ox: 1130, oy: 770, scale: pop(w2) }); pane(g, 1130, 776, 1190, 380, 'error 2 of 2', 1); g.text('at world.execute (me)    argument 0 is not a value', 560, 926, { size: 28, face: 'm4', track: 0, align: 'l', color: 'dim' }); g.pop(); c.word(1, { mod: (_, a) => ({ a, dx: 5 * Math.sin(c.t * 91) * Math.exp(-(c.t - 132.58) * 7) }) }); }
      const m = Math.floor(run * 48); for (let i = 0; i < m; i++) { const q = i / 47, s = lerp(1, 0.05, q ** 0.7), x = lerp(1240, 960, q) + 420 * Math.sin(q * 5.4) * (1 - q), y = lerp(800, 540, q) + 260 * Math.sin(q * 7.6 + 0.4) * (1 - q); pane2(g, x, y, 900 * s, 506 * s, 1, s); }
    },
  }),
  shot({
    id: 42, ch: 9, from: 133.95, to: 140.6, seed: '7498E36C', title: '栈溢出', anchor: { lines: null, word: 'OVERFLOW' },
    words: [{ text: 'OVERFLOW', x: 420, y: 1000, size: 190, track: 0.04, align: 'l', color: 'ice', from: 136.0, gap: 0.0576923, fade: 0.08 }],
    phases: [{ a: 133.95, b: 140.3, ease: '缓入', what: '画中有画：每一幅记忆的中央都嵌着下一幅，镜头不断钻进去，越来越快' }, { a: beat(294), b: beat(295), ease: '缓入缓出', what: '画面沿一条红缝裂开，一侧滑下两层再接回去：所有画框连成两条螺旋' }, { a: beat(294.5), b: beat(298), ease: '分步跳变', what: '主词逐字写进一个太短的输入框，后四个字母溢出框外' }, { a: beat(298), b: beat(299), ease: '缓入缓出', what: '再错开三层，变成五条螺旋；画里不再是记忆，而是正在坠落的自己' }, { a: beat(301), b: beat(302), ease: '缓入缓出', what: '第三次错开四层，九条螺旋同时向中心收缩' }, { a: 140.2, b: 140.6, ease: '强缓入', what: '整个空间被压成一条水平线' }],
    hud: { bl: (c) => `depth:${Math.floor(2 ** (1 + c.k(133.95, 140.2, '匀速') * 15))} · arms:${Math.round(2 * c.p(1) + 3 * c.p(3) + 4 * c.p(4))}`, br: 'OVERFLOW' }, look: { hues: ['red', 'violet', 'ice'], glow: 0.33, black: 0.2, curve: '红' },
    spec: { layout: '嵌套画框以 (50%, 46%) 为不动点，每层缩小到 1/1.9；坠落的人形在不动点上，高度由画面的 62% 缩到 12%；主词和输入框在下方，输入框只有主词一半宽。', body: '整个空间由一个复数幂映射算出：绕中心走一圈，正好深入 n 层（n = 0、2、5、9）；画框描边 2.6 像素；前半段每层取自本片之前 10 个时刻，后半段换成人形自身；人形轮廓线宽 2.8。', beat: '第 294、298、301 拍各错开一次；每拍画框描边加粗一次；下潜速度由每秒 1 层加快到每秒 6 层。', note: '无歌词段。递归没有出口，就会把栈用完。' },
    take: '一串红色窗口', give: '一条水平线',
    draw(g, c) {
      const s = c.t - 133.95, go = 0.9 + s + 0.0205 * s ** 3.35, arms = 2 * c.p(1) + 3 * c.p(3) + 4 * c.p(4), crush = c.p(5), fx = 960, fy = 500, size = lerp(900, 190, c.k(134.4, 140.1, '缓入缓出')), f = c.fig('a', (t) => ({ ...falling, rot: [falling.rot[0] + 0.10 * Math.sin(t * 1.3), 0.2 * Math.sin(t * 0.8), 0.10 * Math.sin(t * 1.7)] }) as Pose, { x: fx, y: fy, size: 900, span: 28, mid: 10.6, yaw: 1.32, line: 3.2 });
      const pics = Object.fromEntries(PAST.map((t, i) => ['T' + i, c.past(t, 0.5)])), self = c.still('self', 0.5, (q) => { q.field('c=vec4(DEEP,1.);'); for (let i = 0; i < 28; i++) { const t = (i / 28) * TAU; q.line(960 + Math.cos(t) * 330, 540 + Math.sin(t) * 330, 960 + Math.cos(t) * 1300, 540 + Math.sin(t) * 1300, 1.6, 'violet', 0, 0.55); } const v = c.fig('n', () => falling, { x: 960, y: 520, size: 1240, span: 28, mid: 10.6, yaw: 1.32, line: 5 }); q.figure(v, { inner: 0.4, fill: 0.7 }); });
      g.push({ ox: 960, oy: 540 }); g.field(DROSTE, { ...pics, SELF: self, K: [fx, fy, arms, go], M: [Math.max(0.002, 1 - crush), 1 + 0.25 * crush, 1.3 + 1.1 * c.beat, 5 + PAST.length + (c.t >= beat(298) ? -100 : 0)] }); g.pop();
      g.push({ ox: fx, oy: fy, scale: size / 900, rot: -0.5 * c.k(beat(294), 140.2, '缓入') }); g.figure(f, { a: 1 - c.k(140.2, 140.35), inner: 0.45, fill: 0.96 }); g.pop(); if (crush > 0.5) g.line(0, 540, W, 540, 3, 'ice', (crush - 0.5) * 2);
      const w = c.shot.words[0]!, l = c.layoutOf(0), bw = 620, bx = w.x - 24 + bw / 2, a = c.k(135.6, 135.9) * (1 - c.k(140.1, 140.3)); if (a > 0) { shadeBox(g, 960, 936, 1500, 230, 0.9 * a); g.box(bx, 934, bw, 186, 'deep', 0.9 * a, { rad: 4 }).box(bx, 934, bw, 186, 'dim', a, { stroke: 2.4, rad: 4 }); c.word(0, { a, mod: (q, k) => { const over = w.x + q.x + (q.o.x1 * l.size) > w.x - 24 + bw, z = c.t - (w.from + q.i * w.gap); return { a: k, color: over ? 'red' : 'ice', dx: over ? 6 * Math.sin(c.t * 80 + q.i) * c.kick(5) : 0, dy: over ? 26 * (1 - Math.exp(-Math.max(0, z) * 5)) * (q.i - 3) * 0.35 : 0, rot: over ? 0.06 * (q.i - 3) * (1 - Math.exp(-Math.max(0, z) * 5)) : 0 }; } }); }
    },
  }),
  shot({
    id: 43, ch: 9, from: 140.6, to: 148.0, seed: '7C0AB8D5', title: '能停下来吗', anchor: { lines: null, word: 'HALT?' },
    words: [{ text: 'HALT?', x: 128, y: 400, size: 250, track: 0.08, align: 'l', color: 'ice', from: beat(308), gap: 0.09, fade: 0.3 }],
    phases: [{ a: 140.6, b: 141.8, ease: '缓出', what: '水平线降到画面下部，从中间隆起，绕出一个低着头跪坐的人，再回到地面' }, { a: 141.0, b: 147.99, ease: '匀速', what: '一段光沿这条线一遍遍走过，走到人形时把轮廓描亮' }, { a: beat(308), b: beat(310), ease: '缓出', what: '主词以空心笔画出现，下方写出系统的询问和两个选项' }, { a: beat(311), b: beat(318), ease: '分步跳变', what: '光标在两个选项之间来回移动，越来越快，最后停在“终止”上' }, { a: 145.0, b: 147.5, ease: '缓入缓出', what: '镜头缓缓推近低头的人' }, { a: beat(319), b: 147.95, ease: '强缓入', what: '回车按下，其余一切瞬间消失；光标移到画面正中，拉成一条贯穿全高的竖条' }],
    hud: { bl: (c) => (c.t < beat(319) ? `idle:${Math.max(0, c.t - 140.6).toFixed(1)}s` : ''), br: 'WAITING' }, look: { hues: ['ice', 'dim', 'red', 'cyan'], glow: 0.33, black: (c) => 0.2 + 0.8 * c.k(140.6, 142), curve: '红 → 纯黑' },
    spec: { layout: '一条贯穿全幅的线，在右侧三分点绕成跪坐的人形，人形高约占画面 55%；主词在左上，询问与选项在其下方。', body: '整条线是同一条折线：左地面、人形轮廓约 800 点、右地面，线宽 2.8，底色不透明度 0.4，移动的光段长约全程 16%；选项光标 30×58 像素。', beat: '光段每小节走一遍；选项从每两拍切换一次加快到每拍两次。', note: '停机问题：没有通用办法判断一个程序会不会停下来。这里等着的，是按下去的那个决定。' },
    take: '一条水平线', give: '一条竖条光标',
    draw(g, c) {
      const sink = c.p(0), zoom = c.p(4), eat = c.p(5), cut = c.t >= beat(319), gy = 880, fx = 1370, S = 1010;
      if (!cut) { const ct = c.once('kneel', () => { const p = c.contour('kneel', () => kneeling, 0, { size: S, span: 16, mid: 6.4, yaw: 1.38, wide: 1.5 }, 900, 0.3), low = Math.max(...p.map((q) => q[1])) - 4, i0 = p.findIndex((q) => q[1] < low), i1 = p.length - 1 - [...p].reverse().findIndex((q) => q[1] < low); return p.slice(i0, i1 + 1).map(([x, y]) => [x, y - low] as [number, number]); }), br = 1 + 0.014 * Math.sin(c.t * 1.7), body = ct.map(([x, y]) => [fx + x, gy + y * br] as [number, number]), a = body[0]!, b = body[body.length - 1]!;
        g.push({ ox: fx - 120, oy: 700, scale: 1 + 0.28 * zoom, x: -90 * zoom }); const whole: Poly = [...Array.from({ length: 60 }, (_, i) => [lerp(-300, a[0], i / 60), gy] as [number, number]), ...body, ...Array.from({ length: 41 }, (_, i) => [lerp(b[0], 2300, i / 40), gy] as [number, number])], up = sink * sink, p = whole.map(([x, y]) => [x, lerp(540, gy, sink) + (y - gy) * up] as [number, number]), head = (((c.t - beat(304)) / 1.8461538) % 1) * 1.2; g.path(p, 2.8, 'ice', (t) => 0.4 + 0.6 * (t <= head ? clamp(1 - (head - t) / 0.18, 0, 1) : 0) + (1 - sink) * 0.6); g.pop();
        c.word(0, { outline: 3, mod: (_, a2) => ({ a: a2 }) }); terminal(g, c.t, 128, 520, 40, [{ text: 'process "me" is not responding.', at: beat(309), cps: 45 }, { text: '', at: beat(310) }, { text: '   wait', at: beat(311), cps: 60 }, { text: '   terminate', at: beat(311) + 0.2, cps: 60 }], { cursor: false }); }
      const sw = [311, 313, 314.5, 315.5, 316, 316.5, 317, 317.25, 317.5, 317.75, 318].map(beat), i = c.since(sw).i, sel = i < 0 ? -1 : i >= 10 ? 1 : i % 2, oy = 520 + 68 * (2 + sel) - 14; if (sel >= 0) { const w = lerp(30, 14, eat), h = lerp(58, 1120, eat); g.box(lerp(146, 960, eat), lerp(oy, 540, eat), w, h, cut ? 'ice' : sel ? 'red' : 'cyan', 1); if (sel === 1 && !cut) g.line(198, oy + 34, 414, oy + 34, 3, 'red', 1); }
    },
  }),
];
function shadeBox(g: Gfx, x: number, y: number, w: number, h: number, a: number): void { if (a > 0.002) g.field('vec2 d=abs(p-K.xy)-K.zw; float e=length(max(d,0.)); c=vec4(DEEP,A*(1.-smoothstep(0.,90.,e)));', { K: [x, y, w / 2 - 60, h / 2 - 30], A: a }, { x: x - w / 2 - 60, y: y - h / 2 - 70, w: w + 120, h: h + 140 }); }
function pane2(g: Gfx, x: number, y: number, w: number, h: number, a: number, s: number): void { g.box(x, y, w, h, 'deep', 0.94 * a, { rad: 6 * s }).box(x, y, w, h, 'red', a, { rad: 6 * s, stroke: 2.2 }).box(x, y - h / 2 + 18 * s, w - 4, 34 * s, 'red', 0.3 * a); if (s > 0.25) { for (let i = 0; i < 4; i++) g.box(x - w / 2 + (40 + [150, 210, 120, 180][i]!) * s, y - h / 2 + (100 + i * 60) * s, [300, 420, 240, 360][i]! * s, 12 * s, 'dim', a); } }

