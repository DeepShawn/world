import * as THREE from 'three';
import { rng, type V3 } from '../core/math';
import { HEAD, VHEAD } from './glsl';
import type { Stage } from './stage';

/** Specks that fill a box around the lens for ever: they show how fast it moves when nothing else is near. */
export class Dust {
  private pts: THREE.Points; readonly u: Record<string, THREE.IUniform>;
  constructor(n = 3000, seed = 3) {
    const R = rng(seed), p = new Float32Array(n * 3), k = new Float32Array(n * 2); for (let i = 0; i < n * 3; i++) p[i] = R(); for (let i = 0; i < n * 2; i++) k[i] = R(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aK', new THREE.BufferAttribute(k, 2));
    this.u = { uBox: { value: new THREE.Vector4() }, uC: { value: new THREE.Vector3() }, uV: { value: new THREE.Vector3() }, uCol: { value: new THREE.Vector4() }, uRes: { value: new THREE.Vector2() } };
    const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      vertexShader: VHEAD + `in vec3 position; in vec2 aK; uniform mat4 viewMatrix; uniform mat4 projectionMatrix; uniform vec4 uBox; uniform vec3 uC; uniform vec3 uV; uniform vec4 uCol; uniform vec2 uRes; out vec3 vC; void main(){ vec3 q=position*uBox.x+uV; q=mod(q-uC+uBox.x*.5,uBox.x)-uBox.x*.5; float d=length(q); vec4 v=viewMatrix*vec4(q+uC,1.); gl_Position=projectionMatrix*v; float s=uBox.y*(.4+aK.x)*projectionMatrix[1][1]*.5*uRes.y/max(gl_Position.w,.01); float m=max(s,1.); gl_PointSize=min(m,uRes.y*.02); float f=smoothstep(uBox.x*.5,uBox.x*.3,d)*smoothstep(.2,2.,d); vC=mix(uCol.rgb,HOT*length(uCol.rgb),aK.y*.5)*f*min(1.,s*s)*uCol.w; }`,
      fragmentShader: HEAD + `in vec3 vC; out vec4 o; void main(){ float d=length(gl_PointCoord-.5)*2.; o=vec4(vC*smoothstep(1.,.2,d),0.); }` });
    this.pts = new THREE.Points(g, m); this.pts.frustumCulled = false;
  }
  draw(s: Stage, cam: THREE.PerspectiveCamera, to: THREE.WebGLRenderTarget, o: { box: number; size: number; col: V3; gain?: number; shift?: V3 }): void { this.u.uBox!.value.set(o.box, o.size, 0, 0); this.u.uC!.value.copy(cam.position); this.u.uV!.value.set(...(o.shift ?? [0, 0, 0])); this.u.uCol!.value.set(...o.col, o.gain ?? 1); this.u.uRes!.value.set(to.width, to.height); s.draw(this.pts, cam, to); }
}
let one: Dust | null = null; export const dust = (): Dust => (one ??= new Dust());
export const ME: V3 = [1, 0.37, 0.105], HOT: V3 = [1, 0.86, 0.66], YOU: V3 = [0.74, 0.88, 1];
export const tint = (c: V3, k: number): V3 => [c[0] * k, c[1] * k, c[2] * k];
export const blendCol = (a: V3, b: V3, t: number, k = 1): V3 => [(a[0] + (b[0] - a[0]) * t) * k, (a[1] + (b[1] - a[1]) * t) * k, (a[2] + (b[2] - a[2]) * t) * k];
