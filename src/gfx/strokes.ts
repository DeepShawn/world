import * as THREE from 'three';
import type { V3 } from '../core/math';
import { HEAD, VHEAD } from './glsl';

const VERT = /* glsl */ `in vec2 position; in vec4 aA; in vec4 aB; in vec4 aC; in vec4 aD; uniform mat4 viewMatrix; uniform mat4 projectionMatrix; uniform vec2 uRes; uniform float uMin; out vec2 vQ; out float vL; out vec4 vCa; out vec4 vCb;
void main(){ vec4 a=viewMatrix*vec4(aA.xyz,1.),b=viewMatrix*vec4(aB.xyz,1.); float n=-.05; if(a.z>n&&b.z>n){ gl_Position=vec4(2.,2.,2.,1.); return; } if(a.z>n) a=mix(b,a,(b.z-n)/(b.z-a.z)); if(b.z>n) b=mix(a,b,(a.z-n)/(a.z-b.z));
 vec4 p=projectionMatrix*a,q=projectionMatrix*b; vec2 s=uRes*.5,u=p.xy/p.w*s,v=q.xy/q.w*s,d=v-u; float L=length(d); d=L>1e-4?d/L:vec2(1.,0.); float f=projectionMatrix[1][1]*uRes.y*.5; float wa=max(aA.w*f/p.w,uMin),wb=max(aB.w*f/q.w,uMin); float ka=min(1.,aA.w*f/p.w/uMin),kb=min(1.,aB.w*f/q.w/uMin);
 float e=position.x,w=mix(wa,wb,e)*3.; vec2 o=vec2(-d.y,d.x)*position.y*w+d*(e*2.-1.)*w; vec4 c=mix(p,q,e); vec2 x=mix(u,v,e)+o; vQ=vec2(position.y*3.,(e<.5?-w:L+w)/w*3.); vL=L/w*3.; vCa=vec4(aC.rgb*ka,aC.w); vCb=vec4(aD.rgb*kb,aD.w); if(e>.5) vCa=vCa; gl_Position=vec4(x/s*c.w,c.z,c.w); }`;
const FRAG = /* glsl */ `in vec2 vQ; in float vL; in vec4 vCa; in vec4 vCb; out vec4 o; void main(){ float y=vQ.y-clamp(vQ.y,0.,vL); float d=length(vec2(vQ.x,y)); float core=smoothstep(1.,.45,d),halo=exp(-d*d*.9)*.16; vec4 c=mix(vCa,vCb,sat(vQ.y/max(vL,1e-3))); o=vec4(c.rgb*(core+halo*c.w),0.); }`;

/** Glowing line segments with round ends, rebuilt every frame. Widths are in world units and never thinner than a pixel or so. */
export class Strokes {
  readonly mesh: THREE.Mesh; private A: Float32Array; private B: Float32Array; private C: Float32Array; private D: Float32Array; private n = 0; private g = new THREE.InstancedBufferGeometry(); readonly u: Record<string, THREE.IUniform> = { uRes: { value: new THREE.Vector2(1920, 1080) }, uMin: { value: 0.8 } };
  constructor(readonly max: number, o: { depth?: boolean } = {}) {
    this.A = new Float32Array(max * 4); this.B = new Float32Array(max * 4); this.C = new Float32Array(max * 4); this.D = new Float32Array(max * 4);
    this.g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, 1, -1, 1, 1], 2)); this.g.setIndex([0, 2, 1, 1, 2, 3]); this.g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    ([['aA', this.A], ['aB', this.B], ['aC', this.C], ['aD', this.D]] as const).forEach(([k, v]) => { const a = new THREE.InstancedBufferAttribute(v, 4); a.setUsage(THREE.DynamicDrawUsage); this.g.setAttribute(k, a); });
    const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: this.u, vertexShader: VHEAD + VERT, fragmentShader: HEAD + FRAG, transparent: true, depthWrite: false, depthTest: o.depth ?? true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
    this.mesh = new THREE.Mesh(this.g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 10;
  }
  begin(w: number, h: number): this { this.n = 0; this.u.uRes!.value.set(w, h); this.u.uMin!.value = Math.max(0.6, (0.8 * h) / 1080); return this; }
  /** a to b, half width, linear colour; `halo` scales the soft glow around the core */
  add(a: V3, b: V3, w: number, c: V3, c2: V3 = c, w2 = w, halo = 1): void { if (this.n >= this.max) return; const i = this.n++ * 4; this.A.set([a[0], a[1], a[2], w], i); this.B.set([b[0], b[1], b[2], w2], i); this.C.set([c[0], c[1], c[2], halo], i); this.D.set([c2[0], c2[1], c2[2], halo], i); }
  path(p: readonly V3[], w: number, c: (t: number) => V3, closed = false, halo = 1): void { const n = p.length, m = closed ? n : n - 1; for (let i = 0; i < m; i++) this.add(p[i]!, p[(i + 1) % n]!, w, c(i / m), c((i + 1) / m), w, halo); }
  end(): THREE.Mesh { this.g.instanceCount = this.n; for (const k of ['aA', 'aB', 'aC', 'aD']) { const a = this.g.getAttribute(k) as THREE.InstancedBufferAttribute; a.clearUpdateRanges(); a.addUpdateRange(0, this.n * 4); a.needsUpdate = true; } this.mesh.visible = this.n > 0; return this.mesh; }
}
