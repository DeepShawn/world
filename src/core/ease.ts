import { clamp } from './math';
/** Named easings, so that the written specification and the code use the same words. */
export const EASE = {
  '匀速': (x: number): number => x,
  '缓出': (x: number): number => 1 - (1 - x) ** 3,
  '强缓出': (x: number): number => (x >= 1 ? 1 : 1 - 2 ** (-10 * x) * (1 - x * 0.02)),
  '缓入': (x: number): number => x ** 3,
  '强缓入': (x: number): number => (x <= 0 ? 0 : x >= 1 ? 1 : 2 ** (10 * x - 10)),
  '缓入缓出': (x: number): number => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2),
  '回弹缓出': (x: number): number => 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2,
  '分步跳变': (x: number): number => Math.min(1, Math.floor(x * 6 + 1e-6) / 5),
  '硬切': (x: number): number => (x > 0 ? 1 : 0),
} as const;
export type Ease = keyof typeof EASE;
export const prog = (t: number, a: number, b: number, e: Ease = '缓出'): number => EASE[e](clamp((t - a) / Math.max(1e-6, b - a)));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export { clamp };
