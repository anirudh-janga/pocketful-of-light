import * as THREE from 'three';
import { puffPicture } from './clouds.ts';
import { light } from './light.ts';
import { GUST } from './shaders/wind.ts';
// Smoke from a chimney: soft drawn puffs, one after the other. Each rises quickly while it is hot and then ever more
// slowly, with the time to the power of two thirds (G. A. Briggs, Plume Rise, 1969), and drifts off with the wind that
// bends the grass. Where a puff is follows from the time alone.
const PUFFS = 16; // to a chimney
const LIFE = 10; // seconds until a puff has thinned out
const FLOAT = [`${PUFFS}.`, `${LIFE}.`] as const;

export interface Plume { at: readonly [x: number, y: number, z: number]; own: number }
export interface SmokeCards {
  mesh: THREE.Mesh;
  /** how strongly each chimney smokes, 0 to 1, in the order they were given */
  burn(strong: readonly number[]): void;
}

export function smokeCards(plumes: readonly Plume[]): SmokeCards {
  const g = new THREE.InstancedBufferGeometry();
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  const each = (of: (p: Plume, k: number) => readonly number[], size: number): THREE.InstancedBufferAttribute =>
    new THREE.InstancedBufferAttribute(new Float32Array(plumes.flatMap((p) => Array.from({ length: PUFFS }, (_, k) => of(p, k)).flat())), size);
  g.setAttribute('iAt', each(({ at, own }) => [...at, own], 4));
  g.setAttribute('iPuff', each((_, k) => [k], 1));
  const strong = each(() => [0], 1);
  strong.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('iStrong', strong);
  const m = new THREE.ShaderMaterial({
    uniforms: { ...light, uTex: { value: puffPicture() } }, transparent: true, depthWrite: false,
    // as with clouds, what is under it keeps its own mark for the pencil
    blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: `attribute vec4 iAt; attribute float iPuff,iStrong; varying vec2 vUv,vQ; varying float vThin,vFar;
      ${GUST}
      void main(){
        float turn=uTime/${FLOAT[1]}+iPuff/${FLOAT[0]}+iAt.w, a=fract(turn), t=a*${FLOAT[1]}, r=gh(vec2(floor(turn),iPuff+iAt.w*31.));
        vec2 across=vec2(-WIND.y,WIND.x);
        float drift=.17*t+gust(iAt.xz)*.42*smoothstep(0.,4.,t), sway=(sin(uTime*.5+iAt.w*40.-t*.9)*.05+(r-.5)*.16)*smoothstep(0.,4.,t);
        vec3 p=iAt.xyz; p.xz+=WIND*drift+across*sway; p.y+=.4*pow(t,2./3.);
        vThin=iStrong*smoothstep(0.,.02,a)*(1.-smoothstep(.25,1.,a));
        float size=(.15+.62*pow(a,.75)*(.75+.5*r))*step(.001,vThin), c=r*6.3+t*(r-.5)*.25;
        vec2 q=mat2(cos(c),sin(c),-sin(c),cos(c))*position.xy; vUv=position.xy*.5+.5; vQ=q;
        vec4 mv=viewMatrix*vec4(p,1.); mv.xy+=q*size; vFar=length(mv.xyz); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform sampler2D uTex; uniform vec3 uSun,uFog,uLit,uShade; uniform float uFogD;
      varying vec2 vUv,vQ; varying float vThin,vFar;
      void main(){ float a=smoothstep(.2,.6,texture2D(uTex,vUv).a)*vThin*.8; if(a<.004) discard;
      vec3 rt=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
      float l=dot(rt*vQ.x+up*vQ.y,uSun)*.8+vQ.y*.35;
      vec3 c=mix(uShade,uLit,smoothstep(-.3,.3,l)); c=mix(uFog,c,exp(-pow(vFar*uFogD,2.))); gl_FragColor=vec4(c,a); }`,
  });
  const mesh = new THREE.Mesh(g, m);
  // Kept in the picture when no fire burns, where it comes to nothing: made ready at the first fire, it would hold up a frame
  mesh.frustumCulled = false;
  mesh.visible = plumes.length > 0;
  mesh.renderOrder = 2; // after the clouds, which are further off
  mesh.userData.air = true;
  mesh.layers.enable(1); // it is reflected in water
  return {
    mesh,
    burn: (now) => {
      now.forEach((v, k) => {
        if (strong.getX(k * PUFFS) === Math.fround(v)) return;
        for (let i = 0; i < PUFFS; i++) strong.setX(k * PUFFS + i, v);
        strong.needsUpdate = true;
      });
    },
  };
}
