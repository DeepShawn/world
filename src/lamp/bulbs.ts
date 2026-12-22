// A sky full of lamps, each with somebody in it.
import { BULB, LIGHT, SHADE, WIRE } from './glsl';
/** Bo: how bright each of twelve kinds still is; Rg: six lamps with places of their own (xyz, brightness); FM: the one who lives in all the others; Gm: seconds, brightness of far lamps, room around the near lamp, dawn of the lamp itself */
export const BULBS = LIGHT + SHADE + WIRE + 'vec3 env(vec3 r){ return vec3(.018,.017,.022)+WARMTH*.035*Gm.y*(.5+.5*n3(r*6.)); }' + BULB + /* glsl */ `
const float GC=1.55;
/** a lamp some way off, drawn flat: q across and up from its middle, metres; b: 1 burning … 0 out; px: size of a pixel there */
vec4 mini(vec2 q,float b,float px,float seed,vec3 cL,float z){ vec3 c=vec3(0.); float a=0.; float r=length(q); vec2 n=vec2(max(abs(q.x)-.034-.018*smoothstep(.19,.10,q.y),0.),q.y-clamp(q.y,.0,.165)); float g=min(r-.125,length(n)-.004); float e=px*1.3; vec3 w=hot(mix(.22,1.,b))*b;
  float cord=smoothstep(.0036+e,.0036-e*.4,abs(q.x))*step(.25,q.y)*min(1.,.0072/px); c+=vec3(.020,.015,.012)*cord; a=max(a,cord*.8);
  float br=max(abs(q.x)-.036,abs(q.y-.176)-.012),so=max(abs(q.x)-.040+.012*smoothstep(.20,.25,q.y),abs(q.y-.216)-.030); float kb=smoothstep(e,-e,br),ks=smoothstep(e,-e,so); c=mix(c,vec3(.030,.026,.024)+w*.10*smoothstep(.25,.18,q.y),ks); c=mix(c,vec3(.10,.065,.026)*(.6+5.*b)*(.6+.4*cos(q.x*60.)),kb); a=max(a,max(ks,kb));
  float in_=smoothstep(e,-e,g),rim=in_*smoothstep(-.030,-.002,g); c+=(vec3(.050,.052,.064)+w*.20)*rim*(.45+.55*smoothstep(-.1,.12,q.y)); a=max(a,in_*.16+rim*.25);
  vec2 k=vec2(q.x,q.y+.012)/.206+.5; if(k.x>0.&&k.x<1.&&k.y>0.&&k.y<1.){ vec4 f=textureLod(FM,k,log2(max(px/.206*float(textureSize(FM,0).y),1.))); c=mix(c,vec3(.018,.016,.016),(f.r+.4*f.g)*in_*(1.-b)*.8); c+=(w*2.4+hot(.42)*max(0.,b-b*b)*2.)*(f.r+f.g*.35)*in_*min(1.,.05/(z*.012+.012)); }
  // light of the near lamp on the glass
  { vec2 h=q-vec2(-.045,.045)*1.; c+=WARMTH*Li.x*Gm.z*.55*exp(-dot(h,h)*9000./(1.+z*z*.0))*in_; }
  return vec4(c,a); }
/** one of two scattered lattices of lamps; they stand askew to each other so that no empty planes show */
void field(vec3 ro,vec3 rd,vec3 X,vec3 Y,mat3 M,float sd,int N,float lampT,inout vec3 c,inout float T,inout float nt,inout bool done){ vec3 O=M*ro,D=M*rd,p=O/GC,i=floor(p),s=sign(D),dt=abs(1./max(abs(D),vec3(1e-4))),tm=(s*(i-p)+s*.5+.5)*dt;
  for(int n=0;n<N;n++){ vec3 h=vec3(h3(i+sd),h3(i+vec3(7.,3.,11.)+sd),h3(i+vec3(13.,17.,5.)+sd)); vec3 C=((i+.5+(h-.5)*vec3(.44,.44,.44))*GC)*M; float tc=dot(C-ro,rd); float skip=min(length(C-La.xyz),length(C-ro)*1.4); for(int k=0;k<6;k++) skip=min(skip,length(C-Rg[k].xyz)); if(tc>.05&&skip>.52&&h3(i+vec3(2.,9.,4.)+sd)<.62){ vec3 q=ro+rd*tc-C; vec2 w=vec2(dot(q,X),dot(q,Y)); float m=dot(w,w); int kind=int(h3(i+vec3(5.,1.,8.)+sd)*12.); float b=Bo[kind].x*Gm.y*(.55+.6*h.x); float px=tc/(540.*Cf)*uV.z,fade=exp(-tc*.085);
      if(!done&&tc>lampT){ done=true; float tl=60.; vec3 cc=vec3(0.); lamp(ro,rd,La.xyz+vec3(0.,1.6,0.),cc,tl); c+=T*cc; if(tl<59.){ T=0.; nt=tl; } }
      if(m<.30*.30||w.y>0.&&abs(w.x)<.02){ vec4 f=mini(w,b,px,h.y,C-La.xyz,tc); c+=T*f.rgb*fade; T*=1.-f.a*fade; }
      float g=max(0.,1.-m/(.62*.62)); c+=T*hot(mix(.3,.92,b))*b*(.0011/(m+.0030+px*px*2.))*g*g*fade; }
    if(tm.x<tm.y&&tm.x<tm.z){ i.x+=s.x; tm.x+=dt.x; } else if(tm.y<tm.z){ i.y+=s.y; tm.y+=dt.y; } else { i.z+=s.z; tm.z+=dt.z; } if(T<.03) break; } }
vec4 scene(vec3 ro,vec3 rd){ vec3 c=vec3(.0045,.005,.010)+vec3(.006,.004,.004)*(.5-.5*rd.y); float T=1.,nt=60.,lampT=length(ro-La.xyz); vec3 X=normalize(cross(rd,vec3(0.,1.,0.))),Y=normalize(vec3(0.,1.,0.)-rd*rd.y); bool done=false; const mat3 A=mat3(.8829,.1987,-.4255,-.2509,.9654,-.0697,.3969,.1683,.9022),B=mat3(.5403,-.3817,.7499,.1736,.9205,.3436,-.8214,-.0554,.5637);
  field(ro,rd,X,Y,A,0.,30,lampT,c,T,nt,done); field(ro,rd,X,Y,B,71.,26,lampT,c,T,nt,done);
  if(!done){ float tl=60.; vec3 cc=vec3(0.); lamp(ro,rd,La.xyz+vec3(0.,1.6,0.),cc,tl); c+=T*cc; if(tl<59.) nt=tl; }
  for(int k=0;k<6;k++){ if(Rg[k].w<-.5) continue; vec3 C=Rg[k].xyz; float tc=dot(C-ro,rd); if(tc<.05) continue; vec3 q=ro+rd*tc-C; vec2 w=vec2(dot(q,X),dot(q,Y)); float m=dot(w,w),px=tc/(540.*Cf)*uV.z; if(m<.09||w.y>0.&&abs(w.x)<.02){ vec4 f=mini(w,Rg[k].w,px,float(k),C-La.xyz,tc); c=c*(1.-f.a*.9)+f.rgb; if(f.a>.5) nt=min(nt,tc); } float g=max(0.,1.-m/(.8*.8)); c+=hot(mix(.3,1.,Rg[k].w))*Rg[k].w*(.0020/(m+.004))*g*g; }
  { vec3 k=ro-La.xyz; float b=dot(k,rd),h=sqrt(max(dot(k,k)-b*b,.0045)); c+=hot(Li.y)*Li.x*Li.z*(atan((b+30.)/h)-atan(b/h))/h; } return vec4(c,nt); }
`;
