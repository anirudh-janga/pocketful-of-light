import * as THREE from 'three';
import { RAILS, RAIL_LENGTH, TUNNEL, hAt } from './land.js';
import { Solid, M, BOX } from './solid.js';
import { dice, mix } from './util.js';
import { light } from './light.js';
import { isle } from './isles/here.js';
const STEP = RAIL_LENGTH / RAILS.length, N = RAILS.length;
export const LOOP = RAIL_LENGTH;
// where the rail is, s steps along the line
export function railAt(s, out) { const t = (((s % LOOP) + LOOP) % LOOP) / STEP, i = Math.floor(t) % N, a = RAILS[i], b = RAILS[(i + 1) % N], f = t - Math.floor(t); out.x = mix(a.x, b.x, f); out.y = mix(a.y, b.y, f); out.z = mix(a.z, b.z, f); return out; }
// the tunnel starts where there is hill enough to go under
export const MOUTHS = (() => { let [a, b] = TUNNEL; const under = (p) => hAt(p.x, p.z) > p.y + 2.3; while (a < b && !under(RAILS[a])) a++; while (b > a && !under(RAILS[b])) b--; return [a, b]; })();
export const inTunnel = (s) => { const i = (((s % LOOP) + LOOP) % LOOP) / STEP; return i > MOUTHS[0] + 9 && i < MOUTHS[1] - 9; };
export const gapAt = (s) => { const p = railAt(s, {}); return p.y - hAt(p.x, p.z); };
export const piers = []; // where the bridges stand in the ground
export function buildTrack() {
  const S = new Solid(), laid = (g, c, m) => S.put(g, c, m, false, true), { pick, rr } = dice(5), p = {}, q = {}, frame = (s) => { railAt(s - 0.2, p); railAt(s + 0.2, q); const a = -Math.atan2(q.z - p.z, q.x - p.x), g = Math.atan2(q.y - p.y, Math.hypot(q.x - p.x, q.z - p.z)); railAt(s, p); return M(p.x, p.y, p.z, a, 1, 1, 1, 0, 0).multiply(M(0, 0, 0, 0, 1, 1, 1, 0, g)); };
  // a dip too short for a bridge gets a gravel bank instead of a lone arch
  const pitch = 3.6, bays = Math.round(LOOP / pitch), P = LOOP / bays, deep = (q) => !inTunnel(q) && Math.max(gapAt(q - P / 2), gapAt(q), gapAt(q + P / 2)) >= 1.1, spans = (q) => deep(q) && (deep(q - P) || deep(q + P));
  const n = Math.round(LOOP / 0.44);
  for (let k = 0; k < n; k++) { const s = (k / n) * LOOP, f = frame(s), l = LOOP / n + 0.02; if (inTunnel(s)) continue; if (gapAt(s) > 0.55) { if (spans(Math.round(s / P) * P)) S.put(BOX, '#b9aa95', f.clone().multiply(M(0, -0.2, 0, 0, l, 0.2, 1.5))); else for (const [w, y] of [[1.1, 0.12], [1.5, 0.34], [1.9, 0.56]]) { const g = gapAt(s) + 0.3 - y; if (g > 0) S.put(BOX, pick(['#a39b93', '#aaa29a', '#9c958e']), f.clone().multiply(M(0, -y - g / 2, 0, 0, l, g, w))); } } S.put(BOX, pick(['#6d4a35', '#7b563c', '#5f4231']), f.clone().multiply(M(0, -0.08, rr(-0.02, 0.02), 0, 0.17, 0.1, 0.86))); for (const o of [-0.18, 0.18]) S.put(BOX, '#a7a29c', f.clone().multiply(M(0, -0.02, o, 0, l, 0.06, 0.05))); }
  // stone arches wherever the ground falls away
  const stone = isle.stone || ['#c9b79c', '#c5b297', '#ccba9f', '#c7b499'], r = pitch / 2 - 0.42, shape = new THREE.Shape(); shape.moveTo(-pitch / 2, 0); shape.lineTo(pitch / 2, 0); shape.lineTo(pitch / 2, -2.1); shape.lineTo(r, -2.1); shape.absarc(0, -2.1, r, 0, Math.PI, false); shape.lineTo(-pitch / 2, -2.1); shape.closePath(); const arch = new THREE.ExtrudeGeometry(shape, { depth: 1.7, bevelEnabled: false, curveSegments: 14 }); arch.translate(0, 0, -0.85);
  let arches = 0;
  for (let k = 0; k < bays; k++) { const s = k * P; if (!spans(s)) continue; arches++; const f = frame(s), c = stone[k % 4]; laid(arch, c, f.clone().multiply(M(0, -0.3, 0, 0, P / pitch * 1.004, 1, 1)));
    for (const o of [-0.86, 0.86]) for (let j = 0; j < 13; j++) { const a = ((j + 0.5) / 13) * Math.PI, key = j === 6; S.put(BOX, ['#c4b498', '#b5a489', '#bdac91'][(j * 2 + k) % 3], f.clone().multiply(M(Math.cos(a) * (r + 0.15) * P / pitch, -2.4 + Math.sin(a) * (r + 0.15) + (key ? 0.05 : 0), o, 0, key ? 0.46 : 0.33, (Math.PI * (r + 0.29)) / 13, key ? 0.16 : 0.1 + (j % 2) * 0.012, 0, a)), false, false); }
    for (const o of [-0.92, 0.92]) { laid(BOX, '#d3c2a7', f.clone().multiply(M(0, -0.12, o, 0, P * 1.01, 0.46, 0.16))); S.put(BOX, '#e6d8bf', f.clone().multiply(M(0, 0.13, o, 0, P * 1.01, 0.07, 0.24))); S.put(BOX, '#b8a488', f.clone().multiply(M(0, -0.42, o, 0, P * 1.01, 0.12, 0.3))); }
    for (const e of [-P / 2, P / 2]) { if (e < 0 && k && Math.max(gapAt(s - P * 1.5), gapAt(s - P)) >= 1.1) continue; const g = gapAt(s + e), h = g - 2.4 + 1; if (h < 0.5) continue; const m = frame(s + e); piers.push({ x: m.elements[12], z: m.elements[14] }); const z = new THREE.Vector3().setFromMatrixPosition(m), a = Math.atan2(-m.elements[2], m.elements[0]), at = (y, w, H, d) => M(z.x, z.y + y, z.z, a, w, H, d); laid(BOX, stone[k % 4], at(-2.4 - h / 2, 0.84, h, 1.75)); S.put(BOX, '#dccbb0', at(-2.4, 1.05, 0.16, 1.95)); if (h > 2) laid(BOX, '#b3a087', at(-g + 0.15, 1.2, 0.9, 2.15)); } }
  // tunnel mouths
  const face = new THREE.Shape(); face.moveTo(-3.4, -0.6); face.lineTo(3.4, -0.6); face.lineTo(3.0, 2.7); face.lineTo(-3.0, 2.7); face.closePath(); const hole = new THREE.Path(); hole.moveTo(1.06, -0.6); hole.lineTo(1.06, 1.12); hole.absarc(0, 1.12, 1.06, 0, Math.PI, false); hole.lineTo(-1.06, -0.6); face.holes.push(hole); const front = new THREE.ExtrudeGeometry(face, { depth: 4.4, bevelEnabled: false, curveSegments: 16 }); front.translate(0, 0, -2.2); front.rotateY(Math.PI / 2);
  MOUTHS.forEach((i, e) => { const s = i * STEP, f = frame(s), into = e ? -1 : 1; laid(front, '#c4b196', f.clone().multiply(M(0, 0, 0))); S.put(BOX, '#e0d0b4', f.clone().multiply(M(0, 2.75, 0, 0, 4.7, 0.22, 6.5))); for (let k = 0; k < 11; k++) { const a = (k / 10) * Math.PI; S.put(BOX, k % 2 ? '#d9c8ac' : '#b39c84', f.clone().multiply(M(-into * 2.22, 1.12 + Math.sin(a) * 1.24, Math.cos(a) * 1.24, 0, 0.12, 0.37, 0.33, -a))); } });
  const mesh = S.mesh(); mesh.add(lining(MOUTHS[0] * STEP - 1.9, MOUTHS[1] * STEP + 1.9)); mesh.userData.arches = arches; return mesh;
}
// The tunnel itself: brick walls, a bed of gravel, two rails, and a lamp every six steps.
export const LAMP_GAP = 6, tunnelLamp = (s) => { const from = MOUTHS[0] * STEP - 1.9; return LAMP_GAP - ((((s % LOOP) + LOOP - from) % LOOP) % LAMP_GAP); };
export function lining(s0, s1, at) {
  const R = 1.05, prof = [[-R, -0.3], [-0.5, -0.12], [0.5, -0.12], [R, -0.3], [R, 1.12], ...Array.from({ length: 13 }, (_, i) => { const a = ((i + 1) / 14) * Math.PI; return [Math.cos(a) * R, 1.12 + Math.sin(a) * R]; }), [-R, 1.12], [-R, -0.3]], pos = [], q = [], ix = [], n = Math.ceil((s1 - s0) / 0.6), m = prof.length, p = {}, o = {}; let arcs = [0]; for (let j = 1; j < m; j++) arcs.push(arcs[j - 1] + Math.hypot(prof[j][0] - prof[j - 1][0], prof[j][1] - prof[j - 1][1]));
  const lay = at || railAt; for (let i = 0; i <= n; i++) { const s = s0 + ((s1 - s0) * i) / n; lay(s - 0.2, p); lay(s + 0.2, o); const l = Math.hypot(o.x - p.x, o.z - p.z), nx = -(o.z - p.z) / l, nz = (o.x - p.x) / l; lay(s, p); prof.forEach(([z, y], j) => { pos.push(p.x + nx * z, p.y + y, p.z + nz * z); q.push(s - s0, arcs[j], z, y); if (i && j) { const k = i * m + j; ix.push(k - m - 1, k - m, k, k - m - 1, k, k - 1); } }); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(q, 4)); g.setIndex(ix);
  const t = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uSky: light.uSky, uSunC: light.uSunC, uLen: { value: s1 - s0 } }, vertexShader: 'attribute vec4 q; varying vec4 vQ; varying vec3 vW; void main(){ vQ=q; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec4 vQ; varying vec3 vW; uniform vec3 uSky,uSunC; uniform float uLen; float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ float s=vQ.x,a=vQ.y,z=vQ.z,y=vQ.w; vec3 c; if(y<-.1&&abs(z)<1.04){ c=vec3(.2,.18,.165)*(.6+.8*n(vec2(s,z)*24.)); c=mix(c,vec3(.17,.1,.065),step(abs(fract(s/.44)-.5),.2)*step(abs(z),.43)); c=mix(c,vec3(.5,.49,.48),smoothstep(.034,.026,abs(abs(z)-.18))); }
        else { vec2 u=vec2(s/.22,a/.075); u.x+=.5*mod(floor(u.y),2.); vec2 id=floor(u),f=abs(fract(u)-.5); float px=length(fwidth(u)); c=mix(vec3(.4,.25,.19),vec3(.5,.36,.27),h(id))*(.75+.4*n(vec2(s,a)*3.)); c*=1.-.4*smoothstep(.44,.48,max(f.x,f.y+.0))*smoothstep(1.,.2,px); c=mix(c,vec3(.16,.2,.12),smoothstep(.55,.8,n(vec2(s*.8,a*1.4)))*smoothstep(.8,-.2,y)*.6); }
        float k=floor(s/6.+.5), l=1e9, best=0., glow=0.; for(int i=-1;i<2;i++){ float ls=(k+float(i))*6., sd=mod(k+float(i),2.)<.5?1.:-1.; vec3 d=vec3(s-ls,y-1.18,z-sd*.96); float q2=dot(d,d); best+=1./(q2*1.5+.35); vec3 e=d*vec3(1.,1.,1.); glow=max(glow,smoothstep(.13,.08,length(e.xy))*step(0.,z*sd)); }
        float out0=exp(-min(s,uLen-s)*.34); c*=vec3(1.,.68,.38)*best*.62+(uSky*.8+uSunC*.12)*out0+.045; c=mix(c,vec3(1.7,1.2,.7),glow); gl_FragColor=vec4(c,1.); }` })); t.frustumCulled = !at; return t;
}
