// Inside the wiring: the way from the switch to the lamp, and the glowing coil seen from a hand's breadth.
import { LIGHT } from './glsl';
export const WIRING = LIGHT + /* glsl */ `
vec2 path(float z){ return vec2(sin(z*.31)*1.1+sin(z*.13+1.)*1.7,cos(z*.27)*.9+sin(z*.17)*1.5); }
vec2 map(vec3 p){ p.xy-=path(p.z); p.xy*=rot(p.z*.42); float r=length(p.xy),s=TAU/7.,a=atan(p.y,p.x),k=floor(a/s); a=mod(a,s)-.5*s; vec2 q=r*vec2(cos(a),sin(a))-vec2(1.32,0.); float b=atan(q.y,q.x)+p.z*1.6; float d=length(q)-.545+.030*abs(sin(b*4.5)); return vec2(d,k); }
vec3 nor(vec3 p){ vec3 n=vec3(0.); for(int i=0;i<4;i++){ vec3 k=vec3(float(((i+3)>>1)&1),float((i>>1)&1),float(i&1))*2.-1.; n+=k*map(p+k*.002).x; } return normalize(n); }
vec4 scene(vec3 ro,vec3 rd){ float t=.02,h=0.; for(int i=0;i<110;i++){ h=map(ro+rd*t).x; if(h<.0012*t+.0005||t>46.) break; t+=h*.72; } vec3 p=ro+rd*t,c=vec3(0.); vec3 cu=vec3(.93,.46,.25);
  if(t<46.){ vec3 n=nor(p),r=reflect(rd,n); float ao=smoothstep(-.1,.55,length(p.xy-path(p.z))<1.6?1.45-abs(length(p.xy-path(p.z))-.6):0.); for(int i=0;i<4;i++){ vec3 L=vec3(path(Pu[i].x),Pu[i].x),l=L-p; float dd=dot(l,l); l/=sqrt(dd); float nl=max(dot(n,l),0.); vec3 q=normalize(l-rd); c+=cu*(nl*.55+4.*pow(max(dot(n,q),0.),46.)*nl)*hot(Pu[i].z)*Pu[i].y/(dd+.12); } c*=.35+.65*ao; c+=cu*.012; }
  for(int i=0;i<4;i++){ vec3 L=vec3(path(Pu[i].x),Pu[i].x)-ro; float b=dot(L,rd),d=sqrt(max(dot(L,L)-b*b,.0009)); if(b>0.&&b<t+.6) c+=hot(Pu[i].z)*Pu[i].y*(.0020/(d*d+.0012)+.010/(d+.05)); }
  c*=exp(-t*.045); return vec4(c*(1.-Bn)+hot(1.)*Bn*5.,t); }
`;
export const COIL = LIGHT + /* glsl */ `
vec2 coil(vec3 p){ p.y-=.16*cos(p.x*.55)-.1; p.z-=.35*sin(p.x*.4+.5); float R=.30,P=.30,a=atan(p.z,p.y),k=floor(p.x/P-a/TAU+.5),d=1e3; for(int i=-1;i<=1;i++){ float x=p.x-(k+float(i)+a/TAU)*P; d=min(d,length(vec2(length(p.yz)-R,x))); } return vec2(d*.92-.074,k+a/TAU); }
vec4 scene(vec3 ro,vec3 rd){ float t=.02; vec2 h=vec2(0.); for(int i=0;i<120;i++){ h=coil(ro+rd*t); if(h.x<.0006*t+.0002||t>9.) break; t+=h.x*.8; } vec3 c=vec3(0.),p=ro+rd*t; float x=p.x/9.; 
  if(t<9.){ vec3 n=vec3(0.); for(int i=0;i<4;i++){ vec3 k=vec3(float(((i+3)>>1)&1),float((i>>1)&1),float(i&1))*2.-1.; n+=k*coil(p+k*.0015).x; } n=normalize(n); float T=He.x*(.72+.5*smoothstep(He.y-.6,He.y+.6,3.-abs(p.x)))*(.92+.16*n3(p*vec3(14.,40.,40.))); float f=max(dot(n,-rd),0.); c=hot(T)*He.z*(.35+.65*f)*(1.-.35*smoothstep(.5,.0,abs(fract(atan(n.z,n.y)*9.)-.5))*(1.-f)); c+=vec3(.05,.055,.07)*(1.-smoothstep(0.,.3,T))*(.2+pow(max(dot(reflect(rd,n),normalize(vec3(-.4,.8,.5))),0.),12.)*2.); c+=hot(T)*He.z*.10*pow(1.-f,2.); }
  else t=9.; { float a=1e3; vec3 q; for(int i=0;i<9;i++){ q=ro+rd*(.35+float(i)*.45); q.y-=.16*cos(q.x*.55)-.1; q.z-=.35*sin(q.x*.4+.5); a=min(a,length(q.yz)); } c+=hot(He.x*.9)*He.z*.035/(a*a*3.+.12); }
  vec2 g=vec2(rd.x/rd.z,rd.y/rd.z); for(int i=0;i<7;i++){ float f=float(i); vec2 o=vec2(h2(vec2(f,1.))*2.6-1.3,h2(vec2(f,2.))*1.4-.7); c+=vec3(.05,.08,.18)*.30*smoothstep(.16,.13,length(g-o)*(1.+.3*f*.2))*step(8.9,t); }
  return vec4(c,t); }
`;
