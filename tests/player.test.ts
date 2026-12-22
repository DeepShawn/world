import { describe, expect, it } from 'vitest';
import { LINES } from '../src/core/cues';
import { beat, FRAMES, HEAD, SONG, TAIL } from '../src/core/song';
import { LOG } from '../src/lamp/log';
import { SHOTS } from '../src/lamp/shots';
import { HOP, onsets, reference, slide } from '../src/player/align';
import { CHAPTERS } from '../src/player/text';
import { chinese, fit, now, read, shift } from '../src/player/words';

const stamp = (s: number, sep = '.'): string => `${String(Math.floor(s / 60)).padStart(2, '0')}:${(s % 60).toFixed(sep === '.' ? 2 : 3).padStart(sep === '.' ? 5 : 6, '0').replace('.', sep)}`, sung = LINES.map((_, i) => `line ${i + 1}`);

describe('time', () => {
  it('has as many frames as the opening, the song and the ending need', () => { expect(FRAMES).toBe(Math.round((HEAD + SONG + TAIL) * 60)); expect(beat(1) - beat(0)).toBeCloseTo(60 / 130, 9); });
  it('has 92 lines in order, every word inside its line', () => { expect(LINES.length).toBe(92); LINES.forEach((l, i) => { expect(l[1]!).toBeGreaterThan(l[0]!); if (i) expect(l[0]!).toBeGreaterThanOrEqual(LINES[i - 1]![0]!); const w = l.slice(2); w.forEach((x, k) => { expect(x).toBeGreaterThanOrEqual(l[0]! - 1e-6); expect(x).toBeLessThan(l[1]!); if (k) expect(x).toBeGreaterThanOrEqual(w[k - 1]!); }); }); });
  it('shows something at every moment, and every shot has its own name', () => { const s = [...SHOTS].sort((a, b) => a.from - b.from); expect(new Set(s.map((x) => x.id)).size).toBe(s.length); for (let t = -HEAD; t < SONG + TAIL; t += 1 / 60) expect(s.some((x) => x.from <= t + 1e-6 && t + 1e-6 < x.to), `nothing at ${t.toFixed(3)}`).toBe(true); for (const x of s) expect(x.to - x.from, x.id).toBeGreaterThan(x.mix ?? 0); });
  it('writes in the corner in order, and finishes each remark before the next', () => { LOG.forEach((l, i) => { const e = l[0] + l[1].length / l[2]; if (LOG[i + 1]) expect(e, l[1]).toBeLessThanOrEqual(LOG[i + 1]![0] + 0.02); expect(chinese(l[3]) || !/[a-z]{4}/.test(l[1]) || l[1].startsWith('$') || l[1].startsWith('r =')).toBe(true); }); });
  it('has chapters in order', () => { CHAPTERS.forEach((c, i) => { if (i) expect(c[0]).toBeGreaterThan(CHAPTERS[i - 1]![0]); }); expect(CHAPTERS[0]![0]).toBe(-HEAD); });
});

describe('finding the start of the song', () => {
  const r = reference();
  it('knows the recording as long as it is', () => expect(r.length * HOP).toBeCloseTo(SONG, 0));
  for (const s of [0, 1.37, -0.84, 9.5]) it(`finds a shift of ${s} s`, () => { const k = Math.round(s / HOP), f = Float32Array.from({ length: r.length + k }, (_, i) => (r[i - k] ?? 0) + 0.02 * Math.sin(i * 12.9)), m = slide(f, r); expect(m.offset).toBeCloseTo(s, 2); expect(m.like).toBeGreaterThan(0.9); });
  it('does not take another song for this one', () => { let q = 7; const f = Float32Array.from({ length: r.length }, () => { q = (q * 16807) % 2147483647; return q / 2147483647 > 0.9 ? 1 : 0; }); expect(slide(f, r).like).toBeLessThan(0.2); });
  it('measures the same at another loudness and sample rate', () => { const make = (sr: number, g: number): Float32Array => Float32Array.from({ length: sr * 4 }, (_, i) => { const t = i / sr, u = t % 0.5; return g * Math.exp(-u * 30) * Math.sin(t * 2 * Math.PI * 220); }), a = onsets(make(44100, 0.8), 44100), b = onsets(make(48000, 0.1), 48000); expect(slide(b, a, 2).like).toBeGreaterThan(0.95); });
});

describe('reading lyrics', () => {
  const zh = LINES.map((_, i) => `第${i + 1}句`);
  it('LRC in two languages, late by 2.4 s', () => { const s = '\ufeff[ti:x]\n' + LINES.map((l, i) => `[${stamp(l[0]! + 2.4)}]${sung[i]}\n[${stamp(l[0]! + 2.4)}]${zh[i]}`).join('\n'), c = read(s); expect(c.length).toBe(92); expect(c[3]!.text).toBe('line 4'); expect(c[3]!.more).toBe('第4句'); expect(shift(c)).toBeCloseTo(2.4, 1); expect(fit(c)[91]).toBe('line 92'); });
  it('SRT with the translation first', () => { const s = LINES.map((l, i) => `${i + 1}\n${'00:' + stamp(l[0]!, ',')} --> ${'00:' + stamp(l[1]!, ',')}\n${zh[i]}\n${sung[i]}`).join('\n\n'), c = read(s); expect(c.length).toBe(92); expect(c[0]!.text).toBe('line 1'); expect(c[0]!.more).toBe('第1句'); expect(now(c, LINES[40]![0]! + 0.1)?.text).toBe('line 41'); expect(Math.abs(shift(c))).toBeLessThan(0.03); });
  it('JSON in milliseconds', () => { const c = read(JSON.stringify({ lines: LINES.map((l, i) => ({ start_ms: l[0]! * 1000, end_ms: l[1]! * 1000, text: sung[i], zh: zh[i] })) })); expect(c.length).toBe(92); expect(c[9]!.from).toBeCloseTo(LINES[9]![0]!, 3); expect(c[9]!.more).toBe('第10句'); });
  it('puts a file with fewer lines where they belong', () => { const c = read(LINES.filter((_, i) => i % 2 === 0).map((l) => `[${stamp(l[0]!)}]at ${l[0]}`).join('\n')), f = fit(c); expect(f[0]).toBe('at 0.12'); expect(f[90]).toContain('at '); expect(f.filter(Boolean).length).toBeLessThanOrEqual(46); });
  it('says so when there is nothing timed', () => expect(() => read('just words\nand more')).toThrow());
});
