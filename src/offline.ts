// Page used by the command-line tools: draws any moment at any size, one frame at a time.
import { Film, type Options } from './lamp/film';
import { SHOTS } from './lamp/shots';
import { foley } from './lamp/foley';
import { setWords, terminal } from './lamp/terminal';

const canvas = document.querySelector('canvas')!, film = new Film(canvas, SHOTS), gl = film.stage.gl; film.overlay = terminal;
const api = {
  film, words: setWords,
  shot(t: number, w: number, h: number, o: Options = {}): number { film.stage.resize(w, h); const a = performance.now(); film.draw(t, o); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); return performance.now() - a; },
  jpeg: (q = 0.93): string => canvas.toDataURL('image/jpeg', q),
  pixels(): Uint8Array { const s = film.stage, px = new Uint8Array(s.w * s.h * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, s.w, s.h, gl.RGBA, gl.UNSIGNED_BYTE, px); return px; },
  print(): string { const p = this.pixels(); let h = 0x811c9dc5; for (let i = 0; i < p.length; i++) h = Math.imul(h ^ p[i]!, 0x01000193) >>> 0; return h.toString(16); },
  async send(url: string): Promise<void> { await fetch(url, { method: 'POST', body: this.pixels() as Uint8Array<ArrayBuffer> }); },
  /** sounds around the song as interleaved 16-bit stereo */
  async sound(sr: number, url: string): Promise<void> { const [l, r] = foley(sr), o = new Int16Array(l.length * 2), q = (x: number): number => Math.round(Math.max(-1, Math.min(1, x)) * 32767); for (let i = 0; i < l.length; i++) { o[2 * i] = q(l[i]!); o[2 * i + 1] = q(r[i]!); } await fetch(url, { method: 'POST', body: o }); },
  list: () => film.shots.map((s) => ({ id: s.id, from: s.from, to: s.to })),
};
declare global { interface Window { MV: typeof api } }
window.MV = api;
