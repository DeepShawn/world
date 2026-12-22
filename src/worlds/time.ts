import type { Gfx } from '../gfx/exports';
import { type Ctx, onBoard } from '../film';
import { clamp, EASE, lerp, prog } from '../core/ease';
import { run } from '../figure/poses';
import { CASES } from './drop';
import { add, type Eye, type Lens, lens, track, type V3 } from '../gfx/world';

const b = (n: number): number => 0.298 + n * 0.4615385, beats = (t: number): number => (t - 0.298) / 0.4615385;
/** Sixteen moments of a run on one sheet: enough to fill space with as many runners as it can hold. */
export const strip = (c: Ctx): ReturnType<Ctx['still']> => c.strip('run', (g, fig) => { g.field('c=vec4(0.,0.,0.,1.);'); for (let i = 0; i < 16; i++) { const f = fig('run' + i, () => run(i / 16), { x: 240 + 480 * (i % 4) + 60, y: 135 + 270 * Math.floor(i / 4), size: 262, span: 21, mid: 9.4, yaw: -1.35, wide: 1.36, line: 1.7 }); g.figure(f, { inner: 0.3, fill: 0 }); } });
export const STRIP = /* glsl */ `
/** Outline of the runner at phase k, u in -.5…+.5 of a cell 16:9; f = size of a pixel in cells. */
float runner(float k,vec2 u,float f){ if(abs(u.x)>.495||abs(u.y)>.495) return 0.; k=mod(k,16.); vec2 c=vec2(mod(k,4.),floor(k/4.)); return textureLod(AT,vec2((c.x+u.x+.5)/4.,1.-(c.y+.5-u.y)/4.),max(0.,log2(f*float(textureSize(AT,0).y)*.25))).g; }
`;

// ---------------------------------------------------------------- 0:22.4–0:26.1, time
const V = 26, SL = 0.45, now = (t: number): number => -V * (t - b(48));
/** Camera next to the runner: across, up, how far in front, height of the picture there. */
const KEY = track<[number, number, number, number, number]>([[b(48), 0, 0.2, 5, 4.2, 0.6], [b(48.8), -1.4, 0.4, 5.2, 4.6, 1], [b(49.5), -6.2, 1.6, 4.6, 5.4, 5], [b(50.6), -8.6, 2.6, 0.5, 6.4, 9], [b(51.5), -6.4, 2.2, -1.5, 6.0, 9], [b(52.3), -1.6, 0.6, 5, 5.0, 3], [b(53), 0, 0, 24, 4.9, 0.6], [b(53.7), 0, 0, 88, 4.9, 0.6], [b(54.5), 0, 0, 92, 4.9, 0.6], [b(55.1), 0, 0, 16, 4.9, 0.6], [b(55.6), 0, 0.2, 3.4, 4.4, 1], [b(56.05), 0, 0.3, -7, 4.4, 1]]);
export const timeEye = (t: number): Eye => {
  const [x, y, d, h, ahead] = KEY(t), z = now(t) - d, whip = Math.PI * (1 - EASE['缓入缓出'](clamp((t - b(48)) / 0.36, 0, 1))), pos: V3 = [x, y, z], aim = prog(t, b(55.1), b(55.6), '缓入缓出'), to: V3 = [lerp(0, x, aim), lerp(0.05, y, aim), now(t) + lerp(ahead, 40, aim)], f = add(to, pos, -1), l = Math.hypot(...f), dir: V3 = [f[0] / l, f[1] / l, f[2] / l], c = Math.cos(whip), s = Math.sin(whip);
  return { pos, at: add(pos, [dir[0] * c + dir[2] * s, dir[1], dir[2] * c - dir[0] * s]), roll: 0.42 * Math.sin((beats(t) - 48) * 0.75) * (1 - prog(t, b(52), b(53), '缓入缓出')), fov: clamp((2 * Math.atan(h / Math.max(3.4, Math.hypot(x, y, d))) * 180) / Math.PI, 3, 104) };
};
const TIME = /* glsl */ `${STRIP}
const float LZ=12.,SL=${SL};
float ringd(vec2 q,out float r){ float n=Sq; vec2 a=abs(q); r=n<2.05?length(q):pow(pow(a.x,n)+pow(a.y,n),1./n); return abs(r-(Rr+.5))-.5; }
float map(vec3 p){ float k=floor(p.z/LZ+.5),z=p.z-k*LZ,r; float d=thick(ringd(p.xy,r),z,.22); float a=atan(p.y,p.x),s=PI/6.; a=mod(a,s)-s*.5; float rr=length(p.xy); float rod=length(vec2(rr*cos(a)-(Rr+1.35),rr*sin(a)))-.05; return min(d,rod); }
/** A letter standing at the present moment: white in front, dark along its depth. */
vec4 letter(vec3 ro,vec3 rd,sampler2D W,vec2 B,float x){
  float zf=Zn-.35,t=max(0.,(rd.z>0.?zf-ro.z:zf+1.-ro.z)/rd.z);
  for(int i=0;i<40;i++){ vec3 q=ro+rd*t; float w=q.z-zf-.5; if(abs(w)>.52) break; float d=thick(word(W,B,vec2(x-q.x,q.y)/Em)*Em,w,.5);
    if(d<.0015){ float f=foot(t); return vec4(w<-.485?ICE:mix(DEEP,VIOLET,.14)+mix(CYAN,VIOLET,.5)*rule(w,.2,.014,f)*.8,t); } t+=max(d*.9,.003); }
  return vec4(0.,0.,0.,-1.); }
/** Two figures of a number, u in metres from its middle, h tall. */
float number2(float n,vec2 u,float h,float q){ float g=u.x<0.?floor(n/10.):mod(n,10.); vec2 k=vec2(abs(u.x)-.30*h,u.y); k.x*=u.x<0.?-1.:1.; if(max(abs(k.x),abs(k.y))>h*.5) return 0.; return sat(.5-sign1(CASE,26.+g,k/h)*h/q); }
vec4 scene(vec3 ro,vec3 rd){
  vec3 fog=DEEP*.55,c=fog; float far=420.,t=.05; bool hit=false;
  for(int i=0;i<150;i++){ vec3 p=ro+rd*t; float d=map(p); if(d<.0005*t+.0008){ hit=true; break; } t+=d*.96; if(t>far||(length(p.xy)>Rr+2.5&&dot(p.xy,rd.xy)>0.)) break; }
  if(hit){ vec3 p=ro+rd*t; float k=floor(p.z/LZ+.5),z=p.z-k*LZ,r,q=foot(t),dn=p.z-Zn; ringd(p.xy,r); float lit=.45+.9*exp(-abs(dn)*.06)+.35*Pu,dir=mod(k,2.)*2.-1.; vec3 hue=mix(CYAN,VIOLET,sat(dn*.012+.1)),glass=mix(DEEP,NAVY,.8);
    if(length(p.xy)>=Rr+1.2) c=mix(DEEP,hue,.20*lit);
    else if(abs(z)<.2) c=glass*.7+hue*ln(.22-abs(z),.03,q)*lit;
    else { // sixty strokes on every dial; all of them step on the beat, every other one backwards
      float a=atan(p.y,p.x)/TAU*60.+dir*(floor(Bt)+Tk)+floor(h2(vec2(k,3.))*12.)*5.,u=fract(a)-.5,five=step(mod(floor(a)+.5,5.),1.),arc=r*TAU/60.; c=glass+hue*max(ln(r-Rr,.022,q),ln(r-Rr-1.,.022,q))*lit; c+=mix(hue,ICE,five)*ln(u*arc,.016+.016*five,q)*step(r,Rr+.28+.22*five)*lit;
      float n=floor((a-.5)/5.+.5),v=((a-.5)/5.-n)*5.*arc; c+=mix(hue,ICE,.4)*number2(mod(n*5.+600.,60.),vec2(v,r-Rr-.74),.34,q)*lit; }
    c=mix(c,fog,1.-exp(-t/Fz)); far=t; }
  // everything the runner has been: one outline for every step of the clock
  if(abs(rd.z)>1e-3){ float s=sign(rd.z); vec2 m=vec2(3.2,1.8),t0=(-m-ro.xy)/rd.xy,t1=(m-ro.xy)/rd.xy,lo=min(t0,t1),hi=max(t0,t1); float ta=max(max(lo.x,lo.y),0.),tb=min(min(hi.x,hi.y),far),left=1.; vec3 sum=vec3(0.);
    if(ta<tb){ float za=ro.z+rd.z*ta,k=s>0.?ceil(max(za+.2,Zn+SL)/SL):floor(min(za-.2,Zn+150.)/SL); for(int i=0;i<72;i++){ float z0=k*SL,tk=(z0-ro.z)/rd.z,age=z0-Zn; if(tk>tb||age<SL*.9) break; vec3 p=ro+rd*tk; float o=runner(floor(mod(-k*.3,16.)),vec2(-p.x/6.35,p.y/3.57),foot(tk)/3.57),w=o*.62*exp(-age*.022)*smoothstep(.2,1.2,tk)*(.35+.65*exp(-age*.25)); sum+=left*w*mix(mix(ICE,CYAN,sat(age*.09)),VIOLET,sat(age*.02)); left*=1.-min(w,.9); k+=s; if(left<.05) break; } c=c*(1.-.6*(1.-left))+sum; } }
  float near=1e9; for(int i=0;i<2;i++){ float on=i==0?Wa.x:Wa.y; if(on<=0.) continue; vec4 q=i==0?letter(ro,rd,WT,Bt1,2.75):letter(ro,rd,WM,Bm,-4.0); if(q.w>0.&&q.w<near){ c=q.rgb; near=q.w; far=-q.w; } }
  if(Fp.w>0.){ vec4 h=body(ro,rd,Fx,Fy); if(h.w<near+.6){ c=wear(c,h,ICE,.9); if(h.x+h.z>.5) far=-h.w; } }
  return vec4(c,far);
}`;
export function time(g: Gfx, c: Ctx): Lens {
  const t = c.t, l = lens(timeEye(t)), u = beats(t), z = now(t), size = 3.4, T = c.solid('T', 's6', 0, 130), M = c.solid('ME', 's6', 0.03, 130), k = clamp((u - Math.floor(u)) / 0.34, 0, 1), tick = 1 - (1 - k) ** 3 * Math.cos(k * 8);
  const fig = c.figure3('now', (s) => run(((beats(s) - 48) / 2) % 1), l, { at: [0, 0, z], size, front: [-0.976, 0, -0.219], span: 27, mid: 9.4, line: 3 });
  c.space(TIME, { T: t, Zn: z, Rr: lerp(5.4, 3.6, prog(t, b(48), b(49.4), '缓入缓出')), Sq: lerp(9, 2, prog(t, b(48.2), b(49.4), '缓出')), Bt: u, Tk: tick - 1, Pu: c.beat, Fz: lerp(60, 160, prog(t, b(52.6), b(53.6), '缓入缓出')), Wa: [t >= b(52) ? 1 : 0, t >= b(52.5) ? 1 : 0], Em: 3.7, AT: strip(c), CASE: c.case(CASES), WT: T.tex, Bt1: T.box, WM: M.tex, Bm: M.box, ...fig }, timeEye, { most: 260, blur: 1 });
  void g; return l;
}

// ---------------------------------------------------------------- 0:26.1–0:29.9, memory
/** Everything seen so far, last things first; the camera flies back through it, one picture on every eighth note, to the very first. */
const SEEN = [22.3, 20.02, 17.62, 16.86, 15.62, 14.36, 12.86, 10.2, 6.62, 3.66, 1.2, 0.2], GAPZ = 11;
const Z = track<[number]>([[b(55.8), -16], [b(56.4), -8], [b(57), 0], [b(57.5), GAPZ], [b(58), GAPZ * 2], [b(59), GAPZ * 4], [b(60), GAPZ * 6], [b(61), GAPZ * 8], [b(62), GAPZ * 10 - 0.6], [b(62.9), GAPZ * 11 - 5.34], [b(64), GAPZ * 11 - 5.32]]);
export const memoryEye = (t: number): Eye => { const [z] = Z(t), k = prog(t, b(56), b(57), '缓出') * (1 - prog(t, b(61), b(62.6), '缓入缓出')), pos: V3 = [1.5 * Math.sin(beats(t) * 0.8) * k, 0.8 * Math.sin(beats(t) * 0.55 + 1) * k, z]; return { pos, at: add(pos, [-0.05 * Math.sin(beats(t) * 0.8) * k, -0.03 * Math.sin(beats(t) * 0.55 + 1) * k, 1]), roll: 0.28 * Math.sin(beats(t) * 0.5) * k, fov: lerp(104, 77.32, prog(t, b(56), b(57.4), '缓出')) }; };
const LAST_PIC = SEEN.length - 1, MEM = /* glsl */ `
const float GZ=${GAPZ}.,E=1.95; const vec2 PS=vec2(15.2,8.55),CELL=vec2(18.4,11.2);
vec3 pic(int j,vec2 u,float lod){ ${SEEN.map((_, i) => `if(j==${i}) return textureLod(Q${i},u,lod).rgb;`).join(' ')} return vec3(0.); }
/** The word travels with the camera: six sheets, the first one white. */
vec4 rider(vec3 rd){ for(int i=0;i<6;i++){ float t=(6.+float(i)*.11)/dot(rd,cross(Wy,Wx)); vec3 q=rd*t; vec2 r=vec2(dot(q,Wx),dot(q,Wy)-Wh)/E; if(word(WW,Wb,r)<0.) return vec4(i==0?ICE:i%2==1?mix(CYAN,VIOLET,.5)*.6:mix(DEEP,VIOLET,.25),t); } return vec4(0.,0.,0.,-1.); }
vec4 scene(vec3 ro,vec3 rd){
  vec3 fog=DEEP*.5,c=fog; float far=260.; if(rd.z<.02) return vec4(c,far); float j=max(ceil(ro.z/GZ),0.);
  for(int i=0;i<13;i++){ int n=int(j)+i; float z=float(n)*GZ,t=(z-ro.z)/rd.z; if(t>far||n>${LAST_PIC}) break; if(t<=0.) continue;
    vec2 p=(ro+rd*t).xy,id=floor(p/CELL+.5),u=p-id*CELL,e=abs(u)-PS*.5; float rim=max(e.x,e.y),q=foot(t); bool mid=dot(abs(id),vec2(1.))<.5; if(rim>.12||(!mid&&n==${LAST_PIC})) continue;
    // a picture falls apart into blocks just before the camera goes through it
    float near=mid&&n<${LAST_PIC}?smoothstep(6.6,2.2,z-ro.z):0.,h=h2(floor((u/PS+.5)*vec2(48.,27.))+float(n)*7.); if(rim<0.&&h<near*1.05) continue;
    int k=mid?n:int(mod(float(n)+5.*id.x+3.*id.y+66.,11.)); vec2 uv=vec2(.5-u.x/PS.x,u.y/PS.y+.5); vec3 g=rim<0.?pic(k,uv,max(log2(q/PS.y*float(textureSize(Q0,0).y)),0.)):vec3(0.);
    if(!mid) g=mix(g,vec3(dot(g,vec3(.3,.6,.1)))*VIOLET,.55)*.36; if(near>0.&&h<near*1.05+.09) g+=CYAN*.7; g=mix(g,mid?ICE:VIOLET,ln(rim,.05,q)*(mid?.9:.35)*(1.-near)); c=mix(g,fog,1.-exp(-t*(mid?.006:.018))); far=t; break; }
  if(Wm>0.){ vec4 w=rider(rd); if(w.w>0.){ c=w.rgb; far=-w.w; } }
  return vec4(c,far);
}`;
export function memory(g: Gfx, c: Ctx): Lens {
  const t = c.t, l = lens(memoryEye(t)), W = c.solid('MEMORY', 's6', 0.03, 120), end = prog(t, b(62.9), b(63.1), '匀速'), pics = Object.fromEntries(SEEN.map((s, i) => ['Q' + i, c.past(s, 0.5)]));
  if (end < 1) c.space(MEM, { ...pics, WW: W.tex, Wb: W.box, Wm: t > b(57) && t < b(61.6) ? 1 : 0, Wh: lerp(-1.6, -9, prog(t, b(61), b(61.6), '缓入')) + lerp(-6, 0, prog(t, b(57), b(57.7), '强缓出')), Wx: l.x, Wy: l.y }, memoryEye, { most: 260 });
  const next = SEEN.findIndex((_, i) => i * GAPZ - l.o[2] > 6.6), tag = next < 0 || t > b(62) ? null : onBoard(l, [7.6, 4.35, next * GAPZ]); if (tag) g.text(`t = ${SEEN[next]!.toFixed(2)} s`, tag[0], tag[1] - 6, { size: clamp(tag[2] * 0.36, 8, 40), face: 'm4', align: 'l', color: 'cyan', a: 0.8 });
  // the first picture was only a cursor; it closes to a point
  if (t > b(62.4)) { const a = prog(t, b(62.4), b(62.9), '缓入缓出'), q = prog(t, b(63.1), b(63.85), '缓入缓出'), w = lerp(49.4, 12, q), h = lerp(103, 12, q); if (end > 0) g.field(`c=vec4(vec3(0.),${'A'});`, { A: end }); g.halo(960, 540, lerp(155, 60, q), 'cyan', 0.5 * a); if (q < 0.98) g.box(960, 540, w, h, 'ice', a * (1 - q) + q * (1 - q)); g.disc(960, 540, 6, 'ice', q); }
  return l;
}
