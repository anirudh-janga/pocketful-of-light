import * as THREE from 'three';
import { isle } from './isles/here.js';
import { C, ss, mix, noise, fbm } from './util.js';
import { X0, Z0, NX, NZ, DX, DZ, H, FAR, dRail, dPath, dHome, dWater, base, RAILS } from './land.js';
import { cover } from './woods.js';
import { grazed } from './haunts.js';
import { light } from './light.js';
import { GUST } from './wind.js';
import { LAND_GLSL } from './grass.js';
import { MOUTHS } from './track.js';

// A place's own colours (isle.palette) replace any of these. `surface` lets it
// paint fields, beaches and squares, and says how much grass is left there.
const GREEN = ['#7ca548', '#8fb356', '#6a9847', '#a6bd66'], STRAW = '#c9bd62';
const HUES = { grass: GREEN, rock: ['#b7a48f', '#958a83', '#cabda6'], sand: '#e4d3a6', hay: STRAW, wood: '#54814c', snow: '#fdfbf6', slate: ['#7f879c', '#9d9ca6'], path: 'vec3(.6,.46,.29)', far: ['vec3(.21,.38,.12)', 'vec3(.33,.47,.16)', 'vec3(.07,.2,.1)'], ...isle.palette };
const GRASS = HUES.grass.map(C), ROCK = HUES.rock.map(C), SAND = C(HUES.sand), HAY = C(HUES.hay), WOOD = C(HUES.wood), SNOW = C(HUES.snow), SLATE = HUES.slate.map(C), DROP = isle.snowline || 0, surface = isle.surface || (() => 1), t1 = new THREE.Color();
// the colours of any place's meadows: its own, or the ones most places share
export const greens = (place) => ({ grass: (place.palette?.grass || GREEN).map(C), hay: C(place.palette?.hay || STRAW) });
export const meadowCol = (x, z, c, { grass: G, hay } = { grass: GRASS, hay: HAY }) => c.copy(G[0]).lerp(G[1], ss(0.35, 0.6, fbm(x / 8, z / 8, 3))).lerp(G[2], ss(0.5, 0.8, fbm(x / 4 + 50, z / 4, 3)) * 0.8).lerp(G[3], noise(x * 0.6, z * 0.6) * 0.35).lerp(hay, ss(0.52, 0.62, fbm(x / 13 + 80, z / 13, 3)) * 0.35);
export const snowAt = (x, y, z, ny) => ss(44, 60, y + DROP + noise(x / 7, z / 7 + y / 9) * 17 - 6) * ss(0.34, 0.56, ny + (noise(x / 3, z / 3) - 0.5) * 0.24 + ss(75, 120, y) * 0.16);
export function landCol(x, y, z, ny, c, water = FAR) {
  meadowCol(x, z, c); c.lerp(WOOD, ss(14, 34, y) * 0.75 * ss(0.3, 0.6, noise(x / 11, z / 11) + 0.15));
  const high = ss(30, 46, y + noise(x / 6, z / 6) * 12), steep = Math.max(ss(0.5, 0.38, ny), high * 0.9), s = noise(x / 5, y * 1.4 + fbm(x / 6, z / 6, 3) * 3);
  t1.copy(ROCK[0]).multiplyScalar(0.76 + s * 0.38).lerp(ROCK[1], ss(0.4, 0.6, noise(x / 2, y * 1.2)) * 0.8).lerp(SLATE[s > 0.5 ? 1 : 0], high * 0.7); c.lerp(t1, steep);
  if (water < 1.4) c.lerp(SAND, ss(1.1, 0.1, water + (noise(x * 1.3, z * 1.3) - 0.5) * 0.7));
  surface(x, z, y, c); return c.lerp(SNOW, snowAt(x, y, z, ny) * (isle.thaw ? 1 - isle.thaw(x, z) : 1));
}
// How much of a pattern can be seen: 1 when its marks are larger than a dot of the
// screen, 0 when they are smaller. Without it, far patterns sparkle as you move.
const FINE = 'float fine(vec2 v){ return smoothstep(1.1,.35,max(length(dFdx(v)),length(dFdy(v)))); }';
export function buildGround() {
  const n = (NX + 1) * (NZ + 1), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), tc = new Uint8Array(n * 4), tm = new Uint8Array(n * 4), c = new THREE.Color(), s = new THREE.Color();
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
    const k = j * (NX + 1) + i, x = X0 + i * DX, z = Z0 + j * DZ, y = H[k], gx = (H[k + (i < NX ? 1 : 0)] - H[k - (i ? 1 : 0)]) / (2 * DX), gz = (H[k + (j < NZ ? NX + 1 : 0)] - H[k - (j ? NX + 1 : 0)]) / (2 * DZ), l = 1 / Math.hypot(gx, 1, gz);
    pos.set([x, y, z], k * 3); nor.set([-gx * l, l, -gz * l], k * 3); landCol(x, y, z, l, c, dWater[k]); c.multiplyScalar(1 - cover[k] * 0.3); col.set([c.r, c.g, c.b], k * 3);
    meadowCol(x, z, s); s.lerp(WOOD, ss(14, 34, y) * 0.45); const green = surface(x, z, y, s); s.multiplyScalar(1 - cover[k] * 0.3); s.convertLinearToSRGB(); tc.set([s.r * 255, s.g * 255, s.b * 255, 255], k * 4);
    const len = green * grazed(x, z) * ss(0.4, 0.5, l) * ss(0.25, 0.9, dWater[k]) * ss(44, 32, y + noise(x / 6, z / 6) * 8) * (1 - snowAt(x, y, z, l)); tm.set([dPath[k] / FAR * 255, dRail[k] / FAR * 255, dHome[k] / FAR * 255, len * 255], k * 4);
  }
  const T = (d, f = THREE.RGBAFormat, ty = THREE.UnsignedByteType, fl = THREE.LinearFilter) => { const t = new THREE.DataTexture(d, NX + 1, NZ + 1, f, ty); t.minFilter = t.magFilter = fl; t.needsUpdate = true; return t; };
  const tex = { tH: { value: T(H, THREE.RedFormat, THREE.FloatType, THREE.NearestFilter) }, tCol: { value: T(tc) }, tMap: { value: T(tm) } }; tex.tCol.value.colorSpace = THREE.SRGBColorSpace;
  // the hillside is opened where the tunnel comes out
  const bore = MOUTHS.map((i) => { const a = RAILS[i - 1], b = RAILS[i + 1], l = Math.hypot(b.x - a.x, b.z - a.z); return new THREE.Vector4(RAILS[i].x, RAILS[i].z, (b.x - a.x) / l, (b.z - a.z) / l); }), boreY = new THREE.Vector2(...MOUTHS.map((i) => RAILS[i].y));
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  mat.onBeforeCompile = (q) => { Object.assign(q.uniforms, { uBore: { value: bore }, uBoreY: { value: boreY }, uTime: light.uTime, uLamp: light.uLamp }, tex); q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;'); q.fragmentShader = q.fragmentShader.replace('#include <common>', `#include <common>\n${GUST}\n${FINE}\n${LAND_GLSL}\nvarying vec3 vW; uniform float uLamp; uniform vec4 uBore[2]; uniform vec2 uBoreY;`).replace('#include <color_fragment>', `#include <color_fragment>
    for(int i=0;i<2;i++){ vec2 d=vW.xz-uBore[i].xy; if(abs(dot(d,uBore[i].zw))<3.2&&abs(dot(d,vec2(-uBore[i].w,uBore[i].z)))<1.08&&vW.y>(i==0?uBoreY.x:uBoreY.y)-.3&&vW.y<(i==0?uBoreY.x:uBoreY.y)+2.24) discard; }
    vec2 wp=vec2(vW.x+vW.z*.35,vW.y*1.3+vW.z*.8); float pa=smoothstep(.42,.58,gn(wp*.9)+(gn(wp*4.)-.5)*.5*fine(wp*4.)),pb=smoothstep(.52,.62,gn(wp*2.3+7.)+(gn(wp*9.)-.5)*.35*fine(wp*9.)); diffuseColor.rgb*=mix(.95,1.04,pa)*mix(1.,.95,pb);
    float gr=smoothstep(.0,.06,diffuseColor.g-diffuseColor.r*.98); diffuseColor.rgb+=vec3(.07,.075,.025)*gust(vW.xz)*gr; vec4 map=texture2D(tMap,landUv(vW.xz)); float e=(gn(vW.xz*3.)-.5)*.3;
    diffuseColor.rgb=mix(diffuseColor.rgb,${HUES.path}*mix(.86,1.08,gn(vW.xz*7.)),smoothstep(.52,.36,map.r*8.+e)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.45,.38)*mix(.8,1.12,mix(.5,smoothstep(.35,.65,gn(vW.xz*26.)),fine(vW.xz*26.))),smoothstep(1.0,.86,map.g*8.+e*.6)); 
    // what the eye makes of a meadow from far off: tufts, darker hollows, and specks of flowers
    float DD=distance(cameraPosition,vW), fd=smoothstep(14.,55.,DD), pth=smoothstep(.4,.7,map.r*8.)*smoothstep(.9,1.2,map.g*8.), f1=smoothstep(110.,45.,DD), f2=smoothstep(330.,140.,DD); vec2 X=vW.xz+vec2(vW.y*.35,vW.y*.2);
    float tf=(smoothstep(.38,.62,gn(X*vec2(4.2,6.)))-.5)*.3*f1*fine(X*6.)+(smoothstep(.4,.6,gn(X*1.7)*.7+mix(.5,gn(X*4.6),fine(X*4.6))*.3)-.5)*.26*f2*fine(X*1.7)+(smoothstep(.35,.65,gn(X*.42)*.65+gn(X*1.1)*.35)-.5)*.3; diffuseColor.rgb*=1.+gr*pth*tf*mix(.3,1.,fd);
    vec2 fc=floor(X*1.9),fp=fract(X*1.9)-.5-(vec2(gh(fc+3.),gh(fc+8.))-.5)*.5; float pn=gn(X*.11+20.),kind=floor(gn(X*.07+51.)*5.99); vec3 fl=kind<2.?vec3(.95,.93,.86):kind<3.?vec3(.95,.72,.1):kind<4.?vec3(.8,.09,.06):vec3(.16,.26,.8); diffuseColor.rgb=mix(diffuseColor.rgb,fl,gr*pth*smoothstep(.74,.88,abs(normalize(cross(dFdx(vW),dFdy(vW))).y))*smoothstep(48.,64.,DD)*smoothstep(190.,110.,DD)*smoothstep(28.,20.,vW.y)*mix(.42*smoothstep(.42,.7,pn)*.2,step(1.-.42*smoothstep(.42,.7,pn),gh(fc))*smoothstep(.3,.2,length(fp)),fine(X*3.8))*.85);
    // sand and earth: ripples, pebbles, and a wet dark edge by the lake
    float sd=(1.-gr)*smoothstep(1.05,1.25,diffuseColor.r/max(diffuseColor.b,.001))*step(diffuseColor.r,diffuseColor.g*2.2); diffuseColor.rgb*=1.+sd*((gn(X*vec2(3.,11.))-.5)*.16+(gn(X*23.)-.5)*.2*fine(X*23.)*smoothstep(40.,12.,DD)); vec2 pc=floor(X*6.); float pr=length(fract(X*6.)-.5-(vec2(gh(pc),gh(pc+5.))-.5)*.4); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.39,.36)*mix(.7,1.25,gh(pc+9.)),sd*step(.86,gh(pc+2.))*smoothstep(.27,.2,pr)*smoothstep(46.,18.,DD)*.8); diffuseColor.rgb*=mix(1.,.74,sd*smoothstep(.17,.06,vW.y)*smoothstep(-.4,-.1,vW.y));
    diffuseColor.rgb*=1.+vec3(1.9,1.05,.35)*uLamp*pow(smoothstep(3.4,0.,map.b*8.),2.);`); };
  const grp = new THREE.Group(), P = new THREE.BufferAttribute(pos, 3), NN = new THREE.BufferAttribute(nor, 3), CC = new THREE.BufferAttribute(col, 3), S = 40;
  for (let b = 0; b < NZ; b += S) for (let a = 0; a < NX; a += S) { const ix = []; for (let j = b; j < b + S; j++) for (let i = a; i < a + S; i++) { const k = j * (NX + 1) + i; ix.push(k, k + NX + 1, k + 1, k + 1, k + NX + 1, k + NX + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', P); g.setAttribute('normal', NN); g.setAttribute('color', CC); g.setIndex(ix); let lo = 1e9, hi = -1e9; for (const k of ix) { lo = Math.min(lo, H[k]); hi = Math.max(hi, H[k]); } const q = new THREE.Vector3(X0 + (a + S / 2) * DX, (lo + hi) / 2, Z0 + (b + S / 2) * DZ); g.boundingSphere = new THREE.Sphere(q, Math.hypot(S * DX / 2, S * DZ / 2, (hi - lo) / 2)); const m = new THREE.Mesh(g, mat); m.receiveShadow = m.castShadow = true; grp.add(m); }
  return { group: grp, tex };
}
// the mountains all round: the same land carried on outwards, in rings
export function buildMountains() {
  const A = 760, R = 120, pos = [], ix = [], c = new THREE.Color(), rim = []; for (let a = 0; a < A; a++) { const t = (a / A) * 4, s = Math.floor(t), u = (t - s) * 2 - 1; rim.push([[u, -1], [1, u], [-u, 1], [-1, -u]][s]); }
  for (let r = 0; r <= R; r++) { const k = 0.985 + 2.9 * Math.pow(r / R, 1.35); for (const [u, v] of rim) { const f = 1 + (Math.hypot(1, Math.min(Math.abs(u), Math.abs(v))) - 1) * -0.6 * ss(1, 2.2, k), x = u * -X0 * k * f, z = v * -Z0 * k * f * mix(1, 1.15, ss(1, 2.5, k)); pos.push(x, base(x, z) - (r < 2 ? 0.7 : 0), z); } }
  for (let r = 0; r < R; r++) for (let a = 0; a < A; a++) { const p = r * A + a, q = r * A + ((a + 1) % A); ix.push(p, q, p + A, q, q + A, p + A); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix.map((_, i) => ix[i - (i % 3) + [0, 2, 1][i % 3]])); g.computeVertexNormals(); const nn = g.attributes.normal; if (nn.getY(A * 40) < 0) { g.setIndex(ix); g.computeVertexNormals(); }
  const col = new Float32Array(pos.length); for (let i = 0; i < pos.length; i += 3) { landCol(pos[i], pos[i + 1], pos[i + 2], g.attributes.normal.getY(i / 3), c); col.set([c.r, c.g, c.b], i); } g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  // snow, rock and high pasture are decided dot by dot, so the peaks stay crisp however far you zoom
  mat.onBeforeCompile = (q) => { q.uniforms.uTime = light.uTime; q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW,vNo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;vNo=normal;'); q.fragmentShader = q.fragmentShader.replace('#include <common>', `#include <common>\n${GUST}\n${FINE}\nvarying vec3 vW,vNo;`).replace('#include <color_fragment>', `
    vec3 no=normalize(vNo); vec2 w=vW.xz; float n1=gn(w*.045)*.5+gn(w*.13+3.)*.3+gn(w*.41+vW.y*.05)*.2, n2=gn(vec2(w.x*.35+w.y*.2,vW.y*.09))*.6+gn(vec2(w.x*.9-w.y*.6,vW.y*.22))*.4, st=no.y+(n2-.5)*.34;
    vec3 past=mix(${HUES.far[0]},${HUES.far[1]},smoothstep(.42,.56,n1)); past=mix(past,${HUES.far[2]},smoothstep(.5,.54,gn(w*.09+9.)*.6+gn(w*.5)*.4)*smoothstep(46.,24.,vW.y));
    vec3 rock=mix(vec3(.2,.215,.29),vec3(.36,.35,.39),smoothstep(.4,.62,n2)); rock=mix(rock,vec3(.46,.42,.4),smoothstep(.62,.7,n2)*.7); float ly=vW.y+(gn(w*.09)-.5)*16., cr=gn(vec2(w.x*.8+w.y*.5,vW.y*.16))*.5+gn(vec2(w.x*2.1-w.y*1.3,vW.y*.5))*.5; rock*=mix(.72,1.12,smoothstep(.36,.58,cr))*mix(.86,1.06,smoothstep(.3,.6,gn(vec2(ly*.55,n1*4.))));
    float wd=mix(.5,gn(w*.62),fine(w*.62))*.6+mix(.5,gn(w*1.9),fine(w*1.9))*.4; past*=mix(.8,1.12,smoothstep(.38,.6,wd));
    vec3 c=mix(past,rock,max(smoothstep(.7,.6,st),smoothstep(34.,46.,vW.y+${(isle.rockline || 0).toFixed(1)}+(n1-.5)*26.))); float sn=smoothstep(46.,54.,vW.y+${DROP.toFixed(1)}+(n1-.5)*34.)*smoothstep(.5,.55,st+smoothstep(60.,130.,vW.y)*.2); float cz=gn(vec2(w.x*.3+w.y*.22,vW.y*.07+w.y*.1))*.6+gn(vec2(w.x*.9-w.y*.5,vW.y*.2))*.4; vec3 snow=mix(vec3(.97,.965,.95),vec3(.72,.8,.92),smoothstep(.5,.62,cz)*.55); snow=mix(snow,vec3(.6,.66,.78),smoothstep(.66,.7,cr)*.35); diffuseColor.rgb=mix(c,snow,sn);`); };
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; return m;
}
