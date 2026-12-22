// Shared GLSL. Random numbers come from an integer hash, so every GPU draws the same picture.

export const HEAD = /* glsl */ `precision highp float; precision highp int; precision highp sampler2D;
#define PI 3.14159265359
#define TAU 6.28318530718
const vec3 ME=vec3(1.,.37,.105);        // the program: ember orange
const vec3 HOT=vec3(1.,.86,.66);        // incandescent
const vec3 YOU=vec3(.74,.88,1.);        // the only cold light
float sat(float x){ return clamp(x,0.,1.); }
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,s,-s,c); }
uint pcg(uint v){ uint s=v*747796405u+2891336453u; uint w=((s>>((s>>28u)+4u))^s)*277803737u; return (w>>22u)^w; }
float uf(uint x){ return float(x>>8u)*(1./16777216.); }
float h1(float n){ return uf(pcg(uint(int(floor(n))+1048576))); }
float h2(vec2 p){ return uf(pcg(uint(int(floor(p.x))+1048576)+pcg(uint(int(floor(p.y))+1048576)))); }
float h3(vec3 p){ return uf(pcg(uint(int(floor(p.x))+1048576)+pcg(uint(int(floor(p.y))+1048576)+pcg(uint(int(floor(p.z))+1048576))))); }
vec3 h33(vec3 p){ uint a=pcg(uint(int(floor(p.x))+1048576)+pcg(uint(int(floor(p.y))+1048576)+pcg(uint(int(floor(p.z))+1048576)))); uint b=pcg(a+17u),c=pcg(b+31u); return vec3(uf(a),uf(b),uf(c)); }
float n1(float x){ float i=floor(x),f=x-i; f=f*f*(3.-2.*f); return mix(h1(i),h1(i+1.),f); }
float n2(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float n3(vec3 p){ vec3 i=floor(p),f=p-i; f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*n2(p); p=p*2.03+7.1; a*=.5; } return s; }
float fbm3(vec3 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*n3(p); p=p*2.03+7.1; a*=.5; } return s; }
// interference colours of a thin film; c = cosine of the viewing angle, d = thickness in wavelengths
vec3 film(float c,float d){ float p=d*sqrt(1.-(1.-c*c)*.42); return .5+.5*cos(TAU*p*vec3(1.,1.19,1.43)+vec3(.0,.35,.9)); }
// ember to white-hot
vec3 heat(float x){ x=max(x,0.); return vec3(1.,.33,.085)*x+vec3(.55,.62,.55)*x*x*.55; }
#ifndef VERT
float aline(float d,float w){ float f=fwidth(d)+1e-6; return sat((w-abs(d))/f+.5); }
#endif
float sbox(vec2 p,vec2 b){ vec2 q=abs(p)-b; return length(max(q,0.))+min(max(q.x,q.y),0.); }
float sbox3(vec3 p,vec3 b){ vec3 q=abs(p)-b; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.); }
float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
float ease3(float x){ x=sat(x); return x<.5?4.*x*x*x:1.-pow(-2.*x+2.,3.)*.5; }
float outx(float x){ return 1.-exp2(-9.*sat(x))*(1.-sat(x)); }
// the emblem: twelve rounded petals around an open centre, unit radius
float petals(vec2 q,float N){ float r=length(q),a=atan(q.x,q.y),k=TAU/N; a-=floor(a/k+.5)*k; vec2 p=vec2(sin(a),cos(a))*r; float t=(p.y-.30)/.66; float w=.135*sin(PI*sat(t*.84+.13)); return max(abs(p.x)-w,abs(p.y-.63)-.34); }
`;

/** The same helpers for vertex shaders. */
export const VHEAD = '#define VERT\n' + HEAD;
