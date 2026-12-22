import { layout, textPolys, type FaceId, faceFor, outline } from '../type/font';
import type { Color, Gfx } from './exports';

/** Space: a camera that can be anywhere, and what every 3D scene shares. Units are metres; y is up. */
export type V3 = readonly [number, number, number];
export interface Eye { pos: V3; at: V3; up?: V3; /** turn around the viewing direction */ roll?: number; /** vertical opening in degrees */ fov?: number }
export interface Lens { o: V3; x: V3; y: V3; z: V3; f: number }
export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const lens = (e: Eye): Lens => {
  const z = unit(add(e.at, e.pos, -1)); let u: V3 = e.up ?? [0, 1, 0]; if (Math.abs(dot(z, unit(u))) > 0.99999) u = [0, 0, -1]; const x0 = unit(cross(z, u)), y0 = cross(x0, z), r = e.roll ?? 0, c = Math.cos(r), s = Math.sin(r);
  return { o: e.pos, z, x: add([x0[0] * c, x0[1] * c, x0[2] * c], y0, s), y: add([y0[0] * c, y0[1] * c, y0[2] * c], x0, -s), f: 1 / Math.tan(((e.fov ?? 60) * Math.PI) / 360) };
};
/** Where a point of space lands on the board: x, y, board px per metre, distance along the view. */
export const onBoard = (l: Lens, p: V3): [number, number, number, number] | null => { const d = add(p, l.o, -1), z = dot(d, l.z); if (z < 0.02) return null; const k = (540 * l.f) / z; return [960 + dot(d, l.x) * k, 540 - dot(d, l.y) * k, k, z]; };

/** A smooth curve through keys `[t, …values]`: exact at the keys, no kinks, any number of values. */
export function track<N extends number[]>(keys: readonly (readonly [number, ...N])[]): (t: number) => N {
  const n = keys.length, m = keys[0]!.length - 1, slope = keys.map((_, i) => Array.from({ length: m }, (_, j) => { const a = keys[Math.max(0, i - 1)]!, b = keys[Math.min(n - 1, i + 1)]!, k = keys[i]!; if (i === 0 || i === n - 1) return i === 0 ? (b[j + 1]! - k[j + 1]!) / (b[0] - k[0]) : (k[j + 1]! - a[j + 1]!) / (k[0] - a[0]); const h0 = k[0] - a[0], h1 = b[0] - k[0], s0 = (k[j + 1]! - a[j + 1]!) / h0, s1 = (b[j + 1]! - k[j + 1]!) / h1; return (s0 * h1 + s1 * h0) / (h0 + h1); }));
  return (t) => { let i = 0; while (i < n - 2 && t >= keys[i + 1]![0]) i++; const a = keys[i]!, b = keys[i + 1]!, h = b[0] - a[0], u = Math.min(1, Math.max(0, (t - a[0]) / h)), u2 = u * u, u3 = u2 * u; return Array.from({ length: m }, (_, j) => (2 * u3 - 3 * u2 + 1) * a[j + 1]! + (u3 - 2 * u2 + u) * h * slope[i]![j]! + (-2 * u3 + 3 * u2) * b[j + 1]! + (u3 - u2) * h * slope[i + 1]![j]!) as N; };
}
/** A straight glowing edge in space, drawn as crisp vector pieces that get thinner with distance; `w` in metres. */
export function wire(g: Gfx, l: Lens, a: V3, b: V3, w: number, color: Color, alpha: number, o: { min?: number; max?: number; fog?: number; add?: number; cut?: number } = {}): void {
  const za = dot(add(a, l.o, -1), l.z), zb = dot(add(b, l.o, -1), l.z), N = 0.06; if (za < N && zb < N) return; let p = a, q = b; if (za < N) p = add(a, add(b, a, -1), (N - za) / (zb - za)); if (zb < N) q = add(b, add(a, b, -1), (N - zb) / (za - zb));
  const n = o.cut ?? 6; let A = onBoard(l, p); for (let i = 1; i <= n; i++) { const m = add(p, add(q, p, -1), i / n), B = onBoard(l, m); if (A && B) { const k = (A[2] + B[2]) / 2, z = (A[3] + B[3]) / 2, x = Math.min(o.max ?? 60, w * k), t = Math.max(o.min ?? 0.9, x); if (Math.min(A[0], B[0]) < 2100 && Math.max(A[0], B[0]) > -180 && Math.min(A[1], B[1]) < 1260 && Math.max(A[1], B[1]) > -180) g.line(A[0], A[1], B[0], B[1], t, color, alpha * Math.min(1, Math.max(0.25, x / (o.min ?? 0.9))) * Math.exp(-z * (o.fog ?? 0)), undefined, o.add ?? 0); } A = B; }
}
export const EYE = `uniform vec3 Ro,Cx,Cy,Cz; uniform float Cf;`;
/** Shared by all scenes. `foot(t)`: size of one output pixel at distance t. */
export const LIB = /* glsl */ `
uniform sampler2D FG; uniform vec4 Fp; uniform vec3 Fx,Fy;
float foot(float t){ return max(t,.01)*uV.z/(540.*Cf); }
float ln(float d,float w,float q){ float e=q*.75,W=max(w,e); return (1.-smoothstep(W-e,W+e,abs(d)))*min(1.,w/e); }
/** Lines every s metres, w wide, that fade into an even tone when they get finer than the picture. */
float rule(float x,float s,float w,float q){ float d=abs(fract(x/s+.5)-.5)*s; return mix(ln(d,w,q),min(1.,2.*w/s),smoothstep(.3,.6,q/s)); }
float mesh(vec2 x,float s,float w,vec2 q){ float a=rule(x.x,s,w,q.x),b=rule(x.y,s,w,q.y); return a+b-a*b; }
float bx(vec3 p,vec3 b){ vec3 q=abs(p)-b; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.); }
float bx(vec2 p,vec2 b){ vec2 q=abs(p)-b; return length(max(q,0.))+min(max(q.x,q.y),0.); }
float thick(float d,float z,float h){ vec2 w=vec2(d,abs(z)-h); return min(max(w.x,w.y),0.)+length(max(w,0.)); }
/** Signed distance to a word, in em; q is measured from the middle of the word. */
float word(sampler2D T,vec2 B,vec2 q){ vec2 e=max(abs(q)-B*.5+.02,0.); return texture(T,clamp(vec2(q.x,-q.y)/B+.5,.002,.998)).r+length(e); }
/** One sign of the type case: ch = its number, q in -.5…+.5. */
float sign1(sampler2D T,float ch,vec2 q){ vec2 c=vec2(mod(ch,8.),floor(ch/8.)); return texture(T,(c+clamp(vec2(q.x,-q.y)+.5,.03,.97))/8.).r; }
vec3 bez(vec3 a){ return a; }
/** The person: a flat picture that always faces the eye. Contour, inner lines, inside; distance. */
vec4 body(vec3 ro,vec3 rd,vec3 nx,vec3 ny){ vec3 n=cross(nx,ny); float d=dot(rd,n); vec4 no=vec4(0.,0.,0.,1e9); if(abs(d)<1e-4) return no; float t=dot(Fp.xyz-ro,n)/d; if(t<=0.) return no; vec3 q=ro+rd*t-Fp.xyz; vec2 u=vec2(dot(q,nx),dot(q,ny))/Fp.w+.5; if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) return no; return vec4(texture(FG,u).rgb,t); }
/** Lays the person over what is behind: dark inside, bright outline. */
vec3 wear(vec3 c,vec4 b,vec3 ink,float fill){ c=mix(c,DEEP*.7,b.z*fill); return mix(c,ink,sat(b.x+b.y*.45)); }
`;

/** Signed distance picture of a word: metres are em, the middle of the ink sits in the middle. */
export function wordShape(text: string, face: FaceId, track: number, res = 88): { w: number; h: number; v: Float32Array; box: [number, number] } {
  const l = layout(text, { size: res, face, track, align: 'l' }), pad = Math.round(res * 0.42), w = Math.ceil(l.x1 - l.x0) + 2 * pad, h = Math.ceil(l.y1 - l.y0) + 2 * pad, c = new OffscreenCanvas(w, h), g = c.getContext('2d', { willReadFrequently: true })!; g.fillStyle = '#fff'; g.beginPath(); for (const p of textPolys(l, pad - l.x0, pad - l.y0)) { p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); } g.fill('nonzero'); return { w, h, v: signed(g.getImageData(0, 0, w, h).data, w, h, res), box: [w / res, h / res] };
}
/** 64 signs in an 8 × 8 case, each in a square cell, distances in cells. */
export function caseShape(chars: string, face: FaceId = 'm6', cell = 64): { w: number; h: number; v: Float32Array } {
  const n = cell * 8, c = new OffscreenCanvas(n, n), g = c.getContext('2d', { willReadFrequently: true })!; g.fillStyle = '#fff'; [...chars].slice(0, 64).forEach((ch, i) => { if (ch === ' ') return; const o = outline(faceFor(face, ch), ch), s = Math.min(cell * 0.92, (cell * 0.8) / Math.max(0.3, o.x1 - o.x0), (cell * 0.8) / Math.max(0.3, o.y1 - o.y0)), x = (i % 8) * cell + cell / 2 - ((o.x0 + o.x1) / 2) * s, y = Math.floor(i / 8) * cell + cell / 2 - ((o.y0 + o.y1) / 2) * s; g.beginPath(); for (const p of o.polys) { p.forEach(([a, b], k) => (k ? g.lineTo(x + a * s, y + b * s) : g.moveTo(x + a * s, y + b * s))); g.closePath(); } g.fill('nonzero'); });
  return { w: n, h: n, v: signed(g.getImageData(0, 0, n, n).data, n, n, cell) };
}
function signed(px: Uint8ClampedArray, w: number, h: number, unitPx: number): Float32Array {
  const n = w * h, out = new Float64Array(n), inn = new Float64Array(n), v = new Float32Array(n), BIG = 1e10; for (let i = 0; i < n; i++) { const a = px[i * 4 + 3]! / 255; if (a >= 1) { out[i] = 0; inn[i] = BIG; } else if (a <= 0) { out[i] = BIG; inn[i] = 0; } else { const d = 0.5 - a; out[i] = d > 0 ? d * d : 0; inn[i] = d < 0 ? d * d : 0; } }
  squares(out, w, h); squares(inn, w, h); for (let i = 0; i < n; i++) v[i] = clampTo((Math.sqrt(out[i]!) - Math.sqrt(inn[i]!)) / unitPx, 8); return v;
}
const clampTo = (x: number, m: number): number => (x > m ? m : x < -m ? -m : x);
function squares(g: Float64Array, w: number, h: number): void {
  const n = Math.max(w, h), v = new Int32Array(n), z = new Float64Array(n + 1), f = new Float64Array(n);
  const run = (off: number, st: number, len: number): void => { for (let i = 0; i < len; i++) f[i] = g[off + i * st]!; let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20; for (let q = 1; q < len; q++) { let s: number; do { const r = v[k]!; s = (f[q]! - f[r]! + q * q - r * r) / (q - r) / 2; } while (s <= z[k]! && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = 1e20; } k = 0; for (let q = 0; q < len; q++) { while (z[k + 1]! < q) k++; const r = v[k]!; g[off + q * st] = f[r]! + (q - r) * (q - r); } };
  for (let x = 0; x < w; x++) run(x, w, h); for (let y = 0; y < h; y++) run(y * w, 1, w);
}

/** Second pass: smooths the edges of what stands still and streaks what the camera flies past. A negative distance marks things that travel with the camera. */
export const DEVELOP = /* glsl */ `in vec2 uv; uniform sampler2D A; uniform vec3 Uv; uniform vec3 Po,Px,Py,Pz; uniform float Pf; uniform vec4 K; uniform vec4 S; ${EYE} out vec4 o;
const vec3 LU=vec3(.3,.59,.11);
vec3 crisp(vec2 u){ if(S.z>.99){ vec2 e=S.xy; vec3 m=texture(A,u).rgb; float a=dot(texture(A,u+vec2(-1.,-1.)*e).rgb,LU),b=dot(texture(A,u+vec2(1.,-1.)*e).rgb,LU),c=dot(texture(A,u+vec2(-1.,1.)*e).rgb,LU),d=dot(texture(A,u+vec2(1.,1.)*e).rgb,LU),q=dot(m,LU),lo=min(q,min(min(a,b),min(c,d))),hi=max(q,max(max(a,b),max(c,d))); if(hi-lo<.03) return m; vec2 v=vec2(-((a+b)-(c+d)),(a+c)-(b+d)); float k=1./(min(abs(v.x),abs(v.y))+max((a+b+c+d)*.03125,.0078)); v=clamp(v*k,-8.,8.)*e; vec3 f=.5*(texture(A,u-v*.16667).rgb+texture(A,u+v*.16667).rgb),g=f*.5+.25*(texture(A,u-v*.5).rgb+texture(A,u+v*.5).rgb); float l=dot(g,LU); return l<lo||l>hi?f:g; }
  vec2 R=1./S.xy,p=u*R-.5,i=floor(p),f=p-i,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2,t0=(i-.5)*S.xy,t1=(i+.5+w2/w)*S.xy,t3=(i+2.5)*S.xy; vec3 r=texture(A,vec2(t1.x,t0.y)).rgb*w.x*w0.y+texture(A,vec2(t0.x,t1.y)).rgb*w0.x*w.y+texture(A,t1).rgb*w.x*w.y+texture(A,vec2(t3.x,t1.y)).rgb*w3.x*w.y+texture(A,vec2(t1.x,t3.y)).rgb*w.x*w3.y; return max(r/(w.x*w0.y+w0.x*w.y+w.x*w.y+w3.x*w.y+w.x*w3.y),0.); }
void main(){ vec2 p=vec2(uv.x*1920.,(1.-uv.y)*1080.),s=(p-vec2(960.,540.))/540.; vec3 rd=normalize(Cx*s.x-Cy*s.y+Cz*Cf); vec4 c=texture(A,uv); vec2 v=vec2(0.);
  if(c.a>0.&&K.y>0.){ vec3 P=Ro+rd*c.a-Po; float z=dot(P,Pz); if(z>.01) v=(p-(vec2(dot(P,Px),-dot(P,Py))/z*Pf*540.+vec2(960.,540.)))*K.y; }
  float L=length(v); if(L>K.z) v*=K.z/L; vec3 q;
  if(L<1.2) q=crisp(uv); else { float j=h3(vec3(gl_FragCoord.xy,K.w))-.5,n=0.; vec3 sum=vec3(0.); for(int i=0;i<12;i++){ vec2 u=uv+(float(i)+.5+j-6.)/12.*v*vec2(1./1920.,-1./1080.); vec4 e=texture(A,clamp(u,.0005,.9995)); float g=e.a<0.?0.:1.; sum+=e.rgb*g; n+=g; } q=n>0.?sum/n:c.rgb; if(L<3.) q=mix(crisp(uv),q,(L-1.2)/1.8); }
  o=vec4(q*K.x,K.x); }`;
