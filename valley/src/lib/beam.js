import * as THREE from 'three';
import { light } from '../light.js';
// The turning light of a lighthouse: two long soft beams, seen only after dark.
export function beam(scene, x, y, z, { long = 90, wide = 7, turn = 0.42 } = {}) {
  const g = new THREE.CylinderGeometry(0.16, wide, long, 28, 1, true); g.translate(0, -long / 2, 0); g.rotateX(-Math.PI / 2); g.rotateX(0.035);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { uStar: light.uStar }, vertexShader: 'varying float vL; varying vec3 vN,vV; void main(){ vL=length(position); vec4 p=modelViewMatrix*vec4(position,1.); vN=normalMatrix*normal; vV=p.xyz; gl_Position=projectionMatrix*p; }', fragmentShader: `uniform float uStar; varying float vL; varying vec3 vN,vV; void main(){ float f=abs(dot(normalize(vN),normalize(vV))); gl_FragColor=vec4(vec3(1.,.86,.6)*pow(f,1.6)*(.34*exp(-vL*.03)+.02)*smoothstep(${long.toFixed(1)},${(long * 0.4).toFixed(1)},vL)*smoothstep(.15,.7,uStar),0.); }` });
  const o = new THREE.Group(); for (const a of [0, Math.PI]) { const b = new THREE.Mesh(g, m); b.rotation.y = a; b.renderOrder = 8; b.frustumCulled = false; o.add(b); } o.position.set(x, y, z); scene.add(o); return (t) => { o.rotation.y = t * turn; o.visible = light.uStar.value > 0.1; };
}
