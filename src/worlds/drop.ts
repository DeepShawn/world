import type { Gfx } from '../gfx/exports';
import { type Ctx, onBoard } from '../film';
import { clamp, EASE, lerp, prog } from '../core/ease';
import { wander } from '../core/rng';
import { act, alive, P } from '../figure/poses';
import { pose } from '../figure/rig';
import { add, type Eye, type Lens, lens, type V3 } from '../gfx/world';
import { layout } from '../type/font';

/** 0:00–0:15. The cursor falls into a shaft with no bottom, and the camera goes after it. */

/** Metres between two lamps: at full speed the camera passes one on every eighth note. */
const LY = 14.3, V = LY / 0.2307692, S1 = 5.5, GO = 1.465;
/** How deep the camera is. */
export const depth = (t: number): number => { if (t < GO) return 0.24 * t * (1 - t / GO / 2) ; const s = t - GO, k = Math.max(0, 1 - s / S1); return 0.12 * GO + V * (s - (S1 / 3) * (1 - k ** 3)); };
export const OUT = 11.32, END = depth(OUT) - 6, LAND = 15.1;
const GAP = 620, GR = 1200, WS = 150, PW = 2.0, PD = 6.6;
/** Where the middle of the letter O sits, in em from the middle of the word: the camera always goes through it. */
const hole = (w: string, track: number): number => { const l = layout(w, { size: 1, face: 's6', track }), g = l.glyphs.find((q) => q.ch === 'O'); return g ? g.x + (g.o.x0 + g.o.x1) / 2 - (l.x0 + l.x1) / 2 : 0; };
const HOLE: Record<string, number> = { POWER: hole('POWER', 0.02), OBJECT: hole('OBJECT', 0.02), WORLD: hole('WORLD', 0.03), DATA: 0, SHIELD: 0 }, OX = HOLE.WORLD!;
/** The dive towards the ground and the pull-out: height, way forward, angle of the nose above straight down. */
const PULL = 13.72, H0 = GAP * Math.exp(-(PULL - OUT) * 1.12), RAD = H0 - 3.2;
const dive = (t: number): [number, number, number] => { if (t < PULL) return [GAP * Math.exp(-(t - OUT) * 1.12), 0, 0]; const u = t - PULL, s = H0 * 1.12 * u + 9 * u * u, a = s / RAD; return a < Math.PI / 2 ? [H0 - RAD * Math.sin(a), RAD * (1 - Math.cos(a)), a] : [3.2, RAD + s - (RAD * Math.PI) / 2, Math.PI / 2]; };
/** One full turn between the shield and the end of the shaft, faster and faster, then it glides out. */
export const roll = (t: number): number => { const f = (x: number): number => 0.4 * Math.max(0, x - 3.99) ** 1.35; if (t < OUT) return 0.05 * Math.sin(t * 0.7) * Math.min(1, t) * (1 - prog(t, 9, OUT, '匀速')) + f(t); const s = Math.min(1, (t - OUT) / 1.0), w = (f(OUT) - f(OUT - 0.01)) * 100, rest = Math.PI * 2 - f(OUT) - w * 0.5; return f(OUT) + w * (s - s * s / 2) + rest * EASE['缓入缓出'](s); };
export const dropEye = (t: number): Eye => {
  const r = roll(t), sway: V3 = [0.7 * Math.sin(t * 0.9) * prog(t, 2.4, 5, '缓入缓出'), 0, 0.6 * Math.cos(t * 0.73) * prog(t, 2.4, 5, '缓入缓出')], [h, fwd, nose] = t < OUT ? [0, 0, 0] : dive(t), y = t < OUT ? -depth(t) : -(END + 6) - (GAP - h), thru = HOLE.POWER! * PW * prog(t, 1.2, 2.1, '缓入缓出') * (1 - prog(t, 2.4, 3.4, '缓入缓出')), far = prog(t, OUT, 13.4, '缓入缓出');
  const ox = OX * WS * prog(t, 12.5, 14.1, '缓入缓出'), pos: V3 = [sway[0] * (1 - far) + ox + thru, y, sway[2] * (1 - far) - fwd], tip = 0.10 * Math.sin(t * 0.8) * prog(t, 2.2, 5, '缓入缓出') * (1 - far);
  if (nose > 0) return { pos, at: add(pos, [0, -Math.cos(nose), -Math.sin(nose)]), up: [0, Math.sin(nose), -Math.cos(nose)], fov: lerp(66, 74, prog(t, PULL, LAND, '缓入缓出')) };
  return { pos, at: add(pos, [tip * Math.cos(t * 0.5), -1, tip * Math.sin(t * 0.6)]), up: [Math.sin(r), 0, -Math.cos(r)], fov: lerp(lerp(64, 92, prog(t, 1.45, 3.6, '缓入缓出')), 66, prog(t, OUT, 12.6, '缓出')) };
};
/** How far below the camera a word rides, and whether it is there at all. */
const ride = (t: number, a: number, b: number, near: number): number => { const s = clamp((t - a) / 0.9, 0, 1), k = 1 - (1 - s) ** 4, e = Math.max(0, t - b); return lerp(120, near, k) - 0.5 * 26 * e * e - 2 * e; };

const SCENE = /* glsl */ `
const float R=7.,LY=${LY.toFixed(3)};
float lamp(float k){ if(k<0.) return 0.; float s=T-(.298+k*.1154); if(s<0.) return 0.; return s<.13?(h2(vec2(k,floor(s*60.)))>.5?1.:.12):1.; }
vec3 hexa(vec2 q){ float a=atan(q.y,q.x)+PI/6.,s=floor(a/(PI/3.)); a-=s*PI/3.+PI/6.; float r=length(q); return vec3(r*cos(a),r*sin(a),s+3.); }
const vec2 CE=vec2(2.0207,2.4);
float jut(vec3 id){ float h=h3(id); return h<.5?.12*h:.2+1.35*pow((h-.5)*2.,1.6); }
float cell(vec3 h,float y,out vec3 id,out vec3 lo,out vec3 b){ vec2 c=vec2(h.y,y)/CE,i=floor(c),f=(c-i-.5)*CE; id=vec3(i,h.z); b=vec3(1.5,CE*.5-.045); lo=vec3(h.x-(R-jut(id)+1.5),f); float e=min(CE.x*.5-abs(f.x),CE.y*.5-abs(f.y))+.04; return max(min(bx(lo,b),e),(R-1.62)-h.x); }
float say(int k,vec3 p){ vec3 q=p-Wo[k].xyz; float s=Wo[k].w; vec3 z=cross(Wx[k],Wy[k]); float w=dot(q,z); if(abs(w)>.9) return abs(w)-.5; vec2 u=vec2(dot(q,Wx[k]),dot(q,Wy[k]))/s; float d=(k==0?word(WA,Wb[0],u):word(WB,Wb[1],u))*s; return thick(d,w,.26); }
float iris(vec3 h,float y){ return max(max(R*Ir.y-h.x,h.x-R),abs(y-Ir.x)-.14); }
vec2 map(vec3 p){ vec3 h=hexa(p.xz),id,lo,b; float d=1e9,m=0.; if(p.y>-End){ d=min(cell(h,p.y,id,lo,b),max((R+.06)-h.x,.0)); m=1.; float ry=p.y+LY*.5; ry=ry-LY*floor(ry/LY)-LY*.5; float l=length(vec2(h.x-(R-1.72),ry))-.045; if(l<d){ d=l; m=2.; } if(Ir.z>.5){ float i=iris(h,p.y); if(i<d){ d=i; m=5.; } } } else d=max(-End-p.y,.4)+.0; for(int k=0;k<2;k++) if(Wo[k].w>0.){ float s=say(k,p); if(s<d){ d=s; m=3.+float(k); } } return vec2(d,m); }
/** The world below: a ball of coordinate lines that never run out of detail. */
vec4 ball(vec3 ro,vec3 rd){ vec3 o=ro-vec3(0.,Gy,0.); float r=${GR}.,b=dot(o,rd),c=dot(o,o)-r*r,h=b*b-c; vec3 sun=normalize(vec3(-.75,.42,-.5)); float m=sqrt(max(dot(o,o)-b*b,0.))-r; float hh=length(o)-r,low=smoothstep(60.,6.,hh); vec3 air=b<0.?(mix(VIOLET,CYAN,.35)*exp(-max(m,0.)/90.)*.55+ICE*exp(-max(m,0.)/9.)*.5):vec3(0.); float el=rd.y+sqrt(2.*max(hh,0.)/r); vec3 sk=mix(NAVY*1.15,DEEP*.55,smoothstep(0.,.5,el))+mix(CYAN,VIOLET,.45)*(.30*exp(-abs(el)*9.)+.42*exp(-abs(el)*60.)); air=mix(air,sk,low);
  if(h<0.||b>0.) return vec4(air,-1.); float t=-b-sqrt(h); vec3 n=(o+rd*t)/r; vec2 g=vec2(atan(n.x,n.y),asin(n.z))*r; float q=foot(t),f=max(.12,-dot(n,rd)); vec2 q2=vec2(q/f); float day=smoothstep(-.35,.75,dot(n,sun)),rim=pow(1.-f,3.);
  vec3 k=mix(DEEP*.55,NAVY*1.5,day); k+=mix(VIOLET,CYAN,day)*(.62*mesh(g,104.72,min(.9,q*1.5),q2)+.34*mesh(g,20.944,min(.16,q*1.2),q2)*smoothstep(3.,.5,q)+.26*mesh(g,4.1888,min(.035,q),q2)*smoothstep(.5,.08,q)); float blk=h2(floor(g/20.944)); k+=CYAN*.10*step(.86,blk)*day; k+=mix(VIOLET,ICE,.5)*rim*.8*(1.-low); k=mix(k,sk,low*(.10+.8*pow(1.-f,4.)));
  if(Gw>0.){ vec2 u=vec2(g.x,-g.y)/${WS}.; float d=word(WW,Wg,u)*${WS}.; float a=sat(.5-d/q2.x); k=mix(k,ICE,a*Gw*Gf); k=mix(k,ICE,ln(d,min(1.1,q*2.4),q2.x)*Gw); k+=CYAN*Gw*Gf*exp(-max(d,0.)*.10)*.35*(1.-a); }
  return vec4(k,t); }
vec4 scene(vec3 ro,vec3 rd){
  if(T<.298) return vec4(0.,0.,0.,-1.);
  float t=.02,m=0.; vec2 e; bool hit=false; for(int i=0;i<120;i++){ e=map(ro+rd*t); if(e.x<.0006*t+.0004){ hit=true; break; } t+=e.x*.96; if(t>330.) break; if(ro.y+rd.y*t<-End-60.&&Wo[0].w<=0.) break; }
  vec3 p=ro+rd*t,c=vec3(0.); float far=t,flag=1.; float q=foot(t);
  if(!hit||p.y<-End-59.){ hit=false; if(Gy<-1.){ vec4 b=ball(ro,rd); c=b.rgb; far=b.w>0.?b.w:6e4; } else { c=vec3(0.); far=330.; } }
  else if(e.y<1.5){ vec3 h=hexa(p.xz),id,lo,b; cell(h,p.y,id,lo,b); vec3 a=abs(lo)-b; float ny=p.y/LY,k0=floor(-ny),dn=-ny-k0,la=lamp(k0),lb=lamp(k0+1.); float L=la*exp(-dn*LY*.20)+lb*exp(-(1.-dn)*LY*.20)*.8; L*=1.+.9*Pu*exp(-abs(p.y-ro.y+18.)*.05);
    float hot=step(1.-Da*.55,n2(vec2(id.y*.42+T*7.,id.x*1.7+id.z*9.)))*Da; vec3 ink=mix(ICE,CYAN,.35); float li=0.,g=0.;
    if(a.z>a.x&&a.z>a.y){ vec2 u=vec2(lo.x+1.5,lo.y); li=max(ln(u.x,.035,q*1.6),ln(b.y-abs(u.y),.03,q*1.6)); c=mix(DEEP,DIM,.42)*L*(lo.z>0.?1.:.25); c+=CYAN*hot*.5; }
    else if(a.x>=a.y){ float w=q/max(.08,abs(rd.y)*0.+.25); li=ln(min(b.y-abs(lo.y),b.z-abs(lo.z)),.03,w); c=mix(DEEP,DIM,.20)*L; float ch=floor(h3(vec3(id.xy,id.z+floor(T*(hot>.5?9.:.6)+h2(id.xy)*4.)))*62.); vec2 u=lo.yz/1.9; float s=sign1(CASE,ch,u); g=sat(.5-s*1.9/max(q*3.,.012)); c+=mix(CYAN*.30,ICE,hot)*g*(.25+L)*(.35+.9*hot); }
    else { c=DEEP*.5*L; }
    c+=ink*li*(.10+.75*L)*(.75+.5*hot); if(h.x>R+.02) c*=.2; }
  else if(e.y<2.5){ float k=floor(-(p.y-LY*.5)/LY); c=ICE*lamp(k)*(1.1+.8*Pu); }
  else if(e.y>4.5){ vec3 h=hexa(p.xz); float w=q; float L=lamp(floor(-p.y/LY))*.8+.2; c=mix(DEEP,NAVY,.8)*L; float r=h.x; c+=ICE*(ln(R*Ir.y-r,.09,w)+.8*ln(abs(h.y)-r*.57735,.045,w)); c+=mix(CYAN,VIOLET,.5)*(rule(r,1.,.022,w)*.5+rule(h.y,1.,.022,w)*.3)*L; vec2 dir=vec2(cos((h.z-3.)*PI/3.),sin((h.z-3.)*PI/3.)),u=(p.xz-dir*R*Ir.y)*vec2(1.,-1.)/2.9; float d=word(WP,Wq,u)*2.9; c=mix(c,ICE,sat(.5-d/w)*step(R*Ir.y,r)); c+=CYAN*.4*exp(-max(d,0.)*2.5); }
  else { int k=int(e.y-2.5); vec3 z=cross(Wx[k],Wy[k]),v=p-Wo[k].xyz; float w=dot(v,z); if(w>.2) c=ICE*Wl[k].x; else { c=mix(DEEP,VIOLET,.18)+mix(CYAN,VIOLET,.5)*(rule(w,.13,.012,q)*.75)*Wl[k].x; c+=ICE*ln(.26-abs(w),.02,q)*Wl[k].x; } if(Wl[k].x<.5) c+=DIM*ln(.26-abs(w),.02,q)*.4; if(Wf[k].x>.5) flag=-1.; }
  // the lamps shine through the dust: one flat halo per ring, cut off by whatever is in front
  if(abs(rd.y)>.05) for(int i=0;i<26;i++){ float k=ceil(-ro.y/LY)+float(i); if(rd.y>0.) break; float s=(-k*LY-ro.y)/rd.y; if(s<0.) continue; if(s>min(far,330.)||-k*LY<-End) break; float on=lamp(k); if(on<=0.) continue; vec3 h=hexa(ro.xz+rd.xz*s); float d=abs(h.x-(R-1.72)); c+=(CYAN*.20*exp(-d*1.1)+ICE*.26*exp(-d*5.))*on*exp(-s*.010)*(1.+.8*Pu*exp(-s*.03)); }
  if(hit&&flag>0.) c=mix(c,DEEP*.6*step(.3,T),1.-exp(-t*.0085)); if(!hit&&p.y>-End-50.&&Gy>-1.) c+=DEEP*.5*step(.3,T);
  if(Fp.w>0.){ vec4 b=body(ro,rd,Fx,Fy); if(b.w<far){ c=wear(c,b,ICE,.92); if(b.z+b.x>.5) flag=-1.; } }
  return vec4(c,far*flag);
}`;
export const CASES = 'abcdefghijklmnopqrstuvwxyz0123456789(){}[];:=+-*/<>_.,|&!?%#@"';
const falling = pose({ ...P.float, rot: [-0.35, 0, 0], flow: [0, 0.55, -0.9], spread: 0.55, wave: 0.2 }), reaching = pose({ ...P.reach, rot: [-0.45, 0, 0], flow: [0, 0.5, -0.95], spread: 0.45, wave: 0.2 });
export function drop(g: Gfx, c: Ctx): Lens {
  const t = c.t, l = lens(dropEye(t)), inside = t < OUT, tilt = (a: number, b: number): { x: V3; y: V3 } => { const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b); return { x: add([l.x[0] * ca, l.x[1] * ca, l.x[2] * ca], l.z, sa), y: add([l.y[0] * cb, l.y[1] * cb, l.y[2] * cb], l.z, sb) }; };
  const solids: { at: V3; x: V3; y: V3; size: number; lit: number; word: string; rides: number }[] = [];
  const lit0 = t < 0.298 ? 0 : t < 0.52 ? (Math.floor((t - 0.298) * 30) % 2 ? 0.25 : 1) : 1;
  if (t < 3) solids.push({ at: [0, -PD, 0], x: [1, 0, 0], y: [0, 0, -1], size: PW, lit: lit0, word: 'POWER', rides: 0 });
  const riding = (word: string, a: number, b: number, near: number, size: number, dx: number, dy: number): void => { if (t < a - 0.1 || t > b + 1) return; const d = ride(t, a, b, near); if (d < -2) return; const e = tilt(0.16 * Math.sin(t * 1.1 + a), 0.14 * Math.cos(t * 0.9 + a)), k = prog(t, b, b + 0.55, '缓入缓出'); solids.push({ at: add(add(add(l.o, l.z, d), l.x, dx * (1 - k) + (HOLE[word] ?? 0) * -size * k), l.y, dy * (1 - k)), ...e, size, lit: 1, word, rides: 1 }); };
  riding('OBJECT', 5.5, 7.1, 5.2, 1.75, 0, -2.05); riding('DATA', 8.55, 10.75, 5.0, 2.35, 0, -1.9);
  const two = [0, 1].map((i) => solids[i] ?? { at: [0, 0, 0] as V3, x: [1, 0, 0] as V3, y: [0, 1, 0] as V3, size: 0, lit: 0, word: 'POWER', rides: 0 }), sh = two.map((s) => c.solid(s.word)), ww = c.solid('WORLD', 's6', 0.03, 220), sp = c.solid('SHIELD');
  const iy = -depth(3.99), open = prog(t, 3.72, 3.985, '强缓入') * 0.86, showIris = t > 1.2 && t < 4.4;
  const man = t > 4.05 && t < 11.9, turn = lerp(1.25, 0.45, prog(t, 4.6, 9.6, '缓入缓出')) + 0.14 * Math.sin(t * 0.8), near = man ? lerp(lerp(60, 7.8, prog(t, 4.05, 5.2, '强缓出')), 240, prog(t, 10.9, 11.9, '强缓入')) : 0, side = lerp(0, 1.35, prog(t, 5.3, 6.2, '缓入缓出')), at = add(add(add(l.o, l.z, near), l.y, 0.95), l.x, side * 0.0), acts = (u: number): ReturnType<typeof alive> => alive(act([[4, reaching], [6.4, falling], [8.6, reaching], [11, falling]], u), u, 1);
  const fig = man ? c.figure3('fall', acts, l, { at, size: 7.0, head: add(l.y, l.x, 0.25 * Math.sin(t * 0.7)), front: add(add([-l.z[0] * Math.cos(turn), -l.z[1] * Math.cos(turn), -l.z[2] * Math.cos(turn)], l.x, Math.sin(turn)), l.y, 0.1), span: 26, mid: 10.5, line: 2.6 }) : { FG: { tex: sh[0]!.tex.tex }, Fp: [0, 0, 0, 0], Fx: [1, 0, 0] as V3, Fy: [0, 1, 0] as V3 };
  c.space(SCENE, { T: t, Pu: c.beat * (t > 0.29 ? 1 : 0), Da: prog(t, 7.5, 8.2, '缓出') * (inside ? 1 : 0), End: END, Ir: [iy, open, showIris ? 1 : 0], Gy: t > 9.5 ? -(END + 6) - GAP - GR : 0, Gw: prog(t, 11.35, 11.7, '缓出'), Gf: 1 - prog(t, 13.5, 14.3, '缓入缓出'), CASE: c.case(CASES), WA: sh[0]!.tex, WB: sh[1]!.tex, WW: ww.tex, Wb: [sh[0]!.box, sh[1]!.box], Wg: ww.box, WP: sp.tex, Wq: sp.box, Wo: two.map((s) => [...s.at, s.size]), Wx: two.map((s) => s.x), Wy: two.map((s) => s.y), Wl: [two[0]!.lit, two[1]!.lit].map((v) => [v, 0]) as unknown as number[][], Wf: [two[0]!.rides, two[1]!.rides].map((v) => [v, 0]) as unknown as number[][], ...fig }, dropEye, { most: 300 });
  // dust, left behind upwards
  const r = c.r('dust'), v = depth(t) - depth(t - 1 / 60); if (inside && t > 1.5) for (let i = 0; i < 260; i++) { const span = 70, y0 = -r(i, 1) * span, y = l.o[1] - 1 - (((-l.o[1] - y0) % span) + span) % span, a = r(i, 2) * 6.2832, q = 0.8 + 4.4 * Math.sqrt(r(i, 3)), p: V3 = [Math.cos(a) * q, -(-l.o[1] + ((((y0 + l.o[1]) % span) + span) % span)), Math.sin(a) * q]; void y; const A = onBoard(l, p), B = onBoard(l, [p[0], p[1] + v * 0.9 + 0.02, p[2]]); if (A && B) g.line(A[0], A[1], B[0], B[1], clamp(A[2] * 0.012, 0.6, 3), i % 5 ? 'ice' : 'cyan', 0.55 * clamp(1.4 - A[3] / 50, 0, 1), 0); }
  // the cursor itself: it switches on every lamp it passes
  const cz = t < 0.298 ? 4.2 : 4.2 + ((t - 0.298) / 0.1154) * LY; if (t < 3) { const A = onBoard(l, [HOLE.POWER! * PW * EASE['缓入缓出'](clamp((cz - 4.2) / (PD - 4.4), 0, 1)), l.o[1] - cz, 0]); if (A) { const k = A[2], w = Math.max(3, 0.24 * k), h = Math.max(5, 0.5 * k); if (t < 0.298 || cz < 330) { g.halo(A[0], A[1], h * 1.5, 'cyan', 0.5); g.box(A[0], A[1], w, h, t < 0.298 ? 'ice' : 'cyan', 1); } } }
  void wander; return l;
}
