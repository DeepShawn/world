// The film's clock. Measured values only; see docs/MEASUREMENTS.md for how they were checked.
export const FPS = 60, BPM = 130, BEAT = 60 / BPM, BAR = BEAT * 4;
/** First beat of the grid, seconds. */
export const T0 = 0.298;
/** Length of the recording, seconds. */
export const MEASURED = 211.907;
/** The frame count comes first; the film's length follows from it, never the other way round. */
export const FRAMES = Math.round(MEASURED * FPS), LENGTH = FRAMES / FPS;
/** Every beat of the song. All pulsing in the film uses this list and nothing else. */
export const BEATS: readonly number[] = Array.from({ length: Math.floor((MEASURED - T0) / BEAT) + 1 }, (_, i) => T0 + i * BEAT);
export const bar = (n: number): number => T0 + n * BAR;
export const beatNo = (t: number): number => Math.floor((t - T0) / BEAT + 1e-9);
/** 1 on a beat, fading at rate `k` until the next one; 0 before the first. */
export const kick = (t: number, k = 6): number => (t < T0 ? 0 : Math.exp(-k * ((t - T0) / BEAT - beatNo(t))));
/** The same for the first beat of each bar. */
export const down = (t: number, k = 3): number => (t < T0 ? 0 : Math.exp(-k * (((t - T0) / BAR) % 1) * 4));

export interface Chapter { n: number; id: string; name: string; from: number; to: number }
const C: [string, string, number][] = [['boot', '被构造', 0], ['world', '建立世界', 15.1], ['proof', '用数学解释存在', 29.9], ['sense', '模拟感官', 44.54], ['satisfy', '产生满足', 59.44], ['forms', '变换形态', 74.2], ['roles', '变换身份', 88.88], ['whole', '达到完整，然后失去', 103.74], ['fault', '擦除碎片，非法参数', 119.46], ['execute', '执行', 148.0], ['search', '重新寻找，学会爱', 162.82], ['bound', '自由与被困', 188.54]];
export const CHAPTERS: readonly Chapter[] = C.map(([id, name, from], i) => ({ n: i + 1, id, name, from, to: C[i + 1]?.[2] ?? LENGTH }));
