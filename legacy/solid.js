import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { windowMat } from './mats.js';
import { C } from './util.js';
import { light } from './light.js';
// height of the ground, told to us by whoever makes the land
let hAt = () => 0; export const setGround = (f) => { hAt = f; };
export const M = (x, y, z, ry = 0, sx = 1, sy = sx, sz = sx, rx = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
export const BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(1, 1, 1, 12), CONE = new THREE.ConeGeometry(1, 1, 12), BALL = new THREE.SphereGeometry(1, 14, 10), STONE = new THREE.DodecahedronGeometry(1, 0);
export const solidMat = new THREE.MeshLambertMaterial({ vertexColors: true });
// Light the way it falls outdoors: the sky fills the shade, sunlit grass glows
// back up at whatever stands on it, and it is dimmer close to the ground.
// aE holds the height above the ground, and what it is: 0 afloat, 1 on land, 2 laid stone.
solidMat.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uSun: light.uSun, uSunC: light.uSunC, uSky: light.uSky, uMoon: light.uMoon });
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aE; varying vec2 vE; varying vec3 vWP,vWN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvE=aE; vWP=(modelMatrix*vec4(position,1.)).xyz; vWN=mat3(modelMatrix)*normal;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
    varying vec2 vE; varying vec3 vWP,vWN; uniform vec3 uSun,uSunC,uSky; uniform float uMoon;
    float sh(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
    float sn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(sh(i),sh(i+vec2(1,0)),f.x),mix(sh(i+vec2(0,1)),sh(i+vec2(1,1)),f.x),f.y); }`)
  .replace('#include <color_fragment>', `#include <color_fragment>
    vec3 Nw=normalize(vWN); float joint=0.;
    if(vE.y>1.5){ // courses of cut stone, each block its own shade, weathered from above and damp below
      vec3 T=abs(Nw.y)>.95?vec3(1.,0.,0.):normalize(cross(vec3(0.,1.,0.),Nw)); vec2 q=vec2(dot(vWP,T),abs(Nw.y)>.95?dot(vWP,cross(Nw,T)):vWP.y); float row=floor(q.y/.3), wd=.52+.2*sh(vec2(row,3.)); vec2 g=vec2(q.x/wd+.5*mod(row,2.)+sh(vec2(row,9.))*.3,q.y/.3), id=floor(g), f=abs(fract(g)-.5)*vec2(wd,.3); float px=length(fwidth(q)), fade=smoothstep(.16,.03,px);
      float t=sh(id); joint=max(smoothstep(.024+px,.008,wd*.5-f.x),smoothstep(.024+px,.008,.15-f.y))*fade; float patchy=sn(q*.55)*.6+sn(q*1.9+7.)*.4;
      diffuseColor.rgb*=.84+(t-.5)*.34*fade+(sn(q*9.)-.5)*.1*fade+(patchy-.5)*.34; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*(t>.6?vec3(1.05,.98,.88):vec3(.94,.99,1.05)),fade*.8);
      float run=smoothstep(.52,.8,sn(vec2(q.x*2.6,q.y*.22+4.)))*(1.-abs(Nw.y)); diffuseColor.rgb*=1.-run*.2;
      float damp=smoothstep(2.4,.0,vE.x+patchy*1.6-.5); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.6,.74,.46),damp*.75); diffuseColor.rgb*=1.-joint*.4; }`)
  .replace('#include <opaque_fragment>', `
    { vec3 base=diffuseColor.rgb; float land=step(.5,vE.y), h=max(vE.x,0.), day=1.-uMoon; vec2 to=normalize(uSun.xz+vec2(1e-3));
      float side=dot(normalize(Nw.xz+vec2(1e-4)),to)*(1.-abs(Nw.y)); outgoingLight*=mix(1.,mix(.72,1.,smoothstep(-.1,1.3,h)),land);
      outgoingLight+=base*uSunC*vec3(.62,.72,.34)*.13*(.5-.5*Nw.y)*mix(.4,exp(-h*.22),land)*mix(.35,1.,day); // light thrown up by the grass
      outgoingLight+=base*uSky*(.1+.1*Nw.y+.05*side); outgoingLight+=base*uSunC*.045*max(side,0.); }
    #include <opaque_fragment>`); };
// Gathers many small shapes into a few big meshes, split into tiles of land so
// that whatever is out of view costs nothing.
export class Solid {
  constructor(tile = 36) { this.tile = tile; this.afloat = tile > 1e5; this.g = new Map(); this.lit = new Map(); }
  put(geo, color, m, lit, stone) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(m); g.deleteAttribute('uv'); const n = g.attributes.position.count, c = C(color), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (!lit) { const E = new Float32Array(n * 2), q = g.attributes.position.array, e = m.elements, one = this.afloat ? 0 : hAt(e[12], e[14]), wide = Math.abs(e[0]) + Math.abs(e[8]) + Math.abs(e[2]) + Math.abs(e[10]) > 3; if (!this.afloat) for (let i = 0; i < n; i++) { E[i * 2] = Math.min(12, q[i * 3 + 1] - (wide || stone ? hAt(q[i * 3], q[i * 3 + 2]) : one)); E[i * 2 + 1] = stone ? 2 : 1; } g.setAttribute('aE', new THREE.BufferAttribute(E, 2)); }
    const e = m.elements, k = Math.round(e[12] / this.tile) + ',' + Math.round(e[14] / this.tile), to = lit ? this.lit : this.g; to.has(k) ? to.get(k).push(g) : to.set(k, [g]);
  }
  mesh() { const grp = new THREE.Group(); for (const l of this.g.values()) { const m = new THREE.Mesh(mergeGeometries(l), solidMat); m.castShadow = m.receiveShadow = true; grp.add(m); } for (const l of this.lit.values()) grp.add(new THREE.Mesh(mergeGeometries(l), windowMat)); return grp; }
}
