// The song's clock. Times are numbers only (no lyric text); they were taken from published
// measurements of the recording and can be shifted or re-measured when the listener's own file is loaded.

export const BPM = 130;
export const BEAT = 60 / BPM;
export const BAR = BEAT * 4;
/** first downbeat, seconds */
export const T0 = 0.298;
/** length of the film, seconds */
export const DURATION = 211.907;

export const bars = (t: number): number => (t - T0) / BAR;
export const at = (bar: number): number => T0 + bar * BAR;
export const beats = (t: number): number => (t - T0) / BEAT;

export interface Section { id: string; name: string; en: string; from: number; to: number }
/** from / to are in bars */
export const SECTIONS: readonly Section[] = [
  { id: 'enter', name: '回车', en: 'Enter', from: -1, to: 8 },
  { id: 'title', name: '片名', en: 'Title', from: 8, to: 16 },
  { id: 'dimension', name: '升维', en: 'Dimension', from: 16, to: 24 },
  { id: 'blind', name: '失明', en: 'Blind', from: 24, to: 32 },
  { id: 'fold', name: '折叠', en: 'Fold', from: 32, to: 40 },
  { id: 'life', name: '生命', en: 'Life', from: 40, to: 48 },
  { id: 'trance', name: '催眠', en: 'Trance', from: 48, to: 56 },
  { id: 'collapse', name: '塌缩', en: 'Collapse', from: 56, to: 68 },
  { id: 'noclip', name: '穿模', en: 'No clip', from: 68, to: 72 },
  { id: 'grave', name: '坟场', en: 'Graveyard', from: 72, to: 80 },
  { id: 'execute', name: '处决', en: 'Execution', from: 80, to: 88 },
  { id: 'ascend', name: '上升', en: 'Ascent', from: 88, to: 96 },
  { id: 'glass', name: '屏幕背面', en: 'Behind the glass', from: 96, to: 104 },
  { id: 'still', name: '定格', en: 'Still', from: 104, to: 111.505 },
  { id: 'token', name: '首字', en: 'First token', from: 111.505, to: 200 },
];

/** Accents inside each section, in bars. */
export const HITS = {
  enter: [-0.03, 0.89, 1.63, 2.02, 2.91, 3.39, 3.99, 5.41, 5.98, 6.89, 7.49],
  dimension: [16.04, 16.87, 17.64, 18.05, 18.86, 19.62, 20.04, 20.87, 21.74, 22.03, 22.86, 23.51],
  blind: [23.97, 24.87, 25.78, 26.85, 27.8, 28.85, 29.79, 30.86],
  fold: [32.04, 32.55, 33.47, 33.99, 34.5, 35.48, 36.05, 37.07, 37.53, 37.99, 38.79, 39.49],
  life: [40.03, 40.85, 41.68, 42.05, 42.86, 43.53, 44.03, 44.87, 45.64, 46.04, 46.87, 47.66],
  trance: [47.98, 48.84, 49.78, 50.81, 51.8, 52.87, 53.73, 54.85],
  collapse: [56.03, 56.54, 57.49, 58.03, 58.49, 59.61, 60.0, 60.76, 61.25, 61.77, 62.23, 62.77, 63.53, 64.05, 64.55, 65.73, 66.0, 66.49, 67.61],
  noclip: [67.99, 69.76, 71.05],
  execute: [80.01, 80.52, 81.02, 81.51, 82.02, 82.53, 83.02, 83.52, 84.03, 84.52, 85.02, 85.52, 86.05, 86.25, 86.47, 86.74, 86.97, 87.23, 87.51],
  ascend: [88.03, 88.54, 89.54, 89.99, 90.49, 91.53, 92.03, 93.06, 93.54, 93.99, 94.75],
  glass: [96.1, 96.6, 97.61, 97.98, 98.48, 99.7, 100.1, 101.62, 101.97, 102.84, 103.22, 103.62],
} as const;

/** A branch opens each time the song says "if"… */
export const OPEN = [29.903, 33.622, 37.303, 40.962, 59.442, 60.383, 66.843, 74.203, 77.922, 81.582, 85.302, 103.743, 104.683, 118.543, 119.463, 162.822, 163.762, 170.203] as const;
/** …and one closes each time it says "execution". The last closing is the last word of the song. */
export const CLOSE = [69.582, 148.002, 148.942, 149.882, 150.782, 151.722, 152.662, 153.562, 154.482, 155.423, 156.343, 157.262, 158.183, 161.863, 165.602, 169.282, 172.982, 206.162] as const;
/** The only cut in the film. */
export const CUT = CLOSE[CLOSE.length - 1]!;

/** Lamps in the corner: which are lit at time t, and when each last changed. */
export function branches(t: number): { slot: number; born: number; dies: number }[] {
  const slots: number[] = [], all: { slot: number; born: number; dies: number }[] = [];
  const ev = [...OPEN.map((x) => ({ x, o: true })), ...CLOSE.map((x) => ({ x, o: false }))].sort((a, b) => a.x - b.x);
  const live: number[] = [];
  for (const e of ev) {
    if (e.o) { let s = 0; while (slots.includes(s)) s++; slots.push(s); all.push({ slot: s, born: e.x, dies: Infinity }); live.push(all.length - 1); }
    else { const i = live.pop()!; all[i]!.dies = e.x; slots.splice(slots.indexOf(all[i]!.slot), 1); }
  }
  return all.filter((b) => b.born <= t && t < b.dies + 0.6);
}

/** Film clock: the whole song is one blink, slowed down 500 times. */
export const latencyMs = (t: number): number => Math.min(t, CUT) * 2;

/** Index of the latest hit at or before `bar`, and seconds since it. */
export function lastHit(list: readonly number[], bar: number): { i: number; since: number } {
  let i = -1;
  while (i + 1 < list.length && list[i + 1]! <= bar) i++;
  return { i, since: i < 0 ? 1e3 : (bar - list[i]!) * BAR };
}
/** 1 on the beat, falling to 0 before the next one. */
export const pulse = (t: number, k = 5): number => { const b = beats(t); return b < -0.2 ? 0 : Math.exp(-k * (b - Math.floor(b))); };
export const sectionAt = (t: number): Section => SECTIONS.find((s) => bars(t) < s.to) ?? SECTIONS[SECTIONS.length - 1]!;
