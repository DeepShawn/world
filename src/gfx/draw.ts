import { type Color, INK, rgb } from './palette';
import { HEAD } from './glsl';
import { type FaceId, FACES, type Glyph, type Layout, layout, outline, type Poly, type TypeSpec } from '../type/font';

/** Everything is laid out on a 1920 × 1080 board and scaled to whatever size is being drawn. */
export const W = 1920, H = 1080, TAU = Math.PI * 2;
const F = 20, CAP = 60000, SEG = 0, DISC = 1, GLYPH = 2, BOX = 3, TRI = 4, FIG = 5, PIC = 6;

const VERT = HEAD + /* glsl */ `layout(location=0) in vec2 q; layout(location=1) in vec4 a; layout(location=2) in vec4 b; layout(location=3) in vec4 c; layout(location=4) in vec4 d; layout(location=5) in vec4 e;
uniform vec3 uV; out vec2 P; out vec2 L; flat out vec4 A; flat out vec4 B; flat out vec4 C; flat out vec4 D; flat out vec4 E;
void main(){ int k=int(d.x+.5); float px=uV.z; A=a; B=b; C=c; D=d; E=e; L=vec2(0.);
 if(k==0){ vec2 u=a.zw-a.xy; float l=length(u); u=l>1e-5?u/l:vec2(1.,0.); float m=max(b.x,.5*px)+px; P=mix(a.xy-u*m,a.zw+u*m,q.x)+vec2(-u.y,u.x)*(q.y*2.-1.)*m; }
 else if(k==1){ P=a.xy+(q*2.-1.)*(a.z+px); }
 else if(k==4||k==6){ vec2 lo=min(min(a.xy,a.zw),b.xy)-px,hi=max(max(a.xy,a.zw),b.xy)+px; P=mix(lo,hi,q); }
 else { float s=sin(e.x),co=cos(e.x); vec2 h=a.zw+(k==3?b.z+px:0.); L=(q*2.-1.)*h; P=a.xy+mat2(co,s,-s,co)*L; }
 gl_Position=vec4(P.x/uV.x*2.-1.,1.-P.y/uV.y*2.,0.,1.); }`;
const FH = HEAD + /* glsl */ `in vec2 P; in vec2 L; flat in vec4 A; flat in vec4 B; flat in vec4 C; flat in vec4 D; flat in vec4 E; uniform vec3 uV; uniform vec4 uClip[8]; uniform vec4 uClipK[8]; uniform sampler2D uFig; uniform vec4 uFigAt; uniform float uFigFlip; out vec4 o;
float region(int i){ vec4 r=uClip[i],k=uClipK[i]; vec2 p=P-r.xy; float d; if(k.x<.5) d=length(p)-r.z; else if(k.x<1.5){ p*=rot(k.y); vec2 q=abs(p)-r.zw; d=max(q.x,q.y); } else if(k.x<2.5){ float R=(r.z*r.z+r.w*r.w)/(2.*max(r.w,.001)); d=max(length(p-vec2(0.,R-r.w)),length(p+vec2(0.,R-r.w)))-R; } else d=dot(p,vec2(cos(k.y),sin(k.y))); return sat(.5-d/uV.z); }
float clip(){ int m=int(D.w+.5); if(m==0) return 1.; if(m<3){ vec2 u=(P-uFigAt.xy)/uFigAt.zw*.5+.5; if(uFigFlip>.5) u.x=1.-u.x; float s=(u.x<0.||u.y<0.||u.x>1.||u.y>1.)?0.:texture(uFig,vec2(u.x,1.-u.y)).b; return m==1?s:1.-s; } return m<11?region(m-3):1.-region(m-11); }
void put(float k){ float al=C.a*k*clip(); if(al<=.0005) discard; o=vec4(C.rgb*al,al*(1.-D.y)); }
`;
const FRAG: string[] = [
  // line with exact joints: neighbours are cut along the bisector so half-transparent paths have no beads
  `void main(){ vec2 u=A.zw-A.xy; float l=length(u); u=l>1e-5?u/l:vec2(1.,0.); vec2 p=P-A.xy; float t=dot(p,u),y=dot(p,vec2(-u.y,u.x)),px=uV.z,h=max(B.x,.5*px); float d=abs(y);
 if(B.y<50.){ if(dot(p,vec2(cos(B.y),sin(B.y)))<0.) discard; } else if(t<0.) d=length(vec2(t,y)); if(B.z<50.){ if(dot(P-A.zw,vec2(cos(B.z),sin(B.z)))>=0.) discard; } else if(t>l) d=length(vec2(t-l,y));
 float k=sat((h-d)/px+.5)*min(1.,B.x/h); put(k*mix(1.,B.w,sat(t/max(l,1e-4)))); }`,
  `void main(){ float r=length(P-A.xy),px=uV.z; if(B.x>0.){ float k=exp(-r*r/(A.z*A.z)*B.x)*smoothstep(A.z,A.z*.6,r); put(k); } else { float h=max(A.z,.5*px); put(sat((h-r)/px+.5)*min(1.,A.z*A.z/(h*h))*(A.w>0.?sat((r-A.w)/px+.5):1.)); } }`,
  `uniform sampler2D uAtlas; void main(){ vec2 h=A.zw; vec2 uv=mix(B.xy,B.zw,L/h*.5+.5); vec2 dx=dFdx(uv),dy=dFdy(uv); float px=uV.z,s=E.z; float k; if(px>s*2.2){ k=0.; for(int j=0;j<2;j++) for(int i=0;i<2;i++){ float v=texture(uAtlas,uv+(float(i)-.5)*dx*.5+(float(j)-.5)*dy*.5).r*s; k+=sat(.5-(v-E.y)/(px*.62)); } k*=.25; } else { float v=texture(uAtlas,uv).r*s-E.y; k=E.w>0.?sat(.5-(abs(v)-max(E.w,.5*px))/px)*min(1.,E.w/(.5*px)):sat(.5-v/px); } put(k); }`,
  `void main(){ vec2 q=abs(L)-A.zw+B.y; float px=uV.z,d=length(max(q,0.))+min(max(q.x,q.y),0.)-B.y; put(B.z>0.?sat(.5-(abs(d)-max(B.z,.5*px))/px)*min(1.,B.z/(.5*px)):sat(.5-d/px)); }`,
  `void main(){ vec2 v0=A.xy,v1=A.zw,v2=B.xy; float s=sign((v1.x-v0.x)*(v2.y-v0.y)-(v1.y-v0.y)*(v2.x-v0.x)),px=uV.z; int f=int(B.z+.5); vec2 e0=v1-v0,e1=v2-v1,e2=v0-v2; float a=s*dot(P-v0,normalize(vec2(-e0.y,e0.x))),b=s*dot(P-v1,normalize(vec2(-e1.y,e1.x))),c=s*dot(P-v2,normalize(vec2(-e2.y,e2.x)));
 float k=(f&1)==1?sat(a/px+.5):step(0.,a); k*=(f&2)==2?sat(b/px+.5):step(0.,b); k*=(f&4)==4?sat(c/px+.5):step(0.,c); put(k); }`,
  // the figure: contour, inner lines and fill are separate layers of one drawing
  `uniform sampler2D uTex; void main(){ vec2 u=L/A.zw*.5+.5; if(E.y>.5) u.x=1.-u.x; vec4 f=texture(uTex,vec2(u.x,1.-u.y)); float rv=B.w>=1.?1.:smoothstep(B.w+.02,B.w-.02,f.a+(n2(P*.045)-.5)*.10); float edge=B.w>=1.?0.:exp(-abs(f.a-B.w)*34.)*f.b; float k=clip(); float ln=sat(f.r*B.x+f.g*B.y)*rv,fl=f.b*B.z*rv*(1.-ln); float al=C.a*k; float cov=sat(ln+fl+edge*.7)*al; if(cov<=.0005) discard; vec3 c=C.rgb*(ln+edge*.7)+mix(DEEP,C.rgb,E.z)*fl; o=vec4(c*al,cov*(1.-D.y)); }`,
  // a convex piece of a picture
  `uniform sampler2D uTex; void main(){ vec2 v0=A.xy,v1=A.zw,v2=B.xy; float s=sign((v1.x-v0.x)*(v2.y-v0.y)-(v1.y-v0.y)*(v2.x-v0.x)),px=uV.z; int f=int(D.z+.5); vec2 e0=v1-v0,e1=v2-v1,e2=v0-v2; float a=s*dot(P-v0,normalize(vec2(-e0.y,e0.x))),b=s*dot(P-v1,normalize(vec2(-e1.y,e1.x))),c=s*dot(P-v2,normalize(vec2(-e2.y,e2.x)));
 float k=(f&1)==1?sat(a/px+.5):step(0.,a); k*=(f&2)==2?sat(b/px+.5):step(0.,b); k*=(f&4)==4?sat(c/px+.5):step(0.,c); vec2 t=vec2(B.z*P.x+B.w*P.y+E.x,E.y*P.x+E.z*P.y+E.w); vec3 q=texture(uTex,vec2(t.x,1.-t.y)).rgb; float al=C.a*k*clip(); if(al<=.0005) discard; q=(f&8)==8?C.rgb*max(q.r,max(q.g,q.b)):q*C.rgb; o=vec4(q*al,al*(1.-D.y)); }`,
];

interface Cell { u0: number; v0: number; u1: number; v1: number; cx: number; cy: number; hw: number; hh: number }
export interface GlyphMod { a?: number; dx?: number; dy?: number; rot?: number; scale?: number; color?: Color; outline?: number; skip?: boolean }
export interface TextOpt extends TypeSpec { a?: number; color?: Color; add?: number; rot?: number; /** extra stroke in em: 0.008 medium, 0.016 semibold, 0.029 heavy */ bold?: number; /** draw only the contour, this wide in px */ outline?: number; per?: (g: Glyph, n: number) => GlyphMod }
export interface FigDraw { tex: WebGLTexture; /** centre and half size in board units */ x: number; y: number; hw: number; hh: number; flip?: boolean }

/** A picture handed to a field program. */
export interface FieldTex { tex: WebGLTexture }

interface Held { px: number; m: number[]; stack: number[][]; mode: number; a: Float32Array; b: Float32Array; fig: FigDraw | null }

export class Gfx {
  /** Uploads one number per pixel, smoothly readable. */
  numbers(w: number, h: number, v: Float32Array): FieldTex { const gl = this.gl, t = gl.createTexture()!, d = new Uint16Array(v.length); for (let i = 0; i < v.length; i++) d[i] = toHalf(v[i]!); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 2); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, w, h, 0, gl.RED, gl.HALF_FLOAT, d); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, a, b); return { tex: t }; }
  private buf = new Float32Array(CAP * F); private n = 0; private kind = -1; private vbo: WebGLBuffer; private vao: WebGLVertexArrayObject; private prog: WebGLProgram[] = []; private loc: Record<string, WebGLUniformLocation | null>[] = [];
  private atlas: WebGLTexture; private cells = new Map<string, Cell>(); private ax = 1; private ay = 1; private row = 0; private readonly AS = 4096; private cv = document.createElement('canvas');
  private m = [1, 0, 0, 1, 0, 0, 1]; private stack: number[][] = []; private clipMode = 0; private clipA = new Float32Array(32); private clipB = new Float32Array(32);
  px = 1; drawn = 0; fig: FigDraw | null = null; private fields = new Map<string, { p: WebGLProgram; u: Map<string, WebGLUniformLocation | null> }>(); private figTex: WebGLTexture | null = null; private picTex: WebGLTexture | null = null; private none: WebGLTexture;
  constructor(readonly gl: WebGL2RenderingContext) {
    const q = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); this.vao = gl.createVertexArray()!; gl.bindVertexArray(this.vao); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.vbo = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo); gl.bufferData(gl.ARRAY_BUFFER, this.buf.byteLength, gl.STREAM_DRAW); for (let i = 1; i <= 5; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null);
    FRAG.forEach((f, i) => { const p = program(gl, VERT, FH + f); this.prog.push(p); this.loc[i] = Object.fromEntries(['uV', 'uClip', 'uClipK', 'uFig', 'uFigAt', 'uFigFlip', 'uAtlas', 'uTex'].map((k) => [k, gl.getUniformLocation(p, k)])); });
    const tex = (): WebGLTexture => { const t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, a, b); return t; };
    this.atlas = tex(); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R16F, this.AS, this.AS); this.none = tex(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  }
  // ---- frame ----
  begin(outW: number): void { this.px = W / outW; this.n = 0; this.kind = -1; this.drawn = 0; this.m = [1, 0, 0, 1, 0, 0, 1]; this.stack = []; this.clipMode = 0; this.fig = null; }
  /** Sets the state aside while something else is being drawn, and takes it up again. */
  hold(): Held { this.flush(); return { px: this.px, m: this.m, stack: this.stack, mode: this.clipMode, a: this.clipA.slice(), b: this.clipB.slice(), fig: this.fig }; }
  resume(h: Held): void { this.flush(); this.px = h.px; this.m = h.m; this.stack = h.stack; this.clipMode = h.mode; this.clipA.set(h.a); this.clipB.set(h.b); this.fig = h.fig; }
  flush(): void {
    if (!this.n) return; const gl = this.gl, k = this.kind, p = this.loc[k]!; gl.useProgram(this.prog[k]!); gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo); gl.bufferData(gl.ARRAY_BUFFER, this.buf.subarray(0, this.n * F), gl.STREAM_DRAW); for (let i = 0; i < 5; i++) gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, F * 4, i * 16);
    gl.uniform3f(p.uV!, W, H, this.px); gl.uniform4fv(p.uClip!, this.clipA); gl.uniform4fv(p.uClipK!, this.clipB); const f = this.fig; gl.uniform4f(p.uFigAt!, f?.x ?? 0, f?.y ?? 0, f?.hw ?? 1, f?.hh ?? 1); gl.uniform1f(p.uFigFlip!, f?.flip ? 1 : 0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, f?.tex ?? this.none); gl.uniform1i(p.uFig!, 0); if (k === GLYPH) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.atlas); gl.uniform1i(p.uAtlas!, 1); } if (k === FIG || k === PIC) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, (k === FIG ? this.figTex : this.picTex) ?? this.none); gl.uniform1i(p.uTex!, 1); }
    gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.n); this.drawn += this.n; this.n = 0;
  }
  private slot(kind: number): number { if (kind !== this.kind || this.n >= CAP) { this.flush(); this.kind = kind; } return this.n++ * F; }
  private paint(o: number, c: Color, a: number, add: number, extra = 0): void { const b = this.buf, k = rgb(c); b[o + 8] = k[0]; b[o + 9] = k[1]; b[o + 10] = k[2]; b[o + 11] = a * this.m[6]!; b[o + 12] = this.kind; b[o + 13] = add; b[o + 14] = extra; b[o + 15] = this.clipMode; }
  // ---- transforms: applied to everything drawn between push and pop ----
  push(t: { x?: number; y?: number; ox?: number; oy?: number; scale?: number; sx?: number; sy?: number; rot?: number; a?: number }): this { const [a, b, c, d, e, f, al] = this.m as [number, number, number, number, number, number, number], s = t.scale ?? 1, r = t.rot ?? 0, co = Math.cos(r), si = Math.sin(r), sx = s * (t.sx ?? 1), sy = s * (t.sy ?? 1), ox = t.ox ?? 0, oy = t.oy ?? 0, p = [co * sx, si * sx, -si * sy, co * sy], tx = ox + (t.x ?? 0) - (p[0]! * ox + p[2]! * oy), ty = oy + (t.y ?? 0) - (p[1]! * ox + p[3]! * oy); this.stack.push(this.m); this.m = [a * p[0]! + c * p[1]!, b * p[0]! + d * p[1]!, a * p[2]! + c * p[3]!, b * p[2]! + d * p[3]!, a * tx + c * ty + e, b * tx + d * ty + f, al * (t.a ?? 1)]; return this; }
  pop(): this { this.m = this.stack.pop() ?? this.m; return this; }
  X(x: number, y: number): number { return this.m[0]! * x + this.m[2]! * y + this.m[4]!; }
  Y(x: number, y: number): number { return this.m[1]! * x + this.m[3]! * y + this.m[5]!; }
  private get S(): number { return Math.sqrt(Math.abs(this.m[0]! * this.m[3]! - this.m[1]! * this.m[2]!)); }
  private get R(): number { return Math.atan2(this.m[1]!, this.m[0]!); }
  // ---- clipping: 'in'/'out' the figure, or a numbered region set with region() ----
  region(i: number, kind: 'circle' | 'box' | 'lens' | 'half', x: number, y: number, a = 0, b = 0, rot = 0): this { this.flush(); const s = this.S, k = { circle: 0, box: 1, lens: 2, half: 3 }[kind]; this.clipA.set([this.X(x, y), this.Y(x, y), a * s, b * s], i * 4); this.clipB.set([k, rot + this.R, 0, 0], i * 4); return this; }
  clip(m: 'none' | 'figure' | 'outside-figure' | number, invert = false): this { this.clipMode = m === 'none' ? 0 : m === 'figure' ? 1 : m === 'outside-figure' ? 2 : (invert ? 11 : 3) + m; return this; }
  // ---- marks ----
  line(x0: number, y0: number, x1: number, y1: number, w: number, c: Color = 'ice', a = 1, a1 = a, add = 0): this { return this.seg(this.X(x0, y0), this.Y(x0, y0), this.X(x1, y1), this.Y(x1, y1), w, 99, 99, c, a, a1, add); }
  private seg(x0: number, y0: number, x1: number, y1: number, w: number, j0: number, j1: number, c: Color, a: number, a1: number, add: number): this { if (a <= 0.001 && a1 <= 0.001) return this; const top = Math.max(a, 1e-4), o = this.slot(SEG), b = this.buf; b[o] = x0; b[o + 1] = y0; b[o + 2] = x1; b[o + 3] = y1; b[o + 4] = w / 2; b[o + 5] = j0; b[o + 6] = j1; b[o + 7] = a1 / top; this.paint(o, c, top, add); return this; }
  /** Polyline. `a` and `c` may vary along it: they get the point number and its share of the way. */
  path(p: Poly, w: number, c: Color | ((t: number, i: number) => Color) = 'ice', a: number | ((t: number, i: number) => number) = 1, closed = false, add = 0): this {
    const n = p.length; if (n < 2) return this; const q = p.map(([x, y]) => [this.X(x, y), this.Y(x, y)] as [number, number]), m = closed ? n : n - 1, dir: number[] = []; for (let i = 0; i < m; i++) { const s = q[i]!, e = q[(i + 1) % n]!; dir.push(Math.atan2(e[1] - s[1], e[0] - s[0])); }
    const mid = (i: number, j: number): number => { let d = dir[j]! - dir[i]!; d -= Math.round(d / TAU) * TAU; return dir[i]! + d / 2; }, al = typeof a === 'function' ? a : (): number => a, co = typeof c === 'function' ? c : (): Color => c;
    for (let i = 0; i < m; i++) { const s = q[i]!, e = q[(i + 1) % n]!; if (Math.abs(s[0] - e[0]) + Math.abs(s[1] - e[1]) < 1e-4) continue; const j0 = i > 0 ? mid(i - 1, i) : closed ? mid(m - 1, 0) : 99, j1 = i < m - 1 ? mid(i, i + 1) : closed ? mid(m - 1, 0) : 99; this.seg(s[0], s[1], e[0], e[1], w, j0, j1, co(i / m, i), al(i / m, i), al((i + 1) / m, i + 1), add); }
    return this;
  }
  arc(x: number, y: number, r: number, w: number, c: Color = 'ice', a: number | ((t: number) => number) = 1, from = 0, to = TAU, add = 0): this { const span = Math.abs(to - from), full = span >= TAU - 1e-6, n = Math.max(6, Math.min(360, Math.ceil((span * Math.sqrt(Math.max(4, r * this.S))) * 1.7))), p: Poly = []; for (let i = 0; i < (full ? n : n + 1); i++) { const t = from + ((to - from) * i) / n; p.push([x + Math.cos(t) * r, y + Math.sin(t) * r]); } return this.path(p, w, c, a, full, add); }
  dash(x0: number, y0: number, x1: number, y1: number, w: number, c: Color, a = 1, on = 10, off = 8, shift = 0): this { const l = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / l, uy = (y1 - y0) / l, P = on + off; for (let s = -(((shift % P) + P) % P); s < l; s += P) { const a0 = Math.max(0, s), a1 = Math.min(l, s + on); if (a1 > a0) this.line(x0 + ux * a0, y0 + uy * a0, x0 + ux * a1, y0 + uy * a1, w, c, a); } return this; }
  disc(x: number, y: number, r: number, c: Color = 'ice', a = 1, hole = 0, add = 0): this { if (a <= 0.001 || r <= 0) return this; const o = this.slot(DISC), b = this.buf, s = this.S; b[o] = this.X(x, y); b[o + 1] = this.Y(x, y); b[o + 2] = r * s; b[o + 3] = hole * s; b[o + 4] = 0; this.paint(o, c, a, add); return this; }
  /** Soft light around a point. */
  halo(x: number, y: number, r: number, c: Color = 'cyan', a = 0.5, k = 5): this { if (a <= 0.001) return this; const o = this.slot(DISC), b = this.buf; b[o] = this.X(x, y); b[o + 1] = this.Y(x, y); b[o + 2] = r * this.S; b[o + 3] = 0; b[o + 4] = k; this.paint(o, c, a, 1); return this; }
  /** Rectangle by centre and size; `stroke` draws only its frame. */
  box(x: number, y: number, w: number, h: number, c: Color = 'ice', a = 1, t: { rot?: number; rad?: number; stroke?: number; add?: number } = {}): this { if (a <= 0.001) return this; const o = this.slot(BOX), b = this.buf, s = this.S; b[o] = this.X(x, y); b[o + 1] = this.Y(x, y); b[o + 2] = (w / 2) * s; b[o + 3] = (h / 2) * s; b[o + 4] = 0; b[o + 5] = (t.rad ?? 0) * s; b[o + 6] = (t.stroke ?? 0) / 2; b[o + 7] = 0; b[o + 16] = (t.rot ?? 0) + this.R; this.paint(o, c, a, t.add ?? 0); return this; }
  /** Filled convex polygon. */
  fill(p: Poly, c: Color = 'ice', a = 1, add = 0): this { if (a <= 0.001) return this; const q = p.map(([x, y]) => [this.X(x, y), this.Y(x, y)] as [number, number]), n = q.length; for (let i = 1; i < n - 1; i++) { const o = this.slot(TRI), b = this.buf; b[o] = q[0]![0]; b[o + 1] = q[0]![1]; b[o + 2] = q[i]![0]; b[o + 3] = q[i]![1]; b[o + 4] = q[i + 1]![0]; b[o + 5] = q[i + 1]![1]; b[o + 6] = (i === 1 ? 1 : 0) + 2 + (i === n - 2 ? 4 : 0); this.paint(o, c, a, add); } return this; }
  // ---- pictures ----
  /** Draws a convex piece of a picture: `src` are its corners in the picture (0…1, top left first), `dst` the same corners on the board. */
  piece(t: FieldTex, src: Poly, dst: Poly, o: { a?: number; tint?: Color; /** keep only the brightness, in this colour */ mono?: Color; add?: number } = {}): this {
    if ((o.a ?? 1) <= 0.001 || src.length < 3) return this; if (this.picTex !== t.tex) { this.flush(); this.picTex = t.tex; } const q = dst.map(([x, y]) => [this.X(x, y), this.Y(x, y)] as [number, number]), n = q.length, det = (i: number, j: number): number => (q[i]![0] - q[0]![0]) * (q[j]![1] - q[0]![1]) - (q[i]![1] - q[0]![1]) * (q[j]![0] - q[0]![0]); let bi = 1, bj = 2, best = 0; for (let i = 1; i < n; i++) for (let j = i + 1; j < n; j++) { const d = Math.abs(det(i, j)); if (d > best) { best = d; bi = i; bj = j; } } if (best < 1e-3) return this;
    const D = det(bi, bj), ax = q[bi]![0] - q[0]![0], ay = q[bi]![1] - q[0]![1], bx = q[bj]![0] - q[0]![0], by = q[bj]![1] - q[0]![1], map = (k: 0 | 1): [number, number, number] => { const p = src[bi]![k] - src[0]![k], r = src[bj]![k] - src[0]![k], x = (p * by - r * ay) / D, y = (r * ax - p * bx) / D; return [x, y, src[0]![k] - x * q[0]![0] - y * q[0]![1]]; }, U = map(0), V = map(1);
    for (let i = 1; i < n - 1; i++) { const z = this.slot(PIC), b = this.buf; b[z] = q[0]![0]; b[z + 1] = q[0]![1]; b[z + 2] = q[i]![0]; b[z + 3] = q[i]![1]; b[z + 4] = q[i + 1]![0]; b[z + 5] = q[i + 1]![1]; b[z + 6] = U[0]; b[z + 7] = U[1]; b[z + 16] = U[2]; b[z + 17] = V[0]; b[z + 18] = V[1]; b[z + 19] = V[2]; this.paint(z, o.mono ?? o.tint ?? [1, 1, 1], o.a ?? 1, o.add ?? 0, (i === 1 ? 1 : 0) + 2 + (i === n - 2 ? 4 : 0) + (o.mono ? 8 : 0)); } return this;
  }
  /** A whole picture, by centre and width; its height follows the frame's shape. */
  photo(t: FieldTex, x: number, y: number, w: number, o: { a?: number; tint?: Color; mono?: Color; add?: number; rot?: number; h?: number } = {}): this { const h = o.h ?? (w * H) / W, c = Math.cos(o.rot ?? 0), s = Math.sin(o.rot ?? 0), U: Poly = [[0, 0], [1, 0], [1, 1], [0, 1]]; return this.piece(t, U, U.map(([u, v]) => { const X = (u - 0.5) * w, Y = (v - 0.5) * h; return [x + X * c - Y * s, y + X * s + Y * c] as [number, number]; }), o); }
  // ---- type ----
  private cell(f: FaceId, ch: string): Cell | null {
    const key = f + ch, got = this.cells.get(key); if (got) return got; const o = outline(f, ch); if (!o.path) return null;
    const R = FACES[f].res, pad = Math.ceil(R * 0.11), w = Math.ceil((o.x1 - o.x0) * R) + pad * 2 + 1, h = Math.ceil((o.y1 - o.y0) * R) + pad * 2 + 1, cv = this.cv; cv.width = w; cv.height = h; const g = cv.getContext('2d', { willReadFrequently: true })!; g.setTransform(R / 1000, 0, 0, -R / 1000, pad - o.x0 * R, pad - o.y0 * R); g.fillStyle = INK.ice.length ? '#EAF7FF' : ''; g.fill(new Path2D(o.path.replace(/Z/g, 'Z ')));
    const px = g.getImageData(0, 0, w, h).data, n = w * h, out = new Float64Array(n), inn = new Float64Array(n), half = new Uint16Array(n), BIG = 1e10; for (let i = 0; i < n; i++) { const a = px[i * 4 + 3]! / 255; if (a >= 1) { out[i] = 0; inn[i] = BIG; } else if (a <= 0) { out[i] = BIG; inn[i] = 0; } else { const d = 0.5 - a; out[i] = d > 0 ? d * d : 0; inn[i] = d < 0 ? d * d : 0; } }
    edt(out, w, h); edt(inn, w, h); for (let i = 0; i < n; i++) half[i] = toHalf((Math.sqrt(out[i]!) - Math.sqrt(inn[i]!)) / R);
    if (this.ax + w + 1 > this.AS) { this.ax = 1; this.ay += this.row + 1; this.row = 0; } if (this.ay + h > this.AS) throw new Error('glyph atlas is full'); const gl = this.gl; gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.atlas); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 2); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texSubImage2D(gl.TEXTURE_2D, 0, this.ax, this.ay, w, h, gl.RED, gl.HALF_FLOAT, half);
    const A = this.AS, c: Cell = { u0: this.ax / A, v0: this.ay / A, u1: (this.ax + w) / A, v1: (this.ay + h) / A, cx: (w / 2 - pad) / R + o.x0, cy: (h / 2 - pad) / R + o.y0, hw: w / 2 / R, hh: h / 2 / R }; this.ax += w + 1; this.row = Math.max(this.row, h); this.cells.set(key, c); return c;
  }
  /** Draws a laid-out text with its anchor at (x, y), one glyph at a time. */
  type(l: Layout, x: number, y: number, t: Omit<TextOpt, 'size'> = {}): this {
    const S = this.S, R0 = this.R, rot = t.rot ?? 0, co = Math.cos(rot), si = Math.sin(rot), n = l.glyphs.length;
    for (const g of l.glyphs) {
      const m = t.per?.(g, n) ?? {}, a = (t.a ?? 1) * (m.a ?? 1); if (m.skip || a <= 0.002) continue; const c = this.cell(g.face, g.ch); if (!c) continue;
      const k = m.scale ?? 1, r = (m.rot ?? 0) + rot, gx = g.x + ((g.o.x0 + g.o.x1) / 2) * l.size, gy = g.y + ((g.o.y0 + g.o.y1) / 2) * l.size, ex = (c.cx - (g.o.x0 + g.o.x1) / 2) * l.size * k, ey = (c.cy - (g.o.y0 + g.o.y1) / 2) * l.size * k, cr = Math.cos(r), sr = Math.sin(r), px = x + gx * co - gy * si + (m.dx ?? 0) + ex * cr - ey * sr, py = y + gx * si + gy * co + (m.dy ?? 0) + ex * sr + ey * cr, o = this.slot(GLYPH), b = this.buf, em = l.size * k * S;
      b[o] = this.X(px, py); b[o + 1] = this.Y(px, py); b[o + 2] = c.hw * em; b[o + 3] = c.hh * em; b[o + 4] = c.u0; b[o + 5] = c.v0; b[o + 6] = c.u1; b[o + 7] = c.v1; b[o + 16] = r + R0; b[o + 17] = (t.bold ?? 0) * em * 0.5; b[o + 18] = em; b[o + 19] = (m.outline ?? t.outline ?? 0) / 2; this.paint(o, m.color ?? t.color ?? 'ice', a, t.add ?? 0);
    }
    return this;
  }
  text(s: string, x: number, y: number, t: TextOpt): Layout { const l = layout(s, t); this.type(l, x, y, t); return l; }
  warm(f: FaceId, s: string): void { for (const ch of s) { const o = outline(f, ch); if (o.path) this.cell(FACES[f].data.g[ch] ? f : f === 's6' || f === 'm6' ? 'm6' : 'm4', ch); } }
  // ---- figure ----
  /** Places the drawn figure. `line` contour, `inner` drawing inside it, `fill` body: 0 hollow, 1 hides what is behind. */
  figure(f: FigDraw, o: { color?: Color; a?: number; line?: number; inner?: number; fill?: number; tint?: number; reveal?: number; add?: number } = {}): this { if ((o.a ?? 1) <= 0.001) return this; this.flush(); this.figTex = f.tex; const i = this.slot(FIG), b = this.buf, s = this.S; b[i] = this.X(f.x, f.y); b[i + 1] = this.Y(f.x, f.y); b[i + 2] = f.hw * s; b[i + 3] = f.hh * s; b[i + 4] = o.line ?? 1; b[i + 5] = o.inner ?? 0.5; b[i + 6] = o.fill ?? 1; b[i + 7] = o.reveal ?? 1; b[i + 16] = this.R; b[i + 17] = f.flip ? 1 : 0; b[i + 18] = o.tint ?? 0; b[i + 19] = 0; this.paint(i, o.color ?? 'ice', o.a ?? 1, o.add ?? 0); this.flush(); return this; }
  // ---- whole-picture patterns ----
  /** Runs a fragment program over a rectangle of the board; `p` is the board position. It must set `vec4 c` (colour, alpha). */
  field(body: string, u: Record<string, number | readonly number[] | FieldTex> = {}, o: { x?: number; y?: number; w?: number; h?: number; a?: number; add?: number } = {}): this {
    this.flush(); const gl = this.gl; let f = this.fields.get(body); if (!f) { const names = Object.entries(u).map(([k, v]) => `uniform ${typeof v === 'number' ? 'float' : 'tex' in v ? 'sampler2D' : 'vec' + v.length} ${k};`).join(''); const pr = program(gl, HEAD + `layout(location=0) in vec2 q; uniform vec4 uR; uniform vec3 uV; out vec2 p; void main(){ p=uR.xy+q*uR.zw; gl_Position=vec4(p.x/uV.x*2.-1.,1.-p.y/uV.y*2.,0.,1.); }`, HEAD + `in vec2 p; uniform vec3 uV; uniform vec2 uA; ${names} out vec4 o; ${body.includes('void main') ? body : `void main(){ vec4 c=vec4(0.); ${body} o=vec4(c.rgb*c.a*uA.x,c.a*uA.x*(1.-uA.y)); }`}`); f = { p: pr, u: new Map() }; this.fields.set(body, f); }
    const at = (k: string): WebGLUniformLocation | null => { if (!f!.u.has(k)) f!.u.set(k, gl.getUniformLocation(f!.p, k)); return f!.u.get(k)!; }; gl.useProgram(f.p); gl.bindVertexArray(this.vao); gl.uniform4f(at('uR'), o.x ?? 0, o.y ?? 0, o.w ?? W, o.h ?? H); gl.uniform3f(at('uV'), W, H, this.px); gl.uniform2f(at('uA'), (o.a ?? 1) * this.m[6]!, o.add ?? 0);
    let unit = 2; for (const [k, v] of Object.entries(u)) { if (typeof v === 'number') gl.uniform1f(at(k), v); else if ('tex' in v) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v.tex); gl.uniform1i(at(k), unit++); } else if (v.length === 2) gl.uniform2fv(at(k), v as number[]); else if (v.length === 3) gl.uniform3fv(at(k), v as number[]); else gl.uniform4fv(at(k), v as number[]); }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); for (let i = 1; i <= 5; i++) gl.vertexAttribPointer(i, 4, gl.FLOAT, false, F * 4, (i - 1) * 16); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 1); return this;
  }
}

/** A program that is being compiled while other things go on. */
export interface Early { /** ready to be looked at without a pause */ done(): boolean; /** waits if need be, and throws when it did not work */ check(): WebGLProgram }
export function begin(gl: WebGL2RenderingContext, vs: string, fs: string): Early {
  const side = gl.getExtension('KHR_parallel_shader_compile') as { COMPLETION_STATUS_KHR: number } | null, p = gl.createProgram()!, sh = ([[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const).map(([t, s]) => { const h = gl.createShader(t)!; gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); return h; }); gl.linkProgram(p);
  return { done: () => !side || !!gl.getProgramParameter(p, side.COMPLETION_STATUS_KHR), check: () => { if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('shader: ' + (sh.map((h) => gl.getShaderInfoLog(h)).join('') || gl.getProgramInfoLog(p)) + '\n' + fs.slice(-900)); return p; } };
}
export function program(gl: WebGL2RenderingContext, vs: string, fs: string): WebGLProgram {
  const p = gl.createProgram()!; for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) { const h = gl.createShader(t)!; gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error('shader: ' + gl.getShaderInfoLog(h) + '\n' + s.slice(-900)); gl.attachShader(p, h); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('program: ' + gl.getProgramInfoLog(p)); return p;
}
const f32 = new Float32Array(1), u32 = new Uint32Array(f32.buffer);
const toHalf = (v: number): number => { f32[0] = v; const x = u32[0]!, s = (x >>> 16) & 0x8000, e = ((x >>> 23) & 255) - 112, m = x & 0x7fffff; return e <= 0 ? (e < -10 ? s : s | (((m | 0x800000) >> (14 - e)))) : e >= 31 ? s | 0x7bff : s | (e << 10) | (m >> 13); };
/** Exact squared distance transform, one axis after the other. */
function edt(g: Float64Array, w: number, h: number): void {
  const n = Math.max(w, h), v = new Int32Array(n), z = new Float64Array(n + 1), f = new Float64Array(n);
  const run = (off: number, st: number, len: number): void => { for (let i = 0; i < len; i++) f[i] = g[off + i * st]!; let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20; for (let q = 1; q < len; q++) { let s: number; do { const r = v[k]!; s = (f[q]! - f[r]! + q * q - r * r) / (q - r) / 2; } while (s <= z[k]! && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = 1e20; } k = 0; for (let q = 0; q < len; q++) { while (z[k + 1]! < q) k++; const r = v[k]!; g[off + q * st] = f[r]! + (q - r) * (q - r); } };
  for (let x = 0; x < w; x++) run(x, w, h); for (let y = 0; y < h; y++) run(y * w, 1, w);
}
