import type { Gfx } from '../gfx/exports';
import type { Ctx } from '../film';
import { clamp, EASE, lerp, prog } from '../core/ease';
import { alive, P, run } from '../figure/poses';
import { type Eye, type Lens, lens, onBoard, track, type V3 } from '../gfx/world';
import { layout } from '../type/font';

// Chapter 4: what a machine would call its senses. Current, sight, dizziness, the way back through time, and two threads that become one.
const b = (n: number): number => 0.298 + n * 0.4615385, beats = (t: number): number => (t - 0.298) / 0.4615385;
/** Middle of one letter, in em from the middle of the word. */
export const spot = (w: string, i: number, tr: number): number => { const l = layout(w, { size: 1, face: 's6', track: tr }), g = l.glyphs[i]!; return g.x + (g.o.x0 + g.o.x1) / 2 - (l.x0 + l.x1) / 2; };
/** A second outline in the same scene. */
const MAN = /* glsl */ `vec4 man(vec3 ro,vec3 rd,sampler2D F,vec4 P,vec3 x,vec3 y){ vec3 n=cross(x,y); float d=dot(rd,n); if(P.w<=0.||abs(d)<1e-4) return vec4(0.,0.,0.,1e9); float t=dot(P.xyz-ro,n)/d; if(t<=0.) return vec4(0.,0.,0.,1e9); vec3 q=ro+rd*t-P.xyz; vec2 u=vec2(dot(q,x),dot(q,y))/P.w+.5; if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) return vec4(0.,0.,0.,1e9); return vec4(texture(F,u).rgb,t); }`;
const SQUASH = `if(Sq<1.) rd=normalize(Cx*dot(rd,Cx)+Cy*dot(rd,Cy)/Sq+Cz*dot(rd,Cz));`;

// ---------------------------------------------------------------- 0:44.5–0:47.9, alternating and direct current
/** Letters that are the cut end of a cable: their bodies run back into the distance and carry the current. Alternating, they swing; direct, they are straight. */
const HX = spot('DC', 0, 0.05) * 15, CUR = track<[number, number, number, number, number, number, number]>([[b(95.8), 2.4, -5.9, 9.6, -0.6, -6.3, 0, 74], [b(97.4), -4.6, -4.8, 13, 0, -4.8, -12, 84], [b(99.4), 4.4, -1.2, 18.5, 0, -1.4, 0, 78], [b(100.5), -6, 0, 17, 0, -1.2, -4, 74], [b(101.4), 4.6, 0, 16.5, 0, -0.8, -2, 72], [b(102), HX * 0.2, 0, 16, HX * 0.1, -0.2, -4, 70], [b(102.4), HX * 0.85, 0, 10.5, HX, 0, -20, 84], [b(102.66), HX, 0, 0, HX, 0, -40, 104], [b(103.1), HX, 0, -66, HX, 0, -120, 112]]);
const curEye = (t: number): Eye => { const q = CUR(t); return { pos: [q[0], q[1], q[2]], at: [q[3], q[4], q[5]], fov: q[6], roll: 0.16 * Math.sin(Math.PI * beats(t)) * prog(t, b(96.5), b(98), '缓入缓出') * (1 - prog(t, b(101.4), b(102), '缓入')) }; };
const CURRENT = /* glsl */ `
const float EM=15.;
vec2 off(float z){ float s=max(-z,0.),a=Am*smoothstep(0.,18.,s); return a*vec2(sin(s*.17-Ph),.5*cos(s*.13-Ph*.8)); }
float sh(vec3 p){ return word(WD,Wb,(p.xy-off(p.z))/EM)*EM; }
vec4 scene(vec3 ro,vec3 rd){
  ${SQUASH}
  vec3 fog=DEEP*.5,c=fog; float far=300.,t=.05; bool hit=false;
  if(rd.z<0.||ro.z<0.){ if(ro.z>0.) t=max(t,ro.z/-rd.z-.01); for(int i=0;i<130;i++){ vec3 p=ro+rd*t; float d=thick(sh(p),p.z+75.,75.); if(d<.0006*t+.001){ hit=true; break; } t+=d*.72; if(t>far) break; } }
  if(hit){ vec3 p=ro+rd*t; float f=foot(t); vec2 q=p.xy-off(p.z); if(p.z>-.04-.001*t){ float d=word(WD,Wb,q/EM)*EM; vec2 g=(fract(q/.55)-.5)*.55; float o=sat(.5-(length(g)-.17)/f); c=mix(mix(DEEP,CYAN,.16)+CYAN*.4*o,ICE*(.84+.16*o),Li); c=mix(c,ICE,ln(d+.10,.07,f)); }
    else { vec2 e=vec2(.06,0.); vec2 n=normalize(vec2(sh(p+e.xyy)-sh(p-e.xyy),sh(p+e.yxy)-sh(p-e.yxy))+1e-6); float s=dot(q,vec2(-n.y,n.x)),pu=pow(.5+.5*cos(-p.z*TAU/24.-Fl),8.); vec3 hue=mix(CYAN,VIOLET,sat(-p.z/90.)); float fr=f/max(abs(dot(normalize(rd.xy+1e-5),n)),.3); c=mix(DEEP,NAVY,.75)+hue*rule(s,.55,.05,fr)*(.35+1.4*pu)*(.3+.7*Li)+hue*.12*pu; }
    c=mix(c,fog,1.-exp(-t*.0095)); far=t; }
  // two sheets of wires, below and above
  for(int i=0;i<2;i++){ float Y=i==0?-8.2:11.5,tp=(Y-ro.y)/rd.y; if(tp<=0.||tp>far) continue; vec3 p=ro+rd*tp; float f=foot(tp),s=-p.z,ox=Am*.9*sin(s*.17-Ph)*(1.-exp(-abs(s)*.04)),x=p.x-ox,k=floor(x/1.4+.5),sl=abs(Am*.9*.17*cos(s*.17-Ph)); float w=f*(1.+sl/max(abs(rd.y),.05)*.6),pu=pow(.5+.5*cos(s*TAU/24.-Fl+h2(vec2(k,2.))*5.),14.); vec3 hue=mix(CYAN,VIOLET,sat(tp/110.)); c+=hue*rule(x,1.4,.05,w)*(.42+2.2*pu)*exp(-tp*.016)*(i==0?1.:.7); if(i==0) c+=ICE*.4*exp(-dot(p.xz-Fp.xz,p.xz-Fp.xz)*.5)*rule(x,1.4,.05,w); }
  if(Fp.w>0.){ vec4 h=body(ro,rd,Fx,Fy); if(h.w<far){ c=wear(c,h,ICE,.92); if(h.x+h.z>.5) far=h.w; } }
  return vec4(c,far);
}`;
export function current(g: Gfx, c: Ctx): Lens {
  const t = c.t, u = beats(t), l = lens(curEye(t)), dc = u >= 102, T = c.solid(dc ? 'DC' : 'AC', 's6', 0.05, 150), am = 5.2 * prog(t, b(96), b(97.4), '缓入缓出') * (1 - prog(t, b(101.45), b(102), '强缓入')), size = 3.4, swing = 3.4 * Math.sin(Math.PI * u), lit = dc ? 1 : prog(t, 46.2, 46.3, '硬切') * (0.35 + 0.65 * prog(t, 46.46, 46.56, '缓出'));
  const fig = c.figure3('m', (s) => run((beats(s) / 2) % 1), l, { at: [0, -8.2 + size * 0.47, 3.6], size, front: [0.25, 0, -1], span: 27, mid: 9.4, line: 2.8 });
  c.space(CURRENT, { T: t, Sq: 0.003 + 0.997 * prog(t, 44.54, b(97.1), '缓入缓出'), Am: am, Ph: dc ? 0 : swing, Fl: dc ? (t - b(102)) * 60 : swing * 2.6, Li: lit, WD: T.tex, Wb: T.box, ...fig, Fp: u > 102.3 ? [0, 0, 0, 0] : fig.Fp }, curEye, { most: 300 });
  const sq = 1 - prog(t, 44.54, 44.86, '缓出'); if (sq > 0) g.line(0, 540, 1920, 540, 3, 'ice', sq); return l;
}

// ---------------------------------------------------------------- 0:47.9–0:49.8, sight
/** Darkness that is only there where a sweep of light has touched it. */
const SX = track<[number, number, number, number]>([[b(103), 0, 0, 0, 74], [b(104.4), 14.5, -0.4, 0, 72], [b(105.9), 19.2, 0.3, 0, 68], [b(106.4), 21.5, 2.2, 1, 74], [b(107.2), 33, 3.0, 6, 96]]);
const seeEye = (t: number): Eye => { const q = SX(t); return { pos: [q[0], -6.5 + q[1], 0.7 * Math.sin(t * 1.9)], at: [q[0] + 10, -6.5 + q[1] - 0.28 * q[2], 0], fov: q[3], roll: 0.35 * Math.sin((beats(t) - 103) * 0.8) }; };
const SEE = /* glsl */ `
${MAN}
const float K=TAU/26.;
float gy(vec3 p){ p*=K; return dot(sin(p),cos(p.yzx)); }
float cave(vec3 p){ float d=(.16-gy(p))/K*.5,r=7.4-length((p-vec3(26.,-6.5,0.))*vec3(1.,1.15,1.)),h=clamp(.5+.5*(d-r)/3.,0.,1.); return mix(r*.85,d,h)+3.*h*(1.-h); }
float say(vec3 p){ return thick(word(WD,Wb,vec2(p.z,p.y+6.5)/2.9)*2.9,p.x-27.,.55); }
float disc(vec2 u,float s,float r,float f){ return mix(sat(.5-(length((fract(u/s)-.5)*s)-r)/f),PI*r*r/(s*s),smoothstep(.3,.7,f/s)); }
vec4 scene(vec3 ro,vec3 rd){
  float t=.05,far=120.; int m=0; for(int i=0;i<110;i++){ vec3 p=ro+rd*t; float d=cave(p),s=say(p); if(min(d,s)<.0008*t+.002){ m=s<d?2:1; break; } t+=min(d,s*.95); if(t>far) break; }
  vec3 c=vec3(0.); if(m>0){ vec3 p=ro+rd*t; float f=foot(t); vec2 e=vec2(.03,0.); vec3 n=m==1?normalize(vec3(cave(p+e.xyy)-cave(p-e.xyy),cave(p+e.yxy)-cave(p-e.yxy),cave(p+e.yyx)-cave(p-e.yyx))):p.x<26.47?vec3(-1.,0.,0.):vec3(0.,1.,0.),a=abs(n); vec2 u=a.x>a.y&&a.x>a.z?p.yz:a.y>a.z?p.xz:p.xy; float gl=0.,fr=0.,dd=0.;
    for(int i=0;i<4;i++){ float d=length(p-Pl[i].xyz),k=Pl[i].w-d; if(Pl[i].w<=0.||k<0.) continue; gl+=exp(-k*.075); fr+=exp(-k*k*1.2); dd=d; }
    float q=f/max(abs(dot(rd,n)),.25); if(m==1){ vec3 hue=mix(CYAN,VIOLET,sat(length(p-ro)/60.)); float dt=disc(u,.36,.085,q),iso=rule(p.y,1.2,.03,q/max(1.-a.y,.2)); c=hue*(dt*1.35+iso*.55+.05)*gl+mix(hue,ICE,.6)*fr*(.25+dt*1.5+iso); c*=.55+.45*abs(dot(rd,n)); }
    else { float dt=disc(u,.16,.055,q); c=(p.x<26.47?ICE*(.25+.75*dt)*1.1:VIOLET*(.15+rule(p.x,.14,.02,q)))*sat(gl*1.5)+ICE*fr; }
    c*=exp(-t*.012); far=t; }
  vec4 h=man(ro,rd,M1,Mp,Mx,My); if(h.w<far){ float gl=0.; for(int i=0;i<4;i++){ float k=Pl[i].w-length(Mp.xyz-Pl[i].xyz); if(Pl[i].w>0.&&k>0.) gl+=exp(-k*.06); } c=wear(c,h,VIOLET*sat(gl*1.6),.9); if(h.x+h.z>.5) far=h.w; }
  return vec4(c+DEEP*.12,far);
}`;
export function sight(g: Gfx, c: Ctx): Lens {
  const t = c.t, l = lens(seeEye(t)), T = c.solid('SIGHT', 's6', 0.16, 130), pulse = [103.05, 104, 105, 106].map((n, i) => { const o = seeEye(b(n)).pos; return [o[0] + (i === 3 ? 2 : 0), o[1], o[2], Math.max(0, (t - b(n)) * (i === 3 ? 44 : 40))]; });
  const you = c.figure3('y', (s) => alive({ ...P.stand, flow: [0.4, -0.8, -0.3], spread: 0.18, wave: 0.15 }, s, 0.8), l, { at: [44, -6.5, 1.5], size: 7, front: [-0.8, 0, -0.55], line: 2.8, span: 22, mid: 9.2 });
  c.space(SEE, { T: t, WD: T.tex, Wb: T.box, Pl: pulse, M1: you.FG, Mp: you.Fp, Mx: you.Fx, My: you.Fy, Fp: [0, 0, 0, 0], FG: you.FG }, seeEye, { most: 150 }); void g; return l;
}

// ---------------------------------------------------------------- 0:49.8–0:51.6, dizzy
/** Drums of letters inside drums of letters, every other one turning against the last. */
const spinAt = (t: number): number => { const u = clamp((t - 49.76) / 1.84, 0, 1); return 0.9 * u + 3.1 * u * u; };
const dizEye = (t: number): Eye => { const u = clamp((t - 49.76) / 1.84, 0, 1), a = t * 3.1, z = -(18 * u + 20 * u * u); return { pos: [0.9 * Math.cos(a) * u, 0.9 * Math.sin(a) * u, z], at: [0.5 * Math.sin(t * 2.3), 0.5 * Math.cos(t * 2.1), z - 12], roll: 0.5 * Math.sin(u * 4.4) + 1.1 * u * u, fov: lerp(84, 112, u) }; };
const DRUM = /* glsl */ `
float two(vec3 p){ vec3 q=p-Wp; vec2 r=q.xy*rot(-Wr); float a=word(WD,Wb,(r-vec2(Gh,.12*Gh))/EMw)*EMw,e=word(WD,Wb,(r+vec2(Gh,.12*Gh))/EMw)*EMw; return min(thick(a,q.z,.45),thick(e,q.z+1.1*abs(Gh),.45)); }
vec4 scene(vec3 ro,vec3 rd){
  vec3 c=DEEP*.4; float far=200.,A=max(dot(rd.xy,rd.xy),1e-6),B=dot(ro.xy,rd.xy);
  for(int i=5;i>=0;i--){ float n=float(i),R=4.6+n*2.6+n*n*.35,C=dot(ro.xy,ro.xy)-R*R,t=(-B+sqrt(max(B*B-A*C,0.)))/A; if(t>190.) continue; vec3 p=ro+rd*t; float s=mod(n,2.)<.5?1.:-1.,H=R*.62,em=H*.92,row=floor(p.z/H),cir=TAU*R,N=max(3.,floor(cir/((Wb.x-.72)*em))),a=atan(p.y,p.x)+s*Sp*(1.5-.12*n)+.03*s*p.z/(1.+.1*n)+row*1.7; vec2 q=vec2((fract(a/TAU*N)-.5)*cir/N,(.5-fract(p.z/H))*H); float f=foot(t)*clamp(R*length(rd)/max(abs(dot(rd.xy,p.xy)),.01),1.,5.)*.55,d=word(WD,Wb,q/em)*em,fade=exp(-t*.026),solid=mod(row+n,2.);
    vec3 hue=i==0?ICE:mix(CYAN,VIOLET,fract(n*.5)*1.6*.8); float al=solid>.5?sat(.5-d/f):ln(d+.03*em,.018*em,f); c=mix(c,DEEP*.4,sat(.5-(d-.09*em)/f)*.55*step(.5,solid)); c=mix(c,hue*(i==0?1.05:.8),al*fade*(solid>.5?.92:1.)); c+=hue*ln(q.y-.485*H,.02*H,f)*.5*fade; }
  float t=max(.05,(Wp.z+1.8-ro.z)/min(rd.z,-1e-3)); bool hit=false; if(Wa>0.&&t>0.) for(int i=0;i<60;i++){ vec3 p=ro+rd*t; float d=two(p); if(d<.004){ hit=true; break; } t+=d*.9; if(p.z<Wp.z-3.) break; }
  if(hit){ vec3 p=ro+rd*t-Wp; bool sec=p.z<-.5-.01; float f=foot(t); float top=sec?abs(p.z+1.1*abs(Gh)-.45):abs(p.z-.45); c=top<.012+.001*t?(sec?mix(DEEP,CYAN,.75):ICE):mix(DEEP,VIOLET,.25)+VIOLET*.7*rule(p.z,.18,.03,f); far=t; }
  if(Fp.w>0.){ vec4 h=body(ro,rd,Fx,Fy); if(h.w<far){ c=wear(c,h,ICE,.92); if(h.x+h.z>.5) far=-h.w; } }
  return vec4(c,far);
}`;
export function dizzy(g: Gfx, c: Ctx): Lens {
  const t = c.t, l = lens(dizEye(t)), T = c.solid('DIZZY', 's6', 0.03, 130), e = dizEye(t), u = clamp((t - 49.76) / 1.84, 0, 1), show = prog(t, 49.86, 50.2, '强缓出'), at: V3 = [0, -2.6, e.pos[2] - 13.5], tilt = -0.35 * Math.sin(u * 5);
  const h: V3 = [Math.sin(-u * 5.6 * u), Math.cos(-u * 5.6 * u), 0], fig = c.figure3('m', (s) => alive(P.float, s, 1.4), l, { at: [0, 2.7, e.pos[2] - 12], size: 5.4, front: [0.4, 0, 0.9], head: h, line: 2.8, span: 27, mid: 9.4 });
  c.space(DRUM, { T: t, Sp: spinAt(t), WD: T.tex, Wb: T.box, Wp: at, Wr: tilt, Wa: show > 0 ? 1 : 0, Gh: 1.5 * Math.sin(Math.PI * clamp((t - 50.05) / 1.5, 0, 1)) ** 2, EMw: 5.4 * (0.4 + 0.6 * show), ...fig }, dizEye, { most: 230 }); void g; return l;
}

// ---------------------------------------------------------------- 0:51.6–0:55.3, AD and BC
/** Flying backwards: each year bursts in from behind the eye and shrinks away. There is no year zero, so the way from 1 AD to 1 BC goes through the floor. */
const YEARS = ['2048', '1024', '512', '256', '128', '64', '32', '16', 'AD 8', 'AD 4', 'AD 2', 'AD 1', 'BC 1', 'BC 2', 'BC 4', 'BC 8', 'BC 16', 'BC 32'], SIGNS = 'ABCD0123456789', GAPZ = 17;
const nth = (t: number): number => 2 * (beats(t) - 112), over = (t: number): number => EASE['缓入缓出'](clamp((nth(t) - 10.9) / 1.35, 0, 1));
const adEye = (t: number): Eye => { const n = nth(t), z = -n * GAPZ - 1.5, k = over(t), y = 2.4 * Math.cos(Math.PI * k); return { pos: [0.6 * Math.sin(n * 0.4), y, z], at: [0.4 * Math.sin(n * 0.4 - 0.5), y + 1.75 * Math.cos(Math.PI * k), z + 10], roll: Math.PI * k + 0.1 * Math.sin(n * 0.5), fov: 82 + 16 * Math.sin(Math.PI * k) }; };
const AGE = /* glsl */ `
const float G=${GAPZ}.,EM=11.;
float num(vec2 q,int i){ int n=int(texelFetch(NT,ivec2(0,i),0).r+.5); float w=EM*.68,x=q.x/w+float(n)*.5,k=clamp(floor(x),0.,float(n)-1.),s=texelFetch(NT,ivec2(1+int(k),i),0).r; vec2 u=vec2((x-k-.5)*w,q.y)/EM; float d=s<0.?EM*.3:sign1(CASE,s,u)*EM,o=length(max(abs(q)-vec2(float(n)*w*.5,EM*.47),0.)); return o>0.?o+max(d,0.)*.4+.02:d; }
float map(vec3 p,out int i,out float dz){ i=int(clamp(floor(-p.z/G+.5),0.,${YEARS.length - 1}.)); dz=p.z+float(i)*G; vec2 q=i>=12?vec2(p.x,-p.y-7.8):vec2(-p.x,p.y-7.8); float nb=(i==0&&dz>0.)||(i==${YEARS.length - 1}&&dz<0.)?1e9:G-abs(dz)-1.1; return min(thick(num(q,i),dz,1.2),nb); }
vec3 go(vec3 ro,vec3 rd,out float t,int N){ vec3 fog=DEEP*.5,c=fog; t=.05; int id=0; float dz=0.; bool hit=false; float lim=rd.y*sign(ro.y+1e-6)<0.?-ro.y/rd.y:1e9; for(int i=0;i<N;i++){ vec3 p=ro+rd*t; float d=map(p,id,dz); if(d<.0006*t+.002){ hit=true; break; } t+=d*.93; if(t>260.||t>lim) break; } if(!hit||t>lim){ t=1e9; return c; }
  vec3 p=ro+rd*t; float f=foot(t),old=sat((Nn-float(id))/9.); bool bc=id>=12; vec3 hue=bc?VIOLET:CYAN; if(abs(abs(dz)-1.2)<.03+.001*t){ c=mix(bc?mix(ICE,VIOLET,.45):ICE,hue*.7,sat(old*1.6)); } else c=mix(DEEP,hue,.14)+hue*rule(dz,.4,.035,f*1.4)*.75; return mix(c,fog,1.-exp(-t*.0085)); }
vec4 scene(vec3 ro,vec3 rd){
  float t; vec3 c=go(ro,rd,t,90); float far=min(t,260.),tf=-ro.y/rd.y;
  if(tf>0.&&tf<far){ vec3 p=ro+rd*tf,r=vec3(rd.x,-rd.y,rd.z); float f=foot(tf),e=f/max(abs(rd.y),.03); vec2 o=p.xz-vec2(0.,-11.5*G); float rr=length(o); float t2; p.y=1e-3*sign(ro.y); vec3 m=go(p,r,t2,60); c=mix(DEEP*.5,m,.34+.3*pow(1.-abs(rd.y),4.)); vec3 hue=mix(CYAN,VIOLET,sat((-p.z/G-10.)/3.)); c+=hue*(.5*rule(p.z,G*.5,.06,e)+.16*rule(p.z,G*.1,.03,e)+.35*rule(p.x,G*.5,.05,mix(f,e,.4)))*exp(-tf*.012); float w=(Nn-11.5)*9.; if(w>0.) for(int i=0;i<4;i++) c+=ICE*ln(rr-w*(1.+.6*float(i)),.10,e)*exp(-w*.05)*.8; far=tf; }
  if(Fp.w>0.){ vec4 h=body(ro,rd,Fx,Fy); if(h.w<far){ c=wear(c,h,ICE,.92); if(h.x+h.z>.5) far=-h.w; } }
  return vec4(c,far);
}`;
export function eras(g: Gfx, c: Ctx): Lens {
  const t = c.t, l = lens(adEye(t)), e = adEye(t), n = nth(t), k = over(t), s = Math.cos(Math.PI * k), size = 3.0, tab = c.once('years', () => { const v = new Float32Array(9 * YEARS.length).fill(-1); YEARS.forEach((y, i) => { v[i * 9] = y.length; [...y].forEach((ch, j) => (v[i * 9 + 1 + j] = SIGNS.indexOf(ch))); }); return c.film.stage.g.numbers(9, YEARS.length, v); });
  const up: V3 = [-Math.sin(Math.PI * k), Math.cos(Math.PI * k), 0], fig = c.figure3('m', (q) => run((1 - ((beats(q) / 2) % 1)) % 1), l, { at: [e.pos[0] + up[0] * -0.9, s * 1.42 * 1 + (1 - Math.abs(s)) * 0, e.pos[2] + 8.6], size, front: [0.35, 0, 1], head: up, span: 27, mid: 9.4, line: 2.8 });
  c.space(AGE, { T: t, Nn: n, NT: tab, CASE: c.case(SIGNS), ...fig }, adEye, { most: 280 });
  const q = onBoard(l, [0, 0, e.pos[2] + 1200]); if (q) { const a = prog(t, b(118.2), b(119.2), '缓入'); g.halo(q[0], q[1], 40 + 60 * a, 'cyan', 0.25 + 0.5 * a); g.disc(q[0], q[1], 2 + 3 * a, 'ice', 1); } return l;
}

// ---------------------------------------------------------------- 0:55.3–0:59.4, unite
/** Two threads wound around each other. They come closer, and so do the two outlines at the end of the way. */
const WZ = -27, WLEN = 26, WEM = 5.2, TWI = 0.055, UX = spot('UNITE', 0, 0.02) * WEM, bend = (z: number): number => TWI * clamp(WZ - z, 0, WLEN * 1.4);
const UZ = track<[number, number]>([[b(119.1), 46, 76], [b(121.3), -6, 82], [b(122.3), -13.5, 74], [b(123.5), -16.5, 72], [b(124.3), -29, 92], [b(125.2), -60, 104], [b(126.4), -91, 80], [b(127.4), -102, 58], [b(128.2), -109.6, 44]]);
const uniEye = (t: number): Eye => { const q = UZ(t), z = q[0], side = (v: number, from: number): number => EASE['缓入缓出'](clamp((-v - from) / 7.5, 0, 1)) * (1 - EASE['缓入缓出'](clamp((-v - 56) / 22, 0, 1))), w = side(z, 18), a = bend(z), x = UX * w, y = 0.5 * w, zz = z - 9, a2 = bend(zz), w2 = side(zz, 26.5); return { pos: [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z], at: [UX * w2 * Math.cos(a2), UX * w2 * Math.sin(a2), zz], roll: a * w + 0.12 * Math.sin(t), fov: q[1] }; };
const UNITE = /* glsl */ `
${MAN}
const float TW=.115,H=3.4;
float Rad(float z){ return 8.*smoothstep(-111.,-64.,z); }
vec2 turn(vec2 p,float a){ float c=cos(a),s=sin(a); return vec2(c*p.x+s*p.y,-s*p.x+c*p.y); }
float map(vec3 p,out int m){ float R=Rad(p.z); vec2 q=turn(p.xy,TW*p.z+Ph); float r=mix(.10,.75,sat(R/6.)),a=length(vec2(q.x-R,q.y))-r,e=length(vec2(q.x+R,q.y))-r,d=min(a,e); m=a<e?1:2; float k=floor(p.z/H+.5),z=k*H; if(p.z>-96.){ float R2=Rad(z); vec2 g=turn(p.xy,TW*z+Ph); float gap=R2*smoothstep(26.,6.,Cp-z)*.96,x=abs(g.x),dx=max(max(x-R2,gap-x),0.),s=length(vec3(dx,g.y,p.z-z))-.17; if(s<d){ d=s; m=g.x>0.?3:4; } }
  float zz=${WZ}.-p.z; if(Wa>0.){ vec2 w=turn(p.xy,${TWI}*clamp(zz,0.,${WLEN}.)); float s=thick(word(WD,Wb,w/${WEM})*${WEM},zz-${WLEN / 2}.,${WLEN / 2}.); if(s<d){ d=s; m=5; } } return d*.78; }
vec4 scene(vec3 ro,vec3 rd){
  vec3 fog=DEEP*.5,c=fog; float t=.05,far=170.,gl1=0.,gl2=0.; int m=0,k; bool hit=false; for(int i=0;i<130;i++){ vec3 p=ro+rd*t; float d=map(p,k); if(d<.0007*t+.002){ m=k; hit=true; break; } if(k==1) gl1=max(gl1,.02*t/max(d,.02*t)*.6); if(k==2) gl2=max(gl2,.02*t/max(d,.02*t)*.6); t+=d; if(t>far) break; }
  if(hit){ vec3 p=ro+rd*t; float f=foot(t); vec3 A=CYAN,B=VIOLET; float join=smoothstep(-84.,-111.,p.z); A=mix(A,ICE,join); B=mix(B,ICE,join); float pu=pow(.5+.5*cos((p.z+Pz)*TAU/20.),10.);
    if(m<=2){ vec3 h=m==1?A:B; vec2 q=turn(p.xy,TW*p.z+Ph)-vec2(m==1?Rad(p.z):-Rad(p.z),0.); float an=atan(q.y,q.x)/TAU*7.+p.z*.35; c=mix(DEEP,h,.20)+h*(rule(an,1.,.10,f*3.)*.8+.9*pu)+ICE*.5*pu; }
    else if(m<=4){ vec3 h=m==3?A:B; c=h*(.45+.8*pu); }
    else { if(p.z>${WZ}.-.03-.001*t) c=ICE; else { vec2 w=turn(p.xy,${TWI}*(${WZ}.-p.z)); c=mix(DEEP,VIOLET,.16)+mix(CYAN,VIOLET,.5+.5*sin(w.x*.6))*rule(p.z,.8,.05,f*1.3)*.75; } }
    c=mix(c,fog,1.-exp(-t*.0105)); far=t; }
  c+=CYAN*gl1*.10+VIOLET*gl2*.10;
  vec4 u=man(ro,rd,M1,Mp,Mx,My),h=body(ro,rd,Fx,Fy); if(u.w<far+4.&&Mp.w>0.) c=wear(c,u,VIOLET,.55*(1.-Jo)); if(Fp.w>0.&&h.w<far+4.) c=wear(c,h,ICE,.35); 
  return vec4(c*Dk,far);
}`;
export function unite(g: Gfx, c: Ctx): Lens {
  const t = c.t, u = beats(t), l = lens(uniEye(t)), T = c.solid('UNITE', 's6', 0.02, 130), size = 13, near = lerp(5.6, 0, prog(t, b(124.4), b(126.6), '缓入缓出')), stand = (s: number): ReturnType<typeof alive> => alive({ ...P.reach, flow: [0, 0.2, -1], spread: 0.25, wave: 0.2 }, s, 1);
  const me = c.figure3('m', stand, l, { at: [-near, 0, -110], size, front: [0.93, 0, 0.36], line: 2.6, span: 24, mid: 9.6 }), you = c.figure3('y', stand, l, { at: [near, 0, -110.2], size, front: [-0.93 + 1.86 * prog(t, b(125.6), b(126.6), '缓入缓出'), 0, 0.36], line: 2.6, span: 24, mid: 9.6 }), dark = 1 - prog(t, b(126.9), b(127.75), '缓入缓出');
  c.space(UNITE, { T: t, Ph: 0.5 * (t - 55), Pz: (t - 55) * 22, Cp: l.o[2], WD: T.tex, Wb: T.box, Wa: u > 120.6 && u < 125.6 ? 1 : 0, Jo: near < 0.05 ? 1 : 0, Dk: dark, M1: you.FG, Mp: you.Fp, Mx: you.Fx, My: you.Fy, ...me }, uniEye, { most: 210 });
  const q = onBoard(l, [0, 0, -111]); if (q) { const a = Math.max(1 - prog(t, 55.3, b(120.4), '缓出'), prog(t, b(126.6), b(127.6), '缓入')); g.halo(q[0], q[1], 70, 'cyan', 0.7 * a); g.disc(q[0], q[1], 5, 'ice', a); } return l;
}
