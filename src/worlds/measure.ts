import type { Gfx } from '../gfx/exports';
import { type Ctx, onBoard } from '../film';
import { clamp, EASE, lerp, prog } from '../core/ease';
import { run } from '../figure/poses';
import { type Eye, type Lens, lens, track, type V3, wire } from '../gfx/world';
import { CASES } from './drop';

const b = (n: number): number => 0.298 + n * 0.4615385, beats = (t: number): number => (t - 0.298) / 0.4615385;
export const PI_DIGITS = '3.14159265358979323846264338327950288419716939937510582097494459230781640628620899862803482534211706798214808651328230664709384460955058223172535940812848111745028410270193852110555964462294895493038196';
const pick = (c: Ctx, s: string): { tex: WebGLTexture } => c.once('pick ' + s.slice(0, 12), () => c.film.stage.g.numbers(s.length, 1, Float32Array.from([...s], (ch) => Math.max(0, CASES.indexOf(ch)))));

// ---------------------------------------------------------------- 0:29.9–0:33.6, dimension
/** The point was a line all along, seen from its end. The line was a sheet, seen from its edge. Side, height above the floor (angles), distance, opening. */
const LEN = 8.4;
const dimEye = (t: number): Eye => {
  const az = (Math.PI / 2) * (1 - EASE['强缓出'](clamp((t - b(65)) / 0.42, 0, 1))) + 0.32 * prog(t, b(67), b(68.6), '缓入缓出') - 0.9 * prog(t, b(68.4), b(72.4), '缓入缓出'), el = 1.12 * EASE['强缓出'](clamp((t - b(66)) / 0.42, 0, 1)) - 0.88 * EASE['缓入缓出'](clamp((t - b(66.95)) / 0.62, 0, 1)) + 0.16 * prog(t, b(68.5), b(71), '缓入缓出'), d = lerp(lerp(22, 17.5, prog(t, b(66), b(66.6), '缓出')), 19, prog(t, b(67), b(68), '缓入缓出')), aim: V3 = [0, 1.4 * prog(t, b(67), b(67.7), '缓入缓出'), 0];
  const pos: V3 = [aim[0] + d * Math.sin(az) * Math.cos(el), aim[1] + d * Math.sin(el), aim[2] + d * Math.cos(az) * Math.cos(el)]; return { pos, at: aim, roll: 0.22 * prog(t, b(68), b(72), '缓入缓出'), fov: lerp(56, 88, prog(t, b(67.6), b(69), '缓入缓出')) };
};
const S4 = 10, D4 = 1.62, K4 = D4 + 1;
/** Angle in the fourth direction: a push on every beat. */
const turn4 = (t: number): [number, number] => { const u = clamp(beats(t) - 68, 0, 4), k = Math.floor(u), f = EASE['缓入缓出'](clamp((u - k) / 0.8, 0, 1)), q = Math.min(4, k + f); return [(q / 4) * Math.PI, (q / 4) * Math.PI * 0.5]; };
const DIM = /* glsl */ `
/** The solid word, seen through the fourth dimension: straight lines stay straight, so the ray is simply taken back to where the word was before it turned. */
vec3 back(vec3 p){ vec3 q=p/${S4}.; float c=cos(Ph),s=sin(Ph); /* x' = x c + s,  w' = x s - c,  q = (x',y,z) K/(D-w') */ float x=(q.x*(${D4}+c)/${K4}-s)/(c+q.x*s/${K4}),w=x*s-c,k=(${D4}-w)/${K4}; return vec3(x,q.y*k,q.z*k)*${S4}.; }
float sd(vec3 p){ return thick(word(WD,Wb,vec2(p.x,-p.z)/3.)*3.,p.y-Hh,Hh); }
vec4 scene(vec3 ro,vec3 rd){
  vec3 c=DEEP*.55; float far=300.; float tf=rd.y<-1e-4?-ro.y/rd.y:1e9;
  if(tf<1e8&&Ph<=0.){ vec3 p=ro+rd*tf; float q=foot(tf); vec2 e=vec2(q,q/max(-rd.y,.03)); c+=(mix(CYAN,VIOLET,.4)*(.42*mesh(p.xz,3.,.02,e.yy)+.16*mesh(p.xz,.6,.008,e.yy)))*Fl*exp(-length(p.xz)*.055); far=tf; }
  if(Hh>=0.&&Fl>0.){ vec3 a=Ph>0.?back(ro):ro,z=Ph>0.?back(ro+rd*.02):ro+rd,d=normalize(z-a)*(dot(z-a,z-a)>0.?1.:1.); float t=0.; if(Ph<=0.){ float tt=(2.*Hh+.05-ro.y)/rd.y; t=max(0.,tt); } bool hit=false; vec3 p=a; for(int i=0;i<110;i++){ p=a+d*t; float s=sd(p); if(s<.0012+.0004*t){ hit=true; break; } t+=s*.92; if(t>90.) break; }
    if(Hh<.002){ float tt=-ro.y/rd.y; if(rd.y<0.){ vec3 q=ro+rd*tt; float s=word(WD,Wb,vec2(q.x,-q.z)/3.)*3.; c=mix(c,ICE,sat(.5-s/(foot(tt)/max(-rd.y,.05)))*Fl); } hit=false; }
    if(hit){ float q=foot(t)*1.2; vec3 k; if(abs(p.y-2.*Hh)<.006+.0008*t) k=ICE; else if(p.y<.01) k=mix(DEEP,VIOLET,.3); else { k=mix(DEEP,VIOLET,.16)+mix(CYAN,VIOLET,.45)*rule(p.y,.32,.022,q)*.7+ICE*ln(2.*Hh-p.y,.03,q); } float lit=1.; c=k*lit; far=Ph>0.?length(p-a):t; } }
  if(Fp.w>0.){ vec4 h=body(ro,rd,Fx,Fy); if(h.w<far||Ph>0.) c=mix(c,wear(c,h,ICE,.9),Pa); }
  return vec4(c,far);
}`;
export function dimension(g: Gfx, c: Ctx): Lens {
  const t = c.t, l = lens(dimEye(t)), T = c.solid('DIMENSION', 's6', 0.03, 130), H = 1.7 * EASE['回弹缓出'](clamp((t - b(67)) / 0.5, 0, 1)), [ph, yz] = turn4(t), four = prog(t, b(68), b(68.35), '强缓出'), away = prog(t, b(71.2), b(72.1), '缓入'), flat = prog(t, b(66), b(66.25), '缓出');
  const S = (K4 / (D4 - Math.cos(ph))) , man = t > b(69.4), size = 5.2 * S * 0.62, fig = man ? c.figure3('m', (s) => run((beats(s) / 2) % 1), l, { at: [0, 0, 0], size: Math.min(size, 14), front: [-l.x[0], 0, -l.x[2]].map((v, i) => -v + 0.2 * l.z[i]! * -1) as unknown as V3, head: l.y, span: 27, mid: 9.4, line: 2.6, most: 1000 }) : { FG: { tex: T.tex.tex }, Fp: [0, 0, 0, 0], Fx: [1, 0, 0] as V3, Fy: [0, 1, 0] as V3 };
  c.space(DIM, { T: t, WD: T.tex, Wb: T.box, Hh: H, Ph: ph, Fl: flat, Pa: prog(t, b(69.4), b(70.6), '缓入缓出'), ...fig }, dimEye, { most: 220 });
  // zero and one dimension: a point, and the line it really was
  const thin = 1 - prog(t, b(66), b(66.3), '缓出'); if (thin > 0) { const A = onBoard(l, [-LEN, 0, 0]), B = onBoard(l, [LEN, 0, 0]); if (A && B) { const k = Math.abs(A[0] - B[0]) > 20 ? 1 : 0; g.halo((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, 60, 'cyan', 0.5 * (1 - k)); g.line(A[0], A[1], B[0], B[1], 6, 'ice', thin, undefined, 0); g.disc(B[0], B[1], 6, 'ice', thin); } }
  // the frame of the hypercube, drawn from its sixteen corners
  if (four > 0) { const cp = Math.cos(ph), sp = Math.sin(ph), cy = Math.cos(yz), sy = Math.sin(yz), P: V3[] = Array.from({ length: 16 }, (_, i) => { const x = i & 1 ? 1 : -1, y = i & 2 ? 1 : -1, z = i & 4 ? 1 : -1, w = i & 8 ? 1 : -1, w1 = lerp(-1, w, four), x2 = x * cp - w1 * sp, w2 = x * sp + w1 * cp, y2 = y * cy - z * sy, z2 = y * sy + z * cy, k = (S4 * K4) / (D4 - w2); return [x2 * k, y2 * k, z2 * k]; });
    const Q = P.map((p) => onBoard(l, p)); for (const [m, n] of [[1, 2], [1, 4], [2, 4], [1, 8], [2, 8], [4, 8]] as const) for (let i = 0; i < 16; i++) { if (i & m || i & n) continue; const f = [Q[i], Q[i | m], Q[i | m | n], Q[i | n]]; if (f.every((q) => q && q[3] > 0.5)) g.fill(f.map((q) => [q![0], q![1]]), n === 8 ? 'violet' : 'cyan', 0.05 * (1 - away)); }
    for (let i = 0; i < 16; i++) for (const d of [1, 2, 4, 8]) if (!(i & d)) { const j = i | d, s = c.beat * 0.4 + 0.75; wire(g, l, P[i]!, P[j]!, d === 8 ? 0.12 : 0.26, d === 8 ? 'violet' : i & 8 ? 'ice' : 'cyan', s * (1 - away), { min: 1.4, max: 26, fog: 0.006, cut: 10 }); }
    for (let i = 0; i < 16; i++) { const q = onBoard(l, P[i]!); if (!q || q[3] < 0.6) continue; g.disc(q[0], q[1], clamp(q[2] * 0.26, 2.5, 30), 'ice', (1 - away) * 0.95); g.text(i.toString(2).padStart(4, '0'), q[0] + 14, q[1] - 12, { size: clamp(q[2] * 0.8, 13, 34), face: 'm4', color: 'dim', align: 'l', a: (1 - away) * 0.9 }); } }
  return l;
}

// ---------------------------------------------------------------- 0:33.6–0:37.3, circumference
/** A wheel with somebody running inside it. At the end it is cut open at the top and rolled out flat: the same length, straight. */
const R = 16, TH = 3, WD = 4.7, HALF = Math.PI * (R + TH / 2);
const turned = (t: number): number => { const e = b(77.6), v = 34; return t < e - 0.6 ? -v * (e - 0.3 - t) : -v * 0.3 * (1 - clamp((t - e + 0.6) / 0.6, 0, 1)) ** 2; };
const wheelEye = (t: number): Eye => {
  const k = prog(t, b(74.4), b(76.6), '缓入缓出'), th = -0.24 + 0.05 * Math.sin(t * 1.3), h = 1.9, A: V3 = [(R - h) * Math.sin(th), -(R - h) * Math.cos(th), 3.0], la: V3 = [(R - 4.4) * Math.sin(0.62), -(R - 4.4) * Math.cos(0.62), -1.2], q = prog(t, b(77.6), b(79.6), '缓入缓出'), B: V3 = [lerp(9, 0, k), lerp(4, lerp(0, -R + 1.2, q), k), lerp(34, 29, q)], pos = [0, 1, 2].map((i) => lerp(A[i]!, B[i]!, k)) as unknown as V3, at = [0, 1, 2].map((i) => lerp(la[i]!, [0, lerp(0, -R - 0.4, q), 0][i]!, prog(t, b(74.1), b(76.2), '缓入缓出'))) as unknown as V3;
  return { pos, at, up: [Math.sin(-0.42 * (1 - k)) * -1, 1, 0], roll: 0.5 * Math.sin(Math.PI * k) * 0.9, fov: lerp(98, 68, k) };
};
const WHEEL = /* glsl */ `
const float R=${R}.,TH=${TH}.,W=${WD};
/** Along the band (metres from the lowest point), height above its running side, distance to it. */
vec3 band(vec2 p){ vec2 q=p-vec2(0.,-R+Rh); q.y=-q.y; float a=atan(q.x,q.y),m=min(Ha,PI),l=length(q); if(abs(a)>m){ vec2 e=vec2(sin(m),cos(m)); float s=a<0.?-1.:1.; vec2 r=vec2(q.x*s,q.y),d=r-e*clamp(dot(r,e),Rh,Rh+TH); return vec3(s*m*(Rh+TH*.5),Rh-l,length(d)); } return vec3(a*(Rh+TH*.5),Rh-l,max(Rh-l,l-Rh-TH)); }
float wheel(vec3 p){ float d=band(p.xy).z; return min(max(d,abs(p.z)-W),0.)+length(max(vec2(d,abs(p.z)-W),0.)); }
/** Two larger rings turn around it on their own axes, like a gyroscope. */
vec2 gimbal(vec3 p,int i){ vec3 n=i==0?G0:G1; float r=(i==0?25.5:34.)*Gr,h=dot(p,n); vec2 q=abs(vec2(length(p-n*h)-r,h))-(i==0?vec2(.5,1.5):vec2(.7,2.1)); return vec2(length(max(q,0.))+min(max(q.x,q.y),0.),h); }
float map(vec3 p){ return min(wheel(p),min(gimbal(p,0).x,gimbal(p,1).x)); }
float digit(float n){ return texelFetch(PD,ivec2(int(mod(n,200.)),0),0).r; }
vec4 scene(vec3 ro,vec3 rd){
  vec3 fog=DEEP*.5,c=fog; float far=400.,t=.05; bool hit=false; for(int i=0;i<140;i++){ float d=map(ro+rd*t); if(d<.0005*t+.001){ hit=true; break; } t+=d*.9; if(t>far) break; }
  if(hit&&wheel(ro+rd*t)>.05+.002*t){ vec3 p=ro+rd*t; int i=gimbal(p,0).x<gimbal(p,1).x?0:1; float h=gimbal(p,i).y,q=foot(t); vec3 n=i==0?G0:G1,x=normalize(cross(n,vec3(.31,.2,.93))),y=cross(n,x),v=p-n*h; float a=atan(dot(v,y),dot(v,x))*(i==0?25.5:34.),hw=i==0?1.5:2.1; c=mix(DEEP,NAVY,.9); c+=mix(VIOLET,CYAN,.3)*(ln(hw-abs(h),.08,q)*.9+.55*rule(a,2.,.03,q)*step(hw*.35,abs(h))+.8*rule(a,10.,.07,q)); c=mix(c,fog,1.-exp(-t*.012)); far=t; }
  else if(hit){ vec3 p=ro+rd*t,k=band(p.xy); float q=foot(t),s=k.x+Tr,y=k.y; vec3 hue=mix(CYAN,VIOLET,.35); float side=step(W-.02,abs(p.z));
    float f=max(.15,side>.5?abs(rd.z):1.),w=q/f; if(side>.5){ // the face: the word stands on its outer rim, the number goes round the rest
      c=mix(DEEP,NAVY,.95); float yy=y+TH*.5; vec2 u=vec2(p.z>0.?s:-s,yy); float d=word(WC,Wb,u/4.05)*4.05; float on=sat(.5-d/w); c+=hue*(ln(yy-TH*.5,.05,w)+ln(yy+TH*.5,.05,w)); c+=ICE*rule(s,1.,.03,w)*step(TH*.5-.42,abs(yy)); if(abs(s)>19.){ float n=floor((s+400.)/1.5); vec2 g=vec2((fract((s+400.)/1.5)-.5)*1.5*(p.z>0.?1.:-1.),yy)/1.7; c+=hue*sat(.5-sign1(CASE,digit(n),g)*1.7/w)*.6; } c=mix(c,ICE,on); c+=CYAN*.25*exp(-max(d,0.)*2.)*(1.-on)*step(abs(s),20.); }
    else if(y>-.05){ c=mix(DEEP,NAVY,.8); w=q*2.2; c+=hue*(ln(abs(p.z)-W+.12,.05,w)+.8*rule(s,1.8,.03,w)*.7+.4*rule(p.z,1.55,.02,w)); float row=floor((p.z+W)/1.55),n=floor((s+400.)/1.8); vec2 g=vec2(((p.z+W)/1.55-row-.5)*1.55,(fract((s+400.)/1.8)-.5)*1.8)/1.6; float dg=sat(.5-sign1(CASE,digit(n*4.+row),g)*1.6/w); float near=exp(-abs(k.x)*.10); c+=mix(hue,ICE,near)*dg*(.35+.65*near); }
    else { c=mix(DEEP,NAVY,.4)+hue*(rule(s,1.8,.04,q*2.)*.5+ln(abs(p.z)-W+.1,.05,q*2.)); }
    c=mix(c,fog,1.-exp(-t*.010)); far=t; }
  if(Fp.w>0.){ vec4 h=body(ro,rd,Fx,Fy); if(h.w<far){ c=wear(c,h,ICE,.92); if(h.x+h.z>.5) far=-h.w; } }
  return vec4(c,far);
}`;
export function circumference(g: Gfx, c: Ctx): Lens {
  const t = c.t, l = lens(wheelEye(t)), T = c.solid('CIRCUMFERENCE', 's6', 0.02, 130), un = EASE['缓入缓出'](clamp((t - b(77.7)) / (b(79.7) - b(77.7)), 0, 1)), ha = Math.PI * (1 - un) + 0.0012, rh = HALF / ha - TH / 2, size = 2.9;
  const fig = c.figure3('m', (s) => run((beats(s) / 2) % 1), l, { at: [0, -R + size * 0.47, 0], size, front: [1, 0, 0.12], span: 27, mid: 9.4, line: 2.6 });
  const spin = (k: number, w: number): V3 => { const a = t * w + k, e = 0.6 * Math.sin(t * w * 0.7 + k); return [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)]; };
  c.space(WHEEL, { T: t, G0: spin(0.9, 1.15), G1: spin(2.4, -0.8), Gr: 1 + 5 * prog(t, b(77), b(78.6), '缓入'), Rh: rh, Ha: ha, Tr: turned(t), WC: T.tex, Wb: T.box, CASE: c.case(CASES), PD: pick(c, PI_DIGITS), ...fig }, wheelEye, { most: 220 });
  // the radius, and what it adds up to
  const a = prog(t, b(75.6), b(76.4), '缓出') * (1 - prog(t, b(77.7), b(78.2), '缓入')); if (a > 0) { const A = onBoard(l, [0, 0, WD]), an = beats(t) * 0.35, B = onBoard(l, [Math.cos(an) * R, Math.sin(an) * R, WD]); if (A && B) { g.line(A[0], A[1], lerp(A[0], B[0], a), lerp(A[1], B[1], a), 2, 'violet', a); g.disc(A[0], A[1], 5, 'ice', a); g.text('r', (A[0] + B[0]) / 2 - 8, (A[1] + B[1]) / 2 - 20, { size: 34, face: 'm4', color: 'ice', a }); g.text('C = 2πr', A[0], A[1] + 90, { size: 46, face: 'm4', color: 'cyan', align: 'c', a }); } }
  return l;
}

// ---------------------------------------------------------------- 0:37.3–0:40.9, tangent
/** Along y = A tan(x/L): steeper and steeper, up to where there is no more up; and in from below on the next branch. The same place looks the same at both ends, so the climb never stops. */
const LT = 12, AT = 12, TOP = 150, HOOP = 14;
/** How far the straight line has already been bent into the curve. */
const bent = (t: number): number => Math.tan((Math.PI / 2) * Math.min(0.9995, EASE['缓出'](clamp((beats(t) - 80.05) / 1.25, 0, 1))));
const ride = (t: number): { n: number; f: number; y: number; P: V3; T: V3; N: V3 } => { const p = Math.max(0, (beats(t) - 80.12) / 1.985), n = Math.floor((p + 1) / 2), k = p - 2 * n, y = TOP * (0.2 * k + 0.8 * k ** 3), V = bent(t), v = y / AT, vc = clamp(v, -V, V), f = Math.atan(vc), sl = (AT / LT) * (1 + vc * vc), h = Math.hypot(1, sl); return { n, f, y, P: [LT * (f + n * Math.PI) + ((v - vc) * AT) / sl, y, 0], T: [1 / h, sl / h, 0], N: [-sl / h, 1 / h, 0] }; };
/** The camera in the runner's own frame: ahead, above the track, to the side; then the point it looks at. */
const RIG = track<[number, number, number, number, number, number]>([[b(80), 0.4, 1.6, 29, 0.4, 1.2, 0], [b(80.5), 0.4, 1.8, 26, 1.4, 1.2, 0], [b(81.5), -6.4, 3.1, 2.2, 9, 1.0, 0], [b(82.4), -5.8, 2.6, 1.7, 12, 1.4, 0], [b(83.9), -5.6, 2.9, -1.4, 12, 1.4, 0], [b(84.4), -2.6, 4.0, -2.3, 4, 0.8, 0], [b(84.85), 4.4, 4.3, -2.2, -4, 0.8, 0], [b(85.4), 5.6, 3.3, -1.7, -14, 0.5, 0], [b(86.05), 5.4, 3.0, 1.8, -14, 0.6, 0], [b(86.55), 5.4, 3.6, 13, 1.5, 1.0, 0], [b(87.3), 7.4, 1.6, 26, 7.4, 1.2, 0], [b(88.4), 7.4, 1.6, 26, 7.4, 1.2, 0]]);
const tanEye = (t: number): Eye => {
  const r = ride(t), q = RIG(t), at = (a: number, n: number, z: number): V3 => [r.P[0] + r.T[0] * a + r.N[0] * n, r.P[1] + r.T[1] * a + r.N[1] * n, z], w = prog(t, b(86.5), b(87.5), '缓入缓出');
  return { pos: at(q[0], q[1], q[2]), at: at(q[3], q[4], q[5]), up: [lerp(r.N[0], 0, w), lerp(r.N[1], 1, w), 0], roll: 0.22 * Math.sin((beats(t) - 81.5) * 0.9) * prog(t, b(80.8), b(81.6), '缓入缓出') * (1 - w), fov: track<[number]>([[b(80), 68], [b(80.6), 70], [b(81.6), 102], [b(84), 106], [b(85), 96], [b(86.1), 108], [b(87.3), 70], [b(88.5), 68]])(t)[0]! };
};
const TAN = /* glsl */ `
const float L=${LT}.,A=${AT}.,W=2.7,HT=.42,HP=${HOOP}.;
/** Distance to the curve in its own plane; it is straight beyond the part that is bent already. */
float curve(vec2 p){ float x=p.x-PI*L*floor(p.x/(PI*L)+.5),n0=floor(p.x/(PI*L)+.5),v=p.y/A,vc=clamp(v,-Vb,Vb),g=L/A/(1.+vc*vc),X=L*atan(vc)+(v-vc)*A*g,d=1e9; for(int i=-1;i<=1;i++) d=min(d,abs(x+float(i)*PI*L-X)/sqrt(1.+g*g)+(abs(n0-float(i))<.5?0.:Gn)); return d; }
/** Hoops around the track, one for every ${HOOP} metres of height. */
vec3 hoop(vec3 p){ float k=floor(p.y/HP+.5),y=HP*k,v=y/A,sl=1.+v*v,n=floor((p.x-L*atan(v))/(PI*L)+.5); vec2 T=vec2(1.,sl)/sqrt(1.+sl*sl),q=p.xy-vec2(L*atan(v)+n*PI*L,y); float h=dot(q,T); vec2 e=vec2(dot(q,vec2(-T.y,T.x))-1.1,p.z); float r=5.1+Hx,m=max(abs(e.x),abs(e.y)); m=max(m,(abs(e.x)+abs(e.y))*.72); float big=mod(k,3.)==0.?1.:0.; return vec3(length(max(abs(vec2(m-r,h))-vec2(.10+.16*big,.16+.5*big),0.)),k,big); }
float map(vec3 p){ float d=thick(curve(p.xy)-HT,p.z,W); if(Gn<1.&&Hx<60.) d=min(d,hoop(p).x); return d; }
float say(vec3 p){ vec3 q=p-Rp; return thick(word(WT,Wb,(vec2(dot(q,Rt),dot(q,Rn))-Wo)/3.6)*3.6,q.z-4.1,.5); }
vec4 scene(vec3 ro,vec3 rd){
  vec3 fog=DEEP*.5,c=fog; float far=420.,t=.05; int m=0; for(int i=0;i<150;i++){ vec3 p=ro+rd*t; float d=map(p); int k=1; if(Wa>0.){ float s=say(p); if(s<d){ d=s; k=2; } } if(d<.0007*t+.001){ m=k; break; } t+=d*.8; if(t>far) break; }
  float fl=1.;
  if(m==1){ vec3 p=ro+rd*t; float q=foot(t),w=q*1.6,cv=curve(p.xy)-HT; vec3 hue=mix(CYAN,VIOLET,sat(abs(p.y)/110.)); vec3 hp=Gn<1.&&Hx<60.?hoop(p):vec3(9.);
    if(hp.x<max(cv,abs(p.z)-W)){ c=mix(mix(DEEP,hue,.75),ICE,hp.z*.85)*(.9+.9*hp.z); }
    else { float x=p.x-PI*L*floor(p.x/(PI*L)+.5),s=p.y+x*.7; bool top=abs(p.z)<W-.01; c=mix(DEEP,NAVY,.9);
      if(top) c+=hue*(.75*rule(s,3.5,.10,w)+1.5*ln(abs(p.z)-W+.22,.10,w)+.5*ln(p.z,.035,w))+hue*.10+ICE*.8*exp(-abs(abs(p.z)-W+.22)*6.)*.25; else c+=hue*(1.1*ln(cv,.06,w)+.6*rule(s,3.5,.06,w)); }
    c=mix(c,fog,1.-exp(-t*.0085)); far=t; }
  else if(m==2){ vec3 q=ro+rd*t-Rp; float z=q.z-4.1,f=foot(t); c=z>.49?ICE:mix(DEEP,VIOLET,.16)+mix(CYAN,VIOLET,.5)*rule(z,.2,.02,f)*.8; far=t; fl=1.; }
  // the lines it can never touch
  if(abs(rd.x)>1e-4) for(int i=0;i<4;i++){ float k=floor((ro.x/(PI*L)-.5))+(rd.x>0.?1.+float(i):-float(i)),t2=(PI*L*(k+.5)-ro.x)/rd.x; if(t2<=0.||t2>far) continue; vec3 p=ro+rd*t2; float q=foot(t2)/max(abs(rd.x),.1); c+=VIOLET*(.05+.55*rule(p.y,${HOOP}.,.07,q)+.45*rule(p.z,${HOOP}.,.07,q))*exp(-t2*.016)*(1.-sat(Gn/20.))*.8; }
  // the ground is a sheet of glass; running up from below breaks through it
  float tg=-ro.y/rd.y; if(tg>0.&&tg<far){ vec3 p=ro+rd*tg; float q=foot(tg); vec2 e=vec2(q,q/max(abs(rd.y),.03)),o=p.xz-vec2(Xc,0.); float r=length(o),in1=smoothstep(Rh,Rh+1.5,r); float g=mesh(p.xz+vec2(PI*L*.5,0.),PI*L/3.,.09,e.yy)+.45*mesh(p.xz,PI*L/15.,.03,e.yy); float up=1.-sat(Gn/20.); c=mix(c,mix(DEEP,NAVY,.9),.42*up*in1*exp(-tg*.012)); c+=mix(CYAN,ICE,.25)*g*1.1*exp(-tg*.0165)*up*in1; if(Rh>0.) for(int i=0;i<4;i++) c+=mix(ICE,CYAN,float(i)*.3)*ln(r-Rh*(1.+.9*float(i)),.22,e.y)*exp(-Rh*.035)*up*1.3; if(Rh>0.){ float an=atan(o.y,o.x)/TAU*17.,k=floor(an+.5),u1=r/3.2,k1=floor(u1),jj=mix(h2(vec2(k1,k+7.)),h2(vec2(k1+1.,k+7.)),u1-k1)-.5,ln1=abs(an-k-jj*.8)*TAU/17.*r; c+=ICE*sat((.09-ln1)/e.y+.5)*step(Rh,r)*step(r,Rh*(1.7+1.6*h2(vec2(k,3.))))*exp(-Rh*.02)*up; } }
  if(Fp.w>0.){ vec4 h=body(ro,rd,Fx,Fy); if(h.w<far){ c=wear(c,h,ICE,.92); if(h.x+h.z>.5){ far=h.w; fl=-1.; } } }
  return vec4(c,far*fl);
}`;
export function tangent(g: Gfx, c: Ctx): Lens {
  const t = c.t, l = lens(tanEye(t)), r = ride(t), T = c.solid('TANGENT', 's6', 0.03, 130), size = 2.9, show = Math.max(prog(t, b(80.35), b(80.8), '强缓出') * (1 - prog(t, b(81), b(81.4), '缓入')), prog(t, b(86.6), b(87), '强缓出')), up = (k: number): V3 => [r.P[0] + r.N[0] * k, r.P[1] + r.N[1] * k, 0], gone = 160 * (1 - prog(t, b(80.1), b(81), '缓出'));
  const fig = c.figure3('m', (s) => run((beats(s) / 2) % 1), l, { at: up(0.42 + size * 0.47), size, front: [r.T[0], r.T[1], 0.12], head: r.N, span: 27, mid: 9.4, line: 2.6 });
  c.space(TAN, { T: t, Vb: bent(t), Gn: gone < 0.5 ? 0 : gone, Hx: 90 * (1 - prog(t, b(81.05), b(81.6), '强缓出')) + 90 * prog(t, b(86.15), b(86.7), '缓入'), Rp: r.P, Rt: r.T, Rn: r.N, Xc: Math.PI * LT * Math.floor((beats(t) - 80.12) / 3.97 + 0.02), Rh: Math.max(0, (beats(t) - 84.07) * 34) * (beats(t) < 86.1 ? 1 : 0), Wa: show > 0.01 ? 1 : 0, Wo: [2.2 + T.box[0] * 1.8, 0.42 + lerp(-3.2, 1.62, show)], WT: T.tex, Wb: T.box, ...fig }, tanEye, { most: 300 });
  const k = Math.max(show, prog(t, b(80.05), b(80.3), '缓出') * (1 - prog(t, b(81), b(81.4), '缓入'))); if (k > 0) wire(g, l, [r.P[0] - r.T[0] * 70, r.P[1] - r.T[1] * 70, 3.6], [r.P[0] + r.T[0] * 70, r.P[1] + r.T[1] * 70, 3.6], 0.07, 'ice', k * 0.95, { min: 1.8, max: 7, cut: 8 });
  return l;
}

// ---------------------------------------------------------------- 0:40.9–0:44.5, limit
/** Every beat half of the way that is left is done. Everything ahead looks exactly as it did before, and the word behind it does not come closer. */
const TW = 0.30, limEye = (t: number): Eye => { const u = beats(t) - 88, f = u - Math.floor(u), c = 40 * 2 ** -f, fov = lerp(84, 15, EASE['缓入缓出'](clamp((u - 3.2) / 3, 0, 1))), d = (0.2 * Math.tan((42 * Math.PI) / 180)) / Math.tan((fov * Math.PI) / 360), z = c * (0.8 + d); return { pos: [0.035 * c * Math.sin(u * 0.9), 0.02 * c, z], at: [0, -0.01 * c, 0.5 * c], roll: -TW * u * 0.5 + 0.1 * Math.sin(u), fov }; };
const LIM = /* glsl */ `
/** A row of square frames, each half as large and half as far from the end as the one before. */
float gate(vec3 p,out float n,out vec2 q){ float D=max(p.z,1e-3),g=log2(D/40.); n=floor(g*2.+.5)*.5; float z=40.*exp2(n),h=.40*z,a=${TW}*(n-Fl),big=fract(n+.25)<.5?1.:0.,w=big>.5?.022:.007; q=p.xy*rot(a); vec2 k=abs(q)-h; float e=abs(max(k.x,k.y))-w*z; return thick(e,p.z-z,w*.9*z); }
vec4 scene(vec3 ro,vec3 rd){
  if(Sq<1.){ rd=normalize(Cx*dot(rd,Cx)+Cy*dot(rd,Cy)/Sq+Cz*dot(rd,Cz)); }
  vec3 fog=DEEP*.5,c=fog; float far=400.,t=.02,n; vec2 q; bool hit=false; for(int i=0;i<120;i++){ vec3 p=ro+rd*t; if(p.z<.02) break; float d=gate(p,n,q); if(d<.0006*t+.0004){ hit=true; break; } float lim=p.z*.17; t+=min(d*.85,max(lim,.002)); if(t>far) break; }
  // the word stands exactly at the end of the way
  float tw=(0.-ro.z)/rd.z; if(tw>0.&&(!hit||t>tw)){ vec3 p=ro+rd*tw; float s=${40}.*Cs,f=foot(tw)/Sq,d=word(WL,Wb,p.xy*rot(Wr)/(.36*s))*.36*s; float a=sat(.5-d/f); c=mix(fog,ICE,a); c+=CYAN*.22*exp(-max(d,0.)/(.03*s))*(1.-a); far=tw; }
  if(hit){ vec3 p=ro+rd*t; float z=40.*exp2(n),h=.40*z,f=foot(t),big=fract(n+.25)<.5?1.:0.,w=big>.5?.022:.007; vec2 k=abs(q)-h; float e=max(k.x,k.y); vec3 hue=mix(CYAN,VIOLET,fract((n-Fl)*.25)); c=mix(DEEP,NAVY,.9); bool front=abs(p.z-z)>w*.89*z; if(front) c+=mix(hue,ICE,.3*big)*(ln(abs(e)-w*z,.0022*z,f)+(big>.5?.5*rule(q.x+q.y,.04*z,.0012*z,f):.0)); else c+=hue*(ln(abs(p.z-z)-w*.9*z,.003*z,f)+.25); c*=.55+.6*big; far=t; }
  // a net of lines that is as fine as it is near the end
  { vec3 o=ro; float s2=.92*.92,A=dot(rd.xy,rd.xy)-s2*rd.z*rd.z,B=dot(o.xy,rd.xy)-s2*o.z*rd.z,C=dot(o.xy,o.xy)-s2*o.z*o.z,D=B*B-A*C; if(D>0.){ float r=(-B-sqrt(D)*(A>0.?1.:-1.)*-1.)/A; if(r>0.){ vec3 p=o+rd*r; if(p.z>0.&&r<far+1e5){ float g=log2(p.z/40.)-Fl,a=atan(p.y,p.x)+${TW}*.5*g; float f=foot(r)/p.z; c+=VIOLET*(.30*rule(g*4.,1.,.02,f*6.)+.30*rule(a/TAU*48.,1.,.02,f*8.))*step(r,far+.01>r?1e9:-1.); } } } }
  if(Fp.w>0.){ vec4 b=body(ro,rd,Fx,Fy); if(b.w<far){ c=wear(c,b,ICE,.92); if(b.x+b.z>.5) far=-b.w; } }
  return vec4(c,far>0.?far:far);
}`;
export function limit(g: Gfx, c: Ctx): Lens {
  const t = c.t, l = lens(limEye(t)), u = beats(t) - 88, fl = Math.floor(u), cs = 2 ** -(u - fl), T = c.solid('LIMIT', 's6', 0.06, 160), size = 0.155 * 40 * cs, D = 0.8 * 40 * cs, sq = lerp(1, 0.004, prog(t, b(95.3), b(95.9), '强缓入')), rl = -TW * u * 0.5 + 0.1 * Math.sin(u), up = l.y;
  const fig = c.figure3('m', (s) => run((beats(s) / 2) % 1), l, { at: [up[0] * -0.02 * 40 * cs, up[1] * -0.02 * 40 * cs, D], size, front: [-0.93 * l.x[0] * -1, -0.93 * l.x[1] * -1, -0.3], head: up, span: 27, mid: 9.4, line: 2.6 });
  c.space(LIM, { T: t, Fl: fl, Cs: cs, Wr: rl, Sq: sq, WL: T.tex, Wb: T.box, ...fig, Fp: sq < 0.6 ? [0, 0, 0, 0] : fig.Fp }, limEye, { most: 200 });
  if (sq > 0.9) for (let i = 0; i < 6; i++) { const n = -i, z = 40 * 2 ** n, a = -TW * (n - fl), h = 0.4 * z, C = Math.cos(a), S = Math.sin(a), at = onBoard(l, [h * C - -h * 1.0 * S * 0, h * S * 0 + -h * 1.13 * C, z]); if (at && at[3] > 0.8 && at[3] < 400) g.text(`1/${2 ** (fl + i)}`, at[0], at[1], { size: clamp(at[2] * 0.075 * z, 8, 60), face: 'm4', align: 'r', color: 'cyan', a: clamp(at[2] * 0.03 * z / 5, 0, 0.9) }); }
  if (sq < 1) g.line(0, 540, 1920, 540, 3, 'ice', 1 - sq); return l;
}
