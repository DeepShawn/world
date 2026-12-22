// Page used by the command-line tools: draws any moment at any size, one frame at a time.
import { type DrawOptions, Film } from './film';
import { rgb } from './gfx/palette';
import { SHOTS } from './shots';
import { alive, P, run } from './figure/poses';
import type { Pose } from './figure/rig';
import type { View } from './figure/figure';

const canvas = document.querySelector('canvas')!, film = new Film(canvas, SHOTS, rgb), gl = film.stage.gl;
const api = {
  film, async open(): Promise<void> { /* nothing to load: fonts and shapes are part of the program */ },
  shot(t: number, w: number, h: number, o: DrawOptions = {}): number { film.stage.resize(w, h); const a = performance.now(); film.draw(t, o); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); return performance.now() - a; },
  jpeg: (q = 0.93): string => canvas.toDataURL('image/jpeg', q),
  /** The finished picture as bytes, and a fingerprint of it. */
  pixels(): Uint8Array { const s = film.stage, px = new Uint8Array(s.w * s.h * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, s.w, s.h, gl.RGBA, gl.UNSIGNED_BYTE, px); return px; },
  print(): string { const p = this.pixels(); let h = 0x811c9dc5; for (let i = 0; i < p.length; i++) h = Math.imul(h ^ p[i]!, 0x01000193) >>> 0; return h.toString(16); },
  async send(url: string): Promise<void> { await fetch(url, { method: 'POST', body: this.pixels() as Uint8Array<ArrayBuffer> }); },
  /** Contact sheet of attitudes, for choosing them. */
  poses(items: { p: keyof typeof P; d?: Partial<Pose>; v?: Partial<View>; t?: number }[], cols: number, w: number, h: number): void { const s = film.stage; s.resize(w, h); s.frame(() => { const g = s.g, n = Math.ceil(items.length / cols), cw = 1920 / cols, ch = 1080 / n; g.field('c=vec4(DEEP,1.);'); items.forEach((it, i) => { const x = cw * ((i % cols) + 0.5), y = ch * (Math.floor(i / cols) + 0.5), q = { ...P[it.p], ...Object.fromEntries(Object.entries(it.d ?? {}).map(([k, v]) => [k, v && typeof v === 'object' && !Array.isArray(v) ? { ...(P[it.p] as unknown as Record<string, object>)[k], ...v } : v])) } as Pose; g.flush(); const f = s.figure.draw('pose' + i, (t) => alive(q, t, 1), it.t ?? 10, { x, y, size: ch * 0.98, wide: cw / ch, ...it.v }, g.px); s.bind(); g.figure(f, { inner: 0.45 }); g.text(it.p + ' ' + i, x - cw / 2 + 12, y - ch / 2 + 26, { size: 18, face: 'm4', align: 'l', color: 'dim', track: 0 }); g.box(x, y, cw, ch, 'dim', 0.4, { stroke: 1 }); }); }, { glow: 0.2, grain: 0, scan: 0, trail: 0 }, 1); },
  /** Contact sheet of a run, to check its stride. */
  cycle(n: number, w: number, h: number, v: Partial<View>, d?: Partial<Pose>[]): void { const s = film.stage; s.resize(w, h); s.frame(() => { const g = s.g, cw = 1920 / n; g.field('c=vec4(DEEP,1.);'); for (let i = 0; i < n; i++) { g.flush(); const f = s.figure.draw('run' + i, () => d ? { ...run(0.05 + 0.4 * (i % 2)), ...d[i] } : run(i / n), 1, { x: cw * (i + 0.5), y: 540, size: d ? 330 : 1000, wide: d ? 0.97 : cw / 1000, ...v }, g.px); s.bind(); g.figure(f, { inner: 0.45 }); } }, { glow: 0.2, grain: 0, scan: 0, trail: 0 }, 1); },
  list: () => film.shots.map((s) => ({ id: s.id, ch: s.ch, from: s.from, to: s.to, phases: s.phases.map((p) => [p.a, p.b]) })),
};
declare global { interface Window { MV: typeof api } }
window.MV = api;
