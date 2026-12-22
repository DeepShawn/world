import * as THREE from 'three';
import type { Scene } from '../film';
import { aim, fit, type Shot, type Stage } from '../gfx/stage';
import { BAR, bars, HITS, lastHit } from '../core/timeline';
import { mix, smooth, type V3 } from '../core/math';
import { track } from '../core/track';
import { energy } from '../core/energy';
import { character, NIGHT } from '../character/character';
import { act, alive, P } from '../character/poses';
import { blend, pose, type Pose } from '../character/rig';

// A cursor on black. The lens falls into it: the line is a slot, the slot is a canyon of red, green and blue light, and below the canyon there is nothing.
const SLOT = /* glsl */ `uniform vec3 C; uniform vec4 V; uniform float T; uniform vec2 J; uniform vec4 G; in vec2 vUv; out vec4 o; uniform vec2 R;
// one pixel of the screen is 1 x 1 with three upright bars; they reach down different depths
float bars_(vec3 p,out vec3 id){ vec2 c=floor(p.xy); vec3 best=vec3(0.); float d=1e3; for(int k=-1;k<=1;k++){ float x=(p.x*3.); float s=floor(x)+float(k); vec2 q=vec2((s+.5)/3.,c.y+.5); float r=h2(vec2(s,c.y)); float dep=6.+26.*r*r; vec3 u=vec3(p.x-q.x,p.y-q.y,p.z+dep*.5); vec3 b=vec3(.105,.40,dep*.5); vec3 e=abs(u)-b; float n=length(max(e,0.))+min(max(e.x,max(e.y,e.z)),0.)-.03; if(n<d){ d=n; best=vec3(s,c.y,r); } } id=best; return d; }
void main(){ vec2 uv=(gl_FragCoord.xy+J-.5*R)/R.y; uv=rot(V.z)*uv; vec3 rd=normalize(vec3(uv*V.x,-1.)); rd.yz=rot(V.y)*rd.yz; vec3 ro=C; vec3 col=vec3(0.);
 float open=G.x; // half width of the lit column, in pixels of the screen
 if(ro.z>.02){ float t=(ro.z-.0)/-rd.z; vec3 p=ro+rd*t; float px=t*V.x/R.y; float lit=step(abs(p.x),open)*step(abs(p.y),open*9.); vec2 f=vec2(fract(p.x*3.)-.5,fract(p.y)-.5); int s=int(mod(floor(p.x*3.),3.)); vec3 c=s==0?vec3(1.,.10,.06):s==1?vec3(.10,1.,.22):vec3(.12,.28,1.);
   float fine=smoothstep(.45,.12,px); float m=smoothstep(.36+px*3.,.28,abs(f.x))*smoothstep(.43+px,.38,abs(f.y)); vec3 dots=c*m*3.2; vec3 white=vec3(.86,.97,1.08); float e=smoothstep(open+px*2.,open-px*2.,abs(p.x))*smoothstep(open*9.+px*2.,open*9.-px*2.,abs(p.y)); col=mix(white*e,dots*lit*.55,fine)*G.y; col+=c*m*fine*.012*(1.-lit); }
 float near=smoothstep(3.,-.5,ro.z); if(near>0.&&G.z>0.){ // between the bars
   vec3 p=ro; if(ro.z>.1){ p+=rd*((ro.z-.1)/-rd.z); } float t=length(p-ro); vec3 id; float d=0.; vec3 gl=vec3(0.); bool hit=false; for(int i=0;i<64;i++){ vec3 q=ro+rd*t; if(q.z<-40.||t>60.) break; d=bars_(q,id); int s=int(mod(id.x,3.)); vec3 c=s==0?vec3(1.,.10,.05):s==1?vec3(.08,1.,.20):vec3(.10,.26,1.); gl+=c*.0016/(.03+d*d*9.)*exp(-t*.06)*(.4+id.z); if(d<.003*(1.+t)){ hit=true; break; } t+=max(d*.8,.01); }
   vec3 q=ro+rd*t; vec3 sc=vec3(0.); if(hit){ int s=int(mod(id.x,3.)); vec3 c=s==0?vec3(1.,.10,.05):s==1?vec3(.08,1.,.20):vec3(.10,.26,1.); vec3 u=vec3(q.x-(id.x+.5)/3.,q.y-id.y-.5,q.z); float seam=smoothstep(.05,.0,abs(fract(q.z*.5+id.z*7.)-.5)); float run=pow(fract(q.z*.11+T*(1.4+id.z)+id.z*9.),8.); float top=smoothstep(-.4,.0,q.z); float ex=max(abs(u.x)-.085,0.)*40.; sc=c*(.035+.55*top+seam*.16+run*1.6+ex*.10)*exp(-t*.05); sc+=film(abs(rd.z),1.4+id.z)*.02; }
   vec3 v=sc+gl*.55*G.w; v*=G.z; col=mix(col,v,near); }
 o=vec4(col,1.); }`;

// depth of the lens below the glass, field of view, tilt, roll, half width of the lit column, its brightness, canyon light
const drop = track([[-0.2, 900, 1.0, 0, 0, 3, 0.05, 0], [0.0, 880, 1.0, 0, 0, 3, 1.3, 0], [0.86, 640, 1.0, 0, 0, 3, 0.8, 0], [0.92, 610, 1.0, 0, 0, 3.2, 1.7, 0.2], [1.6, 90, 1.0, 0, 0.02, 3.4, 1.0, 0.8], [2.0, 9, 1.05, 0, 0.12, 6, 1.0, 1], [2.25, -1.5, 1.2, 0.05, 0.3, 8, 1, 1.2], [2.9, -15, 1.5, 0.22, 0.9, 8, 1, 1.3], [3.35, -27, 1.8, 0.1, 1.5, 8, 1, 1], [3.6, -36, 2.0, 0, 1.8, 8, 1, 0.5], [3.95, -52, 2.0, 0, 2, 8, 1, 0]]);

// ---- below: the body is spelled out of what was typed ----
const HAND: V3 = [2.95, 8.0, 0.35];
/** radius of the finished part, in rest space around the left hand */
const made = track([[3.85, 0], [4.05, 0.7], [4.7, 2.0], [5.38, 3.4], [5.6, 6.4], [5.95, 7.4], [6.25, 9.6], [6.85, 11.2], [7.1, 14], [7.4, 18]]);
const shut = { eyeL: 0, eyeR: 0 }, KEYS: [number, Pose][] = [
  [3.6, { ...P.fall, ...shut, rot: [-0.7, 0, 0.1], flow: [0, 1, 0.1], L: { ...P.fall.L, at: [3.3, 14.6, 3.2], dir: [0.2, 0.85, 0.45], palm: [-0.3, 0.45, -0.85], curl: [0.1, 0.05, 0.12, 0.2, 0.3], splay: 0.3 } }],
  [5.2, { ...P.fall, ...shut, rot: [-0.75, 0, 0.05], L: { ...P.fall.L, at: [3.2, 14.9, 3.0], dir: [0.25, 0.8, 0.55], palm: [-0.3, 0.5, -0.8], curl: [0.25, 0.2, 0.3, 0.4, 0.5], splay: 0.2 } }],
  [6.6, { ...P.fall, ...shut, rot: [-0.55, 0, 0], head: [0, 0.05, 0.05] }], [7.44, { ...P.fall, ...shut, rot: [-0.35, 0, 0], head: [0, 0, 0], worry: 0.1 }], [7.56, { ...P.fall, rot: [-0.34, 0, 0], head: [0, 0, 0], worry: 0.45, brow: 0.4, bloom: 0.6 }], [8.1, { ...P.fall, rot: [-0.33, 0, 0], head: [0, 0, 0], worry: 0.35, brow: 0.3, bloom: 1 }],
];
const actor = (t: number): Pose => { const b = bars(t), q = act(KEYS, b), p = alive(q, t, 0.6); p.eyeL = q.eyeL; p.eyeR = q.eyeR; return p; };
// lens around the body: azimuth, height, distance, aim x y z, fov, roll — the last keys are taken over by the eye
const orbit = track([[3.6, 0.9, 19, 13, 3.4, 15.2, 4.4, 30, 0.4], [4.05, 0.7, 18.2, 9, 3.4, 15.4, 4.6, 30, 0.25], [5.3, 0.2, 17.5, 11, 2.6, 14.8, 4.0, 34, 0.0], [5.7, -0.35, 17, 24, 0.4, 13.0, 0.6, 38, -0.12], [6.3, -0.7, 16, 30, 0, 12.0, 0, 38, -0.2], [6.9, -0.2, 15.6, 15, 0, 14, 0.6, 34, -0.08], [7.3, 0.05, 15.2, 7, 0, 14.6, 1, 30, 0], [8.2, 0.05, 15.2, 7, 0, 14.6, 1, 30, 0]]);
const cam = new THREE.PerspectiveCamera(), was = new THREE.PerspectiveCamera(), W = new THREE.Matrix4(), v = new THREE.Vector3(), n = new THREE.Vector3(), up = new THREE.Vector3();
/** The lens closes in on the left eye and goes through the pupil. */
function lens(b: number, s: Stage, c: THREE.PerspectiveCamera, head: THREE.Matrix4): void {
  const k = orbit(b), a = k[0]!, shot: Shot = { pos: [Math.sin(a) * k[2]! + k[3]! * 0.6, k[1]!, Math.cos(a) * k[2]! + k[5]!], at: [k[3]!, k[4]!, k[5]!], fov: fit(k[6]!, s.sw / s.sh), roll: k[7]!, near: 0.02, far: 900 };
  const e = smooth(6.75, 7.5, b); if (e > 0) {
    const eye = v.set(mix(0.352, 0.3392, smooth(7.45, 7.75, b)), 14.976, 0.815).applyMatrix4(head).toArray() as V3, dir = n.set(mix(0.18, 0.05, smooth(7.45, 7.8, b)), 0.03, 1).transformDirection(head), d = mix(8, 1.66, smooth(6.8, 7.42, b)) * Math.exp(-Math.max(0, b - 7.5) * 8.2) + 0.012, at = eye, U = up.set(0, 1, 0).transformDirection(head);
    shot.pos = blend(shot.pos, [eye[0] + dir.x * d, eye[1] + dir.y * d, eye[2] + dir.z * d] as V3, e); shot.at = blend(shot.at, at, e); shot.fov = mix(shot.fov, 26, e); shot.up = blend([0, 1, 0] as V3, U.toArray() as V3, e); shot.roll = mix(shot.roll!, 0, e);
  }
  aim(c, shot, s);
}
const RAIN = /* glsl */ `uniform float T; uniform float K; uniform vec4 V; uniform vec2 J; uniform vec2 R; uniform sampler2D S; in vec2 vUv; out vec4 o;
void main(){ vec2 u=(gl_FragCoord.xy+J-.5*R)/R.y; u=rot(V.x)*u; vec3 c=vec3(0.); for(int i=0;i<5;i++){ float f=float(i),z=1.6+f*1.5; vec2 p=u*z*7.+vec2(f*13.7,-T*(9.+f*2.5)); vec2 id=floor(p),q=fract(p); float r=h2(id+f*91.); if(r>.13) continue; float g=floor(h2(id*3.+f)*46.+26.); float a=texture(S,(vec2(mod(g,16.),floor(g/16.))+vec2(q.x,1.-q.y))/16.).r; c+=mix(YOU,ME,step(.09,r))*a*(.42/z)*(.4+.6*h1(id.x+f*7.)); }
 float d=length(u); c*=K*smoothstep(.02,.5,d); o=vec4(c,1.); }`;

export const enter: Scene = {
  prepare() { character(); },
  draw(f, to, s, film) {
    const b = bars(f.t), h = lastHit(HITS.enter, b), hit = Math.exp(-h.since * 5);
    if (b < 3.9) {
      const k = drop(b), z = b < 1.6 ? Math.exp(mix(Math.log(900), Math.log(90), smooth(-0.2, 1.6, b))) : k[0]!; const seen = b < -0.03 ? 0.02 * smooth(-0.16, -0.03, b) : 1;
      s.pass(to, SLOT, { C: new THREE.Vector3(0.0, 0.02, z), V: new THREE.Vector4(k[1]! * (s.sw / s.sh < 1 ? 1.3 : 1), k[2]!, k[3]!, 0), T: f.t, G: new THREE.Vector4(k[4]!, k[5]! * seen * (1 + 1.3 * hit), k[6]!, 0.6 + 1.6 * hit) });
      return;
    }
    const me = character(), r = made(b)[0]!; me.pose(actor, f.t, W.identity()); lens(b, s, cam, me.solved.head); lens(bars(f.t - f.dt), s, was, me.solved.head);
    s.clear(s.tmpz, [0.0008, 0.0007, 0.0012]); const dark = 1 - smooth(7.35, 7.6, b);
    s.pass(s.tmpz, RAIN, { T: f.t, K: (0.35 + 0.8 * hit) * dark * smooth(3.85, 4.1, b), V: new THREE.Vector4(orbit(b)[7]!, 0, 0, 0), S: me.u.uGlyph!.value }, { blend: 'add' });
    me.grow(HAND, b > 7.38 ? 99 : r); me.lightFrom(cam, { ...NIGHT, key: [-0.35, 0.85, 0.45], keyCol: [0.6, 0.68, 0.8], shade: [0.12, 0.1, 0.14], bounce: [0.32, 0.1, 0.03], bounceDir: [0.6, -0.75, 0.2], rim: [0.8, 0.9, 1, 0.9], rimDir: [0.35, 0.75, -0.55], hair: 0.5 + 0.8 * hit, emblem: 1.2 + 2 * hit });
    me.cast(s); me.draw(s, cam, s.tmpz); if (b < 7.45) me.drawDots(s, cam, s.tmpz, { size: 0.2, flight: 7, gain: (0.8 + 0.9 * hit) * (1 - smooth(6.9, 7.4, b)), stream: [0, 34, 0] });
    s.smear(s.tmpz, to, cam, was, f.t * 60 + s.sub * 7.3); void film;
  },
  look: (f) => { const b = bars(f.t), h = lastHit(HITS.enter, b); return { exposure: 1.1, bloom: b < 3.9 ? 0.75 : 0.5, aberration: 0.001 + 0.003 * Math.exp(-h.since * 7), vignette: 0.5, fade: 1 }; },
};
void [BAR, energy, pose];
