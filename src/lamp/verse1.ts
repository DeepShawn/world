// First verse, five spaces: a flat one of light and a solid one of dark; a home bent into a wheel; a floor that runs like the sea; a corridor without end; one room above the other.
import { BULB, LIGHT, SHADE, SOLID, WIRE } from './glsl';
import { FURNITURE, ROOM } from './room';

const PLANKS = /* glsl */ `
vec3 grain(vec2 p,vec3 a,vec3 b){ float g=fb2(vec2(p.x*2.6+fb2(p*vec2(1.,6.))*1.3,p.y*34.)); return mix(a,b,g)*(.88+.24*n2(vec2(p.x*7.,p.y*190.))); }
vec3 planks(vec2 p){ float i=floor(p.x/.13),o=h2(vec2(i,1.)),j=floor((p.y+o*1.7)/1.45); vec3 c=grain(vec2(p.y+o*9.+j*3.,p.x),vec3(.20,.095,.045),vec3(.40,.21,.10))*(.72+.5*h2(vec2(i,j))); return c*(.25+.75*smoothstep(.5,.485,max(abs(fract(p.x/.13)-.5),abs(fract((p.y+o*1.7)/1.45)-.5)))); }
vec3 paint(float y){ vec3 c=mix(vec3(.66,.60,.48),vec3(.19,.30,.25),step(y,.93)); if(abs(y-.935)<.011) c=vec3(.40,.17,.10); if(y<.11) c=vec3(.16,.08,.045); return c; }
`;
/** Point, line, sheet, body: the drawn one has no thickness, the dark one has nothing else. */
export const SHEET = LIGHT + SHADE + WIRE + 'vec3 env(vec3 r){ return vec3(0.); }' + BULB + SOLID + PLANKS + /* glsl */ `
vec4 scene(vec3 ro,vec3 rd){ float G=rd.y<-1e-4?-ro.y/rd.y:1e4,t=min(G,40.); vec3 c=vec3(0.),W=hot(Pe.x)*Li.x; float b=solidAt(ro,rd,t); if(b>0.) t=b; vec3 p=ro+rd*t,n=vec3(0.,1.,0.);
  if(b>0.||G<40.){ if(b>0.) n=solidN(p); vec3 al=b>0.?vec3(.022,.019,.018):planks(p.xz)*.55; float gl=b>0.?.46:.55,sh=1.; if(b<0.) sh=you(p,vec3(Fp.x,.95,Fp.z),.16);
    for(int i=0;i<4;i++){ vec3 L=vec3(Fp.x,.2+.42*float(i),Fp.z),l=L-p; float dd=dot(l,l); l/=sqrt(dd); float nl=max(dot(n,l),0.); vec3 h=normalize(l-rd); float e=mix(10.,150.,gl*gl); c+=(al*nl+gl*gl*(e+8.)*.010*pow(max(dot(n,h),0.),e)*nl)*W*sh*.30/(dd+.25); }
    if(b>0.) c+=W*.05*pow(1.-max(dot(-rd,n),0.),3.)*(.3+.7*step(p.x,Yc.x+.2))+NIGHT*.05*pow(1.-max(dot(-rd,n),0.),2.);
    else { vec3 r=vec3(rd.x,-rd.y,rd.z); float T; vec4 f=person(p,r,T); float F=.05+.5*pow(1.-max(-rd.y,0.),4.); if(solidAt(p+vec3(0.,.002,0.),r,min(T,8.))<0.) c+=hot(Pe.x)*Pe.y*(f.r+.4*f.g)*F*1.4; c*=exp(-t*.06); } }
  float T; vec4 f=person(ro,rd,T); if(T<t){ c+=hot(Pe.x)*(Pe.y*(f.r+f.g*.38)+Pe.w*f.b); if(f.r+f.g>.2) t=T; }
  { vec3 nn=cross(Fx,Fy),v=normalize(Fp.xyz-ro); float e=1.-abs(dot(nn,v)); vec2 k=thread(ro,rd,Fp.xyz-Fy*Fp.w*.34*Rg.x,Fp.xyz+Fy*Fp.w*.34*Rg.x,.004); if(k.y<t+.05) c+=hot(Pe.x)*Pe.y*k.x*smoothstep(.93,.995,e)*Rg.y; }
  return vec4(c,t); }
`;
/** A home bent into a wheel: floor all the way round, the lamp at the hub, one shadow walking the rim. */
export const WHEEL = LIGHT + SHADE + WIRE + 'vec3 env(vec3);' + BULB + FURNITURE + PLANKS + /* glsl */ `
const float RR=3.;
vec3 wrap(vec3 p){ return vec3(p.x,RR-length(p.yz),atan(p.z,-p.y)*RR); }
vec2 map(vec3 p){ vec3 q=wrap(p); if(q.y<-.03) return vec2(max(-q.y,.02),0.); float S=TAU*RR/6.,i=floor(q.z/S+.5); q.z-=i*S; i=mod(i,3.); q.xz=vec2(q.z,-q.x-.1); if(i<.5){ float b=max(length(q.xz)-.5,q.y-1.); if(b>.1) return vec2(b,0.); vec2 d=vec2(table(q),1.); vec3 m=q-vec3(.2,.7875,.1); return mi(d,mug(m)); } if(i<1.5){ q.xz*=rot(2.2); float b=max(length(q.xz)-.34,q.y-1.); return b>.1?vec2(b,0.):vec2(chair(q),2.); } float b=length(q-vec3(0.,.72,0.))-.88; return b>.1?vec2(b,0.):plant(q,1.); }
vec3 env(vec3 r){ return vec3(.30,.26,.18)*Li.x*.35; }
float soft(vec3 p,vec3 l,float R){ vec3 d=l-p; float D=length(d),s=1.,t=.02,w=R/D; d/=D; for(int i=0;i<36;i++){ float h=map(p+d*t).x*.8; s=min(s,.5+.5*h/max(w*t,.001)); if(s<=0.) break; t+=clamp(h,.01,.3); if(t>D-.2) break; } s=max(s,0.); return s*s*(3.-2.*s); }
vec4 scene(vec3 ro,vec3 rd){ float a=dot(rd.yz,rd.yz),b=dot(ro.yz,rd.yz),h=b*b-a*(dot(ro.yz,ro.yz)-RR*RR),t=1e4,id=0.; vec3 n=vec3(0.),c=vec3(0.); if(h>0.){ float s=(-b+sqrt(h))/a; if(s>0.){ vec3 q=ro+rd*s; if(q.x>-2.3&&q.x<2.3){ t=s; n=vec3(0.,-q.yz/RR); id=100.; } } } if(rd.x>0.){ float s=(2.3-ro.x)/rd.x; if(s>0.&&s<t){ vec3 q=ro+rd*s; if(length(q.yz)<RR){ t=s; n=vec3(-1.,0.,0.); id=101.; } } }
  float s=max(0.,(-2.4-ro.x)/max(rd.x,1e-3)); if(ro.x>-2.4) s=0.; for(int i=0;i<70;i++){ vec2 m=map(ro+rd*s); if(m.x<.001+.0005*s){ if(s<t){ t=s; id=m.y; } break; } s+=m.x*.8; if(s>t) break; }
  if(id>0.){ vec3 p=ro+rd*t,q=wrap(p); vec4 m; float r=length(p.yz); if(id>100.5){ float y=RR-r; m=vec4(paint(y)*(.94+.1*fb2(p.yz*3.)),y<.93?.3:.05); float k=atan(p.z,-p.y)/TAU*12.; m.rgb=mix(m.rgb,vec3(.36,.16,.09),smoothstep(.02,.008,abs(fract(k)-.5)*r*.52)*step(1.72,y)*step(y,1.9)); m.rgb=mix(m.rgb,vec3(.40,.17,.10),smoothstep(.008,.004,abs(y-1.98))); } else if(id>99.) m=vec4(planks(vec2(q.x,q.z)),.45); else { n=vec3(0.); for(int i=0;i<4;i++){ vec3 k=vec3(float(((i+3)>>1)&1),float((i>>1)&1),float(i&1))*2.-1.; n+=k*map(p+k*.0015).x; } n=normalize(n); m=id<1.5?vec4(.50,.27,.12,.6):id<2.5?vec4(.24,.11,.055,.5):id<3.5?vec4(.80,.75,.66,.7):id<4.5?vec4(.05,.02,.01,.8):id<6.5?vec4(.10,.25,.10,.35):vec4(.52,.24,.13,.1); }
    float ao=1.; for(int i=1;i<4;i++){ float w=.06*float(i*i); ao-=(w-min(map(p+n*w).x,w))/w*.22; } ao*=.55+.45*smoothstep(0.,.5,min(id>100.5?RR-r:2.3-p.x,9.)); vec3 l=La.xyz-p; float dd=dot(l,l); l/=sqrt(dd); float nl=dot(n,l),sh=0.; if(nl>0.){ sh=you(p,La.xyz,La.w); if(sh>0.) sh*=soft(p+n*.004,La.xyz,La.w); } vec3 hh=normalize(l-rd); float e=mix(12.,200.,m.a*m.a),I=Li.x*2.3; c=(m.rgb*max(nl,0.)+m.a*m.a*(e+8.)*.016*pow(max(dot(n,hh),0.),e)*max(nl,0.))*WARMTH*I*sh/(dd*.55+1.)+m.rgb*(WARMTH*.032*Li.x+NIGHT*.08)*ao; }
  else { c=NIGHT*.02; t=30.; }
  lamp(ro,rd,Hg,c,t); { vec3 q=ro-La.xyz; float bb=dot(q,rd),hh=sqrt(max(dot(q,q)-bb*bb,.0045)); c+=WARMTH*Li.x*Li.z*(atan((bb+t)/hh)-atan(bb/hh))/hh; } return vec4(c,t); }
`;
/** The floor of the room as a sea, an empty chair riding it, and a shadow on the chair. */
export const SEA = LIGHT + SHADE + WIRE + 'vec3 env(vec3);' + BULB + FURNITURE + PLANKS + /* glsl */ `
float hz(vec2 p){ return Wv.x*sin(p.y*Wv.y)+.35*sin(p.x*.32+p.y*.11)*smoothstep(1.,9.,abs(p.x))+.5*sin(p.x*.17+1.)*sin(p.y*.23)*smoothstep(3.,16.,abs(p.x)); }
float gap(vec3 p){ return (p.y-hz(p.xz))*.52; }
float seat(vec3 p){ vec3 q=p-Sp.xyz; if(length(q-vec3(0.,.45,0.))>.95) return length(q-vec3(0.,.45,0.))-.8; q.yz*=rot(-Sp.w); return chair(q); }
vec3 env(vec3 r){ return mix(vec3(.12,.06,.03),NIGHT*.15,smoothstep(-.1,.3,r.y))*Li.x; }
float soft(vec3 p,vec3 l,float R){ vec3 d=l-p; float D=length(d),s=1.,t=.03,w=R/D; d/=D; for(int i=0;i<56;i++){ vec3 q=p+d*t; float h=min(gap(q)*1.4,seat(q)); s=min(s,.5+.5*h/max(w*t,.002)); if(s<=0.) return 0.; t+=clamp(h,.012,.9); if(t>D-.15) break; } return s*s*(3.-2.*s); }
vec4 scene(vec3 ro,vec3 rd){ float t=.02,id=0.; for(int i=0;i<130;i++){ vec3 p=ro+rd*t; float g=gap(p),s=seat(p),d=min(g,s); if(d<.0008*t+.0006){ id=s<g?2.:1.; break; } t+=d; if(t>70.) break; } if(id<.5&&t<60.) id=1.; vec3 c,wm=WARMTH,sky=mix(vec3(.020,.026,.050),NIGHT*.035,smoothstep(0.,.5,rd.y)); { float b=dot(La.xyz-ro,rd); }
  if(id>0.){ vec3 p=ro+rd*t,n; vec4 m; if(id<1.5){ float e=.004+.001*t; n=normalize(vec3(hz(p.xz-vec2(e,0.))-hz(p.xz+vec2(e,0.)),2.*e,hz(p.xz-vec2(0.,e))-hz(p.xz+vec2(0.,e)))); m=vec4(planks(p.xz*vec2(.62,.62)),.6); } else { n=vec3(0.); for(int i=0;i<4;i++){ vec3 k=vec3(float(((i+3)>>1)&1),float((i>>1)&1),float(i&1))*2.-1.; n+=k*seat(p+k*.0015); } n=normalize(n); m=vec4(.26,.12,.06,.6); }
    vec3 l=La.xyz-p; float dd=dot(l,l); l/=sqrt(dd); float nl=dot(n,l),sh=0.; if(nl>0.){ sh=you(p,La.xyz,La.w); if(sh>0.) sh*=soft(p+n*.006,La.xyz,La.w); } vec3 h=normalize(l-rd); float e=mix(12.,200.,m.a*m.a); c=(m.rgb*max(nl,0.)+m.a*m.a*(e+8.)*.014*pow(max(dot(n,h),0.),e)*max(nl,0.))*wm*Li.x*5.5/(1.+dd*.10)*sh+m.rgb*(wm*.030*Li.x/(1.+dd*.02)+NIGHT*.10*(.6+.4*n.y)); c=mix(c,sky,1.-exp(-t*.022)); } else { c=sky; t=70.; }
  lamp(ro,rd,La.xyz+vec3(0.,9.,0.),c,t); { vec3 q=ro-La.xyz; float b=dot(q,rd),h=sqrt(max(dot(q,q)-b*b,.0045)); c+=wm*Li.x*Li.z*(atan((b+t)/h)-atan(b/h))/h; } return vec4(c,t); }
`;
/** A corridor of the same house that has no end but one: the shadow. */
export const HALL = LIGHT + SHADE + PLANKS + /* glsl */ `
const float HP=3.2;
vec4 panel(vec2 q,float s){ float d=max(abs(q.x)-.42,abs(q.y-1.02)-1.02); if(d>.07) return vec4(paint(q.y),.1); if(d>0.) return vec4(.50,.42,.32,.3); vec2 a=vec2(abs(q.x)-.27,abs(abs(q.y-1.05)-.46)-.34); float e=max(a.x,a.y); vec3 c=vec3(.42,.35,.27)*(e<0.?.8:1.)*(1.-.5*smoothstep(.02,.0,abs(e))); if(length(q-vec2(.35*s,1.))<.028) c=vec3(.75,.55,.25); return vec4(c,.3); }
vec4 scene(vec3 ro,vec3 rd){ vec3 k=vec3((sign(rd.x)*1.05-ro.x)/rd.x,(rd.y>0.?2.6-ro.y:-ro.y)/rd.y,(Ed.x-ro.z)/rd.z); if(k.z<0.) k.z=1e4; float t=min(k.x,min(k.y,k.z)); vec3 p=ro+rd*t,n,c=vec3(0.); vec4 m; float hz=mod(p.z,HP)-HP*.5,i=floor(p.z/HP); if(t==k.z){ n=vec3(0.,0.,-1.); m=panel(vec2(p.x,p.y),1.); } else if(t==k.x){ n=vec3(-sign(rd.x),0.,0.); m=panel(vec2(hz*sign(rd.x),p.y),1.); } else { n=vec3(0.,-sign(rd.y),0.); m=rd.y>0.?vec4(.70,.66,.58,0.):vec4(planks(p.xz),.55); if(rd.y<0.&&abs(p.x)<.52){ float b=abs(abs(p.x)-.46); m=vec4(mix(vec3(.26,.06,.045),vec3(.50,.36,.18),smoothstep(.02,.012,b))*(.7+.4*n2(p.xz*vec2(300.,300.))),0.); } }
  for(int j=-2;j<=2;j++){ float z=(i+float(j)+.5)*HP; if(z>Ed.x-.6) continue; vec3 L=vec3(Ed.y*sin(z*1.7+Ed.z),2.02,z),l=L-p; float dd=dot(l,l); l/=sqrt(dd); float nl=max(dot(n,l),0.); vec3 h=normalize(l-rd); float e=mix(12.,160.,m.a*m.a),s=z>Ed.x-HP*1.6?you(p,L,.05):1.; c+=(m.rgb*nl+m.a*m.a*(e+8.)*.014*pow(max(dot(n,h),0.),e)*nl)*WARMTH*Li.x*s/(dd+.25); } c+=m.rgb*WARMTH*.05*Li.x; 
  float g=0.; for(int j=0;j<26;j++){ float z=(floor(ro.z/HP)+float(j)+.5)*HP; if(z>min(Ed.x-.6,ro.z+80.)) break; vec3 q=vec3(Ed.y*sin(z*1.7+Ed.z),2.02,z)-ro; float b=dot(q,rd); if(b<.1||b>t+.12) continue; float d=sqrt(max(dot(q,q)-b*b,0.)),px=b/(540.*Cf)*uV.z; c=mix(c,vec3(.03),smoothstep(.030+px,.030,length(vec2(dot(ro+rd*b-vec3(q.x+ro.x,0.,0.),vec3(1.,0.,0.)),max(0.,2.16-(ro+rd*b).y))))*step(d,2.)*.0); c+=hot(1.)*Li.x*smoothstep(.055+px,.05-px*.3,d)*3.2; g+=.0035/(d*d+.004)+.004/(d+.03); } c+=WARMTH*Li.x*g*.35; c=mix(vec3(.16,.09,.045)*Li.x,c,exp(-t*.012)); return vec4(c,t); }
`;
/** The same room on every floor of a tower that has been cut open; the camera falls past them. */
export const TOWER = ROOM.replace('vec4 scene(vec3 ro,vec3 rd){', 'vec4 inside(vec3 ro,vec3 rd){') + /* glsl */ `
vec4 scene(vec3 ro,vec3 rd){ float t=(RM.z-ro.z)/rd.z; vec3 p=ro+rd*t; float F=3.02,i=floor(p.y/F),y=p.y-i*F,edge=abs(p.x); if(t>0.&&ro.z>RM.z&&edge<RM.x&&y<RM.y){ Yk=abs(i-Fl)<.5?1.:0.; vec4 c=inside(vec3(p.x,y,RM.z-.001),rd); c.a+=t; return c; }
  if(t>0.&&edge<RM.x+.16){ vec3 c=vec3(.20,.17,.15)*(.7+.3*n2(p.xy*vec2(30.,60.))); float L=(edge>RM.x?.35:.55); return vec4(c*(NIGHT*.16+WARMTH*.16*L*Li.x),t); }
  float s=abs(ro.x+rd.x*t); vec3 c=town(vec3(rd.z,rd.y,rd.x),vec3(0.))*.8; float a=9.-0.*s; return vec4(c,60.); }
`;
