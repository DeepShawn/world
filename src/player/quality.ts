// How large the picture is, and how finely the spaces in it are worked out, so that it stays fluent on a phone as well as on a big card.
import type { Film } from '../lamp/film';

export type Quality = 'auto' | '720' | '1080' | '1440' | '2160';
export const SIZES: Record<Exclude<Quality, 'auto'>, readonly [number, number, string]> = { '720': [1280, 720, '720P'], '1080': [1920, 1080, '1080P'], '1440': [2560, 1440, '2K'], '2160': [3840, 2160, '4K'] };
export const phone = (): boolean => matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 900;
interface Timer { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number }

export class Tuner {
  quality: Quality = 'auto'; /** pictures a second, as seen */ fps = 0;
  private id = ''; private trust = 1; private last = 0; private slow = 0; private frames = 0; private gpu: Timer | null; private asked: { q: WebGLQuery; id: string; px: number }[] = []; private best = 16.7;
  constructor(private film: Film) { this.gpu = film.stage.gl.getExtension('EXT_disjoint_timer_query_webgl2') as Timer | null; }
  /** Size of the canvas for a box of this many device pixels. */
  size(boxH: number): readonly [number, number] { if (this.quality !== 'auto') { const [w, h] = SIZES[this.quality]; return [w, h]; } const top = phone() ? 900 : 1440, h = Math.max(360, Math.min(top, Math.round(boxH / 18) * 18)); return [Math.round((h * 16) / 9), h]; }
  /** Called before a frame of a running film. Detail only changes where the shot changes, never within one. */
  before(t: number): void {
    const s = this.film.stage, shot = this.film.shotAt(t); if (!shot || shot.id === this.id) return; if (this.frames > 20 && !this.gpu) this.trust *= this.slow / this.frames > 0.2 ? 0.75 : this.slow / this.frames < 0.03 ? 1.12 : 1; this.trust = Math.min(6, Math.max(0.05, this.trust)); this.id = shot.id; this.frames = this.slow = 0;
    if (this.quality !== 'auto') { s.deep = s.h; return; } const c = this.film.cost.get(shot.id), budget = Math.max(this.best, 16) * 0.72; s.deep = c ? Math.round(Math.min(s.h, Math.max(200, Math.sqrt(((budget * this.trust) / c) * 1e6 * (9 / 16) * (shot.mix ? 0.75 : 1)))) / 2) * 2 : s.h;
  }
  draw(f: () => void): void {
    const gl = this.film.stage.gl, s = this.film.stage, g = this.gpu; let q: WebGLQuery | null = null; if (g && this.asked.length < 6 && (q = gl.createQuery())) gl.beginQuery(g.TIME_ELAPSED_EXT, q); f(); if (q) { gl.endQuery(g!.TIME_ELAPSED_EXT); this.asked.push({ q, id: this.id, px: s.deep * s.deep * (16 / 9) }); }
    while (this.asked.length && gl.getQueryParameter(this.asked[0]!.q, gl.QUERY_RESULT_AVAILABLE)) { const a = this.asked.shift()!, bad = gl.getParameter(g!.GPU_DISJOINT_EXT) as boolean, ms = (gl.getQueryParameter(a.q, gl.QUERY_RESULT) as number) / 1e6; gl.deleteQuery(a.q); const c = this.film.cost.get(a.id); if (!bad && c && ms > 0.2) this.trust += 0.03 * (Math.min(6, Math.max(0.05, c / (ms / (a.px * 1e-6)))) - this.trust); }
    const n = performance.now(), d = n - this.last; this.last = n; if (d > 0 && d < 400) { this.fps += (1000 / d - this.fps) * (this.fps ? 0.05 : 1); this.best = Math.min(this.best * 1.0005, Math.max(6, d)); this.frames++; if (d > Math.max(this.best, 16) * 1.45) this.slow++; }
  }
  /** Forget what was measured, as after a pause or another size. */
  again(): void { this.id = ''; this.last = 0; }
}
