import * as THREE from 'three';
import type { Scene } from '../film';
import { HEAD, VHEAD } from '../gfx/glsl';
import { aim, fit, type Shot, type Stage } from '../gfx/stage';
import { bars, beats, pulse } from '../core/timeline';
import { hash2, mix, smooth } from '../core/math';
import { track } from '../core/track';
import { energy } from '../core/energy';
import { character, NIGHT } from '../character/character';
import { act, alive, P } from '../character/poses';
import { pose, type Pose } from '../character/rig';

// A chip the size of a continent. Its streets are cut out of a block of towers, and from high enough they read as the name of the song.
export const TITLE = 'world.execute(me);';
const NX = 320, NZ = 64, CELL = 2.2, TX = 1280, TZ = 256; // cells; mask pixels (4 per cell)
interface Mask { sdf: Float32Array; tex: THREE.DataTexture; me: [number, number] }
/** Signed distance to the letters, in mask pixels (negative inside), and the place of "me". */
function mask(): Mask {
  const c = document.createElement('canvas'); c.width = TX; c.height = TZ; const g = c.getContext('2d', { willReadFrequently: true })!; g.fillStyle = '#000'; g.fillRect(0, 0, TX, TZ); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.font = '700 118px "JetBrains Mono",monospace'; const w = g.measureText(TITLE).width, x0 = (TX - w) / 2; g.fillText(TITLE, x0, TZ * 0.52);
  const a = g.measureText('world.execute(').width, m = g.measureText('me').width, px = g.getImageData(0, 0, TX, TZ).data, n = TX * TZ, INF = 1e9;
  const edt = (inside: boolean): Float32Array => { // exact distance transform, one axis after the other
    const f = new Float32Array(n); for (let i = 0; i < n; i++) f[i] = (px[i * 4]! > 127) === inside ? 0 : INF;
    const run = (len: number, get: (i: number) => number, set: (i: number, v: number) => void): void => { const v = new Int32Array(len), z = new Float64Array(len + 1), d = new Float64Array(len); for (let i = 0; i < len; i++) d[i] = get(i); let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF; for (let q = 1; q < len; q++) { let s = 0; do { const r = v[k]!; s = (d[q]! + q * q - d[r]! - r * r) / (2 * q - 2 * r); } while (s <= z[k]! && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = INF; } k = 0; for (let q = 0; q < len; q++) { while (z[k + 1]! < q) k++; const r = v[k]!; set(q, (q - r) * (q - r) + d[r]!); } };
    for (let x = 0; x < TX; x++) run(TZ, (i) => f[i * TX + x]!, (i, v) => { f[i * TX + x] = v; }); for (let y = 0; y < TZ; y++) run(TX, (i) => f[y * TX + i]!, (i, v) => { f[y * TX + i] = v; }); return f;
  };
  const A = edt(true), B = edt(false), sdf = new Float32Array(n), half = new Uint16Array(n); for (let i = 0; i < n; i++) { sdf[i] = Math.sqrt(A[i]!) - Math.sqrt(B[i]!); half[i] = THREE.DataUtils.toHalfFloat(sdf[i]!); }
  const tex = new THREE.DataTexture(half, TX, TZ, THREE.RedFormat, THREE.HalfFloatType); tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true; return { sdf, tex, me: [(x0 + a + m / 2 - TX / 2) * CELL / 4, 0] };
}
const VERT = /* glsl */ `in vec3 position; in vec3 normal; in vec4 aBox; in vec4 aRnd; uniform mat4 viewMatrix; uniform mat4 projectionMatrix; uniform vec4 uRise; uniform vec4 uG; uniform vec3 uMe; out vec3 vL; out vec3 vN; out vec3 vW; flat out vec4 vR; flat out vec3 vB;
void main(){ float h=aBox.z*smoothstep(-1.5,2.,length(aBox.xy-uMe.xz)-max(uG.y,7.))*mix(1.,.55+.9*sin(aRnd.z*40.+aBox.x*.03-uRise.y)*.5+.5,uRise.x); vec3 b=vec3(aRnd.x,h,aRnd.y),l=vec3(position.x*b.x,(position.y+.5)*h,position.z*b.z),p=vec3(aBox.x,0.,aBox.y)+l; vB=b; vL=l; vN=normal; vW=p; vR=vec4(aRnd.zw,aBox.w,aBox.x); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
const FRAG = /* glsl */ `in vec3 vL; in vec3 vN; in vec3 vW; flat in vec4 vR; flat in vec3 vB; uniform vec3 cameraPosition; uniform float T; uniform vec4 uP; uniform vec3 uMe; out vec4 o;
void main(){ vec3 N=normalize(vN),V=cameraPosition-vW; float d=length(V); V/=d; float c=abs(dot(N,V)); vec3 col=vec3(.0016,.0015,.0024); bool top=vL.y>vB.y-.001; float near=exp(-max(vR.z,0.)*.22);
 bool sx=abs(vL.x)>vB.x*.4999; float side=sx?vL.z:vL.x; float run=exp(-abs(fract((vW.x+vR.z*2.)*.0045-uP.y)-.5)*18.);
 if(!top){ col+=mix(ME,HOT,near*.18)*near*exp(-vL.y*.38)*(.30+.9*uP.x+1.3*run); vec2 g=vec2(side*3.4+20.,vL.y*2.2),w=fwidth(g),id=floor(g),f=abs(fract(g)-.5); float on=step(.86,h2(id+floor(vR.x*997.)*vec2(1.,3.))); float a=smoothstep(.36+w.x,.36-w.x,f.x)*smoothstep(.24+w.y,.24-w.y,f.y); col+=mix(ME,HOT,vR.y*.4)*on*mix(a,.35,sat(max(w.x,w.y)-.4))*.45*sat(1.5-max(w.x,w.y)); float dots=smoothstep(.10,.03,abs(side))*step(.93,vR.x); col+=HOT*dots*1.2; }
 else { float e=min(vB.x*.5-abs(vL.x),vB.z*.5-abs(vL.z)),w=fwidth(e)+.004; col+=mix(vec3(.55,.30,.20),film(c,1.3+vR.x*.5),.5)*smoothstep(w*1.4,0.,e)*min(1.,.05/w)*(.35+1.6*run); col+=ME*smoothstep(.24,.05,length(vL.xz))*step(.88,vR.y)*(1.+4.*uP.x); }
 vec3 q=vec3(vB.x*.5-abs(vL.x),vB.y-vL.y,vB.z*.5-abs(vL.z)); if(!top){ float e=min(q.y,max(q.x,q.z)),w=fwidth(e)+.004; col+=mix(vec3(.5,.28,.2),film(c,1.2+vL.y*.05),.5)*smoothstep(w*1.4,0.,e)*min(1.,.03/w)*.35; }
 col+=ME*exp(-length(vW.xz-uMe.xz)*.10)*.5*uMe.y; col*=exp(-d*uP.w); o=vec4(col,1.); }`;
const FLOOR = /* glsl */ `in vec3 vW; uniform sampler2D S; uniform vec3 cameraPosition; uniform float T; uniform vec4 uP; uniform vec4 uG; uniform vec3 uMe; out vec4 o;
void main(){ vec3 V=cameraPosition-vW; float d=length(V); float c=V.y/d; vec2 uv=vW.xz/vec2(${(NX * CELL).toFixed(1)},${(NZ * CELL).toFixed(1)})+.5; float s=texture(S,uv).r*.25*${CELL.toFixed(1)}; bool in_=uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.; if(!in_) s=30.; vec3 col=vec3(.002,.0018,.003);
 // inside the letters: contour lines that carry current
 float w=fwidth(s)+1e-4; float lines=0.; { float k=s/.62; float f=abs(fract(k)-.5)*.62; lines=smoothstep(w+.05,.0,f-.03)*min(1.,.16/w); } float id=floor(s/.62); float flow=pow(fract(vW.x*.018*(mod(id,2.)*2.-1.)-T*(.7+.25*mod(id,3.))+id*.37),7.); float run=exp(-abs(fract(vW.x*.0045-uP.y)-.5)*18.);
 float ins=smoothstep(.1,-.4,s); float r0=length(vW.xz-uMe.xz); ins*=smoothstep(6.6,7.2,r0); col+=mix(ME,HOT,.06+.55*flow)*ins*(.10*uG.x+lines*(.60+3.*flow+1.6*uP.x+2.*run)*uG.x); col+=mix(ME,HOT,.35)*ins*smoothstep(-1.4,-4.2,s)*uG.x*(.3+.8*uP.x);
 vec2 g=abs(fract(vW.xz/2.2)-.5); col+=vec3(.05,.022,.012)*smoothstep(.06,.0,.5-max(g.x,g.y))*(1.-ins)*.6;
 // the pad the figure stands on
 vec2 q=(vW.xz-uMe.xz); float r=length(q); float fr=fwidth(r)+.002; col*=smoothstep(6.5,7.1,r); for(int i=0;i<4;i++){ float R=uG.z*(.45+.28*float(i)); col+=mix(ME,HOT,.5)*smoothstep(fr+.03,0.,abs(r-R))*uMe.y*(1.+2.*uP.x); } float pet=petals(rot(T*.25)*q/(uG.z*.95),12.); col+=mix(ME,HOT,.4)*smoothstep(fwidth(pet)+.01,-.01,pet)*uMe.y*.6; float hole=uG.y; if(r<hole) col=vec3(0.); col+=HOT*exp(-abs(r-hole)*6.)*step(.05,hole)*4.;
 col+=film(c,1.5)*pow(1.-c,5.)*.10; col*=exp(-d*uP.w); o=vec4(col,1.); }`;
// the way in: twelve petals of fibre rushing past
const IRIS = /* glsl */ `uniform float T; uniform float Z; uniform vec4 V; uniform vec2 J; uniform vec2 R; in vec2 vUv; out vec4 o;
void main(){ vec2 u=(gl_FragCoord.xy+J-.5*R)/R.y; u=rot(V.x)*u+V.yz; float r=length(u)+1e-4,a=atan(u.y,u.x); float dep=.55/r; vec3 c=vec3(0.); for(int k=0;k<3;k++){ float f=float(k); float tw=a+dep*.10*(f-1.)+f*.7; float n=96.*(1.+f); float id=floor(tw/TAU*n); float x=abs(fract(tw/TAU*n)-.5); float h=h1(id+f*311.); float z=dep*(1.6+f)+Z*(5.+f*3.)+h*20.; float seg=fract(z*.07+h); float tr=pow(seg,9.)*2.6+.05; float w=fwidth(tw/TAU*n); w=min(w,.5); c+=mix(ME,HOT,h*h*.5+.12*seg)*tr*.62*smoothstep(.40,.05,x)*exp(-dep*.055)*(1.-w); }
 float P=cos(a*12.+dep*.25-T*.6); c*=.35+1.1*smoothstep(-.2,.9,P); float ring=pow(fract(dep*.16+Z*.8),18.); c+=mix(ME,YOU,.25)*ring*1.4*exp(-dep*.05); c*=smoothstep(0.,.10,r)*V.w; c+=mix(ME,HOT,.5)*V.w*.004/(r*r*40.+.006); o=vec4(c,1.); }`;

let U: Record<string, THREE.IUniform>, G: THREE.Group, M: Mask;
// lens: x y z | aim x y z | fov | roll — x is measured from "me"
const path = track([
  [9.0, -560, 7, 14, -430, 2, 4, 84, 0.5], [9.6, -470, 8, 8, -360, 3, 0, 80, -0.25], [10.4, -345, 11, -8, -240, 4, 2, 76, 0.22], [11.0, -260, 26, 10, -170, 2, 0, 72, -0.1], [11.6, -205, 130, 70, -180, 0, 0, 62, 0], [12.2, -218, 360, 60, -218, 0, 2, 60, 0],
  [12.9, -230, 446, 40, -230, 0, 0, 58, 0], [13.4, -150, 250, 60, -130, 0, 0, 58, -0.06], [13.9, -20, 58, 66, 0, 8, 0, 60, -0.2], [14.4, 22, 15, 36, 0, 9, 0, 54, 0.05], [15.0, 27, 12, 13, 0, 11, 0, 46, 0.03], [15.5, 14, 22, 10, 0, 10, 0, 50, 0.3], [15.8, 3, 34, 3, 0, 0, 0, 62, 1.2], [16.05, 0.3, 14, 0.3, 0, -40, 0, 80, 2.2],
]);
const KEYS: [number, Pose][] = [
  [13.0, pose({ ...P.stand, flow: [0.9, -0.15, -0.3], respond: 0.95, spread: 0.45, wave: 0.2, push: [0.8, -0.6, -0.2], pushAmt: 0.42, ripple: 0.25, head: [-0.05, 0.1, 0] })],
  [14.4, pose({ ...P.stand, flow: [0.85, 0.12, -0.45], respond: 0.96, spread: 0.55, wave: 0.24, push: [0.8, -0.6, -0.3], pushAmt: 0.45, ripple: 0.28, head: [-0.08, 0.35, 0.03], chest: [0, 0.12, 0], gaze: [0.35, 0.05], L: { ...P.float.L, at: [3.3, 10.6, 1.1], dir: [0.6, -0.55, 0.55] }, worry: 0.2 })],
  [15.2, pose({ ...P.stand, flow: [0.75, 0.3, -0.5], respond: 0.96, spread: 0.6, wave: 0.26, push: [0.7, -0.5, -0.4], pushAmt: 0.45, ripple: 0.3, head: [-0.02, 0.75, 0.05], chest: [0, 0.2, 0], gaze: [0.3, 0.1], L: { ...P.float.L, at: [3.5, 11.0, 1.4] }, worry: 0.2, smile: 0.0 })],
  [15.6, { ...P.float, head: [0.1, 0, 0], flow: [0.1, 0.7, 0], spread: 0.8 }], [16.1, { ...P.fall, rot: [-0.2, 0, 0], flow: [0, 1, 0], spread: 0.4 }],
];
const actor = (t: number): Pose => alive(act(KEYS, bars(t)), t, 0.8), cam = new THREE.PerspectiveCamera(), was = new THREE.PerspectiveCamera(), W = new THREE.Matrix4();
const lens = (b: number, s: Stage, c: THREE.PerspectiveCamera): void => { const k = path(b), x = M.me[0], shot: Shot = { pos: [k[0]! + x, k[1]!, k[2]!], at: [k[3]! + x, k[4]!, k[5]!], fov: fit(k[6]!, s.sw / s.sh, 1.6), roll: k[7]!, near: 0.3, far: 3000, up: k[1]! > 200 || b > 15.6 ? [0, 0.4, -1] : [0, 1, 0] }; const h = smooth(120, 260, k[1]!) + smooth(15.5, 15.8, b); shot.up = [0, 1 - Math.min(1, h) * 0.98, -Math.min(1, h)]; aim(c, shot, s); };

export const title: Scene = {
  prepare() {
    M = mask(); character(); const box = new THREE.BoxGeometry(1, 1, 1), g = new THREE.InstancedBufferGeometry(), A: number[] = [], B: number[] = [], at = (x: number, z: number): number => M.sdf[Math.min(TZ - 1, Math.max(0, z)) * TX + Math.min(TX - 1, Math.max(0, x))]! / 4;
    g.setIndex(Array.from(box.index!.array).filter((_, i) => { const t = Math.floor(i / 3); return !(t >= 6 && t < 8); })); g.setAttribute('position', box.getAttribute('position')); g.setAttribute('normal', box.getAttribute('normal'));
    for (let j = -14; j < NZ + 14; j++) for (let i = -30; i < NX + 30; i++) {
      const inside = i >= 0 && i < NX && j >= 0 && j < NZ, s = inside ? at(i * 4 + 2, j * 4 + 2) : 20, edge = inside ? Math.max(at(i * 4, j * 4), at(i * 4 + 4, j * 4), at(i * 4, j * 4 + 4), at(i * 4 + 4, j * 4 + 4)) : 20; if (s < 0.35 || edge < 0.4) continue;
      const r = hash2(i + 40, j + 90), q = hash2(i * 3 + 7, j * 5 + 11), k = hash2(i * 7 + 1, j * 3 + 2); if (k < 0.05) continue;
      const h = 1.2 + 5.5 * r ** 3 + Math.min(7, s) * 0.55 * (0.4 + q) + (q > 0.975 && s > 3 ? 13 : 0); A.push((i + 0.5 - NX / 2) * CELL, (j + 0.5 - NZ / 2) * CELL, h, s); B.push(CELL * (0.62 + 0.3 * q), CELL * (0.62 + 0.3 * r), k, q);
    }
    g.setAttribute('aBox', new THREE.InstancedBufferAttribute(new Float32Array(A), 4)); g.setAttribute('aRnd', new THREE.InstancedBufferAttribute(new Float32Array(B), 4)); g.instanceCount = A.length / 4;
    U = { T: { value: 0 }, uP: { value: new THREE.Vector4() }, uG: { value: new THREE.Vector4(1, 0, 6, 0) }, uRise: { value: new THREE.Vector4() }, uMe: { value: new THREE.Vector3() }, S: { value: M.tex } };
    const mk = (v: string, f: string): THREE.RawShaderMaterial => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: U, vertexShader: VHEAD + v, fragmentShader: HEAD + f, side: THREE.DoubleSide });
    const a = new THREE.Mesh(g, mk(VERT, FRAG)), pl = new THREE.PlaneGeometry(NX * CELL * 1.6, NZ * CELL * 3.2, 24, 8).rotateX(-Math.PI / 2), f = new THREE.Mesh(pl, mk('in vec3 position; uniform mat4 viewMatrix; uniform mat4 projectionMatrix; out vec3 vW; void main(){ vW=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', FLOOR)); a.frustumCulled = f.frustumCulled = false; G = new THREE.Group(); G.add(f, a);
  },
  draw(f, to, s) {
    const b = bars(f.t), p = pulse(f.t, 4) * mix(0.4, 1, energy('drums', f.t));
    if (b < 9.05) { const z = (b - 8) * 3 + 6 * Math.max(0, b - 8) ** 2; s.pass(to, IRIS, { T: f.t, Z: z, V: new THREE.Vector4(b * 0.6, 0.05 * Math.sin(b * 3), 0.04 * Math.cos(b * 2.3), smooth(8, 8.18, b) * (1 + 1.2 * p) * 1.5) }); if (b > 8.8) s.pass(to, `uniform float k; out vec4 o; void main(){ o=vec4(vec3(1.,.55,.24)*k,1.); }`, { k: 2.2 * smooth(8.8, 9.04, b) ** 3 }, { blend: 'add' }); return; }
    lens(b, s, cam); lens(bars(f.t - f.dt), s, was); const high = smooth(11.2, 12.2, b) * (1 - smooth(13.2, 13.8, b)), hole = 16 * smooth(15.5, 15.95, b);
    U.T!.value = f.t; U.uP!.value.set(p, (beats(f.t) * 0.25) % 1, 0, mix(0.0045, 0.0004, Math.max(high, smooth(11, 11.6, b)))); U.uG!.value.set(1 + 0.5 * high, hole, 6.6, 0); U.uRise!.value.set(0.35 * (1 - high), beats(f.t) * 1.2, 0, 0); U.uMe!.value.set(M.me[0], smooth(12.6, 13.6, b), M.me[1]);
    s.clear(s.tmpz, [0.0012, 0.0009, 0.0016]); s.draw(G, cam, s.tmpz);
    if (b > 13) { const me = character(), fallY = b > 15.62 ? -30 * ((b - 15.62) * 1.846) ** 2 : 0; W.makeTranslation(M.me[0], 0.05 + fallY, M.me[1]); me.pose(actor, f.t, W); me.lightFrom(cam, { ...NIGHT, key: [-0.6, 0.6, 0.55], keyCol: [0.72, 0.68, 0.7], bounce: [0.62 + 0.5 * p, 0.21 + 0.17 * p, 0.06], bounceDir: [0.2, -0.95, 0.1], rim: [1, 0.72, 0.45, 1], rimDir: [0.7, 0, -0.7], hair: 0.45 + 0.5 * p, emblem: 1.5 + 2 * p }); me.cast(s); me.draw(s, cam, s.tmpz); }
    if (b < 9.3) s.pass(s.tmpz, `uniform float k; out vec4 o; void main(){ o=vec4(vec3(1.,.55,.24)*k,0.); }`, { k: 2.2 * (1 - smooth(9.05, 9.3, b)) ** 2 }, { blend: 'add' });
    s.smear(s.tmpz, to, cam, was, f.t * 60 + s.sub * 7.3);
  },
  look: (f) => ({ exposure: 1.15, bloom: 0.55, vignette: 0.5, aberration: 0.0009 + 0.0016 * pulse(f.t, 6) }),
};
