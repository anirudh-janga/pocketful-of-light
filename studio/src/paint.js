import * as THREE from 'three';

// Finishes the 3D view like a frame of hand-painted animation: backgrounds are
// smoothed into flat patches of paint, near things get fine lines in a darker
// shade of their own colour, and bright things glow a little.
export const STYLES = { film: { name: 'Hand-painted animation' } };

const NOISE = `float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return ns(p)*.5+ns(p*2.1+7.)*.27+ns(p*4.3+3.)*.15+ns(p*8.7)*.08; }
float lum(vec3 c){ return dot(c,vec3(.299,.587,.114)); }
vec3 sat(vec3 c,float s){ return mix(vec3(lum(c)),c,s); }`;
const FS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';

export class Painter {
  constructor(renderer) {
    this.r = renderer; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.add(this.quad);
    const U = this.u = { tSrc: { value: null }, tDepth: { value: null }, tBase: { value: null }, tTen: { value: null }, tKuw: { value: null }, tInk: { value: null }, uPx: { value: new THREE.Vector2() }, uAsp: { value: 1.5 }, uNF: { value: new THREE.Vector2(0.1, 1500) }, uDark: { value: 0 }, uT: { value: 0 }, uExp: { value: 1 }, uFa: { value: new THREE.Vector2() }, uFb: { value: new THREE.Vector2() }, uFr: { value: 0.1 } };
    const mk = (body, extra = {}) => new THREE.ShaderMaterial({ uniforms: { ...U, ...extra }, vertexShader: FS, depthTest: false, depthWrite: false, fragmentShader: `varying vec2 vUv; uniform sampler2D tSrc,tDepth,tBase,tTen,tKuw,tInk; uniform vec2 uPx,uNF; uniform float uAsp,uDark,uT,uExp; ${NOISE}\n${body}` });
    this.m = {
      base: mk(`void main(){ vec3 c=texture2D(tSrc,vUv).rgb*uExp; c=max(c,0.); c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); c=pow(clamp(c,0.,1.),vec3(1./2.2)); float z=texture2D(tDepth,vUv).r; float d=uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x)); gl_FragColor=vec4(c,clamp(log2(1.+d)/10.,0.,1.)); }`),
      tensor: mk(`vec4 g(vec2 o){ return texture2D(tBase,vUv+o*uPx*1.5); } void main(){ vec3 x=(g(vec2(1,-1))+2.*g(vec2(1,0))+g(vec2(1,1))-g(vec2(-1,-1))-2.*g(vec2(-1,0))-g(vec2(-1,1))).rgb,y=(g(vec2(-1,1))+2.*g(vec2(0,1))+g(vec2(1,1))-g(vec2(-1,-1))-2.*g(vec2(0,-1))-g(vec2(1,-1))).rgb; gl_FragColor=vec4(dot(x,x),dot(y,y),dot(x,y),1.); }`),
      smooth: mk(`void main(){ vec4 s=vec4(0.); for(int j=-4;j<=4;j++)for(int i=-4;i<=4;i++){ vec2 o=vec2(i,j); s+=texture2D(tTen,vUv+o*uPx*2.2)*exp(-dot(o,o)/9.); } gl_FragColor=vec4(s.rgb/s.a,1.); }`),
      kuw: mk(`uniform float uR; void main(){ vec3 t=texture2D(tTen,vUv).rgb; float k=sqrt(max((t.x-t.y)*(t.x-t.y)+4.*t.z*t.z,0.)); float l1=.5*(t.x+t.y+k),l2=.5*(t.x+t.y-k); vec2 d=vec2(l1-t.x,-t.z); d=length(d)>1e-5?normalize(d):vec2(0.,1.); float A=l1+l2>1e-6?(l1-l2)/(l1+l2):0.; float a=uR*(1.+A*.9),b=uR/(1.+A*.9);
        vec4 m[8]; vec3 s[8]; for(int i=0;i<8;i++){ m[i]=vec4(0.); s[i]=vec3(0.); } 
        for(int j=-4;j<=4;j++)for(int i=-4;i<=4;i++){ vec2 q=vec2(i,j)/4.; float r=dot(q,q); if(r>1.05)continue; vec2 o=q*vec2(a,b); o=vec2(d.x*o.x-d.y*o.y,d.y*o.x+d.x*o.y); vec3 c=texture2D(tBase,vUv+o*uPx).rgb; float g=exp(-2.*r); float an=(atan(q.y,q.x+1e-5)/6.28318+1.)*8.; if(r<.01){ for(int n=0;n<8;n++){ m[n]+=vec4(c,1.)*.125; s[n]+=c*c*.125; } } else { int n=int(floor(an))%8,n1=(n+1)%8; float f=fract(an),w=g*(1.-f); m[n]+=vec4(c*w,w); s[n]+=c*c*w; w=g*f; m[n1]+=vec4(c*w,w); s[n1]+=c*c*w; } }
        vec4 o=vec4(0.); for(int n=0;n<8;n++){ vec3 c=m[n].rgb/max(m[n].a,1e-5); vec3 v=abs(s[n]/max(m[n].a,1e-5)-c*c); float w=1./(1.+pow(900.*(v.r+v.g+v.b),3.)); o+=vec4(c*w,w); } gl_FragColor=vec4(o.rgb/o.a,1.); }`, { uR: { value: 5 } }),
// a background painter's sheet with a crisp cel over it
      film: mk(`uniform vec2 uFa,uFb; uniform float uFr; float dep(vec2 u){ return texture2D(tBase,u).a; }
        void main(){ vec2 p=vUv*vec2(uAsp,1.),ba=uFb-uFa; float fd=length(p-uFa-ba*clamp(dot(p-uFa,ba)/max(dot(ba,ba),1e-5),0.,1.)); float foc=1.-smoothstep(uFr*.5,uFr*.95,fd); vec4 b=texture2D(tBase,vUv); vec3 c=mix(texture2D(tKuw,vUv).rgb,b.rgb,foc*.85+.1);
        // fine lines in a darker shade of the same colour, near things only
        vec2 q=uPx; float d0=b.a; float dd=abs(dep(vUv+vec2(q.x,0.))+dep(vUv-vec2(q.x,0.))-2.*d0)+abs(dep(vUv+vec2(0.,q.y))+dep(vUv-vec2(0.,q.y))-2.*d0); float near=smoothstep(.72,.42,d0); float green=max(smoothstep(.02,.14,b.g-max(b.r,b.b)),smoothstep(.08,.2,b.g-b.b)*smoothstep(.62,.75,b.g/max(b.r,.01))); float ln=smoothstep(.004,.016,dd)*near*(1.-green*.9);
        vec2 g=vec2(lum(texture2D(tBase,vUv+vec2(q.x,0.)).rgb)-lum(texture2D(tBase,vUv-vec2(q.x,0.)).rgb),lum(texture2D(tBase,vUv+vec2(0.,q.y)).rgb)-lum(texture2D(tBase,vUv-vec2(0.,q.y)).rgb)); ln=max(ln,smoothstep(.3,.6,length(g))*foc*.6*(1.-green)); c=mix(c,c*c*vec3(.42,.36,.42),ln*.62*(1.-smoothstep(.78,.95,min(b.r,min(b.g,b.b)))));
        // air and light: a soft glow round bright things, warm lights, cool shadows
        vec3 gl=vec3(0.); for(int k=3;k<7;k++)gl+=max(textureLod(tBase,vUv,float(k)).rgb-.62,0.); c+=gl*mix(.075,.2,uDark)*(1.-c*.6);
        float L=lum(c); c=sat(c,1.06); c=mix(c,c*c*(3.-2.*c),.3); c+=mix(vec3(-.004,.006,.03),vec3(.022,.012,-.012),smoothstep(.15,.8,L)); c*=1.+(fb(vUv/uPx*.05)-.5)*.035; gl_FragColor=vec4(clamp(c,0.,1.),1.); }`),
      copy: mk('void main(){ gl_FragColor=vec4(texture2D(tInk,vUv).rgb,1.); }'),
    };
  }

  size(w, h) {
    if (this.w === w && this.h === h) return; this.w = w; this.h = h; for (const t of Object.values(this.t || {})) t.dispose();
    const T = (o = {}) => new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, ...o }), half = { type: THREE.HalfFloatType };
    this.t = { src: T({ ...half, depthBuffer: true, samples: 4, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) }), base: T({ ...half, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), ten: T(half), ten2: T(half), kuw: T(), out: T() };
    this.u.uPx.value.set(1 / w, 1 / h); this.u.uAsp.value = w / h;
  }

  pass(m, to) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.qs, this.cam); }

  // paints into this.t.out, and onto the screen when asked
  render(scene, camera, id, { w, h, screen = true, dark = 0, exposure = 1, focus }) {
    this.size(w, h); const { r, t, m, u } = this, S = STYLES[id]; r.autoClear = true; if (focus) { const a = w / h, P = (v) => { const q = v.clone().project(camera); return [(q.x * 0.5 + 0.5) * a, q.y * 0.5 + 0.5, q.z]; }, e = P(focus[0]), f = P(focus[1]); u.uFa.value.set(e[0], e[1]); u.uFb.value.set(...(f[2] > 1 ? e : f)); u.uFr.value = Math.min(0.5, 1.9 / (focus[0].distanceTo(camera.position) * Math.tan(camera.fov * 0.00873) * 2)); } u.uNF.value.set(camera.near, camera.far); u.uDark.value = dark; u.uExp.value = exposure;
    r.setRenderTarget(t.src); r.render(scene, camera); u.tSrc.value = t.src.texture; u.tDepth.value = t.src.depthTexture; this.pass(m.base, t.base); u.tBase.value = t.base.texture; u.tInk.value = t.base.texture;
    if (S) {
      this.pass(m.tensor, t.ten); u.tTen.value = t.ten.texture; this.pass(m.smooth, t.ten2); u.tTen.value = t.ten2.texture; m.kuw.uniforms.uR.value = (h / 900) * 2.6; this.pass(m.kuw, t.kuw); u.tKuw.value = t.kuw.texture;
      this.pass(m.film, t.out);
      u.tInk.value = t.out.texture;
    }
    if (screen) this.pass(m.copy, null); r.setRenderTarget(null);
  }
}
