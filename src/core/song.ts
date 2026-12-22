// The film's clock. Second 0 is the first sample of the recording; the opening runs before it, the ending after it.
export const FPS = 60, BPM = 130, BEAT = 60 / BPM, BAR = BEAT * 4;
/** First beat, measured on the listener's file (docs/TIMING.md). */
export const T0 = 0.176;
/** Length of the recording, of the opening and of the ending, in seconds. */
export const SONG = 211.915, HEAD = 16, TAIL = 22;
/** The frame count comes first; the length follows from it. */
export const FRAMES = Math.round((HEAD + SONG + TAIL) * FPS), LENGTH = FRAMES / FPS;
/** Second of the song at which beat n falls, and the other way round. */
export const beat = (n: number): number => T0 + n * BEAT, beats = (t: number): number => (t - T0) / BEAT;
/** 1 on a beat, fading at rate k until the next one. */
export const kick = (t: number, k = 6): number => { const u = beats(t); return u < 0 ? 0 : Math.exp(-k * (u - Math.floor(u))); };
