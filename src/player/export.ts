// Writes the whole film to an MP4 on the listener's own computer: every frame is drawn in full, however long that takes, and nothing is uploaded.
import { AudioBufferSource, CanvasSource, getFirstEncodableAudioCodec, getFirstEncodableVideoCodec, Mp4OutputFormat, Output, Quality, StreamTarget, type StreamTargetChunk } from 'mediabunny';
import type { Film, Options } from '../lamp/film';
import { END, schedule, type Sound, START } from './clock';

export interface Job { width: number; height: number; fps: number; from?: number; to?: number; draw: Options }
export interface Result { /** null when it was written straight to the disk */ file: Blob | null; video: string; audio: string | null; seconds: number }
interface Picker { showSaveFilePicker?: (o: unknown) => Promise<{ createWritable(): Promise<WritableStream<StreamTargetChunk>> }> }
const SR = 48000;

/** Collects the file piece by piece. A finished piece becomes a Blob, which the browser may keep on the disk, so a 4K film need not fit in the page's memory. Only the first piece stays open: the length of the picture data is written into it at the very end. */
export class Pieces {
  private head: Uint8Array<ArrayBuffer> | null = null; private readonly rest: Blob[] = []; private end = 0;
  readonly sink = new WritableStream<StreamTargetChunk>({ write: ({ data, position }) => {
    if (position < this.end) { if (!this.head || position + data.length > this.head.length) throw new Error('write behind the open piece'); this.head.set(data, position); return; }
    if (position > this.end) throw new Error('gap in the file'); const own = data.slice(); if (this.head) this.rest.push(new Blob([own])); else this.head = own; this.end += own.length;
  } });
  file(): Blob { return new Blob(this.head ? [this.head, ...this.rest] : [], { type: 'video/mp4' }); }
}

/** Sound between two seconds of the film. */
async function mix(s: Sound, a: number, b: number): Promise<AudioBuffer> { const c = new OfflineAudioContext(2, Math.max(1, Math.round((b - a) * SR)), SR); schedule(c, c.destination, s, a, 0); return c.startRendering(); }

export async function save(film: Film, sound: Sound, job: Job, name: string, progress: (k: number, left: number) => void, stop: AbortSignal): Promise<Result> {
  const { width, height, fps } = job, from = job.from ?? START, to = job.to ?? END, frames = Math.round((to - from) * fps), quality = new Quality('very-high');
  const codec = await getFirstEncodableVideoCodec(['avc', 'hevc', 'vp9', 'av1'], { width, height, frameRate: fps, quality }); if (!codec) throw new Error('no-encoder');
  const heard = await getFirstEncodableAudioCodec(['aac', 'opus'], { numberOfChannels: 2, sampleRate: SR, quality });
  let disk: WritableStream<StreamTargetChunk> | null = null; const pick = window.self === window.top ? (window as unknown as Picker).showSaveFilePicker : undefined;
  if (pick) disk = await (await pick({ suggestedName: name, types: [{ description: 'MP4', accept: { 'video/mp4': ['.mp4'] } }] })).createWritable();
  const pieces = disk ? null : new Pieces(), out = new Output({ format: new Mp4OutputFormat({ fastStart: false }), target: new StreamTarget(disk ?? pieces!.sink, { chunked: true }) });
  const video = new CanvasSource(film.stage.canvas, { codec, quality, keyFrameInterval: 2 }); out.addVideoTrack(video, { frameRate: fps }); const audio = heard ? new AudioBufferSource({ codec: heard, quality }) : null; if (audio) out.addAudioTrack(audio);
  const s = film.stage, was = [s.w, s.h, s.deep] as const; s.resize(width, height); s.deep = height;
  try {
    await out.start(); const t0 = performance.now(), PART = 10; let filled = from;
    for (let i = 0; i < frames; i++) {
      if (stop.aborted) throw new DOMException('stopped', 'AbortError');
      const t = from + i / fps; if (audio && t >= filled) { const b = Math.min(to, filled + PART); await audio.add(await mix(sound, filled, b)); filled = b; }
      film.draw(t, job.draw); await video.add(i / fps, 1 / fps); const el = (performance.now() - t0) / 1000; progress((i + 1) / frames, (el / (i + 1)) * (frames - i - 1));
      if (i % 8 === 7) await new Promise((r) => setTimeout(r, 0));
    }
    await out.finalize(); return { file: pieces?.file() ?? null, video: codec, audio: heard, seconds: (performance.now() - t0) / 1000 };
  } catch (e) { if (out.state === 'started') await out.cancel(); throw e; } finally { s.resize(was[0], was[1]); s.deep = was[2]; }
}
