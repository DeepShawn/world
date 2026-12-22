// Page used by the command-line tools: draws any moment at any size, one frame at a time.
import { character } from './character/character';
import { Film, type DrawOptions } from './film';

const canvas = document.querySelector('canvas')!, film = new Film(canvas);
const api = {
  film,
  async open(ids?: string[]): Promise<void> { await document.fonts.ready; await film.prepareAll(ids); },
  shot(t: number, w: number, h: number, ss: number, o: DrawOptions, debug: Record<string, number> = {}): number {
    film.debug = debug; film.stage.resize(w, h, ss); const a = performance.now(); film.draw(t, o);
    const gl = film.stage.r.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); return performance.now() - a;
  },
  jpeg: (q = 0.93): string => canvas.toDataURL('image/jpeg', q),
  async send(url: string): Promise<void> {
    const s = film.stage, gl = s.r.getContext(), px = new Uint8Array(s.w * s.h * 4); gl.readPixels(0, 0, s.w, s.h, gl.RGBA, gl.UNSIGNED_BYTE, px); await fetch(url, { method: 'POST', body: px });
  },
};
declare global { interface Window { MV: typeof api } }
window.MV = api;
(window as unknown as Record<string, unknown>).MVC = character();
