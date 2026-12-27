import { light } from './light.js';
// One wind for the whole valley: gusts that travel across the land.
export const GUST = `uniform float uTime; float gh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y);}
const vec2 WIND=vec2(.92,.39); float gust(vec2 p){ vec2 q=vec2(dot(p,WIND),dot(p,vec2(-WIND.y,WIND.x))*.42); float a=gn(q*.26-vec2(uTime*.62,0.)),b=gn(q*.75-vec2(uTime*1.05,3.)); return smoothstep(.32,.82,a*.72+b*.28); }`;
// gives a plain material a new vertex shape and colour. main must set P and objectNormal
export function windy(mat, uniforms, attrs, main, frag, gustLine) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uTime: light.uTime, uWide: light.uWide }, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec4 vG; varying vec3 vTint; uniform float uWide; ${GUST} ${attrs}`).replace('#include <beginnormal_vertex>', `${gustLine} vec3 objectNormal; ${main}`).replace('#include <begin_vertex>', 'vec3 transformed=P;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vG; varying vec3 vTint;').replace('#include <color_fragment>', frag).replace('#include <opaque_fragment>', '#include <opaque_fragment>\n gl_FragColor.a=0.;'); // alpha 0: no pencil line here
  };
  mat.customProgramCacheKey = () => attrs + main; return mat;
}
