import type { Shot } from '../film';
import { current, dizzy, eras, sight, unite } from '../worlds/senses';
import { shot } from './util';

// Chapter 4: the senses. Current through the body, a dark room swept by light, dizziness, the way back through time, two threads into one.
const beat = (n: number): number => 0.298 + n * 0.4615385;

export const CH04: Shot[] = [
  shot({
    id: 14, ch: 4, from: 44.54, to: 47.86, seed: '9360D1F8', title: '交流与直流', anchor: { lines: [24, 25], word: 'AC / DC' },
    words: [{ text: 'AC', x: 960, y: 560, size: 620, track: 0.05, align: 'c', color: 'ice', from: 46.46, gap: 0, fade: 0.1, space: true, note: '电缆的断面，字号为特例' }, { text: 'DC', x: 960, y: 560, size: 620, track: 0.05, align: 'c', color: 'ice', from: beat(102), gap: 0, fade: 0.02, space: true, note: '电缆的断面，字号为特例' }],
    slot: { lines: [24, 25], x: 960, y: 1000, size: 44, align: 'c', max: 1500 },
    phases: [{ a: 44.54, b: beat(97.1), ease: '缓入缓出', what: '画面从一条线重新张开，人在一片导线上奔跑' }, { a: beat(96), b: beat(97.4), ease: '缓入缓出', what: '电流开始来回摆动，脚下和头顶的导线成片起伏' }, { a: 46.2, b: 46.56, ease: '分步跳变', what: '两个字母通电亮起：它们是一束巨型电缆的断面，身体向后延伸七十多米，随电流蛇行' }, { a: beat(101.45), b: beat(102), ease: '强缓入', what: '摆动收住' }, { a: beat(102), b: beat(102) + 0.02, ease: '硬切', what: '换成直流：所有导线瞬间绷直' }, { a: beat(102), b: 47.86, ease: '缓入', what: '镜头笔直加速，钻进 D 的内孔' }],
    hud: { bl: (c) => (c.beats < 102 ? 'i(t):I·sin(wt)' : 'i(t):I'), br: 'SWITCH' }, look: { hues: ['cyan', 'ice', 'violet'], glow: 0.35, curve: '青白' },
    spec: { layout: '主词正对镜头，宽约占画面 70%；上下各一张导线平面，灭点在正中。', body: '实体字高约 10.8 米、纵深 150 米，侧面为纵向导线纹，间距 0.55 米；导线平面间距 1.4 米，亮脉冲间距 24 米。', beat: '交流段每拍换向一次，镜头随之左右摆。', note: '交流蛇行，直流笔直：同一束导线，差别只在电流的走法。' },
    take: '一条水平线', give: '笔直通向深处的线', draw: current,
  }),
  shot({
    id: 15, ch: 4, from: 47.86, to: 49.76, seed: '9B1E6F04', title: '视觉', anchor: { lines: [26, 26], word: 'SIGHT' },
    words: [{ text: 'SIGHT', x: 960, y: 560, size: 210, track: 0.16, align: 'c', color: 'ice', from: 48.36, gap: 0, fade: 0.2, space: true }],
    slot: { lines: [26, 26], x: 960, y: 1000, size: 44, align: 'c', max: 1500 },
    phases: [{ a: 47.86, b: beat(104), ease: '匀速', what: '全黑，第一圈扫描光向外扩散，照到哪里，哪里才显出洞壁' }, { a: beat(104), b: beat(106), ease: '缓出', what: '每拍再放一圈，光先撞上主词，再绕过去照亮后面的洞穴' }, { a: beat(106), b: 49.76, ease: '缓入', what: '最后一圈光照见洞穴深处站着的另一个人形，随即暗下，镜头越过主词向那里冲去' }],
    hud: { bl: () => 'rays:2073600 · v:40m/s', br: 'SCAN' }, look: { hues: ['cyan', 'ice', 'violet'], glow: 0.35, curve: '青白' },
    spec: { layout: '通道正对镜头；主词在通道正中，宽约占画面 55%；另一个人形在主词后上方。', body: '洞穴为一张无限延伸的极小曲面，周期 26 米；洞壁只由间距 0.36 米的光点和间距 1.2 米的等高线显形；光圈传播速度 40 米每秒。', beat: '第 103、104、105、106 拍各放出一圈光。', note: '没有被看见的部分就不存在。最后看见的那个人，是“你”，用蓝紫轮廓。' },
    take: '笔直通向深处的线', give: '一圈扫描光环', draw: sight,
  }),
  shot({
    id: 16, ch: 4, from: 49.76, to: 51.6, seed: 'A5C83F29', title: '失衡', anchor: { lines: [27, 27], word: 'DIZZY' },
    words: [{ text: 'DIZZY', x: 960, y: 640, size: 260, track: 0.03, align: 'c', color: 'ice', from: 49.9, gap: 0, fade: 0.25, space: true }],
    slot: { lines: [27, 27], x: 960, y: 1000, size: 44, align: 'c', max: 1500 },
    phases: [{ a: 49.76, b: 51.6, ease: '缓入', what: '光环成为一层套一层的字筒，相邻两层反向旋转，越转越快，镜头也跟着翻滚' }, { a: 49.86, b: 50.2, ease: '强缓出', what: '主词立在筒心' }, { a: 50.05, b: 51.55, ease: '缓入缓出', what: '主词分成两个重影，最远相隔三米，再合回' }],
    hud: { bl: () => 'drums:6 · dir:±1', br: 'SPIN' }, look: { hues: ['violet', 'cyan', 'ice'], glow: 0.33, trail: 0.2, trailAt: [50, 51.5], curve: '青白' },
    spec: { layout: '六层字筒以画面中心为轴；人形在轴上偏上，主词在轴上偏下，宽约占画面 60%。', body: '字筒半径 4.6 至 26 米，字带逐带实心与描边相间；主词实体字高约 2.7 米。', beat: '字筒转速只随时间增加，节拍处主词亮度跳一次。', note: '重影是两只眼睛没有对上焦。' },
    take: '一圈扫描光环', give: '向深处缩去的字', draw: dizzy,
  }),
  shot({
    id: 17, ch: 4, from: 51.6, to: 55.3, seed: 'AE07B45C', title: '年代', anchor: { lines: [28, 29], word: 'AD / BC' },
    words: [{ text: 'AD', x: 960, y: 330, size: 300, track: 0, align: 'c', color: 'ice', from: beat(116), gap: 0, fade: 0.05, space: true }, { text: 'BC', x: 960, y: 330, size: 300, track: 0, align: 'c', color: 'violet', from: beat(118), gap: 0, fade: 0.05, space: true }],
    slot: { lines: [28, 29], x: 960, y: 1000, size: 44, align: 'c', max: 1500 },
    phases: [{ a: 51.6, b: beat(112), ease: '匀速', what: '镜头倒着飞，人倒着跑' }, { a: beat(112), b: beat(117.5), ease: '匀速', what: '每半拍从镜头背后冲进来一个年份，随即缩向远处；年份逐次减半，从 2048 退到公元 1 年' }, { a: beat(117.45), b: beat(118.13), ease: '缓入缓出', what: '镜头穿过地面，翻转一百八十度' }, { a: beat(118), b: 55.3, ease: '匀速', what: '地面之下是公元前：1、2、4……年份换成蓝紫，继续后退，尽头剩一个点' }],
    hud: { bl: () => 'op:year>>=1 · bits:12', br: 'REWIND' }, look: { hues: ['cyan', 'ice', 'violet'], glow: 0.33, curve: '青白' },
    spec: { layout: '灭点在正中；年份悬在灭点上方，镜面地面映出倒影；人形在画面下部中央。', body: '年份为实体数字，高约 8.8 米、厚 2.4 米，前后相隔 17 米；地面为镜面，刻度间距 1.7 米。', beat: '每半拍一个年份，正好压在八分音符上。', note: '历史纪年没有公元零年：公元 1 年的前一年就是公元前 1 年，所以两者之间直接隔着一层地面。' },
    take: '向深处缩去的字', give: '远处的一个点', draw: eras,
  }),
  shot({
    id: 18, ch: 4, from: 55.3, to: 59.44, seed: 'B7F2609D', title: '合一', anchor: { lines: [30, 31], word: 'UNITE' },
    words: [{ text: 'UNITE', x: 960, y: 560, size: 300, track: 0.02, align: 'c', color: 'ice', from: 56.4, gap: 0, fade: 0.2, space: true }],
    slot: { lines: [30, 31], x: 960, y: 1000, size: 44, align: 'c', max: 1500 },
    phases: [{ a: 55.3, b: beat(121.3), ease: '缓出', what: '远处的点原来是两股线的尽头；两股线互相缠绕，横档在镜头面前依次解开' }, { a: beat(121.3), b: beat(123.5), ease: '缓入缓出', what: '主词出现在轴线上，字身向后拧成螺旋' }, { a: beat(123.5), b: beat(125.2), ease: '缓入缓出', what: '镜头钻进 U 的开口，跟着字身一起拧转，再从另一端飞出' }, { a: beat(124.4), b: beat(126.6), ease: '缓入缓出', what: '两股线越靠越近，尽头两个轮廓相向靠拢，合成一个' }, { a: beat(126.6), b: 59.44, ease: '缓入', what: '镜头落进合一后的轮廓，只剩胸口一个点' }],
    hud: { bl: () => 'strands:2 · twist:0.115', br: 'MERGE' }, look: { hues: ['cyan', 'violet', 'ice'], glow: 0.35, curve: '青白' },
    spec: { layout: '轴线正对镜头；主词宽约占画面 55%；两个轮廓在轴线尽头左右相对。', body: '两股线半径 0.75 米，缠绕半径从 8 米收到 0；横档间距 3.4 米；主词实体字高约 3.7 米、纵深 26 米，每米扭转 3.2 度。', beat: '亮脉冲沿两股线奔跑，每拍经过一圈。', note: '冰白是“我”，蓝紫是“你”。这一次能重合，是因为它在自己的想象里。' },
    take: '远处的一个点', give: '中心节点', draw: unite,
  }),
];
