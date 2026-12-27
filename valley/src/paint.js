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

// how a picture is developed for the hour: `lamp` is how brightly the lamps burn, from 0 by day
export const develop = (lamp) => ({ exposure: 0.92 - 0.15 * Math.max(0, 1 - lamp / 0.6), day: Math.max(0, 1 - lamp / 0.9), dark: Math.min(1, lamp / 2.2) });
export class Painter {
  constructor(renderer) {
    this.r = renderer; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.add(this.quad);
    const U = this.u = { tSrc: { value: null }, tDepth: { value: null }, tBase: { value: null }, tInk: { value: null }, uPx: { value: new THREE.Vector2() }, uAsp: { value: 1.5 }, uNF: { value: new THREE.Vector2(0.1, 1500) }, uDark: { value: 0 }, uDay: { value: 0 }, uT: { value: 0 }, uExp: { value: 1 }, uWhole: { value: 1 }, uFocus: { value: 10 }, uSoft: { value: 0 }, uInv: { value: new THREE.Matrix4() }, uEye: { value: new THREE.Vector3() }, uMist: light.uMist, uMistC: { value: new THREE.Color() }, uTime: light.uTime };
    U.uClouds = { value: 1 }; U.tAO = { value: null }; U.uAO = { value: 1 }; U.uR = { value: 1 }; U.uTan = { value: new THREE.Vector2() }; U.uOff = { value: new THREE.Vector2() }; const mk = (body, extra = {}) => new THREE.ShaderMaterial({ uniforms: { ...U, ...extra }, vertexShader: FS, depthTest: false, depthWrite: false, fragmentShader: `varying vec2 vUv; uniform sampler2D tSrc,tDepth,tBase,tInk; uniform vec2 uPx,uNF; uniform float uAsp,uDark,uDay,uT,uExp,uWhole,uFocus,uSoft; ${NOISE}\n${body}` });
    this.m = {
      // how much of the sky each spot can see: ten looks around it, at half size, then smoothed
      ao: mk(`uniform vec2 uTan,uOff; uniform float uR; float zed(vec2 u){ float z=texture2D(tDepth,u).r; return uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x)); } vec3 at(vec2 u){ float d=zed(u); return vec3(((u*2.-1.)*uTan+uOff)*d,-d); }
        void main(){ float d0=zed(vUv); if(d0>90.){ gl_FragColor=vec4(1.,d0,0.,1.); return; } vec3 p=at(vUv); vec2 e=uPx*2.; vec3 rx=at(vUv+vec2(e.x,0.))-p, lx=p-at(vUv-vec2(e.x,0.)), uy=at(vUv+vec2(0.,e.y))-p, dy=p-at(vUv-vec2(0.,e.y)); vec3 n=normalize(cross(abs(rx.z)<abs(lx.z)?rx:lx,abs(uy.z)<abs(dy.z)?uy:dy));
          float R=mix(.55*uR,1.5,smoothstep(4.,30.,d0)), a=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))*6.283, o=0.; vec2 s=R/(d0*uTan)*.5; for(int i=0;i<10;i++){ a+=2.39996; float f=(float(i)+.6)/10.; vec3 v=at(vUv+vec2(cos(a),sin(a))*s*f)-p; float l=length(v); o+=max(dot(v/max(l,1e-4),n)-.12,0.)*smoothstep(R*1.6,R*.4,l); } gl_FragColor=vec4(mix(clamp(1.-o*.21,0.,1.),1.,smoothstep(55.,90.,d0)),d0,0.,1.); }`),
      even: mk(`void main(){ vec2 c=texture2D(tInk,vUv).rg; float s=0.,w=0.; for(int j=-2;j<2;j++)for(int i=-2;i<2;i++){ vec2 q=texture2D(tInk,vUv+(vec2(float(i),float(j))+.5)*uPx*2.).rg; float k=1./(1.+abs(q.g-c.g)*24./(1.+c.g*.12)); s+=q.r*k; w+=k; } gl_FragColor=vec4(s/w,c.g,0.,1.); }`),
      base: mk(`uniform mat4 uInv; uniform vec3 uEye,uMistC; uniform float uMist,uTime,uAO,uClouds; uniform sampler2D tAO; void main(){ vec3 c=texture2D(tSrc,vUv).rgb; float veil=0.; if(uAO>.01){ float ao=mix(1.,texture2D(tAO,vUv).r,uAO); c*=mix(vec3(.3,.31,.42),vec3(1.),ao); }
        // shadows of clouds, drifting over the land
        float zz=texture2D(tDepth,vUv).r; if(uDay>.01&&zz<.99999){ vec4 w=uInv*vec4(vUv*2.-1.,zz*2.-1.,1.); vec2 g=w.xz/w.w; float cl=ns(g*.021+vec2(uTime*.011,uTime*.004))*.62+ns(g*.055+vec2(uTime*.017,0.)+4.)*.38; c*=mix(vec3(1.),vec3(.72,.77,.86),smoothstep(.52,.64,cl)*uDay*uClouds*.8); }
        if(uMist>.005){ vec4 w=uInv*vec4(vUv*2.-1.,texture2D(tDepth,vUv).r*2.-1.,1.); vec3 p=w.xyz/w.w-uEye; float L=length(p); p/=L; L=min(L,420.); float k=.34, a=k*p.y, y=max(uEye.y,0.); float m=.03*exp(-k*y)*(abs(a)<1e-4?L:(1.-exp(-a*L))/a); vec2 q=(uEye+p*min(L,60.)).xz; m*=.45+1.1*fb(q*.07+vec2(uTime*.03,0.)); veil=(1.-exp(-m*uMist))*.86; c=mix(c,uMistC,veil); } c*=uExp; c=max(c,0.); c+=uDay*.035*c/(c+.05); c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); c=pow(clamp(c,0.,1.),vec3(1./2.2)); float z=texture2D(tDepth,vUv).r; float d=uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x)); d=mix(d,uNF.y,smoothstep(.12,.6,veil)); gl_FragColor=vec4(c,clamp(log2(1.+d)/10.,0.,1.)); }`),
      film: mk(`float dep(vec2 u){ return texture2D(tBase,u).a; }
        void main(){ vec4 b=texture2D(tBase,vUv); vec3 c=b.rgb; float d0=b.a; vec2 q=uPx*max(1.,.0011*uWhole/uPx.y);
        // pencil: where one thing stands in front of another, lighter with distance
        float dd=abs(dep(vUv+vec2(q.x,0.))+dep(vUv-vec2(q.x,0.))-2.*d0)+abs(dep(vUv+vec2(0.,q.y))+dep(vUv-vec2(0.,q.y))-2.*d0); vec3 l=texture2D(tBase,vUv-vec2(q.x,0.)).rgb,r=texture2D(tBase,vUv+vec2(q.x,0.)).rgb,u=texture2D(tBase,vUv+vec2(0.,q.y)).rgb,d=texture2D(tBase,vUv-vec2(0.,q.y)).rgb;
        float near=smoothstep(.86,.34,d0); float ln=smoothstep(.0035,.014,dd); ln=max(ln,smoothstep(.16,.42,length(l-r)+length(u-d))*.55*smoothstep(.62,.3,d0)); ln*=mix(.22,1.,near)*smoothstep(.55,1.,min(texture2D(tSrc,vUv).a,min(min(texture2D(tSrc,vUv+vec2(q.x,0.)).a,texture2D(tSrc,vUv-vec2(q.x,0.)).a),min(texture2D(tSrc,vUv+vec2(0.,q.y)).a,texture2D(tSrc,vUv-vec2(0.,q.y)).a))))*(.72+.28*ns(vUv/uPx*.11)); if(d0>.995)ln=0.;
        c=mix(c,c*vec3(.4,.3,.27)+vec3(.05,.025,.02),ln*.74);
        vec3 gl=vec3(0.); for(int k=3;k<7;k++)gl+=max(textureLod(tBase,vUv,float(k)).rgb-.7,0.); c+=gl*mix(.05,.2,uDark)*(1.-c*.7);
        c=mix(c,c*c*(3.-2.*c),.14+.04*uDay); c+=mix(vec3(.012,.008,.02),vec3(.012,.008,-.008),smoothstep(.2,.8,lum(c))); gl_FragColor=vec4(clamp(c,0.,1.),1.); }`),
      // soft background: a round blur that grows with the distance behind the subject
      soft: mk(`float far(vec2 u){ return exp2(texture2D(tBase,u).a*10.)-1.; } float coc(float d){ return uSoft*uWhole/uPx.y*(d>uFocus?smoothstep(.06,1.,(d-uFocus)/d):.55*smoothstep(.15,1.,(uFocus-d)/uFocus)); }
        void main(){ float d0=far(vUv),r0=coc(d0); vec3 c=texture2D(tInk,vUv).rgb; float n=1.,R=uSoft*uWhole/uPx.y; float a=h21(gl_FragCoord.xy)*.5; for(int i=1;i<64;i++){ float f=sqrt(float(i)/64.)*R; a+=2.39996; vec2 u=vUv+vec2(cos(a),sin(a))*f*uPx; float d=far(u),r=coc(d); if(d>d0)r=min(r,r0*1.6); float m=smoothstep(f-1.5,f+1.5,r); vec3 s=texture2D(tInk,u).rgb; m*=1.+2.*smoothstep(.75,1.,lum(s))*step(1.5,r0); c+=s*m; n+=m; } gl_FragColor=vec4(c/n,1.); }`),
      copy: mk('void main(){ gl_FragColor=vec4(texture2D(tInk,vUv).rgb,1.); }'),
    };
  }

  size(w, h) {
    if (this.w === w && this.h === h) return; this.w = w; this.h = h; for (const t of Object.values(this.t || {})) t.dispose();
    const T = (o = {}) => new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, ...o }), half = { type: THREE.HalfFloatType };
    this.t = { src: T({ ...half, depthBuffer: true, samples: 4, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) }), base: T({ ...half, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), out: T(), soft: T(), ...Object.fromEntries(['ao', 'ao2'].map((k) => [k, new THREE.WebGLRenderTarget(Math.ceil(w / 2), Math.ceil(h / 2), { depthBuffer: false, type: THREE.HalfFloatType })])) };
    this.u.uPx.value.set(1 / w, 1 / h); this.u.uAsp.value = w / h;
  }

  pass(m, to) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.qs, this.cam); }

  // paints into this.t.out, and onto the screen when asked
  render(scene, camera, id, { w, h, screen = true, dark = 0, day = 0, exposure = 1, whole = 1, soft = 0, focus = 10 }) {
    this.size(w, h); const { r, t, m, u } = this, S = STYLES[id]; r.autoClear = true; u.uNF.value.set(camera.near, camera.far); u.uDark.value = dark; u.uDay.value = day; u.uInv.value.copy(camera.matrixWorld).multiply(camera.projectionMatrixInverse); u.uEye.value.copy(camera.position); u.uMistC.value.copy(light.uFog.value).lerp(light.uLit.value, 0.4).multiplyScalar(0.95); u.uExp.value = exposure; u.uWhole.value = whole; u.uSoft.value = soft; u.uFocus.value = focus; this.last = t.base; u.uR.value = this.small ? 0.3 : 1;
    r.setRenderTarget(t.src); r.render(scene, camera); u.tSrc.value = t.src.texture; u.tDepth.value = t.src.depthTexture; u.uAO.value = this.plain ? 0 : 0.9; if (!this.plain) { const e = camera.projectionMatrixInverse.elements; u.uTan.value.set(e[0], e[5]); u.uOff.value.set(e[12], e[13]); this.pass(m.ao, t.ao); u.tInk.value = t.ao.texture; this.pass(m.even, t.ao2); u.tAO.value = t.ao2.texture; } this.pass(m.base, t.base); u.tBase.value = t.base.texture; u.tInk.value = t.base.texture;
    if (S) {
      this.pass(m.film, t.out);
      u.tInk.value = t.out.texture; this.last = t.out; if (soft > 0) { this.pass(m.soft, t.soft); u.tInk.value = t.soft.texture; this.last = t.soft; }
    }
    if (screen) this.pass(m.copy, null); r.setRenderTarget(null);
  }
}
