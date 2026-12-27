import * as THREE from 'three';
import { isle } from './isles/here.js';
import { light } from './light.js';
import { windowMat, lampMat } from './mats.js';
import { Cards } from './cards.js';
import { C, dice, mix } from './util.js';
// The light at each hour of the day. In between, one slides into the next.
// si: strength of sun or moon, amb: of the sky, mist: low cloud over the water,
// glow: colour of the sky round the sun, moon: 1 when moonlight has taken over.
const HOURS = [
  [0, { lit: '#7f9fe0', shade: '#2c4488', sun: '#9fbcff', si: 1.0, sky: '#4c65ad', gnd: '#2f3a5c', amb: 0.95, zen: '#0c1742', hor: '#3f5a9c', fog: '#30468a', fd: 0.0026, lamp: 2.2, star: 1, mist: 0.12, glow: '#000000', moon: 1 }],
  [4.5, { lit: '#7f9fe0', shade: '#34498c', sun: '#a9bcff', si: 0.8, sky: '#5468b0', gnd: '#363f62', amb: 0.95, zen: '#14235a', hor: '#5a6cae', fog: '#40559a', fd: 0.0027, lamp: 2.1, star: 0.9, mist: 0.4, glow: '#2a1a3a', moon: 1 }],
  [5.4, { lit: '#d9a9c4', shade: '#6d6fae', sun: '#ffb0a0', si: 0.12, sky: '#8d92d0', gnd: '#6a6078', amb: 1.2, zen: '#3a4f9c', hor: '#f0a9a8', fog: '#9a93c0', fd: 0.003, lamp: 1.6, star: 0.3, mist: 1, glow: '#ff8a70', moon: 0 }],
  [6.3, { lit: '#ffd3b8', shade: '#b088b4', sun: '#ff9f6a', si: 2.9, sky: '#b8b0e0', gnd: '#a88a78', amb: 1.4, zen: '#5b83cc', hor: '#ffc79c', fog: '#e3b0a8', fd: 0.0028, lamp: 0.7, star: 0, mist: 0.95, glow: '#ff9a50', moon: 0 }],
  [7.6, { lit: '#fff0d8', shade: '#b8b6d8', sun: '#ffd9a0', si: 3.0, sky: '#b4c4ea', gnd: '#a89672', amb: 1.15, zen: '#4b90d6', hor: '#dfe6e4', fog: '#c8d4e2', fd: 0.0022, lamp: 0, star: 0, mist: 0.4, glow: '#7a5a30', moon: 0 }],
  [10, { lit: '#fffdf4', shade: '#b9cfe4', sun: '#fff1d6', si: 2.75, sky: '#b4cdec', gnd: '#a39c78', amb: 1.2, zen: '#3f8fd4', hor: '#c4e4f0', fog: '#b4d6ea', fd: 0.0017, lamp: 0, star: 0, mist: 0, glow: '#000000', moon: 0 }],
  [15, { lit: '#fffcf0', shade: '#b9cbe2', sun: '#ffefd0', si: 2.8, sky: '#b4cbea', gnd: '#a59a76', amb: 1.18, zen: '#3f8cd2', hor: '#c8e2ec', fog: '#b8d4e6', fd: 0.0017, lamp: 0, star: 0, mist: 0, glow: '#000000', moon: 0 }],
  [17.4, { lit: '#ffeac4', shade: '#c0a8c4', sun: '#ffc27a', si: 3.4, sky: '#b8b2e0', gnd: '#ae8a64', amb: 1.18, zen: '#4682cc', hor: '#ffdfa8', fog: '#e4c2a4', fd: 0.0021, lamp: 0.3, star: 0, mist: 0, glow: '#c87a30', moon: 0 }],
  [18.6, { lit: '#ffc88e', shade: '#b07aa6', sun: '#ff8a48', si: 3.4, sky: '#b8a0dc', gnd: '#b48466', amb: 1.4, zen: '#4a62b4', hor: '#ff9f62', fog: '#dc9a8a', fd: 0.002, lamp: 1.2, star: 0, mist: 0.06, glow: '#ff7a30', moon: 0 }],
  [19.4, { lit: '#f09a9a', shade: '#6d5a9c', sun: '#ff6a5a', si: 1.5, sky: '#a08cd2', gnd: '#866a80', amb: 1.5, zen: '#33408c', hor: '#f0787a', fog: '#a2709c', fd: 0.0027, lamp: 1.9, star: 0.15, mist: 0.12, glow: '#ff5a40', moon: 0 }],
  [20.2, { lit: '#8f8fd0', shade: '#3c4c94', sun: '#8a8ad8', si: 0.1, sky: '#6c7cc4', gnd: '#4a5278', amb: 1.25, zen: '#1a2a68', hor: '#8a78ba', fog: '#5a64a4', fd: 0.0027, lamp: 2.2, star: 0.6, mist: 0.14, glow: '#5a2a50', moon: 1 }],
  [21.4, { lit: '#7f9fe0', shade: '#2c4488', sun: '#9fbcff', si: 1.0, sky: '#4c65ad', gnd: '#2f3a5c', amb: 0.95, zen: '#0d1946', hor: '#415ca0', fog: '#31478a', fd: 0.0026, lamp: 2.2, star: 1, mist: 0.12, glow: '#000000', moon: 1 }],
].map(([h, T]) => [h, Object.fromEntries(Object.entries(T).map(([k, v]) => [k, typeof v === 'string' ? C(v) : v]))]);
HOURS.push([24, HOURS[0][1]]);
const now = Object.fromEntries(Object.entries(HOURS[0][1]).map(([k, v]) => [k, v.isColor ? v.clone() : v]));
const LAMP = C('#ffe0a0').multiplyScalar(1.5);
export const DAYLIGHT = now;
// where the sun is, going over by the south; the moon rises as it sets
export const sunAt = (h, v) => { const a = ((h - 5.7) / 13.4) * Math.PI; return v.set(Math.cos(a), Math.sin(a) * 0.82, 0.16 + 0.62 * Math.max(0, Math.sin(a))).normalize(); };
const moonAt = (h, v) => { const a = ((((h - 19) % 24) + 24) % 24) / 11 * Math.PI; return v.set(Math.cos(a) * 0.9, 0.24 + Math.sin(a) * 0.5, -0.62).normalize(); };
// Shadows reach R from you, and their picture is DOTS across: about 10 cm to a dot
const R = 50, DOTS = 3072;
export function buildSky(scene) {
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1000, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: light, vertexShader: 'varying vec3 vP; void main(){ vP=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform vec3 uZen,uHor,uSunP,uMoonP,uSunC,uGlow; uniform float uStar,uMoon,uTime,uAurora; varying vec3 vP; float a1(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float an(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(a1(i),a1(i+vec2(1,0)),f.x),mix(a1(i+vec2(0,1)),a1(i+vec2(1,1)),f.x),f.y); } float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
    void main(){ vec3 d=normalize(vP); float up=clamp(d.y,0.,1.); vec3 c=mix(uHor,uZen,pow(up,.55)); float s=max(dot(d,uSunP),0.), side=pow(max(dot(normalize(d.xz+1e-4),normalize(uSunP.xz)),0.),2.);
      c=mix(c,uGlow*1.15,clamp(exp(-up*4.2)*side*.85,0.,1.)*clamp(dot(uGlow,vec3(1.)),0.,1.)); c+=uGlow*pow(s,14.)*.7+uSunC*(pow(s,8.)*.07+smoothstep(.9986,.9992,s)*.8)*(1.-uMoon)*smoothstep(-.12,.02,uSunP.y);
      vec3 g=floor(d*110.); float r=h3(g); c+=uStar*step(.9915,r)*smoothstep(.45,.1,length(fract(d*110.)-.5))*(.7+.5*sin(uTime*2.+r*900.))*vec3(1.,.95,.8)*smoothstep(0.,.2,d.y); vec3 g2=floor(d*210.); float r2=h3(g2+3.), band=exp(-pow(dot(d,normalize(vec3(.35,.45,.82)))*3.2,2.)); c+=uStar*(band*.045*vec3(.8,.85,1.)+step(.985-band*.02,r2)*smoothstep(.45,.1,length(fract(d*210.)-.5))*.35);
      if(uAurora>.01&&d.y>.04){ // northern lights: hanging curtains, green below and rose above
        vec3 au=vec3(0.); for(int i=0;i<14;i++){ float h=1.+float(i)*.085, f=float(i)/13.; vec2 p=d.xz/(d.y+.1)*h; float w=(an(p*.6+uTime*.012)-.5)*2.6+(an(p*1.7-uTime*.02)-.5)*.7, x=(p.y*.55+p.x*.3+w)*.42, fold=exp(-pow(fract(x)-.5,2.)*260.)*(.35+an(p*.35+3.)*1.1), ray=.4+.9*an(vec2(p.x*9.-p.y*5.,uTime*.1)); au+=mix(vec3(.1,1.,.52),vec3(.66,.24,.9),smoothstep(.25,1.,f))*fold*ray*pow(1.-f,1.4)*.3; }
        c+=au*uAurora*smoothstep(.04,.22,d.y)*smoothstep(1.05,.7,d.y)*.95; }
      float m=dot(d,uMoonP); if(m>.99){ vec3 a=normalize(cross(uMoonP,vec3(0.,1.,0.))),b=cross(a,uMoonP); vec2 q=vec2(dot(d,a),dot(d,b))/.034; float disc=smoothstep(1.,.93,length(q)), cr=smoothstep(.34,.3,length(q-vec2(.3,.25)))+smoothstep(.22,.18,length(q+vec2(.35,.1)))+smoothstep(.16,.12,length(q-vec2(-.1,-.5))); c=mix(c,vec3(1.1,1.06,.92)*(1.-cr*.13),disc*uMoon); } c+=vec3(.5,.55,.75)*pow(max(m,0.),180.)*.3*uMoon; gl_FragColor=vec4(c,1.); }` })); dome.renderOrder = -1; dome.frustumCulled = false; scene.add(dome);
  const { rnd, rr } = dice(31), cards = new Cards(2, true), list = [], W = C('#fffaf2');
  for (let b = 0; b < 15; b++) { const an = (b / 15) * 6.283 + rr(-0.15, 0.15), R = rr(430, 560), low = true, w = rr(80, 135), h = low ? rr(52, 96) : rr(16, 24), cx = Math.cos(an) * R, cz = Math.sin(an) * R, cy = low ? rr(105, 150) : rr(230, 290), heaps = 7;
    for (let k = 0; k < heaps; k++) { const t = (k / (heaps - 1)) * 2 - 1, T = h * (1 - t * t * 0.8) * rr(0.65, 1.2), px = cx - Math.sin(an) * t * w * 0.85, pz = cz + Math.cos(an) * t * w * 0.85, col = 1 + Math.round(T / (h * 0.3)); for (let q = 0; q < col; q++) { const r = h * mix(0.42, 0.26, q / col), y = cy + (q / col) * T * 1.15; for (let j = 0; j < 7; j++) { const u = rr(-0.3, 1), a = rnd() * 6.3, e = Math.sqrt(1 - u * u); list.push([px + Math.cos(a) * e * r, Math.max(cy + r * 0.12, y + u * r), pz + Math.sin(a) * e * r, r * rr(0.5, 0.78), [Math.cos(a) * e, u + 0.15, Math.sin(a) * e]]); } } } }
  list.sort((a, b) => Math.hypot(b[0], b[2]) - Math.hypot(a[0], a[2])); for (const l of list) cards.add(l[0], l[1], l[2], l[3] * 1.5, l[4], W, rnd() * 6.3, 1); const cm = cards.build(); cm.renderOrder = 1; scene.add(cm);
  const sun = new THREE.DirectionalLight(), hemi = new THREE.HemisphereLight(); sun.castShadow = true; sun.shadow.mapSize.set(DOTS, DOTS); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.06; scene.add(sun, sun.target, hemi); for (const o of [dome, cm, sun, hemi]) o.layers.enable(1); scene.fog = new THREE.FogExp2('#fff', 0.004);
  Object.assign(sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 300 }); sun.shadow.camera.updateProjectionMatrix(); const side = new THREE.Vector3(), up = new THREE.Vector3(), f = new THREE.Vector3();
  return {
    clouds: cm,
    // sets everything to one hour of the day, 0 to 24
    set(hour) {
      hour = ((hour % 24) + 24) % 24; let k = 0; while (HOURS[k + 1][0] <= hour && k < HOURS.length - 2) k++; const [h0, A] = HOURS[k], [h1, B] = HOURS[k + 1], f = (hour - h0) / (h1 - h0), T = now; for (const q in A) if (A[q].isColor) T[q].copy(A[q]).lerp(B[q], f); else T[q] = mix(A[q], B[q], f);
      const L = light; sunAt(hour, L.uSunP.value); moonAt(hour, L.uMoonP.value); const night = T.moon > 0.5; L.uSun.value.copy(night ? L.uMoonP.value : L.uSunP.value); L.uSun.value.y = Math.max(L.uSun.value.y, 0.2); L.uSun.value.normalize(); L.uMoon.value = T.moon; L.uMist.value = T.mist; L.uGlow.value.copy(T.glow); L.uLamp.value = T.lamp; L.uAurora.value = (isle.aurora || 0) * T.star;
      L.uSunC.value.copy(T.sun).multiplyScalar(T.si); L.uLit.value.copy(T.lit).multiplyScalar(1.12); L.uShade.value.copy(T.shade).multiplyScalar(0.92); L.uSky.value.copy(T.sky).multiplyScalar(T.amb * 1.05); L.uGnd.value.copy(T.gnd).multiplyScalar(T.amb * 0.8); L.uFog.value.copy(T.fog); L.uFogD.value = T.fd; L.uZen.value.copy(T.zen); L.uHor.value.copy(T.hor); L.uStar.value = T.star;
      scene.fog.color.copy(T.fog); scene.fog.density = T.fd; sun.color.copy(T.sun); sun.intensity = T.si; hemi.color.copy(T.sky); hemi.groundColor.copy(T.gnd); hemi.intensity = T.amb * 1.25; windowMat.emissiveIntensity = T.lamp; lampMat.color.set('#efe6c8').lerp(LAMP, Math.min(1, T.lamp)); return T;
    },
    // shadows stay with the camera, moving in whole steps so their edges hold still.
    // They depend on where you stand and never on where you look, or turning your head would change them
    follow(p) { const d = light.uSun.value; side.crossVectors(THREE.Object3D.DEFAULT_UP, d).normalize(); up.crossVectors(d, side); const q = (2 * R) / DOTS, a = Math.round(p.dot(side) / q) * q, b = Math.round(p.dot(up) / q) * q, c = p.dot(d); f.set(0, 0, 0).addScaledVector(side, a).addScaledVector(up, b).addScaledVector(d, c); sun.target.position.copy(f); sun.position.copy(f).addScaledVector(d, 130); dome.position.set(p.x, 0, p.z); },
  };
}
