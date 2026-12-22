import type { Gfx } from '../gfx/exports';
import type { Ctx } from '../film';
import { clamp, EASE, lerp, prog } from '../core/ease';
import { alive, P, run } from '../figure/poses';
import { type Eye, type Lens, lens, track, type V3 } from '../gfx/world';
import { CASES } from './drop';
import { spot } from './senses';

/**
 * 0:59.4–1:14.2, the first chorus. One page of code. From above it is flat; on the ground every sign is a tower.
 * On every beat the page is folded a little further along its lines, until its last line meets its first and it is a world.
 */
const b = (n: number): number => 0.298 + n * 0.4615385, beats = (t: number): number => (t - 0.298) / 0.4615385;
const LS = 62, FULL = Math.PI / 6, APO = LS / 2 / Math.tan(FULL / 2), GRID = 330;
/** The page: my own pseudo-code, 13 signs left and 13 right of the avenue. */
const TEXT = ['if(you.near){', 'me.glow += 1;', '} else {', 'me.wait(1);', 'while(!seen)', '  count++;', 'var me = 0;', 'let you=null;', 'world.open();', 'draw(light);', 'for(t=0;;t++)', '  keep(t);', 'try{ reach()}', 'catch(gap){', '  retry();', '}', 'return all;', 'sync(a, b);', '#define home', 'map(x, x*x);', 'assert(here);', 'x = y ? 1:0;', 'self.bend(30)', 'fold(page);', 'push(memory);', 'pop(memory);', 'size: 0xffff;', 'loop{ ask() }', 'on(beat)jump;', 'goto start;', '// no exit', 'print("hi");', 'near = far/2;', 'a.b.c = here;', 'when(dark){', '  lamp = on;', 'save(world);', 'step(forward)', 'grid[i][j]++;', 'until(tired);'];
const KEYS = new Set(['if', 'else', 'while', 'var', 'let', 'for', 'try', 'catch', 'return', 'define', 'loop', 'goto', 'when', 'until', 'on', 'print']);
function page(): Float32Array {
  const v = new Float32Array(78 * 48).fill(-1); for (let row = 0; row < 48; row++) for (let side = 0; side < 2; side++) { const s = TEXT[(row * 7 + side * 19 + (row % 5) * 3) % TEXT.length]!.padEnd(13); let i = 0; while (i < 13) { const word = /^[a-z0-9]+/.exec(s.slice(i))?.[0], n = word?.length ?? 1, key = word && KEYS.has(word), h = ((row * 37 + side * 91 + i * 53) % 17) / 17, tall = key ? 27 + 11 * h : word ? 11 + 15 * h : 4 + 4 * h; for (let k = 0; k < n; k++) { const x = side * 13 + i + k, ch = CASES.indexOf(s[i + k]!); v[row * 78 + x] = s[i + k] === ' ' ? -1 : ch; v[row * 78 + 26 + x] = tall; v[row * 78 + 52 + x] = key ? 1 : word ? 0 : 2; } i += n; } } return v;
}
/** Angle between two neighbouring parts of the page: one jerk on every beat, closed on beat 142. */
export const fold = (t: number): number => { const u = clamp(beats(t) - 134, 0, 8), k = Math.floor(u), f = EASE['回弹缓出'](clamp((u - k) / 0.55, 0, 1)); return 0.008 + (FULL - 0.008) * Math.min(1, (k + (k < 8 ? f : 0)) / 8); };
/** beat; place along the page in parts; side, height; turn, tilt, roll in degrees; opening. */
const PATH = track<[number, number, number, number, number, number, number]>([[128.1, 3.5, 0, 205, 0, -90, -14, 56], [129.5, 3.47, 0, 180, 0, -90, 3, 58], [130.3, 3.12, 0, 96, 0, -66, 6, 74], [131.1, 2.66, 0, 20, 0, -6, 0, 94], [131.9, 2.9, 0, 8, 0, 14, -5, 100], [132.8, 3.5, 0, 7, 0, 10, 4, 100], [133.9, 4.18, 0, 11, 0, 4, 0, 84], [135.4, 4.72, 0, 12, 0, 5, 6, 84], [137.2, 5.5, 0, 12, 0, 8, -8, 92], [139.5, 6.12, 0, 15, 0, 13, 12, 92], [141.4, 6.55, 0, 22, 0, 24, -6, 88], [142.2, 6.72, 0, 52, 0, 40, 0, 84], [143.4, 6.86, 0, 56, 0, 38, 3, 82], [144.4, 7.3, 0, 14, 0, 6, 0, 88], [146.2, 7.86, 1, 7, 0, 9, -4, 86], [147.8, 8.46, 0, 9, 0, 8, 5, 96], [149.0, 9.0, 0, 7, 0, 9, -5, 92], [150.0, 9.62, 0, 14, 0, 16, 0, 98], [150.9, 10.1, -22, 92, 52, 12, 20, 96], [151.7, 10.5, -58, APO, 90, 0, 0, 84], [153.8, 11.6, -52, APO, 90, 0, -10, 80], [155.8, 12.9, -56, APO, 90, 0, 8, 80], [157.9, 14.2, -66, APO, 90, 0, -4, 80], [160.4, 16, -66, APO, 90, 0, 0, 60]]);
/** How far the last shot has pulled away: every instant ten times further than the one before. */
const away = (t: number): number => 66 * Math.exp(Math.log(12400 / 66) * EASE['缓入缓出'](clamp((t - 73.2) / 0.86, 0, 1)));
const rad = Math.PI / 180;
export const cityEye = (t: number): Eye => {
  const q = PATH(beats(t)), y = q[3] * rad, p = q[4] * rad, X = t > 73.2 ? -away(t) : q[1], d: V3 = [-Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)], up: V3 = [Math.sin(y) * Math.sin(p), Math.cos(p), -Math.cos(y) * Math.sin(p)], jolt = beats(t) > 134 && beats(t) < 142.4 ? 0.5 * Math.exp(-((beats(t) % 1) * 7)) : 0; return { pos: [-X, q[2] + jolt, 0], at: [-X + d[0] * 10, q[2] + jolt + d[1] * 10, d[2] * 10], up, roll: q[5] * rad, fov: q[6] };
};
const SCENE = /* glsl */ `
const float LS=${LS}.,LP=15.5,CW=7.5,CL=12.5,AV=7.;
vec3 U; float Id,Br,Pol,Ap,Fa=0.;
void unfold(vec3 p){ vec2 q=vec2(p.z,Ap-p.y); float r=length(q),a=atan(q.x,q.y),s=S0+a/Th; Pol=s; Id=floor(s); float b=(s-Id-.5)*Th; U=vec3(-p.x,Ap-r*cos(b),r*sin(b)); Br=r*sin(max(Th*.5-abs(b),0.)); }
/** One sign on the page: distance in the plan, height, kind. */
float lot(float k,out float h,out float kind,out float bd,out float row){ float l=clamp(floor(U.z/LP+2.),0.,3.),z=U.z-(l-1.5)*LP,sx=U.x<0.?-1.:1.,ax=abs(U.x)-AV,c=floor(ax/CW); row=k*4.+l; h=0.; kind=0.; bd=min(LP*.5-abs(z),Br); if(c<0.){ bd=min(Br,-ax); return 1e3; } if(c>12.){ bd=min(Br,ax-13.*CW); return 1e3; }
  int col=sx<0.?12-int(c):13+int(c),r=47-int(row+.5); float ch=texelFetch(PG,ivec2(col,r),0).r,xc=sx*(AV+(c+.5)*CW); bd=min(bd,CW*.5-abs(U.x-xc)); if(ch<-.5) return 1e3; float e=exp(-pow((row-Ex)/1.6,2.)); h=mix(texelFetch(PG,ivec2(col+26,r),0).r*(1.+.35*e+.22*Pu*h2(vec2(float(col/3),row))),66.+10.*h2(vec2(float(col),row)),Gr)*Hf*(Uk>-.5&&(abs(k-Uk)<.5||abs(k-Uk+1.)<.5)?mix(1.,.2,Lw):1.); kind=texelFetch(PG,ivec2(col+52,r),0).r; return sign1(CASE,ch,vec2(U.x-xc,z)/CL)*CL; }
/** Large words: laid out on the page (g), or standing across the avenue (u). */
float plan(){ float x=U.x<0.?-max(-U.x-Ga,0.):max(U.x-Ga,0.); return max(word(WG,Wgb,vec2(x/Gem+Gs,U.z/Gem))*Gem,Ga-abs(U.x)); }
float stand(){ float x=U.x/Uem,n=floor((x/(Wub.x-.84)+.5)*Un),j=Un>0.&&n>=0.&&n<Un?Uj*abs(sin(PI*clamp(Ub-n*.5,0.,20.)))*step(n*.5,Ub):0.; return thick(word(WU,Wub,vec2(x,(U.y-Uy-j)/Uem))*Uem,U.z-Uz,2.2); }
float core(vec3 p){ return thick(word(WC,Wcb,vec2(-p.z,p.y-Ap)/Cem)*Cem,-p.x-Cq,2.6); }
float map(vec3 p){ unfold(p); float d=1e9; if(Cem>0.) d=core(p); float r=length(vec2(p.z,Ap-p.y)),rf=Ap-Mx-r; if(rf>0.) return min(d,rf+.15+Fa); if(abs(U.x)>112.) return min(d,max(abs(U.x)-111.,.3+Fa)); if(Cl<.5&&(Id<0.||Id>11.)) return min(d,Br+.4+Fa); float k=mod(Id,12.); d=min(d,U.y);
  if(Uk>-.5&&abs(k-Uk)<.5) d=min(d,stand());
  if(abs(k-Gk)<.5) return min(d,min(thick(plan(),U.y-Gh*Hf*.5,Gh*Hf*.5),Br+.4+Fa)); float h,kd,bd,row,s=lot(k,h,kd,bd,row); d=min(d,bd+.3+Fa); if(s<500.&&h>.06) d=min(d,thick(s,U.y-h*.5,h*.5)); return d; }
vec3 hueOf(float k){ return k>1.5?mix(VIOLET,DIM,.45):k>.5?CYAN:mix(ICE,CYAN,.42); }
vec4 scene(vec3 ro,vec3 rd){
  Ap=LS*.5/tan(Th*.5); vec3 fog=DEEP*.42,c=fog; float t=.05,far=1500.; bool hit=false; if(On>.5){ if(ro.x>112.&&rd.x<0.) t=(ro.x-111.5)/-rd.x; for(int i=0;i<150;i++){ Fa=t*.0014; float d=map(ro+rd*t); if(d<.0007*t+.006){ hit=true; break; } t+=d*.96; if(t>900.) break; } }
  if(hit){ vec3 p=ro+rd*t; map(p); float f=foot(t),k=mod(Id,12.),wv=exp(-pow((abs(Pol-S0)-Wv)*3.4,2.)); far=t;
    if(Cem>0.&&core(p)<.02+.001*t){ float z=abs(-p.x-Cq); c=z>2.57?ICE:mix(DEEP,VIOLET,.2)+VIOLET*rule(-p.x,.8,.06,f)*.8; }
    else if(Uk>-.5&&abs(k-Uk)<.5&&stand()<.02+.001*t){ c=abs(U.z-Uz)>2.17?ICE:mix(DEEP,VIOLET,.18)+mix(CYAN,VIOLET,.5)*rule(U.z-Uz,.7,.05,f)*.8; }
    else { float h=0.,kd=0.,bd,row=0.,s; bool big=abs(k-Gk)<.5; if(big){ s=plan(); h=Gh*Hf; } else s=lot(k,h,kd,bd,row); vec3 hue=big?mix(CYAN,VIOLET,.35):hueOf(kd); float ex=big?0.:exp(-pow((row-Ex)/1.3,2.)),fl=f/max(abs(dot(rd,vec3(0.,1.,0.))),.2);
      if(U.y<.05+.0008*t){ // the paper
        c=mix(DEEP,NAVY,.85); float q=f*2.; c+=mix(CYAN,VIOLET,.3)*(1.1*ln(abs(U.x)-AV+.5,.14,q)+.45*rule(U.z,LP,.10,q)*step(AV,abs(U.x))+.9*ln(U.x,.10,q)*step(.5,fract(U.z/7.75)))*.75; c+=mix(CYAN,ICE,.4)*wv*.35; if(Hf<.06&&s<500.) c=mix(c,big?ICE:hue*.85,sat(.5-s/f)); c=mix(c,fog,1.-smoothstep(Rv,Rv*.8,length(vec2(U.x,(Pol-3.5)*LS)))); c+=hue*ex*.35; }
      else if(U.y>h-.05-.0008*t){ c=big?mix(mix(DEEP,CYAN,.22),ICE,Gl):mix(DEEP,hue,.42+.5*ex+.35*wv); c=mix(c,ICE,ln(s+.30,.16,f)*.9); }
      else { float up=sat(U.y/max(h,1.)); c=mix(DEEP,NAVY,.8)+hue*(.62*rule(U.y,2.6,.13,f*1.3)*(.35+.65*up)+.10*up)+hue*.55*wv*(.3+.7*up)+ICE*ex*.35; c=mix(c,ICE,ln(U.y-h,.22,f)*.8); } }
    c=mix(c,fog,1.-exp(-t*Fo)); }
  // from far enough away there are countless others, all of them running the same page
  if(Mu>0.&&abs(rd.x)>1e-4){ float tp=-ro.x/rd.x; if(tp>0.){ vec3 p=ro+rd*tp; vec2 q=vec2(-p.z,p.y-Ap)/${GRID}.,id=floor(q+.5),l=(q-id)*${GRID}.; float f=foot(tp),r=length(l),an=atan(l.y,l.x)/TAU; bool me=dot(id,id)<.5; if(!(me&&On>.5)){ float lit=Ec>0.?sat(.5-word(WS,Wsb,id/Ec)*Ec*1.4):0.; lit=mix(.16,1.,lit*Li)*mix(1.,step(length(id),Kp),step(.5,Kp)); vec3 hue=mix(mix(CYAN,VIOLET,h2(id)),ICE,lit*Li); float tooth=step(.35,fract(an*36.+h2(id)))*(.5+.5*h2(vec2(floor(an*36.),id.x+id.y*7.))); float g=ln(r-116.,1.6,f)+.6*ln(r-(112.-34.*tooth),1.4,f)*step(r,113.); float in1=sat((116.-r)/f+.5)*sat((r-(114.-30.*tooth))/f+.5)*.35; vec2 u=l/120.+.5; vec4 h=u.x>0.&&u.y>0.&&u.x<1.&&u.y<1.?textureLod(FG,u,0.):vec4(0.); float haze=sat(f/14.); c+=hue*mix(g+in1+h.r*.9,sat((118.-r)/30.)*.75,haze)*lit*Mu; } if(!hit) far=tp; } }
  if(Fp.w>0.){ vec4 h=body(ro,rd,Fx,Fy); if(h.w<far+Fb){ c=wear(c,h,ICE,.92); if(h.x+h.z>.5) far=h.w; } }
  return vec4(c*Dk,far);
}`;
/** Which word is on the page, which one stands, which one floats in the middle. */
const gapAt = (w: string, i: number, tr: number): number => (spot(w, i, tr) + spot(w, i + 1, tr)) / 2;
export function city(g: Gfx, c: Ctx): Lens {
  const t = c.t, u = beats(t), l = lens(cityEye(t)), th = fold(t), q = PATH(u), s0 = q[0], ap = LS / 2 / Math.tan(th / 2), closed = th > FULL - 0.002, W = (w: string, tr: number, r = 120): ReturnType<Ctx['solid']> => c.solid(w, 's6', tr, r);
  const lay = u < 137 ? { w: 'IF', k: 3, em: 60, h: 62, a: 8, s: gapAt('IF', 0, 0.1), tr: 0.1 } : { w: 'SATISFACTION', k: u < 145 ? 9 : -9, em: 25, h: 15, a: 0, s: 0, tr: 0.02 };
  const up = u < 133.75 ? null : u < 140.5 ? { w: 'STIMULUS', k: 5, em: 28, y: 22, n: 0 } : u < 144.05 ? null : u < 148.12 ? { w: 'HAPPY', k: 8, em: 27, y: 15.5, n: 5 } : u < 151 ? { w: 'RUN', k: 9, em: 40, y: 20, n: 0 } : null;
  const mid = u > 150.1 && t < 71.34 ? { w: 'EXECUTE', em: 25 } : u > 153 && t < 73.6 ? { w: 'TRAPPED', em: 17 } : null, G = W(lay.w, lay.tr), H = up ? W(up.w, 0.04) : G, M = mid ? W(mid.w, 0.06) : G, S = W('SIMULATION', 0.12, 64);
  const grow = clamp(u - 154, 0, 4), gr = u < 154 ? 0 : 0.18 + 0.82 * Math.min(1, (Math.floor(grow) + EASE['回弹缓出'](clamp((grow % 1) / 0.5, 0, 1))) / 4), hf = prog(t, b(129.7), b(130.7), '回弹缓出'), rise = up ? prog(t, up.w === 'STIMULUS' ? 62.02 : up.w === 'HAPPY' ? 66.8 : 68.68, up.w === 'STIMULUS' ? 62.35 : up.w === 'HAPPY' ? 67.05 : 68.95, '回弹缓出') : 0;
  // the person on the avenue, later in the middle
  const run1 = u > 133.6 && u < 151, ds = (u > 144 ? 0.30 : 0.36) + 0.1 * Math.sin(u * 0.7), an = ds * th, size = 5.2, hg = size * 0.47, inMid = t > 71.34, fig = inMid ? c.figure3('m', (s) => alive({ ...P.palm, flow: [0.3, -0.7, -0.6], spread: 0.2, wave: 0.15 }, s, 1), l, { at: [-(-6), ap - 24, 0], size: 26, front: [0.75, 0, -0.66], line: 2.6, span: 22, mid: 9.2 }) : c.figure3('m', (s) => run((beats(s) / 2) % 1), l, { at: [0, ap - (ap - hg) * Math.cos(an), (ap - hg) * Math.sin(an)], size, front: [0.15, Math.sin(an), Math.cos(an)], head: [0, Math.cos(an), -Math.sin(an)], span: 27, mid: 9.4, line: 2.8 });
  const D = away(t), pull = t > 73.2, grid = pull ? prog(t, 73.24, 73.4, '缓出') : 0;
  c.space(SCENE, { T: t, Th: th, S0: s0, Cl: closed ? 1 : 0, Hf: hf, Mx: lerp(40 * Math.max(0.02, hf) * 1.35, 78, gr) + (lay.w === 'IF' && u < 137 ? 14 * hf : 0), Pu: u > 130 ? c.beat : 0, Wv: u > 134 ? (u % 1) * 5 : -9, Rv: 20 + 900 * prog(t, 59.44, b(129.6), '缓入缓出'), Fo: u > 150.5 ? 0.0016 : 0.0030, On: !pull || D < 1100 ? 1 : 0, Dk: 1 - prog(t, 74.02, 74.2, '缓入'),
    PG: c.once('page', () => c.film.stage.g.numbers(78, 48, page())), CASE: c.case(CASES), Ex: u > 150 && u < 154 ? ((u - 150) * 26) % 48 : -99, Gr: gr,
    WG: G.tex, Wgb: G.box, Gk: lay.k, Gem: lay.em, Gh: lay.h, Ga: lay.a, Gs: lay.s, WU: H.tex, Wub: H.box, Uk: up ? up.k : -1, Uem: up ? up.em : 1, Uy: up ? up.y - (1 - rise) * 40 : 0, Uz: 0, Un: up ? up.n : 0, Uj: 7, Lw: rise, Gl: lay.w === 'IF' ? prog(t, 59.5, 59.7, '缓出') : prog(t, 65.76, 65.9, '缓出') * (1 - 0.85 * prog(t, 66.78, 66.9, '缓入')), Ub: Math.max(0, u - 144.2),
    WC: M.tex, Wcb: M.box, Cem: mid && !(pull && D > 1100) ? mid.em : 0, Cq: 0, Mu: grid, WS: S.tex, Wsb: S.box, Ec: 10.5, Li: prog(t, 73.3, 73.75, '缓出'), Kp: 0, Fb: inMid ? 6 : 0, ...fig, Fp: run1 || inMid ? fig.Fp : [0, 0, 0, 0] }, cityEye, { most: 700 });
  if (u < 129) { const a = 1 - prog(t, 59.44, b(129), '缓出'); g.halo(960, 540, 70, 'cyan', 0.7 * a); g.disc(960, 540, 5, 'ice', a); } return l;
}
