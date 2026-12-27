import * as THREE from 'three';
import { C, ss } from './util.js';
import { light } from './light.js';
import { X0, Z0, W, D, RUNS, TARN, lakeEdge } from './land.js';
import { LAND_GLSL } from './grass.js';
import { GUST } from './wind.js';
import { uMirror } from './mirror.js';
import { uBoats } from './boats.js';
const HEAD = `${GUST} uniform vec3 uSun,uSunC,uSky,uFog,uDeep,uShal,uZen,uHor; uniform float uFogD; varying vec3 vP; varying vec4 vF;`;
const FINISH = `c=mix(uFog,c,exp(-pow(D*uFogD,2.))); gl_FragColor=vec4(c,1.);`;
export function buildWater(tex) {
  const grp = new THREE.Group(), uni = { ...light, ...tex, uDeep: { value: C('#2f7f9e') }, uShal: { value: C('#6cc3bd') }, uY: { value: 0 } }, VS = 'attribute vec4 flow; attribute float fade; varying float vE; varying vec3 vP; varying vec4 vF; void main(){ vP=(modelMatrix*vec4(position,1.)).xyz; vF=flow; vE=fade; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }';
  const still = (y) => new THREE.ShaderMaterial({ uniforms: { ...uni, ...uMirror, uBoats, uY: { value: y } }, vertexShader: VS, fragmentShader: `${HEAD} ${LAND_GLSL} uniform float uY,uMir; uniform sampler2D tMirror; uniform mat4 uMirM; uniform vec4 uBoats[4];
    void main(){ float dep=uY-ground(vP.xz); float w=gn(vP.xz*vec2(.35,1.1)+uTime*.25)*.6+gn(vP.xz*vec2(.9,2.6)-uTime*.3)*.4; vec3 V=cameraPosition-vP; float D=length(V); V/=D;
      vec3 c=mix(uShal,uDeep,smoothstep(.0,2.4,dep+(w-.5)*.5))*(uSunC*.2+uSky*.62); vec3 n=normalize(vec3((w-.5)*.22,1.,(gn(vP.xz*.8+9.)-.5)*.3)); vec3 r=reflect(-V,n); float fr=pow(1.-max(V.y,0.),3.); float wake=0.; if(uY<1.) for(int i=0;i<4;i++){ vec4 b=uBoats[i]; vec2 q=vP.xz-b.xy; float big=i==0?1.:.42, al=-dot(q,b.zw)/big, ac=abs(dot(q,vec2(-b.w,b.z)))/big; float arm=smoothstep(.5,.05,abs(ac-(.75+al*.24))-.02*al)*smoothstep(-3.6,-1.5,al)*smoothstep(17.,3.,al); float trail=smoothstep(.85,.2,ac)*smoothstep(1.8,3.8,al)*smoothstep(14.,4.,al); float br=gn(vP.xz*3.2+uTime*.4); wake=max(wake,max(arm*smoothstep(.3,.62,br+arm*.18),trail*smoothstep(.42,.66,br))); n.xz+=vec2(sin(al*2.6-uTime*2.))*.05*arm; }
      if(uMir>.5&&uY<1.){ vec4 m=uMirM*vec4(vP.x,uY,vP.z,1.); vec2 uv=m.xy/m.w+vec2((gn(vP.xz*vec2(.7,3.)+uTime*.3)-.5)*.02,(gn(vP.xz*vec2(.5,3.6)-uTime*.45)-.5)*.075+(w-.5)*.03)*min(1.,6./D+.15)+n.xz*.05*min(1.,8./D); vec3 rf=texture2D(tMirror,clamp(uv,vec2(.002),vec2(.998))).rgb; c=mix(c,rf*vec3(.9,.97,1.),clamp(.2+fr*.95,0.,.88)*smoothstep(.02,.5,dep)); fr=0.; } c=mix(c,mix(uHor,uZen,pow(clamp(r.y,0.,1.),.55)),fr*.72); c*=.9+.2*w;
      c+=uSunC*pow(max(dot(r,uSun),0.),90.)*.8*step(.45,w); float sh=smoothstep(.16,.04,dep+sin(uTime*.7+vP.x*.6)*.03)*step(.38,gn(vP.xz*2.4+uTime*.2)); float s2=smoothstep(.035,0.,abs(dep-.42-.07*sin(uTime*.5+vP.x*.2)))*step(.55,gn(vP.xz*1.3)); c=mix(c,(uSunC*.36+uSky*.6)*1.02,max(max(sh,s2*.6),wake*.95)*.85); ${FINISH} }` });
  const flat = (x, z, w, d, y) => { const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); g.setAttribute('flow', new THREE.BufferAttribute(new Float32Array(16), 4)); const m = new THREE.Mesh(g, still(y)); m.position.set(x, y, z); grp.add(m); return m; };
  const lake = flat(5, 22, 134, 84, 0); flat(TARN.x, TARN.z, 34, 28, TARN.y);
  // running water: a ribbon laid along each course, x across, y distance, z steepness
  const mat = new THREE.ShaderMaterial({ uniforms: uni, side: THREE.DoubleSide, transparent: true, vertexShader: VS, fragmentShader: `${HEAD} varying float vE;
    void main(){ float st=clamp(vF.z,0.,1.),sp=1.1+st*2.6; vec2 u=vec2(vF.x*vF.w,vF.y); float a=gn(vec2(u.x*2.2,u.y*mix(.8,.35,st)-uTime*sp)),b=gn(vec2(u.x*5.,u.y*mix(1.9,.7,st)-uTime*sp*1.5)),w=a*.6+b*.4; vec3 V=cameraPosition-vP; float D=length(V); V/=D; vec3 up=normalize(vec3((w-.5)*.4,1.,(b-.5)*.4));
      vec3 c=mix(uShal,uDeep,.45*(1.-abs(vF.x)))*(uSunC*.2+uSky*.62)*(.86+.3*w); vec3 r=reflect(-V,up); c=mix(c,mix(uHor,uZen,pow(clamp(r.y,0.,1.),.55)),pow(1.-max(V.y,0.),3.)*.55); c+=uSunC*pow(max(dot(r,uSun),0.),60.)*.5;
      float edge=smoothstep(.72,.95,abs(vF.x)+(b-.5)*.35), foam=max(edge*.8*step(.4,a),smoothstep(mix(.78,.3,st),mix(.84,.42,st),w)*mix(.7,1.,st)); c=mix(c,(uSunC*.36+uSky*.62)*1.04,foam); ${FINISH} gl_FragColor.a=1.-smoothstep(0.,1.,vE+(w-.5)*.5*step(.01,vE)); }` });
  for (const r of RUNS) { const P = r.path, pos = [], fl = [], ix = [], fa = []; let L = 0; P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1; if (i) L += Math.hypot(p.x - P[i - 1].x, p.y - P[i - 1].y, p.z - P[i - 1].z); const st = Math.min(1, Math.max(0, (a.y - b.y) / l - 0.12) * 1.6); for (const s of [-1, -0.33, 0.33, 1]) { pos.push(p.x - (dz / l) * s * r.w * 1.04, p.y + st * 0.12, p.z + (dx / l) * s * r.w * 1.04); fl.push(s, L, st, r.w); fa.push(ss(1.2, -1.6, lakeEdge(p.x, p.z))); } if (i) for (let k = 0; k < 3; k++) { const q = i * 4 + k; ix.push(q - 4, q - 3, q, q - 3, q + 1, q); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('flow', new THREE.Float32BufferAttribute(fl, 4)); g.setAttribute('fade', new THREE.Float32BufferAttribute(fa, 1)); g.setIndex(ix); const m = new THREE.Mesh(g, mat); grp.add(m); }
  return { group: grp, lake };
}
