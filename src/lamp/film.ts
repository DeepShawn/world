import * as THREE from 'three';
import { Cine, type Take } from '../gfx/cine';
import { Stage, type Val } from '../gfx/stage';
import { cross, dot, type Eye, lens, unit, type V3 } from '../gfx/world';
import { clamp } from '../core/math';
import { FPS, HEAD } from '../core/song';
import type { Pose } from '../figure/rig';

const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export interface Shot { id: string; /** seconds of the song; the opening is negative */ from: number; to: number; /** seconds over which it takes over from the shot before */ mix?: number; take: (t: number, c: Ctx) => Take }
export class Ctx {
  constructor(readonly film: Film) {}
  /** The one in the lamp, as a picture to be placed at `at`. `size` metres are 20 units of the body, which is 17 tall. */
  person(id: string, pose: (t: number) => Pose, eye: Eye, t: number, o: { at: V3; size: number; front?: V3; head?: V3; span?: number; mid?: number; line?: number; most?: number; /** drawn once from the front onto a fixed sheet with these directions */ card?: readonly [V3, V3] }): Record<string, Val> {
    if (this.film.dry) return { FG: this.film.blank(), Fp: [...o.at, 1], Fx: [1, 0, 0], Fy: [0, 1, 0], Wa: [0, 0, 0], Wb: [0, 0, 0] };
    const s = this.film.stage, l = lens(eye), U = unit(o.head ?? [0, 1, 0]), F0 = o.front ?? [0, 0, 1], F = unit(add(F0, U, -dot(F0, U))), R = cross(U, F), V = unit(add(l.o, o.at, -1)), up = dot(V, U), yaw = Math.atan2(dot(V, R), dot(V, F)), pitch = Math.asin(clamp(up, -1, 1)), span = o.span ?? 20, m = (o.size * span) / 20, X = Math.abs(up) > 0.9995 ? R : unit(cross(U, V)), Y = cross(V, X), d = Math.max(0.02, dot(add(o.at, l.o, -1), l.z)), px = clamp((m * 540 * l.f) / d, 60, o.most ?? 1500);
    s.g.flush(); const f = s.figure.draw(id + this.film.side, pose, t, { x: 0, y: 0, size: px, span, mid: o.mid ?? 9, yaw: o.card ? 0 : yaw, pitch: o.card ? 0 : pitch, line: o.line ?? 2.6 }, s.g.px); s.bind();
    // where the feed wires hold on: the crown of the head, so that they end in the outline
    const head = s.figure.solved.head.elements, hold = (x: number): V3 => { const y = 16.42, z = -0.05, k = o.size / 20, b = (i: number): number => head[i]! * x + head[4 + i]! * y + head[8 + i]! * z + head[12 + i]!, p = [b(0), b(1) - (o.mid ?? 9), b(2)]; return add(add(add(o.at, R, p[0]! * k), U, p[1]! * k), F, p[2]! * k); };
    return { FG: { tex: f.tex }, Fp: [...o.at, m], Fx: o.card ? o.card[0] : X, Fy: o.card ? o.card[1] : Y, Wa: hold(-0.42), Wb: hold(0.42) };
  }
}
export interface Options { /** corner terminal */ text?: boolean; only?: string; /** for those who get dizzy: the horizon stays nearly level, nothing smears, the edges are darker */ calm?: boolean }
const calm = (k: Take): Take => ({ ...k, eye: (t) => { const e = k.eye(t); return { ...e, roll: (e.roll ?? 0) * 0.2, fov: Math.min(e.fov ?? 60, 74) }; }, look: { ...k.look, blur: 0, vig: 1.0 } });
export class Film {
  /** what is remembered: finished pictures of earlier seconds, taken once; and pictures of another place taken anew for every frame */
  private small: Cine | null = null; private kept = new Map<string, THREE.WebGLRenderTarget>();
  private at(t: number): Take { const on = this.shots.filter((s) => s.from <= t && t < s.to), s = on[on.length - 1]; if (!s) throw new Error('nothing to remember at ' + t); return s.take(t, this.c); }
  /** true while only the shaders are wanted: takes are worked out, but nothing is drawn for them */
  dry = false; /** while two shots overlap, the one that leaves keeps its own drawing of the person */
  side = ''; private none: WebGLTexture | null = null;
  blank(): { tex: WebGLTexture } { const gl = this.stage.gl; if (!this.none) { this.none = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, this.none); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); gl.bindTexture(gl.TEXTURE_2D, null); } return { tex: this.none }; }
  memories(times: readonly number[], cols = 4, w = 512, h = 288): Val { if (this.dry) return this.blank(); const key = times.join() + w; let a = this.kept.get(key); if (!a) { a = new THREE.WebGLRenderTarget(cols * w, Math.ceil(times.length / cols) * h, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: true }); this.kept.set(key, a); (this.small ??= new Cine(this.stage, this.cine)).sheet(a, times.map((t) => () => ({ take: this.at(t), t })), cols, w, h); } return { tex: this.stage.tex(a) }; }
  view(key: string, t: number, take: () => Take): Val { if (this.dry) { this.cine.prime(take()); return this.blank(); } const H = Math.min(1080, this.stage.main.height), w = Math.round((H * 16) / 9), k = 'view' + key; let a = this.kept.get(k); if (a && a.height !== H) { a.dispose(); a = undefined; } if (!a) { a = new THREE.WebGLRenderTarget(w, H, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false }); this.kept.set(k, a); } (this.small ??= new Cine(this.stage, this.cine)).sheet(a, [() => ({ take: take(), t })], 1, w, H); return { tex: this.stage.tex(a) }; }
  readonly stage: Stage; readonly cine: Cine; readonly shots: readonly Shot[]; overlay: ((s: Stage, t: number) => void) | null = null; private c: Ctx;
  constructor(canvas: HTMLCanvasElement, shots: readonly Shot[]) { this.stage = new Stage(canvas); this.cine = new Cine(this.stage); this.shots = [...shots].sort((a, b) => a.from - b.from); this.c = new Ctx(this); }
  /** Draws second `t` of the song (negative: opening; past the end: ending). The same `t` always gives the same picture. */
  draw(t: number, o: Options = {}): void {
    const n = Math.round((t + HEAD) * FPS), on = this.shots.filter((s) => (!o.only || s.id === o.only) && s.from <= t + 1e-6 && t + 1e-6 < s.to), last = on[on.length - 1]; const list: { take: Take; k: number }[] = [];
    if (last) { const k = last.mix ? clamp((t - last.from) / last.mix) : 1, prev = on.length > 1 && k < 1 ? on[on.length - 2] : undefined, e = k * k * (3 - 2 * k); if (prev) { this.side = '~'; list.push({ take: prev.take(t, this.c), k: 1 - e }); this.side = ''; } list.push({ take: last.take(t, this.c), k: prev ? e : 1 }); }
    if (o.calm) for (const l of list) l.take = calm(l.take);
    this.stage.whole((s) => { if (list.length) this.cine.shoot(list, t, n); if (o.text !== false) this.overlay?.(s, t); }, { grain: 0.022, frame: n });
  }
  /** the shot on screen at second t */
  shotAt(t: number): Shot | undefined { let s: Shot | undefined; for (const x of this.shots) if (x.from <= t + 1e-6 && t + 1e-6 < x.to) s = x; return s; }
  /** What a shot costs on this device, in milliseconds for a million pixels. */
  readonly cost = new Map<string, number>();
  /** Gets everything ready before the first note, so that nothing has to be compiled or remembered while the song plays: first all shaders side by side, then every shot once, timed. */
  async prepare(progress: (k: number) => void, pause: () => Promise<void> = () => new Promise((r) => setTimeout(r, 0))): Promise<void> {
    const gl = this.stage.gl, n = this.shots.length, was = [this.stage.w, this.stage.h, this.stage.deep] as const, middle = (s: Shot): number => s.from + Math.max(s.mix ?? 0, (s.to - s.from) * 0.55), sync = new Uint8Array(4), look = (t: number): number => { const a = performance.now(); this.draw(t, { text: true }); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, sync); return performance.now() - a; };
    this.stage.resize(480, 270); this.stage.deep = 270; this.dry = true; try { for (const s of this.shots) this.cine.prime(s.take(middle(s), this.c)); } finally { this.dry = false; } progress(0.05); await pause();
    for (let left = this.cine.waiting(), all = Math.max(1, left); left > 0; left = this.cine.waiting()) { progress(0.05 + 0.6 * (1 - left / all)); await new Promise((r) => setTimeout(r, 40)); }
    for (const [i, s] of this.shots.entries()) { const t = middle(s); look(t); await pause(); const ms = Math.min(look(t), look(t + 0.02)); this.cost.set(s.id, ms / (480 * 270 * 1e-6)); progress(0.65 + (0.35 * (i + 1)) / n); await pause(); }
    this.stage.resize(was[0] || 1280, was[1] || 720); this.stage.deep = was[2];
  }
}
