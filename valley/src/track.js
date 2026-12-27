import * as THREE from 'three';
import { RAILS, RAIL_LENGTH, TUNNEL, hAt } from './land.js';
import { Solid, M } from './solid.js';
import { sleeper, bank, deck, arch, pier, mouth, STONE, PITCH } from './lib/railway.js';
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
  const S = new Solid(), any = dice(5), p = {}, q = {};
  // a place on the line: where it is, which way it runs and how steeply
  const frame = (s) => {
    railAt(s - 0.2, p);
    railAt(s + 0.2, q);
    const turn = -Math.atan2(q.z - p.z, q.x - p.x), climb = Math.atan2(q.y - p.y, Math.hypot(q.x - p.x, q.z - p.z));
    railAt(s, p);
    return M(p.x, p.y, p.z, turn).multiply(M(0, 0, 0, 0, 1, 1, 1, 0, climb));
  };
  // a dip too short for a bridge gets a gravel bank instead of a lone arch
  const bays = Math.round(LOOP / PITCH), P = LOOP / bays;
  const deep = (s) => !inTunnel(s) && Math.max(gapAt(s - P / 2), gapAt(s), gapAt(s + P / 2)) >= 1.1;
  const spans = (s) => deep(s) && (deep(s - P) || deep(s + P));
  const n = Math.round(LOOP / 0.44), long = LOOP / n + 0.02;
  for (let k = 0; k < n; k++) {
    const s = (k / n) * LOOP, f = frame(s);
    if (inTunnel(s)) continue;
    if (gapAt(s) > 0.55) {
      if (spans(Math.round(s / P) * P)) deck(S, f, long);
      else bank(S, f, long, gapAt(s), any);
    }
    sleeper(S, f, long, any);
  }
  // stone arches wherever the ground falls away
  const stone = isle.stone || STONE;
  let arches = 0;
  for (let k = 0; k < bays; k++) {
    const s = k * P;
    if (!spans(s)) continue;
    arches++;
    arch(S, frame(s), k, stone, P);
    for (const e of [-P / 2, P / 2]) {
      if (e < 0 && k && Math.max(gapAt(s - P * 1.5), gapAt(s - P)) >= 1.1) continue; // the last arch has drawn it
      const gap = gapAt(s + e);
      if (gap < 1.9) continue;
      const m = frame(s + e);
      piers.push({ x: m.elements[12], z: m.elements[14] });
      pier(S, m, stone[k % 4], gap);
    }
  }
  MOUTHS.forEach((i, e) => mouth(S, frame(i * STEP), e ? -1 : 1));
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
