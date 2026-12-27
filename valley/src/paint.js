import * as THREE from 'three';
import { light } from './light.js';

// Finishes the 3D view like a drawing: soft pencil outlines in a warm brown, and a
// little glow. No filter ever blurs the picture: what is drawn stays sharp.
export const STYLES = { film: { name: 'Hand drawn' } };

const NOISE = `float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return ns(p)*.5+ns(p*2.1+7.)*.27+ns(p*4.3+3.)*.15+ns(p*8.7)*.08; }
float lum(vec3 c){ return dot(c,vec3(.299,.587,.114)); }
vec3 sat(vec3 c,float s){ return mix(vec3(lum(c)),c,s); }`;
const FS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';

export class Painter {
  constructor(renderer) {
    this.r = renderer; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.add(this.quad);
    const U = this.u = { tSrc: { value: null }, tDepth: { value: null }, tBase: { value: null }, tInk: { value: null }, uPx: { value: new THREE.Vector2() }, uAsp: { value: 1.5 }, uNF: { value: new THREE.Vector2(0.1, 1500) }, uDark: { value: 0 }, uT: { value: 0 }, uExp: { value: 1 }, uInv: { value: new THREE.Matrix4() }, uEye: { value: new THREE.Vector3() }, uMist: light.uMist, uMistC: { value: new THREE.Color() }, uTime: light.uTime };
    const mk = (body, extra = {}) => new THREE.ShaderMaterial({ uniforms: { ...U, ...extra }, vertexShader: FS, depthTest: false, depthWrite: false, fragmentShader: `varying vec2 vUv; uniform sampler2D tSrc,tDepth,tBase,tInk; uniform vec2 uPx,uNF; uniform float uAsp,uDark,uT,uExp; ${NOISE}\n${body}` });
    this.m = {
      base: mk(`uniform mat4 uInv; uniform vec3 uEye,uMistC; uniform float uMist,uTime; void main(){ vec3 c=texture2D(tSrc,vUv).rgb; float veil=0.; if(uMist>.005){ vec4 w=uInv*vec4(vUv*2.-1.,texture2D(tDepth,vUv).r*2.-1.,1.); vec3 p=w.xyz/w.w-uEye; float L=length(p); p/=L; L=min(L,420.); float k=.34, a=k*p.y, y=max(uEye.y,0.); float m=.03*exp(-k*y)*(abs(a)<1e-4?L:(1.-exp(-a*L))/a); vec2 q=(uEye+p*min(L,60.)).xz; m*=.45+1.1*fb(q*.07+vec2(uTime*.03,0.)); veil=(1.-exp(-m*uMist))*.86; c=mix(c,uMistC,veil); } c*=uExp; c=max(c,0.); c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); c=pow(clamp(c,0.,1.),vec3(1./2.2)); float z=texture2D(tDepth,vUv).r; float d=uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x)); d=mix(d,uNF.y,smoothstep(.12,.6,veil)); gl_FragColor=vec4(c,clamp(log2(1.+d)/10.,0.,1.)); }`),
      film: mk(`float dep(vec2 u){ return texture2D(tBase,u).a; }
        void main(){ vec4 b=texture2D(tBase,vUv); vec3 c=b.rgb; float d0=b.a; vec2 q=uPx*max(1.,.0011/uPx.y);
        // pencil: where one thing stands in front of another, lighter with distance
        float dd=abs(dep(vUv+vec2(q.x,0.))+dep(vUv-vec2(q.x,0.))-2.*d0)+abs(dep(vUv+vec2(0.,q.y))+dep(vUv-vec2(0.,q.y))-2.*d0); vec3 l=texture2D(tBase,vUv-vec2(q.x,0.)).rgb,r=texture2D(tBase,vUv+vec2(q.x,0.)).rgb,u=texture2D(tBase,vUv+vec2(0.,q.y)).rgb,d=texture2D(tBase,vUv-vec2(0.,q.y)).rgb;
        float near=smoothstep(.86,.34,d0); float ln=smoothstep(.0035,.014,dd); ln=max(ln,smoothstep(.16,.42,length(l-r)+length(u-d))*.55*smoothstep(.62,.3,d0)); ln*=mix(.22,1.,near)*smoothstep(.55,1.,min(texture2D(tSrc,vUv).a,min(min(texture2D(tSrc,vUv+vec2(q.x,0.)).a,texture2D(tSrc,vUv-vec2(q.x,0.)).a),min(texture2D(tSrc,vUv+vec2(0.,q.y)).a,texture2D(tSrc,vUv-vec2(0.,q.y)).a))))*(.72+.28*ns(vUv/uPx*.11)); if(d0>.995)ln=0.;
        c=mix(c,c*vec3(.4,.3,.27)+vec3(.05,.025,.02),ln*.74);
        vec3 gl=vec3(0.); for(int k=3;k<7;k++)gl+=max(textureLod(tBase,vUv,float(k)).rgb-.7,0.); c+=gl*mix(.05,.2,uDark)*(1.-c*.7);
        c=mix(c,c*c*(3.-2.*c),.14); c+=mix(vec3(.012,.008,.02),vec3(.012,.008,-.008),smoothstep(.2,.8,lum(c))); gl_FragColor=vec4(clamp(c,0.,1.),1.); }`),
      copy: mk('void main(){ gl_FragColor=vec4(texture2D(tInk,vUv).rgb,1.); }'),
    };
  }

  size(w, h) {
    if (this.w === w && this.h === h) return; this.w = w; this.h = h; for (const t of Object.values(this.t || {})) t.dispose();
    const T = (o = {}) => new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, ...o }), half = { type: THREE.HalfFloatType };
    this.t = { src: T({ ...half, depthBuffer: true, samples: 4, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) }), base: T({ ...half, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), out: T() };
    this.u.uPx.value.set(1 / w, 1 / h); this.u.uAsp.value = w / h;
  }

  pass(m, to) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.qs, this.cam); }

  // paints into this.t.out, and onto the screen when asked
  render(scene, camera, id, { w, h, screen = true, dark = 0, exposure = 1 }) {
    this.size(w, h); const { r, t, m, u } = this, S = STYLES[id]; r.autoClear = true; u.uNF.value.set(camera.near, camera.far); u.uDark.value = dark; u.uInv.value.copy(camera.matrixWorld).multiply(camera.projectionMatrixInverse); u.uEye.value.copy(camera.position); u.uMistC.value.copy(light.uFog.value).lerp(light.uLit.value, 0.4).multiplyScalar(0.95); u.uExp.value = exposure;
    r.setRenderTarget(t.src); r.render(scene, camera); u.tSrc.value = t.src.texture; u.tDepth.value = t.src.depthTexture; this.pass(m.base, t.base); u.tBase.value = t.base.texture; u.tInk.value = t.base.texture;
    if (S) {
      this.pass(m.film, t.out);
      u.tInk.value = t.out.texture;
    }
    if (screen) this.pass(m.copy, null); r.setRenderTarget(null);
  }
}
