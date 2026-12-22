import * as THREE from 'three';
import { HEAD } from './glsl';

export type U = Record<string, THREE.IUniform>;
export type Target = THREE.WebGLRenderTarget | null;

/** Everything a scene may want to know about the moment being drawn. */
export interface Frame { /** seconds of the song */ t: number; /** length of this sub-frame's shutter, seconds */ dt: number; /** detail level: 1 = film, lower on weak devices */ q: number }

export interface Look { exposure: number; bloom: number; aberration: number; vignette: number; grain: number; negative: number; saturation: number; fade: number; /** centre of vignette and aberration */ cx: number; cy: number }
export const LOOK: Look = { exposure: 1, bloom: 0.55, aberration: 0.0011, vignette: 0.42, grain: 0.016, negative: 0, saturation: 1, fade: 1, cx: 0.5, cy: 0.5 };

THREE.ColorManagement.enabled = false;

const DOWN = /* glsl */ `uniform sampler2D S; uniform vec2 px; uniform float first; in vec2 vUv; out vec4 o;
vec3 g(vec2 d){ vec3 c=min(texture(S,vUv+d*px).rgb,vec3(40.)); return c; }
void main(){ vec3 a=g(vec2(0.)),b=g(vec2(-1,-1))+g(vec2(1,-1))+g(vec2(-1,1))+g(vec2(1,1)); vec3 c=g(vec2(-2,-2))+g(vec2(2,-2))+g(vec2(-2,2))+g(vec2(2,2)),d=g(vec2(-2,0))+g(vec2(2,0))+g(vec2(0,-2))+g(vec2(0,2));
 vec3 s=a*.125+b*.125+d*.0625+c*.03125; if(first>.5){ float l=max(s.r,max(s.g,s.b)); s*=smoothstep(.35,1.25,l); } o=vec4(max(s,0.),1.); }`;
const UP = /* glsl */ `uniform sampler2D S; uniform sampler2D B; uniform vec2 px; uniform float k; in vec2 vUv; out vec4 o;
void main(){ vec3 s=vec3(0.); for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ float w=(x==0?2.:1.)*(y==0?2.:1.); s+=texture(S,vUv+vec2(x,y)*px).rgb*w; } o=vec4(texture(B,vUv).rgb+s/16.*k,1.); }`;
const FINAL = /* glsl */ `uniform sampler2D S; uniform sampler2D B; uniform sampler2D H; uniform vec4 A; uniform vec4 C; uniform vec4 D; uniform float seed; uniform vec2 R; uniform float hud; in vec2 vUv; out vec4 o;
vec3 sh(vec3 c){ const float a=.60; vec3 x=max(c-a,0.)/(1.-a); return min(c,vec3(a))+(1.-a)*(1.-exp(-x)); }
void main(){ vec2 d=vUv-D.xy; float asp=R.x/R.y; float r2=dot(d*vec2(asp,1.),d*vec2(asp,1.)); vec2 e=d*r2*A.z*8.;
 vec3 c; if(A.z>0.) c=vec3(texture(S,vUv+e).r,texture(S,vUv).g,texture(S,vUv-e).b); else c=texture(S,vUv).rgb;
 c+=texture(B,vUv).rgb*A.y; c*=A.x; c*=mix(1.,1./(1.+r2*2.2),A.w); float l=dot(c,vec3(.25,.65,.10)); c=max(mix(vec3(l),c,C.x),0.);
 c=pow(sh(c),vec3(1./2.2)); c=mix(c,1.-c,C.y);
 uvec2 q=uvec2(gl_FragCoord.xy); float n=uf(pcg(q.x+pcg(q.y+pcg(uint(seed*60.+.5)))))+uf(pcg(q.x+7919u+pcg(q.y+pcg(uint(seed*60.+.5)))))-1.;
 float lum=dot(c,vec3(.3,.6,.1)); c+=n*(C.z*(.35+1.1*lum*(1.-lum)*2.)+.003); c*=C.w;
 if(hud>0.){ vec4 h=texture(H,vUv); c=mix(c,h.rgb/max(h.a,1e-4),h.a*hud); } o=vec4(c,1.); }`;
const COPY = /* glsl */ `uniform sampler2D S; uniform float k; in vec2 vUv; out vec4 o; void main(){ o=texture(S,vUv)*k; }`;
// Smears the picture along the camera's own movement, reading distance from the depth buffer. Alpha 0 keeps a pixel sharp.
const SMEAR = /* glsl */ `uniform sampler2D S; uniform sampler2D Z; uniform mat4 M; uniform float seed; uniform float k; in vec2 vUv; out vec4 o;
void main(){ vec4 s0=texture(S,vUv); float z=texture(Z,vUv).r; vec4 p=M*vec4(vUv*2.-1.,z*2.-1.,1.); vec2 v=(p.xy/p.w*.5+.5-vUv)*k; if(p.w<=0.) v=vec2(0.); float L=length(v); v*=min(1.,.16/max(L,1e-5)); v*=s0.a;
 float j=uf(pcg(uint(gl_FragCoord.x)+pcg(uint(gl_FragCoord.y)+pcg(uint(seed*997.)))))-.5; vec3 c=vec3(0.); float w=0.; for(int i=0;i<9;i++){ float f=(float(i)+j+.5)/9.-.5; vec4 q=texture(S,vUv+v*f); float a=mix(.02,1.,q.a); a=mix(1.,a,step(.004,L)); c+=q.rgb*a; w+=a; } o=vec4(c/w,s0.a); }`;

export class Stage {
  readonly r: THREE.WebGLRenderer;
  w = 0; h = 0; /** scene buffer size */ sw = 0; sh = 0;
  hdr!: THREE.WebGLRenderTarget; /** second scene buffer with depth, for scenes that smear or bend their picture afterwards */ tmpz!: THREE.WebGLRenderTarget; tmp!: THREE.WebGLRenderTarget; acc!: THREE.WebGLRenderTarget; out!: THREE.WebGLRenderTarget;
  private mips: THREE.WebGLRenderTarget[] = [];
  private ups: THREE.WebGLRenderTarget[] = [];
  private cache = new Map<string, THREE.RawShaderMaterial>();
  private tri: THREE.Mesh; private fs = new THREE.Scene(); private cam = new THREE.Camera();
  /** sub-pixel offset of the current sub-frame, in scene pixels */ jx = 0; jy = 0; /** index of the sub-frame */ sub = 0;
  look: Look = { ...LOOK };
  hud: THREE.Texture | null = null; hudAlpha = 0;
  constructor(canvas: HTMLCanvasElement | OffscreenCanvas) {
    this.r = new THREE.WebGLRenderer({ canvas: canvas as HTMLCanvasElement, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
    this.r.outputColorSpace = THREE.LinearSRGBColorSpace; this.r.toneMapping = THREE.NoToneMapping; this.r.autoClear = false; this.r.info.autoReset = true;
    this.r.getContext().getExtension('EXT_color_buffer_float'); this.r.getContext().getExtension('OES_texture_float_linear');
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); g.setDrawRange(0, 3);
    this.tri = new THREE.Mesh(g); this.tri.frustumCulled = false; this.fs.add(this.tri);
  }
  /** w,h: picture size. ss: scene supersampling. */
  resize(w: number, h: number, ss = 1): void {
    const sw = Math.round(w * ss), sh = Math.round(h * ss);
    if (w === this.w && h === this.h && sw === this.sw) return;
    this.w = w; this.h = h; this.sw = sw; this.sh = sh; this.r.setPixelRatio(1); this.r.setSize(w, h, false);
    for (const t of [this.hdr, this.tmpz, this.tmp, this.acc, this.out, ...this.mips, ...this.ups]) t?.depthTexture?.dispose(), t?.dispose();
    this.hdr = this.target(sw, sh, { depth: true }); this.tmpz = this.target(sw, sh, { depth: true }); this.tmp = this.target(sw, sh); this.acc = this.target(sw, sh); this.out = this.target(sw, sh);
    this.mips = []; this.ups = [];
    let a = Math.max(2, sw >> 1), b = Math.max(2, sh >> 1);
    for (let i = 0; i < 7 && Math.min(a, b) > 3; i++) { this.mips.push(this.target(a, b)); this.ups.push(this.target(a, b)); a >>= 1; b >>= 1; }
  }
  target(w: number, h: number, o: { depth?: boolean; type?: THREE.TextureDataType; filter?: THREE.MagnificationTextureFilter; repeat?: boolean; samples?: number } = {}): THREE.WebGLRenderTarget {
    const f = o.filter ?? THREE.LinearFilter, wrap = o.repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    const t = new THREE.WebGLRenderTarget(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)), { type: o.type ?? THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: f as THREE.MinificationTextureFilter, magFilter: f, wrapS: wrap, wrapT: wrap, depthBuffer: !!o.depth, generateMipmaps: false, samples: o.samples ?? 0 });
    if (o.depth) { t.depthTexture = new THREE.DepthTexture(t.width, t.height, THREE.FloatType); t.depthTexture.minFilter = t.depthTexture.magFilter = THREE.NearestFilter; }
    return t;
  }
  material(frag: string, vert?: string): THREE.RawShaderMaterial {
    let m = this.cache.get(frag + (vert ?? ''));
    if (!m) {
      m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: {}, vertexShader: vert ?? `precision highp float; out vec2 vUv; void main(){ vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2)); vUv=p; gl_Position=vec4(p*2.-1.,0.,1.); }`, fragmentShader: HEAD + frag });
      this.cache.set(frag + (vert ?? ''), m);
    }
    return m;
  }
  /** Full-screen pass. `R` (target size) is always provided. */
  pass(to: Target, frag: string, u: Record<string, unknown>, o: { blend?: 'add' | 'over' | 'mul'; clear?: boolean } = {}): void {
    const m = this.material(frag), tw = to ? to.width : this.w, th = to ? to.height : this.h;
    for (const k in u) { if (m.uniforms[k]) m.uniforms[k]!.value = u[k]; else m.uniforms[k] = { value: u[k] }; }
    if (m.uniforms.R) m.uniforms.R.value.set(tw, th); else m.uniforms.R = { value: new THREE.Vector2(tw, th) };
    if (m.uniforms.J) m.uniforms.J.value.set(this.jx, this.jy); else m.uniforms.J = { value: new THREE.Vector2(this.jx, this.jy) };
    m.blending = o.blend ? THREE.CustomBlending : THREE.NoBlending; m.transparent = !!o.blend;
    if (o.blend === 'add') { m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor; }
    else if (o.blend === 'over') { m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.OneFactor; m.blendDstAlpha = THREE.OneMinusSrcAlphaFactor; }
    else if (o.blend === 'mul') { m.blendSrc = THREE.DstColorFactor; m.blendDst = THREE.ZeroFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor; }
    this.tri.material = m; this.r.setRenderTarget(to); if (o.clear) this.r.clear();
    this.r.render(this.fs, this.cam);
  }
  clear(to: Target, c: [number, number, number] = [0, 0, 0], a = 1): void { this.r.setRenderTarget(to); this.r.setClearColor(new THREE.Color(...c), a); this.r.clear(true, true, false); }
  draw(scene: THREE.Object3D, cam: THREE.Camera, to: Target): void { this.r.setRenderTarget(to); this.r.render(scene as THREE.Scene, cam); }
  copy(from: THREE.WebGLRenderTarget, to: Target, k = 1, add = false): void { this.pass(to, COPY, { S: from.texture, k }, add ? { blend: 'add' } : {}); }
  /** Camera smear: `now` and `was` are the cameras at both ends of the shutter. */
  smear(from: THREE.WebGLRenderTarget, to: THREE.WebGLRenderTarget, now: THREE.PerspectiveCamera, was: THREE.PerspectiveCamera, seed: number, k = 1): void {
    const M = new THREE.Matrix4().multiplyMatrices(was.projectionMatrix, was.matrixWorldInverse).multiply(now.matrixWorld).multiply(now.projectionMatrixInverse);
    this.pass(to, SMEAR, { S: from.texture, Z: from.depthTexture, M, seed: seed % 100, k });
  }
  /** Bloom, grade and grain; writes to `to` (null = the visible canvas). */
  finish(src: THREE.WebGLRenderTarget, t: number, to: Target = null): void {
    const L = this.look, n = this.mips.length; let s = src;
    if (L.bloom > 0) {
      for (let i = 0; i < n; i++) { this.pass(this.mips[i]!, DOWN, { S: s.texture, px: new THREE.Vector2(1 / s.width, 1 / s.height), first: i ? 0 : 1 }); s = this.mips[i]!; }
      for (let i = n - 2; i >= 0; i--) { this.pass(this.ups[i]!, UP, { S: s.texture, B: this.mips[i]!.texture, px: new THREE.Vector2(1 / s.width, 1 / s.height), k: 0.86 }); s = this.ups[i]!; }
    } else { this.clear(this.ups[0]!); s = this.ups[0]!; }
    this.pass(to, FINAL, { S: src.texture, B: s.texture, H: this.hud ?? s.texture, hud: this.hud ? this.hudAlpha : 0, A: new THREE.Vector4(L.exposure, L.bloom, L.aberration, L.vignette), C: new THREE.Vector4(L.saturation, L.negative, L.grain, L.fade), D: new THREE.Vector4(L.cx, L.cy, 0, 0), seed: t % 1000 });
  }
}

/** A camera described by plain numbers, so it can be evaluated at any time. */
export interface Shot { pos: [number, number, number]; at: [number, number, number]; fov: number; roll?: number; near?: number; far?: number; up?: [number, number, number] }
export function aim(c: THREE.PerspectiveCamera, s: Shot, st: Stage): THREE.PerspectiveCamera {
  const aspect = st.sw / st.sh;
  c.fov = s.fov; c.aspect = aspect; c.near = s.near ?? 0.1; c.far = s.far ?? 4000; c.position.set(...s.pos); c.up.set(...(s.up ?? [0, 1, 0])); c.lookAt(...s.at); if (s.roll) c.rotateZ(s.roll);
  if (st.jx || st.jy) c.setViewOffset(st.sw, st.sh, st.jx, st.jy, st.sw, st.sh); else c.clearViewOffset();
  c.updateMatrixWorld(true); c.updateProjectionMatrix(); return c;
}
/** Portrait screens need a wider vertical angle to keep the same picture width. */
export const fit = (fov: number, aspect: number, min = 1.45): number => aspect >= min ? fov : (2 * Math.atan(Math.tan((fov * Math.PI) / 360) * Math.min(2.1, min / aspect)) * 180) / Math.PI;
