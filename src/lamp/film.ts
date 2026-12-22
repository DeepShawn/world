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
    const s = this.film.stage, l = lens(eye), U = unit(o.head ?? [0, 1, 0]), F0 = o.front ?? [0, 0, 1], F = unit(add(F0, U, -dot(F0, U))), R = cross(U, F), V = unit(add(l.o, o.at, -1)), up = dot(V, U), yaw = Math.atan2(dot(V, R), dot(V, F)), pitch = Math.asin(clamp(up, -1, 1)), span = o.span ?? 20, m = (o.size * span) / 20, X = Math.abs(up) > 0.9995 ? R : unit(cross(U, V)), Y = cross(V, X), d = Math.max(0.02, dot(add(o.at, l.o, -1), l.z)), px = clamp((m * 540 * l.f) / d, 60, o.most ?? 1500);
    s.g.flush(); const f = s.figure.draw(id, pose, t, { x: 0, y: 0, size: px, span, mid: o.mid ?? 9, yaw: o.card ? 0 : yaw, pitch: o.card ? 0 : pitch, line: o.line ?? 2.6 }, s.g.px); s.bind();
    // where the feed wires hold on: just behind the shoulders
    const chest = s.figure.solved.bones[2]!.elements, hold = (x: number): V3 => { const y = 13.0, z = -0.9, k = o.size / 20, b = (i: number): number => chest[i]! * x + chest[4 + i]! * y + chest[8 + i]! * z + chest[12 + i]!, p = [b(0), b(1) - (o.mid ?? 9), b(2)]; return add(add(add(o.at, R, p[0]! * k), U, p[1]! * k), F, p[2]! * k); };
    return { FG: { tex: f.tex }, Fp: [...o.at, m], Fx: o.card ? o.card[0] : X, Fy: o.card ? o.card[1] : Y, Wa: hold(0.7), Wb: hold(-0.7) };
  }
}
export interface Options { /** corner terminal */ text?: boolean; only?: string }
export class Film {
  /** what is remembered: finished pictures of earlier seconds, taken once; and pictures of another place taken anew for every frame */
  private small: Cine | null = null; private kept = new Map<string, THREE.WebGLRenderTarget>();
  private at(t: number): Take { const on = this.shots.filter((s) => s.from <= t && t < s.to), s = on[on.length - 1]; if (!s) throw new Error('nothing to remember at ' + t); return s.take(t, this.c); }
  memories(times: readonly number[], cols = 4, w = 512, h = 288): Val { const key = times.join() + w; let a = this.kept.get(key); if (!a) { a = new THREE.WebGLRenderTarget(cols * w, Math.ceil(times.length / cols) * h, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: true }); this.kept.set(key, a); (this.small ??= new Cine(this.stage, this.cine)).sheet(a, times.map((t) => () => ({ take: this.at(t), t })), cols, w, h); } return { tex: this.stage.tex(a) }; }
  view(key: string, t: number, take: () => Take): Val { const H = Math.min(1080, this.stage.main.height), w = Math.round((H * 16) / 9), k = 'view' + key; let a = this.kept.get(k); if (a && a.height !== H) { a.dispose(); a = undefined; } if (!a) { a = new THREE.WebGLRenderTarget(w, H, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false }); this.kept.set(k, a); } (this.small ??= new Cine(this.stage, this.cine)).sheet(a, [() => ({ take: take(), t })], 1, w, H); return { tex: this.stage.tex(a) }; }
  readonly stage: Stage; readonly cine: Cine; readonly shots: readonly Shot[]; overlay: ((s: Stage, t: number) => void) | null = null; private c: Ctx;
  constructor(canvas: HTMLCanvasElement, shots: readonly Shot[]) { this.stage = new Stage(canvas); this.cine = new Cine(this.stage); this.shots = [...shots].sort((a, b) => a.from - b.from); this.c = new Ctx(this); }
  /** Draws second `t` of the song (negative: opening; past the end: ending). The same `t` always gives the same picture. */
  draw(t: number, o: Options = {}): void {
    const n = Math.round((t + HEAD) * FPS), on = this.shots.filter((s) => (!o.only || s.id === o.only) && s.from <= t + 1e-6 && t + 1e-6 < s.to), last = on[on.length - 1]; const list: { take: Take; k: number }[] = [];
    if (last) { const k = last.mix ? clamp((t - last.from) / last.mix) : 1, prev = on.length > 1 && k < 1 ? on[on.length - 2] : undefined, e = k * k * (3 - 2 * k); if (prev) list.push({ take: prev.take(t, this.c), k: 1 - e }); list.push({ take: last.take(t, this.c), k: prev ? e : 1 }); }
    this.stage.whole((s) => { if (list.length) this.cine.shoot(list, t, n); if (o.text !== false) this.overlay?.(s, t); }, { grain: 0.022, frame: n });
  }
}
