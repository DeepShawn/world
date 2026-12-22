// The film runs on the sound card's clock: whatever is heard decides which picture is shown.
import { HEAD, SONG, TAIL } from '../core/song';
import { foley } from '../lamp/foley';

export const START = -HEAD, END = SONG + TAIL;
/** The song and the few sounds around it, placed on a timeline that starts at `from`. Used for listening and for export alike. */
export interface Sound { song: AudioBuffer | null; /** second of the file at which the song begins */ offset: number; around: { at: number; buf: AudioBuffer }[] }
export function schedule(ctx: BaseAudioContext, out: AudioNode, s: Sound, from: number, when: number): AudioBufferSourceNode[] {
  const list: AudioBufferSourceNode[] = [], put = (buf: AudioBuffer, at: number, first: number): void => {
    // `at`: second of the film at which sample `first` (seconds) is heard
    const late = from - at, inside = first + Math.max(0, late), wait = Math.max(0, -late); if (inside >= buf.duration) return;
    const n = ctx.createBufferSource(); n.buffer = buf; n.connect(out); n.start(when + wait, inside); list.push(n);
  };
  if (s.song) put(s.song, Math.max(0, -s.offset), Math.max(0, s.offset));
  for (const a of s.around) put(a.buf, a.at, 0);
  return list;
}
export function around(ctx: BaseAudioContext): Sound['around'] {
  const parts: readonly (readonly [number, number])[] = [[START, 1.5], [SONG - 1, END]];
  return parts.map(([a, b]) => { const [l, r] = foley(ctx.sampleRate, a, b), buf = ctx.createBuffer(2, l.length, ctx.sampleRate); buf.copyToChannel(l as Float32Array<ArrayBuffer>, 0); buf.copyToChannel(r as Float32Array<ArrayBuffer>, 1); return { at: a, buf }; });
}

export class Clock {
  readonly sound: Sound = { song: null, offset: 0, around: [] }; playing = false; ended = false;
  private ctx: AudioContext | null = null; private gain: GainNode | null = null; private nodes: AudioBufferSourceNode[] = [];
  /** film second `base` is heard at context second `at` */
  private base = START; private at = 0; private seen = 0; private seenAt = 0; private vol = 1;
  /** Must first be called from a click or a tap, as browsers ask for one before there is sound. */
  async open(): Promise<AudioContext> { if (!this.ctx) { const c = (this.ctx = new AudioContext({ latencyHint: 'playback' })); this.gain = c.createGain(); this.gain.gain.value = this.vol; this.gain.connect(c.destination); this.sound.around = around(c); } if (this.ctx.state !== 'running') await this.ctx.resume(); return this.ctx; }
  async decode(file: ArrayBuffer): Promise<AudioBuffer> { const c = this.ctx ?? new OfflineAudioContext(2, 48000, 48000); return c.decodeAudioData(file.slice(0)); }
  /** what is being heard right now, in context seconds, without the small steps in which some devices report it */
  private heard(): number {
    const c = this.ctx!, p = performance.now(), s = typeof c.getOutputTimestamp === 'function' ? c.getOutputTimestamp() : null, raw = s?.performanceTime ? s.contextTime! + (p - s.performanceTime) / 1000 : c.currentTime - (c.outputLatency || c.baseLatency || 0), guess = this.seen + (p - this.seenAt) / 1000, e = raw - guess;
    this.seen = Math.abs(e) > 0.06 ? raw : guess + e * 0.06; this.seenAt = p; return this.seen;
  }
  get time(): number { if (!this.playing) return this.base; const t = this.base + this.heard() - this.at; return Math.min(END, Math.max(this.base - 0.0001, t)); }
  private stopAll(): void { for (const n of this.nodes) { try { n.stop(); } catch { /* not begun yet */ } n.disconnect(); } this.nodes = []; }
  async play(): Promise<void> { if (this.playing) return; const c = await this.open(); if (this.base >= END - 0.02) this.base = START; this.ended = false; this.at = c.currentTime + 0.06; this.seen = 0; this.seenAt = 0; this.nodes = schedule(c, this.gain!, this.sound, this.base, this.at); this.playing = true; }
  pause(): void { if (!this.playing) return; this.base = this.time; this.playing = false; this.stopAll(); }
  async seek(t: number): Promise<void> { const was = this.playing; if (was) { this.playing = false; this.stopAll(); } this.base = Math.min(END, Math.max(START, t)); this.ended = false; if (was) await this.play(); }
  /** After another file or another offset: the same moment again, with the new sound. */
  async refresh(): Promise<void> { if (this.playing) await this.seek(this.time); }
  finish(): void { this.pause(); this.base = END; this.ended = true; }
  get volume(): number { return this.vol; }
  set volume(v: number) { this.vol = v; if (this.gain && this.ctx) this.gain.gain.setTargetAtTime(v, this.ctx.currentTime, 0.02); }
}
