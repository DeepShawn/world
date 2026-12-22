import * as THREE from 'three';
import { Builder } from '../gfx/build';
import type { Stage } from '../gfx/stage';
import { type V3, norm } from '../core/math';
import { buildHead } from './head';
import { buildHair, buildOrnament } from './hair';
import { buildBackBow, buildSkirt, buildSleeves, buildTorso } from './dress';
import { buildHands, buildLegs } from './hands';
import { scatter, wires } from '../gfx/cloud';
import { glyphs } from '../gfx/glyphs';
import { vineTexture } from './patterns';
import { bookGeometry } from './props';
import { flows, type Pose, solve, type Solved } from './rig';
import { BONES, toonSet, type ToonSet, type Uniforms } from './toon';

export interface Light { /** direction toward the key light */ key: V3; keyCol: V3; shade: V3; /** colour and strength of the rim light */ rim: [number, number, number, number]; rimDir: V3; /** ember in the hair */ hair?: number; exposure?: number; emblem?: number; ink?: V3; /** light thrown back from below or behind: linear colour and direction */ bounce?: V3; bounceDir?: V3 }
/** Even studio light, for checking the design against the character sheet. */
export const STUDIO: Light = { key: [-0.35, 0.55, 0.76], keyCol: [1, 1, 1], shade: [1, 1, 1], rim: [1, 0.95, 0.9, 0], rimDir: [0, 0, -1] };

/** The film's own light: a cold key from above (the viewer's screen), embers from below and behind. */
export const NIGHT: Light = { key: [-0.45, 0.8, 0.5], keyCol: [0.74, 0.76, 0.84], shade: [0.23, 0.17, 0.2], rim: [1, 0.66, 0.42, 0.9], rimDir: [0.6, 0.15, -0.75], hair: 0.45, exposure: 1.05, emblem: 1.6, ink: [0.05, 0.02, 0.02], bounce: [0.5, 0.17, 0.055], bounceDir: [0.45, -0.75, 0.1] };

type Geo = ReturnType<Builder['geometries']>;
let geometry: Geo | null = null;
function build(): Geo {
  if (geometry) return geometry;
  const b = new Builder(); buildHead(b); buildTorso(b); buildSleeves(b); buildSkirt(b); buildBackBow(b); buildHands(b); buildLegs(b); buildHair(b); buildOrnament(b);
  geometry = b.geometries(); return geometry;
}

export class Character {
  readonly u: Uniforms; private set: ToonSet; readonly fill: THREE.Mesh; readonly ink: THREE.Mesh; private depth: THREE.Mesh; private books: THREE.Group[];
  private shadow: THREE.WebGLRenderTarget; private sun = new THREE.OrthographicCamera(-9, 9, 11, -9, 1, 60); private sunScene = new THREE.Scene();
  readonly group = new THREE.Group(); solved!: Solved; readonly world = new THREE.Matrix4();
  constructor() {
    const dt = new THREE.DepthTexture(1536, 1536, THREE.UnsignedIntType); dt.compareFunction = THREE.LessEqualCompare; dt.minFilter = dt.magFilter = THREE.LinearFilter;
    this.shadow = new THREE.WebGLRenderTarget(1536, 1536, { depthTexture: dt, depthBuffer: true });
    const V = (x = 0, y = 0, z = 0, w = 0): THREE.Vector4 => new THREE.Vector4(x, y, z, w);
    this.u = {
      uBones: { value: Array.from({ length: BONES }, () => new THREE.Matrix4()) }, uHand: { value: [new THREE.Matrix4(), new THREE.Matrix4()] }, uCurl: { value: [V(), V(), V(), V()] }, uG: { value: [V(), V(), V(), V(), V()] }, uWorld: { value: this.world },
      uHairP: { value: V() }, uSkirtP: { value: V() }, uSkirtQ: { value: V() }, uGlow: { value: V(0, 1, 0, 0) }, uKey: { value: new THREE.Vector3() }, uKeyCol: { value: new THREE.Vector3() }, uShadeCol: { value: new THREE.Vector3() }, uRim: { value: V() }, uRimDir: { value: new THREE.Vector3() }, uBounce: { value: V() }, uBounceDir: { value: new THREE.Vector3(0, -1, 0) },
      uPaper: { value: new THREE.Vector3(0.95, 0.92, 0.88) }, uFill: { value: V(1, 99, 0.3, 0) }, uAtlas: { value: vineTexture() }, uShadow: { value: dt }, uShadowM: { value: new THREE.Matrix4() }, uShadowOn: { value: 0 },
      uEye: { value: V(1, 1, 0, 0) }, uFace: { value: V() }, uFace2: { value: V() }, uInkCol: { value: new THREE.Vector3(0.118, 0.055, 0.05) }, uRes: { value: new THREE.Vector2(1920, 1080) }, uInk: { value: V(0.017, 0.45, 2.4, 0.05) },
      uTwist: { value: V() }, uGrow: { value: V(0, 0, 0, 99) }, uDots: { value: V(0.1, 1, 0, 1) }, uStream: { value: new THREE.Vector3(0, 30, 0) }, uGlyph: { value: glyphs() }, uGlyphOn: { value: 1 }, uWire: { value: V(1, 0.37, 0.1, 99) },
    };
    this.set = toonSet(this.u); const g = build(); this.fill = new THREE.Mesh(g.full, this.set.fill); this.ink = new THREE.Mesh(g.ink, this.set.ink); this.depth = new THREE.Mesh(g.shadow, this.set.depth);
    for (const m of [this.fill, this.ink, this.depth]) m.frustumCulled = false; this.fill.renderOrder = 2; this.ink.renderOrder = 1; this.group.add(this.ink, this.fill); this.sunScene.add(this.depth);
    this.books = [true, false].map((o) => { const q = bookGeometry(o), n = new THREE.Group(), f = new THREE.Mesh(q, this.set.fill), k = new THREE.Mesh(q, this.set.ink); f.frustumCulled = k.frustumCulled = false; f.renderOrder = 2; k.renderOrder = 1; n.add(k, f); n.visible = false; this.group.add(n); return n; });
  }
  private dots: THREE.Points | null = null; private wire: THREE.LineSegments | null = null;
  /** The same body drawn as loose glyphs or points. Call after pose(). */
  drawDots(s: Stage, cam: THREE.Camera, to: THREE.WebGLRenderTarget | null, o: { size?: number; share?: number; flight?: number; gain?: number; glyph?: boolean; stream?: V3 } = {}): void {
    if (!this.dots) { this.dots = new THREE.Points(scatter(build().shadow, 26000, 5), this.set.dots); this.dots.frustumCulled = false; }
    const u = this.u; u.uDots!.value.set(o.size ?? 0.1, o.share ?? 1, o.flight ?? 0, o.gain ?? 1); u.uGlyphOn!.value = o.glyph === false ? 0 : 1; u.uStream!.value.set(...(o.stream ?? [0, 30, 0])); u.uRes!.value.set(to ? to.width : s.w, to ? to.height : s.h); s.draw(this.dots, cam, to);
  }
  /** The same body as a wire figure; `reach` limits it to a ball around the growth centre. */
  drawWire(s: Stage, cam: THREE.Camera, to: THREE.WebGLRenderTarget | null, c: V3 = [1, 0.37, 0.1], reach = 99): void {
    if (!this.wire) { this.wire = new THREE.LineSegments(wires(build().shadow, 3), this.set.wire); this.wire.frustumCulled = false; }
    this.u.uWire!.value.set(...c, reach); s.draw(this.wire, cam, to);
  }
  /** Limits the solid figure to a ball in rest space; radius over 40 means all of it. */
  grow(c: V3 = [0, 0, 0], r = 99): this { this.u.uGrow!.value.set(...c, r); return this; }
  twist(k = 0, y = 9, pull = 0, wave = 0): this { this.u.uTwist!.value.set(k, y, pull, wave); return this; }
  get triangles(): number { return (geometry!.full.index!.count + geometry!.ink.index!.count + geometry!.shadow.index!.count) / 3; }
  /** `at` gives the pose at any time: it is asked for the recent past too, which is how hair trails. */
  pose(at: (t: number) => Pose, t: number, world?: THREE.Matrix4): Pose {
    this.grow().twist();
    const p = at(t), s = solve(p), u = this.u; this.solved = s; if (world) this.world.copy(world);
    s.bones.forEach((m, i) => (u.uBones!.value as THREE.Matrix4[])[i]!.copy(m)); u.uHand!.value[0].copy(s.handL); u.uHand!.value[1].copy(s.handR);
    [p.L, p.R].forEach((h, i) => { u.uCurl!.value[i * 2].set(...h.curl.slice(0, 4)); u.uCurl!.value[i * 2 + 1].set(h.curl[4], h.splay, 0, 0); });
    flows(at, t, p).forEach((g, i) => u.uG!.value[i].copy(g)); const w = t % 1000;
    u.uHairP!.value.set(p.respond, p.spread, p.wave, w); u.uSkirtP!.value.set(p.flare, p.pushAmt, p.ripple, p.knees); u.uSkirtQ!.value.set(...norm(p.push), 0.6);
    u.uEye!.value.set(p.eyeL, p.eyeR, p.gaze[0], p.gaze[1]); u.uFace!.value.set(p.brow, p.worry, p.mouth, p.open); u.uFace2!.value.set(p.blush, p.tears, p.bloom, p.smile);
    this.books[0]!.visible = p.book > 0.5 && p.book < 1.5; this.books[1]!.visible = p.book > 1.5; return p;
  }
  light(l: Light): void {
    const u = this.u; u.uKey!.value.set(...norm(l.key)); u.uKeyCol!.value.set(...l.keyCol); u.uShadeCol!.value.set(...l.shade); u.uRim!.value.set(...l.rim); u.uRimDir!.value.set(...norm(l.rimDir)); u.uGlow!.value.set(l.hair ?? 0, l.exposure ?? 1, l.emblem ?? 0, 0); u.uInkCol!.value.set(...(l.ink ?? [0.118, 0.055, 0.05])); u.uBounce!.value.set(...(l.bounce ?? [0, 0, 0]), 0); u.uBounceDir!.value.set(...norm(l.bounceDir ?? [0, -1, 0]));
  }
  /** Light arranged around the lens: directions are given as right, up, toward the camera. */
  lightFrom(cam: THREE.Camera, l: Light): void {
    const e = cam.matrixWorld.elements, d = (v: V3): V3 => [e[0]! * v[0] + e[4]! * v[1] + e[8]! * v[2], e[1]! * v[0] + e[5]! * v[1] + e[9]! * v[2], e[2]! * v[0] + e[6]! * v[1] + e[10]! * v[2]];
    this.light({ ...l, key: d(l.key), rimDir: d(l.rimDir), bounceDir: d(l.bounceDir ?? [0, -1, 0]) });
  }
  /** Shadow of the figure on itself. */
  cast(s: Stage): void {
    if (s.sub > 0) return; // once per picture is enough
    const k = this.u.uKey!.value as THREE.Vector3, c = new THREE.Vector3(0, 9, 0).applyMatrix4(this.world), sc = this.world.getMaxScaleOnAxis();
    this.sun.position.copy(c).addScaledVector(k, 30 * sc); this.sun.up.set(0, 1, 0); if (Math.abs(k.y) > 0.95) this.sun.up.set(0, 0, 1); this.sun.lookAt(c); this.sun.left = -9.5 * sc; this.sun.right = 9.5 * sc; this.sun.top = 9.5 * sc; this.sun.bottom = -9.5 * sc; this.sun.near = 5 * sc; this.sun.far = 60 * sc; this.sun.updateMatrixWorld(true); this.sun.updateProjectionMatrix();
    this.u.uShadowOn!.value = 0; s.r.setRenderTarget(this.shadow); s.r.clear(true, true, false); s.r.render(this.sunScene, this.sun); this.u.uShadowM!.value.multiplyMatrices(this.sun.projectionMatrix, this.sun.matrixWorldInverse); this.u.uShadowOn!.value = 1;
  }
  lastCam: THREE.Camera | null = null;
  draw(s: Stage, cam: THREE.Camera, to: THREE.WebGLRenderTarget | null, o: { ink?: boolean } = {}): void { this.u.uRes!.value.set(to ? to.width : s.w, to ? to.height : s.h); this.ink.visible = o.ink !== false; this.lastCam = cam; s.draw(this.group, cam, to); }
}
let one: Character | null = null;
export const character = (): Character => (one ??= new Character());
