import * as THREE from 'three';
import { light } from './light.js';
import { Solid, M, BOX, CYL } from './solid.js';
import { isle } from './isles/here.js';
import { HOMES, STATION, front } from './village.js';
import { hAt, field, dRail, dHome, dWater, PATHS, bridges, lakeEdge, darkEdge } from './land.js';
import { railAt, LOOP } from './track.js';
import { JETTY, FLEET } from './boats.js';
import { HAUNTS } from './haunts.js';
import { C, dice, mix, noise } from './util.js';
// Small lights for the evening: strings of bulbs hung about the valley, and
// fireflies over the meadows. All are glowing dots that always face you.
const { rnd, rr } = dice(91), WARM = ['#ffc45e', '#ffb84a', '#ffd382'], GAY = ['#ffc45e', '#ff8a5c', '#ffd382', '#8fd0b0', '#ffc45e', '#f59ab0'], PAPER = ['#ff7a4a', '#ffc45e'];

function dots(d, fly) { // d: x, y, z, size, r, g, b, seed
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
function hang(S, D, a, b, { cols = WARM, sag = 0.1, step = 0.34, size = 0.034 } = {}) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(2, Math.round(L / step)), P = (t) => [mix(a[0], b[0], t), mix(a[1], b[1], t) - Math.sin(t * Math.PI) * L * sag, mix(a[2], b[2], t)];
  for (let k = 0; k < n; k++) { const p = P(k / n), q = P((k + 1) / n), h = Math.hypot(q[0] - p[0], q[2] - p[2]); S.put(BOX, '#4a4038', M((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, -Math.atan2(q[2] - p[2], q[0] - p[0]), Math.hypot(h, q[1] - p[1]) + 0.01, 0.012, 0.012, 0, Math.atan2(q[1] - p[1], h))); if (k) { const c = C(cols[k % cols.length]); D.push(p[0], p[1] - 0.04, p[2], size, c.r, c.g, c.b, rnd()); } }
}
export const STRINGS = []; // the middle of each string, for the camera to notice
const hung = isle.strings || {};
function strings() {
  const S = new Solid(), D = [], post = (x, z, h) => { const y = hAt(x, z); S.put(CYL, '#7a5338', M(x, y + h / 2 - 0.1, z, 0, 0.032, h + 0.2, 0.032)); return [x, y + h, z]; };
  const line = (a, b, o) => { hang(S, D, a, b, o); STRINGS.push(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.1, (a[2] + b[2]) / 2)); };
  // over the gardens, from the eaves to a post at each corner and across the gate
  HOMES.forEach((h, i) => { if (!hung.homes?.[h.type]) return; const tea = hung.paper?.includes(h.type), o = { cols: tea ? PAPER : i % 3 === 0 ? GAY : WARM, size: tea ? 0.055 : 0.034, step: tea ? 0.5 : 0.34 }, d = h.r + 1.75, w = h.r + 0.75, e = hung.homes[h.type], c = [-1, 1].map((s) => { const [x, z] = front(h, d, s * w); return field(dRail, x, z) > 2.4 && field(dWater, x, z) > 0.4 ? post(x, z, 1.55) : null; });
    [-1, 1].forEach((s, k) => { const [x, z] = front(h, h.r * 0.8, s * h.r * 0.66); if (c[k]) line([x, h.y + e, z], c[k], o); }); if (c[0] && c[1]) line(c[0], c[1], o); });
  // zigzag down the village lanes
  for (const [p, off] of hung.lanes || []) { let last = null; const L = PATHS[p].line; for (let i = 6, s = 1; i < L.length - 3; i += 9, s = -s) { const a = L[i], b = L[i + 2], l = Math.hypot(b.x - a.x, b.z - a.z), x = a.x - ((b.z - a.z) / l) * s * off, z = a.z + ((b.x - a.x) / l) * s * off; if (field(dRail, a.x, a.z) < 4.5 || field(dWater, x, z) < 0.5 || field(dHome, x, z) < 0.3) { last = null; continue; } const t = post(x, z, 1.7); if (last) line(last, t, { cols: GAY, sag: 0.07 }); last = t; } }
  // along the platform, from lamp to lamp
  { const p = {}, q = {}; let last = null; for (let s = STATION - 13; s < STATION + 0.6; s += 0.5) { if (Math.round(s * 2) % 10) continue; railAt(s, p); railAt(s + 0.5, q); const a = -Math.atan2(q.z - p.z, q.x - p.x), t = [p.x + Math.sin(a) * 2, p.y + 1.74, p.z + Math.cos(a) * 2]; if (last) line(last, t, { sag: 0.06 }); last = t; } }
  // both sides of the jetty, and the footbridges
  if (JETTY) { const J = JETTY, at = (d, s) => [J.x + J.dx * d - J.dz * s, J.y + 1.25, J.z + J.dz * d + J.dx * s]; for (const s of [-0.58, 0.58]) { let last = null; for (const d of [0.4, 3.2, 6]) { const t = at(d, s); S.put(CYL, '#7a5a40', M(t[0], J.y + 0.62, t[2], 0, 0.03, 1.28, 0.03)); if (last) line(last, t); last = t; } } line(at(6, -0.58), at(6, 0.58), { sag: 0.12 }); }
  for (const b of bridges) { const dx = b.b[0] - b.a[0], dz = b.b[2] - b.a[2], L = Math.hypot(dx, dz), P = (t, s) => [mix(b.a[0], b.b[0], t) - (dz / L) * 0.6 * s, mix(b.a[1], b.b[1], t) + Math.sin(t * Math.PI) * b.rise + 0.6, mix(b.a[2], b.b[2], t) + (dx / L) * 0.6 * s]; for (const s of [-1, 1]) for (let k = 0; k < 4; k++) line(P(k / 4, s), P((k + 1) / 4, s), { sag: 0.07, step: 0.26 }); }
  return [S.mesh(), dots(D)];
}
function aboard(list) { const S = new Solid(1e6), D = []; for (const [a, b, o] of list) hang(S, D, a, b, o); const g = new THREE.Group(); g.add(S.mesh(), dots(D)); g.traverse((c) => c.layers.enable(1)); return g; }

// where the fireflies gather: damp, open meadow in sight of the line, and round every haunt
export const SWARMS = HAUNTS.filter((h) => isle.insects !== false && !['cat', 'swan', 'marmot'].includes(h.kind) && !isle.animals?.[h.kind]?.wet && darkEdge(h.x, h.z) > 12).map((h) => ({ x: h.x, z: h.z, r: 2.6 }));
{ const p = {}; if (isle.insects !== false) for (let k = 0; k < 6000 && SWARMS.length < 130; k++) { railAt(rnd() * LOOP, p); const a = rnd() * 6.3, d = 2.5 + rnd() ** 1.7 * 28, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d, y = hAt(x, z); if (y < 0.3 || y > 18 || lakeEdge(x, z) < 1 || darkEdge(x, z) < 14 || field(dWater, x, z) < 0.8 || field(dRail, x, z) < 2.4 || field(dHome, x, z) < 1.5 || noise(x / 9, z / 9) < 0.42 || SWARMS.some((s) => Math.hypot(s.x - x, s.z - z) < 6)) continue; SWARMS.push({ x, z, r: rr(2.4, 4.2) }); } }
function fireflies() {
  const D = [], cs = ['#ffe45a', '#f2ee62', '#cdf06a'].map(C); for (const s of SWARMS) for (let k = 0; k < 46; k++) { const a = rnd() * 6.3, d = Math.sqrt(rnd()) * s.r, x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d; if (field(dHome, x, z) < 0.6 || field(dRail, x, z) < 1.6) continue; const c = cs[k % 3]; D.push(x, Math.max(0, hAt(x, z)) + 0.42 + rnd() * rnd() * 1.1, z, 0.022, c.r, c.g, c.b, rnd() * 20); }
  return dots(D, true);
}
export function buildLights(scene, boats) {
  const [wires, bulbs] = strings(), flies = fireflies(); scene.add(wires, bulbs, flies);
  boats.models.forEach((m, i) => { const kind = FLEET[i].kind; if (kind === 'steamer' || kind === 'sail') m.add(aboard(kind === 'sail' ? [[[0.18, 3.35, 0], [1.3, 0.45, 0], { sag: 0.03 }], [[0.18, 3.35, 0], [-1.32, 0.5, 0], { sag: 0.03 }]] : [-1, 1].map((s) => [[-2.65, 2.02, s * 0.88], [0.5, 2.02, s * 0.88], { cols: WARM, sag: 0.03, step: 0.24, size: 0.04 }]).concat([[[2.7, 2.5, 0], [0.62, 3.0, 0], { cols: GAY, sag: 0.08, size: 0.04 }]]))); });
  return { wires, bulbs, flies };
}
