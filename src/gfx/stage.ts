import * as THREE from 'three';
import { type FieldTex, Gfx, program } from './draw';
import { HEAD } from './glsl';
import { Figure } from '../figure/figure';
import { DEVELOP, EYE, type Lens, LIB } from './world';

export type Val = number | readonly number[] | FieldTex | readonly (readonly number[])[];

/** Finish of a shot: glow strength, grain (0.025 = 2.5%), scan lines, share of the two previous frames that lingers. */
export interface Finish { glow: number; grain: number; scan: number; trail: number }
const QUAD = HEAD + `layout(location=0) in vec2 q; out vec2 uv; void main(){ uv=q*2.; gl_Position=vec4(q*2.-1.,0.,1.); }`;

/** Owns the canvas, the off-screen pictures and the finishing passes. */
export class Stage {
  readonly r: THREE.WebGLRenderer; readonly gl: WebGL2RenderingContext; readonly g: Gfx; w = 0; h = 0; main!: THREE.WebGLRenderTarget; /** where drawing goes at the moment: the frame, or a picture being taken */ target!: THREE.WebGLRenderTarget; /** how many pictures inside pictures are being taken right now */ depth = 0; private pics = new Map<string, THREE.WebGLRenderTarget>(); private acc!: THREE.WebGLRenderTarget; private mips: THREE.WebGLRenderTarget[] = [];
  private vao: WebGLVertexArrayObject; private P: Record<string, WebGLProgram> = {}; private one: Figure | null = null;
  constructor(readonly canvas: HTMLCanvasElement) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); this.r.autoClear = false; this.r.outputColorSpace = THREE.LinearSRGBColorSpace; this.gl = this.r.getContext() as WebGL2RenderingContext; const gl = this.gl; if (!gl.getExtension('EXT_color_buffer_float')) gl.getExtension('EXT_color_buffer_half_float'); this.g = new Gfx(gl);
    this.vao = gl.createVertexArray()!; gl.bindVertexArray(this.vao); const q = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1]) /* one triangle, half as large as the view it is drawn in: nothing is clipped, so no seam runs across the picture */, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
    const mk = (k: string, body: string): void => { this.P[k] = program(gl, QUAD, HEAD + `in vec2 uv; uniform sampler2D A; uniform sampler2D B; uniform vec4 K; uniform vec4 M; out vec4 o; ` + body); };
    mk('bright', `void main(){ vec3 s=vec3(0.); for(int i=0;i<4;i++){ vec2 q=uv+(vec2(float(i&1),float(i>>1))-.5)*K.xy; vec3 c=texture(A,q).rgb; s+=c*smoothstep(.50,.92,max(c.r,max(c.g,c.b))); } o=vec4(s*.25,1.); }`);
    mk('down', `void main(){ vec3 s=texture(A,uv).rgb*4.; for(int i=0;i<4;i++) s+=texture(A,uv+(vec2(float(i&1),float(i>>1))*2.-1.)*K.xy).rgb; o=vec4(s*.125,1.); }`);
    mk('up', `void main(){ vec3 s=vec3(0.); for(int i=0;i<4;i++){ vec2 d=(vec2(float(i&1),float(i>>1))*2.-1.); s+=texture(A,uv+d*K.xy).rgb*2.; } s+=texture(A,uv+vec2(2.*K.x,0.)).rgb+texture(A,uv-vec2(2.*K.x,0.)).rgb+texture(A,uv+vec2(0.,2.*K.y)).rgb+texture(A,uv-vec2(0.,2.*K.y)).rgb; o=vec4(s/12.*K.z,1.); }`);
    mk('add', `void main(){ o=vec4(texture(A,uv).rgb*K.x,1.); }`);
    mk('grain', `void main(){ vec3 c=texture(A,uv).rgb; vec2 g=floor(gl_FragCoord.xy/M.z); float n=h3(vec3(g,K.w))+h3(vec3(g+7.,K.w+3.))-1.,l=dot(c,vec3(.3,.59,.11)); c+=n*K.y*(.4+.8*smoothstep(0.,.35,l)*(1.-.5*smoothstep(.6,1.,l))); o=vec4(c+(h2(gl_FragCoord.xy+K.w)-.5)/255.,1.); }`);
    // K: glow, grain, scan lines, frame number; M: output size, board scale
    mk('finish', `void main(){ vec3 c=texture(A,uv).rgb; c+=(1.-c)*min(texture(B,uv).rgb*K.x*1.9,vec3(1.)); vec2 q=uv-.5; c*=1.-.32*smoothstep(.34,.86,length(q*vec2(1.,.72))); if(K.z>0.) c*=1.-K.z*(.5+.5*cos(uv.y*1080.*PI*.5)); vec2 g=floor(gl_FragCoord.xy/M.z); float n=h3(vec3(g,K.w))+h3(vec3(g+7.,K.w+3.))-1.; float l=dot(c,vec3(.3,.59,.11)); c+=n*K.y*(.55+.45*smoothstep(0.,.5,l)); o=vec4(c+(h2(gl_FragCoord.xy+K.w)-.5)/255.,1.); }`);
  }
  get figure(): Figure { return (this.one ??= new Figure(this.r)); }
  fbo(t: THREE.WebGLRenderTarget): WebGLFramebuffer { this.r.initRenderTarget(t); return (this.r.properties.get(t) as { __webglFramebuffer: WebGLFramebuffer }).__webglFramebuffer; }
  tex(t: THREE.WebGLRenderTarget): WebGLTexture { this.r.initRenderTarget(t); return (this.r.properties.get(t.texture) as { __webglTexture: WebGLTexture }).__webglTexture; }
  resize(w: number, h: number): void {
    if (w === this.w && h === this.h) return; this.w = w; this.h = h; this.r.setPixelRatio(1); this.r.setSize(w, h, false); for (const t of [this.main, this.acc, ...this.mips, ...this.pics.values(), ...this.depths.values()]) t?.dispose(); this.pics.clear(); this.depths.clear(); const o = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false }; this.main = new THREE.WebGLRenderTarget(w, h, o); this.target = this.main; this.acc = new THREE.WebGLRenderTarget(w, h, { ...o, type: THREE.HalfFloatType });
    let mh = Math.min(h, 540), mw = Math.round((w / h) * mh); this.mips = []; for (let i = 0; i < 6; i++) { this.mips.push(new THREE.WebGLRenderTarget(Math.max(2, mw), Math.max(2, mh), { ...o, type: THREE.HalfFloatType })); mw = Math.round(mw / 2); mh = Math.round(mh / 2); }
  }
  /** Gives the picture back to the vector renderer after three.js has drawn something. */
  bind(): void { const gl = this.gl; this.r.resetState(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo(this.target)); gl.viewport(0, 0, this.target.width, this.target.height); gl.disable(gl.SCISSOR_TEST); gl.colorMask(true, true, true, true); gl.depthMask(false); }
  /** Takes a picture once per output size: whatever `paint` draws, `k` times as large as the frame. It can then be cut up and moved about. */
  picture(key: string, k: number, paint: () => void): FieldTex {
    let t = this.pics.get(key); if (!t) { const gl = this.gl, g = this.g, was = this.target, kept = g.hold(); t = new THREE.WebGLRenderTarget(Math.round(this.w * k), Math.round(this.h * k), { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: true }); this.r.initRenderTarget(t); this.target = t; this.bind(); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); g.begin(t.width); this.depth++; paint(); this.depth--; g.flush(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex(t)); gl.generateMipmap(gl.TEXTURE_2D); this.target = was; this.bind(); g.resume(kept); this.pics.set(key, t); }
    return { tex: this.tex(t) };
  }
  /** Lines of the picture that 3D scenes are worked out in; above it they are enlarged with a sharp filter. Lines and letters are always drawn at full size. */
  deep = 1080; private spaces = new Map<string, { p: WebGLProgram; at: Map<string, WebGLUniformLocation | null> }>(); private depths = new Map<string, THREE.WebGLRenderTarget>();
  set(q: { p: WebGLProgram; at: Map<string, WebGLUniformLocation | null> }, u: Record<string, Val>, unit = 2): void {
    const gl = this.gl, at = (k: string): WebGLUniformLocation | null => { if (!q.at.has(k)) q.at.set(k, gl.getUniformLocation(q.p, k)); return q.at.get(k)!; }; for (const [k, v] of Object.entries(u)) { const l = at(k); if (typeof v === 'number') gl.uniform1f(l, v); else if ('tex' in v) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v.tex); gl.uniform1i(l, unit++); } else if (Array.isArray(v[0])) { const w = (v[0] as number[]).length, f = new Float32Array((v as number[][]).flat()); if (w === 2) gl.uniform2fv(l, f); else if (w === 3) gl.uniform3fv(l, f); else gl.uniform4fv(l, f); } else { const f = v as readonly number[]; if (f.length === 2) gl.uniform2fv(l, f as number[]); else if (f.length === 3) gl.uniform3fv(l, f as number[]); else gl.uniform4fv(l, f as number[]); } }
  }
  /** Works out a space seen from `now` and puts it into the picture. `body` must define `vec4 scene(vec3 ro, vec3 rd)`: colour, and distance (negative: travels with the camera). `was`: the camera when the shutter opened. */
  space(body: string, u: Record<string, Val>, now: Lens, was: Lens, o: { a?: number; blur?: number; most?: number; detail?: number; seed?: number } = {}): void {
    const gl = this.gl, T = this.target, k = Math.min(1, (this.deep * (o.detail ?? 1)) / T.height), w = Math.max(16, Math.round(T.width * k)), h = Math.max(9, Math.round(T.height * k)), key = `${w}x${h}`; let d = this.depths.get(key); if (!d) { d = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false, type: THREE.HalfFloatType }); this.r.initRenderTarget(d); this.depths.set(key, d); }
    let q = this.spaces.get(body); if (!q) { const names = Object.entries(u).map(([n, v]) => (typeof v === 'number' ? `uniform float ${n};` : 'tex' in v ? `uniform sampler2D ${n};` : Array.isArray(v[0]) ? `uniform vec${(v[0] as number[]).length} ${n}[${v.length}];` : `uniform vec${v.length} ${n};`)).filter((x) => !/ (FG|Fp|Fx|Fy);/.test(x)).join(''); q = { p: program(gl, QUAD, HEAD + `in vec2 uv; uniform vec3 uV; ${EYE} ${LIB} ${names} out vec4 o; ${body}\nvoid main(){ vec2 p=vec2(uv.x*1920.,(1.-uv.y)*1080.),s=(p-vec2(960.,540.))/540.; vec4 c=scene(Ro,normalize(Cx*s.x-Cy*s.y+Cz*Cf)); o=vec4(clamp(c.rgb,0.,4.),clamp(c.a,-6e4,6e4)); }`), at: new Map() }; this.spaces.set(body, q); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo(d)); gl.viewport(0, 0, w * 2, h * 2); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.useProgram(q.p); gl.bindVertexArray(this.vao); this.set(q, { ...u, uV: [1920, 1080, 1920 / w], Ro: now.o, Cx: now.x, Cy: now.y, Cz: now.z, Cf: now.f }); gl.drawArrays(gl.TRIANGLES, 0, 3);
    let e = this.spaces.get('develop'); if (!e) { e = { p: program(gl, QUAD, HEAD + DEVELOP), at: new Map() }; this.spaces.set('develop', e); } gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo(T)); gl.viewport(0, 0, T.width * 2, T.height * 2); gl.useProgram(e.p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); this.set(e, { A: { tex: this.tex(d) }, Ro: now.o, Cx: now.x, Cy: now.y, Cz: now.z, Cf: now.f, Po: was.o, Px: was.x, Py: was.y, Pz: was.z, Pf: was.f, K: [o.a ?? 1, o.blur ?? 1, o.most ?? 220, o.seed ?? 0], S: [1 / w, 1 / h, k, 0] }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); this.bind();
  }
  private pass(p: string, to: THREE.WebGLRenderTarget | null, a: THREE.WebGLRenderTarget, K: readonly number[], o: { b?: THREE.WebGLRenderTarget; M?: readonly number[]; add?: boolean } = {}): void {
    const gl = this.gl, pr = this.P[p]!; gl.bindFramebuffer(gl.FRAMEBUFFER, to ? this.fbo(to) : null); gl.viewport(0, 0, (to?.width ?? this.w) * 2, (to?.height ?? this.h) * 2); gl.useProgram(pr); gl.bindVertexArray(this.vao); if (o.add) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); } else gl.disable(gl.BLEND);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex(a)); gl.uniform1i(gl.getUniformLocation(pr, 'A'), 0); if (o.b) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.tex(o.b)); gl.uniform1i(gl.getUniformLocation(pr, 'B'), 1); } gl.uniform4fv(gl.getUniformLocation(pr, 'K'), K as number[]); if (o.M) gl.uniform4fv(gl.getUniformLocation(pr, 'M'), o.M as number[]); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  /** One finished frame: `paint` leaves its picture in the frame, film grain and dither are laid over it. */
  whole(paint: (s: Stage) => void, o: { grain: number; frame: number }): void { const gl = this.gl; this.target = this.main; this.r.initRenderTarget(this.main); this.bind(); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); this.g.begin(this.w); paint(this); this.g.flush(); this.pass('grain', null, this.main, [0, o.grain, 0, o.frame], { M: [this.w, this.h, Math.max(1, this.h / 1080), 0] }); gl.bindVertexArray(null); this.r.resetState(); }
  /** Paints one frame. `paint(back)` draws the picture as it was `back` frames ago, so what lingers never depends on earlier output. */
  frame(paint: (back: number) => void, f: Finish, frameNo: number): void {
    const gl = this.gl, one = (back: number): void => { this.target = this.main; this.r.initRenderTarget(this.main); this.bind(); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); this.g.begin(this.w); paint(back); this.g.flush(); }; let src = this.main;
    if (f.trail > 0) { const k = [1, f.trail, f.trail * 0.5], s = k.reduce((a, b) => a + b); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo(this.acc)); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); for (let i = 0; i < 3; i++) { one(i); this.pass('add', this.acc, this.main, [k[i]! / s * (i ? 1 : 1), 0, 0, 0], { add: true }); } src = this.acc; } else one(0);
    const m = this.mips; if (f.glow > 0) { this.pass('bright', m[0]!, src, [Math.max(1 / this.w, 1 / m[0]!.width) * 0.5, Math.max(1 / this.h, 1 / m[0]!.height) * 0.5, 0, 0]); for (let i = 1; i < m.length; i++) this.pass('down', m[i]!, m[i - 1]!, [1 / m[i - 1]!.width, 1 / m[i - 1]!.height, 0, 0]); for (let i = m.length - 1; i > 0; i--) this.pass('up', m[i - 1]!, m[i]!, [0.5 / m[i]!.width, 0.5 / m[i]!.height, i > 3 ? 0.7 : 0.85, 0], { add: true }); }
    this.pass('finish', null, src, [f.glow > 0 ? f.glow * 0.42 : 0, f.grain, f.scan, frameNo], { b: m[0]!, M: [this.w, this.h, Math.max(1, this.h / 1080), 0] }); gl.bindVertexArray(null); this.r.resetState();
  }
}
