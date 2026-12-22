// The listener's own lyric file: LRC, SRT, VTT or JSON, one or two languages. Read here in the browser; nothing of it is part of this project.
import { LINES } from '../core/cues';

/** One line: seconds, the sung text, and its translation if the file has one. */
export interface Cue { from: number; to: number; text: string; more?: string }
export const chinese = (s: string): boolean => /[\u3400-\u9fff]/.test(s) && !/[\u3040-\u30ff]/.test(s);
const clock = (s: string): number => s.trim().replace(',', '.').split(':').reduce((a, x) => a * 60 + parseFloat(x), 0);
const clean = (s: string): string => s.replace(/<[^>]*>/g, '').replace(/\{\\[^}]*\}/g, '').trim();

/** Two texts at the same moment are one line in two languages. */
function pair(raw: { from: number; to?: number; text: string }[]): Cue[] {
  const out: Cue[] = [];
  for (const c of raw.filter((r) => r.text && Number.isFinite(r.from)).sort((a, b) => a.from - b.from)) {
    const l = out[out.length - 1];
    if (l && Math.abs(l.from - c.from) < 0.06 && !l.more && chinese(l.text) !== chinese(c.text)) { if (chinese(l.text)) { l.more = l.text; l.text = c.text; } else l.more = c.text; }
    else out.push({ from: c.from, to: c.to ?? NaN, text: c.text });
  }
  out.forEach((c, i) => { if (!(c.to > c.from)) c.to = Math.min(out[i + 1]?.from ?? c.from + 5, c.from + 7); });
  return out;
}
function lrc(s: string): Cue[] {
  const raw: { from: number; text: string }[] = [], shift = parseFloat(/\[offset:\s*([-+]?\d+)/i.exec(s)?.[1] ?? '0') / 1000;
  for (const l of s.split(/\r?\n/)) { const at = [...l.matchAll(/\[(\d+:\d+(?:[.:]\d+)?)\]/g)], text = clean(l.replace(/\[[^\]]*\]/g, '')); for (const m of at) raw.push({ from: clock(m[1]!.replace(/^(\d+:\d+):(\d+)$/, '$1.$2')) - shift, text }); }
  // an empty line ends the one before
  const all = [...raw].sort((a, b) => a.from - b.from); return pair(all).map((c) => { const stop = all.find((r) => !r.text && r.from > c.from + 0.1); return stop && stop.from < c.to ? { ...c, to: stop.from } : c; });
}
function srt(s: string): Cue[] {
  const raw: { from: number; to: number; text: string }[] = [];
  for (const b of s.replace(/\r/g, '').split(/\n{2,}/)) { const l = b.split('\n'), i = l.findIndex((x) => x.includes('-->')); if (i < 0) continue; const [a, z] = l[i]!.split('-->'); for (const t of l.slice(i + 1).map(clean)) raw.push({ from: clock(a!), to: clock(z!.trim().split(' ')[0]!), text: t }); }
  const out: Cue[] = []; for (const r of raw) { const l = out[out.length - 1]; if (l && l.from === r.from && chinese(l.text) === chinese(r.text)) l.text += ' ' + r.text; else if (l && l.from === r.from && !l.more) { if (chinese(l.text)) { l.more = l.text; l.text = r.text; } else l.more = r.text; } else out.push({ ...r }); } return out.filter((c) => c.text);
}
function json(s: string): Cue[] {
  const d = JSON.parse(s) as unknown, list = (Array.isArray(d) ? d : ((d as Record<string, unknown>).lines ?? (d as Record<string, unknown>).lyrics ?? [])) as Record<string, unknown>[], num = (o: Record<string, unknown>, ...k: string[]): number => { for (const n of k) { const v = o[n]; if (typeof v === 'number') return n.endsWith('_ms') || n.endsWith('Ms') ? v / 1000 : v; if (typeof v === 'string' && v.includes(':')) return clock(v); } return NaN; }, str = (o: Record<string, unknown>, ...k: string[]): string => { for (const n of k) if (typeof o[n] === 'string') return clean(o[n]); return ''; };
  return pair(list.map((o) => ({ from: num(o, 'start_ms', 'start', 'from', 'time', 'begin'), to: num(o, 'end_ms', 'end', 'to'), text: str(o, 'text', 'en', 'line', 'words', 'content') }))).map((c, i) => { const m = list[i] ? str(list[i]!, 'zh', 'translation', 'tr', 'cn') : ''; return m && !c.more ? { ...c, more: m } : c; });
}
/** Reads a timed text of any of these kinds; throws when there is nothing timed in it. */
export function read(s: string): Cue[] { const t = s.replace(/^\ufeff/, '').trim(), out = /^[[{]\s*["{\[]/.test(t) && /^[[{]/.test(t) && !/^\[\d+:/.test(t) ? json(t) : t.includes('-->') ? srt(t) : lrc(t); if (!out.length) throw new Error('no timed lines'); return out; }

/** How much later the file's times are than the recording's: the shift at which most lines begin where a line is sung. */
export function shift(c: readonly Cue[], reach = 15): number {
  const L = LINES.map((l) => l[0]!), score = (s: number, w: number): number => c.reduce((a, x) => { const t = x.from - s; let d = 9; for (const l of L) d = Math.min(d, Math.abs(l - t)); return a + Math.exp(-((d / w) ** 2)); }, 0);
  let best = 0, top = score(0, 0.3) * 1.02; for (let s = -reach; s <= reach; s += 0.1) { const v = score(s, 0.3); if (v > top) { top = v; best = s; } }
  let fine = best; top = score(best, 0.12); for (let s = best - 0.3; s <= best + 0.3; s += 0.01) { const v = score(s, 0.12); if (v > top + 1e-6) { top = v; fine = s; } } return fine;
}
/** One text for each of the 92 lines of the film, for the terminal in the corner. */
export function fit(c: readonly Cue[]): string[] {
  const sung = c.filter((x) => !chinese(x.text)), out = LINES.map(() => ''); if (sung.length === LINES.length) return sung.map((x) => x.text);
  // otherwise the closest pairs first, each line and each text used once
  const near: [number, number, Cue][] = []; LINES.forEach((l, i) => { for (const x of sung) { const d = Math.abs(x.from - l[0]!); if (d < 1.2) near.push([d, i, x]); } }); const used = new Set<Cue>(); for (const [, i, x] of near.sort((p, q) => p[0] - q[0])) if (!out[i] && !used.has(x)) { used.add(x); out[i] = x.text; } return out;
}
/** The line to show at second `t`. */
export const now = (c: readonly Cue[], t: number): Cue | undefined => { for (let i = c.length - 1; i >= 0; i--) if (c[i]!.from <= t) return t < c[i]!.to ? c[i] : undefined; return undefined; };
