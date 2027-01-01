import * as THREE from 'three';
import { dice } from '../lib/dice.ts';
import { TAU } from '../lib/numbers.ts';
import { light } from './light.ts';
import type { Puff } from './sky.ts';
// Clouds: soft drawn cards that always face you, with one lit side and one in shade.
let kept: THREE.Texture | null = null;
/** One soft puff, for clouds and for smoke. */
export const puffPicture = (): THREE.Texture => (kept ??= painted());
function painted(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  const d = dice(7);
  for (let k = 0; k < 46; k++) {
    const r = Math.sqrt(d.next()) * 66;
    const a = d.next() * TAU;
    const [x, y, wide] = [128 + Math.cos(a) * r, 128 + Math.sin(a) * r, d.between(26, 58) * (1 - r / 130)];
    const q = g.createRadialGradient(x, y, 0, x, y, wide);
    q.addColorStop(0, 'rgba(255,255,255,.5)');
    q.addColorStop(0.6, 'rgba(255,255,255,.35)');
    q.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = q;
    g.beginPath();
    g.arc(x, y, wide, 0, 7);
    g.fill();
  }
  return new THREE.CanvasTexture(c);
}

export function cloudCards(puffs: readonly Puff[]): THREE.Mesh {
  const g = new THREE.InstancedBufferGeometry();
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setAttribute('iP', new THREE.InstancedBufferAttribute(new Float32Array(puffs.flatMap((p) => p.slice(0, 4) as number[])), 4));
  g.setAttribute('iN', new THREE.InstancedBufferAttribute(new Float32Array(puffs.flatMap((p) => [...p[4], p[5]])), 4));
  const m = new THREE.ShaderMaterial({
    uniforms: { ...light, uTex: { value: puffPicture() } }, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `attribute vec4 iP,iN; varying vec2 vUv,vQ; varying vec3 vN; varying float vD;
      void main(){ float a=iN.w; vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy; vUv=position.xy*.5+.5;
      vec4 mv=viewMatrix*vec4(iP.xyz,1.); mv.xy+=q*iP.w; vN=normalize(iN.xyz); vQ=q; vD=length(mv.xyz); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform sampler2D uTex; uniform vec3 uSun,uFog,uLit,uShade; uniform float uFogD;
      varying vec2 vUv,vQ; varying vec3 vN; varying float vD;
      void main(){ vec4 t=texture2D(uTex,vUv); float a=smoothstep(.2,.62,t.a); if(a<.01)discard;
      vec3 rt=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
      vec3 n=normalize(normalize(vN)*1.1+(rt*vQ.x+up*vQ.y)*.75+(t.r-.5)*.1); float l=dot(n,uSun)*.7+n.y*.42;
      vec3 c=mix(uShade,uLit,smoothstep(.12,.5,l)); c=mix(c,uLit*1.06,smoothstep(.6,.95,l));
      c=mix(uFog,c,exp(-pow(vD*uFogD*.4,2.))); gl_FragColor=vec4(c,a); }`,
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false;
  return mesh;
}
