import * as THREE from 'three';
import { type Frame, type Look, LOOK, Stage } from './gfx/stage';
import { bars, DURATION, SECTIONS } from './core/timeline';
import { SCENES } from './scenes';

export interface Scene {
  /** builds geometry and textures; called once before the first frame that needs the scene */
  prepare?(s: Stage, film: Film): void | Promise<void>;
  /** draws linear HDR colour into `to` (which has a depth texture) */
  draw(f: Frame, to: THREE.WebGLRenderTarget, s: Stage, film: Film): void;
  look?(f: Frame): Partial<Look>;
}
export interface DrawOptions { /** sub-frames blended into one picture */ samples?: number; /** fraction of the frame time the shutter is open */ shutter?: number; fps?: number; q?: number; /** draw this scene regardless of the time */ scene?: string; hud?: boolean }

/** Maps time to pictures. Holds no state that depends on what was drawn before. */
export class Film {
  readonly stage: Stage;
  private ready = new Map<string, Promise<void>>();
  /** free switches for test renders */
  debug: Record<string, number> = {};
  constructor(canvas: HTMLCanvasElement | OffscreenCanvas) { this.stage = new Stage(canvas); }
  sceneAt(t: number): string { const b = bars(Math.min(t, DURATION)); return (SECTIONS.find((s) => b < s.to) ?? SECTIONS[SECTIONS.length - 1]!).id; }
  prepare(id: string): Promise<void> {
    let p = this.ready.get(id);
    if (!p) { const s = SCENES[id]; p = Promise.resolve(s?.prepare?.(this.stage, this)).then(() => undefined); this.ready.set(id, p); }
    return p;
  }
  async prepareAll(ids: string[] = Object.keys(SCENES), step?: (done: number, all: number) => void): Promise<void> {
    let n = 0; for (const id of ids) { await this.prepare(id); step?.(++n, ids.length); await new Promise((r) => setTimeout(r)); }
  }
  draw(t: number, o: DrawOptions = {}): void {
    const s = this.stage, id = o.scene ?? this.sceneAt(t), sc = SCENES[id]; if (!sc) { s.clear(null); return; }
    const n = o.samples ?? 1, shutter = (o.shutter ?? 0.5) / (o.fps ?? 30), q = o.q ?? 1;
    s.look = { ...LOOK, ...sc.look?.({ t, dt: shutter, q }) };
    if (n <= 1) { s.jx = s.jy = s.sub = 0; sc.draw({ t, dt: shutter, q }, s.hdr, s, this); s.finish(s.hdr, t); return; }
    s.clear(s.acc, [0, 0, 0], 0);
    for (let i = 0; i < n; i++) {
      s.sub = i;
      s.jx = ((0.5 + (i + 1) * 0.7548776662) % 1) - 0.5; s.jy = ((0.5 + (i + 1) * 0.569840291) % 1) - 0.5;
      sc.draw({ t: t + (shutter * i) / n, dt: shutter / n, q }, s.hdr, s, this); s.copy(s.hdr, s.acc, 1 / n, true);
    }
    s.finish(s.acc, t);
  }
}
