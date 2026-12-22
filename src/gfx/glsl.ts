import { INK } from './palette';
const v = (k: keyof typeof INK): string => `vec3(${INK[k].map((x) => x.toFixed(5)).join(',')})`;
/** Shared GLSL: the registered colours, integer hashes (the same picture on every GPU) and a few helpers. */
export const HEAD = /* glsl */ `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
#define PI 3.14159265359
#define TAU 6.28318530718
const vec3 DEEP=${v('deep')},NAVY=${v('navy')},ICE=${v('ice')},CYAN=${v('cyan')},VIOLET=${v('violet')},PURPLE=${v('purple')},RED=${v('red')},WARM=${v('warm')},DIM=${v('dim')};
float sat(float x){ return clamp(x,0.,1.); }
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,s,-s,c); }
uint pcg(uint x){ uint s=x*747796405u+2891336453u; uint w=((s>>((s>>28u)+4u))^s)*277803737u; return (w>>22u)^w; }
float uf(uint x){ return float(x>>8u)*(1./16777216.); }
/** light scattered towards the eye along t metres of a ray that passes a lamp at distance h; b = how far the start lies behind the closest point (one two-sided atan: the difference of two loses its digits) */
float inAir(float b,float t,float h){ return atan(t*h,h*h+b*(b+t))/h; }
float h2(vec2 p){ return uf(pcg(uint(int(floor(p.x))+1048576)+pcg(uint(int(floor(p.y))+1048576)))); }
float h3(vec3 p){ return uf(pcg(uint(int(floor(p.x))+1048576)+pcg(uint(int(floor(p.y))+1048576)+pcg(uint(int(floor(p.z))+1048576))))); }
float n2(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float n3(vec3 p){ vec3 i=floor(p),f=p-i; f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
`;
