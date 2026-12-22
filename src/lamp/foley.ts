// The few sounds before and after the song: a room at night, steps, a door, a switch. Computed, not recorded; nothing of this lies over the music.
import { HEAD, SONG, TAIL } from '../core/song';
type Buf = Float32Array;
function noise(seed: number): () => number { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return (s / 2147483648) - 1; }; }
/** two-pole band-pass */
class Band { private a = 0; private b = 0; constructor(private f: number, private q: number, private sr: number) {} set(f: number): void { this.f = f; } run(x: number): number { const w = 2 * Math.sin((Math.PI * Math.min(this.f, this.sr * 0.2)) / this.sr); this.a += w * this.b; const h = x - this.a - this.b / this.q; this.b += w * h; return this.b; } }
class Low { private y = 0; constructor(private k: number) {} run(x: number): number { return (this.y += this.k * (x - this.y)); } }
/** Stereo sound for the whole film with silence where the song plays. */
export function foley(sr: number): [Buf, Buf] {
  const N = Math.round((HEAD + SONG + TAIL) * sr), L = new Float32Array(N), R = new Float32Array(N), at = (t: number): number => Math.round((t + HEAD) * sr);
  const put = (t: number, len: number, pan: number, f: (x: number, i: number) => number): void => { const a = at(t), n = Math.round(len * sr), l = Math.cos((pan + 1) * Math.PI / 4), r = Math.sin((pan + 1) * Math.PI / 4); for (let i = 0; i < n; i++) { const k = a + i; if (k < 0 || k >= N) continue; const v = f(i / sr, i); L[k]! += v * l; R[k]! += v * r; } };
  const env = (t: number, a: number, b: number, fi: number, fo: number): number => Math.max(0, Math.min(1, (t - a) / fi, (b - t) / fo));
  const room = (a: number, b: number, gain: number, fi: number, fo: number, seed: number): void => { for (const [buf, s] of [[L, seed], [R, seed + 77]] as const) { const r = noise(s), p = new Low(0.004), q = new Low(0.02), i0 = Math.max(0, at(a)), i1 = Math.min(N, at(b)); for (let i = i0; i < i1; i++) { const t = i / sr - HEAD, x = r(); buf[i]! += (p.run(x) * 5 + q.run(x) * 0.5) * gain * env(t, a, b, fi, fo); } } };
  const step = (t: number, g: number, pan: number, far: number): void => { const r = noise(Math.round(t * 977) + 5), b1 = new Band(92 + 18 * Math.sin(t * 9), 3, sr), b2 = new Band(410, 2.2, sr), lp = new Low(far > 0.5 ? 0.03 : 0.25); put(t, 0.22, pan, (x) => { const e = Math.exp(-x * 34), h = Math.exp(-Math.max(0, x - 0.055) * 46) * (x > 0.055 ? 0.5 : 0), n = r(); return lp.run((b1.run(n) * 1.6 + b2.run(n) * 0.55) * (e + h)) * g * (far > 0.5 ? 1.15 : 1); }); };
  /** a hard little sound; `g` is its loudest sample */
  const tick = (t: number, g: number, pan: number, f = 2600): void => { const r = noise(Math.round(t * 3331) + 9), b = new Band(f, 7, sr), c = new Band(f * 0.37, 5, sr), v = Float32Array.from({ length: Math.round(0.09 * sr) }, (_, i) => { const x = i / sr, n = r() * (x < 0.0025 ? 1 : 0); return (b.run(n) * 1.3 + c.run(n)) * Math.exp(-x * 60); }), top = v.reduce((m, x) => Math.max(m, Math.abs(x)), 1e-6); put(t, 0.09, pan, (_, i) => ((v[i] ?? 0) * g) / top); };
  const creak = (a: number, b: number, g: number, pan: number, f0: number, f1: number): void => { const r = noise(4242), q = [new Band(f0, 16, sr), new Band(f0 * 2.31, 14, sr), new Band(f0 * 3.77, 12, sr)]; let ph = 0; put(a, b - a, pan, (x) => { const u = x / (b - a), rate = 26 + 34 * Math.sin(u * Math.PI) + 7 * Math.sin(x * 11); ph += rate / sr; let n = r() * 0.05; if (ph >= 1) { ph -= 1; n += 1.4 + 0.5 * r(); } const f = f0 + (f1 - f0) * u + 14 * Math.sin(x * 7.3); q[0]!.set(f); q[1]!.set(f * 2.31); q[2]!.set(f * 3.77); return (q[0]!.run(n) + 0.5 * q[1]!.run(n) + 0.3 * q[2]!.run(n)) * g * Math.sin(Math.PI * Math.min(1, u * 1.02)) ** 0.7; }); };
  // before
  room(-HEAD, 0.6, 0.05, 2.5, 0.55, 11); for (const [t, g] of [[-11.35, 0.35], [-10.85, 0.45], [-10.35, 0.55]] as const) step(t, g, 0.35, 1);
  for (let i = 0; i < 14; i++) tick(-15.2 + i, 0.03 + 0.006 * (i % 2), 0.5, i % 2 ? 3100 : 2700);
  tick(-8.72, 0.16, 0.4, 1500); tick(-8.62, 0.22, 0.4, 900); creak(-8.55, -7.25, 0.055, 0.35, 330, 250); for (const [t, g] of [[-7.55, 0.4], [-7.0, 0.5], [-5.25, 0.5], [-4.7, 0.45], [-4.25, 0.4]] as const) step(t, g, 0.3, 0);
  { const r = noise(99), b = new Band(1900, 0.8, sr); put(-3.1, 1.5, 0.2, (x) => b.run(r()) * 0.012 * Math.max(0, Math.sin(x * 2.1)) ** 2 * (0.6 + 0.4 * Math.sin(x * 31))); }
  tick(-0.005, 0.20, 0, 2300); tick(0.022, 0.32, 0, 1250); { const b = new Band(150, 3, sr); let first = 1; put(0.018, 0.12, 0, (x) => { const v = b.run(first); first = 0; return v * 1.1 * Math.exp(-x * 40); }); }
  return [L, R];
}
