// The small terminal in the corner: the only writing in the film. It prints the sung line as it is sung, from the listener's own file, and what the lamp's program reports in between.
import type { Stage } from '../gfx/stage';
import { layout } from '../type/font';
import { LINES } from '../core/cues';
import { clamp } from '../core/math';
import { inkAt, LOG, TITLE } from './log';
import { SONG, TAIL } from '../core/song';

let words: readonly string[] = [];
export const setWords = (l: readonly string[]): void => { words = l; };
interface Row { at: number; end: number; text: string; /** second at which each character appears */ when: number[]; kind: 'in' | 'out' }
let rows: Row[] | null = null, from: readonly string[] | null = null;
const face = 'm4' as const, plain = (s: string): string => s.replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[—–]/g, '-').replace(/…/g, '...');
function build(): Row[] {
  const out: Row[] = LOG.map(([at, text, speed]) => ({ at, end: at + text.length / (speed ?? 60), text: text.replace(/^\$ /, ''), when: Array.from(text.replace(/^\$ /, ''), (_, i) => at + i / (speed ?? 60)), kind: text.startsWith('$ ') ? 'in' : 'out' }));
  words.forEach((w, i) => { const l = LINES[i]; if (!l || !w) return; const text = plain(w), parts = text.split(' '), st = l.slice(2), when: number[] = []; parts.forEach((p, k) => { const a = st[k] ?? l[0]! + ((l[1]! - l[0]!) * k) / parts.length, b = st[k + 1] ?? l[1]!; for (let j = 0; j <= p.length; j++) when.push(a - 0.03 + Math.min(j * 0.028, (Math.max(0.05, b - a) * j) / (p.length + 1))); }); out.push({ at: l[0]! - 0.05, end: l[1]!, text, when: when.slice(0, text.length), kind: 'in' }); });
  return out.sort((a, b) => a.at - b.at);
}
const SIZE = 21, STEP = 31, X = 62, Y = 1010, SHOW = 5;
/** Text colours follow the light: warm while the lamp is on, cold when it is out. */
export let tone: (t: number) => { c: readonly [number, number, number]; a: number } = (t) => ({ c: inkAt(t), a: 1 - clamp((t - SONG - TAIL + 1.7) / 1.2) });
export const setTone = (f: typeof tone): void => { tone = f; };
export function terminal(s: Stage, t: number): void {
  if (from !== words) { rows = build(); from = words; } const g = s.g, R = rows!, on = R.filter((r) => r.at <= t), last = on[on.length - 1], { c, a } = tone(t); if (!last || a <= 0.002) return;
  const n0 = clamp((t - TITLE.from) / 1.6), k0 = n0 * n0 * (3 - 2 * n0) * a; if (k0 > 0.002) { g.halo(1700, 930, 330, [0, 0, 0], 0.26 * k0, 2.2); g.text(TITLE.zh, 1858, 944, { size: 76, face: 'h4', color: c, a: 0.96 * k0, track: 0.16, align: 'r' }); g.text(TITLE.en, 1850, 990, { size: 17, face: 's3', color: c, a: 0.80 * k0, track: 0.34, align: 'r' }); }
  const push = clamp((t - last.at) / 0.12), rise = (1 - push * push * (3 - 2 * push)) * STEP, list = on.slice(-SHOW - 1);
  g.halo(X + 170, Y - 50, 500, [0, 0, 0], 0.46 * a, 2.0);
  list.forEach((r, i) => { const back = list.length - 1 - i, fade = [1, 0.74, 0.52, 0.34, 0.20, 0.08][back + 0]! * (back === SHOW ? 1 - push : 1), y = Y - back * STEP + rise, n = r.when.filter((w) => w <= t).length, typed = r.text.slice(0, n), k = a * fade * (r.kind === 'in' ? 1.0 : 0.76), x = X + (r.kind === 'in' ? 26 : 26); if (r.kind === 'in') g.text('>', X, y, { size: SIZE, face, color: c, a: k * 0.6, track: 0, align: 'l' }); if (typed.trim()) g.text(typed, x, y, { size: SIZE, face, color: c, a: k, track: 0.01, align: 'l' });
    if (back === 0) { const w = typed ? layout(typed + '|', { size: SIZE, face, track: 0.01, align: 'l' }).width - layout('|', { size: SIZE, face, track: 0.01, align: 'l' }).width * 0.4 : 0, busy = t < r.end + 0.2, blink = busy || Math.floor((t - r.end) * 1.9) % 2 === 0; if (blink) g.box(x + w + 7, y - SIZE * 0.34, SIZE * 0.5, SIZE * 0.98, c, k * 0.85); } });
}
