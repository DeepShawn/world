// Finds where the song begins inside whatever file the listener has: another encoder, another gap at the start, another loudness.
// Both sides are reduced to the same thing, how suddenly the sound gets louder in every hundredth of a second, and laid over each other.
import ref from './reference.json';

export const HOP = 0.01;
/** One number per hundredth of a second: how much louder than just before. Independent of loudness and sample rate. */
export function onsets(x: Float32Array, sr: number): Float32Array {
  const n = Math.floor(x.length / sr / HOP), e = new Float32Array(n), o = new Float32Array(n);
  let all = 0;
  for (let i = 0; i < x.length; i += 7) all += x[i]! * x[i]!;
  const gain = 1 / Math.max(1e-9, (all / Math.ceil(x.length / 7)) * (44100 / sr) ** 2);
  let p = 0;
  for (let k = 0; k < n; k++) {
    const a = Math.round(k * HOP * sr), b = Math.round((k + 1) * HOP * sr);
    let s = 0;
    for (let i = a; i < b; i++) { const d = x[i]! - p; p = x[i]!; s += d * d; }
    e[k] = Math.log1p((s / (b - a)) * gain * 400);
  }
  for (let k = 2; k < n; k++) o[k] = Math.max(0, e[k]! - 0.5 * (e[k - 1]! + e[k - 2]!));
  return o;
}

export interface Match { /** second of the file at which the song begins; negative when the file starts later */ offset: number; /** 0 … 1, how alike the two are; the same recording gives more than 0.6 */ like: number }
/** Slides `file` along `own` by up to `reach` seconds either way. */
export function slide(file: Float32Array, own: Float32Array, reach = 20): Match {
  const mean = (v: Float32Array): number => v.reduce((s, x) => s + x, 0) / Math.max(1, v.length), mf = mean(file), mo = mean(own), R = Math.round(reach / HOP);
  const at = (L: number): number => {
    let s = 0, a = 0, b = 0;
    for (let k = Math.max(0, -L), m = Math.min(own.length, file.length - L); k < m; k++) { const u = own[k]! - mo, v = file[k + L]! - mf; s += u * v; a += u * u; b += v * v; }
    return s / Math.sqrt(a * b + 1e-9);
  };
  let best = 0, like = -1;
  for (let L = -R; L <= R; L++) { const c = at(L); if (c > like) { like = c; best = L; } }
  const l = at(best - 1), r = at(best + 1), bend = l - 2 * like + r, fine = bend < 0 ? (0.5 * (l - r)) / bend : 0;
  return { offset: (best + Math.max(-0.5, Math.min(0.5, fine))) * HOP, like };
}

/** What the film was timed on, measured with `onsets`: numbers, no sound. */
export function reference(): Float32Array { const s = atob(ref.data), v = new Float32Array(s.length); for (let i = 0; i < v.length; i++) v[i] = (s.charCodeAt(i) / 255) * ref.top; return v; }
export function align(b: AudioBuffer): Match {
  const l = b.getChannelData(0), r = b.numberOfChannels > 1 ? b.getChannelData(1) : l, m = new Float32Array(b.length);
  for (let i = 0; i < m.length; i++) m[i] = 0.5 * (l[i]! + r[i]!);
  return slide(onsets(m, b.sampleRate), reference());
}
