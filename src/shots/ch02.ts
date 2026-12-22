import type { Shot } from '../film';
import { bar } from '../core/timeline';
import { lattice } from '../worlds/lattice';
import { memory, time } from '../worlds/time';
import { title } from '../worlds/title';
import { shot } from './util';

// Chapter 2: the command is given, and it returns a world: space, time, memory.
const CMD = 'world.execute(me);', B = bar;

export const CH02: Shot[] = [
  shot({
    id: 6, ch: 2, from: 15.1, to: B(10), seed: '52D6B90E', title: '唯一的参数', anchor: { lines: [11, 11], word: 'EXECUTE' },
    words: [{ text: CMD, x: 960, y: 590, size: 150, face: 'm6', track: 0, align: 'c', color: 'ice', from: 15.1, gap: 0.034, fade: 0.34, space: true }],
    slot: { lines: [11, 11], x: 960, y: 960, size: 46, align: 'c', max: 1400 },
    phases: [{ a: 15.1, b: 16.0, ease: '回弹缓出', what: '十八个字符从地面依次拔起，每个高约四十米，像一座城' }, { a: 15.1, b: 17.4, ease: '缓入缓出', what: '镜头贴地冲近，侧身切入括号之间' }, { a: 16.91, b: 17.33, ease: '缓入缓出', what: '实心的两个字母沉入地面，原来的位置上站着一个人' }, { a: 16.91, b: 17.84, ease: '缓入缓出', what: '一对括号从两侧滑拢，把人物围在中间' }, { a: 17.84, b: B(10), ease: '缓入缓出', what: '镜面地板变成玻璃，露出没有底的方格深渊；镜头越过人物，头朝下翻下去' }],
    hud: { bl: 'argc:1 · argv:[me]', br: 'EXEC' }, look: { hues: ['ice', 'cyan', 'violet'], glow: 0.35, curve: '冷静蓝' },
    spec: { layout: '起初整行字横跨画面约 80%，立在地平线上；最后人物居中，高约占画面 22%，两侧是一对四十米高的括号。', body: '立体字高 36 米、厚 10 米，深色玻璃面、发光轮廓线，只有参数两个字母是实心冰白；地面为镜面，网格 12 米；空中有坠落时穿过的六边形井口。', beat: '第 8 小节第一拍字符拔起；第 9 小节第一拍两个字母下沉，涟漪从人物脚下扩散。', note: '歌名本身就是一条命令，参数只有一个：站在括号里的人。HALT 是这支片子自己的名字：停机。' },
    take: '地表的网格线', give: '玻璃地板下的方格深渊',
    draw(g, c) { title(g, c); const own = c.k(15.75, 16.1) * (1 - c.k(17.0, 17.3)); g.text('HALT', 128, 850, { size: 58, face: 's6', track: 0.42, align: 'l', color: 'cyan', a: own }); g.text('an unofficial, code-drawn visual', 130, 892, { size: 22, face: 'm4', track: 0, align: 'l', color: 'ice', a: own * 0.7 }); },
  }),
  shot({
    id: 7, ch: 2, from: B(10), to: B(12), seed: '5B0F3A71', title: '空间', anchor: { lines: null, word: 'SPACE' },
    words: [{ text: 'SPACE', x: 960, y: 620, size: 300, track: 0.06, align: 'c', color: 'ice', from: 19.1, gap: 0.115, fade: 0.05, space: true }],
    phases: [{ a: B(10), b: 20.14, ease: '缓入', what: '镜头穿过玻璃地板，坠入三个方向都没有尽头的骨架' }, { a: 19.1, b: 19.6, ease: '分步跳变', what: '五个字母依次投影在远近不同的梁上，只有从镜头这个位置看才连成一个词' }, { a: 20.14, b: 21.0, ease: '缓入缓出', what: '投影留在原地，镜头离开，词立刻碎成散在空间里的亮片' }, { a: 20.6, b: B(12), ease: '缓入缓出', what: '坠落拐成飞行，镜头同时翻滚一整圈；梁上站着三个朝向不同的同一个人' }],
    hud: { bl: 'cell:12m · axes:3', br: 'ALLOC' }, look: { hues: ['cyan', 'ice', 'violet'], glow: 0.33, curve: '冷静蓝' },
    spec: { layout: '骨架充满画面；主词以投影方式横贯画面约 78%，居中。', body: '立方格 12 米，梁截面 1.2 米，节点方块 2.7 米；棱线粗 0.045 米；人形三具，头分别朝上、朝左、朝上。', beat: '每拍一圈光从镜头向外沿骨架扩散。', note: '同一堆碎片，只有站在对的位置才读得出来。' },
    take: '玻璃地板下的方格深渊', give: '纵深方向的骨架直线', draw: lattice,
  }),
  shot({
    id: 8, ch: 2, from: B(12), to: B(14), seed: '63A1C8F5', title: '时间', anchor: { lines: null, word: 'TIME' },
    words: [{ text: 'TIME', x: 960, y: 640, size: 300, track: 0.02, align: 'c', color: 'ice', from: 24.3, gap: 0.23, fade: 0.05, space: true, note: '字母 I 由奔跑的人形代替' }],
    phases: [{ a: B(12), b: 22.81, ease: '缓入缓出', what: '镜头在飞行中猛然转身，发现身后有人在追' }, { a: B(12), b: 24.48, ease: '缓入缓出', what: '方框磨圆成钟面；人物跑过的每一瞬都留在原地，连成一条望不到头的轮廓之河；镜头绕着它转' }, { a: 24.3, b: 24.55, ease: '分步跳变', what: '主词的其余字母在两拍里依次立起，人物站在字母 I 的位置' }, { a: 24.48, b: 25.17, ease: '缓入缓出', what: '镜头急退同时拉长焦距：整条隧道和所有过去的瞬间压扁成一个平面钟盘，正中只剩一个在跑的人' }, { a: 25.5, b: B(14), ease: '强缓入', what: '钟盘瞬间重新拉成深渊，镜头穿过人物，向过去冲去' }],
    hud: { bl: (c) => `tick:${c.beats} · slices:${Math.max(0, Math.round((c.t - B(12)) * 57.8))}`, br: 'CLOCK' }, look: { hues: ['cyan', 'violet', 'ice'], glow: 0.35, curve: '冷静蓝' },
    spec: { layout: '人物始终在画面中央，占据主词第二个字母的位置；其余字母分列两侧；钟盘压扁时直径约占画面高 94%。', body: '钟盘每 12 米一个，内半径 3.6 米，60 个刻度与 12 组数字；人形切片每 0.45 米一片，共 16 个奔跑相位循环；纵向细杆 12 根。', beat: '每拍所有钟盘同时跳一格，相邻两个方向相反；人物每拍落一次脚。', note: '从侧面看，时间是一条河；从正面看，它只是现在这一个人。' },
    take: '纵深方向的骨架直线', give: '向过去延伸的一串画面', draw: time,
  }),
  shot({
    id: 9, ch: 2, from: B(14), to: 29.9, seed: '6C74E20B', title: '记忆', anchor: { lines: null, word: 'MEMORY' },
    words: [{ text: 'MEMORY', x: 960, y: 760, size: 210, track: 0.03, align: 'c', color: 'ice', from: 26.6, gap: 0, fade: 0.3, space: true }],
    phases: [{ a: B(14), b: 28.9, ease: '匀速', what: '镜头沿来路倒着飞，每个八分音符穿过一幅刚刚经历过的画面，由近到远，一直到第一秒' }, { a: 26.6, b: 28.7, ease: '强缓出', what: '主词与镜头同行' }, { a: 28.9, b: 29.42, ease: '缓入缓出', what: '停在最初那幅画面前：全黑，只有一个光标' }, { a: 29.42, b: 29.77, ease: '缓入缓出', what: '光标收成一个点' }],
    hud: { bl: 'frames:12 · dir:-1', br: 'RECALL' }, look: { hues: ['cyan', 'ice', 'violet'], glow: 0.35, black: 1, curve: '青白' },
    spec: { layout: '画面悬在中轴上，最近时宽约占画面 77%；四周还有无数同样的画面，暗而偏紫；主词居中偏下。', body: '中轴画面 12 幅，每幅 15.2×8.6 米，间距 11 米，都是本片真实的帧；穿过前一刻碎成 48×27 个方块。', beat: '每个八分音符穿过一幅。', note: '能存下来的，都是已经过去的；倒着走，最后只剩开头那个点。' },
    take: '向过去延伸的一串画面', give: '中心的一个点', draw: memory,
  }),
];
