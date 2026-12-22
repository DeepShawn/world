import type { Shot } from '../film';
import { circumference, dimension, limit, tangent } from '../worlds/measure';
import { shot } from './util';

// Chapter 3: mathematics explains it. Every figure here is one and the same runner, looked at from another side.
const beat = (n: number): number => 0.298 + n * 0.4615385;

export const CH03: Shot[] = [
  shot({
    id: 10, ch: 3, from: 29.9, to: 33.6, seed: '751E4DA2', title: '升维', anchor: { lines: [12, 14], word: 'DIMENSION' },
    words: [{ text: 'DIMENSION', x: 960, y: 560, size: 300, track: 0.03, align: 'c', color: 'ice', from: beat(66), gap: 0, fade: 0.2, space: true }],
    slot: { lines: [12, 14], x: 960, y: 985, size: 44, align: 'c', max: 1500 },
    phases: [{ a: 29.9, b: beat(65), ease: '匀速', what: '正中一个点' }, { a: beat(65), b: 30.72, ease: '强缓出', what: '镜头横移四分之一圈：那个点其实是一条线，刚才只是从末端看过去' }, { a: beat(66), b: 31.18, ease: '强缓出', what: '镜头抬高：那条线其实是一张平放的字，刚才只是从侧边看过去' }, { a: beat(67), b: 31.72, ease: '回弹缓出', what: '字从平面里拔起，成为实体，镜头俯冲到字间' }, { a: beat(68), b: 33.5, ease: '分步跳变', what: '第四个方向打开：超立方体的外框越过镜头，每拍翻转四十五度，里外对调，原来在中心的字变成包围镜头的墙' }],
    hud: { bl: (c) => `d:${Math.min(4, Math.max(0, c.beats - 64))} · v:${2 ** Math.min(4, Math.max(0, c.beats - 64))}`, br: 'EXTEND' }, look: { hues: ['cyan', 'ice', 'violet'], glow: 0.35, curve: '青白' },
    spec: { layout: '几何中心始终在画面正中；平面阶段主词横跨画面约 78%；超立方体外框超出画面。', body: '主词为实体字，字高 2.2 米、厚 3.4 米；超立方体 16 个顶点、32 条棱，半边长 10 米，透视投影到三维；顶点旁标四位二进制坐标。', beat: '第 65、66、67、68 拍各揭开一个维度；此后每拍在四维里翻转一次。', note: '东西没有变，变的是看它的位置。每多一个维度，坐标就多一位。' },
    take: '中心的一个点', give: '跑在中心的人形', draw: dimension,
  }),
  shot({
    id: 11, ch: 3, from: 33.6, to: 37.28, seed: '7D9B03E6', title: '圆周', anchor: { lines: [15, 17], word: 'CIRCUMFERENCE' },
    words: [{ text: 'CIRCUMFERENCE', x: 960, y: 760, size: 168, track: 0.02, align: 'c', color: 'ice', from: 35.4, gap: 0, fade: 0.4, space: true }],
    slot: { lines: [15, 17], x: 960, y: 1000, size: 44, align: 'c', max: 1500 },
    phases: [{ a: 33.6, b: 34.6, ease: '匀速', what: '人在巨轮内侧奔跑，跑道从脚下一直翻到头顶，再从头顶压下来' }, { a: beat(74.4), b: beat(76.6), ease: '缓入缓出', what: '镜头侧翻着退出轮子，才看清那是一个圆：跑得再快也还在最低点' }, { a: beat(75.6), b: beat(76.4), ease: '缓出', what: '半径从圆心伸出，扫过一圈' }, { a: beat(77.7), b: beat(79.7), ease: '缓入缓出', what: '圆从顶端剪开，展平成等长的直线，沿圆排列的主词随之拉直' }, { a: beat(79.7), b: 37.28, ease: '匀速', what: '人仍在直线上奔跑' }],
    hud: { bl: 'r:16.0m · C:100.53m', br: 'UNROLL' }, look: { hues: ['cyan', 'ice', 'violet'], glow: 0.33, curve: '青白' },
    spec: { layout: '前半镜头在轮内，人形在画面下部；后半轮子正对镜头，直径约占画面高 80%，展开后横贯画面。', body: '巨轮内半径 16 米、厚 3 米、宽 6.2 米；内侧跑道与侧面刻圆周率数字；侧面主词字高约 2.9 米。', beat: '跑步每拍落一次脚。', note: '圆周长展开后与原来一样长：没有起点的路，剪开就成了有尽头的路。' },
    take: '跑在中心的人形', give: '一条笔直的跑道和跑着的人', draw: circumference,
  }),
  shot({
    id: 12, ch: 3, from: 37.28, to: 40.94, seed: '86F25C1D', title: '切线', anchor: { lines: [18, 20], word: 'TANGENT' },
    words: [{ text: 'TANGENT', x: 1080, y: 560, size: 230, track: 0.03, align: 'c', color: 'ice', from: 37.45, gap: 0, fade: 0.25, space: true }],
    slot: { lines: [18, 20], x: 960, y: 1000, size: 44, align: 'c', max: 1500 },
    phases: [{ a: 37.28, b: beat(81.3), ease: '缓出', what: '笔直的跑道两端弯成正切曲线；人脚下那一点上留着一条直线，主词立在直线上' }, { a: beat(80.5), b: beat(81.5), ease: '缓入缓出', what: '镜头绕到人身后，跟着往上冲' }, { a: beat(81.5), b: beat(84.07), ease: '缓入缓出', what: '坡度直到垂直，冲出上方的无穷远，再从下方的无穷远冒出来，仰头是一整片玻璃地面' }, { a: beat(84.07), b: beat(86.07), ease: '缓入', what: '撞穿玻璃，镜头翻到人前方回头俯视，地面急速坠远' }, { a: beat(86.07), b: 40.94, ease: '缓入缓出', what: '镜头退到侧面，斜率回到四十五度，主词再次立在切线上' }],
    hud: { bl: (c) => `dy/dx:${Math.min(99999, 1 / Math.cos(slope(c.t)) ** 2).toFixed(2)}`, br: 'SLOPE' }, look: { hues: ['cyan', 'ice', 'violet'], glow: 0.33, curve: '青白' },
    spec: { layout: '首尾为侧视，切线斜贯画面；中段为第三人称跟随，跑道通向画面上方灭点。', body: '跑道宽 6.2 米、厚 1 米，枕木线间距 2.4 米；正切曲线周期 37.7 米，上下各取 150 米；渐近线为竖立的光栅平面；地面为玻璃网格。', beat: '每四拍冲顶一次，冲顶与重拍对齐。', note: '正切函数冲到无穷之后，会从负无穷回来，所以这段坡没有终点。' },
    take: '一条笔直的跑道和跑着的人', give: '沿直线奔跑的人', draw: tangent,
  }),
  shot({
    id: 13, ch: 3, from: 40.94, to: 44.54, seed: '8E47A9B3', title: '无穷与极限', anchor: { lines: [21, 23], word: 'LIMIT' },
    words: [{ text: 'LIMIT', x: 960, y: 620, size: 300, track: 0.06, align: 'c', color: 'ice', from: 41.0, gap: 0, fade: 0.3, space: true }],
    slot: { lines: [21, 23], x: 960, y: 1000, size: 44, align: 'c', max: 1500 },
    phases: [{ a: 40.94, b: 44.3, ease: '匀速', what: '每拍走完剩余路程的一半：一层层方框迎面掠过，标着二分之一、四分之一……前方的景象却丝毫没有变近' }, { a: beat(91.2), b: beat(94.2), ease: '缓入缓出', what: '镜头后退同时拉长焦距：人大小不变，身后的主词膨胀到占满画面' }, { a: beat(95.3), b: 44.54, ease: '强缓入', what: '整个画面压扁成一条线' }],
    hud: { bl: (c) => `eps:${(0.5 ** Math.max(0, c.beats - 88)).toFixed(6)}`, br: 'APPROACH' }, look: { hues: ['violet', 'cyan', 'ice'], glow: 0.35, curve: '青白' },
    spec: { layout: '所有方框以画面中心为灭点螺旋收拢；人形居中，高约占画面 40%；主词在最远处，初始宽约占画面 32%，结束时约 95%。', body: '方框每层边长减半、转 17 度，相邻大框之间夹一层细框；远处圆锥网格按对数间隔加密。', beat: '每拍穿过一层大框。', note: '可以无限靠近，不一定到达。结局在这里埋下。' },
    take: '沿直线奔跑的人', give: '一条水平线', draw: limit,
  }),
];
/** Angle on the tangent curve, for the read-out. */
function slope(t: number): number { const p = Math.max(0, ((t - 0.298) / 0.4615385 - 80.12) / 1.985), k = p - 2 * Math.floor((p + 1) / 2); return Math.atan((150 * (0.2 * k + 0.8 * k ** 3)) / 12); }
