import * as THREE from 'three';
import { light } from './light.js';
import { dice } from './util.js';
// Drawn cards that always face you: leaves, cloud and steam.
const { rnd, rr } = dice(7);
function atlas() {
  const c = document.createElement('canvas'), T = 256; c.width = T * 4; c.height = T; const g = c.getContext('2d');
  const leaf = (x, y, l, w, a, v) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.ellipse(0, 0, l, w, 0, 0, 7); g.fill(); g.restore(); };
  for (let k = 0; k < 150; k++) { const r = Math.sqrt(rnd()) * 88, a = rnd() * 6.3; leaf(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, rr(12, 24), rr(5, 10), rnd() * 6.3, rr(185, 255) | 0); }
  for (let k = 0; k < 26; k++) { const x = T + rr(50, 206), t = x + rr(-45, 45), h = rr(120, 235), v = rr(180, 255) | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.moveTo(x - 6, T); g.quadraticCurveTo(x - 3, T - h / 2, t, T - h); g.quadraticCurveTo(x + 7, T - h / 2, x + 7, T); g.fill(); }
  for (let k = 0; k < 46; k++) { const r = Math.sqrt(rnd()) * 66, a = rnd() * 6.3, R = rr(26, 58) * (1 - r / 130), x = 2 * T + 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r, q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, 'rgba(255,255,255,.5)'); q.addColorStop(0.6, 'rgba(255,255,255,.35)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); }
  for (let k = 0; k < 9; k++) { const x = 3 * T + rr(35, 221), y = rr(35, 200); for (let j = 0; j < 6; j++) leaf(x + Math.cos(j * 1.05) * 13, y + Math.sin(j * 1.05) * 13, 13, 9, j * 1.05, 250); leaf(x, y, 7, 7, 0, 200); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}

let ATLAS;
export class Cards {
  constructor(tile, soft, max = 0) { this.d = []; this.tile = tile; this.soft = soft; this.max = max; }
  add(x, y, z, s, n, c, rot = rnd() * 6.3, a = 1) { this.d.push([x, y, z, s, n[0], n[1], n[2], rot, c.r, c.g, c.b, a]); }
  build() {
    ATLAS ||= atlas();
    const n = this.max || this.d.length, g = new THREE.InstancedBufferGeometry(); g.index = new THREE.BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
    const buf = new THREE.InstancedInterleavedBuffer(new Float32Array(n * 12), 12); this.d.forEach((r, i) => buf.array.set(r, i * 12)); this.buf = buf; g.instanceCount = this.d.length;
    ['iP', 'iN', 'iC'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(buf, 4, i * 4)));
    const m = new THREE.ShaderMaterial({ uniforms: { ...light, uTex: { value: ATLAS }, uTile: { value: this.tile } }, transparent: !!this.soft, ...(this.soft ? { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor } : {}), depthWrite: !this.soft, defines: { [this.soft ? 'SOFT' : 'HARD']: 1, [this.tile === 1 ? 'GRASS' : 'BLOB']: 1 },
      vertexShader: `attribute vec4 iP,iN,iC; varying vec2 vUv,vQ; varying vec3 vN; varying vec4 vC; varying float vD; uniform float uTime,uTile;
      void main(){ vec2 q=position.xy; vC=iC; vN=normalize(iN.xyz); float s=iP.w;
      #ifdef GRASS
        vUv=vec2((q.x*.5+.5+uTile)*.25,q.y*.5+.5); vec4 mv=viewMatrix*vec4(iP.xyz+vec3(sin(uTime*1.3+iP.x)*.06*s*(q.y+1.),(q.y+1.)*s,0.),1.); mv.x+=q.x*s*1.2;
      #else
        float a=iN.w+(uTile<.5?sin(uTime*.9+iP.x*.7+iP.y)*.07:0.); q=mat2(cos(a),sin(a),-sin(a),cos(a))*q; vUv=vec2((position.x*.5+.5+uTile)*.25,position.y*.5+.5); vec4 mv=viewMatrix*vec4(iP.xyz,1.); mv.xy+=q*s;
      #endif
        vQ=q; vD=length(mv.xyz); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `uniform sampler2D uTex; uniform vec3 uSun,uSunC,uSky,uGnd,uFog,uLit,uShade; uniform float uFogD; varying vec2 vUv,vQ; varying vec3 vN; varying vec4 vC; varying float vD;
      void main(){ vec4 t=texture2D(uTex,vUv); vec3 n=normalize(vN); float l=dot(n,uSun);
      #ifdef SOFT
        float a=smoothstep(.2,.62,t.a)*vC.a; if(a<.01)discard; vec2 q=vQ; vec3 rt=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
        n=normalize(n*1.1+(rt*q.x+up*q.y)*.75+(t.r-.5)*.1); l=dot(n,uSun)*.7+n.y*.42; float hi=smoothstep(.12,.5,l); vec3 c=mix(uShade,uLit,hi); c=mix(c,uLit*1.06,smoothstep(.6,.95,l)); c*=vC.rgb;
        c=mix(uFog,c,exp(-pow(vD*uFogD*.4,2.))); gl_FragColor=vec4(c,a);
      #else
        if(t.a<.5)discard; float v=t.r; float d=smoothstep(.02,.3,l+(v-.86)*1.5); vec3 c=vC.rgb*(.72+.36*v)*(uSunC*d*.36+mix(uGnd,uSky,n.y*.5+.5)*vec3(.34,.31,.27)); c+=vC.rgb*uSunC*vec3(.1,.09,.0)*pow(max(0.,1.-abs(l)),3.);
        c=mix(uFog,c,exp(-pow(vD*uFogD,2.))); gl_FragColor=vec4(c,1.);
      #endif
      }` });
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; if (this.soft) o.renderOrder = 5; return (this.mesh = o);
  }
}

