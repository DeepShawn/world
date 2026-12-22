import * as THREE from 'three';

export const BONES = 18;

/** Shared vertex transform: skeleton, hair and skirt solver. All motion is a function of uniforms. */
export const DEFORM = /* glsl */ `
in vec3 position; in vec3 normal; in vec2 uv; in vec4 aCol; in vec4 aBack; in vec4 aMisc; in vec4 aBone; in vec4 aDyn;
uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
uniform mat4 uBones[${BONES}]; uniform mat4 uHair[5]; uniform mat4 uSkirt[5];
uniform vec4 uWind;    // xyz direction * strength, w = time
uniform vec4 uFlow;    // x skirt flare, y skirt lift, z strand turbulence, w swing
uniform vec4 uStep;    // xy left/right knee push, z kneel, w skirt twist
vec3 chain(mat4 m[5], float s, vec3 p, float w){ float k=clamp(s,0.,1.)*4.; int i=int(min(floor(k),3.)); float f=k-float(i); return mix((m[i]*vec4(p,w)).xyz,(m[i+1]*vec4(p,w)).xyz,f); }
void deform(out vec3 P, out vec3 N){
  int kind=int(aBone.w+.5); vec3 p=position; float s=aDyn.x, ph=aDyn.y*6.2832, t=uWind.w;
  if(kind==1){
    P=chain(uHair,s,p,1.); N=chain(uHair,s,normal,0.);
    float a=s*s*aDyn.z;
    vec3 side=normalize(cross(vec3(0.,1.,0.),uWind.xyz+vec3(.001,0.,.002)));
    P+=uWind.xyz*a*(.72+.28*sin(t*1.9+ph-s*3.2));
    P+=(side*sin(t*1.3+ph*1.7-s*4.6)*.55+vec3(0.,1.,0.)*sin(t*1.7+ph-s*5.4)*.22+vec3(0.,0.,1.)*cos(t*1.1+ph*2.3-s*3.7)*.3)*uFlow.z*a;
  } else if(kind==2){
    float s2=s*s; vec3 c=vec3(0.,0.,-.05);
    float r=1.+uFlow.x*s2; p.xz=(p.xz-c.xz)*r+c.xz; p.y+=uFlow.y*s2*2.4;
    // kneeling: the cloth pools outward and settles on the ground
    float k=uStep.z; if(k>0.){ float yy=mix(p.y,.12+(p.y-1.7)*.42+.10*sin(ph+p.x*3.),k*smoothstep(0.,.35,s)); p.xz*=mix(1.,1.32,k*s); p.y=yy; }
    float front=smoothstep(.2,1.6,p.z), l=exp(-pow((p.x-.75)/.95,2.)), q=exp(-pow((p.x+.75)/.95,2.));
    p.z+=(l*uStep.x+q*uStep.y)*front*sin(clamp(s*1.25,0.,1.)*2.6)*1.1;
    P=chain(uSkirt,s,p,1.); N=chain(uSkirt,s,normal,0.);
    float a=s2*aDyn.z, an=atan(p.x,p.z);
    P+=uWind.xyz*a*(.36+.16*sin(t*1.5+an*2.+s*2.));
    vec3 o=normalize(vec3(p.x,0.,p.z)+1e-4);
    P+=mat3(uSkirt[4])*o*(sin(an*5.+t*2.1-s*3.)*.09+sin(an*3.-t*1.4+1.7)*.07)*a*uFlow.z;
    P+=vec3(sin(t*2.2+ph),0.,cos(t*1.8+ph))*aDyn.w*uFlow.w*.16;
  } else {
    int a=int(aBone.x+.5), b=int(aBone.y+.5); mat4 m=uBones[a]*aBone.z+uBones[b]*(1.-aBone.z);
    P=(m*vec4(p,1.)).xyz; N=mat3(m)*normal;
    P+=vec3(sin(t*2.3+ph),0.,cos(t*1.7+ph))*aDyn.w*uFlow.w*.16+uWind.xyz*aDyn.w*.12;
  }
  N=normalize(N);
}`;

const VERT = /* glsl */ `precision highp float; precision highp int;
${DEFORM}
out vec3 vP; out vec3 vN; out vec2 vUv; out vec4 vCol; out vec4 vBack; out vec3 vMisc; out vec3 vRest; out float vS;
void main(){ vec3 P,N; deform(P,N); vP=P; vN=N; vUv=uv; vCol=aCol/255.; vCol.w=aCol.w; vBack=aBack/255.; vBack.w=aBack.w; vMisc=aMisc.xyz; vRest=position; vS=aDyn.x;
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.); }`;

const INK_VERT = /* glsl */ `precision highp float; precision highp int;
${DEFORM}
uniform vec2 uRes; uniform vec4 uInk; // x width in units, y min px, z max px, w depth push
out vec3 vC; out vec3 vRest; out float vP1;
void main(){ vec3 P,N; deform(P,N);
  vec4 v=viewMatrix*vec4(P,1.); vec3 n=mat3(viewMatrix)*N; float push=uInk.w*(.6+.4*aMisc.x);
  vec4 c=projectionMatrix*vec4(v.xy,v.z-push,1.); vec4 c0=projectionMatrix*v;
  float asp=uRes.x/uRes.y, ppu=projectionMatrix[1][1]*.5*uRes.y/max(c0.w,.01);
  float px=clamp(uInk.x*ppu,uInk.y*uRes.y/1080.,uInk.z*uRes.y/1080.)*aMisc.x;
  vec2 d=n.xy; d/=max(length(d),1e-4);
  c.xy=c0.xy/c0.w*c.w; c.xy+=d*vec2(1./asp,1.)*px*2./uRes.y*c.w;
  vC=aCol.rgb/255.; vRest=position; vP1=aCol.w; gl_Position=c; }`;

/** Colour logic shared by every surface of the character. */
const FRAG = /* glsl */ `precision highp float; precision highp int; precision highp sampler2DShadow;
in vec3 vP; in vec3 vN; in vec2 vUv; in vec4 vCol; in vec4 vBack; in vec3 vMisc; in vec3 vRest; in float vS;
uniform vec3 cameraPosition; uniform vec3 uKey; uniform vec3 uKeyCol; uniform vec3 uShadeCol; uniform vec4 uRim; uniform vec3 uRimDir;
uniform vec3 uPaper; uniform vec4 uFill;   // x colour amount, y reveal height, z reveal softness, w thread dissolve
uniform sampler2D uAtlas; uniform sampler2DShadow uShadow; uniform mat4 uShadowM; uniform float uShadowOn;
uniform vec4 uEye;     // x open L, y open R, z gaze x, w gaze y
uniform vec4 uFace;    // x brow raise, y brow worry(+)/anger(-), z mouth curve, w mouth open
uniform vec4 uFace2;   // x blush, y tears, z iris bloom, w eye squint-smile
uniform vec3 uInkCol;
out vec4 o;
#define PI 3.14159265
float h1(float n){ return fract(sin(n*127.1)*43758.5453); }
float n1(float x){ float i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(h1(i),h1(i+1.),f); }
float aa(float d){ return clamp(.5-d/max(fwidth(d),1e-5),0.,1.); }          // 1 inside (d<0)
float line(float d,float w){ return aa(abs(d)-w); }
float shadowAt(vec3 P){
  if(uShadowOn<.5) return 1.;
  vec4 q=uShadowM*vec4(P,1.); vec3 c=q.xyz*.5+.5; if(any(lessThan(c,vec3(0.)))||any(greaterThan(c,vec3(1.)))) return 1.;
  float e=1./2048., s=0.; c.z-=.0024;
  s+=texture(uShadow,c+vec3(-e,-e*.4,0.)); s+=texture(uShadow,c+vec3(e*.4,-e,0.)); s+=texture(uShadow,c+vec3(e,e*.4,0.)); s+=texture(uShadow,c+vec3(-e*.4,e,0.));
  return s*.25;
}
float emblem(vec2 q,float N){ // petals around an open centre, unit radius
  float r=length(q), a=atan(q.x,q.y), k=2.*PI/N, id=floor(a/k+.5); a-=id*k;
  float L=.92+.1*h1(id+3.); vec2 p=vec2(sin(a),cos(a))*r; float t=(p.y-.3)/(L-.3);
  float w=.125*sin(PI*clamp(t*.86+.12,0.,1.)); float pet=max(abs(p.x)-w,abs(p.y-(L+.3)*.5)-(L-.3)*.5);
  return min(pet,abs(r-.2)-.035);
}
// ---------- face: every feature is drawn here, so it stays sharp at any size ----------
float lidUp(float x,float op){ float o=.50-.30*pow(abs(x-.05),2.6)-.045*x; float c=-.36+.17*x*x-.05*x; return mix(c,o,op); }
float lidLo(float x){ return -.50+.30*x*x*x*x+.10*x*x+.045*x; }
void eye(vec2 p,float side,float op,inout vec3 c){
  // p: x runs from the inner to the outer corner, both in half-widths
  float sm=uFace2.w; float up=lidUp(p.x,op), lo=mix(lidLo(p.x),-.36+.17*p.x*p.x,smoothstep(.45,0.,op))+sm*.26*(1.-p.x*p.x*.7);
  float inx=step(abs(p.x),1.02);
  float white=max(max(p.y-up,lo-p.y),abs(p.x)-1.); float W=aa(white);
  vec3 sc=vec3(.985,.955,.955); sc=mix(sc,vec3(.80,.66,.70),smoothstep(.30,.0,up-p.y)*.85); sc=mix(sc,vec3(.86,.74,.76),smoothstep(.62,1.,abs(p.x))*.6);
  // iris
  vec2 g=vec2(uEye.z*side,uEye.w); vec2 q=(p-vec2(-.03,-.05)-g*vec2(.30,.16))/vec2(.50,.575); float r=length(q), an=atan(q.x,q.y);
  float v=q.y; vec3 ic=mix(vec3(.965,.735,.36),vec3(.80,.45,.17),smoothstep(-.85,.05,v)); ic=mix(ic,vec3(.30,.165,.16),smoothstep(-.12,.62,v));
  float fil=n1(an*13.+7.)*.6+n1(an*29.)*.4; ic*=.90+.20*fil*smoothstep(.25,.8,r);
  ic=mix(ic,vec3(1.,.90,.62),smoothstep(.55,.0,length((q-vec2(.0,-.62))*vec2(.85,1.5)))*.75);
  // the emblem sleeps in the iris; it only blooms when the story asks for it
  float em=emblem(q/.86,12.); ic=mix(ic,vec3(1.,.80,.42),aa(em)*uFace2.z);
  float pu=length((q-vec2(0.,.05))*vec2(1.12,.86)); ic=mix(ic,vec3(.115,.055,.065),aa(pu-.36)); 
  ic=mix(ic,vec3(.20,.10,.105),smoothstep(.84,.97,r));
  ic*=1.-.42*smoothstep(.34,.02,up-p.y);
  sc=mix(sc,ic,aa(r-1.));
  // catch-lights
  vec2 hl=p-vec2(-.03,-.05)-g*vec2(.22,.10);
  sc=mix(sc,vec3(1.,.985,.96),aa(length((hl-vec2(-.13*side+.03,.20))*vec2(1.,.82))-.088)); sc=mix(sc,vec3(1.,.96,.90),aa(length(hl-vec2(.17,-.26))-.042)*.85);
  sc=mix(sc,vec3(1.,.97,.93),uFace2.y*aa(abs(p.y-lo-.09)-.035)*.8*smoothstep(1.,.5,abs(p.x)));
  c=mix(c,sc,W*smoothstep(.02,.12,op));
  // crease
  float cr=up+.17+.05*op+.03*p.x; float ck=smoothstep(-.80,-.35,p.x)*smoothstep(1.12,.70,p.x); c=mix(c,vec3(.55,.33,.32),line(p.y-cr,.012*ck+.0005)*ck*.75*smoothstep(.2,.7,op));
  // lower lash
  float lk=smoothstep(-.35,.30,p.x)*smoothstep(1.02,.86,p.x); c=mix(c,vec3(.30,.16,.16),line(p.y-lo+.012,.016*lk+.0005)*lk*.9);
  float t1=max(abs((p.x-.66)-(p.y-lo+.06)*-.6)-.018,abs(p.y-lo+.055)-.055); c=mix(c,vec3(.28,.14,.14),aa(t1)*smoothstep(.1,.5,op));
  // upper lash with a drawn-out wing
  float ux=clamp(p.x,-1.06,1.42); float base=lidUp(clamp(ux,-1.,1.),op); float wing=max(ux-.92,0.); base+=wing*(.18+.50*op)-wing*wing*.35;
  float th=(.075+.135*smoothstep(-.85,.55,ux))*smoothstep(-1.10,-.72,ux)*smoothstep(1.42,.98,ux)+.004;
  float la=max(max(base-.035-p.y,p.y-base-th),max(-1.06-p.x,p.x-1.42));
  // separate lashes
  float sp=1e3; for(int i=0;i<3;i++){ float f=float(i); vec2 a=vec2(.52+f*.24,lidUp(min(.52+f*.24,1.),op)+.10); vec2 d=normalize(vec2(.62+.12*f,.62-.16*f+.30*(op-1.))); vec2 z=p-a; float al=dot(z,d); float w=.050*(1.-al/.30); sp=min(sp,max(abs(dot(z,vec2(-d.y,d.x))-al*al*.6)-w,max(-al,al-.30))); }
  vec2 z0=p-vec2(-.72,lidUp(-.72,op)+.03); sp=min(sp,max(abs(z0.x+.55*z0.y)-.032*(1.-z0.y/.2),max(-z0.y,z0.y-.2))+(op<.3?1.:0.));
  c=mix(c,vec3(.125,.060,.066),max(aa(la),aa(sp))); 
}
void brow(vec2 p,inout vec3 c){ // x inner -> outer
  float y=.0+uFace.x*.10+uFace.y*mix(.10,-.05,smoothstep(-1.,.6,p.x))+.055*(1.-p.x*p.x)-.045*p.x; float w=(.026*smoothstep(-1.05,-.55,p.x)*smoothstep(1.15,.1,p.x)+.004);
  float d=max(abs(p.y-y)-w,abs(p.x)-1.12); c=mix(c,vec3(.46,.235,.18),aa(d)*.92);
}
vec3 face(vec2 f,vec3 skin,float lit){
  vec3 c=skin;
  float bl=exp(-dot((abs(f.x)>0.?vec2(abs(f.x)-.37,f.y+.24):vec2(0.))/vec2(.17,.095),(vec2(abs(f.x)-.37,f.y+.24))/vec2(.17,.095)));
  c=mix(c,vec3(.93,.66,.64),bl*(.20+.55*uFace2.x));
  // two soft strokes of colour under each eye when the character blushes
  for(int i=0;i<3;i++){ float x=abs(f.x)-.31-float(i)*.055; float d=max(abs(x-(f.y+.235)*.45)-.0045,abs(f.y+.235)-.030); c=mix(c,vec3(.80,.42,.40),aa(d)*smoothstep(.35,.8,uFace2.x)*.8); }
  float sL=step(0.,f.x);
  eye(vec2((abs(f.x)-.345)/.190,f.y/.190),f.x>0.?1.:-1.,f.x>0.?uEye.x:uEye.y,c);
  brow(vec2((abs(f.x)-.330)/.175,(f.y-.262)/.7),c);
  // nose: one small stroke and a touch of light
  float nl=max(abs(f.x+.016-(f.y+.262)*.22)-.0052*(1.-abs(f.y+.268)/.05),abs(f.y+.268)-.036); c=mix(c,vec3(.66,.42,.42),aa(nl)*.85);
  c=mix(c,vec3(1.,.985,.97),exp(-dot(vec2(f.x-.012,f.y+.215)/vec2(.030,.040),vec2(f.x-.012,f.y+.215)/vec2(.030,.040)))*.7);
  // mouth
  vec2 m=vec2(f.x/.088,(f.y+.462)/.088); float cu=uFace.z*(m.x*m.x-.45)*.42; float mo=uFace.w;
  if(mo>.01){ float up=cu+.16*mo*(1.-m.x*m.x)+.02, lo=cu-1.15*mo*sqrt(max(0.,1.-m.x*m.x)); float d=max(max(m.y-up,lo-m.y),abs(m.x)-1.); c=mix(c,vec3(.42,.15,.15),aa(d)); c=mix(c,vec3(.80,.42,.38),aa(max(d,m.y-lo-.42*mo))); c=mix(c,vec3(.32,.14,.14),line(d,.035)); }
  else { float w=.040+.030*smoothstep(.35,1.,abs(m.x)); float d=max(abs(m.y-cu)-w*(.55+.45*smoothstep(.0,.6,abs(m.x))),abs(m.x)-1.); c=mix(c,vec3(.47,.24,.24),aa(d)); }
  float ll=max(abs(m.y+.55+.9*mo-.10*m.x*m.x)-.022,abs(m.x)-.34); c=mix(c,vec3(.86,.70,.69),aa(ll)*.8);
  c=mix(c,vec3(.50,.27,.26),aa(length(f-vec2(-.335,-.365))-.0068)*.9);     // the small mole under the right eye
  return c;
}
void main(){
  int mat=int(vCol.w+.5), pat=int(vBack.w+.5);
  bool front=gl_FrontFacing; vec3 N=normalize(vN); if(!front) N=-N;
  vec3 V=normalize(cameraPosition-vP); vec3 base=front?vCol.rgb:vBack.rgb;
  float nl=dot(N,uKey)+vMisc.y, sh=shadowAt(vP), e=vMisc.z;
  vec3 tint=vec3(.80,.685,.655); float lo=.02, wd=.05, deep=smoothstep(-.32,-.62,nl);
  vec3 ink=uInkCol; float inkA=0., gloss=0.; vec3 gc=vec3(1.);
  if(mat==0){ tint=vec3(.875,.755,.770); }
  if(mat==5){ tint=vec3(.880,.765,.780); base=face(vUv,base,1.); wd=.04; }
  if(mat==1){
    tint=vec3(.765,.655,.655);
    float str=n1(vUv.x*23.+vBack.x*91.)*.6+n1(vUv.x*57.)*.4; base*=.965+.07*str;
    float lines=smoothstep(.80,.92,n1(vUv.x*17.+vRest.y*.15+vCol.r*37.))*smoothstep(.02,.25,vS)*smoothstep(1.,.75,vS); base=mix(base,base*vec3(.80,.66,.62),lines*.55);
    vec3 H=normalize(V+uKey*.55+vec3(0.,.62,0.)); float hh=dot(N,H)+(str-.5)*.16; float ring=smoothstep(.905,.925,hh)*smoothstep(.42,.30,vS)*step(.5,float(front));
    gc=vec3(.965,.700,.500); gloss=ring*.72;
    float hot=smoothstep(.968,.978,hh)*smoothstep(.40,.28,vS); gc=mix(gc,vec3(1.,.90,.77),hot);
  }
  if(mat==2){ }
  if(mat==3){ tint=vec3(.60,.46,.36); float m=dot(N,normalize(V+uKey)); gloss=smoothstep(.80,.84,m); gc=vec3(1.,.93,.78); base=mix(base,base*1.18+.03,smoothstep(.2,.5,m)); wd=.09; }
  if(mat==6){ tint=vec3(.70,.55,.52); float m=dot(N,normalize(V+uKey)); gloss=smoothstep(.90,.94,m)*.7; gc=vec3(1.,.86,.72); }
  float lum=dot(base,vec3(.3,.59,.11));
  if(mat==2&&lum<.22){ tint=vec3(.62,.60,.64); float s=smoothstep(.45,.85,dot(N,normalize(uKey+V*.6))); base=mix(base,base*1.38+.012,s); }
  // --- prints and trims, laid out by distance so they never blur ---
  vec3 gold=mix(vec3(.62,.42,.22),vec3(.965,.85,.64),.5+.5*sin(vRest.x*21.+vRest.y*13.+vRest.z*17.)); vec3 org=vec3(.835,.405,.235);
  if(pat==1||pat==12){ // embroidered hem
    float d=vUv.y; float l=max(line(d-.15,.011),line(d-.21,.008)); base=mix(base,org,l);
    float m=texture(uAtlas,vec2(vUv.x/.96,(d-.24)/1.42*.5)).r*step(.24,d)*step(d,1.60); if(pat==12) m*=step(.40,h1(floor(vUv.x/.96)))+.0; base=mix(base,mix(org,vec3(.93,.60,.42),.25),smoothstep(.35,.65,m));
    if(pat==12) base=mix(base,gold,aa(d-.062));
  } else if(pat==2){ float g=max(aa(abs(e-.055)-.026),aa(abs(e-.145)-.017)); base=mix(base,gold,g); if(e<9.){ vec2 q=(vUv-vec2(.5,.115))*vec2(4.6,17.); q.x*=1.; } }
  else if(pat==3){ float g=max(aa(e-.060),aa(abs(e-.115)-.009)); base=mix(base,gold,g); }
  else if(pat==5){ float d=vUv.y; base=mix(base,org,max(line(d-.20,.013),line(d-.255,.010))); base=mix(base,mix(vec3(.90,.72,.50),vec3(.99,.94,.86),.5+.5*sin(vUv.x*31.)),aa(abs(d-.055)-.042)); vec2 q=vec2((vUv.x-.5)*3.05,(d-.86))/.31; base=mix(base,org,aa(emblem(q,14.))); }
  else if(pat==13){ base=mix(base,org,max(line(e-.10,.0105),line(e-.155,.009))); }
  else if(pat==7){ vec2 q=(vUv-.5)*vec2(1.28,1.9); float b=max(abs(q.x)-.53,abs(q.y)-.84); base=mix(base,gold*.95,max(line(b,.010),line(b+.05,.004))); base=mix(base,vec3(.88,.45,.25),aa(emblem((q-vec2(0.,.16))/.36,14.)));
    vec2 k=abs(q)-vec2(.44,.75); float co=min(abs(length(k)-.055)-.007,min(abs(length(k-vec2(-.075,.03))-.035)-.006,abs(length(k-vec2(.03,-.075))-.035)-.006)); base=mix(base,gold,aa(co)); base=mix(base,gold*.9,aa(max(abs(q.y+.5)-.006,abs(q.x)-.22))); }
  else if(pat==8){ float k=vUv.y*46.; base*=.90+.10*smoothstep(.15,.45,abs(fract(k)-.5)); }
  else if(pat==9){ float k=vUv.x*3.; base=mix(base,base*vec3(.66,.52,.40),smoothstep(.30,.10,abs(fract(k)-.5))*.8); }
  else if(pat==11){ base=mix(base,gold,line(e-.05,.012)); }
  if(pat==10||pat==1||pat==14){ // pleats: a drawn line in every valley, tapering upward
    float u=pat==14?vUv.x:vMisc.z; float f=abs(fract(u)-.5); float w=.5-f; float tp=mix(.25,1.,vS); float ln=clamp((.030*tp+.012-w)/max(fwidth(u)*1.1,1e-4)+.5,0.,1.); float sd=smoothstep(.34,.10,w); 
    nl-=sd*.55*tp; inkA=max(inkA,ln*.62*smoothstep(.02,.2,vS)); e=9.;
  }
  if(e<8.){ float w=e/max(fwidth(e),1e-5); inkA=max(inkA,clamp(1.6-w,0.,1.)*.9); }
  float lit=smoothstep(lo-wd,lo+wd,nl)*mix(1.,smoothstep(.25,.75,sh),step(.5,float(front))); if(!front) lit*=.25;
  vec3 c=base*mix(tint*uShadeCol,uKeyCol,lit); c*=1.-.16*deep*(1.-lit);
  c=mix(c,gc*uKeyCol,gloss*mix(.25,1.,lit));
  float fr=1.-max(dot(N,V),0.); float rim=smoothstep(.55,.72,fr)*smoothstep(-.1,.35,dot(N,uRimDir)); c=mix(c,uRim.rgb,rim*uRim.w);
  c=mix(c,ink,inkA);
  // construction state: paper-coloured until the colour is stitched in
  float rv=smoothstep(uFill.y-uFill.z,uFill.y+uFill.z,vRest.y+.12*sin(vRest.x*5.)+.08*sin(vRest.z*9.+vRest.x*3.)); vec3 flat_=mix(uPaper,uPaper*.90,1.-lit); flat_=mix(flat_,ink,inkA*.9);
  c=mix(c,flat_,(1.-uFill.x)*1.0+uFill.x*rv*step(uFill.y,40.));
  if(uFill.w>0.){ float th=fract(vP.y*9.+vP.x*.6+h1(floor(vP.y*9.+vP.x*.6))*.0); float k=h1(floor(vP.y*9.+vP.x*.6)); if(k<uFill.w*1.02||th<uFill.w*.8) discard; }
  o=vec4(c,1.);
}`;

const INK_FRAG = /* glsl */ `precision highp float; precision highp int; in vec3 vC; in vec3 vRest; in float vP1; uniform vec3 uInkCol; uniform vec4 uFill; out vec4 o;
float h1(float n){ return fract(sin(n*127.1)*43758.5453); }
void main(){ vec3 c=uInkCol; if(vP1<1.5&&vP1>.5) c=mix(uInkCol,vec3(.30,.10,.06),.45*uFill.x); if(vP1<.5||vP1>4.5) c=mix(uInkCol,vec3(.34,.15,.14),.35*uFill.x); o=vec4(c,1.); }`;

const DEPTH_FRAG = /* glsl */ `precision highp float; out vec4 o; void main(){ o=vec4(1.); }`;
const DEPTH_VERT = /* glsl */ `precision highp float; precision highp int;
${DEFORM}
void main(){ vec3 P,N; deform(P,N); gl_Position=projectionMatrix*viewMatrix*vec4(P,1.); }`;

export type Uniforms = Record<string, THREE.IUniform>;

export interface ToonSet { u: Uniforms; fill: THREE.RawShaderMaterial; ink: THREE.RawShaderMaterial; depth: THREE.RawShaderMaterial }

export function toonSet(u: Uniforms): ToonSet {
  const mk = (vertexShader: string, fragmentShader: string): THREE.RawShaderMaterial =>
    new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u, vertexShader, fragmentShader, side: THREE.DoubleSide });
  return { u, fill: mk(VERT, FRAG), ink: mk(INK_VERT, INK_FRAG), depth: mk(DEPTH_VERT, DEPTH_FRAG) };
}
