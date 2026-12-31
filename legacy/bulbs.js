import * as THREE from 'three';
import { light } from './light.js';
import { Solid, M, BOX } from './solid.js';
import { C, dice, mix } from './util.js';
// Small lights: bulbs on a wire, and fireflies. All are glowing dots that always
// face you. Where they hang and gather is lights.js.
export const { rnd, rr } = dice(91), WARM = ['#ffc45e', '#ffb84a', '#ffd382'], GAY = ['#ffc45e', '#ff8a5c', '#ffd382', '#8fd0b0', '#ffc45e', '#f59ab0'], PAPER = ['#ff7a4a', '#ffc45e']; // one set of numbers, shared with lights.js

export function dots(d, fly) { // d: x, y, z, size, r, g, b, seed
  const n = d.length / 8, g = new THREE.InstancedBufferGeometry(), buf = new THREE.InstancedInterleavedBuffer(new Float32Array(d), 8);
  g.index = new THREE.BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setAttribute('iP', new THREE.InterleavedBufferAttribute(buf, 4, 0)); g.setAttribute('iC', new THREE.InterleavedBufferAttribute(buf, 4, 4)); g.instanceCount = n;
  const m = new THREE.ShaderMaterial({ uniforms: { uTime: light.uTime, uLamp: light.uLamp, uStar: light.uStar, uFogD: light.uFogD, uSky: light.uSky, uSunC: light.uSunC }, defines: fly ? { FLY: 1 } : {}, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `attribute vec4 iP,iC; varying vec2 vQ; varying vec3 vC; varying float vA; uniform float uTime,uLamp,uStar,uFogD;
      void main(){ vec3 p=iP.xyz; float s=iC.w, r=iP.w, on;
      #ifdef FLY
        p+=vec3(sin(uTime*.31+s*7.)*.5+sin(uTime*.83+s*3.)*.16, sin(uTime*.57+s*5.)*.17+sin(uTime*1.3+s)*.05, cos(uTime*.27+s*9.)*.5+cos(uTime*.71+s*4.)*.16);
        float b=sin(uTime*(.9+fract(s*3.7)*.7)+s*11.); on=smoothstep(.0,.75,b)*smoothstep(.12,.55,uStar);
      #else
        on=smoothstep(.35,1.6,uLamp)*(.92+.08*sin(uTime*1.7+s*9.));
      #endif
        vec4 mv=viewMatrix*modelMatrix*vec4(p,1.); float D=length(mv.xyz), w=max(r,D*.0011); // far lights stay a fine point
        vA=on*pow(r/w,1.3)*exp(-pow(D*uFogD,2.)); vC=iC.rgb; vQ=position.xy; mv.xy+=position.xy*w*7.; mv.xyz*=1.-min(.12/D,.05); gl_Position=projectionMatrix*mv;
      #ifdef FLY
        if(on<.004) gl_Position=vec4(0.,0.,-9.,1.);
      #endif
      }`,
    fragmentShader: `varying vec2 vQ; varying vec3 vC; varying float vA; uniform vec3 uSky,uSunC;
      void main(){ float d=length(vQ)*7.; if(d>7.) discard; float core=smoothstep(1.15,.8,d), halo=pow(max(0.,1.-d/7.),2.6);
      #ifdef FLY
        gl_FragColor=vec4(vA*(vC*core*2.6+vec3(.5,.5,.2)*core+vC*halo*.5),core*vA);
      #else
        vec3 off=vC*(uSunC*.3+uSky*.4)*.8; gl_FragColor=vec4(core*mix(off,vC*2.3+.5,vA)+vC*halo*vA*.42,core);
      #endif
      }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = fly ? 4 : 6; o.layers.enable(1); return o;
}

// one string: hangs between two points, a bulb every step
export function hang(S, D, a, b, { cols = WARM, sag = 0.1, step = 0.34, size = 0.034 } = {}) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(2, Math.round(L / step)), P = (t) => [mix(a[0], b[0], t), mix(a[1], b[1], t) - Math.sin(t * Math.PI) * L * sag, mix(a[2], b[2], t)];
  for (let k = 0; k < n; k++) { const p = P(k / n), q = P((k + 1) / n), h = Math.hypot(q[0] - p[0], q[2] - p[2]); S.put(BOX, '#4a4038', M((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, -Math.atan2(q[2] - p[2], q[0] - p[0]), Math.hypot(h, q[1] - p[1]) + 0.01, 0.012, 0.012, 0, Math.atan2(q[1] - p[1], h))); if (k) { const c = C(cols[k % cols.length]); D.push(p[0], p[1] - 0.04, p[2], size, c.r, c.g, c.b, rnd()); } }
}
// strings of bulbs in a boat's own space, so they go where it goes
function aboard(list) { const S = new Solid(1e6), D = []; for (const [a, b, o] of list) hang(S, D, a, b, o); const g = new THREE.Group(); g.add(S.mesh(), dots(D)); g.traverse((c) => c.layers.enable(1)); return g; }
export const boatLights = (kind) => aboard(kind === 'sail' ? [[[0.18, 3.35, 0], [1.3, 0.45, 0], { sag: 0.03 }], [[0.18, 3.35, 0], [-1.32, 0.5, 0], { sag: 0.03 }]] : [-1, 1].map((s) => [[-2.46, 2.071, s * 0.843], [0.38, 2.071, s * 0.843], { cols: WARM, sag: 0.03, step: 0.24, size: 0.04 }]).concat([[[2.7, 2.5, 0], [0.62, 3.0, 0], { cols: GAY, sag: 0.08, size: 0.04 }]]));
