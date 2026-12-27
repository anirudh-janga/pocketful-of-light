import * as THREE from 'three';
import { light } from './light.js';
import { windowMat, lampMat } from './mats.js';
import { Cards } from './cards.js';
import { C, dice, mix } from './util.js';
export const TIMES = {
  Day: { dir: [0.5, 0.62, 0.55], lit: '#fffdf4', shade: '#b9cfe4', sun: '#fff1d6', si: 2.75, sky: '#b4cdec', gnd: '#a39c78', amb: 1.2, zen: '#3f8fd4', hor: '#c4e4f0', fog: '#b4d6ea', fd: 0.0017, lamp: 0, star: 0 },
};
export function buildSky(scene) {
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1000, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: light, vertexShader: 'varying vec3 vP; void main(){ vP=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform vec3 uZen,uHor,uSun,uSunC; uniform float uStar; varying vec3 vP; float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
    void main(){ vec3 d=normalize(vP); vec3 c=mix(uHor,uZen,pow(clamp(d.y,0.,1.),.55)); float s=max(dot(d,uSun),0.); c+=uSunC*(pow(s,8.)*.09+smoothstep(.9988,.9993,s)*.7); vec3 g=floor(d*110.); float r=h3(g); c+=uStar*step(.9925,r)*smoothstep(.45,.1,length(fract(d*110.)-.5))*vec3(1.,.95,.8); gl_FragColor=vec4(c,1.); }` })); dome.renderOrder = -1; dome.frustumCulled = false; scene.add(dome);
  const { rnd, rr } = dice(31), cards = new Cards(2, true), list = [], W = C('#fffaf2');
  for (let b = 0; b < 15; b++) { const an = (b / 15) * 6.283 + rr(-0.15, 0.15), R = rr(430, 560), low = true, w = rr(80, 135), h = low ? rr(52, 96) : rr(16, 24), cx = Math.cos(an) * R, cz = Math.sin(an) * R, cy = low ? rr(105, 150) : rr(230, 290), heaps = 7;
    for (let k = 0; k < heaps; k++) { const t = (k / (heaps - 1)) * 2 - 1, T = h * (1 - t * t * 0.8) * rr(0.65, 1.2), px = cx - Math.sin(an) * t * w * 0.85, pz = cz + Math.cos(an) * t * w * 0.85, col = 1 + Math.round(T / (h * 0.3)); for (let q = 0; q < col; q++) { const r = h * mix(0.42, 0.26, q / col), y = cy + (q / col) * T * 1.15; for (let j = 0; j < 7; j++) { const u = rr(-0.3, 1), a = rnd() * 6.3, e = Math.sqrt(1 - u * u); list.push([px + Math.cos(a) * e * r, Math.max(cy + r * 0.12, y + u * r), pz + Math.sin(a) * e * r, r * rr(0.5, 0.78), [Math.cos(a) * e, u + 0.15, Math.sin(a) * e]]); } } } }
  list.sort((a, b) => Math.hypot(b[0], b[2]) - Math.hypot(a[0], a[2])); for (const l of list) cards.add(l[0], l[1], l[2], l[3] * 1.5, l[4], W, rnd() * 6.3, 1); const cm = cards.build(); cm.renderOrder = 1; scene.add(cm);
  const sun = new THREE.DirectionalLight(), hemi = new THREE.HemisphereLight(); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.06; scene.add(sun, sun.target, hemi); for (const o of [dome, cm, sun, hemi]) o.layers.enable(1); scene.fog = new THREE.FogExp2('#fff', 0.004);
  const R = 34; Object.assign(sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 300 }); sun.shadow.camera.updateProjectionMatrix(); const side = new THREE.Vector3(), up = new THREE.Vector3(), f = new THREE.Vector3();
  return {
    set(T) { const L = light, d = L.uSun.value.set(...T.dir).normalize(); void d; L.uSunC.value.set(T.sun).multiplyScalar(T.si); L.uLit.value.set(T.lit).multiplyScalar(1.12); L.uShade.value.set(T.shade).multiplyScalar(0.92); L.uSky.value.set(T.sky).multiplyScalar(T.amb * 1.05); L.uGnd.value.set(T.gnd).multiplyScalar(T.amb * 0.8); L.uFog.value.set(T.fog); L.uFogD.value = T.fd; L.uZen.value.set(T.zen); L.uHor.value.set(T.hor); L.uStar.value = T.star; scene.fog.color.set(T.fog); scene.fog.density = T.fd; sun.color.set(T.sun); sun.intensity = T.si; hemi.color.set(T.sky); hemi.groundColor.set(T.gnd); hemi.intensity = T.amb * 1.25; windowMat.emissiveIntensity = T.lamp; lampMat.color.set(T.lamp > 1 ? '#ffe0a0' : '#efe6c8'); },
    // shadows stay with the camera, moving in whole steps so their edges hold still
    follow(p) { const d = light.uSun.value; side.crossVectors(THREE.Object3D.DEFAULT_UP, d).normalize(); up.crossVectors(d, side); const q = (2 * R) / 2048, a = Math.round(p.dot(side) / q) * q, b = Math.round(p.dot(up) / q) * q, c = p.dot(d); f.set(0, 0, 0).addScaledVector(side, a).addScaledVector(up, b).addScaledVector(d, c); sun.target.position.copy(f); sun.position.copy(f).addScaledVector(d, 130); dome.position.set(p.x, 0, p.z); },
  };
}
