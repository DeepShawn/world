import type { Gfx } from '../gfx/exports';
import type { Ctx } from '../film';
import { alive, P } from '../figure/poses';
import { type Lens, lens, type V3 } from '../gfx/world';
import { titleEye } from './title';

/** 0:18.8–0:22.4. Space: beams in three directions without end. A word is thrown onto them from the camera, and stays behind when the camera moves on. */
const b = (n: number): number => 0.298 + n * 0.4615385, FREE = b(43);
const SCENE = /* glsl */ `
const float N=12.;
float beam(vec2 q){ q=abs(q-N*floor(q/N+.5)); return max(q.x,q.y)-.6; }
float knot(vec3 p){ vec3 q=abs(p-N*floor(p/N+.5)); return max(q.x,max(q.y,q.z))-1.35; }
float cage(vec3 p){ return min(knot(p),min(beam(p.xy),min(beam(p.yz),beam(p.xz)))); }
float map(vec3 p){ return max(cage(p+vec3(0.,.6,0.)),3.2-length(p-Ro)); }
float edges(vec3 p,float w){ p.y+=.6; vec3 q=abs(p-N*floor(p/N+.5)); if(max(q.x,max(q.y,q.z))<1.38){ vec3 a=abs(q-1.35); float e=max(min(a.x,a.y),0.); e=min(max(a.x,a.y),min(max(a.y,a.z),max(a.x,a.z))); return ln(e,.05,w); } vec3 a=abs(q-.6); float e=1e9; if(max(q.x,q.y)<.63) e=min(e,max(a.x,a.y)); if(max(q.y,q.z)<.63) e=min(e,max(a.y,a.z)); if(max(q.x,q.z)<.63) e=min(e,max(a.x,a.z)); return ln(e,.045,w); }
/** What the projector throws at a point: the word, seen from the spot where it was let go. */
float paint(vec3 p,float t){ vec3 d=p-So; float z=dot(d,Sz); if(z<.5) return 0.; vec2 s=vec2(dot(d,Sx),dot(d,Sy))/z*Sf; vec2 u=s*vec2(.5)/Sw; float n=floor((s.x/(2.*Sw*Sb.x*.5)+.5)*5.); float on=step(0.,Sh-n); return sat(.5-word(TS,Sb,u)*Sw*2.*z/Sf/max(foot(t),.004))*on*exp(-z*.0035); }
vec4 man(vec3 ro,vec3 rd,sampler2D F,vec4 P,vec3 x,vec3 y){ vec3 n=cross(x,y); float d=dot(rd,n); if(P.w<=0.||abs(d)<1e-4) return vec4(0.,0.,0.,1e9); float t=dot(P.xyz-ro,n)/d; if(t<=0.) return vec4(0.,0.,0.,1e9); vec3 q=ro+rd*t-P.xyz; vec2 u=vec2(dot(q,x),dot(q,y))/P.w+.5; if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) return vec4(0.,0.,0.,1e9); return vec4(texture(F,u).rgb,t); }
vec4 scene(vec3 ro,vec3 rd){
  float t=.1,far=260.; bool hit=false; for(int i=0;i<130;i++){ float d=map(ro+rd*t); if(d<.0006*t+.0008){ hit=true; break; } t+=d; if(t>far) break; }
  vec3 fog=DEEP*.55; vec3 c=fog; if(hit){ vec3 p=ro+rd*t; float q=foot(t); vec3 g=p+vec3(0.,.6,0.),r=g-N*floor(g/N+.5),a=abs(r); vec3 nn=a.x>a.y&&a.x>a.z?vec3(1.,0.,0.):a.y>a.z?vec3(0.,1.,0.):vec3(0.,0.,1.); float f=abs(dot(rd,nn)); bool cut=3.2-length(p-Ro)>-.02;
    float sh=nn.x>.5?.55:nn.y>.5?1.:.75; c=mix(DEEP,NAVY,.9)*sh*1.35; float e=edges(p,q*1.25/max(f,.25)); 
    // a wave of light runs outwards through the beams on every beat
    float wv=exp(-pow((t-Wv)/9.,2.)); c+=mix(CYAN,VIOLET,sat(t/110.))*e*(.68+.75*wv); c+=CYAN*.13*wv*sh; if(cut) c=mix(NAVY,CYAN,.10+.25*rule(p.x+p.y+p.z,.5,.04,q)); float w=paint(p,t); c=mix(c,ICE*(.62+.38*sh),w*Sa); c=mix(c,fog,1.-exp(-t*.0105)); }
  else t=far;
  float best=t; for(int k=0;k<3;k++){ vec4 m=k==0?man(ro,rd,M0,Mp[0],Mx[0],My[0]):k==1?man(ro,rd,M1,Mp[1],Mx[1],My[1]):man(ro,rd,M2,Mp[2],Mx[2],My[2]); if(m.w<best&&m.x+m.z>.02){ c=wear(c,m,ICE,.95); if(m.x+m.z>.5) best=m.w; } }
  return vec4(c,best);
}`;
/** Three of the same person, each sure of a different down. */
const WHO: { at: V3; head: V3; front: V3; id: string }[] = [
  { at: [279, -96, -294], head: [0, 1, 0], front: [-0.75, 0, 0.66], id: 'a' }, { at: [290, -90, -300 + 0.6], head: [0, 0, 1], front: [-0.8, 0.6, 0], id: 'b' }, { at: [301, -84 - 1.2, -294], head: [0, -1, 0], front: [-0.7, 0, -0.7], id: 'c' },
];
export function lattice(g: Gfx, c: Ctx): Lens {
  const t = c.t, l = lens(titleEye(t)), s = lens(titleEye(Math.min(t, FREE))), T = c.solid('SPACE', 's6', 0.06), size = 3.4, stand = (u: number): ReturnType<typeof alive> => alive({ ...P.stand, flow: [0.6, -0.7, -0.3], spread: 0.2, wave: 0.2 }, u, 1);
  const who = WHO.map((w) => { const up = size * 0.45, at: V3 = [w.at[0] + w.head[0] * up, w.at[1] + w.head[1] * up, w.at[2] + w.head[2] * up]; return c.figure3(w.id, stand, l, { at, size, head: w.head, front: w.front, line: 2.4, most: 900 }); });
  c.space(SCENE, { TS: T.tex, Sb: T.box, Sw: 0.42, So: s.o, Sx: s.x, Sy: s.y, Sz: s.z, Sf: s.f, Sh: Math.floor((t - b(40.75)) / 0.1154), Sa: 1, Wv: 6 + ((t - b(40)) % 0.4615385) * 150, M0: who[0]!.FG, M1: who[1]!.FG, M2: who[2]!.FG, Mp: who.map((w) => w.Fp), Mx: who.map((w) => w.Fx), My: who.map((w) => w.Fy) }, titleEye, { most: 300 });
  void g; return l;
}
