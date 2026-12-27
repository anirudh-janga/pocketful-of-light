import * as THREE from 'three';
import { light } from '../light.js';
import { C, dice } from '../util.js';
// Things that drift down through the air round the camera: snow, petals or
// autumn leaves. They wrap round a box that moves with you, so there are always some.
export function drift(scene, { n = 900, colours = ['#ffffff'], size = 0.03, fall = 0.5, sway = 0.5, box = 26, flat = false } = {}) {
  const { rnd } = dice(613), g = new THREE.InstancedBufferGeometry(), p = new Float32Array(n * 4), c = new Float32Array(n * 3), cs = colours.map(C);
  for (let i = 0; i < n; i++) { p.set([rnd() * box, rnd() * box, rnd() * box, rnd()], i * 4); const k = cs[i % cs.length]; c.set([k.r, k.g, k.b], i * 3); }
  g.index = new THREE.BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setAttribute('iP', new THREE.InstancedBufferAttribute(p, 4)); g.setAttribute('iC', new THREE.InstancedBufferAttribute(c, 3)); g.instanceCount = n;
  const eye = { value: new THREE.Vector3() }, m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uEye: eye, uTime: light.uTime, uSunC: light.uSunC, uSky: light.uSky }, defines: flat ? { LEAF: 1 } : {},
    vertexShader: `attribute vec4 iP; attribute vec3 iC; uniform vec3 uEye; uniform float uTime; varying vec2 vQ; varying vec3 vC; varying float vA; const float B=${box.toFixed(1)};
      void main(){ float s=iP.w*6.28; vec3 q=iP.xyz; q.y-=uTime*${fall.toFixed(2)}*(.7+.6*iP.w); q.x+=uTime*.35+sin(uTime*(.5+iP.w)+s)*${sway.toFixed(2)}; q.z+=uTime*.12+cos(uTime*(.4+iP.w*.7)+s*2.)*${sway.toFixed(2)}; q=mod(q-uEye+B*.5,B)-B*.5; float D=length(q); vA=smoothstep(B*.5,B*.32,D)*smoothstep(.5,1.6,D);
      float r=${size.toFixed(3)}*(.6+.8*fract(iP.w*7.)); vec4 mv; vQ=position.xy;
      #ifdef LEAF
        float a=uTime*(1.+iP.w*2.)+s; vec3 e=vec3(position.x*cos(a),position.y*sin(a*.7),position.x*sin(a)+position.y*cos(a*.7)*.6); mv=viewMatrix*vec4(uEye+q+e*r,1.);
      #else
        mv=viewMatrix*vec4(uEye+q,1.); mv.xy+=position.xy*max(r,-mv.z*.0011);
      #endif
        vC=iC; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 uSunC,uSky; varying vec2 vQ; varying vec3 vC; varying float vA; void main(){
      #ifdef LEAF
        if(abs(vQ.y)>.75*(1.-vQ.x*vQ.x)) discard; float a=vA;
      #else
        float a=smoothstep(1.,.35,length(vQ))*vA*.9;
      #endif
      gl_FragColor=vec4(vC*(uSunC*.24+uSky*.62),a); }` }), o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 7; scene.add(o);
  return { mesh: o, follow: (p) => eye.value.copy(p) };
}
