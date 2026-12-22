import * as THREE from 'three';

export const BONES = 18;

/** Shared vertex transform. Hair, ribbons and cloth bend from their roots toward the air flow; every motion is a function of uniforms. */
export const DEFORM = /* glsl */ `
in vec3 position; in vec3 normal; in vec2 uv; in vec4 aCol; in vec4 aBack; in vec4 aMisc; in vec4 aBone; in vec4 aDyn; in vec3 aRoot;
uniform mat4 viewMatrix; uniform mat4 projectionMatrix; uniform mat4 uWorld;
uniform mat4 uBones[${BONES}]; uniform mat4 uHand[2]; uniform vec4 uCurl[4];
uniform vec4 uG[5];     // xyz: where loose strands point, from root to tip (the tip looks further back in time); w: yaw lag
uniform vec4 uHairP;    // x response, y spread, z wave height, w time
uniform vec4 uSkirtP;   // x opening angle, y push amount, z ripple, w knees
uniform vec4 uSkirtQ;   // xyz push direction, w slow billow
uniform vec4 uTwist;    // x turns per unit of height, y centre height, z stretch toward the ends, w wave
vec3 turn(vec3 p,vec3 k,float a){ float c=cos(a),s=sin(a); return p*c+cross(k,p)*s+k*dot(k,p)*(1.-c); }
void toward(inout vec3 r,inout vec3 n,vec3 from,vec3 to,vec3 spare,float w){ float th=acos(clamp(dot(from,to),-1.,1.)); vec3 ax=cross(from,to); float l=length(ax); ax=l<.02?spare:ax/l; r=turn(r,ax,th*w); n=turn(n,ax,th*w); }
void deform(out vec3 P,out vec3 N){
  int kind=int(aBone.w+.5); float s=aDyn.x,ph=aDyn.y*6.2832,t=uHairP.w;
  if(kind==1){
    mat4 H=uBones[int(aBone.x+.5)]; mat3 H3=mat3(H); vec3 r=H3*(position-aRoot),n=H3*normal,root=(H*vec4(aRoot,1.)).xyz,d0=H3*vec3(0.,-1.,0.);
    float k=clamp(s,0.,1.)*4.; int i=int(min(floor(k),3.)); vec4 g4=mix(uG[i],uG[i+1],k-float(i)); vec3 g=normalize(g4.xyz);
    bool head=int(aBone.x+.5)==4; vec3 rad=head?normalize(H3*(aRoot-vec3(0.,15.2,-.1))+vec3(1e-3)):vec3(0.); vec3 rn=vec3(sin(ph*7.1),sin(ph*11.3+2.),sin(ph*5.7+4.));
    float off=1.-dot(d0,g); vec3 gi=normalize(g+uHairP.y*(rad*.75+rn*.30)*(head?1.:.4)*min(1.,.25+off));
    r=turn(r,H3*vec3(0.,1.,0.),g4.w*s*aDyn.z); n=turn(n,H3*vec3(0.,1.,0.),g4.w*s*aDyn.z);
    float w=aDyn.z*uHairP.x*smoothstep(0.,.34,s); toward(r,n,d0,gi,H3*vec3(1.,0.,0.),w);
    P=root+r; N=n;
    vec3 e1=normalize(cross(gi,abs(gi.z)<.8?vec3(0.,0.,1.):vec3(1.,0.,0.))),e2=cross(gi,e1); float co=dot(rad,vec3(2.1,1.3,2.7))+ph*.55,a=aDyn.z*uHairP.z*pow(s,1.35)*(1.+aDyn.w);
    P+=(e1*(sin(t*2.1-s*5.2+co)+.35*sin(t*4.7-s*11.+ph*2.))+e2*(.8*sin(t*1.7-s*4.4+co*1.6+1.3)+.3*sin(t*3.9-s*9.+ph*3.)))*a;
  } else if(kind==2){
    mat4 H=uBones[0]; mat3 H3=mat3(H); vec3 r=position-aRoot,n=normal; vec3 o=normalize(vec3(aRoot.x,0.,aRoot.z*1.35+.0001)); float an=atan(o.x,o.z),w=smoothstep(0.,.62,s)*aDyn.z;
    float open=uSkirtP.x*(1.+.10*sin(an*3.+t*1.3)+.06*sin(an*5.-t*2.1))+uSkirtQ.w*(.5+.5*sin(t*1.1+an))*.10; vec3 k=vec3(-o.z,0.,o.x); r=turn(r,k,open*w); n=turn(n,k,open*w);
    float knee=uSkirtP.w*smoothstep(.15,1.2,position.z)*exp(-pow(position.x/1.7,2.))*sin(clamp(s*1.2,0.,1.)*2.7); r.z+=knee;
    r=H3*r; n=H3*n; toward(r,n,H3*vec3(0.,-1.,0.),normalize(uSkirtQ.xyz),H3*vec3(1.,0.,0.),uSkirtP.y*w);
    P=(H*vec4(aRoot,1.)).xyz+r; N=n; vec3 oo=H3*o; float a=s*s*aDyn.z*uSkirtP.z;
    P+=(oo*(sin(an*7.+t*2.6-s*5.)*.6+sin(an*4.-t*1.9+1.7)*.5)+H3*vec3(0.,1.,0.)*sin(an*6.-t*2.2-s*4.+.9)*.7)*a; P+=H3*vec3(sin(t*2.2+ph),0.,cos(t*1.8+ph))*aDyn.w*.12;
  } else if(kind==3){
    int hand=int(aBone.x+.5),fi=int(aBone.y+.5); float sd=hand==0?1.:-1.; vec4 c0=uCurl[hand*2],c1=uCurl[hand*2+1]; float cu=fi==0?c0.x:fi==1?c0.y:fi==2?c0.z:fi==3?c0.w:c1.x,L=aDyn.w;
    vec3 p=position-aRoot,n=normal,dir=fi==0?normalize(vec3(.60*sd,-.74,.28)):vec3(0.,-1.,0.),ax=fi==0?normalize(vec3(-.25,.30*sd,-.9*sd)):vec3(-1.,0.,0.);
    if(s>-.5){ for(int j=2;j>=0;j--){ float sj=j==0?0.:j==1?.46:.74; vec3 c=dir*(sj*L); float a=cu*(fi==0?(j==0?.5:j==1?.8:.9):(j==0?1.25:j==1?1.65:1.05))*(j==0?1.:smoothstep(sj-.09,sj+.09,s)); p=c+turn(p-c,ax,a); n=turn(n,ax,a); }
    float sp=c1.y*(fi==0?1.2:fi==1?.55:fi==2?.08:fi==3?-.38:-.95)*sd; p=turn(p,vec3(0.,0.,1.),sp); n=turn(n,vec3(0.,0.,1.),sp); }
    P=(uHand[hand]*vec4(p+aRoot,1.)).xyz; N=mat3(uHand[hand])*n;
  } else {
    int a=int(aBone.x+.5),b=int(aBone.y+.5); mat4 m=uBones[a]*aBone.z+uBones[b]*(1.-aBone.z); P=(m*vec4(position,1.)).xyz; N=mat3(m)*normal;
    P+=vec3(sin(t*2.3+ph),0.,cos(t*1.7+ph))*aDyn.w*.12;
  }
  if(uTwist.x!=0.||uTwist.z!=0.){ float h=P.y-uTwist.y,a=uTwist.x*h+uTwist.w*sin(h*.9+uHairP.w*3.),c=cos(a),q=sin(a); P.xz=mat2(c,-q,q,c)*P.xz; N.xz=mat2(c,-q,q,c)*N.xz; P.y=uTwist.y+h*(1.+uTwist.z*abs(h)); P.xz/=1.+uTwist.z*abs(h)*.6; }
  P=(uWorld*vec4(P,1.)).xyz; N=normalize(mat3(uWorld)*N);
}`;


/** What the line drawing needs to know about every pixel: which piece it belongs to, how far away it is, how it faces us, and how high it sits on the body. */
const GBUF_VERT = /* glsl */ `precision highp float; precision highp int;
${DEFORM}
out vec3 vN; out vec3 vRest; out float vZ; flat out float vId; out float vS;
void main(){ vec3 P,N; deform(P,N); vec4 v=viewMatrix*vec4(P,1.); vN=mat3(viewMatrix)*N; vZ=-v.z; vRest=position; vS=aDyn.x; int m=int(aCol.w+.5); vId=m==1?.52+.46*fract(aDyn.y*7.13+.31):.02+.44*fract(dot(aCol.rgb,vec3(.0137,.0071,.0191))+aCol.w*.173+aBack.w*.119); gl_Position=projectionMatrix*v; }`;
const GBUF_FRAG = /* glsl */ `precision highp float; in vec3 vN; in vec3 vRest; in float vZ; flat in float vId; in float vS; uniform float uFar; out vec4 o; void main(){ o=vec4(vId,vZ/uFar,clamp(vRest.y/18.5,0.,1.),abs(normalize(vN).z)*.5+.5); }`;

/** The same body as loose points, for clouds that gather into a person. */
const DOT_VERT = /* glsl */ `precision highp float; precision highp int;
${DEFORM}
in vec4 aId; uniform vec4 uDots; uniform vec3 uTint; out vec4 vC; // x size px, y share shown, z scatter, w brightness
void main(){ vec3 P,N; deform(P,N); vec3 R=vec3(aId.y,aId.z,aId.w)-.5; float k=clamp(uDots.z*1.4-aId.x*.4,0.,1.); P+=R*34.*k*k; vec4 v=viewMatrix*vec4(P,1.); float f=mix(1.-abs(normalize(mat3(viewMatrix)*N).z),1.,k); vC=vec4(uTint*step(aId.w,uDots.y)*uDots.w*(.12+.88*f*f),1.); gl_Position=projectionMatrix*v; gl_PointSize=uDots.x*(.7+.6*aId.z); }`;
const DOT_FRAG = /* glsl */ `precision highp float; in vec4 vC; out vec4 o; void main(){ float a=smoothstep(.5,.25,length(gl_PointCoord-.5)); o=vec4(vC.rgb*a,0.); }`;

/** Closes the gaps between loose strands, so that hair reads as one shape: grow by a radius, then shrink by it. Everything but hair stays exact. r hair, g the rest, b height on the body. */
export const GROW_FRAG = /* glsl */ `precision highp float; uniform sampler2D uG; uniform vec4 uL; uniform vec2 uR; in vec2 vUv; out vec4 o;
void main(){ vec2 e=uL.x/uR; float h=0.,b=0.,y=0.; vec4 c=texture(uG,vUv); h=step(.5,c.x); y=c.z; for(int i=0;i<4;i++){ vec4 s=texture(uG,vUv+(vec2(float(i&1),float(i>>1))-.5)*.5/uR); b+=step(.01,s.x)*(1.-step(.5,s.x))*.25; }
 for(int i=0;i<18;i++){ float a=float(i)*.5235988+(i>=12?.26:0.),r=i<12?1.:.55; vec4 s=texture(uG,vUv+vec2(cos(a),sin(a))*r*e); h=max(h,step(.5,s.x)); y=max(y,s.z); } o=vec4(h,b,y,1.); }`;
export const SHRINK_FRAG = /* glsl */ `precision highp float; uniform sampler2D uG; uniform vec4 uL; uniform vec2 uR; in vec2 vUv; out vec4 o;
void main(){ vec2 e=uL.x/uR; vec4 c=texture(uG,vUv); float h=c.r; for(int i=0;i<18;i++){ float a=float(i)*.5235988+(i>=12?.26:0.),r=i<12?1.:.55; h=min(h,texture(uG,vUv+vec2(cos(a),sin(a))*r*e).r); } o=vec4(max(h,c.g),c.g,c.b,1.); }`;

/** Turns the result into a line drawing: r contour, g inner lines, b body, a height for reveals. */
export const LINE_FRAG = /* glsl */ `precision highp float; uniform sampler2D uG; uniform sampler2D uM; uniform vec4 uL; uniform vec2 uR; in vec2 vUv; out vec4 o; // uL: contour radius px, inner radius px, depth step, id weight
void main(){ vec2 e=1./uR; vec4 c=texture(uG,vUv); vec4 b=texture(uM,vUv); float in0=step(.01,c.x),m=b.r,d=0.,n=0.,cz=c.y,hc=step(.5,c.x);
 for(int i=0;i<16;i++){ float a=float(i)*.3926991; vec2 q=vec2(cos(a),sin(a)); m+=texture(uM,vUv+q*uL.x*e).r; if(i<12){ a=float(i)*.5235988+.26; q=vec2(cos(a),sin(a)); vec4 z=texture(uG,vUv+q*uL.y*e); if(z.x>.01&&in0>.5){ float dz=abs(z.y-cz),hh=hc*step(.5,z.x),st=uL.z*mix(1.,4.5,hh); d+=max(smoothstep(st,st*2.,dz)*mix(1.,.55,hh),step(.004,abs(z.x-c.x))*uL.w*(1.-hh)*smoothstep(uL.z*.10,uL.z*.5,dz)); n+=1.; } } }
 m/=17.; float wide=0.; for(int i=0;i<10;i++){ float a=float(i)*.6283185+.2; wide+=texture(uM,vUv+vec2(cos(a),sin(a))*uL.x*4.2*e).r*.1; } float line=clamp((1.-abs(2.*m-1.))*1.7,0.,1.)*(1.-smoothstep(.74,.90,wide)); m=mix(m,1.,smoothstep(.80,.92,wide)); float inner=n>0.?clamp(d/n*2.1,0.,1.):0.;
 o=vec4(line,inner*(1.-line),smoothstep(.30,.70,m),b.b); }`;

export type Uniforms = Record<string, THREE.IUniform>;
export function materials(u: Uniforms): { gbuf: THREE.RawShaderMaterial; dots: THREE.RawShaderMaterial } {
  const mk = (vertexShader: string, fragmentShader: string): THREE.RawShaderMaterial => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u, vertexShader, fragmentShader, side: THREE.DoubleSide });
  const dots = mk(DOT_VERT, DOT_FRAG); dots.transparent = true; dots.depthWrite = dots.depthTest = false; dots.blending = THREE.CustomBlending; dots.blendSrc = dots.blendDst = THREE.OneFactor; dots.blendSrcAlpha = THREE.ZeroFactor; dots.blendDstAlpha = THREE.OneFactor; return { gbuf: mk(GBUF_VERT, GBUF_FRAG), dots };
}
