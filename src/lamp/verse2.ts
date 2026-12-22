// Second verse: coloured glass that only makes sense on the wall; a room whose walls fall away; a figure that is two people, depending on the light.
import { BULB, LIGHT, SHADE, WIRE } from './glsl';
import { FURNITURE } from './room';

const WALL = /* glsl */ `
vec3 grain(vec2 p,vec3 a,vec3 b){ float g=fb2(vec2(p.x*2.6+fb2(p*vec2(1.,6.))*1.3,p.y*34.)); return mix(a,b,g)*(.88+.24*n2(vec2(p.x*7.,p.y*190.))); }
vec3 planks(vec2 p){ float i=floor(p.x/.13),o=h2(vec2(i,1.)),j=floor((p.y+o*1.7)/1.45); vec3 c=grain(vec2(p.y+o*9.+j*3.,p.x),vec3(.20,.095,.045),vec3(.40,.21,.10))*(.72+.5*h2(vec2(i,j))); return c*(.25+.75*smoothstep(.5,.485,max(abs(fract(p.x/.13)-.5),abs(fract((p.y+o*1.7)/1.45)-.5)))); }
vec3 paint(vec2 q){ float y=q.y; vec3 c=mix(vec3(.66,.60,.48),vec3(.19,.30,.25),step(y,.93)); if(abs(y-.935)<.011) c=vec3(.40,.17,.10); c*=(.93+.13*fb2(q*vec2(3.,2.)+3.))*(.97+.06*n2(q*160.)); if(y<.11) c=vec3(.16,.08,.045); return c; }
`;
/** Pieces of glass hanging in the air. Seen from the lamp, and on the wall, they are one thing. */
export const GLASS = LIGHT + SHADE + WIRE + 'vec3 env(vec3);' + BULB + WALL + /* glsl */ `
const float ZW=-2.2; const int NP=26;
float circ(vec2 p,vec2 c,float r){ return length(p-c)-r; }
/** outline of the thing on the wall; part: 0 fruit, 1 leaf and stalk */
float fruit(vec2 p,out float part){ vec2 q=(p-Go.xy)/Go.z; q*=rot(Go.w); float a,b; { vec2 e=q; e.x+=.16*(e.y+.1)*(e.y+.1)*1.6; a=smin(circ(e,vec2(.02,-.30),.335),circ(e,vec2(-.05,.26),.20),.42); vec2 s=e-vec2(-.05,.44); float an=atan(s.x,-s.y),r=length(s*vec2(1.,.92)); float cal=r-.235*(.62+.42*pow(abs(cos(an*2.5)),2.2)); cal=max(cal,-s.y-.30); b=min(cal,cap2(vec3(s,0.),vec3(0.,.02,0.),vec3(.07,.27,0.),.040,.050)); } float c,d; { vec2 e=q*vec2(.94,1.06); float an=atan(e.x,e.y),r=length(e); c=r-.44*(1.+.035*cos(an*5.)-.10*exp(-an*an*9.)); vec2 s=q-vec2(0.,.36); float aa=atan(s.x,s.y),rr=length(s*vec2(1.,1.35)); d=rr-.27*(.18+.95*pow(abs(cos(aa*2.5)),5.)); d=min(d,cap2(vec3(s,0.),vec3(0.),vec3(.05,.19,0.),.026,.034)); } float k=Gt.x; float f=mix(a,c,k),l=mix(b,d,k); part=l<0.?1.:0.; return min(f,l)*Go.z; }
vec2 seed(int i){ float f=float(i); vec2 h=vec2(fract(f*.61803+.13),fract(f*.38197*2.3+.07)); float r=.50*sqrt((f+.5)/float(NP)),a=f*2.39996; return vec2(r*cos(a)*.95,r*sin(a)*1.22)+(h-.5)*.05; }
/** depth of piece i between lamp and wall, and how far it is from its place */
float depth(int i){ float f=float(i); return mix(-.42,-1.75,fract(f*.7549+.21)); }
vec3 off(int i){ float f=float(i),k=clamp(Gt.y*1.55-fract(f*.569)*.55,0.,1.),e=1.-k; e*=e; float g=clamp(Gt.z*1.5-fract(f*.317)*.5,0.,1.); vec3 o=vec3(sin(f*3.1)*1.3,1.1+fract(f*.83)*1.4,cos(f*1.7)*.5)*e*1.6; o.y-=g*g*3.2; o.x+=g*sin(f*5.)*.3; return o; }
int cell(vec2 w){ float b=1e3; int k=0; for(int i=0;i<NP;i++){ vec2 e=w-seed(i); float d=dot(e,e); if(d<b){ b=d; k=i; } } return k; }
float border(vec2 w,int k){ float b=1e3; vec2 a=seed(k); for(int i=0;i<NP;i++){ if(i==k) continue; vec2 s=seed(i),m=.5*(a+s),n=normalize(s-a); b=min(b,dot(m-w,n)); } return b; }
vec3 tint(float part,vec2 w,int i){ float h=fract(float(i)*.733); vec3 f=mix(vec3(.30,.07,.46),vec3(.95,.10,.05),Gt.x),l=mix(vec3(.20,.50,.16),vec3(.16,.50,.12),Gt.x); return mix(f,l,part)*(.70+.6*h); }
vec3 env(vec3 r){ return (r.z<-.2?vec3(.55,.48,.36):vec3(.22,.17,.12))*Li.x*.45; }
/** what arrives on a surface after passing the glass */
vec3 filt(vec3 p,vec3 L){ if(p.z>-.4) return vec3(1.); vec3 d=p-L; vec2 u=L.xy+d.xy*(ZW-L.z)/d.z; float part; float s=fruit(u,part); float e=.012+.006*(1.-Gt.y); if(s>e||Gt.y<.02) return vec3(1.); vec2 w=(u-Go.xy)/Go.z; int i=cell(w); vec3 o=off(i); if(p.z>depth(i)) return vec3(1.); float k=smoothstep(e,-e,s)*smoothstep(1.2,.05,length(o)); float ln=smoothstep(.030,.012,abs(s+.006))+.55*smoothstep(.014,.004,border(w,i)); return mix(vec3(1.),tint(part,w,i)*1.5*(1.-.75*clamp(ln,0.,1.)),k); }
vec4 scene(vec3 ro,vec3 rd){ vec3 L=La.xyz; float t=1e4; vec3 n=vec3(0.),c=vec3(0.),al=vec3(.5); float gl=.05,s; s=(ZW-ro.z)/rd.z; if(s>0.&&s<t){ t=s; n=vec3(0.,0.,1.); } s=-ro.y/rd.y; if(s>0.&&s<t){ t=s; n=vec3(0.,1.,0.); } s=(2.7-ro.y)/rd.y; if(s>0.&&s<t){ t=s; n=vec3(0.,-1.,0.); } s=((rd.x>0.?3.2:-3.2)-ro.x)/rd.x; if(s>0.&&s<t){ t=s; n=vec3(-sign(rd.x),0.,0.); } if(t>90.){ t=30.; } vec3 p=ro+rd*t;
  if(n.z>.5) al=paint(p.xy); else if(n.y>.5){ al=planks(p.xz); gl=.42; } else if(n.y<-.5) al=vec3(.74,.70,.62); else al=paint(p.zy);
  vec3 l=L-p; float dd=dot(l,l); l/=sqrt(dd); float nl=max(dot(n,l),0.),sh=you(p,L,La.w); vec3 f=filt(p,L); vec3 h=normalize(l-rd); float e=mix(12.,200.,gl*gl); c=(al*nl+gl*gl*(e+8.)*.014*pow(max(dot(n,h),0.),e)*nl)*WARMTH*Li.x*sh*f/(dd+.05)*1.05+al*WARMTH*.035*Li.x*(.6+.4*min(1.,2./(1.+dd))); float ao=min(min(p.y,2.7-p.y),min(p.z-ZW,3.2-abs(p.x))+0.); c*=mix(.55,1.,smoothstep(0.,.4,length(vec2(min(p.y,.4),min(p.z-ZW,.4)))));
  // the pieces themselves
  for(int i=0;i<NP;i++){ vec3 o=off(i); float z=depth(i)+o.z,u=(z-ro.z)/rd.z; if(u<.02||u>t) continue; vec3 q=ro+rd*u-vec3(o.xy,o.z); float tw=1.; vec3 d=vec3(q.xy,depth(i))-L; vec2 w=L.xy+d.xy*(ZW-L.z)/d.z; float part; float g=fruit(w,part); if(g>.0) continue; vec2 a=(w-Go.xy)/Go.z; if(cell(a)!=i) continue; float b=min(border(a,i),-g/Go.z); vec3 T=tint(part,a,i),N=normalize(vec3(sin(float(i)*2.1)*.22,cos(float(i)*1.3)*.22,1.))*sign(-rd.z); vec3 lv=L-(ro+rd*u); float D=dot(lv,lv); float edge=smoothstep(.022,.008,b); float F=.05+.95*pow(1.-abs(dot(N,rd)),5.); vec3 r=reflect(rd,N); c=c*mix(T*1.25,vec3(.02),edge*.85)+env(r)*F+T*WARMTH*Li.x*.10/(D+.2)+edge*WARMTH*Li.x*.22*T/(D+.3)+WARMTH*Li.x*pow(max(dot(r,normalize(lv)),0.),60.)*1.2; }
  lamp(ro,rd,vec3(L.x,2.7,L.z),c,t); { vec3 q=ro-L; float b=dot(q,rd),hh=sqrt(max(dot(q,q)-b*b,.0045)); c+=WARMTH*Li.x*Li.z*(atan((b+t)/hh)-atan(b/hh))/hh; } return vec4(c,t); }
`;

/** The walls lie down, the lamp goes up, and on an endless floor there is one single shadow. */
export const PLAIN = LIGHT + SHADE + WIRE + 'vec3 env(vec3);' + BULB + WALL + FURNITURE + /* glsl */ `
#define RM Rz
vec3 env(vec3 r){ return WARMTH*Li.x*.06; }
/** the lamp, Ls times its size */
void lampS(vec3 ro,vec3 rd,inout vec3 c,inout float t){ float u=t/Ls; lamp(La.xyz+(ro-La.xyz)/Ls,rd,La.xyz+vec3(0.,Hc,0.),c,u); t=min(t,u*Ls); }
vec2 props(vec3 p){ vec2 d=vec2(1e3,0.); float b=max(length(p.xz)-.5,p.y-.95); d=b<.1?vec2(table(p),1.):vec2(b,0.); for(int i=0;i<2;i++){ vec3 q=p-vec3(0.,0.,i==0?.86:-.82); b=max(length(q.xz)-.33,q.y-.95); if(b<.1){ if(i==0) q.xz=-q.xz; d=mi(d,vec2(chair(q),2.)); } else d.x=min(d.x,b); } return d; }
/** the four walls as doors hinged at the floor */
bool lid(vec3 ro,vec3 rd,int i,out float t,out vec2 q,out vec3 n){ float s=(i&1)==0?1.:-1.; bool z=i>1; vec3 o=z?vec3(ro.z,ro.y,ro.x):ro,d=z?vec3(rd.z,rd.y,rd.x):rd; o.x*=s; d.x*=s; o.x-=z?RM.z:RM.x; float a=Wa2[i]; vec3 N=vec3(-cos(a),sin(a),0.),U=vec3(sin(a),cos(a),0.); float k=dot(d,N); t=-dot(o,N)/k; vec3 p=o+d*t; q=vec2(p.z,dot(p,U)); n=N; n.x*=s; if(z) n=vec3(n.z,n.y,n.x); if(k>0.) n=-n; return t>.001&&abs(q.x)<(z?RM.x:RM.z)&&q.y>0.&&q.y<RM.y; }
float soft(vec3 p,vec3 l,float D,float w){ float s=1.,t=.02; for(int i=0;i<30;i++){ vec3 q=p+l*t; if(q.y>1.05) break; float h=props(q).x; s=min(s,.5+.5*h/max(w*t,.0012)); if(s<=0.) return 0.; t+=clamp(h,.012,1.5); if(t>D) break; } return s*s*(3.-2.*s); }
vec4 scene(vec3 ro,vec3 rd){ float t=rd.y<-1e-4?-ro.y/rd.y:1e5,id=0.; vec3 n=vec3(0.,1.,0.); vec2 q=vec2(0.); if(t<6000.) id=1.; for(int i=0;i<4;i++){ float s; vec2 k; vec3 m; if(lid(ro,rd,i,s,k,m)&&s<t+.004){ t=s; q=k; n=m; id=2.+float(i); } } { float s=.02; float near=max(length(ro.xz)-2.5,0.); if(near<60.) for(int i=0;i<70;i++){ vec3 p=ro+rd*s; vec2 h=props(p); if(h.x<.0006+.0006*s){ if(s<t){ t=s; id=10.+h.y; } break; } s+=h.x; if(s>min(t,80.)) break; } }
  if(Tp2>.5&&rd.y>0.){ float s=(RM.y-ro.y)/rd.y; if(s>0.&&s<t){ t=s; q=(ro+rd*s).xz; n=vec3(0.,-1.,0.); id=8.; } }
  vec3 sky=mix(vec3(.030,.018,.016),vec3(.006,.008,.020),smoothstep(0.,.35,rd.y)),c=sky; vec3 L=La.xyz; if(id>0.){ vec3 p=ro+rd*t; vec4 m; if(id<1.5){ float w=t/(540.*Cf)*uV.z; m=vec4(mix(planks(p.xz),vec3(.29,.145,.07),smoothstep(.01,.06,w)),.45); } else if(id>7.5&&id<9.) m=vec4(vec3(.74,.70,.62),0.); else if(id<9.) m=vec4(paint(q),.05); else { n=vec3(0.); for(int i=0;i<4;i++){ vec3 k=vec3(float(((i+3)>>1)&1),float((i>>1)&1),float(i&1))*2.-1.; n+=k*props(p+k*.0015).x; } n=normalize(n); m=id<11.5?vec4(.50,.27,.12,.6):vec4(.24,.11,.055,.5); }
    vec3 l=L-p; float dd=dot(l,l),d=sqrt(dd); l/=d; float nl=max(dot(n,l),0.),s=you(p,L,La.w); if(s>0.&&length(p.xz)<30.) s*=soft(p+n*.006,l,d,La.w/d); if(s>0.&&id<9.) for(int i=0;i<4;i++){ float u; vec2 k; vec3 mm; if(int(id)-2!=i&&lid(p+n*.01,l,i,u,k,mm)&&u<d) s=0.; } vec3 h=normalize(l-rd); float e=mix(12.,200.,m.a*m.a); c=(m.rgb*nl+m.a*m.a*(e+8.)*.012*pow(max(dot(n,h),0.),e)*nl)*WARMTH*Li.x*Lr.x/(dd+Lr.y)*s+m.rgb*(WARMTH*.022*Li.x+NIGHT*.018); c=mix(c,sky,1.-exp(-t/Fg)); } else t=400.;
  lampS(ro,rd,c,t); { vec3 k=ro-L; float b=dot(k,rd),h=sqrt(max(dot(k,k)-b*b,.004*Ls*Ls)); c+=WARMTH*Li.x*Li.z*Ls*(atan((b+t)/h)-atan(b/h))/h; } return vec4(c,t); }
`;

/** Two outlines in one body: lit from the front it wears a dress, lit from the side it wears trousers. */
export const TWOFOLD = LIGHT + SHADE + WIRE + 'vec3 env(vec3);' + BULB + WALL + /* glsl */ `
float bar(vec2 p,vec2 a,vec2 b,float r,float s){ vec2 q=p-a,d=b-a; float h=clamp(dot(q,d)/dot(d,d),0.,1.); return length(q-d*h)-mix(r,s,h); }
float dress(vec2 p){ p.x=abs(p.x); float d=length(p-vec2(0.,.505))-.098; d=min(d,smin(bar(p,vec2(.0,.33),vec2(0.,.10),.085,.070),max(max(p.x-.095-.42*(.13-p.y)*.62,p.y-.13),-.19-p.y),.05)); d=min(d,bar(p,vec2(.105,.335),vec2(.245,.05),.036,.030)); return min(d,bar(p,vec2(.060,-.15),vec2(.060,-.555),.043,.036)); }
float suit(vec2 p){ p.x=abs(p.x); float d=length(p-vec2(0.,.505))-.098; d=min(d,max(abs(p.x)-.140,abs(p.y-.19)-.205)); d=min(d,bar(p,vec2(.165,.345),vec2(.190,.03),.042,.036)); return min(d,bar(p,vec2(.073,.0),vec2(.073,-.545),.062,.056)); }
float body(vec3 p){ vec3 q=p-vec3(Tp.x,Tp.y,Tp.z); q.xz*=rot(Tw.x); q/=Tw.y; float b=length(q)-.75; if(b>.1) return b*Tw.y; return smax(dress(vec2(q.x,q.y)),suit(vec2(q.z,q.y)),.012)*Tw.y*.85; }
vec2 map(vec3 p){ vec2 d=vec2(body(p),1.); vec3 q=p-vec3(Tp.x,Tp.y-.62*Tw.y,Tp.z); d=mi(d,vec2(cyl(q+vec3(0.,.03,0.),.30,.022,.008),2.)); d=mi(d,vec2(cyl(q+vec3(0.,.075,0.),.22,.03,.006),3.)); d=mi(d,vec2(bx(q+vec3(0.,.14+.45,0.),vec3(.42,.45,.34),.01),4.)); return d; }
vec3 env(vec3 r){ return (r.y<-.2?vec3(.25,.14,.07):vec3(.50,.43,.32))*Li.x*.32; }
float soft(vec3 p,vec3 l,float R){ vec3 d=l-p; float D=length(d),s=1.,t=.015,w=R/D; d/=D; for(int i=0;i<44;i++){ float h=map(p+d*t).x; s=min(s,.5+.5*h/max(w*t,.0009)); if(s<=0.) return 0.; t+=clamp(h,.008,.35); if(t>D-.13) break; } return s*s*(3.-2.*s); }
vec4 scene(vec3 ro,vec3 rd){ vec3 inv=1./rd,R=vec3(2.6,1.35,2.2),k=(sign(rd)*R-(ro-vec3(0.,1.35,0.)))*inv; float W=min(k.x,min(k.y,k.z)),t=.02,id=0.; for(int i=0;i<90;i++){ vec2 h=map(ro+rd*t); if(h.x<.0005+.0005*t){ id=h.y; break; } t+=h.x; if(t>W) break; } vec3 n,al; float gl=.05; if(id<.5) t=W; vec3 p=ro+rd*t; if(id>.5){ n=vec3(0.); for(int i=0;i<4;i++){ vec3 e=vec3(float(((i+3)>>1)&1),float((i>>1)&1),float(i&1))*2.-1.; n+=e*map(p+e*.0012).x; } n=normalize(n); al=id<1.5?grain(p.yx*vec2(1.6,1.2)+7.,vec3(.50,.30,.15),vec3(.74,.50,.28)):id<2.5?vec3(.62,.44,.20):id<3.5?vec3(.05,.045,.04):grain(p.xy,vec3(.13,.06,.035),vec3(.24,.115,.06)); gl=id<1.5?.42:id<3.5?.75:.4; } else { n=W==k.x?vec3(-sign(rd.x),0.,0.):W==k.y?vec3(0.,-sign(rd.y),0.):vec3(0.,0.,-sign(rd.z)); if(n.y>.5){ al=planks(p.xz); gl=.42; } else al=n.y<-.5?vec3(.74,.70,.62):paint(vec2(p.x+p.z,p.y)); }
  vec3 c=al*WARMTH*.040*Li.x*clamp(.35+.65*map(p+n*.1).x/.1,0.,1.),L=La.xyz,l=L-p; float dd=dot(l,l); l/=sqrt(dd); float nl=max(dot(n,l),0.); if(nl>0.){ float s=you(p,L,La.w); if(s>0.) s*=soft(p+n*.004,L,La.w); vec3 h=normalize(l-rd); float e=mix(12.,220.,gl*gl); c+=(al*nl+gl*gl*(e+8.)*.014*pow(max(dot(n,h),0.),e)*nl)*WARMTH*Li.x*s*1.25/(dd*.75+.25); } c*=mix(.6,1.,smoothstep(0.,.5,min(min(R.x-abs(p.x),R.z-abs(p.z))+.5*step(.5,id),min(p.y,2.7-p.y)+.5*step(.5,id))+.12));
  lamp(ro,rd,vec3(L.x,2.7,L.z),c,t); { vec3 q=ro-L; float b=dot(q,rd),h=sqrt(max(dot(q,q)-b*b,.0045)); c+=WARMTH*Li.x*Li.z*(atan((b+t)/h)-atan(b/h))/h; } return vec4(c,t); }
`;
