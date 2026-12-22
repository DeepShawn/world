// Light, shadow and matter, shared by every space in the film. Metres, y up, open-ended brightness.
import { LIMBS } from './you';
export const LIGHT = /* glsl */ `
float bx(vec3 p,vec3 b,float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float cap(vec3 p,vec3 a,vec3 b,float r){ vec3 q=p-a,d=b-a; return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.))-r; }
float cap2(vec3 p,vec3 a,vec3 b,float r,float s){ vec3 q=p-a,d=b-a; float h=clamp(dot(q,d)/dot(d,d),0.,1.); return length(q-d*h)-mix(r,s,h); }
float cyl(vec3 p,float r,float h,float e){ vec2 d=vec2(length(p.xz)-r,abs(p.y)-h)+e; return min(max(d.x,d.y),0.)+length(max(d,0.))-e; }
float ring(vec3 p,float R,float r){ return length(vec2(length(p.xz)-R,p.y))-r; }
float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
float smax(float a,float b,float k){ return -smin(-a,-b,k); }
vec2 mi(vec2 a,vec2 b){ return a.x<b.x?a:b; }
float fb2(vec2 p){ return n2(p)*.55+n2(p*2.03+7.1)*.28+n2(p*4.1+3.7)*.17; }
float fb3(vec3 p){ return n3(p)*.58+n3(p*2.07+5.3)*.28+n3(p*4.3+1.9)*.14; }
/** colour of something glowing, x 0 cold … 1 white hot */
vec3 hot(float x){ x=clamp(x,0.,1.25); return vec3(smoothstep(0.,.42,x),pow(x,1.75)*.74,pow(x,3.4)*.50)*(.04+1.35*x*x); }
const vec3 WARMTH=vec3(1.,.70,.38),NIGHT=vec3(.16,.27,.52);
/** closest approach of the way P→L to a rounded stick: how much of a lamp of size R it hides from P */
float stick(vec3 P,vec3 D,float dd,vec4 a,vec4 b,float R){ vec3 v=b.xyz-a.xyz,w=P-a.xyz; float vv=max(dot(v,v),1e-7),dv=dot(D,v),dw=dot(D,w),vw=dot(v,w),q=dd*vv-dv*dv,s=clamp(q>1e-9?(dv*vw-dw*vv)/q:0.,0.,1.),h=clamp((vw+s*dv)/vv,0.,1.); s=clamp((h*dv-dw)/dd,0.,1.); return (length(w+D*s-v*h)-mix(a.w,b.w,h))/max(R*s,.0012); }
`;
/** The unseen body as something that takes light away. */
export const SHADE = /* glsl */ `
float Yk=1.; float Yc0=9.;
float you(vec3 P,vec3 L,float R){ Yc0=9.; if(Yk<.5) return 1.; vec3 D=L-P; float dd=dot(D,D),s=clamp(dot(Yc.xyz-P,D)/dd,0.,1.); if(length(P+D*s-Yc.xyz)>Yc.w+R*s+.02) return 1.; float c=9.; for(int i=0;i<${LIMBS};i++){ if(float(i)>=Yn) break; float x=stick(P,D,dd,Ya[i],Yb[i],R); float h=max(.55-abs(c-x),0.); c=min(c,x)-h*h*.45; } Yc0=c; return smoothstep(-1.,1.,c); }
`;
/** A person drawn with one glowing wire: outline picture on a card at Fp, turned towards the camera. */
export const WIRE = /* glsl */ `
vec4 person(vec3 ro,vec3 rd,out float T){ vec3 n=cross(Fx,Fy); float d=dot(rd,n); T=dot(Fp.xyz-ro,n)/(abs(d)<1e-4?1e-4:d); vec3 q=ro+rd*T-Fp.xyz; vec2 k=vec2(dot(q,Fx),dot(q,Fy))/Fp.w+.5; if(T<=0.||k.x<0.||k.y<0.||k.x>1.||k.y>1.){ T=1e4; return vec4(0.); } vec4 c=texture(FG,k); return vec4(c.r,c.g,c.b,0.); }
`;

/** The lamp: globe with a neck, brass, cord, two feed wires and whoever lives in it. Needs La Lb Li Pe Wa Wb and vec3 env(vec3). */
export const BULB = /* glsl */ `
const float RB=.125;
/** a thin wire from a to b: how much of the pixel it covers, and how far away */
vec2 thread(vec3 ro,vec3 rd,vec3 a,vec3 b,float r){ vec3 f=b-a,w=ro-a; float D=dot(f,f),bd=dot(rd,f),wd=dot(w,rd),wf=dot(w,f),s=clamp((wf-wd*bd)/max(D-bd*bd,1e-7),0.,1.),t=s*bd-wd; if(t<.001) return vec2(0.,1e4); float g=length(w+rd*t-f*s),px=t/(540.*Cf)*uV.z*.5; return vec2(smoothstep(r+px,max(r-px,0.),g)*min(1.,2.*r/(px*2.)+.0),t); }
float globe(vec3 q,vec3 u){ float y=dot(q,u); return smin(length(q)-RB,cap2(q,u*RB*.78,u*(RB+.05),.056,.034),.055); }
float fitting(vec3 q,vec3 u){ float y=dot(q,u)-RB-.038,r=length(q-u*dot(q,u)); vec2 a=vec2(r-.0365-.0012*sin(y*900.),abs(y-.011)-.011),b=vec2(r-.041+.012*smoothstep(.02,.075,y),abs(y-.048)-.026),c=vec2(r-.012,abs(y-.082)-.010); return min(min(max(a.x,a.y),max(b.x,b.y)-.0),max(c.x,c.y)); }
vec3 gn(vec3 q,vec3 u){ vec2 k=vec2(1.,-1.)*.0008; return normalize(k.xyy*globe(q+k.xyy,u)+k.yyx*globe(q+k.yyx,u)+k.yxy*globe(q+k.yxy,u)+k.xxx*globe(q+k.xxx,u)); }
vec3 fnn(vec3 q,vec3 u){ vec2 k=vec2(1.,-1.)*.0006; return normalize(k.xyy*fitting(q+k.xyy,u)+k.yyx*fitting(q+k.yyx,u)+k.yxy*fitting(q+k.yxy,u)+k.xxx*fitting(q+k.xxx,u)); }
void lamp(vec3 ro,vec3 rd,vec3 A,inout vec3 c,inout float t){
  vec3 u=normalize(A-La.xyz),q0=ro-La.xyz,wm=hot(Li.y)/max(hot(1.).r,.1); { vec2 k=thread(ro,rd,La.xyz+u*(RB+.12),A,.0034); if(k.y<t) c=mix(c,vec3(.05,.032,.022)*(Li.x*.6+.04)+NIGHT*.02,k.x); }
  float b=dot(q0,rd),bs=dot(q0,q0)-b*b; if(bs>.075||(b>0.&&dot(q0,q0)>.08)) return;
  float s=max(-b-.28,0.),f=-1.; for(int i=0;i<40;i++){ float d=fitting(q0+rd*s,u)*.8; if(d<.0003){ f=s; break; } s+=d; if(s>-b+.28) break; }
  if(f>0.&&f<t){ vec3 q=q0+rd*f,N=fnn(q,u); float y=dot(q,u)-RB-.038; vec3 al=y<.0225?vec3(.80,.52,.20):vec3(.032,.026,.022),r=reflect(rd,N); float dn=max(-dot(N,u),0.); c=al*(env(N)*.7+wm*Li.x*(.10+.9*dn+.25*max(dot(-u,r),0.)))+(y<.0225?al:vec3(.05))*env(r)*1.2; t=f; }
  float g0=-1.,g1=-1.; s=max(-b-.22,0.); if(globe(q0+rd*s,u)<0.) g0=0.; else for(int i=0;i<30;i++){ float d=globe(q0+rd*s,u); if(d<.0003){ g0=s; break; } s+=d; if(s>-b+.22) break; }
  if(g0<0.||g0>t) return; s=max(g0,0.)+.004; for(int i=0;i<34;i++){ float d=-globe(q0+rd*s,u); if(d<.0003){ g1=s; break; } s+=max(d,.0006); }
  float T1=g1<0.?t:min(g1,t);
  { vec3 N=-gn(q0+rd*T1,u); float nv=max(dot(-rd,N),0.),F=.03+.97*pow(1.-nv,5.); if(T1<t) c=c*(1.-F*.6)+env(reflect(rd,N))*F*.55+wm*Li.x*pow(1.-nv,3.)*.05; }
  // glass stem, feed wires, the filament
  { vec2 k=thread(ro,rd,La.xyz+u*(RB+.04),La.xyz+u*.074,.0075); k.x*=smoothstep(RB+.034,RB+.006,dot(q0+rd*k.y,u)); if(k.y<t) c=mix(c,c*.72+env(rd)*.10+wm*Li.x*.05,k.x*.8); k=thread(ro,rd,La.xyz+u*.080,La.xyz+u*.074,.0105); if(k.y<t) c=mix(c,c*.7+wm*Li.x*.12,k.x*.7);
    float turn=dot(Wa-Wb,Fx); for(int i=0;i<2;i++){ float e=i==0?-1.:1.; k=thread(ro,rd,La.xyz+u*.078+Fx*e*.005,turn*e>0.?Wa:Wb,.0006); if(k.y<t) c=mix(c,vec3(.10,.085,.07)*(.05+Li.x*.5)+hot(Pe.x*.62)*Pe.y*.22,k.x); } }
  float T; vec4 p=person(ro,rd,T); if(T<t){ if(p.r+p.g>.22) c=min(c,env(rd)+.03); /* a line is in focus, what shines through it is not */ vec3 q=ro+rd*T-Fp.xyz; float h=Pe.x*(Pe.z>.999?1.:smoothstep(0.,.25,Pe.z*1.3-length(q)/Fp.w*1.6)); c=mix(c,c*.14+vec3(.020,.018,.017)*(1.+2.*Wi.w+3.*Dr.y),(p.r+.5*p.g)*(1.-smoothstep(.0,.22,h))*.85); c*=1.-.9*min(p.r+.5*p.g,1.)*smoothstep(.0,.22,h); c+=hot(h)*Pe.y*(p.r+p.g*.38)+hot(h)*Pe.w*p.b; if(p.r+p.g>.22) t=T; }
  if(g0>0.){ vec3 N=gn(q0+rd*g0,u); float nv=max(dot(-rd,N),0.),F=.035+.965*pow(1.-nv,5.); c=c*(1.-F)+env(reflect(rd,N))*F+wm*Li.x*pow(1.-nv,4.)*.10; if(nv<.2) t=g0; }
}
`;

/** The unseen body made solid. */
export const SOLID = /* glsl */ `
float solid(vec3 p){ float d=1e3; for(int i=0;i<${LIMBS};i++){ if(float(i)>=Yn) break; float x=cap2(p,Ya[i].xyz,Yb[i].xyz,Ya[i].w,Yb[i].w); d=smin(d,x,.022); } return d; }
vec3 solidN(vec3 p){ vec3 n=vec3(0.); for(int i=0;i<4;i++){ vec3 k=vec3(float(((i+3)>>1)&1),float((i>>1)&1),float(i&1))*2.-1.; n+=k*solid(p+k*.0015); } return normalize(n); }
float solidAt(vec3 ro,vec3 rd,float m){ vec3 q=ro-Yc.xyz; float b=dot(q,rd),h=b*b-dot(q,q)+Yc.w*Yc.w*1.02; if(h<0.) return -1.; h=sqrt(h); float t=max(-b-h,.01),e=min(-b+h,m); for(int i=0;i<64;i++){ float d=solid(ro+rd*t); if(d<.0006+.0004*t) return t; t+=d*.95; if(t>e) break; } return -1.; }
`;
