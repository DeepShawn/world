import * as THREE from 'three';
import { Builder } from '../gfx/build';
import { scatter } from '../gfx/cloud';
import type { FigDraw } from '../gfx/draw';
import { norm, type V3 } from '../core/math';
import { buildHead } from './head';
import { buildHair, buildOrnament } from './hair';
import { buildBackBow, buildSkirt, buildSleeves, buildTorso } from './dress';
import { buildHands, buildLegs } from './hands';
import { flows, type Pose, solve, type Solved } from './rig';
import { BONES, GROW_FRAG, LINE_FRAG, materials, SHRINK_FRAG, type Uniforms } from './shader';
import type { Mask } from './trace';

/** How the figure is seen. `size` is the height in board units of the square it is drawn into; `span` is how many body units fit in that height (the body is about 17 tall). */
export interface View { x: number; y: number; size: number; span?: number; /** body height shown at the centre */ mid?: number; yaw?: number; pitch?: number; roll?: number; flip?: boolean; /** contour width in board px */ line?: number; /** width ÷ height of the picture */ wide?: number }
interface Slot { g: THREE.WebGLRenderTarget; a: THREE.WebGLRenderTarget; b: THREE.WebGLRenderTarget; l: THREE.WebGLRenderTarget }
type Twist = readonly [number, number, number, number];

/** The person in the film: a body that is only ever shown as an outline. */
export class Figure {
  private u: Uniforms; private mesh: THREE.Mesh; private dots: THREE.Points; private scene = new THREE.Scene(); private dotScene = new THREE.Scene(); private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 200); private slots = new Map<string, Slot>(); private quad: THREE.Mesh; private pass: Record<'grow' | 'shrink' | 'line', THREE.RawShaderMaterial>; private quadScene = new THREE.Scene(); private flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); solved!: Solved;
  constructor(private r: THREE.WebGLRenderer) {
    const V = (x = 0, y = 0, z = 0, w = 0): THREE.Vector4 => new THREE.Vector4(x, y, z, w);
    this.u = { uBones: { value: Array.from({ length: BONES }, () => new THREE.Matrix4()) }, uHand: { value: [new THREE.Matrix4(), new THREE.Matrix4()] }, uCurl: { value: [V(), V(), V(), V()] }, uG: { value: [V(), V(), V(), V(), V()] }, uWorld: { value: new THREE.Matrix4() }, uHairP: { value: V() }, uSkirtP: { value: V() }, uSkirtQ: { value: V() }, uTwist: { value: V() }, uDots: { value: V(1, 1, 0, 1) }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uFar: { value: 200 } };
    const b = new Builder(); buildHead(b); buildTorso(b); buildSleeves(b); buildSkirt(b); buildBackBow(b); buildHands(b); buildLegs(b); buildHair(b); buildOrnament(b); const geo = b.geometries(), m = materials(this.u);
    this.mesh = new THREE.Mesh(geo.shadow, m.gbuf); this.mesh.frustumCulled = false; this.scene.add(this.mesh); this.dots = new THREE.Points(scatter(geo.shadow, 14000, 5), m.dots); this.dots.frustumCulled = false; this.dotScene.add(this.dots);
    const mk = (fragmentShader: string): THREE.RawShaderMaterial => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: { uG: { value: null }, uM: { value: null }, uL: { value: V() }, uR: { value: new THREE.Vector2() } }, vertexShader: 'in vec3 position; out vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader });
    this.pass = { grow: mk(GROW_FRAG), shrink: mk(SHRINK_FRAG), line: mk(LINE_FRAG) }; this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.pass.line); this.quad.frustumCulled = false; this.quadScene.add(this.quad);
  }
  get triangles(): number { return this.mesh.geometry.index!.count / 3; }
  private slot(id: string, w: number, h: number, ss: number): Slot {
    let s = this.slots.get(id); if (!s) { const T = (f: THREE.MagnificationTextureFilter, type: THREE.TextureDataType, depthBuffer: boolean): THREE.WebGLRenderTarget => new THREE.WebGLRenderTarget(4, 4, { type, magFilter: f, minFilter: f, depthBuffer, generateMipmaps: false }), N = THREE.NearestFilter, L = THREE.LinearFilter, U = THREE.UnsignedByteType; s = { g: T(N, THREE.HalfFloatType, true), a: T(L, U, false), b: T(L, U, false), l: T(L, U, false) }; this.slots.set(id, s); }
    if (s.g.width !== w * ss || s.l.height !== h || s.l.width !== w) { s.g.setSize(w * ss, h * ss); s.a.setSize(w, h); s.b.setSize(w, h); s.l.setSize(w, h); } return s;
  }
  private run(p: 'grow' | 'shrink' | 'line', to: THREE.WebGLRenderTarget, a: THREE.Texture, b: THREE.Texture | null, l: readonly [number, number, number, number]): void { const m = this.pass[p]; m.uniforms.uG!.value = a; m.uniforms.uM!.value = b; m.uniforms.uL!.value.set(...l); m.uniforms.uR!.value.set(to.width, to.height); this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.quadScene, this.flat); }
  /** Body picture and closed mask at w by h pixels. */
  private body(id: string, w: number, h: number, ss: number): Slot { const s = this.slot(id, w, h, ss), r = this.r, R = Math.max(1.2, h * 0.0085); r.setRenderTarget(s.g); r.setClearColor(0, 0); r.clear(true, true, false); r.render(this.scene, this.cam); this.run('grow', s.a, s.g.texture, null, [R, 0, 0, 0]); this.run('shrink', s.b, s.a.texture, null, [R, 0, 0, 0]); return s; }
  /** `at` gives the pose at any moment; it is asked about the recent past too, which is how loose hair trails. `apart` pulls the pieces of the body away from each other. */
  private pose(at: (t: number) => Pose, t: number, v: View, apart = 0, twist?: Twist): void {
    const p = at(t), s = solve(p), u = this.u; this.solved = s; const off: Record<number, V3> = { 0: [0, 0, 0], 1: [0, 1.0, 0], 2: [0, 2.0, 0], 3: [0, 3.4, 0], 4: [0, 4.8, 0], 5: [2.2, 2.2, 0], 6: [3.6, 1.2, 0], 7: [5.2, 0.2, 0], 8: [-2.2, 2.2, 0], 9: [-3.6, 1.2, 0], 10: [-5.2, 0.2, 0], 11: [0.9, -3.0, 0], 12: [-0.9, -3.0, 0], 14: [0.5, -1.4, 0], 15: [0.7, -2.2, 0], 16: [-0.5, -1.4, 0], 17: [-0.7, -2.2, 0] };
    const mv = (m: THREE.Matrix4, k: number): THREE.Matrix4 => { const o = off[k] ?? [0, 0, 0]; m.elements[12]! += o[0] * apart; m.elements[13]! += o[1] * apart; m.elements[14]! += o[2] * apart; return m; };
    s.bones.forEach((m, i) => mv((u.uBones!.value as THREE.Matrix4[])[i]!.copy(m), i)); mv(u.uHand!.value[0].copy(s.handL), 7); mv(u.uHand!.value[1].copy(s.handR), 10);
    [p.L, p.R].forEach((h, i) => { u.uCurl!.value[i * 2].set(...h.curl.slice(0, 4)); u.uCurl!.value[i * 2 + 1].set(h.curl[4], h.splay, 0, 0); }); flows(at, t, p).forEach((g, i) => u.uG!.value[i].copy(g));
    u.uHairP!.value.set(p.respond, p.spread, p.wave, t % 1000); u.uSkirtP!.value.set(p.flare, p.pushAmt, p.ripple, p.knees); u.uSkirtQ!.value.set(...norm(p.push), 0.6); u.uTwist!.value.set(...(twist ?? [0, 9, 0, 0]));
    const span = v.span ?? 20, wide = v.wide ?? 1, c = this.cam, yaw = v.yaw ?? 0, pit = v.pitch ?? 0, d = 90; c.left = (-span / 2) * wide; c.right = (span / 2) * wide; c.top = span / 2; c.bottom = -span / 2; c.position.set(Math.sin(yaw) * Math.cos(pit) * d, (v.mid ?? 9) + Math.sin(pit) * d, Math.cos(yaw) * Math.cos(pit) * d); c.up.set(0, 1, 0); c.lookAt(0, v.mid ?? 9, 0); if (v.roll) c.rotateZ(v.roll); c.updateMatrixWorld(true); c.updateProjectionMatrix();
  }
  /** Draws the outline and says where it goes. `px` is the size of one output pixel in board units. */
  draw(id: string, at: (t: number) => Pose, t: number, v: View, px: number, o: { apart?: number; twist?: readonly [number, number, number, number] } = {}): FigDraw {
    this.r.resetState(); this.pose(at, t, v, o.apart, o.twist); const h = Math.max(8, Math.min(2600, Math.round(v.size / px))), w = Math.max(8, Math.min(4000, Math.round(h * (v.wide ?? 1)))), s = this.body(id, w, h, h < 1300 ? 2 : 1), r = this.r, lw = (v.line ?? 2.3) / px;
    this.run('line', s.l, s.g.texture, s.b.texture, [lw * 0.62, Math.max(0.75, lw * 0.36), 0.0016, 1]);
    return { tex: (r.properties.get(s.l.texture) as { __webglTexture: WebGLTexture }).__webglTexture, x: v.x, y: v.y, hw: (v.size * (v.wide ?? 1)) / 2, hh: v.size / 2, flip: v.flip };
  }
  /** The closed silhouette as a small picture, for tracing its outline or measuring distances from it. */
  mask(at: (t: number) => Pose, t: number, v: Omit<View, 'x' | 'y' | 'size'>, n = 512, twist?: Twist): Mask { this.r.resetState(); this.pose(at, t, { x: 0, y: 0, size: n, ...v }, 0, twist); const w = Math.round(n * (v.wide ?? 1)), s = this.body('mask', w, n, 2), px = new Uint8Array(w * n * 4); this.r.readRenderTargetPixels(s.b, 0, 0, w, n, px); const out = new Float32Array(w * n); for (let y = 0; y < n; y++) for (let x = 0; x < w; x++) out[y * w + x] = px[((n - 1 - y) * w + x) * 4]! / 255; return { w, h: n, v: out }; }
  /** The body as points, drawn straight into `to`. `loose` 0 settled … 1 scattered. */
  points(at: (t: number) => Pose, t: number, v: View, to: THREE.WebGLRenderTarget, px: number, o: { size?: number; share?: number; loose?: number; gain?: number; tint: readonly [number, number, number]; twist?: Twist }): void {
    this.r.resetState(); this.pose(at, t, v, 0, o.twist); const u = this.u, r = this.r, c = this.cam, span = v.span ?? 20, k = span / v.size, W = 1920, H = 1080; u.uDots!.value.set((o.size ?? 2.4) / px, o.share ?? 1, o.loose ?? 0, o.gain ?? 1); u.uTint!.value.set(...o.tint);
    const f = v.flip ? -1 : 1; c.left = (0 - v.x) * k * f; c.right = (W - v.x) * k * f; c.top = v.y * k; c.bottom = (v.y - H) * k; c.updateProjectionMatrix(); r.setRenderTarget(to); r.render(this.dotScene, c);
  }
}
