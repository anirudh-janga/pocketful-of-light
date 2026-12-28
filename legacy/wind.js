import { light } from './light.js';
// One wind for the whole valley: gusts that travel across the land.
export const GUST = `uniform float uTime; float gh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y);}
const vec2 WIND=vec2(.92,.39); float gust(vec2 p){ vec2 q=vec2(dot(p,WIND),dot(p,vec2(-WIND.y,WIND.x))*.42); float a=gn(q*.26-vec2(uTime*.62,0.)),b=gn(q*.75-vec2(uTime*1.05,3.)); return smoothstep(.32,.82,a*.72+b*.28); }`;
// Grass and flowers lean out of the way of your feet. uFeet holds where you stand
// and your last few steps: x, z, how strongly, how wide.
export const PARTED = `uniform vec4 uFeet[6]; vec3 parted(vec2 p){ vec3 o=vec3(0.); for(int i=0;i<6;i++){ vec4 f=uFeet[i]; if(f.z<.01) continue; vec2 d=p-f.xy; float l=length(d),k=f.z*(1.-smoothstep(f.w*.25,f.w,l)); o+=vec3(d/(l+.03)*k,k); } o.z=min(o.z,1.); float m=length(o.xy); o.xy*=min(1.,1./max(m,.001)); return o; }`;
// gives a plain material a new vertex shape and colour. main must set P and objectNormal
export function windy(mat, uniforms, attrs, main, frag, gustLine) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uTime: light.uTime, uWide: light.uWide, uFeet: light.uFeet }, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec4 vG; varying vec3 vTint; uniform float uWide; ${GUST} ${PARTED} ${attrs}`).replace('#include <beginnormal_vertex>', `${gustLine} vec3 objectNormal; ${main}`).replace('#include <begin_vertex>', 'vec3 transformed=P;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vG; varying vec3 vTint;').replace('#include <color_fragment>', frag).replace('#include <opaque_fragment>', '#include <opaque_fragment>\n gl_FragColor.a=0.;'); // alpha 0: no pencil line here
  };
  mat.customProgramCacheKey = () => attrs + main + gustLine + frag; return mat;
}
