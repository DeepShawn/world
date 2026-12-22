import type { Gfx } from '../gfx/exports';
import type { Ctx } from '../film';
import { clamp, EASE, lerp, prog } from '../core/ease';
import { alive } from '../figure/poses';
import { P } from '../figure/poses';
import { pose } from '../figure/rig';
import { add, type Eye, type Lens, lens, track, unit, type V3 } from '../gfx/world';
import { layout } from '../type/font';

/** 0:15–0:18.8. The name of the song is one line of code, and it is as tall as a town. Its only argument is a person. */
const b = (n: number): number => 0.298 + n * 0.4615385, CODE = 'world.execute(me);', EM = 50, ROW = -240;
export const HOME: V3 = [180, 0, ROW], LAST = b(40);
const stand = pose({ ...P.stand, flow: [0.75, -0.62, -0.35], respond: 0.5, spread: 0.22, wave: 0.2, head: [-0.08, 0.1, 0] });
export const person = (t: number): ReturnType<typeof alive> => alive(stand, t, 1);
/** From the middle of the ink to the middle of the row, standing on its baseline; in em. */
const L0 = layout(CODE, { size: 1, face: 'm6', track: 0, align: 'l' }), MID = [5.4 - (L0.x0 + L0.x1) / 2, (L0.y0 + L0.y1) / 2];
/** Towards the person: distance, side, height. */
const orbit = (t: number): V3 => { const s = Math.max(0, t - b(32)), r = 5.9 + 294 * Math.exp(-0.55 * s ** 2.2), a = lerp(-0.6435, 0, prog(t, 15.4, 16.9, '缓入缓出')) + 0.16 * Math.sin((t - 16.9) * 1.6) * prog(t, 16.9, 17.6, '缓入缓出'); return [HOME[0] + r * Math.sin(a), lerp(lerp(3.2, 13, prog(t, 15.1, 16.1, '缓入缓出')), 0.92, prog(t, 16.0, 17.5, '缓入缓出')), HOME[2] + r * Math.cos(a)]; };
/** Looking at the person, then over the edge: from b(38.6) the way down is the one the next shot falls along. */
const over = track<[number, number, number, number]>([[b(38.5), 180.6, 0.95, ROW + 6.2, 0], [b(39.1), 183, 3.0, ROW + 12.5, 0.36], [b(39.7), 185.4, 2.6, ROW + 17.2, 1.1], [b(40.2), 186, -0.8, ROW + 18, 1.5], [b(41), 186, -7.5, ROW + 18, Math.PI / 2], [b(42), 186, -19, ROW + 18, Math.PI / 2], [b(43), 186, -34, ROW + 18, Math.PI / 2], [b(44), 187, -56, ROW + 16, 1.42], [b(45), 196, -78, ROW + 2, 0.92], [b(46), 215, -89, ROW - 27, 0.26], [b(47), 243, -90.4, ROW - 51, 0], [b(48), 283, -90.6, ROW - 54, 0], [b(49), 328, -90.6, ROW - 54, 0]]);
export const spaceRoll = (t: number): number => 0.75 * prog(t, b(40.4), b(43.4), '缓入缓出') + (Math.PI * 2 - 0.75) * prog(t, b(43.2), b(47.6), '缓入缓出');
export const titleEye = (t: number): Eye => {
  if (t > b(39.4)) { const [x, y, z, nose] = over(t), q = over(t + 0.02), go = Math.atan2(q[0] - x, -(q[2] - z)) * prog(t, b(43.6), b(45.4), '缓入缓出'), f: V3 = [Math.sin(go) * Math.cos(nose), -Math.sin(nose), -Math.cos(go) * Math.cos(nose)], u: V3 = [Math.sin(go) * Math.sin(nose), Math.cos(nose), -Math.cos(go) * Math.sin(nose)]; return { pos: [x, y, z], at: add([x, y, z], f), up: u, roll: spaceRoll(t), fov: lerp(lerp(70, 82, prog(t, b(39), b(41), '缓入缓出')), 96, prog(t, b(46), b(48), '缓入')) }; }
  const s = t - b(32), A: V3 = [0, 3.2 + 6 * s, -66 * s], B = orbit(t), k = EASE['缓入缓出'](clamp((t - 15.12) / 1.2, 0, 1)), j = EASE['缓入缓出'](clamp((t - b(38)) / (b(39.4) - b(38)), 0, 1)), O = over(t), q = EASE['缓入缓出'](clamp((t - 15.6) / 1.2, 0, 1)), h = lerp(17, lerp(7, 2.1, prog(t, 17.1, 18.1, '缓入缓出')), q);
  let pos: V3 = [lerp(A[0], B[0], k), lerp(A[1], B[1], k), lerp(A[2], B[2], k)]; const at: V3 = [lerp(0, HOME[0], q), h, ROW]; if (j > 0) pos = [lerp(pos[0], O[0], j), lerp(pos[1], O[1], j), lerp(pos[2], O[2], j)]; const f0 = unit(add(at, pos, -1)), f1: V3 = [0, -Math.sin(O[3]), -Math.cos(O[3])], f = unit([lerp(f0[0], f1[0], j), lerp(f0[1], f1[1], j), lerp(f0[2], f1[2], j)]);
  return { pos, at: add(pos, f), roll: -0.32 * Math.sin(Math.PI * clamp((t - 15.5) / 1.6, 0, 1)), fov: lerp(74, 70, prog(t, 16.6, 17.9, '缓入缓出')) };
};
const SCENE = /* glsl */ `
const float E=${EM}.,Z=${ROW}.,CW=30.;
/** How far letter n stands out of the ground, 1 = all of it. */
float lift(float n){ float s=T-(15.067+n*.034); float u=clamp(s/.34,0.,1.); float k=1.-pow(1.-u,3.)*cos(u*7.); if(n>13.5&&n<15.5) k-=smoothstep(0.,1.,clamp((T-16.914)/.42,0.,1.))*1.15; return u<=0.?0.:k; }
float slide(float n){ return n==13.?Cl:n==16.?-Cl:0.; }
float one(vec3 p,float n){ p.x-=slide(n); float cx=(n+.5)*CW-9.*CW; vec2 u=vec2(p.x,p.y+(1.-lift(n))*52.)/E+Mb; return max(word(TT,Tb,u)*E,abs(p.x-cx)-CW*.5); }
/** Flat distance to the row, and which letter it is. */
vec2 row(vec3 p){ float x=p.x/CW+9.,n=clamp(floor(x),0.,17.),m=clamp(n+(fract(x)<.5?-1.:1.),0.,17.),a=one(p,n),q=one(p,m); vec2 r=a<q?vec2(a,n):vec2(q,m); if(Cl>0.&&p.x>90.&&p.x<270.){ float u=one(p,13.),v=one(p,16.); if(u<r.x) r=vec2(u,13.); if(v<r.x) r=vec2(v,16.); } return r; }
float map(vec3 p){ float z=abs(p.z-Z)-5.; if(z>6.) return z-.5; vec2 r=row(p); return thick(r.x,p.z-Z,5.); }
float beam(vec2 q){ q=abs(q-12.*floor(q/12.+.5)); return max(q.x,q.y)-.6; }
float cage(vec3 p){ p.y+=.6; return min(beam(p.xy),min(beam(p.yz),beam(p.xz))); }
float edge3(vec3 p,float w){ p.y+=.6; vec3 q=abs(p-12.*floor(p/12.+.5))-.6; vec3 a=abs(q); float e=1e9; if(max(q.x,q.y)<.02) e=min(e,max(a.x,a.y)); if(max(q.y,q.z)<.02) e=min(e,max(a.y,a.z)); if(max(q.x,q.z)<.02) e=min(e,max(a.x,a.z)); return ln(e,.045,w); }
vec3 sky(vec3 d){ float y=d.y; vec3 c=mix(NAVY*1.15,DEEP*.55,smoothstep(0.,.5,y)); c+=mix(CYAN,VIOLET,.45)*(.30*exp(-abs(y)*9.)+.42*exp(-abs(y)*60.)); 
  // the mouth of the shaft we fell out of, far above
  vec3 h=normalize(vec3(-.02,.47,-1.)),x=normalize(cross(h,vec3(0.,1.,0.))),v=cross(x,h); float k=dot(d,h); if(k>.6){ vec2 q=vec2(dot(d,x),dot(d,v))/k; float a=atan(q.y,q.x),s=PI/3.,r=length(q)*cos(mod(a,s)-s*.5); c+=ICE*(ln(r-.045,.0035,.0012)+.5*ln(r-.031,.0018,.0012)+.3*ln(r-.021,.0012,.0012))+CYAN*.35*exp(-abs(r-.045)*30.); } return c; }
vec4 stone(vec3 ro,vec3 rd,float far,int steps){ float t=0.; if(abs(rd.z)>1e-4){ float a=(Z+11.*sign(-rd.z)-ro.z)/rd.z; if(a>0.) t=max(t,a); } bool hit=false; float d; for(int i=0;i<steps;i++){ vec3 p=ro+rd*t; d=map(p); if(d<.0008*t+.002){ hit=true; break; } t+=d*.92; if(t>far||p.y>60.) break; if(abs(p.z-Z)>12.&&(p.z-Z)*rd.z>0.) break; } if(!hit||t>far) return vec4(0.,0.,0.,-1.);
  vec3 p=ro+rd*t; float q=foot(t),w=p.z-Z; vec2 r=row(p); float n=r.y,me=n>13.5&&n<15.5?1.:0.,s=T-(15.067+n*.034),fl=exp(-max(s-.05,0.)*5.),en=me>.5?1.:.80+.5*fl+.25*Pu; if(n==13.||n==16.) en=max(en,1.*smoothstep(0.,6.,Cl)+.3*Pu); vec3 c;
  bool front=abs(w)>4.98; if(front){ c=mix(mix(DEEP,NAVY,.8)*(.8+.02*p.y),ICE,me*.93); c+=mix(CYAN,ICE,.5)*fl*.35*(1.-me); float e=ln(r.x,.42,q); c=mix(c,ICE,e*sat(en)); c+=CYAN*.22*exp(r.x*.55)*en*(1.-me); c+=VIOLET*.10*rule(p.y,3.,.05,q)*(1.-me); }
  else { c=mix(DEEP,VIOLET,.10); c+=mix(VIOLET,CYAN,.35)*rule(w,2.,.09,q*1.5)*.55*(.5+en*.5); c+=ICE*ln(5.-abs(w),.3,q*1.5)*en; }
  return vec4(c,t); }
vec4 below(vec3 ro,vec3 rd){ float t=0.; for(int i=0;i<90;i++){ float d=cage(ro+rd*t); if(d<.0006*t+.001) break; t+=d; if(t>170.) break; } if(t>170.) return vec4(DEEP*.5,t); vec3 p=ro+rd*t; float q=foot(t+length(ro-Ro)); vec3 c=mix(DEEP,NAVY,.7); c+=mix(CYAN,ICE,.4)*edge3(p,q*1.2)*.95; return vec4(mix(c,DEEP*.5,1.-exp(-t*.016)),t); }
vec4 scene(vec3 ro,vec3 rd){
  float tf=rd.y<-1e-4?-ro.y/rd.y:1e9; vec4 L=stone(ro,rd,min(tf,1500.),110),b=body(ro,rd,Fx,Fy); vec3 c; float far;
  if(L.w>0.){ c=mix(L.rgb,sky(vec3(rd.x,0.,rd.z)),1.-exp(-L.w*.0009)); far=L.w; }
  else if(tf<1e8){ vec3 p=ro+rd*tf,nr=vec3(0.,1.,0.); float q=foot(tf),g=max(-rd.y,.02); vec2 e=vec2(q,q/g); float fr=.10+.80*pow(1.-g,3.);
    // rings run out from the feet when the two letters go down
    float rr=length(p.xz-vec2(180.,Z)),s=T-17.25,wv=0.; if(s>0.) for(int i=0;i<3;i++){ float u=rr-(s-float(i)*.16)*26.; wv+=sin(u*2.4)*exp(-u*u*.35)*exp(-rr*.03)*(1.-float(i)*.25); } nr=normalize(vec3((p.x-180.)/max(rr,.1)*wv*.10,1.,(p.z-Z)/max(rr,.1)*wv*.10));
    vec3 rf=reflect(rd,nr); rf.y=abs(rf.y); vec4 M=stone(p,rf,900.,64),m=body(p,rf,Fx,Fy); vec3 mc=M.w>0.?M.rgb:sky(rf); if(m.w<(M.w>0.?M.w:1e8)) mc=wear(mc,m,ICE,.9);
    vec2 a=p.xz-12.*floor(p.xz/12.+.5); float gr=max(ln(abs(a.x)-.6,.035,e.x*1.3),ln(abs(a.y)-.6,.035,e.y)); float sub=mesh(p.xz,2.4,.012,e); float dim=exp(-tf*.004);
    vec3 base=mix(DEEP*.7,NAVY,.35); if(Gl>0.){ vec4 u=below(p,rd); float bm=min(abs(a.x),abs(a.y))<.6?1.:0.; base=mix(base,bm>.5?mix(DEEP,NAVY,.7):u.rgb,Gl); fr=mix(fr,fr*.25,Gl); }
    c=mix(base,mc,fr)+mix(CYAN,ICE,.25)*(gr*.55*(1.+.6*Pu)+sub*.10*(1.-Gl))*dim+CYAN*max(wv,0.)*.25; c=mix(c,sky(vec3(rd.x,0.,rd.z)),1.-exp(-tf*.0016)); far=tf; }
  else { c=sky(rd); far=6e4; }
  if(b.w<far){ c=wear(c,b,ICE,.95); if(b.x+b.z>.5) far=b.w; }
  return vec4(c,far);
}`;
export function title(g: Gfx, c: Ctx): Lens {
  const t = c.t, l = lens(titleEye(t)), T = c.solid(CODE, 'm6', 0, 190), size = 2.06, F = -0.95, fig = c.figure3('me', person, l, { at: [HOME[0], size * 0.45, HOME[2]], size, front: [Math.sin(F), 0, Math.cos(F)], line: 2.6 });
  c.space(SCENE, { T: t, Pu: c.beat, Gl: prog(t, b(38), b(39.4), '缓入缓出'), Cl: 33 * prog(t, b(36), b(38), '缓入缓出'), TT: T.tex, Tb: T.box, Mb: MID, ...fig }, titleEye, { most: 260 }); void g; return l;
}
