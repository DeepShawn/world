import * as THREE from 'three';
import type { Scene } from '../film';
import { HEAD } from '../gfx/glsl';
import { aim, fit, type Shot, type Stage } from '../gfx/stage';
import { blendCol, dust, HOT, ME, tint, YOU } from '../gfx/dust';
import { Strokes } from '../gfx/strokes';
import { BAR, bars, HITS, lastHit } from '../core/timeline';
import { mix, smooth, TAU, type V3 } from '../core/math';
import { track } from '../core/track';
import { character, NIGHT } from '../character/character';
import { act, alive, P } from '../character/poses';
import { type Pose } from '../character/rig';

// Point, line, plane, solid, and the solid turned inside out through a fourth direction; then circle, wave, and a corridor with a limit nobody reaches.
let S: Strokes, F: THREE.Mesh, FP: Float32Array, FC: Float32Array;
const C: V3 = [0, 9, 0], D = HITS.dimension, grow = (b: number, h: number, w = 0.3): number => { const x = (b - h) / w; return x <= 0 ? 0 : 1 - Math.exp(-4.5 * x) * Math.cos(5 * x); };
// 16 corners of a tesseract, turned in two planes and seen in perspective from the fourth direction
const quad: number[][] = []; for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) { const r = [0, 1, 2, 3].filter((i) => i !== a && i !== b); for (let k = 0; k < 4; k++) { const base = ((k & 1) << r[0]!) | (((k >> 1) & 1) << r[1]!); quad.push([base, base | (1 << a), base | (1 << a) | (1 << b), base | (1 << b)]); } }
const edges: [number, number][] = []; for (let i = 0; i < 16; i++) for (let k = 0; k < 4; k++) if (!(i & (1 << k))) edges.push([i, i | (1 << k)]);
function corners(b: number): V3[] {
  const x1 = grow(b, D[1]!), x2 = grow(b, D[2]!), x3 = grow(b, D[3]!), x4 = grow(b, D[4]!, 0.45), t = Math.max(0, b - D[4]!), w = 0.55 * t + 0.9 * smooth(0.6, 1.2, t) * (t - 0.6), a = w * 1.5, q = w * 0.9, R = 11.5 * (1 + 0.5 * smooth(19.5, 20.1, b) ** 2);
  return Array.from({ length: 16 }, (_, i) => {
    let x = (i & 1 ? 1 : -1) * x1, y = (i & 2 ? 1 : -1) * x2, z = (i & 4 ? 1 : -1) * x3, u = (i & 8 ? 1 : -1) * x4; const c = Math.cos(a), s = Math.sin(a), d = Math.cos(q), e = Math.sin(q);
    [x, u] = [x * c - u * s, x * s + u * c]; [z, u] = [z * c - u * s, z * s + u * c]; [y, z] = [y * d - z * e, y * e + z * d]; const k = 2.05 / (2.75 - u * 1.02); return [C[0] + x * R * k * 1.25, C[1] + y * R * k * 1.25, C[2] + z * R * k * 1.25];
  });
}
const cam = new THREE.PerspectiveCamera(), was = new THREE.PerspectiveCamera(), W = new THREE.Matrix4();
// azimuth, height, distance, aim height, fov, roll
const orbit = track([[15.9, 0, 9, 60, 9, 40, 0], [16.6, 0.15, 9.5, 42, 9, 42, 0], [17.3, 0.5, 13, 40, 9, 46, 0.05], [18.0, 0.95, 18, 44, 9, 50, 0.08], [18.8, 1.5, 15, 44, 9, 54, -0.05], [19.4, 2.3, 9, 38, 9, 62, -0.25], [19.95, 3.2, 11, 30, 9, 74, 0.3], [20.6, 4.3, 16, 44, 10, 56, 0.1], [21.2, 5.0, 14, 58, 10, 52, -0.05], [21.75, 5.75, 12, 64, 9, 52, 0], [22.0, 6.283, 10.5, 34, 11, 58, 0]]);
const inCorridor = (b: number): number => smooth(21.75, 22.05, b);
function lens(b: number, s: Stage, c: THREE.PerspectiveCamera): void {
  const k = orbit(b), t = Math.max(0, b - 22), shot: Shot = { pos: [Math.sin(k[0]!) * k[2]!, k[1]!, Math.cos(k[0]!) * k[2]!], at: [0, k[3]!, 0], fov: fit(k[4]! + 26 * smooth(22.2, 23.6, b), s.sw / s.sh), roll: k[5]! + 0.25 * Math.sin(t * 2.2) * smooth(0, 0.6, t) * (1 - smooth(1.2, 1.7, t)) + Math.PI * smooth(0.7, 1.78, t), near: 0.2, far: 3000 };
  if (t > 0) { const e = 1 - smooth(1.3, 1.8, t); shot.pos = [2.2 * Math.sin(t * 3) * e, 11 + (3.5 + 2.5 * Math.sin(t * 2.1)) * e, 30 - 10 * smooth(0, 1.5, t)]; shot.at = [0, 11, -200]; } aim(c, shot, s);
}
const KEYS: [number, Pose][] = [
  [16, { ...P.float, flow: [0, 0.6, -0.5], eyeL: 0.1, eyeR: 0.1 }], [17.6, { ...P.float, flow: [0.3, 0.5, -0.6], eyeL: 0.4, eyeR: 0.4 }], [18.3, { ...P.float, flow: [-0.3, 0.6, -0.5], eyeL: 1, eyeR: 1, brow: 0.35, worry: 0.1 }], [19.4, { ...P.float, flow: [0.6, 0.3, -0.4], spread: 1.2 }], [20.5, { ...P.float, flow: [-0.5, 0.2, -0.6], spread: 1.1 }], [21.6, { ...P.float, flow: [0.2, 0.3, 0.9], spread: 0.7 }],
  [22.1, { ...P.reach, rot: [0.16, 0, 0], chest: [0.05, 0, 0], head: [-0.1, 0, 0], flow: [-0.35, 0.35, 1], spread: 0.5, wave: 0.3, push: [-0.3, -0.75, 0.6], pushAmt: 0.3 }], [24.1, { ...P.reach, rot: [0.24, 0, 0], chest: [0.05, 0, 0], head: [-0.15, 0, 0], flow: [0.3, 0.25, 1], spread: 0.45, wave: 0.34, push: [0.3, -0.75, 0.6], pushAmt: 0.34 }],
];
const yaw = track([[15.9, 0.2], [18, 0.7], [19.4, 2.0], [20.6, 4.0], [21.6, 5.6], [22.05, Math.PI + TAU / 2 + 0], [25, TAU]]);
const actor = (t: number): Pose => { const b = bars(t), p = alive(act(KEYS, b), t, 0.8); return { ...p, rot: [p.rot[0], b > 22 ? Math.PI : yaw(b)[0]!, p.rot[2]] }; };

export const dimension: Scene = {
  prepare() {
    S = new Strokes(9000); character(); dust(); FP = new Float32Array(24 * 4 * 3); FC = new Float32Array(24 * 4 * 2); const g = new THREE.BufferGeometry(), ix: number[] = []; for (let i = 0; i < 24; i++) { ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); FC.set([0, 0, 1, 0, 1, 1, 0, 1], i * 8); }
    g.setAttribute('position', new THREE.BufferAttribute(FP, 3)); g.setAttribute('uv', new THREE.BufferAttribute(FC, 2)); g.setIndex(ix);
    F = new THREE.Mesh(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { K: { value: 0 }, T: { value: 0 } },
      vertexShader: 'precision highp float; in vec3 position; in vec2 uv; uniform mat4 viewMatrix; uniform mat4 projectionMatrix; out vec3 vW; out vec2 vUv; void main(){ vW=position; vUv=uv; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
      fragmentShader: HEAD + `in vec3 vW; in vec2 vUv; uniform vec3 cameraPosition; uniform float K; uniform float T; out vec4 o; void main(){ vec3 N=normalize(cross(dFdx(vW),dFdy(vW))),V=normalize(cameraPosition-vW); float c=abs(dot(N,V)),f=pow(1.-c,3.); vec2 e=min(vUv,1.-vUv); float m=min(e.x,e.y); vec3 fi=film(c,1.1+.5*n3(vW*.16+T*.2)); vec2 g=abs(fract(vUv*12.)-.5); float gr=smoothstep(.06,.0,.5-max(g.x,g.y))*.05; o=vec4((fi*(.030+.30*f)+ME*gr+mix(ME,fi,.5)*exp(-m*26.)*.16)*K,0.); }` })); F.frustumCulled = false;
  },
  draw(f, to, s) {
    const b = bars(f.t), h = lastHit(D, b), hit = Math.exp(-h.since * 4.5), me = character(), cor = inCorridor(b); lens(b, s, cam); lens(bars(f.t - f.dt), s, was); s.clear(s.tmpz, [0.0009, 0.0007, 0.0013]); S.begin(s.sw, s.sh);
    dust().draw(s, cam, s.tmpz, { box: 160, size: 0.07, col: tint(ME, 1.4), shift: [0, f.t * 2, cor > 0 ? f.t * 160 : 0] });
    // ---- solids ----
    if (b < 21.9) {
      const V = corners(b), k = (1 - smooth(20.0, 20.5, b)) * smooth(16.8, 16.95, b), hot = 0.55 + 2.2 * hit; for (const [i, j] of edges) { const p = V[i]!, q = V[j]!; if (Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 0.02) continue; const w4 = (i ^ j) === 8; S.add(p, q, 0.05, w4 ? blendCol(ME, YOU, 0.0, 1.2 * k * hot) : blendCol(ME, HOT, 0.35 + 0.4 * hit, 1.6 * k * hot)); }
      const far = 2000 * grow(b, D[1]!, 0.5) * (1 - smooth(18.0, 18.6, b)); if (far > 0) S.add([-far, 9, 0], [far, 9, 0], 0.05, blendCol(ME, HOT, 0.6, 2.4 * k), tint(ME, 0));
      const g2 = grow(b, D[2]!, 0.4) * (1 - smooth(18.3, 18.9, b)); if (g2 > 0) for (let i = -20; i <= 20; i++) { const e = 46, u = (i / 20) * e, a = Math.exp(-Math.abs(i) * 0.09) * 0.45 * g2; S.add([u, 9 - e * g2, 0], [u, 9 + e * g2, 0], 0.02, tint(ME, a), tint(ME, a * 0.2)); S.add([-e * g2, 9 + u, 0], [e * g2, 9 + u, 0], 0.02, tint(ME, a), tint(ME, a * 0.2)); }
      if (b > 18 && k > 0) { quad.forEach((q, i) => q.forEach((v, j) => FP.set(V[v]!, i * 12 + j * 3))); (F.geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true; (F.material as THREE.RawShaderMaterial).uniforms.K!.value = k * smooth(18.0, 18.3, b) * (1 + 2 * hit); (F.material as THREE.RawShaderMaterial).uniforms.T!.value = f.t; }
      if (b < 16.9) { const p = 1 - smooth(16.04, 16.6, b); S.add([0, 9, 0], [0.001, 9, 0], 0.10 + 0.5 * hit * p, blendCol(ME, HOT, 0.9, 5 * smooth(15.95, 16.05, b) * (0.35 + 0.65 * p))); }
      // ---- circle and wave ----
      const c1 = grow(b, D[6]!, 0.4), out = 1 - smooth(21.7, 22.0, b); if (c1 > 0) {
        const R0 = 15; for (let r = 0; r < 9; r++) { const n = 96, a = f.t * (0.5 + 0.13 * r) + r * 0.7, e = f.t * 0.37 + r * 0.349, rr = (R0 + r * 0.9) * c1, pts: V3[] = []; for (let i = 0; i < n; i++) { const u = (i / n) * TAU, x = Math.cos(u) * rr, y = Math.sin(u) * rr, z1 = y * Math.sin(a), y1 = y * Math.cos(a); pts.push([x * Math.cos(e) + z1 * Math.sin(e), 9 + y1, -x * Math.sin(e) + z1 * Math.cos(e)]); } S.path(pts, 0.035, (t) => blendCol(ME, HOT, 0.2, out * (0.25 + 1.5 * hit + 1.8 * Math.max(0, Math.cos((t - f.t * 0.6 - r * 0.21) * TAU)) ** 14)), true); }
        const c2 = grow(b, D[7]!, 0.6) * out; if (c2 > 0) { // a turning radius writes the wave, and its tangents fold a second wave out of the air
          const w0 = f.t * TAU * 0.55, R = 15, L = 210 * smooth(20.87, 21.6, b); for (let k = 0; k < 7; k++) { const n = 110, ph = k * 0.45, z = (k - 3) * 5; const y = (x: number): number => 9 + R * 0.8 * Math.sin(x * 0.11 - w0 + ph); const pts: V3[] = []; for (let i = 0; i <= n; i++) { const x = -L + (2 * L * i) / n; pts.push([x, y(x), z]); } S.path(pts, k === 3 ? 0.07 : 0.03, (t) => blendCol(ME, HOT, k === 3 ? 0.6 : 0.1, c2 * (k === 3 ? 1.7 : 0.5) * Math.sin(Math.PI * t))); }
          for (let i = 0; i < 130; i++) { const x = -L + (2 * L * i) / 129, sl = R * 0.8 * 0.11 * Math.cos(x * 0.11 - w0 + 1.35), y = 9 + R * 0.8 * Math.sin(x * 0.11 - w0 + 1.35), l = 17; S.add([x - l, y - sl * l, 0], [x + l, y + sl * l, 0], 0.012, tint(ME, 0), tint(ME, 0)); S.add([x, y, 0], [x + l, y + sl * l, 0], 0.014, tint(ME, 0.42 * c2), tint(ME, 0)); S.add([x, y, 0], [x - l, y - sl * l, 0], 0.014, tint(ME, 0.42 * c2), tint(ME, 0)); } }
      }
    }
    // ---- the corridor: every gate is half the size of the last, and the light at the end keeps its distance ----
    if (cor > 0) {
      const t = Math.max(0, b - 21.9), z0 = t * 3.2 + 2.2 * t * t + 2.4 * Math.max(0, t - 0.9) ** 2, fr = z0 - Math.floor(z0), id0 = Math.floor(z0), sq = 1 - smooth(23.5, 23.93, b) ** 0.6 * 0.999; for (let i = -3; i < 13; i++) {
        const k = 2 ** -(i - fr), z = 34 - 230 * (1 - 0) * (1 - k * 0.42), n = i + id0, a = n * 0.26 + 0.12 * Math.sin(n), R = 58 * k + 2.2, c = Math.cos(a), si = Math.sin(a), q: V3[] = []; const g = cor * Math.min(1, k * 6) * smooth(2 ** 3, 2 ** 1.5, k) * (1 - 0.97 * smooth(23.45, 23.8, b)); for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) q.push([(x * 1.35 * c - y * si) * R, 11 + (x * 1.35 * si + y * c) * R * sq, z]);
        for (let e = 0; e < 4; e++) { const p = q[e]!, r = q[(e + 1) % 4]!; S.add(p, r, 0.11 * k * 4 + 0.015, blendCol(ME, HOT, (n % 4 === 0 ? 0.7 : 0.1) + 0.2 * hit, g * (n % 4 === 0 ? 3 : 1.1) * (1 + hit))); const k2 = k * 0.5, z2 = 34 - 230 * (1 - k2 * 0.42), R2 = 58 * k2 + 2.2, a2 = (n + 1) * 0.26 + 0.12 * Math.sin(n + 1), [x, y] = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const)[e]!; S.add(p, [(x * 1.35 * Math.cos(a2) - y * Math.sin(a2)) * R2, 11 + (x * 1.35 * Math.sin(a2) + y * Math.cos(a2)) * R2 * sq, z2], 0.02, tint(ME, 0.35 * g), tint(ME, 0.35 * g)); }
      }
      const y = 11, gl = cor * (0.8 + 0.5 * hit); S.add([0, y - 3.1 * sq, -196], [0, y + 3.1 * sq, -196], 0.55, tint(YOU, 7 * gl)); // what it reaches for
      const line = smooth(23.5, 23.85, b); if (line > 0) S.add([-900 * line, y, -190], [900 * line, y, -190], 0.35, tint(YOU, 5 * line), tint(YOU, 5 * line)); void line;
    }
    s.draw(S.end(), cam, s.tmpz); if (b > 18 && b < 20.6) s.draw(F, cam, s.tmpz);
    // ---- the body gains a dimension each time ----
    const sc = b < 18 ? smooth(16.02, 16.5, b) ** 0.5 : 1, gone = smooth(23.55, 23.85, b); if (cor > 0) W.makeScale(0.62, 0.62 * (1 - gone * 0.995), 0.62).setPosition(0, 5.5 + gone * 5, 2 - 26 * smooth(22, 23.4, b)); else W.makeScale(sc, sc, sc).setPosition(0, 9 * (1 - sc), 0);
    me.pose(actor, f.t, W); const solid = b < D[3]! ? 0 : 0.1 + 20 * grow(b, D[3]!, 0.5);
    me.lightFrom(cam, cor > 0 ? { ...NIGHT, key: [0, 0.35, -0.9], keyCol: [0.5, 0.6, 0.72], shade: [0.09, 0.07, 0.1], bounce: [0.35, 0.12, 0.035], bounceDir: [0.6, -0.5, 0.4], rim: [0.8, 0.92, 1, 1], rimDir: [0, 0.2, -1], hair: 0.55 + 0.4 * hit, emblem: 1.4 } : { ...NIGHT, key: [-0.5, 0.65, 0.6], keyCol: [0.66, 0.65, 0.72], bounce: [0.45, 0.15, 0.045], bounceDir: [0.6, -0.6, 0.3], hair: 0.45 + 0.5 * hit, emblem: 1.4 + 2 * hit });
    if (b < 18.7 && b > 16) { me.grow([0, 12, 0], solid); if (b > D[1]!) me.drawWire(s, cam, s.tmpz, tint(ME, 0.24 * (1 - smooth(18.2, 18.6, b)) * (0.8 + hit)), 20 * grow(b, D[1]!, 0.45)); me.drawDots(s, cam, s.tmpz, { size: 0.055, glyph: false, gain: (b < D[1]! ? 1.5 : 0.7) * (0.8 + 0.8 * hit) * (1 - smooth(18.1, 18.6, b)) }); }
    if (solid > 0) { me.grow([0, 12, 0], solid > 18 ? 99 : solid); me.cast(s); me.draw(s, cam, s.tmpz); }
    s.smear(s.tmpz, to, cam, was, f.t * 60 + s.sub * 7.3); void BAR; void mix;
  },
  look: (f) => { const h = lastHit(D, bars(f.t)); return { exposure: 1.1, bloom: 0.6, vignette: 0.5, aberration: 0.001 + 0.0025 * Math.exp(-h.since * 7) }; },
};
