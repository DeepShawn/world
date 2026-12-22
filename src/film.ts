import { Stage } from './gfx/stage';
import { type Color, type FigDraw, type Gfx, H, W } from './gfx/exports';
import { type GlyphMod, type TextOpt } from './gfx/draw';
import type { Hue } from './gfx/palette';
import { type FaceId, fitSize, type Glyph, type Layout, layout, type TypeSpec } from './type/font';
import { clamp, type Ease, lerp, prog } from './core/ease';
import { type Rand, stream } from './core/rng';
import { type Band, energy } from './core/energy';
import { BEAT, beatNo, FPS, FRAMES, kick } from './core/timeline';
import type { Pose } from './figure/rig';
import type { View } from './figure/figure';
import { distance, trace } from './figure/trace';
import { add, caseShape, cross, dot, type Eye, type Lens, lens, onBoard, unit, type V3, wordShape } from './gfx/world';
import type { Val } from './gfx/stage';
import type { FieldTex } from './gfx/draw';
import type { Poly } from './type/font';

/** One stage of a shot's movement, in seconds of the film. Stages may overlap: they are parallel tracks. */
export interface Phase { a: number; b: number; ease: Ease; what: string }
/** A key word that becomes an object in the picture. */
export interface KeyWord extends TypeSpec { text: string; x: number; y: number; color: Hue; /** first letter starts at, delay per letter, time each letter takes */ from: number; gap: number; fade: number; bold?: number; /** size at the end, when the word shrinks or grows */ end?: number; /** the word is a solid in space: x, y and size are where it lands when it is read */ space?: boolean; /** why it leaves the 144–300 range */ note?: string }
/** Where the sung line is set when the listener has loaded a timed lyric file. */
export interface Slot { lines: readonly [number, number]; x: number; y: number; size: number; align: 'l' | 'c' | 'r'; max: number; color?: Hue }
export interface Shot {
  id: number; ch: number; from: number; to: number; layer?: number; seed: string; title: string;
  /** which sung lines the shot belongs to (numbers only) and the word it is built on */ anchor: { lines: readonly [number, number] | null; word: string };
  words: readonly KeyWord[]; slot?: Slot; phases: readonly Phase[];
  hud: { bl: string | ((c: Ctx) => string); br: string | ((c: Ctx) => string) };
  look: { hues: readonly Hue[]; glow: number; grain: number; scan?: number; /** how much of the two previous frames lingers, and between which seconds */ trail?: number; trailAt?: readonly [number, number]; black?: number | ((c: Ctx) => number); curve: string };
  spec: { layout: string; body: string; beat: string; note?: string };
  /** the element taken over from the previous shot, and the one handed to the next */ take: string; give: string;
  draw: (g: Gfx, c: Ctx) => void;
}
export interface LyricLine { text: string; start: number; end: number; words?: number[] }

const memory = new Map<string, unknown>();
/** Things every shot can use, worked out once. */
const shared = <T>(key: string, make: () => T): T => { let v = memory.get(key) as T | undefined; if (v === undefined) { v = make(); memory.set(key, v); } return v; };
export { onBoard };
/** Everything a shot may use: the time, its own seed, the measured beat and loudness. Nothing here remembers the previous frame. */
export class Ctx {
  readonly u: number; readonly dur: number; readonly beat: number;
  constructor(readonly film: Film, readonly shot: Shot, readonly t: number) { this.u = t - shot.from; this.dur = shot.to - shot.from; this.beat = kick(t); }
  /** Progress of stage i, eased. */ p(i: number): number { const s = this.shot.phases[i]!; return prog(this.t, s.a, s.b, s.ease); }
  /** Progress between two moments. */ k(a: number, b: number, e: Ease = '缓出'): number { return prog(this.t, a, b, e); }
  /** Rises at a, falls at b. */ on(a: number, b: number, fade = 0.2): number { return this.k(a, a + fade) * (1 - this.k(b - fade, b, '缓入')); }
  r(system: string): Rand { return this.once('rand ' + system, () => stream(this.shot.seed, system)); }
  /** Computes a fixed thing once: it may depend on the shot only, never on the time. */ once<T>(key: string, make: () => T): T { const k = this.shot.id + ' ' + key; let v = memory.get(k) as T | undefined; if (v === undefined) { v = make(); memory.set(k, v); } return v; }
  e(b: Band): number { return energy(b, this.t); }
  get beats(): number { return beatNo(this.t); }
  kick(k = 6): number { return kick(this.t, k); }
  since(list: readonly number[]): { i: number; s: number } { let i = -1; while (i + 1 < list.length && list[i + 1]! <= this.t) i++; return { i, s: i < 0 ? 1e3 : this.t - list[i]! }; }
  /** Draws key word i with its letters arriving one after the other. */
  word(i: number, o: Partial<TextOpt> & { mod?: (g: Glyph, k: number, n: number) => GlyphMod } = {}): Layout {
    const w = this.shot.words[i]!, l = this.once('word ' + i, () => layout(w.text, w)); this.film.stage.g.type(l, w.x, w.y, { color: w.color, bold: w.bold, ...o, per: (g, n) => { const k = prog(this.t, w.from + g.i * w.gap, w.from + g.i * w.gap + w.fade, '缓出'), m = o.mod?.(g, k, n) ?? { dy: (1 - k) * w.size * 0.10 }; return { ...m, a: (m.a ?? 1) * k }; } }); return l;
  }
  layoutOf(i: number): Layout { const w = this.shot.words[i]!; return this.once('word ' + i, () => layout(w.text, w)); }
  /** Prepares the outline figure; draw it with g.figure(). */
  fig(id: string, pose: (t: number) => Pose, v: View, o: { apart?: number; twist?: readonly [number, number, number, number]; at?: number } = {}): FigDraw { const s = this.film.stage; s.g.flush(); const f = s.figure.draw(s.depth + ' ' + id, pose, o.at ?? this.t, v, s.g.px, o); s.bind(); return f; }
  /** Outline of the body in one fixed moment as a single closed line, in board units around (0, 0). Computed once per shot. */
  contour(key: string, pose: (t: number) => Pose, at: number, v: Omit<View, 'x' | 'y'>, n = 900, /** nothing below this height of the body's own space */ floor?: number): Poly { return this.once('contour ' + key, () => { const s = this.film.stage; s.g.flush(); const m = s.figure.mask(pose, at, v); s.bind(); if (floor !== undefined) { const j = Math.round((((v.mid ?? 9) - floor) / (v.span ?? 20) + 0.5) * m.h); m.v.fill(0, clamp(j, 0, m.h) * m.w); } return trace(m, n).map(([x, y]) => [x * v.size * (v.flip ? -1 : 1), y * v.size] as [number, number]); }); }
  /** Is a board point inside the body, as it stands in one fixed moment? 0…1. */
  covered(key: string, pose: (t: number) => Pose, at: number, v: View): (x: number, y: number) => number { const m = this.once('mask ' + key, () => { const s = this.film.stage; s.g.flush(); const q = s.figure.mask(pose, at, v, 512); s.bind(); return q; }); return (x, y) => { const i = Math.floor((((x - v.x) / v.size) * (v.flip ? -1 : 1)) * m.h + m.w / 2), j = Math.floor(((y - v.y) / v.size + 0.5) * m.h); return i < 0 || j < 0 || i >= m.w || j >= m.h ? 0 : m.v[j * m.w + i]!; }; }
  /** Distance from the body's outline as a picture; `box` is where it lies on the board when the figure stands at (x, y). */
  aura(key: string, pose: (t: number) => Pose, at: number, v: View): { tex: FieldTex; box: readonly [number, number, number, number] } { const q = this.once('aura ' + key, () => { const s = this.film.stage; s.g.flush(); const m = s.figure.mask(pose, at, v, 384), d = distance(m); s.bind(); return { tex: s.g.numbers(d.w, d.h, d.v), w: d.w / (d.h / (1 + 2 * d.pad)), h: 1 + 2 * d.pad }; }); return { tex: q.tex, box: [v.x - (q.w * v.size) / 2, v.y - (q.h * v.size) / 2, q.w * v.size, q.h * v.size] }; }
  /** How far a board point lies outside the body's outline, in board px (negative inside), as it stands in one fixed moment. */
  away(key: string, pose: (t: number) => Pose, at: number, v: View): (x: number, y: number) => number { const d = this.once('away ' + key, () => { const s = this.film.stage; s.g.flush(); const q = distance(s.figure.mask(pose, at, v, 384)); s.bind(); return q; }), n = d.h / (1 + 2 * d.pad); return (x, y) => { const u = (((x - v.x) / v.size) * (v.flip ? -1 : 1)) * n + d.w / 2 - 0.5, w = ((y - v.y) / v.size) * n + d.h / 2 - 0.5, i = clamp(Math.floor(u), 0, d.w - 2), j = clamp(Math.floor(w), 0, d.h - 2), a = clamp(u - i, 0, 1), b = clamp(w - j, 0, 1), V = d.v, k = j * d.w + i, off = Math.hypot(Math.max(0, -u, u - d.w + 1), Math.max(0, -w, w - d.h + 1)); return (lerp(lerp(V[k]!, V[k + 1]!, a), lerp(V[k + d.w]!, V[k + d.w + 1]!, a), b) + off / n) * v.size; }; }
  /** A picture of another moment of the film: its own past, taken once and then handled like a photograph. */
  past(t: number, k = 0.5): FieldTex { return this.film.picture(t, k); }
  /** Something painted once and then handled like a photograph. */
  /** A sheet of figures that every shot can use. */
  strip(key: string, paint: (g: Gfx, fig: (id: string, pose: (t: number) => Pose, v: View) => FigDraw) => void): FieldTex { const s = this.film.stage; return s.picture('strip ' + key, 2, () => paint(s.g, (id, pose, v) => this.fig('strip ' + id, pose, v, { at: 0 }))); }
  still(key: string, k: number, paint: (g: Gfx) => void): FieldTex { const s = this.film.stage; return s.picture(`${this.shot.id} ${key} ${k}`, k, () => paint(s.g)); }
  /** A space to fly through. `eye` gives the camera for any second, so that what rushes past is streaked the way a shutter would. */
  space(body: string, u: Record<string, Val>, eye: (t: number) => Eye, o: { a?: number; /** 1 = half a frame open */ blur?: number; most?: number; detail?: number } = {}): Lens { const s = this.film.stage, now = lens(eye(this.t)); s.g.flush(); s.space(body, u, now, lens(eye(this.t - 1 / 120)), { ...o, seed: Math.round(this.t * FPS) % 997 }); return now; }
  /** A word as a solid: its distance picture and its size in em. */
  solid(text: string, face: FaceId = 's6', track = 0.02, res = 110): { tex: FieldTex; box: readonly [number, number] } { return shared(`solid ${text} ${face} ${track} ${res}`, () => { const m = wordShape(text, face, track, res); return { tex: this.film.stage.g.numbers(m.w, m.h, m.v), box: m.box }; }); }
  /** The type case: 64 signs that buildings, walls and numbers are made of. */
  case(chars: string): FieldTex { return shared('case ' + chars, () => { const m = caseShape(chars); return this.film.stage.g.numbers(m.w, m.h, m.v); }); }
  /** The person standing somewhere in space, seen from `l`: what a scene needs to draw, hide and mirror the outline. `size`: metres for 20 units of the body, which is 17 units tall. */
  figure3(id: string, pose: (t: number) => Pose, l: Lens, o: { at: V3; size: number; /** where the front and the head point to */ front?: V3; head?: V3; span?: number; mid?: number; line?: number; t?: number; most?: number }): { FG: FieldTex; Fp: number[]; Fx: V3; Fy: V3 } {
    const U = unit(o.head ?? [0, 1, 0]), F0 = o.front ?? [0, 0, 1], F = unit(add(F0, U, -dot(F0, U))), R = cross(U, F), V = unit(add(l.o, o.at, -1)), up = dot(V, U), yaw = Math.atan2(dot(V, R), dot(V, F)), pitch = Math.asin(clamp(up, -1, 1)), span = o.span ?? 20, m = (o.size * span) / 20, X = Math.abs(up) > 0.9995 ? R : unit(cross(U, V)), Y = cross(V, X), d = Math.max(0.05, dot(add(o.at, l.o, -1), l.z)), px = clamp((m * 540 * l.f) / d, 60, o.most ?? 1500), f = this.fig(id, pose, { x: 0, y: 0, size: px, span, mid: o.mid ?? 9, yaw, pitch, line: o.line ?? 2.6 }, { at: o.t ?? this.t });
    return { FG: { tex: f.tex }, Fp: [...o.at, m], Fx: X, Fy: Y };
  }
  figPoints(pose: (t: number) => Pose, v: View, o: { size?: number; share?: number; loose?: number; gain?: number; tint: Color; twist?: readonly [number, number, number, number] }): void { const s = this.film.stage; s.g.flush(); s.figure.points(pose, this.t, v, s.target, s.g.px, { ...o, tint: this.film.rgb(o.tint) }); s.bind(); }
}

export interface DrawOptions { /** corner readouts */ hud?: boolean; /** lingering frames */ trails?: boolean; only?: number; /** no sung lines */ bare?: boolean }
export class Film {
  readonly stage: Stage; lyrics: (LyricLine | null)[] = []; readonly shots: readonly Shot[]; lineFace: FaceId = 's6';
  constructor(canvas: HTMLCanvasElement, shots: readonly Shot[], readonly rgb: (c: Color) => readonly [number, number, number]) { this.stage = new Stage(canvas); this.shots = [...shots].sort((a, b) => a.from - b.from || (a.layer ?? 0) - (b.layer ?? 0) || b.to - a.to); }
  at(t: number): Shot[] { return this.shots.filter((s) => s.from <= t + 1e-6 && t + 1e-6 < s.to); }
  /** Draws the picture that belongs to second `t`. */
  draw(t: number, o: DrawOptions = {}): void {
    const n = Math.round(t * FPS), main = this.at(t)[0] ?? this.shots[this.shots.length - 1]!, f = main.look;
    this.stage.frame((back) => this.paint(Math.max(0, t - back / FPS), o, main), { glow: f.glow, grain: f.grain, scan: f.scan ?? 0, trail: o.trails === false || (f.trailAt && (t < f.trailAt[0] || t > f.trailAt[1])) ? 0 : f.trail ?? 0 }, n % FRAMES);
  }
  /** The film as it looks at second `t`, without readouts or sung lines. */
  picture(t: number, k: number): FieldTex { return this.stage.picture(`t${t} ${k}`, k, () => this.paint(t, { hud: false, bare: true }, this.at(t)[0]!)); }
  private paint(t: number, o: DrawOptions, main: Shot): void {
    const g = this.stage.g, list = this.at(t).filter((s) => !o.only || s.id === o.only), first = list[0] ?? main, c0 = new Ctx(this, first, t), bk = first.look.black, black = typeof bk === 'function' ? bk(c0) : bk ?? 0;
    g.field('float r=length((p-vec2(960.,540.))/vec2(1180.,760.)); c=vec4(mix(mix(NAVY,DEEP,smoothstep(0.,1.,r)),vec3(0.),K)+(h2(gl_FragCoord.xy)-.5)/255.,1.);', { K: black });
    for (const s of list) { const c = new Ctx(this, s, t); g.clip('none'); s.draw(g, c); g.clip('none'); }
    if (!o.bare) for (const s of list) if (s.slot) this.say(g, s, t); if (o.hud !== false) for (const s of list) this.hud(g, new Ctx(this, s, t));
  }
  /** Sets the sung line that belongs here, word by word, if the listener has loaded one. */
  private say(g: Gfx, s: Shot, t: number): void {
    const q = s.slot!; for (let i = q.lines[0]; i <= q.lines[1]; i++) { const l = this.lyrics[i]; if (!l || t < l.start - 0.02 || t > Math.min(s.to, Math.max(l.end + 0.5, this.lyrics[i + 1]?.start ?? l.end + 0.5))) continue; const spec: TypeSpec = { size: q.size, face: this.lineFace, track: 0.02, align: q.align, base: 'base' }, size = fitSize(l.text, q.max, spec), y = layout(l.text, { ...spec, size }), parts = l.text.split(' '), out = prog(t, Math.min(s.to, Math.max(l.end + 0.5, this.lyrics[i + 1]?.start ?? l.end + 0.5)) - 0.16, Math.min(s.to, this.lyrics[i + 1]?.start ?? l.end + 0.5), '缓入'); let at = 0; const start: number[] = []; parts.forEach((p, k) => { for (let j = 0; j <= p.length; j++) start[at + j] = (l.words?.[k] ?? l.start + ((l.end - l.start) * k) / parts.length) + Math.min(0.12, j * 0.012); at += p.length + 1; }); g.type(y, q.x, q.y, { color: q.color ?? 'ice', per: (c) => { const k = prog(t, start[c.i] ?? l.start, (start[c.i] ?? l.start) + 0.22, '缓出'); return { a: k * (1 - out), dy: (1 - k) * size * 0.14 }; } }); }
  }
  private hud(g: Gfx, c: Ctx): void {
    if (c.shot.layer) return; const say = (v: string | ((c: Ctx) => string)): string => (typeof v === 'string' ? v : v(c)), a = 0.6, s = 16, X = 64, Y = 56, m = { size: s, face: 'm4' as FaceId, track: 0.04, color: 'dim' as Hue, a }; g.text(`T+${c.t.toFixed(2)}s`, X, Y, { ...m, align: 'l' }); g.text(`ch${String(c.shot.ch).padStart(2, '0')}/12`, W - X, Y, { ...m, align: 'r' }); const bl = say(c.shot.hud.bl); if (bl) g.text(bl, X, H - Y + s * 0.73, { ...m, align: 'l' }); if (c.shot.hud.br) g.text(say(c.shot.hud.br), W - X, H - Y + s * 0.73, { ...m, align: 'r' });
  }
}
export { BEAT };
