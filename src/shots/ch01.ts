import type { Shot } from '../film';
import { P } from '../figure/poses';
import { pose } from '../figure/rig';
import { depth, drop } from '../worlds/drop';
import { shot } from './util';

export const standing = pose({ ...P.stand, flow: [0.25, -1, -0.15], spread: 0.1, wave: 0.08 });
const beat = (n: number): number => 0.298 + n * 0.4615385;

// Chapter 1: one unbroken fall. The camera never cuts; the shots only mark what it falls through.
export const CH01: Shot[] = [
  shot({
    id: 1, ch: 1, from: 0, to: 1.92, seed: '0C5A11E1', title: '通电', anchor: { lines: [0, 0], word: 'POWER' },
    words: [{ text: 'POWER', x: 960, y: 640, size: 236, track: 0.02, align: 'c', color: 'ice', from: beat(0), gap: 0, fade: 0.2, space: true }],
    slot: { lines: [0, 0], x: 960, y: 960, size: 48, align: 'c', max: 1500 },
    phases: [{ a: 0, b: beat(0), ease: '硬切', what: '全黑，正中只有一个光标' }, { a: beat(0), b: 1.92, ease: '匀速', what: '光标坠落，经过的每一圈灯依次点亮：黑屏原来是一口没有底的井' }, { a: beat(0), b: 0.52, ease: '分步跳变', what: '横架在井口的主词闪两下后通电' }, { a: 1.45, b: 1.92, ease: '缓入', what: '镜头越过井沿，开始坠落' }],
    hud: { bl: (c) => `lamps:${Math.max(0, Math.floor((c.t - 0.298) / 0.1154) + 1)} · seed:0C5A11E1`, br: 'INIT' }, look: { hues: ['cyan', 'ice', 'dim'], glow: 0.35, black: 1, curve: '冷静蓝' },
    spec: { layout: '镜头垂直向下看，井道中轴在画面正中；主词横架在镜头下方 8 米，宽约占画面 54%。', body: '六边形井道，边心距 7 米，壁面每格 2.0×2.4 米、随机凸出 0–1.6 米；灯环每 14.3 米一圈；光标 0.24×0.5 米。', beat: '第 0 拍通电；光标每经过一圈灯就点亮一圈，每 0.115 秒一圈。', note: '先让人以为是平的黑屏，再让人发现自己站在井边。' },
    take: '全黑', give: '坠落的光标', draw: drop,
  }),
  shot({
    id: 2, ch: 1, from: 1.92, to: 4, seed: '1F2B66D2', title: '护罩', anchor: { lines: [1, 2], word: 'SHIELD' },
    words: [{ text: 'SHIELD', x: 960, y: 610, size: 200, track: 0.02, align: 'c', color: 'ice', from: 2.6, gap: 0, fade: 0.3, space: true }],
    slot: { lines: [1, 2], x: 960, y: 1000, size: 44, align: 'c', max: 1500 },
    phases: [{ a: 1.92, b: 2.5, ease: '缓入', what: '镜头从主词的字母 O 中间穿过去' }, { a: 2.2, b: 3.62, ease: '匀速', what: '井道被一面六边形护盾封住，护盾迎面而来' }, { a: 3.62, b: 3.99, ease: '强缓入', what: '撞上的前一刻，护盾从中心裂开成六瓣，镜头穿过' }],
    hud: { bl: (c) => `depth:${Math.round(depth(c.t))}m`, br: 'LOCK' }, look: { hues: ['cyan', 'ice', 'violet'], glow: 0.35, black: 1, curve: '冷静蓝' },
    spec: { layout: '护盾正对镜头，最近时充满画面；主词刻在护盾表面，护盾裂开时一起裂开。', body: '护盾为六片梯形板，表面 1 米方格线，边线宽 0.09 米；开口由 0 张到边心距的 86%。', beat: '第 8 拍穿过护盾。', note: '先给它一层保护，再给它内容。' },
    take: '坠落的光标', give: '六边形开口', draw: drop,
  }),
  shot({
    id: 3, ch: 1, from: 4, to: 7.64, seed: '27C09A3F', title: '坠落中的对象', anchor: { lines: [3, 5], word: 'OBJECT' },
    words: [{ text: 'OBJECT', x: 960, y: 846, size: 252, track: 0.02, align: 'c', color: 'ice', from: 5.6, gap: 0, fade: 0.5, space: true }],
    slot: { lines: [3, 5], x: 960, y: 130, size: 44, align: 'c', max: 1500 },
    phases: [{ a: 4, b: 5.2, ease: '强缓出', what: '六边形开口的深处出现一个人的轮廓，向上伸着手，与镜头一起坠落' }, { a: 4, b: 7.64, ease: '匀速', what: '镜头开始绕井轴旋转，越转越快' }, { a: 5.5, b: 6.4, ease: '强缓出', what: '主词从下方赶上来，在人形脚下与镜头同速下坠' }, { a: 7.1, b: 7.64, ease: '缓入', what: '镜头加速超过主词，从字母 O 中穿过' }],
    hud: { bl: (c) => `depth:${Math.round(depth(c.t))}m · v:62m/s`, br: 'FALL' }, look: { hues: ['ice', 'cyan', 'dim'], glow: 0.35, black: 1, curve: '冷静蓝' },
    spec: { layout: '人形在画面中部，高约占画面 55%；主词在下方，宽约占画面 80%；井壁灯环从画面边缘飞过。', body: '人形线稿一具，外轮廓 2.6 像素；主词为实心立体字，厚 0.52 米，侧面有横向刻线。', beat: '终速下每半拍经过一圈灯，灯环每拍增亮一次。', note: '人形只有轮廓与线条，不画五官。' },
    take: '六边形开口', give: '同速下坠的人形轮廓', draw: drop,
  }),
  shot({
    id: 4, ch: 1, from: 7.64, to: 11.32, seed: '3E71D0B4', title: '数据瀑布', anchor: { lines: [6, 7], word: 'DATA' },
    words: [{ text: 'DATA', x: 960, y: 856, size: 300, track: 0.02, align: 'c', color: 'ice', from: 8.7, gap: 0, fade: 0.5, space: true }],
    slot: { lines: [6, 7], x: 960, y: 130, size: 44, align: 'c', max: 1500 },
    phases: [{ a: 7.64, b: 8.2, ease: '缓出', what: '井壁上每一格都亮出一个字符，并开始飞快跳变' }, { a: 8.55, b: 9.45, ease: '强缓出', what: '主词赶上镜头，与人形并行' }, { a: 7.64, b: 11.32, ease: '匀速', what: '亮起的字符成片向下冲刷，比坠落更快；镜头继续旋转' }, { a: 10.75, b: 11.32, ease: '缓入', what: '镜头超过主词；人形先一步坠向井底的光' }],
    hud: { bl: (c) => `cells:${Math.round(depth(c.t) * 10)} · depth:${Math.round(depth(c.t))}m`, br: 'LOAD' }, look: { hues: ['cyan', 'ice', 'dim'], glow: 0.35, black: 1, curve: '冷静蓝' },
    spec: { layout: '与上一镜相同的俯视坠落构图；井底中央逐渐透出星球的光。', body: '井壁每格一个等宽字符，共 63 种；亮起的格子由噪声决定，约占四成。', beat: '灯环每拍增亮；字符每秒跳变 9 次。', note: '字符是自拟的符号表，与歌词无关。' },
    take: '同速下坠的人形轮廓', give: '井底的一点光', draw: drop,
  }),
  shot({
    id: 5, ch: 1, from: 11.32, to: 15.1, seed: '44A8E5C7', title: '冲出井口', anchor: { lines: [8, 10], word: 'WORLD' },
    words: [{ text: 'WORLD', x: 960, y: 600, size: 280, track: 0.03, align: 'c', color: 'ice', from: 11.5, gap: 0, fade: 0.4, space: true }],
    slot: { lines: [8, 10], x: 960, y: 1000, size: 44, align: 'c', max: 1500 },
    phases: [{ a: 11.32, b: 11.8, ease: '硬切', what: '井壁突然消失，镜头悬在一颗巨大的经纬星球上空' }, { a: 11.32, b: 15.1, ease: '强缓出', what: '向星球坠落，高度从 620 米按指数缩短到 3 米，网格一级一级细分' }, { a: 12.5, b: 13.72, ease: '缓入缓出', what: '写在地表的主词迎面放大，镜头对准字母 O 的中心' }, { a: 13.72, b: 14.8, ease: '缓入缓出', what: '离地四十米时拉起机头，由垂直坠落转为贴地飞行' }],
    hud: { bl: 'grid:36x28 · R:1200m', br: 'RUN' }, look: { hues: ['cyan', 'ice', 'violet'], glow: 0.33, black: 1, curve: '冷静蓝' },
    spec: { layout: '星球占满画面下方，地平弧线在画面四周；主词横贯地表，坠落时放大到出画。', body: '星球半径 1200 米；经纬线三级，间距 105、21、4.2 米；主词字高 150 米。', beat: '每拍地表网格增亮一次。', note: '世界是可以计算的，所以先是网格：靠得越近，格子越细，永远到不了底。' },
    take: '井底的一点光', give: '地表的网格线', draw: drop,
  }),
];

