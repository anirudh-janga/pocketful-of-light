import * as THREE from 'three';
import { light } from './light.js';

// Every blade of grass is its own curved shape. They lean together in clumps,
// and gusts travel across the meadow, bending and brightening it as they pass.
export const GUST = `uniform float uTime; float gh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y);}
const vec2 WIND=vec2(.92,.39); float gust(vec2 p){ vec2 q=vec2(dot(p,WIND),dot(p,vec2(-WIND.y,WIND.x))*.42); float a=gn(q*.26-vec2(uTime*.62,0.)),b=gn(q*.75-vec2(uTime*1.05,3.)); return smoothstep(.32,.82,a*.72+b*.28); }`;

const bend = `vec2 bd=dir*lean+WIND*(G*.62+.1+sin(uTime*2.3+ph+aP.x*.6)*.07*(.5+G)); float bb=dot(bd,bd);`;

function windy(mat, attrs, main, frag) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.uTime = light.uTime; s.uniforms.uWide = light.uWide;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${attrs} varying vec4 vG; varying vec3 vTint; uniform float uWide; ${GUST}`).replace('#include <beginnormal_vertex>', `float G=gust(aP.xz); vec3 P; vec3 objectNormal; ${main}`).replace('#include <begin_vertex>', 'vec3 transformed=P;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vG; varying vec3 vTint;').replace('#include <color_fragment>', frag).replace('#include <opaque_fragment>', '#include <opaque_fragment>\n gl_FragColor.a=0.;'); // alpha 0: no pencil line here
  };
  mat.customProgramCacheKey = () => main; // grass and flowers are different shaders
  return mat;
}

// N: how many pieces make up a blade's curve. Far blades need fewer.
export function grass(blades, N) {
  const g = new THREE.InstancedBufferGeometry(), v = [], ix = [];
  for (let k = 0; k < N; k++) v.push(-1, k / N, 0, 1, k / N, 0); v.push(0, 1, 0);
  for (let k = 0; k < N - 1; k++) { const a = k * 2; ix.push(a, a + 1, a + 3, a, a + 3, a + 2); } ix.push(N * 2 - 2, N * 2 - 1, N * 2);
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(v.length), 3)); g.setIndex(ix);
  const n = blades.length / 11, buf = new THREE.InstancedInterleavedBuffer(new Float32Array(blades), 11); g.instanceCount = n; g.userData.all = n;
  g.setAttribute('aP', new THREE.InterleavedBufferAttribute(buf, 4, 0)); g.setAttribute('aQ', new THREE.InterleavedBufferAttribute(buf, 4, 4)); g.setAttribute('aC', new THREE.InterleavedBufferAttribute(buf, 3, 8));
  const m = windy(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), 'attribute vec4 aP,aQ; attribute vec3 aC;', `
    float t=position.y,h=aP.w,lean=aQ.z,ph=aQ.w; vec2 dir=vec2(cos(aQ.x),sin(aQ.x)); ${bend}
    vec3 rt=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]); vec3 sd=normalize(rt+vec3(-dir.y,0.,dir.x)*.45);
    float w=aQ.y*uWide*(1.-pow(t,2.2))*(.72+.5*t); P=aP.xyz+vec3(bd.x,0.,bd.y)*h*t*t+vec3(0.,h*t*(1.-.26*bb*t),0.)+sd*position.x*w;
    objectNormal=vec3(0.,1.,0.); vG=vec4(position.x,t,G,ph); vTint=aC;`,
  `float t=vG.y; vec3 c=vTint*mix(.42,1.12,smoothstep(0.,.85,t)); c=mix(c,c*vec3(1.16,1.12,.92)+vec3(.02,.025,0.),smoothstep(.55,1.,t)*.8); c*=mix(.93,1.04,smoothstep(-.12,.12,vG.x)); c+=vec3(.12,.13,.05)*vG.z*smoothstep(.25,1.,t); diffuseColor.rgb=c;`);
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.receiveShadow = true; return o;
}

// kinds of flower: petals, petal length, petal width, cup, centre
const KINDS = [[9, 1, 0.34, 0.12, 0.34], [5, 0.95, 0.72, 0.35, 0.26], [5, 0.8, 0.5, 0.9, 0.12]];
export function flowers(kind, list) {
  const [n, L, W, cup, mid] = KINDS[kind], pos = [], hd = [], part = [], ix = []; let q = 0;
  const vert = (sx, t, h, p) => { pos.push(sx, t, 0); hd.push(...h); part.push(p); return q++; };
  { const S = 4; for (let k = 0; k <= S; k++) { vert(-1, k / S, [0, 0, 0], 0); vert(1, k / S, [0, 0, 0], 0); if (k) { const a = q - 4; ix.push(a, a + 1, a + 3, a, a + 3, a + 2); } } }
  for (let k = 0; k < n; k++) { // rounded petals
    const a = (k / n) * 6.283, ca = Math.cos(a), sa = Math.sin(a), at = (r, w) => [ca * r - sa * w, cup * r * r * 0.8 + (k % 2) * 0.02, sa * r + ca * w], c = vert(0, 1, at(0.1, 0), 1), ring = [];
    for (let j = 0; j <= 8; j++) { const u = (j / 8) * Math.PI, r = L * (0.12 + 0.88 * (1 - Math.cos(u)) / 2), w = (W / 2) * Math.pow(Math.sin(u), 0.7); ring.push([r, w]); }
    const l = ring.map(([r, w]) => vert(0, 1, at(r, -w), 1)), m = ring.map(([r, w]) => vert(0, 1, at(r, w), 1)); for (let j = 0; j < 8; j++) ix.push(l[j], m[j], m[j + 1], l[j], m[j + 1], l[j + 1]); void c;
  }
  const c = vert(0, 1, [0, mid * 0.7, 0], 2), r0 = q; for (let k = 0; k < 9; k++) { const a = (k / 9) * 6.283; vert(0, 1, [Math.cos(a) * mid, 0.05, Math.sin(a) * mid], 2); } for (let k = 0; k < 9; k++) ix.push(c, r0 + ((k + 1) % 9), r0 + k);
  const g = new THREE.InstancedBufferGeometry(); g.setIndex(ix); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length), 3)); g.setAttribute('hd', new THREE.Float32BufferAttribute(hd, 3)); g.setAttribute('part', new THREE.Float32BufferAttribute(part, 1));
  const buf = new THREE.InstancedInterleavedBuffer(new Float32Array(list), 11); g.instanceCount = list.length / 11; g.setAttribute('aP', new THREE.InterleavedBufferAttribute(buf, 4, 0)); g.setAttribute('aQ', new THREE.InterleavedBufferAttribute(buf, 4, 4)); g.setAttribute('aC', new THREE.InterleavedBufferAttribute(buf, 3, 8));
  const m = windy(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), 'attribute vec4 aP,aQ; attribute vec3 aC,hd; attribute float part;', `
    float t=position.y,h=aP.w,lean=aQ.z,ph=aQ.w; vec2 dir=vec2(cos(aQ.x),sin(aQ.x)); ${bend} bd*=.7; bb*=.49;
    vec3 rt=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),bk=vec3(viewMatrix[0][2],0.,viewMatrix[2][2]);
    vec3 up=normalize(vec3(bd.x*.5,1.,bd.y*.5)+bk*.85),ax=normalize(cross(up,vec3(-dir.y,0.02,dir.x))),az=cross(ax,up);
    P=aP.xyz+vec3(bd.x,0.,bd.y)*h*t*t+vec3(0.,h*t*(1.-.26*bb*t),0.)+rt*position.x*aQ.y*.085+(ax*hd.x+up*hd.y+az*hd.z)*aQ.y;
    objectNormal=vec3(0.,1.,0.); vG=vec4(length(hd.xz),t,G,part); vTint=aC;`,
  `vec3 c=vG.w<.5?vec3(.13,.27,.06)*mix(.7,1.25,vG.y):vG.w<1.5?vTint*mix(.8,1.06,smoothstep(.15,.8,vG.x)):vec3(.86,.5,.05)*mix(1.12,.85,smoothstep(0.,.3,vG.x)); diffuseColor.rgb=c;`);
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.receiveShadow = true; return o;
}
