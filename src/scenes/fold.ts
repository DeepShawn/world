import * as THREE from 'three';
import type { Scene } from '../film';
import { HEAD, VHEAD } from '../gfx/glsl';
import { aim, fit, type Shot } from '../gfx/stage';
import { at, BAR, bars, HITS, lastHit } from '../core/timeline';
import { clamp, ease, hash2, mix, smooth, TAU } from '../core/math';
import { track } from '../core/track';
import { energy } from '../core/energy';

// The city is twelve slabs on hinges. Every accent bends one hinge by 30 degrees until the street meets itself overhead.
export const SLAB = 64, NX = 84, NZ = 32, CELL = 2, RAD = SLAB / 2 / Math.tan(Math.PI / 12);

export const CITY_VERT = /* glsl */ `
in vec3 position; in vec3 normal; in vec4 aBox; in vec4 aRnd; // x, z(within slab), height, slab
uniform mat4 viewMatrix; uniform mat4 projectionMatrix; uniform float F[7]; uniform float K[7]; uniform float uGrow; uniform vec4 uBeat;
out vec3 vL; out vec3 vN; out vec3 vW; flat out vec4 vR; flat out vec3 vB;
const float S=${SLAB.toFixed(1)};
void hinge(inout vec3 p,inout vec3 n,float slab){ // walk from the far hinge back to the middle slab
  int k=int(abs(slab)+.5); float sg=slab<0.?-1.:1.; p.z*=sg; n.z*=sg;
  for(int j=6;j>=1;j--){ if(j>k) continue; p.z+=S*.5; float a=slab<0.?K[j]:F[j]; float c=cos(a),s=sin(a); p.yz=vec2(p.y*c+p.z*s,p.z*c-p.y*s); n.yz=vec2(n.y*c+n.z*s,n.z*c-n.y*s); p.z+=S*.5; }
  p.z*=sg; n.z*=sg; }
void main(){ float h=aBox.z*uGrow; vec3 b=vec3(aRnd.x,h,aRnd.y); vec3 l=vec3(position.x*b.x,(position.y+.5)*h,position.z*b.z);
  vec3 p=vec3(aBox.x+l.x,l.y,aBox.y+l.z),n=normal; vB=b; vL=l; hinge(p,n,aBox.w); vW=p; vN=n; vR=vec4(aRnd.zw,aBox.x,aBox.y+aBox.w*S); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;

export const CITY_FRAG = /* glsl */ `
in vec3 vL; in vec3 vN; in vec3 vW; flat in vec4 vR; flat in vec3 vB; uniform vec3 cameraPosition; uniform float T; uniform vec4 uWave; uniform vec4 uBeat; uniform vec3 uFog; uniform float uRust; uniform float uDark; out vec4 o;
void main(){ vec3 N=normalize(vN),V=cameraPosition-vW; float d=length(V); V/=d; float c=abs(dot(N,V)),fr=pow(1.-c,5.);
  vec3 col=vec3(.0022,.0020,.0030); bool top=vL.y>vB.y-.001; float wave=exp(-abs(abs(vR.w)-uWave.x)*.05)*uWave.y;
  float sidex=abs(vL.x)>vB.x*.4999?vL.z:vL.x, half_=abs(vL.x)>vB.x*.4999?vB.z*.5:vB.x*.5;
  if(!top){ // rows of small windows; far away they melt into an even glow
    vec2 w0=fwidth(vec2(sidex*7.5,vL.y*4.2)); float lv=max(log2(max(max(w0.x,w0.y)*2.6,1.)),0.),l0=floor(lv),lf=smoothstep(.25,.95,lv-l0); vec3 acc=vec3(0.); float dens=mix(.80,.36,vR.y);
    for(int k=0;k<2;k++){ float sc=exp2(-(l0+float(k))); vec2 g=vec2(sidex*7.5+40.,vL.y*4.2)*sc,w=w0*sc; vec2 id=floor(g),f=fract(g)-.5; float L=l0+float(k),dn=dens+L*.035;
      float r=h2(id+vec2(floor(vR.x*911.)+L*37.,floor(vR.y*577.))), row=h1(id.y+floor(vR.x*997.)+L*91.); float on=step(dn,r)*step(.35,row)+step(.93,row)*.8*step(L,1.5); float fl=.5+.5*step(.35,fract(r*7.+T*.7*step(.88,r)));
      float cell=smoothstep(.34+w.x,.34-w.x,abs(f.x))*smoothstep(.24+w.y,.24-w.y,abs(f.y)); vec3 wm=mix(ME,HOT,step(.80,vR.y)*.7+.25*r); acc+=wm*cell*on*fl*(1.+L*.10)*(k==0?1.-lf:lf); }
    float lod=smoothstep(1.,3.,lv);
    float eq=smoothstep(vB.y*(.15+.95*uBeat.x*(.35+.65*vR.y)),0.,vL.y); float tip=pow(sat(vL.y/60.),1.6);
    col+=acc*(.42+2.4*eq*uBeat.y+5.*wave+2.6*tip)*(1.-uDark); col+=ME*tip*tip*.20*(1.-uDark);
    float seam=step(.90,vR.x)*smoothstep(fwidth(sidex)+.03,.0,abs(sidex)); col+=HOT*seam*(1.2+5.*uBeat.x+5.*wave)*(1.-lod)*(1.-uDark); // a few towers are split by one white line
  } else if(vR.y>.90) col+=ME*smoothstep(.20,.0,length(vL.xz))*5.*(.3+.7*uBeat.x)*(1.-uDark);
  vec3 q=vec3(vB.x*.5-abs(vL.x),vB.y-vL.y,vB.z*.5-abs(vL.z)); float e2=top?min(q.x,q.z):min(q.y,max(q.x,q.z)); float ew=fwidth(e2)+.003; float edge=smoothstep(ew*1.5,0.,e2)*min(1.,.03/ew);
  vec3 fi=film(c,1.25+vR.x*.35+vL.y*.004); col+=mix(vec3(.5,.30,.22),fi,.55)*edge*(.22+3.*wave)*(1.-.8*uDark)+fi*fr*.16*(1.-.7*uDark);
  if(uRust>0.) col=mix(col,vec3(.05,.028,.018)*(.3+.7*max(0.,dot(N,vec3(.3,.8,.5))))+vec3(.02,.008,.004)*n2(vL.xy*2.),uRust);
  float fog=1.-exp(-d*d*uFog.z); col=mix(col,vec3(.012,.0038,.0022)*uFog.x,fog); o=vec4(col,1.); }`;

const GROUND_FRAG = /* glsl */ `
in vec3 vL; in vec3 vN; in vec3 vW; flat in vec4 vR; flat in vec3 vB; uniform vec3 cameraPosition; uniform float T; uniform vec4 uWave; uniform vec4 uBeat; uniform vec3 uFog; uniform float uRust; uniform float uDark; out vec4 o;
void main(){ vec3 N=normalize(vN),V=cameraPosition-vW; float d=length(V); V/=d; float c=abs(dot(N,V)); vec2 p=vec2(vL.x,vR.w+vL.z); vec3 col=vec3(.003,.0026,.004);
  // streets every 16 units carry streams of light
  for(int k=0;k<2;k++){ vec2 q=k==0?p:p.yx; float lane=q.x/16.; float li=floor(lane+.5),lx=(lane-li)*16.; float sp=(h1(li*3.+float(k)*51.)*.6+.7)*(k==0?46.:30.); 
    for(int m=0;m<2;m++){ float s=m==0?1.:-1.; float dx=lx-s*.55; float w=max(fwidth(lx),.05); float ln=smoothstep(w+.12,.0,abs(dx)); float z=q.y*s+T*sp; float seg=z/22.; float a=h2(vec2(floor(seg),li*7.+float(m)+float(k)*40.)); float tr=pow(fract(seg),3.)*step(.45,a); col+=mix(ME,m==0?HOT:ME*.8,.6*a)*ln*tr*(2.6+5.*uBeat.x)*(1.-uDark); } }
  vec2 g=abs(fract(p/CELL-.5)-.5)*CELL; col+=vec3(.05,.02,.012)*smoothstep(fwidth(p.x)*1.5+.02,0.,min(g.x,g.y))*.35;
  float wave=exp(-abs(abs(vR.w+vL.z)-uWave.x)*.08)*uWave.y; col+=(ME*.8+film(c,1.6)*.3)*wave*.35; col+=film(c,1.25)*pow(1.-c,5.)*.22;
  float fog=1.-exp(-d*d*uFog.z); col=mix(col,vec3(.012,.0038,.0022)*uFog.x,fog); o=vec4(col,1.); }`.replace('/CELL-', `/${CELL.toFixed(1)}-`).replace(')*CELL;', `)*${CELL.toFixed(1)};`);

/** Joint angles (front 1..6, back 1..6) at a moment. */
export function joints(bar: number): { F: number[]; K: number[]; hit: number; since: number } {
  const F = [0, 0, 0, 0, 0, 0, 0], K = [0, 0, 0, 0, 0, 0, 0], A = Math.PI / 6;
  HITS.fold.forEach((h, i) => {
    const x = (bar - h) * BAR, a = x <= 0 ? 0 : A * (1 - Math.exp(-7.5 * x) * Math.cos(9 * x)); // a heavy plate: fast swing, small rebound
    if (i < 11) (i % 2 ? K : F)[(i >> 1) + 1] = a;
  });
  const h = lastHit(HITS.fold, bar); return { F, K, hit: h.i, since: h.since };
}

export interface City { group: THREE.Group; u: Record<string, THREE.IUniform>; set(o: { F: number[]; K: number[]; t: number; grow?: number; wave?: [number, number]; beat?: [number, number]; fog?: [number, number]; rust?: number; dark?: number }): void }
let shared: City | null = null;
export function city(): City {
  if (shared) return shared;
  const box = new THREE.BoxGeometry(1, 1, 1), g = new THREE.InstancedBufferGeometry(); g.index = box.index!.clone(); // drop the hidden underside
  { const ix = Array.from(box.index!.array).filter((_, i) => { const tri = Math.floor(i / 3); return !(tri >= 6 && tri < 8); }); g.setIndex(ix); }
  g.setAttribute('position', box.getAttribute('position')); g.setAttribute('normal', box.getAttribute('normal'));
  const A: number[] = [], R: number[] = [];
  for (let s = -5; s <= 6; s++) for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const x = (i - NX / 2 + 0.5) * CELL, z = (j - NZ / 2 + 0.5) * CELL; const rx = Math.abs(((x + 8) % 16 + 16) % 16 - 8), rz = Math.abs(((z + s * SLAB + 8) % 16 + 16) % 16 - 8); if (rx < 1.5 || rz < 1.5) continue;
    const r = hash2(i + s * 997, j + 311), r2 = hash2(i * 3 + s * 71, j * 5 + 17), r3 = hash2(i * 11 + s * 13, j * 7 + 5); if (r3 < 0.07) continue;
    const u = (j + 0.5) / NZ, petal = Math.sin(Math.PI * u) ** 0.8 * (0.35 + 0.65 * Math.sin(Math.PI * u) ** 3); // each slab swells into a petal
    const h = 0.8 + r ** 6 * 20 * (1 - petal * 0.6) + petal * (16 + 40 * r2 ** 2.2);
    A.push(x, z, h, s); R.push(CELL * (0.55 + 0.35 * r2), CELL * (0.55 + 0.35 * r), r3, r2);
  }
  g.setAttribute('aBox', new THREE.InstancedBufferAttribute(new Float32Array(A), 4)); g.setAttribute('aRnd', new THREE.InstancedBufferAttribute(new Float32Array(R), 4)); g.instanceCount = A.length / 4;
  const u: Record<string, THREE.IUniform> = { F: { value: [0, 0, 0, 0, 0, 0, 0] }, K: { value: [0, 0, 0, 0, 0, 0, 0] }, T: { value: 0 }, uGrow: { value: 1 }, uWave: { value: new THREE.Vector4() }, uBeat: { value: new THREE.Vector4() }, uFog: { value: new THREE.Vector3(1, 0, 0.000012) }, uRust: { value: 0 }, uDark: { value: 0 } };
  const mat = (v: string, f: string): THREE.RawShaderMaterial => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u, vertexShader: VHEAD + v, fragmentShader: HEAD + f });
  const towers = new THREE.Mesh(g, mat(CITY_VERT, CITY_FRAG)); towers.frustumCulled = false;
  const pl = new THREE.InstancedBufferGeometry(), P: number[] = [], NN: number[] = [], I: number[] = []; // ground: one plate per slab, a little below the towers
  for (let j = 0; j <= 8; j++) for (let i = 0; i <= 8; i++) { P.push(i / 8 - 0.5, -0.5, j / 8 - 0.5); NN.push(0, 1, 0); }
  for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const a = j * 9 + i; I.push(a, a + 9, a + 1, a + 1, a + 9, a + 10); }
  pl.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); pl.setAttribute('normal', new THREE.Float32BufferAttribute(NN, 3)); pl.setIndex(I);
  const ga: number[] = [], gr: number[] = []; for (let s = -5; s <= 6; s++) { ga.push(0, 0, 0.0001, s); gr.push(NX * CELL, SLAB, 0, 0); }
  pl.setAttribute('aBox', new THREE.InstancedBufferAttribute(new Float32Array(ga), 4)); pl.setAttribute('aRnd', new THREE.InstancedBufferAttribute(new Float32Array(gr), 4)); pl.instanceCount = 12;
  const gm = mat(CITY_VERT, GROUND_FRAG); gm.side = THREE.DoubleSide; const ground = new THREE.Mesh(pl, gm); ground.frustumCulled = false;
  const group = new THREE.Group(); group.add(ground, towers);
  shared = { group, u, set(o) { u.F!.value = o.F; u.K!.value = o.K; u.T!.value = o.t % 600; u.uGrow!.value = o.grow ?? 1; u.uWave!.value.set(o.wave?.[0] ?? 0, o.wave?.[1] ?? 0, 0, 0); u.uBeat!.value.set(o.beat?.[0] ?? 0, o.beat?.[1] ?? 1, 0, 0); u.uFog!.value.set(o.fog?.[0] ?? 1, 0, o.fog?.[1] ?? 0.000012); u.uRust!.value = o.rust ?? 0; u.uDark!.value = o.dark ?? 0; } };
  return shared;
}

// camera: x y z | target x y z | fov | roll
const path = track([
  [31.9, 6, 7, -70, 0, 9, 40, 62, 0], [33.2, 3, 9, -34, 0, 24, 60, 66, 0.05], [34.6, -4, 20, -8, 0, 62, 70, 74, -0.12], [36.0, -14, 52, 0, 2, 118, 62, 80, 0.2],
  [37.3, -10, 96, -20, 6, 190, 60, 84, 0.65], [38.4, 26, 118, -26, 0, 126, 40, 82, 1.2], [39.3, 150, RAD, -8, 0, RAD, 0, 62, 1.45], [40.2, 214, RAD, 0, 0, RAD, 0, 60, 1.62],
]);
export const foldShot = (bar: number): Shot => { const k = path(bar); return { pos: [k[0]!, k[1]!, k[2]!], at: [k[3]!, k[4]!, k[5]!], fov: k[6]!, roll: k[7]!, near: 0.3, far: 2500 }; };

const cam = new THREE.PerspectiveCamera();
export const fold: Scene = {
  prepare() { city(); },
  draw(f, to, s) {
    const b = bars(f.t), c = city(), j = joints(b), shot = foldShot(b); shot.fov = fit(shot.fov, s.sw / s.sh);
    const shake = Math.exp(-j.since * 9) * 0.5; shot.pos[1] += Math.sin(f.t * 71) * shake; shot.pos[0] += Math.sin(f.t * 93) * shake * 0.6; aim(cam, shot, s);
    c.set({ F: j.F, K: j.K, t: f.t, wave: [j.since * 260, 1.5 * Math.exp(-j.since * 2.2) * smooth(-1, 0, j.hit)], beat: [energy('drums', f.t), 1], fog: [1.4, 0.0000055] });
    s.clear(to, [0.0022, 0.0012, 0.0016]); s.draw(c.group, cam, to);
  },
  look: (f) => ({ exposure: 1.15, vignette: 0.5, bloom: 0.7, aberration: 0.0012 + 0.004 * Math.exp(-joints(bars(f.t)).since * 8) }),
};
void [at, clamp, ease, mix, TAU];
