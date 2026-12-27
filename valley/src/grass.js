import * as THREE from 'three';
import { light } from './light.js';
import { windy } from './wind.js';
import { X0, Z0, NX, NZ, DX, DZ, hAt } from './land.js';
import { dice } from './util.js';
// The meadow follows you. The ground is divided into squares; every square in
// view draws the same handful of blades, which look up their own height,
// colour and length from the land. Nothing is made while you walk.
export const LAND_GLSL = `uniform highp sampler2D tH; uniform sampler2D tCol,tMap;
float ground(vec2 p){ vec2 g=clamp((p-vec2(${X0}.,${Z0}.))/vec2(${DX},${DZ}),vec2(0.),vec2(${NX}.,${NZ}.)-.001); ivec2 i=ivec2(g); vec2 f=g-vec2(i); float a=texelFetch(tH,i,0).r,b=texelFetch(tH,i+ivec2(1,0),0).r,c=texelFetch(tH,i+ivec2(0,1),0).r,d=texelFetch(tH,i+ivec2(1,1),0).r; return f.x+f.y<1.?a+(b-a)*f.x+(c-a)*f.y:d+(c-d)*(1.-f.x)+(b-d)*(1.-f.y); }
vec2 landUv(vec2 p){ return ((p-vec2(${X0}.,${Z0}.))/vec2(${DX},${DZ})+.5)/vec2(${NX + 1}.,${NZ + 1}.); }`;

const MOST = 3000, SIZES = [4, 8, 16], BIG = 16, REACH = 62; // blades per square unit; sizes of squares; how far
const thick = (R) => Math.min(MOST, 8600 * Math.pow(Math.max(R, 1), -1.43));

export class Meadow {
  constructor(scene, tex) {
    this.pool = []; this.scene = scene; this.density = 1; const { rnd } = dice(11);
    const buffer = (n) => { const a = new Float32Array(n * 8); for (let i = 0; i < n; i++) a.set([rnd(), rnd(), (i + rnd()) / n, rnd(), rnd(), rnd(), rnd(), rnd() * 6.3], i * 8); const b = new THREE.InstancedInterleavedBuffer(a, 8); return { n, p: new THREE.InterleavedBufferAttribute(b, 4, 0), q: new THREE.InterleavedBufferAttribute(b, 4, 4) }; };
    const top = SIZES.map((S, k) => Math.ceil((k ? thick(S * 0.9) : MOST) * S * S)); this.sets = top.map(buffer);
    this.shape = [5, 3, 2].map((N) => { const v = [], ix = []; for (let k = 0; k < N; k++) v.push(-1, k / N, 0, 1, k / N, 0); v.push(0, 1, 0); for (let k = 0; k < N - 1; k++) { const a = k * 2; ix.push(a, a + 1, a + 3, a, a + 3, a + 2); } ix.push(N * 2 - 2, N * 2 - 1, N * 2); return { pos: new THREE.Float32BufferAttribute(v, 3), nor: new THREE.Float32BufferAttribute(new Float32Array(v.length), 3), ix: new THREE.Uint16BufferAttribute(ix, 1) }; });
    this.mats = SIZES.map((S, k) => windy(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), { ...tex, uThick: light.uThick, uLamp: light.uLamp }, `attribute vec4 aP,aQ; uniform float uThick,uLamp; ${LAND_GLSL} float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}`, `
      vec2 org=vec2(modelMatrix[3].x,modelMatrix[3].z), xz=org+fract(aP.xy+vec2(hs(org),hs(org+7.)))*${S}.;
      float R=distance(xz,cameraPosition.xz), want=min(${MOST}.,8600.*pow(max(R,1.),-1.43))*uThick*(1.-smoothstep(${REACH - 14}.,${REACH - 2}.,R)), rank=aP.z*${(top[k] / (S * S)).toFixed(3)};
      vec4 map=textureLod(tMap,landUv(xz),0.); float path=map.r*8.,rl=map.g*8.,hm=map.b*8.; float len=map.a*smoothstep(.2,.75,path+(aP.w-.5)*.35)*step(1.02,rl)*step(.03,hm)*mix(.45,1.,smoothstep(0.,1.1,hm)); float t=position.y; vec3 P;
      if(rank>want||len<.06){ P=vec3(0.,-999.,0.); vG=vec4(0.); vTint=vec3(0.); }
      else { float y0=ground(xz); vec2 cell=vec2(floor(xz.x/.4+hs(vec2(floor(xz.y/.4),3.))*.8),floor(xz.y/.4)); float cl=hs(cell),c2=hs(cell+vec2(40.,-9.)),v=aP.w,far=smoothstep(4.,34.,R);
        float h=(.19+.17*gn(xz*.34)*.95+.1*c2)*mix(.62,1.25,aQ.x*.6+v*.4)*mix(.5,1.,smoothstep(.4,2.4,R))*len*mix(1.,.85,far)*smoothstep(0.,.12,(want-rank)/want+.04);
        float an=cl*6.3+(aQ.y-.5)*1.5, lean=.15+.35*aQ.z+c2*.25, ph=aQ.w; vec2 dir=vec2(cos(an),sin(an)); BEND
        vec3 rt=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]); vec3 sd=normalize(rt+vec3(-dir.y,0.,dir.x)*.45); float w=mix(.0056,.034,far)*(.75+.5*aQ.x)*uWide*(1.-pow(t,2.2))*(.72+.5*t);
        P=vec3(xz.x-org.x,y0-.02,xz.y-org.y)+vec3(bd.x,0.,bd.y)*h*t*t+vec3(0.,h*t*(1.-.26*bb*t),0.)+sd*position.x*w; vG=vec4(position.x,t,G,ph);
        float lit=mix(.72,1.2,v)*mix(.88,1.08,cl); vTint=textureLod(tCol,landUv(xz),0.).rgb*lit*vec3(1.+(v-.5)*.12,1.,1.)*(1.+vec3(1.9,1.05,.35)*uLamp*pow(smoothstep(3.4,0.,hm),2.)); }
      objectNormal=vec3(0.,1.,0.);`.replace('BEND', 'vec2 bd=dir*lean+WIND*(G*.62+.1+sin(uTime*2.3+ph)*.07*(.5+G)); if(R<12.){ vec3 ft=parted(xz); bd=bd*(1.-.7*ft.z)+ft.xy*(1.15+.35*v); h*=1.-.22*ft.z; } float bb=dot(bd,bd);'),
    `float t=vG.y; vec3 c=vTint*mix(.42,1.12,smoothstep(0.,.85,t)); c=mix(c,c*vec3(1.16,1.12,.92)+vec3(.02,.025,0.),smoothstep(.55,1.,t)*.8); c*=mix(.93,1.04,smoothstep(-.12,.12,vG.x)); c+=vec3(.12,.13,.05)*vG.z*smoothstep(.25,1.,t); diffuseColor.rgb=c;`, 'float G=gust(vec2(modelMatrix[3].x,modelMatrix[3].z)+fract(aP.xy+vec2(hs(vec2(modelMatrix[3].x,modelMatrix[3].z)),hs(vec2(modelMatrix[3].x,modelMatrix[3].z)+7.)))*' + S + '.);'));
  }
  square(k, lod) { const key = k * 3 + lod; let m = this.pool.find((q) => !q.visible && q.userData.key === key); if (!m) { const g = new THREE.InstancedBufferGeometry(), s = this.shape[lod], b = this.sets[k]; g.setIndex(s.ix); g.setAttribute('position', s.pos); g.setAttribute('normal', s.nor); g.setAttribute('aP', b.p); g.setAttribute('aQ', b.q); m = new THREE.Mesh(g, this.mats[k]); m.frustumCulled = false; m.receiveShadow = true; m.userData.key = key; this.scene.add(m); this.pool.push(m); } m.visible = true; return m; }
  update(cam) {
    for (const m of this.pool) m.visible = false; const P = cam.position, F = (this.f ||= new THREE.Frustum()).setFromProjectionMatrix((this.m ||= new THREE.Matrix4()).multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)), box = (this.b ||= new THREE.Box3()); let blades = 0;
    const put = (x, z, S, k) => { const d = Math.hypot(Math.max(x - P.x, 0, P.x - x - S), Math.max(z - P.z, 0, P.z - z - S)); if (d > REACH) return; const hs = [hAt(x, z), hAt(x + S, z), hAt(x, z + S), hAt(x + S, z + S), hAt(x + S / 2, z + S / 2)]; box.min.set(x, Math.min(...hs) - S * 0.15, z); box.max.set(x + S, Math.max(...hs) + 0.6 + S * 0.15, z + S); if (!F.intersectsBox(box)) return;
      if (k && d < S * 0.9) { const h = S / 2; put(x, z, h, k - 1); put(x + h, z, h, k - 1); put(x, z + h, h, k - 1); put(x + h, z + h, h, k - 1); return; }
      const set = this.sets[k], n = Math.min(set.n, Math.ceil(thick(d) * S * S * this.density)); if (n < 4) return; const m = this.square(k, d < 5 ? 0 : d < 15 ? 1 : 2); m.position.set(x, 0, z); m.updateMatrixWorld(); m.geometry.instanceCount = n; blades += n; };
    const c = Math.ceil(REACH / BIG), i0 = Math.floor(P.x / BIG), j0 = Math.floor(P.z / BIG); for (let j = -c; j <= c; j++) for (let i = -c; i <= c; i++) { const x = (i0 + i) * BIG, z = (j0 + j) * BIG; if (x < X0 || z < Z0 - 12 || x > -X0 || z > -Z0) continue; put(x, z, BIG, 2); }
    return (this.blades = blades);
  }
  thin(k) { this.density = k; light.uThick.value = k; light.uWide.value = 1 / Math.sqrt(k); }
}
