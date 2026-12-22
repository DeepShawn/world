import type { Shot } from '../film';
import { city, cityEye, fold } from '../worlds/city';
import { shot } from './util';

// Chapter 5: the first chorus. Seven shots in one world, without a cut: a page of code that becomes a town, and a town that becomes a world.
const beat = (n: number): number => 0.298 + n * 0.4615385;
const deg = (t: number): string => ((fold(t) * 180) / Math.PI).toFixed(1);
/** Shared by the whole chapter: what the world is made of. */
const BODY = '一页 48 行、每行 26 个字符的自写伪代码，字符间距 7.5 米、行距 15.5 米，正中留一条 14 米宽的大道；每个字符拔起成楼，关键字高 27 至 38 米，变量 11 至 26 米，标点 4 至 8 米；全页分 12 段，每段 62 米，相邻两段之间可以折叠。';

export const CH05: Shot[] = [
  shot({
    id: 19, ch: 5, from: 59.44, to: 62.06, seed: 'C06D3B7E', title: '如果', anchor: { lines: [32, 33], word: 'IF' },
    words: [{ text: 'IF', x: 960, y: 540, size: 300, track: 0.1, align: 'c', color: 'ice', from: 59.6, gap: 0, fade: 0.2, space: true, note: '平躺在纸面上的字，字号为特例' }],
    slot: { lines: [32, 33], x: 960, y: 1000, size: 44, align: 'c', max: 1500 },
    phases: [{ a: 59.44, b: beat(129.6), ease: '缓入缓出', what: '中心的点照亮四周，原来是一页代码，从高空俯视' }, { a: beat(129.7), b: beat(130.7), ease: '回弹缓出', what: '所有字符同时从纸面拔起，成为高楼' }, { a: beat(129.5), b: beat(131.1), ease: '缓入缓出', what: '镜头从两百米高空俯冲，拉平到街道' }, { a: beat(131.1), b: 62.06, ease: '匀速', what: '贴地飞行，从 I 与 F 两座巨塔之间穿过' }],
    hud: { bl: (c) => `lines:48 · fold:${deg(c.t)}`, br: 'BRANCH' }, look: { hues: ['cyan', 'violet', 'ice'], glow: 0.33, curve: '青白' },
    spec: { layout: '开头正俯视，主词在正中，宽约占画面 18%；俯冲后大道的灭点在正中，两座塔分列左右。', body: BODY + '主词两座塔高 62 米。', beat: '第 130 拍整座城拔起。', note: '“如果”是一道门：从两个字母之间穿过去，后面的一切才会发生。' },
    take: '中心节点', give: '大道的灭点', draw: city,
  }),
  shot({
    id: 20, ch: 5, from: 62.06, to: 65.78, seed: 'C9A4E815', title: '刺激', anchor: { lines: [34, 36], word: 'STIMULUS' },
    words: [{ text: 'STIMULUS', x: 960, y: 520, size: 240, track: 0.04, align: 'c', color: 'ice', from: 62.08, gap: 0, fade: 0.2, space: true }],
    slot: { lines: [34, 36], x: 960, y: 1000, size: 44, align: 'c', max: 1500 },
    phases: [{ a: 62.06, b: 62.35, ease: '回弹缓出', what: '主词从大道尽头立起，前方的楼群同时伏低让出视线' }, { a: beat(134), b: beat(142), ease: '分步跳变', what: '每拍把城市折起近四度：远处的街区从地平线上翘起，越来越陡' }, { a: beat(134), b: 65.78, ease: '匀速', what: '每拍有一道光沿街道向前后跑开，光到之处楼群跳高' }, { a: beat(137), b: beat(137.4), ease: '匀速', what: '镜头从主词的字母之间穿过' }],
    hud: { bl: (c) => `fold:${deg(c.t)} · parts:12`, br: 'FOLD' }, look: { hues: ['cyan', 'ice', 'violet'], glow: 0.35, curve: '青白' },
    spec: { layout: '大道灭点在正中；主词横贯画面，宽约占 70%；人形在画面下部中央奔跑。', body: BODY + '主词为直立实体字，高约 19 米。', beat: '第 134 至 141 拍，每拍折起 3.75 度，镜头随之一震。', note: '刺激不是装饰，是推力：每一下都让世界弯得更厉害。' },
    take: '大道的灭点', give: '立起来的地平线', draw: city,
  }),
  shot({
    id: 21, ch: 5, from: 65.78, to: 66.84, seed: 'D3510FA2', title: '满足', anchor: { lines: [37, 37], word: 'SATISFACTION' },
    words: [{ text: 'SATISFACTION', x: 960, y: 420, size: 170, track: 0.02, align: 'c', color: 'ice', from: 65.8, gap: 0, fade: 0.2, space: true }],
    slot: { lines: [37, 37], x: 960, y: 1000, size: 44, align: 'c', max: 1500 },
    phases: [{ a: 65.78, b: beat(142.3), ease: '回弹缓出', what: '最后一折合上：页尾接住页首，城市首尾相连，头顶也是街道' }, { a: 65.8, b: beat(143.4), ease: '缓入缓出', what: '镜头仰头上升，主词写在迎面立起的街区上' }, { a: beat(143.4), b: 66.84, ease: '缓入', what: '镜头落回地面' }],
    hud: { bl: 'fold:30.0 · 12x30=360', br: 'CLOSED' }, look: { hues: ['ice', 'cyan', 'violet'], glow: 0.35, curve: '青白' },
    spec: { layout: '主词正对镜头，宽约占画面 60%，在画面上部；环形城市从四面合拢。', body: BODY + '合拢后内切圆半径约 116 米。', beat: '第 142 拍合拢。', note: '十二个三十度正好是一整圈，多一分少一分都合不上。' },
    take: '立起来的地平线', give: '圆环', draw: city,
  }),
  shot({
    id: 22, ch: 5, from: 66.84, to: 69.58, seed: 'D8E7624C', title: '快乐与奔跑', anchor: { lines: [38, 39], word: 'HAPPY / RUN' },
    words: [{ text: 'HAPPY', x: 960, y: 520, size: 260, track: 0.04, align: 'c', color: 'ice', from: 66.86, gap: 0, fade: 0.2, space: true }, { text: 'RUN', x: 960, y: 480, size: 300, track: 0.04, align: 'c', color: 'ice', from: 68.72, gap: 0, fade: 0.2, space: true }],
    slot: { lines: [38, 39], x: 960, y: 1000, size: 44, align: 'c', max: 1500 },
    phases: [{ a: 66.84, b: 67.05, ease: '回弹缓出', what: '主词立在大道上' }, { a: beat(144.2), b: beat(148.1), ease: '分步跳变', what: '五个字母每半拍轮流跳起' }, { a: beat(144.4), b: 69.58, ease: '匀速', what: '人形沿环形大道奔跑，镜头紧跟，脚下的街道不断从头顶翻下来' }, { a: 68.68, b: 68.95, ease: '回弹缓出', what: '第二个主词立起，人从字母中间穿过' }],
    hud: { bl: (c) => `s:${(c.beats * 31).toFixed(0)}m · loop:744m`, br: 'PLAY' }, look: { hues: ['ice', 'cyan', 'violet'], glow: 0.33, curve: '青白' },
    spec: { layout: '人形在画面下部中央，主词在前方正中，宽约占画面 55%；上方是倒悬的城市。', body: BODY + '两个主词均为直立实体字，高约 19 米与 29 米。', beat: '每半拍一个字母跳起 7 米。', note: '跑得再远也会回到原处，但这时它还不知道，或者不在乎。' },
    take: '圆环', give: '环形城市的轴心', draw: city,
  }),
  shot({
    id: 23, ch: 5, from: 69.58, to: 71.34, seed: 'E14F98B0', title: '运行指令', anchor: { lines: [40, 41], word: 'EXECUTE' },
    words: [{ text: 'EXECUTE', x: 960, y: 560, size: 230, track: 0.06, align: 'c', color: 'ice', from: 69.75, gap: 0, fade: 0.2, space: true }],
    slot: { lines: [40, 41], x: 960, y: 1000, size: 44, align: 'c', max: 1500 },
    phases: [{ a: 69.58, b: beat(151.7), ease: '缓入缓出', what: '镜头腾空转向，停在环形城市的轴心上：四面八方的楼都指向自己' }, { a: beat(150), b: 71.34, ease: '匀速', what: '执行到哪一行，哪一行的楼就亮起长高，光沿着城市一圈圈飞奔' }, { a: 69.75, b: 71.34, ease: '匀速', what: '主词悬在轴心' }],
    hud: { bl: (c) => `line:${String(Math.floor(((c.beats - 150) * 26) % 48) + 1).padStart(2, '0')}/48`, br: 'RUN' }, look: { hues: ['ice', 'cyan', 'violet'], glow: 0.33, curve: '青白' },
    spec: { layout: '沿轴线正视，城市成为环绕画面的隧道，主词在正中，宽约占画面 55%。', body: BODY + '主词为悬空实体字，高约 18 米。', beat: '每拍执行 26 行。', note: '这一次的“执行”是普通的运行指令：一行一行地读，一行一行地亮。' },
    take: '环形城市的轴心', give: '围住中心的圆环', draw: city,
  }),
  shot({
    id: 24, ch: 5, from: 71.34, to: 73.2, seed: 'E8B05D37', title: '房间', anchor: { lines: [41, 42], word: 'TRAPPED' },
    words: [{ text: 'TRAPPED', x: 960, y: 560, size: 230, track: 0.06, align: 'c', color: 'ice', from: 71.36, gap: 0, fade: 0.1, space: true }],
    slot: { lines: [41, 42], x: 960, y: 1000, size: 44, align: 'c', max: 1500 },
    phases: [{ a: 71.34, b: 71.4, ease: '硬切', what: '主词更换，人形出现在它下方' }, { a: beat(154), b: beat(157.5), ease: '分步跳变', what: '每拍所有的楼一齐向圆心长高一截，中间的空地一圈圈缩小' }, { a: beat(153.9), b: 73.2, ease: '缓入缓出', what: '镜头左右侧转，城市绕着中心转动' }],
    hud: { bl: (c) => `free:${(116 - 74 * Math.min(1, Math.max(0, (Math.floor(c.beats - 153)) / 4))).toFixed(0)}m`, br: 'CLOSED' }, look: { hues: ['cyan', 'violet', 'ice'], glow: 0.33, curve: '青白' },
    spec: { layout: '主词在正中，宽约占画面 50%；人形在主词下方；楼顶从四周逼近，只留中心圆。', body: BODY + '楼高从 38 米长到 76 米，剩余半径约 40 米。', beat: '第 154、155、156、157 拍各逼近一次。', note: '困住它的不是墙，是它自己写下的那一页。' },
    take: '围住中心的圆环', give: '一个圆环', draw: city,
  }),
  shot({
    id: 25, ch: 5, from: 73.2, to: 74.2, seed: 'EF9C1A63', title: '模拟', anchor: { lines: [43, 43], word: 'SIMULATION' },
    words: [{ text: 'SIMULATION', x: 960, y: 560, size: 210, track: 0.12, align: 'c', color: 'ice', from: 73.3, gap: 0, fade: 0.45, space: true }],
    slot: { lines: [43, 43], x: 960, y: 1000, size: 44, align: 'c', max: 1500 },
    phases: [{ a: 73.2, b: 74.06, ease: '缓入缓出', what: '镜头成倍后退，从 66 米退到 12400 米：环形世界缩成一个亮点，四周是无数个一样的世界' }, { a: 73.3, b: 73.75, ease: '缓出', what: '其中一部分世界亮起，排成主词' }, { a: 74.02, b: 74.2, ease: '缓入', what: '熄灭' }],
    hud: { bl: (c) => `d:${(-cityEye(c.t).pos[0] * -1).toFixed(0)}m`, br: 'NESTED' }, look: { hues: ['cyan', 'violet', 'ice'], glow: 0.33, curve: '青白' },
    spec: { layout: '世界以 330 米间距排成方阵，铺满画面；主词由亮起的世界拼成，宽约占画面 80%。', body: '每个世界一圈外环加 36 个向内的齿，中心各有一个人形。', beat: '退到最远处时正好是第 160 拍。', note: '刚才以为是整个世界的地方，只是一个像素。' },
    take: '一个圆环', give: '一片光点', draw: city,
  }),
];
