// Lantern Halt: a village drawn in Blender and played as flat pictures.
// The ground is cut into tiles; only those near you are fetched, kept on the graphics chip and drawn.
// Every dot of ground knows how high the thing shown there stands, so that people pass behind and in front of things.
import { CARS } from './cars.js';
import { DATA } from './data.js';
import { DOOR_GLSL, makeDoors } from './doors.js';
import { VILLAGERS } from './villagers.js';
import { WORLD } from './world.js';
import { Curtain, freeOnLeaving, travel } from '../maps/curtain.ts';
import { keepHour, keptHour } from '../garden/hour.ts';
import { Traveler } from '../people/traveler.ts';
import './look.css';

// Where the store lays the art out (art/manifest.json)
const HERE = 'art/lantern-halt', LINE = 'art/the-line';
/** The pictures of a column of land: the joins of the village with the land, then the first stretch and the second. */
const columnOf = (c) => `${c < 12 ? `${HERE}/joins` : `${LINE}/${c < 35 ? 'first' : 'second'}`}/c${c}.bin`;
{
const $ = (q) => document.querySelector(q);
const cv = $('#view');
const gl = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
const { W, H, T, TX, psi, pit } = DATA;
const { nc: NC, rows: NR, cw: CW, u0: U00, lx: LX, dv: DV, tops: TOPS, tunnel: TB } = WORLD; // the ring: its columns of tiles, and how far once round is
const PPU = 96;
const SP = Math.sin(pit), CP = Math.cos(pit), rx = Math.cos(psi), ry = Math.sin(psi), fx = -ry, fy = rx;
const mod = (a, b) => ((a % b) + b) % b;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
const near0 = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const U = (x, y) => x * rx + y * ry;                           // the village to the picture
const V = (x, y, z = 0) => (x * fx + y * fy) * SP + z * CP;
const spot = (u, g) => [u * rx + g * fx, u * ry + g * fy];      // as the eye sees it, to the village
const ground = (u, v) => spot(u, v / SP);
const phone = matchMedia('(pointer:coarse)').matches;

// ---------------------------------------------------------------- drawing
const AT = `void at(vec2 p,out ivec2 i,out vec2 f){int nc=textureSize(tops,0).x;float c=(p.x-ring.x)/ring.y;int k=int(floor(c)),lap=int(floor(float(k)/float(nc))),m=k-lap*nc;
 vec2 t=texelFetch(tops,ivec2(m,0),0).rg;float r=clamp((t.x+float(lap)*ring.z-p.y)/ring.y,0.,t.y-.0001);i=ivec2(m,int(r));f=vec2(c-floor(c),fract(r));}
vec2 tiny(ivec2 i,vec2 f,sampler2D s,float strip){int q=i.x*9+i.y;return(vec2(q%32,q/32)*64.+clamp(f*64.,.5,63.5))/vec2(textureSize(s,0))+vec2(0,strip/3.);}
`;
const VS = `#version 300 es
precision highp float;precision highp sampler2DArray;
in vec2 p,uv;in vec4 a,b,c;
uniform vec4 cam,room;uniform vec3 roomLamp;uniform float open;uniform sampler2D ov,tops;uniform vec3 ring;
out vec2 vuv,pos;out vec3 lamp;out vec3 to;out float h,al,ghost;flat out int kind;flat out float part,foot;flat out ivec2 tile;flat out vec2 root;
${AT}void main(){vuv=uv;tile=ivec2(b.xy+.5);root=b.xy;to=c.xyz;part=c.w;foot=b.z;pos=p;kind=int(a.x+.5);h=a.y;al=a.z;ghost=a.w;
 lamp=vec3(0);
 if(kind>0){ivec2 ti;vec2 tf;at(b.xy,ti,tf);lamp=textureLod(ov,tiny(ti,tf,ov,2.),0.).rgb;
  vec2 r=(b.xy-room.xy)/room.zw;if(r.x>.08&&r.x<.92&&r.y<-.12&&r.y>-.86)lamp=mix(lamp,roomLamp,open);}
 gl_Position=vec4((p-cam.xy)*cam.zw,0,1);}`;
const FS = (land) => `#version 300 es
#define LAND ${land}
precision highp float;precision highp int;precision highp sampler2DArray;precision highp usampler2D;
in vec2 vuv,pos;in vec3 lamp,to;in float h,al,ghost;flat in int kind;flat in float part,foot;flat in ivec2 tile;flat in vec2 root;out vec4 o;
uniform sampler2DArray tiles,sharp,hgt,people,inside,cars;uniform sampler2D ov,ovH,tops,things,props;uniform vec3 ring;uniform float lift;uniform usampler2D idx;
uniform vec4 room;uniform float dusk,time,open,lod,close;uniform vec4 feet[8],trodden;uniform vec3 geo,day,tunnel;
${AT}bool under(float x){return mod(x-tunnel.x,tunnel.z)<tunnel.y;}
vec3 light(vec3 d,vec3 n){n*=mix(vec3(.62,.76,1.10),vec3(1.12,1.05,.95),smoothstep(.10,.50,n.r));float k=dusk*dusk*(3.-2.*dusk),m=dusk*(1.-dusk)*4.;
 vec3 e=mix(day,vec3(1),k);vec3 c=mix(d*e,n,k)+max(n-d,0.)*m*.35;return c*1.14*mix(vec3(1),vec3(1.10,.90,.92),m*.7);}
float wave(vec2 q){return sin(q.x+1.3*sin(q.y*.7))*sin(q.y*1.1+1.7*sin(q.x*.6));}
// which tile this dot lies in, looked up once; water stays within the tile's own margin
ivec2 gi;vec2 gt;uvec4 ge;void here(){at(pos,gi,gt);ge=texelFetch(idx,gi,0);}
// one place in the world: the sharp tile if it is here, else the small picture of it
void look(vec2 q,out vec3 d,out vec3 n){
 vec2 t=gt+(q-pos)*vec2(1,-1)/ring.y;ivec2 i=gi;uvec4 e=ge;float f=float(e.g)/255.;d=n=vec3(0);
 if(f<1.){d=textureLod(ov,tiny(i,t,ov,0.),0.).rgb;n=textureLod(ov,tiny(i,t,ov,1.),0.).rgb;}
 if(f>0.){vec2 w=(t*504.+4.)/512.;float l=float(e.r)*2.;d=mix(d,textureLod(tiles,vec3(w,l),lod).rgb,f);n=mix(n,textureLod(tiles,vec3(w,l+1.),lod).rgb,f);}
 // the village is kept twice as fine by day; at night its lamplight borrows the fine drawing of the day
 if(e.a>0u&&close>0.){vec3 s=textureLod(sharp,vec3((t*1008.+8.)/1024.,float(e.b)),0.).rgb;f=close*float(e.a)/255.;n*=mix(vec3(1),clamp((s+.05)/(d+.05),.45,2.2),f);d=mix(d,s,f);}}
// where grass grows is marked in the picture of heights; feet press it down, and there it is darker
float grass(float b){return smoothstep(.18,.32,b)*(1.-smoothstep(.40,.46,b));}
float pressed(vec2 q){float o=0.;for(int i=0;i<8;i++){if(feet[i].w<=0.)break;float l=length((q-feet[i].xy)*vec2(1.,1./geo.y));o+=feet[i].z*smoothstep(feet[i].w,0.,l);}return min(o,1.);}
vec3 rise(){if(ge.g>0u)return textureLod(hgt,vec3((gt*252.+2.)/256.,float(ge.r)),0.).rgb;int k=gi.x*9+gi.y;return textureLod(ovH,(vec2(k%32,k/32)*64.+clamp(gt*64.,.5,63.5))/vec2(textureSize(ovH,0)),0.).rgb;}
// down in a gorge: marked by a middle value, so it must be read without blending
bool deep(){return ge.g>0u&&abs(texelFetch(hgt,ivec3(ivec2(gt*252.+2.),int(ge.r)),0).b-.5)<.02;}
${DOOR_GLSL}void main(){
 #if !LAND
 if(kind==4){float r=length(vuv),f=max(0.,1.-r);o=vec4(vec3(1.,.72,.36)*f*f*al,0);return;}
 if(kind==5){vec2 q=vuv*1.25;q.y-=.15;float a=atan(q.x,q.y)/3.14159,r=length(q),e=abs(a),d=(13.*e-22.*e*e+10.*e*e*e)/(6.-5.*e);o=vec4(vec3(.95,.36,.42),1)*smoothstep(.06,-.06,r-d)*al;return;}
 if(kind==10){float r=length(vuv);o=vec4(vec3(1.,.93,.78),1.)*smoothstep(1.,.9,r)*smoothstep(.62,.72,r)*al;return;}
 #endif
 // how far into the open house this dot lies
 vec2 rq=vec2(pos.x-room.x,room.y-pos.y)/room.zw;float in_=0.,lit=0.;vec3 rh=vec3(0);
 if(open>0.&&all(greaterThan(rq,vec2(0)))&&all(lessThan(rq,vec2(1)))){rh=textureLod(inside,vec3(rq,2.),0.).rgb;in_=rh.b*open;lit=rh.g*open;}
 float dim=mix(1.,.62,open*(1.-lit));
 #if LAND
 {
  gi=tile;gt=vuv;ge=texelFetch(idx,gi,0);vec3 g=rise();vec2 q=pos;float Hh=g.r*8.;
  q+=g.g*vec2(.0227*sin(pos.y*9.+time*1.6+2.*sin(pos.x*3.)),.0151*sin(pos.x*7.-time*1.2));
  float press=0.;
  if(all(greaterThan(pos,trodden.xy))&&all(lessThan(pos,trodden.zw))){press=grass(g.b)*pressed(pos);}
  vec3 d,n;int k=swung>0?doorway(Hh):-1;vec2 lt=vec2(-1);float shut=1.;
  if(k>=0){vec2 t=across(pos-doA[k].xy,doA[k].zw,doB[k].xy);lt=across(pos-doA[k].xy,doB[k].zw,doB[k].xy);shut=doC[k].z;
   // the leaf shows its own boards, turned with it, even where they lie on the next tile; beside it you see into the hallway
   if(within01(lt)){at(doA[k].xy+doA[k].zw*lt.x+doB[k].xy*lt.y,gi,gt);ge=texelFetch(idx,gi,0);q=pos;}
   else{float f=smoothstep(0.,.55,t.y),e=min(t.x,1.-t.x);
    d=mix(vec3(.50,.34,.20),vec3(.15,.095,.065),f)*(.7+.3*smoothstep(0.,.14,e));
    n=mix(vec3(.95,.62,.30),vec3(.62,.34,.15),f)*(.72+.28*smoothstep(0.,.14,e));}}
  if(k<0||within01(lt)){look(q,d,n);if(k>=0){d*=mix(1.,.62,shut);n*=mix(1.,.80,shut);}}
  vec3 c=light(d,n)*(1.-.30*press);
  if(g.g>0.){float gl=wave(vec2(pos.x*5.5+sin(pos.y*3.)*1.2,pos.y*15.+time*1.5))*wave(vec2(pos.x*3.-time*.5,pos.y*10.-time*.7));
   c+=g.g*smoothstep(.45,1.,gl)*mix(vec3(.42,.38,.30),vec3(.16,.22,.34),dusk);}
  if(in_>0.){vec3 a=textureLod(inside,vec3(rq,0.),0.).rgb,b=textureLod(inside,vec3(rq,1.),0.).rgb;
   float fire=.06*sin(time*9.)*sin(time*5.3)*smoothstep(.5,.9,a.r-a.b);c=mix(c,light(a,b*1.1)*(1.+fire),in_);}
  o=vec4(c*dim,1);}
 #else
 vec4 c;float z=h,raw=1.;
 if(kind==11){ // a blade of grass that gives way: it takes its color from the ground it grows on
  float a=clamp((1.-abs(vuv.y))/max(fwidth(vuv.y),.001),0.,1.);at(root,gi,gt);ge=texelFetch(idx,gi,0);if(ge.g==0u||in_>.1)discard;
  float m=grass(rise().b);vec3 w=vec3((gt*504.+4.)/512.,float(ge.r)*2.),d=textureLod(tiles,w,1.).rgb,n=textureLod(tiles,w+vec3(0,0,1),1.).rgb;if(m<.4||d.g<d.r*1.02)discard;
  float s=mix(.55,1.42,vuv.x)*(.82+.4*ghost);here();a*=al*(1.-smoothstep(.12,.30,rise().r*8.-max(h,0.)));o=vec4(min(light(d*s,n*s)+vec3(.05,.045,0.)*vuv.x*(1.-dusk),1.)*dim,1.)*a;return;}
 here();vec3 Gm=rise();float Hm=Gm.r*8.,Hr=rh.r*8.;
 if(swung>0&&(kind==7||kind==8)&&doorway(Hm)>=0)Hm=0.;
 // what stands before this dot: the house outside gives way to the room as its roof lifts, and never all at once
 #define OVER(a,b,foot) mix(smoothstep(a,b,Hm-(foot)),smoothstep(a,b,Hr-(foot)),in_)
 if(kind==8){ // the shadow of a person, cast along the ground from their own outline
  float s=0.;vec2 e=vec2(.0022,.0044);s+=texture(people,vec3(vuv,ghost)).a*2.;s+=texture(people,vec3(vuv+e,ghost)).a+texture(people,vec3(vuv-e,ghost)).a+texture(people,vec3(vuv+vec2(e.x,-e.y),ghost)).a+texture(people,vec3(vuv-vec2(e.x,-e.y),ghost)).a;
  float hid=OVER(.35,.7,foot);o=vec4(0,0,0,s/6.*al*(1.-hid)*(1.-.75*dusk*dusk)*(1.-.5*in_));return;}
 if(kind==7){c=texture(people,vec3(vuv,ghost));vec3 n=c.rgb*(vec3(.16,.22,.40)+lamp*1.35);c.rgb=light(c.rgb,n);
  // you can always make out the traveler, even behind a tree
  float hid=OVER(.12,.30,max(z,0.))*(ghost>4.5?.55:1.);o=c*(1.-hid)*al;o.rgb*=dim;return;}
 if(kind==9){c=texture(props,vuv);vec3 n=to.z>.5?texture(props,to.xy).rgb:c.rgb*(vec3(.16,.22,.40)+lamp*1.35);c.rgb=light(c.rgb,n);
  float hid=ghost>.5?0.:OVER(.12,.30,max(z,0.));o=c*(1.-hid)*al;o.rgb*=dim;return;}
 if(kind==2&&part<1.5){ // only the train's shadow, which needs far less
  c=texture(cars,vec3(vuv,lift<.5?0.:2.));
  float gx1=pos.x*geo.x-pos.y/geo.y*sqrt(1.-geo.x*geo.x),dk=(1.-smoothstep(.03,.12,max(c.r,max(c.g,c.b))/max(c.a,.01)))*(1.-smoothstep(.90,.96,c.a));
  o=under(gx1)||deep()?vec4(0):c*dk*smoothstep(0.,1.1,h)*(1.-OVER(.35,.7,foot))*(1.-.6*dusk*dusk);return;}
 if(kind==2){vec3 n;vec2 hh=texture(cars,vec3(vuv,4.)).rg*8.;
  if(lift<.01){c=texture(cars,vec3(vuv,0.));n=texture(cars,vec3(vuv,1.)).rgb;z=hh.r;}
  else if(lift>.99){c=texture(cars,vec3(vuv,2.));n=texture(cars,vec3(vuv,3.)).rgb;z=hh.g;}
  else{c=mix(texture(cars,vec3(vuv,0.)),texture(cars,vec3(vuv,2.)),lift);n=mix(texture(cars,vec3(vuv,1.)).rgb,texture(cars,vec3(vuv,3.)).rgb,lift);z=lift>.5?hh.g:hh.r;}
  // what stands nearer to the eye than the traveler is drawn once more, over them
  if(ghost>.5){if(z<.85||(pos.y-z*geo.z)/geo.y>to.x-.10)discard;}
  raw=max(c.r,max(c.g,c.b));c.rgb=light(c.rgb,n*c.a);if(ghost>.5){o=c*dim;return;}}
 else{c=texture(things,vuv);if(to.z>0.)c=mix(c,texture(things,to.xy),to.z);raw=max(c.r,max(c.g,c.b));vec3 n=c.rgb*(vec3(.16,.22,.40)+lamp*1.35);if(kind==3)n=c.rgb*vec3(.50,.52,.62)+c.rgb*lamp*.6;c.rgb=light(c.rgb,n);if(kind==3){o=c*al*dim;return;}}
 float hid=OVER(.12,.30,max(z,0.));
 float gx=pos.x*geo.x-(pos.y-max(z,0.)*geo.z)/geo.y*sqrt(1.-geo.x*geo.x);bool gone=kind==2&&under(gx);
 // while you are aboard, trees in front of the train turn thin as glass
 if(kind==2||ghost>.5)hid*=1.-.86*lift;
 if(gone)hid=1.;
 float dark=(1.-smoothstep(.03,.12,raw/max(c.a,.01)))*(1.-smoothstep(.90,.96,c.a));
 if(part<1.5){hid=max(OVER(.35,.7,foot),gone?1.:0.);o=c*dark*(1.-hid)*(1.-.6*dusk*dusk)*(1.-.5*in_);return;}
 c*=1.-dark;
 vec4 s=vec4(1.,.90,.68,1)*.42*ghost*smoothstep(.8,1.,c.a)*(1.-.3*dusk);
 c.rgb*=dim;o=mix(c,s,hid)*al;
 #endif
}`;
const shader = (type, text) => {
  const s = gl.createShader(type);
  gl.shaderSource(s, text);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
  return s;
};
const NAMES = ['p', 'uv', 'a', 'b', 'c'];
const [landP, restP] = [1, 0].map((land) => {
  const q = gl.createProgram();
  gl.attachShader(q, shader(gl.VERTEX_SHADER, VS));
  gl.attachShader(q, shader(gl.FRAGMENT_SHADER, FS(land)));
  NAMES.forEach((k, i) => gl.bindAttribLocation(q, i, k));
  gl.linkProgram(q);
  if (!gl.getProgramParameter(q, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(q));
  return { q, at: {} };
});
// a value goes to both programs
const uni = (type, name, ...v) => { for (const o of [landP, restP]) { gl.useProgram(o.q); gl[`uniform${type}`](o.at[name] ??= gl.getUniformLocation(o.q, name), ...v); } };
const N = 16, buf = new Float32Array(6 * N * 4000);
let n = 0;
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
gl.bufferData(gl.ARRAY_BUFFER, buf.byteLength, gl.DYNAMIC_DRAW);
for (const [k, c, o] of [['p', 2, 0], ['uv', 2, 2], ['a', 4, 4], ['b', 4, 8], ['c', 4, 12]]) {
  const l = NAMES.indexOf(k);
  gl.enableVertexAttribArray(l);
  gl.vertexAttribPointer(l, c, gl.FLOAT, false, N * 4, o * 4);
}
gl.enable(gl.BLEND);
gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
uni('3f', 'ring', U00, CW, DV);
uni('3f', 'geo', rx, SP, CP);
uni('3f', 'tunnel', TB, TX - TB - .05, LX);
const RM = DATA.room, roomBox = [RM.u - RM.w / 2, RM.v + RM.h / 2, RM.w, RM.h];
uni('4f', 'room', ...roomBox);

let part = 2;
const ORDER = [0, 1, 2, 0, 2, 3];
// four corners, each x, y, u, v and height; (fu, fv) is the spot on the ground the thing belongs to
function quad(c, k, al, gh, fu, fv, z0 = 0, a = 0, b = 0, f = 0) {
  if (n > buf.length - 6 * N) return;
  for (const i of ORDER) {
    const q = c[i];
    buf[n++] = q[0]; buf[n++] = q[1]; buf[n++] = q[2]; buf[n++] = q[3];
    buf[n++] = k; buf[n++] = q[4]; buf[n++] = al; buf[n++] = gh;
    buf[n++] = fu; buf[n++] = fv; buf[n++] = z0; buf[n++] = 0;
    buf[n++] = q[2] + a; buf[n++] = q[3] + b; buf[n++] = f; buf[n++] = part;
  }
}
const inHill = (x) => mod(x - TB, LX) < TX - TB;
const inView = (u, v, r) => Math.abs(u - cam.u) < cam.w + r && Math.abs(v - cam.v) < cam.h + r;
const flat = (u, v, r, k, al) => quad([[u - r, v + r, -1, 1, 0], [u + r, v + r, 1, 1, 0], [u + r, v - r, 1, -1, 0], [u - r, v - r, -1, -1, 0]], k, al, 0, u, v);
function sprite(d, size, x, y, z, { al = 1, ghost = 0, s = 1, k = 1, to = null, f = 0 } = {}) {
  const [a, b, w, h, du, dv, p] = d, [SW, SH] = size;
  const u = U(x, y), v0 = V(x, y, z), l = u + du * s, t = v0 + dv * s, r = l + (w / p) * s, e = t - (h / p) * s;
  const ht = z + (t - v0) / CP, hb = z + (e - v0) / CP;
  quad([[l, t, a / SW, b / SH, ht], [r, t, (a + w) / SW, b / SH, ht], [r, e, (a + w) / SW, (b + h) / SH, hb], [l, e, a / SW, (b + h) / SH, hb]],
    k, al, ghost, u, v0, z, to ? (to[0] - a) / SW : 0, to ? (to[1] - b) / SH : 0, to ? f : 0);
}
const thing = (name, x, y, z = 0, o = {}) => sprite(DATA.things[name], DATA.thingsSize, x, y, z, { ...o, to: o.to && DATA.things[o.to] });
// the shadow lies where the evening sun throws it: along (along) for height, across (over) for breadth
const SHX = 1.49, SHY = -.138, OVX = .145, OVY = .637;
function person(who, frame, x, y, z, al = 1) {
  const d = DATA.people[who]?.[frame];
  if (!d) return;
  const layer = DRAWN.indexOf(who);
  if (part === 2) { sprite(d, DATA.peopleSize, x, y, z, { k: 7, ghost: layer, al }); return; }
  const [a, b, w, h, du, dv, p] = d, [SW, SH] = DATA.peopleSize, u = U(x, y), v = V(x, y, z), top = dv / CP, low = (dv - h / p) / CP;
  const c = (side, high, uu, vv) => [u + high * SHX + side * OVX, v + high * SHY + side * OVY, uu / SW, vv / SH, 0];
  quad([c(du, top, a, b), c(du + w / p, top, a + w, b), c(du + w / p, low, a + w, b + h), c(du, low, a, b + h)], 8, .58 * al, layer, u, v, z);
}
// front: only what stands nearer than that line is drawn, over whoever walks inside
function car(name, x, front) {
  const [a, b, w, h, du, dv, p] = CARS.at[name], [SW, SH] = CARS.size, u = U(x, T), v = V(x, T), l = u + du, t = v + dv, r = l + w / p, e = t - h / p;
  if (r < cam.u - cam.w || l > cam.u + cam.w || e > cam.v + cam.h || t < cam.v - cam.h) return;
  const at0 = n;
  // the picture of the engine ends before its shadow does: the shadow fades out towards that edge (the height is free for this)
  const end = (x0) => (part === 1 && name === 'loco' ? (w - x0) / p : 9);
  for (const [x0, x1, y0, y1] of CARS.at[name][7][part === 1 ? 1 : 0]) {
    const A = l + x0 / p, B = l + x1 / p, C = t - y0 / p, D = t - y1 / p;
    if (B > cam.u - cam.w && A < cam.u + cam.w) quad([[A, C, (a + x0) / SW, (b + y0) / SH, end(x0)], [B, C, (a + x1) / SW, (b + y0) / SH, end(x1)], [B, D, (a + x1) / SW, (b + y1) / SH, end(x1)], [A, D, (a + x0) / SW, (b + y1) / SH, end(x0)]], 2, 1, front === undefined ? 0 : 1, u, v, .12);
  }
  if (front !== undefined) for (let i = at0 + 12; i < n; i += N) buf[i] = front;
}
// a wheel or a rod, seen flat and turned about its pin; most: how far forward of the pin it may be seen
function flatCar(name, x, y, z, turn = 0, most = 9) {
  const [a, b, w, h, left, top, p] = CARS.at[name], [SW, SH] = CARS.size, c = Math.cos(turn), s = Math.sin(turn);
  if (inHill(x - .3) || !inView(U(x, y), V(x, y), 2)) return;
  const right = Math.min(left + w / p, most), low = top - h / p, far = a + (right - left) * p;
  const q = (X, Z, uu, vv) => { const k = X * c - Z * s, l = X * s + Z * c; return [U(x + k, y), V(x + k, y, z + l), uu / SW, vv / SH, 0]; };
  quad([q(left, top, a, b), q(right, top, far, b), q(right, low, far, b + h), q(left, low, a, b + h)], 2, 1, 0, U(x, y), V(x, y));
}

// ---------------------------------------------------------------- the train, in its own measure: x forward from the engine's middle, y away from the eye
const ROLL = [['loco', 0], ['coach', -6.35], ['dining', -12.1], ['saloon', -17.55]], CRANK = .158, TAIL = -20.8, DECK = .62, DOOR = [-3.83, .32];
// the small wheels: under the engine's nose and its tender, and four on each car
const SMALL = [1.66, -2.265, -3.105, ...[-6.35, -12.1].flatMap((c) => [-1.86, -1.14, 1.14, 1.86].map((q) => c + q)), ...[-1.56, -.84, .84, 1.56].map((q) => q - 17.55)];
const AISLE = [[-20.5, 0], [-3.75, 0], [-3.3, -.28], [-1.75, -.28], [-1.35, -.05], [-.9, -.05]];
const aisle = (x) => { let i = 0; while (i < AISLE.length - 2 && AISLE[i + 1][0] < x) i++; const [a, b] = [AISLE[i], AISLE[i + 1]]; return mix(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]), 0, 1)); };
// where there is floor to stand on: from x, to x, from y, to y
const FLOORS = [[-1.55, -.98, -.5, .4], [-3.4, -1.6, -.55, -.12], ...[-6.35, -12.1].flatMap((o) => [[o - 2.75, o - 2.3, -.55, .55], [o + 2.3, o + 2.75, -.55, .55], [o - 2.3, o + 2.3, -.15, .15]]), [-6.5, -5.85, -.6, .1], [-15.55, -15, -.55, .55], [-19.55, -15.55, -.18, .2], [-16.6, -15.9, -.6, .2], [-20.55, -19.6, -.6, .6], [-20.5, -3.6, -.1, .1]];
const SEATS = [...[0, 1, 2, 3].flatMap((k) => [.5, -.5].filter((y) => k !== 2 || y > 0).flatMap((y) => [-1, 1].map((d) => ({ x: -6.35 - 2.25 + (k + .5) * .9 + d * .27, y, a: d < 0 ? 0 : Math.PI })))),
  ...[0, 1, 2, 3].flatMap((k) => [.5, -.5].filter((y) => k !== 3 || y > 0).flatMap((y) => [-1, 1].map((d) => ({ x: -12.1 - 2.25 + (k + .5) * .9 + d * .36, y, a: d < 0 ? 0 : Math.PI })))),
  ...[[-1.45, .46, -.5], [-.72, .48, -2.5], [-1.42, -.48, .5], [.18, .48, -.6], [.9, .48, -2.6], [-.45, -.5, 2.4], [-2.87, .4, -1.9]].map(([x, y, a]) => ({ x: x - 17.55, y, a }))];
// which place on the train a spot on the screen shows
function onTrain(u, v) {
  const [x, y] = ground(u, v - DECK * CP), lx = x - train.x, ly = y - T;
  if (lx > TAIL && lx < 2.4 && ly > -.95 && ly < 1.5) return [lx, clamp(ly, -.7, .7)];
  const [x2, y2] = ground(u, v - 1.9 * CP), l2 = x2 - train.x;
  return l2 > TAIL && l2 < 2.4 && Math.abs(y2 - T) < 1.1 ? [l2, clamp(y2 - T, -.7, .7)] : null;
}
const SIT = .0;
function walkTrain(lx, ly, then) {
  let to = null, bd = 1e9;
  const s = SEATS.map((q) => [Math.hypot(q.x - lx, q.y - ly), q]).sort((a, b) => a[0] - b[0])[0];
  if (s[0] < .3) to = s[1];
  else for (const [a, b, c, d] of FLOORS) { const x = clamp(lx, a, b), y = clamp(ly, c, d), e = Math.hypot(x - lx, y - ly); if (e < bd) { bd = e; to = { x, y }; } }
  me.seat = null;
  const way = [[me.lx, aisle(me.lx)]], f = to.x > me.lx;
  for (const [x, y] of f ? AISLE : [...AISLE].reverse()) if (f ? x > me.lx && x < to.x : x < me.lx && x > to.x) way.push([x, y]);
  way.push([to.x, aisle(to.x)], [to.x, to.y]);
  me.tw = way; me.sitAt = to.a === undefined ? null : to; me.tthen = then || null;
}

// ---------------------------------------------------------------- where you can walk: 0 no, 1 grass, 2 a path or a floor
const G = DATA.cells, C = .25, [GX0, GX] = WORLD.grid, walk = new Uint8Array(GX * G), rise = new Uint8Array(GX * G);
DATA.walk.forEach((r, j) => { let i = (-54 - GX0) / C; for (let k = 0; k < r.length; k += 2) { walk.fill(r[k], j * GX + i, j * GX + i + r[k + 1]); i += r[k + 1]; } });
// the land's own ground joins the village's; the way west goes past the tunnel, and the rails east of the stream can be walked
async function landFloor() {
  const im = await bitmap(`${LINE}/ring/nav.webp`, true), c = Object.assign(document.createElement('canvas'), { width: GX, height: G }), x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(im, 0, 0); im.close();
  const d = x.getImageData(0, 0, GX, G).data;
  for (let i = 0; i < GX * G; i++) if (d[i * 4 + 2] > 99) { walk[i] = Math.round(d[i * 4] / 100); rise[i] = d[i * 4 + 1]; }
  for (let j = 0; j < G; j++) for (let i = 0; i < GX; i++) { const q = j * GX + i, a = cx(q), b = cy(q); if (Math.abs(b - T) < 1.3 && a > 16 && a < 44 || Math.abs(b - T + 10.1) < .8 && a > -62 && a < -17) walk[q] = Math.max(walk[q], 2); }
}
const cell = (x, y) => { const i = Math.floor((x - GX0) / C), j = Math.floor(y / C + G / 2); return i < 1 || j < 1 || i >= GX - 1 || j >= G - 1 ? -1 : j * GX + i; };
const cx = (i) => GX0 + ((i % GX) + .5) * C, cy = (i) => (Math.floor(i / GX) - G / 2 + .5) * C;
const open = (x, y) => { const c = cell(x, y); return c >= 0 && walk[c] > 0; };
const block = (x, y, r) => { for (let i = 0; i < GX * G; i++) if (walk[i] && Math.hypot(cx(i) - x, cy(i) - y) < r) walk[i] = 0; };
const clear = (a, b, c, d) => { const L = Math.hypot(c - a, d - b), k = Math.ceil(L / .1); for (let i = 0; i <= k; i++) if (!open(a + (c - a) * i / k, b + (d - b) * i / k)) return false; return true; };
function nearest(x, y, far = 6) {
  const c0 = cell(x, y);
  if (c0 >= 0 && walk[c0]) return c0;
  for (let r = 1; r < far / C; r++) {
    let b = -1, bd = 1e9;
    for (let a = -r; a <= r; a++) for (const [i, j] of [[a, -r], [a, r], [-r, a], [r, a]]) {
      const c = cell(x + i * C, y + j * C);
      if (c < 0 || !walk[c]) continue;
      const d = Math.hypot(cx(c) - x, cy(c) - y);
      if (d < bd) { bd = d; b = c; }
    }
    if (b >= 0) return b;
  }
  return -1;
}
// The way from one place to another. It works in small helpings, so that no single frame has to wait for it.
const cost = new Float32Array(GX * G), from = new Int32Array(GX * G), seen = new Uint32Array(GX * G);
let round = 0;
function* seek(x0, y0, x, y, lanes) {
  const s = nearest(x0, y0), e = nearest(x, y);
  if (s < 0 || e < 0) return [];
  const id = ++round, ei = e % GX, ej = (e / GX) | 0, heap = [s], key = [0];
  const far = (c) => { const a = Math.abs((c % GX) - ei), b = Math.abs(((c / GX) | 0) - ej); return Math.max(a, b) + .414 * Math.min(a, b); };
  const push = (c, k) => { let i = heap.push(c) - 1; key.push(k); while (i) { const p = (i - 1) >> 1; if (key[p] <= k) break; heap[i] = heap[p]; key[i] = key[p]; i = p; } heap[i] = c; key[i] = k; };
  const pop = () => {
    const t = heap[0], c = heap.pop(), k = key.pop(), L = heap.length;
    if (L) { let i = 0; for (;;) { let m = 2 * i + 1; if (m >= L) break; if (m + 1 < L && key[m + 1] < key[m]) m++; if (key[m] >= k) break; heap[i] = heap[m]; key[i] = key[m]; i = m; } heap[i] = c; key[i] = k; }
    return t;
  };
  cost[s] = 0; from[s] = -1; seen[s] = id;
  let done = 0, best = s, bd = far(s);
  while (heap.length) {
    const c = pop();
    if (c === e) { best = e; break; }
    if (++done % 900 === 0) yield null;
    if (!lanes && done > 40000) break;
    const f = far(c);
    if (f < bd) { bd = f; best = c; }
    for (let a = -1; a < 2; a++) for (let b = -GX; b <= GX; b += GX) {
      const q = c + a + b;
      if (q === c || !walk[q] || !walk[c + a] || !walk[c + b]) continue;
      const d = cost[c] + (a && b ? 1.414 : 1) * (lanes && walk[q] === 1 ? 1.9 : 1);
      if (seen[q] !== id || d < cost[q] - 1e-4) { seen[q] = id; cost[q] = d; from[q] = c; push(q, d + far(q)); }
    }
  }
  const r = [];
  for (let c = best; c >= 0 && c !== s; c = from[c]) r.push([cx(c), cy(c)]);
  r.reverse();
  const o = [];
  let a = x0, b = y0, i = 0;
  const step = lanes ? 9 : 400;
  while (i < r.length) { let j = i; while (j + 1 < r.length && j - i < step && clear(a, b, ...r[j + 1])) j++; o.push(r[j]); [a, b] = r[j]; i = j + 1; }
  return o;
}
const now = (it) => { for (;;) { const { done, value } = it.next(); if (done) return value; } };
const [PX, PY, PL] = DATA.pier, bake = DATA.houses[0];
const inHouse = (x, y, m = 0) => { const a = x - bake.x, b = y - bake.y, c = Math.cos(bake.r), s = Math.sin(bake.r); return Math.abs(a * c + b * s) < 2.85 + m && Math.abs(-a * s + b * c) < 2.3 + m; };
const arch = ([a, b], x, y, lift) => { const p = (x - a) * rx + (y - b) * ry, q = (x - a) * fx + (y - b) * fy; return Math.abs(p) < 2.1 && Math.abs(q) < .85 ? .15 + lift * Math.cos(p / 2 * 1.35) : 0; };
const floor = (x, y) => {
  if (Math.abs(x) < 5.5 && Math.abs(y - T - 2.1) < .98) return .2;
  if (Math.abs(y - T) < 1.1) return .2;
  if (x > PX - .1 && x < PX + PL && Math.abs(y - PY) < .6) return .21;
  if (inHouse(x, y)) return .125;
  return arch(DATA.fb, x, y, .28) || arch(DATA.sb, x, y, .36) || rise[Math.max(0, cell(x, y))] / 255 * 8;
};

// ---------------------------------------------------------------- places, as the villagers know them
const house = (kind, k = 0) => DATA.houses.filter((h) => h.kind === kind)[k];
// a spot beside a house, in the house's own measure; a is where you look: 0 along its front, -90 away from it
const by = (h, lx, ly, a = -90) => { const c = Math.cos(h.r), s = Math.sin(h.r); return { x: h.x + lx * c - ly * s, y: h.y + lx * s + ly * c, a: h.r + a * Math.PI / 180 }; };
const seenAt = (u, g, a = 0) => { const [x, y] = spot(u, g); return { x, y, a: psi + a * Math.PI / 180 }; };
const around = (u, g, deg, r, turn = 0) => { const [x, y] = spot(u, g), t = deg + turn; return { x: x + Math.cos(t) * r, y: y + Math.sin(t) * r, a: t + Math.PI }; };
const onBench = (u, g, r, side) => { const [x, y] = spot(u, g); return { x: x + Math.cos(r) * side, y: y + Math.sin(r) * side, a: r - Math.PI / 2, act: 'sit' }; };
const mill = house('mill'), inn = house('inn'), boats = house('boathouse');
const { DOORS, atDoor, home, through, shutFor, swing } = makeDoors({ bake, mill, cottage: house('chaletB', 3), station: { x: 0, y: T + 4.1, r: 0, s: 1 }, own: house('chaletB') });
const FRONT = DOORS[4], STEP = atDoor(FRONT, 0, -.9);
const PLACES = {
  oven: { ...by(bake, -1.55, .63, 90), act: 'work' }, table: { ...by(bake, -.85, .62, -90), act: 'work' }, counter: { ...by(bake, 1.45, .28, -90), act: 'idle' },
  bedBakery: { ...by(bake, 1.8, .9, 0), act: 'in' }, shop: { ...by(bake, 1.5, -1.1, 90), act: 'idle' },
  platform: { x: 1.6, y: T + 1.75, a: -Math.PI / 2, act: 'idle' }, platformBread: { x: .7, y: T + 1.8, a: 0, act: 'talk' }, stationBench: { x: -1.45, y: T + 2.62, a: -Math.PI / 2, act: 'sit' },
  bedStation: home(DOORS[2]), chapel: { ...by(house('chapel'), -.85, -1.0, 90), act: 'work' },
  lampA: { ...seenAt(-8.0, -7.3, 90), act: 'talk' }, lampB: { ...seenAt(-13.0, -1.3, 90), act: 'talk' }, lampC: { ...seenAt(-2.9, -5.5, 90), act: 'talk' },
  benchA: onBench(-2.4, -6.1, 2.6, -.3), benchB: onBench(-2.4, -6.1, 2.6, .32),
  innA: { ...around(-15.0, .9, .4, .62, 2.4), act: 'sit' }, innA2: { ...around(-15.0, .9, .4, .62, .3), act: 'sit' }, innB: { ...around(-14.2, 2.6, .4, .62, 4.4), act: 'sit' },
  chessA: { ...around(-15.0, .9, .4, .62, 2.4), act: 'sit' }, chessB: { ...around(-15.0, .9, .4, .62, .3), act: 'sit' },
  shore: { ...seenAt(3.3, -29.0, -20), act: 'idle' }, pierEnd: { x: PX + PL - .6, y: PY, a: -.2, act: 'idle' },
  millDoor: { ...by(mill, .25, -2.0, -90), act: 'idle' }, millDoorB: { ...by(mill, -.35, -2.0, -70), act: 'idle' }, millSacks: { ...by(mill, -.95, -2.15, 90), act: 'work' }, bedMill: home(DOORS[1]),
  bees: { ...seenAt(20.4, -18.6, 90), act: 'talk' }, beesB: { ...seenAt(21.3, -18.7, 90), act: 'work' },
  greenhouse: { ...seenAt(-11.5, -12.9, 80), act: 'idle' }, hay: { ...seenAt(-27.3, -7.9, -60), act: 'talk' }, hens: { ...seenAt(-20.6, -5.0, 60), act: 'idle' },
  bridge: { x: DATA.fb[0] + .1, y: DATA.fb[1] - .1, a: psi - Math.PI / 2, act: 'idle' },
  garden: { ...seenAt(-18.9, -14.0, 90), act: 'work' }, boat: { ...seenAt(-4.2, -31.0, 80), act: 'work' }, lakeBench: onBench(11.4, -10.6, 1.2, 0), woodpile: { ...seenAt(-3.0, -26.4, 90), act: 'work' },
  bedBoat: home(DOORS[3]),
  fireA: { ...around(-7.3, -23.6, .6, 1.13), act: 'sit' }, fireB: { ...around(-7.3, -23.6, 2.5, 1.13), act: 'sit' }, fireC: { ...around(-7.3, -23.6, 4.3, 1.13), act: 'sit' },
};

// ---------------------------------------------------------------- who is about
const me = { ...seenAt(-1.2, -4.9), z: 0, a: psi - 1.2, way: [], step: 0, go: 0, then: null, pet: 0, ride: false };
const cows = [seenAt(-24.3, -16.4), seenAt(-27.0, -18.3)].map((c, i) => ({ ...c, t: i * 2, joy: 0 }));
const sheep = [[-8.8, -16.0], [-12.2, -17.6], [-9.4, -17.6]].map(([u, g], i) => ({ ...seenAt(u, g), t: i * 2.3, joy: 0 }));
for (const c of cows) block(c.x, c.y, .95);
for (const c of sheep) block(c.x, c.y, .55);
for (const [x, y, r] of [[-28, -7, .66], [-28.5, -9.9, .66], [-28.9, -6.2, .5]]) block(x, y, r); // the haystacks
const hens = Array.from({ length: 6 }, (_, i) => ({ ...seenAt(-20.3 + Math.cos(i * 1.3) * 1.1, -4.9 + Math.sin(i * 1.9) * .6), a: i, t: i * .7, to: null }));
const PEOPLE = Object.keys(VILLAGERS), DRAWN = [...PEOPLE, Traveler.who]; // the traveler is drawn the same way as the neighbors
const folk = PEOPLE.map((id) => ({ id, ...VILLAGERS[id], x: 0, y: 0, z: 0, a: 0, way: null, step: 0, slot: -1, told: 0, al: 1, talk: 0, turnTo: 0 }));
const slotAt = (p, h) => { let k = p.day.length - 1; p.day.forEach((s, i) => { if (h >= s[0]) k = i; }); return k; };
const NAMED = [[38, 'The high pasture'], [WORLD.off[0] + 29, 'Five Arches'], [WORLD.off[0] + 62, 'Stillwater'], [WORLD.off[0] + 90, 'Applecross'], [WORLD.off[0] + 113, 'The lavender fields'], ...(WORLD.off[1] ? [[WORLD.off[1] + 3, 'Tulip mills'], [WORLD.off[1] + 31, 'Market Weir'], [WORLD.off[1] + 66, 'The broad river'], [WORLD.off[1] + 88, 'The old keep'], [WORLD.off[1] + 104, 'Willow pond']] : [])];
const STOP = -.6, PACE = [2.2, 3.6, 5.2], train = { x: TX, v: 0, wait: 0, gone: 0, turn: 0, puff: 0, state: 'come' }, bits = [];
train.x = -9; train.pace = 1;
let clock = 16 + 40 / 60, dusk = 0, time = 0, roomOpen = 0, roomReady = false;
let lift = 0;
const cam = { u: 0, v: 0, z: 0, w: 20, h: 20, free: 0, follow: null };
const chimneys = DATA.houses.flatMap((h) => ({ chaletA: [[.95, .3, 3.75]], chaletB: [[-.7, .3, 2.9]], bakery: [[-1.55, 1.2, 4.75]], inn: [[.9, .5, 4.7]], mill: [[-.8, .5, 4.2]], boathouse: [[-1.1, .3, 3.3]] }[h.kind] || []).map(([a, b, z]) => ({ ...by(h, a * h.s, b * h.s), z: z * h.s, t: Math.random(), bread: h.kind === 'bakery' })));
chimneys.push({ x: 1.6, y: T + 4.3, z: 3.75, t: .4 });
const flies = Array.from({ length: 46 }, () => { const [x, y] = spot(Math.random() * 54 - 27, Math.random() * 60 - 34); return { x, y, p: Math.random() * 9, q: Math.random() * 9 }; });
const puff = (x, y, z, s, l, vx = 0) => bits.length < 120 && inView(U(x, y), V(x, y, z), 4) && bits.push({ k: 3, x, y, z, s, l, t: 0, vx, g: .3 + Math.random() * .3 });
const hearts = (x, y, z) => { for (let i = 0; i < 4; i++) bits.push({ k: 5, x: x + Math.random() * .7 - .35, y, z: z + Math.random() * .2, s: .1 + Math.random() * .05, l: 1.6 + Math.random() * .6, t: -i * .14, vx: 0, g: .6 }); };
const fire = spot(-7.3, -23.6), wheelAt = by(mill, 2.12, -.25);

// ---------------------------------------------------------------- sound: our own recordings from the valley
let ac, mute = false;
const snd = {}, loops = {};
async function wake() {
  if (ac) { if (ac.state !== 'running') ac.resume(); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    ac.resume();
    ac.m = ac.createGain();
    ac.m.gain.value = mute ? 0 : 1;
    ac.m.connect(ac.destination);
    for (const k of ['day', 'night', 'stream', 'rolling', 'bell', 'puff', 'sheep', 'duck', 'knock']) {
      fetch(`${HERE}/sound/${k}.mp3`).then((r) => r.arrayBuffer()).then((b) => new Promise((y, f) => ac.decodeAudioData(b, y, f))).then((b) => {
        snd[k] = b;
        if (!'day night stream rolling'.includes(k)) return;
        const s = ac.createBufferSource(), g = ac.createGain();
        s.buffer = b; s.loop = true; g.gain.value = 0;
        s.connect(g).connect(ac.m); s.start(); loops[k] = g;
      }).catch(() => {});
    }
  } catch { /* no sound here */ }
}
const play = (k, v = 1, r = 1) => { if (!ac || !snd[k] || v < .01) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = snd[k]; s.playbackRate.value = r; g.gain.value = v; s.connect(g).connect(ac.m); s.start(); };
const near = (x, y, r) => clamp(1 - Math.hypot(U(x, y) - cam.u, V(x, y) - cam.v) / r, 0, 1) ** 1.5;

// ---------------------------------------------------------------- getting about
const say = (t, s = 4) => { const e = $('#say'); e.textContent = t; e.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => e.classList.remove('on'), s * 1000); };
const back = () => { cam.free = 0; cam.follow = null; $('#back').hidden = true; };
function go(x, y, then) {
  if (me.ride || me.goingIn) return;
  me.pet = 0;
  me.way = now(seek(me.x, me.y, x, y, false));
  if (me.way.length && open(x, y)) me.way[me.way.length - 1] = [x, y];
  me.way = through(me.way, me.x, me.y);
  me.then = then || null;
  back();
  const e = me.way.at(-1);
  if (e) bits.push({ k: 10, x: e[0], y: e[1], z: floor(...e), s: .3, l: .7, t: 0, vx: 0, g: 0 });
  else if (then) { me.then = null; then(); }
}
// your own house: you walk up to the door, it opens, and behind it lies another place
const awayFrom = (d) => Math.hypot(me.x - STEP.x, me.y - STEP.y) > d;
function goHome() {
  if (me.ride) return say('Your home is in the village. Get off at Lantern Halt.');
  go(STEP.x, STEP.y, () => {
    if (awayFrom(.5)) return;
    const in_ = atDoor(FRONT, 0, .3);
    me.goingIn = true; me.way = [[in_.x, in_.y]];
    me.then = () => { keepHour(clock); travel({ page: './home.html', title: 'Your home', words: 'Somebody left the fire on for you' }); };
  });
}
/** True where the tapped thing stands on your own house. */
const onHome = (x, y) => { const h = FRONT.h, a = x - h.x, b = y - h.y, c = Math.cos(h.r), s = Math.sin(h.r); return Math.abs(a * c + b * s) < 1.9 * h.s && Math.abs(b * c - a * s) < 1.5 * h.s; };
function pet(c, cow) {
  const s = cow ? [1.2, -.75] : [.2, -.95];
  go(c.x + s[0], c.y + s[1], () => {
    if (Math.hypot(c.x - me.x, c.y - me.y) > 2) return;
    me.turnTo = Math.atan2(c.y - me.y - (cow ? .3 : 0), c.x - me.x);
    me.pet = 2.6; c.joy = 3.2; hearts(c.x + (cow ? .5 : 0), c.y, 1.5);
    if (cow) play('knock', .25, 2.6); else play('sheep', .5);
  });
}
// where you could step down if the train stood at x
function landing(x) {
  if (inHill(x + 3) || inHill(x + TAIL)) return null;
  for (const r of [1.6, 1.9, 2.3]) for (const d of [1, -1]) { const y = T + d * r, q = x + DOOR[0]; if (open(q, y) && open(q, y + d * .3)) return [q, y]; }
  return null;
}
const halt = () => { if (train.state === 'wait') return; train.halt = 1; say(landing(train.x + train.v * train.v / 2.4) ? 'The driver is stopping for you.' : 'The driver will stop as soon as there is room.'); offer.k = null; };
const board = () => {
  if (train.state !== 'wait') return halt();
  const [x, y] = landing(train.x) || [train.x + DOOR[0], T + 1.5];
  go(x, me.y > T || Math.abs(y - T) > 2 ? y : 2 * T - y, () => {
    if (train.state !== 'wait' || Math.abs(me.y - T) > 2.6) return say('Just missed it. Tap it again and it will stop for you.');
    me.hop = { t: 0, x: me.x, y: me.y, z: me.z, to: 1 }; train.wait = Math.max(train.wait, 6);
  });
};
const getOff = () => {
  const q = train.state === 'wait' && landing(train.x);
  if (!q) return;
  train.wait = Math.max(train.wait, 12);
  walkTrain(...DOOR, () => { me.hop = { t: 0, x: q[0], y: q[1], z: floor(...q), to: 0 }; });
};
function whistle() {
  wake(); train.toot = 1; puff(train.x + .02, T, 2.3, .34, 1.1, .1); puff(train.x + .02, T, 2.4, .26, 1.3, .2);
  if (!ac) return;
  const g = ac.createGain(), t = ac.currentTime; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.07, t + .07); g.gain.setValueAtTime(.07, t + .75); g.gain.exponentialRampToValueAtTime(.0005, t + 1.5); g.connect(ac.m);
  for (const f of [587, 740, 880]) { const o = ac.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(f * .96, t); o.frequency.linearRampToValueAtTime(f, t + .12); o.connect(g); o.start(t); o.stop(t + 1.6); }
}
// the few things you can do where you stand on the train
const acts = $('#acts');
function offer() {
  const cab = me.ride && !me.hop && me.lx > -2.1, w = train.state === 'wait', k = !me.ride || me.hop ? '' : `${w ? 'w' : ''}${train.halt ? 'h' : ''}${cab ? 'c' : ''}${train.pace}`, door = !me.ride && !me.hop && !me.goingIn && !awayFrom(1.8);
  if (offer.k === k + door) return;
  offer.k = k + door;
  const L = door ? [['Go inside', goHome]] : !k ? [] : [...(w ? [['Get off', getOff], ['Depart', () => { train.wait = 0; }]] : []), ...(cab ? [['Whistle', whistle], ...(w ? [] : [['Slower', () => { train.pace = Math.max(0, train.pace - 1); }], ['Faster', () => { train.pace = Math.min(2, train.pace + 1); }]])] : w ? [] : [['To the engine', () => walkTrain(-1.25, -.1)]]), ...(w || train.halt ? [] : [['Stop here', halt]])];
  acts.replaceChildren(...L.map(([t, f]) => { const b = document.createElement('button'); b.textContent = t; b.addEventListener('click', () => { wake(); f(); }); return b; }));
  acts.hidden = !L.length;
}
// ---- talking: what they are doing now, and then one more piece of who they are
const talk = { who: null, pages: [], k: 0 };
function meet(p) {
  if (p.hidden) return;
  const d = Math.hypot(p.x - me.x, p.y - me.y), t = Math.atan2(me.y - p.y, me.x - p.x);
  if (d < 1.5 && !me.ride) return greet(p);
  p.hold = 9;
  // stand before them if there is room, or else as near as the floor allows
  const sit = p.act === 'sit' || p.act === 'work', a = sit ? p.a : t;
  let best = null, bd = 1e9;
  for (let k = 0; k < 16; k++) for (const r of [.85, 1.15]) {
    const b = k * Math.PI / 8, x = p.x + Math.cos(b) * r, y = p.y + Math.sin(b) * r, w = Math.abs(near0(b - a)) * (sit ? .5 : .9) + Math.hypot(x - me.x, y - me.y) * .1 + (r > 1 ? .2 : 0);
    if (open(x, y) && w < bd) { bd = w; best = [x, y]; }
  }
  go(...(best || [p.x, p.y]), () => (Math.hypot(p.x - me.x, p.y - me.y) < 3 ? greet(p) : say(`${p.name.split(' ')[0]} has walked on.`)));
}
function greet(p) {
  me.turnTo = Math.atan2(p.y - me.y, p.x - me.x);
  p.talk = 1;
  const line = p.way ? 'Walk with me a little? I’m on my way somewhere.' : p.day[p.slot][3];
  talk.who = p; talk.k = 0;
  talk.pages = [line, ...(p.story[p.told] || [])];
  if (p.told < p.story.length) p.told++;
  hearts(p.x, p.y, 1.5);
  page();
}
function page() {
  const t = $('#talk');
  if (!talk.who || talk.k >= talk.pages.length) { t.hidden = true; if (talk.who) talk.who.talk = 0; talk.who = null; $('#say').style.display = ''; return; }
  t.hidden = false; $('#say').style.display = 'none';
  t.querySelector('img').src = `${HERE}/people/${talk.who.id}-face.webp`;
  t.querySelector('h2').textContent = talk.who.name;
  t.querySelector('p').textContent = talk.pages[talk.k].replaceAll('{you}', () => Traveler.said);
}
const next = () => { talk.k++; page(); };
$('#talk').addEventListener('click', next);
// ---- the book of neighbors
function book(show) {
  $('#book').hidden = !show; $('#who').setAttribute('aria-expanded', show);
  if (!show) return;
  const own = entry('home', 'Your home', 'The house behind the square', 'Walk there, and go in', () => { book(false); goHome(); });
  const you = entry(Traveler.who, Traveler.name, 'You', 'Change your name or your looks', () => { book(false); Traveler.choose(); });
  $('#book ul').replaceChildren(you, own, ...folk.map((p) => entry(p.id, p.name, p.role, `Now: ${doing(p).replace(/^./, (c) => c.toLowerCase())}`, () => { book(false); watch(p); })));
}
function entry(id, name, role, more, then) {
  const li = document.createElement('li'), b = document.createElement('button'), i = document.createElement('img'), d = document.createElement('span');
  i.src = id === 'home' ? 'art/maps/curtain/home.webp' : `${HERE}/people/${id}-face.webp`; i.alt = '';
  const nm = document.createElement('b'), r = document.createElement('small'), w = document.createElement('small');
  nm.textContent = name; r.textContent = role; w.textContent = more;
  d.append(nm, r, w); b.append(i, d); li.append(b);
  b.addEventListener('click', then);
  return li;
}
// the other traveler's pictures take the place of the first one's, and only then are they drawn
let dressing = Promise.resolve();
const dress = () => { dressing = dressing.then(async () => {
  const k = PEOPLE.length, who = Traveler.who;
  if (who !== DRAWN[k]) { await picture(`${HERE}/people/${who}.webp`, 'people', { alpha: 1, layer: k }); DRAWN[k] = who; }
}).catch(console.error); };
const doing = (p) => { const t = p.day[p.slot][2]; return t; };
function watch(p) { cam.follow = p; cam.free = 0; $('#back').hidden = false; say(`${p.name.split(' ')[0]}: ${doing(p)}`, 5); }
$('#who').addEventListener('click', () => book($('#book').hidden));
$('#shut').addEventListener('click', () => book(false));
$('#back').addEventListener('click', back);

const onThing = (x, y, z, R, u, v) => Math.hypot(U(x, y) - u, V(x, y, z) - v) < R;
function tap(px, py) {
  wake();
  if (!$('#book').hidden) return book(false);
  if (talk.who) return next();
  const r = cv.getBoundingClientRect(), u = cam.u + (px - r.width / 2) / cam.z, v = cam.v - (py - r.height / 2) / cam.z;
  if (me.ride) {
    if (me.hop) return;
    const q = onTrain(u, v);
    if (q) return walkTrain(...q);
    if (train.state === 'wait') return getOff();
    return say('Tap Stop here, and you can get off and walk.');
  }
  const shown = (p) => !p.hidden && (!inHouse(p.x, p.y) || roomOpen > .5);
  const q = folk.filter((p) => shown(p) && onThing(p.x, p.y, p.z + .75, .75, u, v)).sort((a, b) => Math.hypot(U(a.x, a.y) - u, V(a.x, a.y, .7) - v) - Math.hypot(U(b.x, b.y) - u, V(b.x, b.y, .7) - v))[0];
  if (q) return meet(q);
  for (const c of cows) if (onThing(c.x + .2, c.y, .75, 1.05, u, v)) return pet(c, true);
  for (const c of sheep) if (onThing(c.x, c.y, .45, .7, u, v)) return pet(c, false);
  if (!inHill(train.x - 2) && onTrain(u, v)) return board();
  const ch = house('chapel');
  if (Math.abs(U(ch.x, ch.y) - .5 - u) < 1.3 && v > V(ch.x, ch.y) - .8 && v < V(ch.x, ch.y, 5)) play('bell', .5);
  // the bakery opens to whoever taps on it from outside
  const inNow = inHouse(me.x, me.y);
  const z = heightAt(u, v), [gx, gy] = ground(u, v - z * CP), [hx, hy] = ground(u, v - .12 * CP);
  if (inNow && inHouse(hx, hy, .1)) return go(hx, hy);
  if (!inNow && z > .5 && inHouse(gx, gy, .5)) { const d = by(bake, -.95, -1.25); return go(d.x, d.y); }
  if (z > .3 && onHome(gx, gy)) return goHome();
  go(gx, gy);
}
let hm = null;
function tileAt(u, v) { const k = Math.floor((u - U00) / CW), lap = Math.floor(k / NC), c = k - lap * NC, [t, n] = TOPS[c], y = clamp((t + lap * DV - v) / CW, 0, n - .001); return [c, Math.floor(y), (u - U00) / CW - k, y % 1]; }
const heightAt = (u, v) => { if (!hm) return 0; const [c, j, a, b] = tileAt(u, v), q = c * NR + j, x = (q % 32) * 64 + Math.floor(a * 64), y = Math.floor(q / 32) * 64 + Math.floor(b * 64); return hm.d[(y * hm.w + x) * 4] / 255 * 8; };
const pts = new Map();
let moved = 0, pinch = 0, want = 1;
const zoom = (k) => { want = clamp(want * k, .62, 2.1); };
cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) moved = 0; else moved = 99; pinch = 0; });
cv.addEventListener('pointermove', (e) => {
  const p = pts.get(e.pointerId);
  if (!p) return;
  const dx = e.clientX - p[0], dy = e.clientY - p[1];
  if (pts.size === 1) {
    moved += Math.hypot(dx, dy);
    if (moved < 8) return;
    cam.u -= dx / cam.z; cam.v += dy / cam.z; cam.free = 1; cam.follow = null; $('#back').hidden = false; cam.vu = -dx / cam.z; cam.vv = dy / cam.z;
  }
  p[0] = e.clientX; p[1] = e.clientY;
  if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(d / pinch); pinch = d; }
});
const up = (e) => { if (!pts.delete(e.pointerId)) return; if (e.type === 'pointerup' && moved < 8 && !pts.size) { const r = cv.getBoundingClientRect(); tap(e.clientX - r.left, e.clientY - r.top); } };
cv.addEventListener('pointerup', up);
cv.addEventListener('pointercancel', up);
cv.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(-e.deltaY * .0016)); }, { passive: false });
const keys = new Set();
addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  const k = e.key.toLowerCase();
  if (k === 'escape') { book(false); talk.pages = []; page(); return; }
  if ((k === ' ' || k === 'e' || k === 'enter') && e.target.tagName !== 'BUTTON') {
    e.preventDefault(); wake();
    if (talk.who) return next();
    if (me.ride) return train.state === 'wait' ? getOff() : whistle();
    if (!awayFrom(1.8)) return goHome();
    const d = (c) => Math.hypot(c.x - me.x, c.y - me.y), c = [...cows, ...sheep, ...folk.filter((p) => !p.hidden)].sort((a, b) => d(a) - d(b))[0];
    if (d(c) < 3) { if (c.story) meet(c); else pet(c, cows.includes(c)); } else if (Math.abs(me.y - T) < 4) board();
    return;
  }
  keys.add(k);
  if (/^arrow/.test(k)) e.preventDefault();
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => keys.clear());
const dial = $('#day');
const words = (h) => { const m = Math.floor(h * 60 + .01), a = Math.floor(m / 60) % 24; return `${a % 12 || 12}:${String(Math.floor(m % 60 / 5) * 5).padStart(2, '0')} ${a < 12 ? 'am' : 'pm'}`; };
dial.addEventListener('input', () => { const h = dial.value / 60; folk.forEach((p) => { p.leap = 1; }); clock = h; });
$('#sound').addEventListener('click', () => { mute = !mute; $('#sound').setAttribute('aria-pressed', !mute); wake(); if (ac) ac.m.gain.value = mute ? 0 : 1; });

// ---------------------------------------------------------------- the light of each hour
const HOURS = [[0, 1, 1, 1, 1], [4.6, 1, 1, 1, 1], [5.8, .55, 1.0, .93, 1.02], [7, .08, 1.08, .95, .93], [8.5, 0, 1.04, 1.01, 1.0], [12, 0, 1.03, 1.05, 1.07], [16, 0, 1.03, 1.02, .98], [18, .04, 1.09, .95, .82], [19.2, .34, 1.08, .86, .78], [20.6, .84, 1, .9, .95], [21.4, 1, 1, 1, 1], [24, 1, 1, 1, 1]];
const light = [1, 1, 1];
function lightAt(h) { let i = 0; while (HOURS[i + 1][0] <= h && i < HOURS.length - 2) i++; const a = HOURS[i], b = HOURS[i + 1], t = ease(clamp((h - a[0]) / (b[0] - a[0]), 0, 1)); dusk = mix(a[1], b[1], t); for (let k = 0; k < 3; k++) light[k] = mix(a[k + 2], b[k + 2], t); }

// ---------------------------------------------------------------- a villager's moment
const busy = (x = 3.2) => train.x + TAIL < x + 1 && train.x + 2.6 + train.v * 2.6 > x - 1;
const onTrack = (y) => Math.abs(y - T) < 1.3;
function place(p, s) { p.x = s.x; p.y = s.y; p.a = p.turnTo = s.a; p.z = floor(s.x, s.y); p.way = null; p.act = s.act; p.out = s.step || null; p.hidden = s.act === 'in'; p.al = p.hidden ? 0 : 1; p.seek = null; }
let busySeeker = null;
function folkLive(p, dt) {
  const k = slotAt(p, clock), s = PLACES[p.day[k][1]];
  if (p.slot !== k) {
    p.slot = k;
    const far = !inView(U(p.x, p.y), V(p.x, p.y), 1) && !inView(U(s.x, s.y), V(s.x, s.y), 1);
    if (p.leap === undefined || (p.leap && (far || p.hidden))) place(p, s); else { p.todo = s; p.way = null; p.seek = null; }
    p.hurry = p.leap ? 1.7 : 1;
    if (cam.follow === p) say(`${p.name.split(' ')[0]}: ${doing(p)}`, 5);
  }
  p.leap = 0;
  // the station keeper steps out and waves whenever a train comes in
  const meets = p.id === 'anselm' && !p.todo && p.day[k][1] === 'platform' && train.x > -12 && train.x < 9;
  if (p.talk) { p.turnTo = Math.atan2(me.y - p.y, me.x - p.x); if (p.act === 'sit' || p.act === 'work') p.turnTo = p.seat ?? p.a; }
  if (p.hold > 0) p.hold -= dt;
  let sp = 0;
  if (p.todo && !p.talk) {
    if (p.hidden && p.way) { p.hidden = false; p.z = floor(p.x, p.y); }
    if (!p.hidden) p.al = Math.min(1, p.al + dt * 3);
    if (!p.way) {
      // whoever sleeps behind a door starts from its step, and ends by going in over it
      const from = p.out || [p.x, p.y], to = [p.todo.x, p.todo.y], step = p.todo.step;
      if (!p.seek && !busySeeker) { p.seek = seek(...from, ...(step || to), true); busySeeker = p; }
      if (p.seek && busySeeker === p) { const r = p.seek.next(); if (r.done) { p.way = [...(p.out ? [from] : []), ...through(r.value, ...from), ...(step ? [step] : []), to]; p.seek = null; busySeeker = null; } }
    } else if (p.way.length && !(p.hold > 0 && Math.hypot(p.x - me.x, p.y - me.y) < 4)) {
      const [a, b] = p.way[0], dx = a - p.x, dy = b - p.y, l = Math.hypot(dx, dy);
      if (l < .05) p.way.shift();
      else {
        const S = Math.min(l, p.speed * p.hurry * dt), ny = p.y + dy / l * S;
        p.turnTo = Math.atan2(dy, dx);
        if (!(onTrack(ny) && !onTrack(p.y) && busy()) && !shutFor(p.x, p.y, p.x + dx / l * S, ny)) { p.x += dx / l * S; p.y = ny; sp = S / dt; }
      }
    }
    if (p.way && !p.way.length) { const t = p.todo; p.todo = null; p.way = null; p.out = t.step || null; p.act = t.act; p.turnTo = p.seat = t.a; if (t.act === 'in') p.fade = 1; }
    else p.act = 'walk';
  }
  if (p.fade) { p.al -= dt * 2.5; if (p.al <= 0) { p.al = 0; p.fade = 0; p.hidden = true; } }
  if (p === busySeeker && !p.seek) busySeeker = null;
  p.a += near0(p.turnTo - p.a) * Math.min(1, dt * 9);
  p.z += (floor(p.x, p.y) - p.z) * Math.min(1, dt * 14);
  p.step = sp > .1 ? p.step + sp * dt / .9 : 0;
  p.t = (p.t ?? Math.random() * 9) + dt;
  const f = p.step ? Math.floor(p.step * 8) % 8 : p.act === 'sit' ? 11 : p.talk || meets ? (Math.sin(p.t * 2.2) > -.2 ? 12 : 8) : p.act === 'work' ? (Math.sin(p.t * 5) > 0 ? 9 : 10) : p.act === 'talk' && Math.sin(p.t * .9) > .3 ? 12 : p.t % 4.1 < .14 ? 13 : 8;
  p.f = f;
  const g = (p.a - psi) / (Math.PI / 8);
  if (p.k === undefined || Math.abs(near0((g - p.k) * Math.PI / 8)) > .62 * Math.PI / 8) p.k = ((Math.round(g) % 16) + 16) % 16;
}

// ---------------------------------------------------------------- grass gives way to feet and springs back
// The grass is part of the painted ground. Only around feet, and where they have just been, real blades stand over it.
const marks = [], left = [], feet = new Float32Array(32), SWAY = 2.4, REACH = .5;
function tread(dt) {
  const onFoot = !me.ride && !me.hop, u = U(me.x, me.y), v = V(me.x, me.y), g = v / SP;
  tread.s = clamp((tread.s || 0) + (onFoot ? 1 : -1) * dt * 6, 0, 1);
  for (const q of left) q.t += dt;
  while (left.length && left[left.length - 1].t > SWAY) left.pop();
  if (onFoot && (!left[0] || Math.hypot(u - left[0].u, g - left[0].g) > .2)) { left.unshift({ u, g, t: 0 }); if (left.length > 9) left.pop(); }
  // each mark: where, how hard it pushes now, and how much of its blades is to be seen
  marks.length = 0;
  const put = (a, b, s, e) => { if (inView(a, b * SP, 1)) marks.push([a, b, s, e]); };
  if (tread.s > 0) put(u, g, tread.s, tread.s);
  for (const p of folk) if (!p.hidden && p.al > .5 && p.z < .05) put(U(p.x, p.y), V(p.x, p.y) / SP, .9, 1);
  // let go, a blade swings past upright and back, a little less each time
  for (const q of left) { const e = Math.exp(-q.t * 1.7) * (1 - q.t / SWAY); put(q.u, q.g, e * Math.cos(q.t * 7), Math.min(1, e * 5)); }
  feet.fill(0);
  const box = [1e9, 1e9, -1e9, -1e9];
  marks.slice(0, 8).forEach(([a, b, s, e], i) => { feet.set([a, b * SP, Math.max(0, s) * e, REACH], i * 4); box[0] = Math.min(box[0], a - REACH); box[1] = Math.min(box[1], (b - REACH) * SP); box[2] = Math.max(box[2], a + REACH); box[3] = Math.max(box[3], (b + REACH) * SP); });
  uni('4fv', 'feet', feet); uni('4f', 'trodden', ...box);
}
const chance = (i, j, k) => { const q = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return q - Math.floor(q); };
/** Draws the blades around every mark; only those behind, or only those in front of, a line across the picture. */
function blades(line, front) {
  const DU = .058, DG = .085, done = new Set();
  for (const [mu, mg] of marks) for (let j = Math.ceil((mg + REACH) / DG); j >= Math.floor((mg - REACH) / DG); j--) for (let i = Math.floor((mu - REACH) / DU); i <= Math.ceil((mu + REACH) / DU); i++) {
    const key = i * 65536 + j;
    if (done.has(key)) continue;
    done.add(key);
    const u = (i + chance(i, j, 1)) * DU, g = (j + chance(i, j, 2)) * DG;
    if (g < line !== front) continue;
    let pu = 0, pg = 0, see = 0;
    for (const [a, b, s, e] of marks) {
      const x = u - a, y = g - b, l = Math.hypot(x, y), f = 1 - l / REACH;
      if (f <= 0) continue;
      const k = Math.min(1, f * 1.7) * s; pu += x / (l + .03) * k; pg += y / (l + .03) * k; see = Math.max(see, Math.min(1, f * 3.5) * e);
    }
    if (see < .03) continue;
    // at rest each leans its own way a little
    pu += (chance(i, j, 3) - .5) * .5; pg += (chance(i, j, 4) - .5) * .4;
    const far = Math.hypot(pu, pg), bend = Math.min(1.25, far * 1.15), L = .14 + .16 * chance(i, j, 5), su = pu / (far + .001), sg = pg / (far + .001), W = .012 + .007 * chance(i, j, 6);
    const at = (t) => { const r = L * t * Math.sin(bend * (.35 + .65 * t)), z = L * t * Math.cos(bend * (.35 + .65 * t)); return [u + su * r, (g + sg * r) * SP + z * CP, z]; };
    const a = at(0), b = at(.55), c = at(1), dx = c[0] - a[0], dy = c[1] - a[1], l = Math.hypot(dx, dy) + .001, nx = -dy / l * W, ny = dx / l * W, tone = chance(i, j, 7);
    quad([[a[0] - nx, a[1] - ny, 0, -1, 0], [a[0] + nx, a[1] + ny, 0, 1, 0], [b[0] + nx * .8, b[1] + ny * .8, .55, 1, b[2]], [b[0] - nx * .8, b[1] - ny * .8, .55, -1, b[2]]], 11, see, tone, u, g * SP);
    quad([[b[0] - nx * .8, b[1] - ny * .8, .55, -1, b[2]], [b[0] + nx * .8, b[1] + ny * .8, .55, 1, b[2]], [c[0] + nx * .12, c[1] + ny * .12, 1, 1, c[2]], [c[0] - nx * .12, c[1] - ny * .12, 1, -1, c[2]]], 11, see, tone, u, g * SP);
  }
}

// ---------------------------------------------------------------- one moment of life
const DAY = 24 / 3600;                                        // an hour there takes two and a half minutes here
// how low and how high there is land to see, from u - w to u + w; it narrows gently before a lower part comes into view
function room(u, w) {
  let low = -1e9, high = 1e9;
  for (let k = Math.floor((u - w - 20 - U00) / CW); k <= Math.floor((u + w + 20 - U00) / CW); k++) {
    const lap = Math.floor(k / NC), [t, n] = TOPS[k - lap * NC], a = U00 + k * CW, d = Math.max(0, a - u - w, u - w - a - CW) * 1.2, top = t + lap * DV;
    high = Math.min(high, top - .03 + d); low = Math.max(low, top - n * CW + .03 - d);
  }
  return [low, high];
}
function live(dt) {
  time += dt;
  clock = (clock + dt * DAY) % 24;
  lightAt(clock);
  if (document.activeElement !== dial || !pts.dial) dial.value = clock * 60;
  const w = words(clock);
  if (w !== live.w) { live.w = w; $('#hour').textContent = w; }
  // once round the ring and you are at the start again: step back by one whole round, which nobody can see
  const t = train, lap = me.x > LX - 58 ? -1 : me.x < -66 ? 1 : 0;
  if (lap) {
    me.x += lap * LX; cam.u += lap * LX * rx; cam.v += lap * DV; for (const b of bits) b.x += lap * LX; for (const q of left) { q.u += lap * LX * rx; q.g += lap * DV / SP; }
    me.way = me.way.map(([a, b]) => [a + lap * LX, b]); if (me.hop) me.hop.x += lap * LX; if (me.ride || me.hop) t.x += lap * LX;
    live.laps = (live.laps || 0) - lap;
  }
  // the train rests at the village, and wherever someone asks it to
  const eye = (cam.u - T * ry) / rx, gap = Math.max(eye - cam.w * 2 - 4 - t.x, t.x + TAIL - eye - cam.w * 2 - 4, 0);
  if (!me.ride && !me.hop) { if (t.x - eye > LX / 2) t.x -= LX; else if (t.x - eye < -LX / 2) t.x += LX; }
  if (t.state === 'wait') { t.v = 0; t.wait -= dt; if (t.wait < 0 && !me.hop) { t.state = 'go'; t.left = 0; if (me.ride) say('Off we go.'); } }
  else {
    const d = mod(STOP - t.x, LX), rest = t.left > 30 && d < 60 ? Math.sqrt(1.7 * d) + .02 : 99, top = me.ride ? PACE[t.pace] : 4.8 + Math.min(14, gap * .5);
    let to = Math.min(top, rest);
    if (t.halt && (t.halt > 1 || landing(t.x + t.v * t.v / 2.4))) { t.halt = 2; to = 0; }
    const before = me.x - t.x - 2.4;
    if (!me.ride && !me.hop && Math.abs(me.y - T) < 1.25 && before > -1 && before < 3 + t.v * t.v / 4) { to = 0; if (!t.told) say('The driver waits for you to step aside.'); t.told = 1; } else if (before < -4) t.told = 0;
    t.v = to < t.v ? Math.max(to, t.v - (to === 0 && !t.halt ? 3.4 : 1.2) * dt, rest < 99 ? 0 : 0) : Math.min(to, t.v + (gap > 0 ? 4 : .75) * dt);
    if (rest < t.v) t.v = rest;
    const s = Math.min(t.v * dt, t.left > 30 ? d : 99); t.x += s; t.left = (t.left ?? 99) + s;
    const home = t.left > 30 && mod(STOP - t.x, LX) < .012 || t.left > 30 && LX - mod(STOP - t.x, LX) < .012;
    if (home || t.halt > 1 && t.v < .02) {
      t.v = 0; t.state = 'wait'; t.wait = home ? 20 : 25; t.halt = 0;
      for (let i = 0; i < 5; i++) puff(t.x + 1, T - .5, .4, .5, 1.6, Math.random() * .6 - .3);
      if (me.ride) say(home ? 'Lantern Halt. Get off, or stay for another round.' : 'You can get off here.');
    }
  }
  // the names of places, as you come to them
  for (const [x, name] of NAMED) if (me.x >= x && me.x < x + 3 && live.place !== name) { live.place = name; say(name, 4); }
  t.turn -= t.v * dt; t.puff += t.v * dt * 1.1 + (t.state === 'wait' ? dt * .35 : 0);
  if (t.puff > 1) { t.puff = 0; if (!inHill(t.x + 1.8)) puff(t.x + 1.82, T, 2.5, t.v > 1 ? .62 : .4, 2.6, t.v * .25); play('puff', t.v > .3 ? .5 * near(t.x, T, 14) : 0, .9 + Math.random() * .2); }
  for (const p of chimneys) if ((p.t += dt * (p.bread ? 1.1 : .6)) > 1) { p.t = Math.random() * .2; puff(p.x, p.y, p.z, p.bread ? .38 : .3, 3.4, .18); }
  if ((live.smoke = (live.smoke || 0) + dt) > .5) { live.smoke = 0; if (clock > 17.8 && clock < 22.5) puff(...fire, .5, .22, 2.6, .1); }
  // you
  let sp = 0;
  if (me.hop) {
    const h = me.hop; h.t += dt / .55;
    const e = Math.min(1, h.t), k = ease(e), wx = t.x + DOOR[0], wy = T + DOOR[1], a = h.to ? [h.x, h.y, h.z] : [wx, wy, DECK], b = h.to ? [wx, wy, DECK] : [h.x, h.y, h.z];
    me.x = mix(a[0], b[0], k); me.y = mix(a[1], b[1], k); me.z = mix(a[2], b[2], k) + Math.sin(e * Math.PI) * .55; me.turnTo = Math.atan2(b[1] - a[1], b[0] - a[0]);
    if (e === 1) { me.ride = !!h.to; me.hop = null; me.turnTo = h.to ? -.5 : undefined; me.lx = DOOR[0]; me.ly = DOOR[1]; me.tw = null; me.seat = null; me.way = []; play('knock', .3); if (h.to) say('All aboard. Walk through the train, all the way to the engine.', 6); }
  } else if (me.ride) {
    const kx = (keys.has('d') || keys.has('arrowright')) - (keys.has('a') || keys.has('arrowleft'));
    if (kx) { me.seat = me.sitAt = null; me.tw = [[clamp(me.lx + kx * .3, -20.3, -1.1), aisle(clamp(me.lx + kx * .3, -20.3, -1.1))]]; }
    if (me.tw?.length) {
      const [a, b] = me.tw[0], x = a - me.lx, y = b - me.ly, l = Math.hypot(x, y), S = 1.9 * dt;
      if (l < .04) { me.tw.shift(); if (!me.tw.length) { me.seat = me.sitAt; if (me.seat) me.turnTo = me.seat.a; const f = me.tthen; me.tthen = null; f?.(); } }
      else { const k = Math.min(1, S / l); me.lx += x * k; me.ly += y * k; sp = Math.min(S, l) / dt; me.turnTo = Math.atan2(y, x); }
    }
    me.x = t.x + me.lx; me.y = T + me.ly; me.z = DECK + (me.seat ? SIT : 0) + Math.abs(Math.sin((t.x + me.lx) * 1.7)) * .012 * Math.min(1, t.v);
  }
  else {
    const kx = (keys.has('d') || keys.has('arrowright')) - (keys.has('a') || keys.has('arrowleft')), ky = (keys.has('w') || keys.has('arrowup')) - (keys.has('s') || keys.has('arrowdown'));
    let dx = 0, dy = 0;
    if ((kx || ky) && !me.goingIn) { me.way = []; me.then = null; me.pet = 0; if (cam.free || cam.follow) back(); dx = kx * rx + ky * fx; dy = kx * ry + ky * fy; const l = Math.hypot(dx, dy); dx /= l; dy /= l; wake(); if (talk.who) { talk.pages = []; page(); } }
    else if (me.way.length) {
      const [a, b] = me.way[0]; dx = a - me.x; dy = b - me.y; const l = Math.hypot(dx, dy);
      if (l < .06) { me.way.shift(); if (!me.way.length && me.then) { const f = me.then; me.then = null; f(); } dx = dy = 0; } else { dx /= l; dy /= l; }
    }
    if (dx || dy) {
      const S = 2.5 * dt; let nx = me.x + dx * S, ny = me.y + dy * S;
      if (shutFor(me.x, me.y, nx, ny)) me.turnTo = Math.atan2(dy, dx);
      else if (onTrack(ny) && !onTrack(me.y) && busy(me.x)) { if (!me.told) say('Wait for the train.', 2); me.told = 1; me.turnTo = Math.atan2(dy, dx); }
      else {
        me.told = 0;
        if ((kx || ky) && !open(nx, ny)) { if (open(nx, me.y)) ny = me.y; else if (open(me.x, ny)) nx = me.x; else { nx = me.x; ny = me.y; } }
        sp = Math.hypot(nx - me.x, ny - me.y) / dt; me.x = nx; me.y = ny; me.turnTo = Math.atan2(dy, dx);
      }
    }
    me.z += (floor(me.x, me.y) - me.z) * Math.min(1, dt * 14);
  }
  if (me.turnTo !== undefined) me.a += near0(me.turnTo - me.a) * Math.min(1, dt * 12);
  me.step = sp > .2 ? me.step + sp * dt / .76 : 0;
  if (me.pet > 0) me.pet -= dt;
  tread(dt);
  for (const p of folk) folkLive(p, dt);
  swing(dt, folk, me, (d, loud, high) => play('knock', loud * near(d.h.x, d.h.y, 9), high));
  lift = clamp(lift + (live.opened && (me.ride || me.hop?.to) ? 1 : -1) * dt * 2.2, 0, 1); offer();
  // the bakery lifts its roof for whoever is inside, or for whoever you follow in there
  const see = cam.follow && !cam.follow.hidden ? cam.follow : me, wantOpen = roomReady && !cam.free && inHouse(see.x, see.y) || roomReady && cam.free && inHouse(me.x, me.y) ? 1 : 0;
  if (wantOpen && !live.in && see === me) { live.in = 1; if (!live.been) say('The bakery. Tap Marta to say hello.', 4); live.been = 1; } else if (!wantOpen) live.in = 0;
  roomOpen = wantOpen ? Math.min(1, roomOpen + dt * 2.4) : Math.max(0, roomOpen - dt * 2.4);
  for (const c of cows) { c.a_ ??= 0; c.b_ ??= 1; c.f = (c.f || 0) + dt * (c.joy > 0 ? 5.4 : 3.2); if (c.f >= 1) { c.f %= 1; c.a_ = c.b_; c.b_ = c.joy > 0 ? 6 + (c.a_ + 1) % 6 : (c.a_ % 6 + 1) % 6; } }
  for (const c of sheep) c.f = clamp((c.f || 0) + (c.joy <= 0 && Math.sin(c.t * .5) > 0 ? dt : -dt) * 1.6, 0, 1);
  for (const c of [...cows, ...sheep]) { c.t += dt; if (c.joy > 0) { c.joy -= dt; if ((c.h = (c.h || 0) + dt) > 1) { c.h = 0; hearts(c.x + .3, c.y, 1.3); } } }
  for (const c of hens) {
    c.t += dt;
    if (c.to) { const dx = c.to[0] - c.x, dy = c.to[1] - c.y, l = Math.hypot(dx, dy), S = .7 * dt; if (l < S * 2) { c.to = null; c.t = Math.random(); } else { c.x += dx / l * S; c.y += dy / l * S; c.a = Math.atan2(dy, dx); } }
    else if (c.t > 3 + (c.p ??= Math.random() * 3)) { c.p = Math.random() * 3; const q = seenAt(-20.4 + Math.random() * 3.4 - 1.5, -4.9 + Math.random() * 1.6 - .9); if (clear(c.x, c.y, q.x, q.y)) c.to = [q.x, q.y]; else c.t = 2; }
  }
  for (let i = bits.length; i--;) { const b = bits[i]; b.t += dt; if (b.t > b.l) bits.splice(i, 1); else if (b.t > 0) { b.z += b.g * dt; b.x += b.vx * dt; b.vx *= 1 - dt * .5; } }
  // the eye follows softly; drag to look elsewhere, walk to bring it back
  const ww = cv.clientWidth, hh = cv.clientHeight, base = Math.max(Math.min(ww / 8.6, hh / 11.5), ww / hh > 1 ? hh / 12.5 : 0), fit_ = room(cam.u, cam.w || 4), lo = live.lo = mix(live.lo || 0, hh / (fit_[1] - fit_[0]) * 1.01, live.lo ? Math.min(1, dt * 4) : 1);
  const z = Math.max(lo, base * want * (1 - .04 * ease(roomOpen)) * (1 + .28 * ease(lift)));
  cam.z = Math.max(cam.z ? mix(cam.z, z, Math.min(1, dt * 7)) : z, lo);
  if (!cam.free || me.ride && !pts.size && !cam.follow) {
    const f = cam.follow, r = me.ride && !f, b = by(bake, 0, 0);
    let ru = U((f || me).x, (f || me).y), rv = V((f || me).x, (f || me).y, .6);
    if (roomOpen > 0) { const k = ease(roomOpen) * .78; ru = mix(ru, U(b.x, b.y), k); rv = mix(rv, V(b.x, b.y, .5), k); }
    if (talk.who && !r) rv -= 50 / cam.z;
    const d = Math.hypot(ru - cam.u, rv - cam.v), k = cam.cut || d > 45 ? 1 : 1 - Math.exp(-dt * (r ? 7 : d > 14 ? 4.5 : 2.8));
    cam.cut = 0; cam.u = mix(cam.u, ru, k); cam.v = mix(cam.v, rv, k);
  } else if (!pts.size && cam.vu !== undefined) { cam.u += cam.vu; cam.v += cam.vv; const f = Math.exp(-dt * 5); cam.vu *= f; cam.vv *= f; }
  cam.w = ww / 2 / cam.z; cam.h = hh / 2 / cam.z;
  if (cam.free) cam.u = clamp(cam.u, U(me.x, me.y) - 40, U(me.x, me.y) + 40);
  const [low, high] = room(cam.u, cam.w); cam.v = high - low < cam.h * 2 ? (high + low) / 2 : clamp(cam.v, low + cam.h, high - cam.h);
  if (loops.rolling || loops.day) {
    const g = (k, v) => loops[k] && loops[k].gain.setTargetAtTime(v * (1 - .55 * roomOpen), ac.currentTime, .25);
    g('day', .5 * (1 - dusk)); g('night', .45 * dusk);
    g('stream', .5 * Math.max(near(...spot(7.3, -14), 12), near(...spot(11.6, 2), 10), near(...spot(13, 13), 10), near(...spot(10, -22), 9), near(WORLD.off[0] + 41, T, 13), WORLD.off[1] ? near(WORLD.off[1] + 74.5, T, 13) : 0));
    g('rolling', .55 * Math.min(1, t.v / 3) * near(t.x - 3, T, 15));
  }
}

// where the open doors stand, for the picture: each one's hinge corner and width, its height and its leaf, its feet, its top and how far it is open
function doorsToChip() {
  let swung = 0;
  DOORS.forEach((d, i) => {
    if (d.open < .004) return;
    swung |= 1 << i;
    const c = d.w / 2, z0 = d.z0 * d.s, z1 = d.z1 * d.s, at3 = (x, y, z) => { const p = atDoor(d, x, y); return [U(p.x, p.y), V(p.x, p.y, z)]; };
    const [u, v] = at3(-c, -.065, z0), q = at3(c, -.065, z0), top = at3(-c, -.065, z1), leaf = at3(-c + d.w * Math.cos(d.a), -.065 + d.w * Math.sin(d.a), z0);
    uni('4f', `doA[${i}]`, u, v, q[0] - u, q[1] - v); uni('4f', `doB[${i}]`, 0, top[1] - v, leaf[0] - u, leaf[1] - v); uni('4f', `doC[${i}]`, z0, z1, Math.min(1, d.open), 0);
  });
  uni('1i', 'swung', swung);
}
/** How many dots of the screen one step of ground takes. */
const dots = () => cam.z * cv.width / cv.clientWidth;
// ---------------------------------------------------------------- one picture
let landN = 6;
function draw() {
  n = 0; part = 2;
  const a = cam.u - cam.w - .1, b = cam.u + cam.w + .1, c0 = cam.v + cam.h + .1, d0 = cam.v - cam.h - .1;
  for (let k = Math.floor((a - U00) / CW); k <= Math.floor((b - U00) / CW); k++) {
    const lap = Math.floor(k / NC), c = k - lap * NC, [t0, m] = TOPS[c], t = t0 + lap * DV, x = U00 + k * CW, row = (v) => clamp(Math.floor((t - v) / CW), 0, m - 1);
    // the first and last rows reach on past their edge
    for (let j = row(c0); j <= row(d0); j++) { const y0 = j ? 0 : Math.min(0, (t - c0) / CW), y1 = j < m - 1 ? 1 : Math.max(1, (t - d0) / CW - j), A = t - (j + y0) * CW, B = t - (j + y1) * CW; quad([[x, A, 0, y0, 0], [x + CW, A, 1, y0, 0], [x + CW, B, 1, y1, 0], [x, B, 0, y1, 0]], 0, 1, 0, c, j); }
  }
  landN = n / N;
  const all = [], add = (c, f, r = 2.2) => { if (inView(U(c.x, c.y), V(c.x, c.y), r)) all.push([-V(c.x, c.y), c.y, f]); };
  for (const c of cows) add(c, () => thing('cow' + c.a_, c.x, c.y, 0, { to: 'cow' + c.b_, f: ease(c.f) }), 4);
  sheep.forEach((c, i) => add(c, () => thing(`sheep0_${i}`, c.x, c.y, 0, { to: `sheep1_${i}`, f: ease(c.f) }), 3));
  for (const c of hens) add(c, () => { const k = ((Math.round((c.a - psi) / (Math.PI / 4)) % 8) + 8) % 8, p = c.to ? 0 : +(Math.sin(c.t * 5) > .2); if (part === 2) sprite(DATA.props[`hen${k}_${p}`], DATA.propsSize, c.x, c.y, c.to ? Math.abs(Math.sin(c.t * 14)) * .03 : 0, { k: 9 }); });
  const inside = (x, y) => inHouse(x, y) && roomOpen < .05;
  for (const p of folk) if (!p.hidden && !inside(p.x, p.y)) add(p, () => { const al = inHouse(p.x, p.y) ? p.al * roomOpen : p.al, k = p.f === 11 ? p.k & ~1 : p.k; person(p.id, `${k}_${p.f}`, p.x, p.y, p.z, al); });
  const drawMe = () => {
    const g = (me.a - psi) / (Math.PI / 8);
    if (me.k === undefined || Math.abs(near0((g - me.k) * Math.PI / 8)) > .62 * Math.PI / 8) me.k = ((Math.round(g) % 16) + 16) % 16;
    if (part !== 2 && me.ride && !me.hop) return;
    const f = me.pet > 0 ? (Math.sin(time * 6) > 0 ? 9 : 10) : me.step ? Math.floor(me.step * 8) % 8 : me.ride && me.seat ? 11 : time % 4.1 < .14 ? 13 : 8;
    person(DRAWN[PEOPLE.length], `${me.k}_${f}`, me.x, me.y, me.z);
  };
  const aboard = me.ride && !me.hop;
  if (!aboard) add(me.hop ? { x: me.x, y: me.y > T ? T + .01 : T - .01 } : me, drawMe);
  // two duck families, and a boat that swings at its rope
  const pond = [[7.6, -27.2, 1.5], [23.2, -26.2, 1.2]];
  pond.forEach(([u, g, r], j) => { const q0 = seenAt(u, g); [[1, 0], [.62, -.9], [.62, -1.5], [.62, -2.1]].forEach(([s, l]) => {
    const q = time * (.17 + j * .03) + l * .78 / r, x = q0.x + Math.cos(q) * r * 1.2, y = q0.y + Math.sin(q) * r, h = Math.atan2(Math.cos(q) * r, -Math.sin(q) * r * 1.2), k = ((Math.round((h - psi) / (Math.PI / 8)) % 16) + 16) % 16;
    add({ x, y }, () => part === 2 && thing(`duck${k}`, x, y, -.16 + Math.sin(time * 2 + l * 3) * .012, { s: s * 1.25 }), 1);
  }); });
  const bt = seenAt(14.6 + Math.sin(time * .11) * .7, -24.2 + Math.cos(time * .09) * .5);
  add(bt, () => part === 2 && sprite(DATA.props.boat, DATA.propsSize, bt.x, bt.y, -.3 + Math.sin(time * .9) * .015, { k: 9 }), 2);
  all.sort((p, q) => p[0] - q[0]);
  const t = train, cars = () => { for (let i = ROLL.length; i--;) car(ROLL[i][0], t.x + ROLL[i][1]); };
  // the mill's wheel turns behind everybody
  if (inView(U(wheelAt.x, wheelAt.y), V(wheelAt.x, wheelAt.y), 4)) {
    const k = Math.floor(time * 7) % 12, d = DATA.props[`mw${k}`];
    if (d) sprite(d, DATA.propsSize, mill.x, mill.y, 0, { k: 9, ghost: 1, to: [d[0], d[1] + DATA.wheelNight], f: 1 });
  }
  part = 1; cars(); for (const e of all) e[2]();
  part = 2;
  const mine = V(me.x, me.y) / SP;
  blades(mine, false);
  for (const e of all) if (e[1] > T) e[2]();
  // the wheels stand behind the cars, whose pictures have openings for them; the rods go over both
  const angle = t.turn / .33, pin = [.16 + Math.cos(angle) * CRANK, .53 + Math.sin(angle) * CRANK], reach = Math.sqrt(.98 ** 2 - (.56 - pin[1]) ** 2);
  for (const o of SMALL) flatCar('wheelS', t.x + o, T - .48, .40, t.turn / .2);
  for (const o of [-.62, .16, .94]) flatCar('wheel', t.x + o, T - .48, .53, angle);
  cars();
  flatCar('crosshead', t.x + pin[0] + reach, T - .625, .56, 0, 1.36 - pin[0] - reach);
  flatCar('mainrod', t.x + pin[0], T - .572, pin[1], Math.atan2(.56 - pin[1], reach));
  flatCar('rod', t.x + pin[0], T - .52, pin[1]);
  if (aboard && !inHill(me.x - .2)) { drawMe(); const g = V(me.x, me.y) / SP; for (const [k, o] of ROLL) if (Math.abs(me.lx - o) < 4) car(k, t.x + o, g); }
  for (const e of all) if (e[1] <= T) e[2]();
  blades(mine, true);
  const nt = ease(dusk);
  if (!inHill(t.x + 3) && nt > .1) { flat(U(t.x + 2.1, T), V(t.x + 2.1, T, 2.05), .9, 4, .9 * nt); flat(U(t.x + 3.6, T), V(t.x + 3.6, T, .2), 2.2, 4, .34 * nt); }
  const an = folk[1];
  if (an && !an.hidden && nt > .1) flat(U(an.x, an.y) + .2, V(an.x, an.y, .4), .9, 4, .6 * nt);
  if (inView(U(...fire), V(...fire), 3)) { const k = (.16 + .5 * nt) * (1 + .12 * Math.sin(time * 11) * Math.sin(time * 6.3)); flat(U(...fire), V(...fire, .3), 1.9, 4, k); }
  if (nt > .02) for (const f of flies) {
    const q = Math.max(0, Math.sin(time * 1.3 + f.p * 3)) * nt;
    if (q < .02) continue;
    const x = f.x + Math.sin(time * .31 + f.p) * 1.1, y = f.y + Math.cos(time * .27 + f.q) * 1.1, z = .5 + .35 * Math.sin(time * .6 + f.q), u = U(x, y), v = V(x, y, z);
    if (inView(u, v, .2)) flat(u, v, .13, 4, q * 1.3);
  }
  for (const q of bits) {
    if (q.t <= 0) continue;
    const k = q.t / q.l, u = U(q.x, q.y), v = V(q.x, q.y, q.z);
    if (q.k === 3) thing('puff', q.x, q.y, q.z, { k: 3, s: q.s * (.45 + k * 1.25), al: .62 * Math.min(1, k * 6) * (1 - k) * (1 - .35 * nt) * (1 - roomOpen * (inHouse(q.x, q.y) ? 1 : .4)) });
    else if (q.k === 5) flat(u, v, q.s * Math.min(1, k * 6), 5, Math.min(1, (1 - k) * 2.5));
    else quad([[u - .3, v + .2, -1, 1, 0], [u + .3, v + .2, 1, 1, 0], [u + .3, v - .2, 1, -1, 0], [u - .3, v - .2, -1, -1, 0]], 10, (1 - k) * .9, 0, u, v);
  }
  gl.viewport(0, 0, cv.width, cv.height);
  uni('4f', 'cam', cam.u, cam.v, 2 * cam.z / cv.clientWidth, 2 * cam.z / cv.clientHeight);
  uni('1f', 'dusk', dusk); uni('1f', 'time', time % 3600); uni('1f', 'open', ease(roomOpen));
  uni('1f', 'lod', clamp(Math.log2(PPU / dots()), 0, 1)); uni('1f', 'close', clamp((dots() - 72) / 24, 0, 1));
  uni('1f', 'lift', ease(lift)); uni('3f', 'day', ...light); uni('3f', 'roomLamp', .78, .56, .40);
  doorsToChip();
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, buf.subarray(0, n));
  gl.useProgram(landP.q); gl.drawArrays(gl.TRIANGLES, 0, landN);
  gl.useProgram(restP.q); gl.drawArrays(gl.TRIANGLES, landN, n / N - landN);
}

// ---------------------------------------------------------------- pictures on the graphics chip
const UNIT = { tiles: 0, hgt: 1, idx: 2, ov: 3, ovH: 4, things: 5, cars: 6, tops: 7, sharp: 8, people: 9, props: 10, inside: 11 };
for (const [k, i] of Object.entries(UNIT)) uni('1i', k, i);
const A2 = gl.TEXTURE_2D_ARRAY, T2 = gl.TEXTURE_2D;
const soft = (t, min = gl.LINEAR) => { gl.texParameteri(t, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(t, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(t, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(t, gl.TEXTURE_MIN_FILTER, min); };
function shelf(name, w, h, layers, levels = 1, min = gl.LINEAR) {
  gl.activeTexture(gl.TEXTURE0 + UNIT[name]); gl.bindTexture(A2, gl.createTexture()); gl.texStorage3D(A2, levels, gl.RGBA8, w, h, layers); soft(A2, min);
}
const KEEP = phone ? 36 : 56;                                 // how many tiles stay at hand
shelf('tiles', 512, 512, KEEP * 2, 2, gl.LINEAR_MIPMAP_LINEAR);
shelf('hgt', 256, 256, KEEP);
const FINE = 1024, KEEP_FINE = phone ? 18 : 30, FINELY = 12;   // the village's columns have a finer picture too, twice the dots each way
shelf('sharp', FINE, FINE, KEEP_FINE);
shelf('people', ...DATA.peopleSize, DRAWN.length);
shelf('cars', ...CARS.size, 5, 2, gl.LINEAR_MIPMAP_LINEAR);
const idx = new Uint8Array(NC * NR * 4), cellOf = (k) => (k % NR) * NC + Math.floor(k / NR);
gl.activeTexture(gl.TEXTURE0 + UNIT.idx); gl.bindTexture(T2, gl.createTexture());
gl.texStorage2D(T2, 1, gl.RGBA8UI, NC, NR);
for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(T2, p, gl.NEAREST);
gl.activeTexture(gl.TEXTURE0 + UNIT.tops); gl.bindTexture(T2, gl.createTexture());
gl.texImage2D(T2, 0, gl.RG32F, NC, 1, 0, gl.RG, gl.FLOAT, new Float32Array(TOPS.flat()));
for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(T2, p, gl.NEAREST);
gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
const RAW = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
const got = {};
async function fetched(f, count) {
  const r = await fetch(f);
  if (!r.ok) throw Error(f);
  const b = await r.blob();
  if (count) { got[f] = 1; Curtain.share(Object.keys(got).length / FIRST); }
  return b;
}
const bitmap = async (f, count) => createImageBitmap(await fetched(f, count), RAW);
const small = Object.assign(document.createElement('canvas'), { width: 256, height: 256 }), sx = small.getContext('2d');
// ---- tiles: what you see first, then a ring around it. The one unseen for longest makes room.
const shelfOf = new Map(), spare = Array.from({ length: KEEP }, (_, i) => i), ready = [], coming = new Set();
const count = { loaded: 0, slow: 0, bytes: 0 };
function tilesNeeded(m) {
  const o = [];
  for (let k = Math.floor((cam.u - cam.w - m - U00) / CW); k <= Math.floor((cam.u + cam.w + m - U00) / CW); k++) {
    const lap = Math.floor(k / NC), c = k - lap * NC, [t, n] = TOPS[c], top = t + lap * DV;
    for (let j = Math.max(0, Math.floor((top - cam.v - cam.h - m) / CW)); j <= Math.min(n - 1, Math.floor((top - cam.v + cam.h + m) / CW)); j++) o.push([c * NR + j, Math.hypot(U00 + (k + .5) * CW - cam.u, top - (j + .5) * CW - cam.v)]);
  }
  return o.sort((a, b) => a[1] - b[1]).slice(0, KEEP).map((q) => q[0]);
}
// the land comes a column at a time; the last few columns stay at hand, older ones are let go
const packs = new Map(), PACKED = new Set(WORLD.packs);
function pack(c) {
  let p = packs.get(c);
  if (p) packs.delete(c);
  else p = fetch(columnOf(c)).then((r) => { if (!r.ok) throw Error(c); return r.arrayBuffer(); }).then((b) => { count.bytes += b.byteLength; const n = TOPS[c][1] * 2, l = new Uint32Array(b, 0, n), o = []; let at = n * 4; for (const k of l) { o.push(new Blob([new Uint8Array(b, at, k)], { type: 'image/webp' })); at += k; } return o; }).catch((e) => { packs.delete(c); throw e; });
  packs.set(c, p);
  if (packs.size > 9) packs.delete(packs.keys().next().value);
  return p;
}
const tile = async (c, j) => { if (PACKED.has(c)) { const o = await pack(c); return Promise.all([createImageBitmap(o[j * 2], RAW), createImageBitmap(o[j * 2 + 1], RAW)]); } return Promise.all([bitmap(`${HERE}/map/t${c}_${j}.webp`), bitmap(`${HERE}/map/h${c}_${j}.webp`)]); };
async function bring(k) {
  coming.add(k);
  try {
    const [a, b] = await tile(Math.floor(k / NR), k % NR);
    const half = { ...RAW, resizeWidth: 256, resizeHeight: 256, resizeQuality: 'medium' }, q = await Promise.all([createImageBitmap(a, 0, 0, 512, 512, RAW), createImageBitmap(a, 0, 512, 512, 512, RAW), createImageBitmap(a, 0, 0, 512, 512, half), createImageBitmap(a, 0, 512, 512, 512, half)]);
    a.close(); ready.push([k, q, b]);
  } catch { setTimeout(() => coming.delete(k), 2000); }
}
// ---- the finer pictures: only of what is in view, and only when the screen is fine enough to show them
const fineOf = new Map(), fineSpare = Array.from({ length: KEEP_FINE }, (_, i) => i), fineReady = [], fineComing = new Set();
async function bringFine(k) {
  fineComing.add(k);
  try {
    const a = await bitmap(`${HERE}/close/s${Math.floor(k / NR)}_${k % NR}.webp`), H2 = FINE / 2;
    fineReady.push([k, await Promise.all([createImageBitmap(a, 0, 0, FINE, H2, RAW), createImageBitmap(a, 0, H2, FINE, H2, RAW)])]);
    a.close();
  } catch { setTimeout(() => fineComing.delete(k), 2000); }
}
function keepFine(dt, first) {
  if (dots() <= 72) return true;
  const fits = (m) => tilesNeeded(m).filter((k) => k < FINELY * NR).slice(0, KEEP_FINE), seen_ = fits(.05), want_ = first ? seen_ : fits(.9);
  for (const k of want_) { const s = fineOf.get(k); if (s) s.used = time; else if (!fineComing.has(k) && fineComing.size < (first ? 24 : 3)) bringFine(k); }
  for (let i = 0; i < (first ? 4 : 1); i++) {
    if (!keepFine.job && fineReady.length) {
      const [k, im] = fineReady.shift();
      let l = fineSpare.pop();
      if (l === undefined) { let old = null; for (const [t, s] of fineOf) if (!want_.includes(t) && (!old || s.used < old[1].used)) old = [t, s]; if (old) { l = old[1].l; fineOf.delete(old[0]); idx[cellOf(old[0]) * 4 + 3] = 0; keepUp.dirty = true; } }
      if (l === undefined) { fineComing.delete(k); im.forEach((b) => b.close()); } else keepFine.job = { k, l, im, s: 0 };
    }
    // half a picture to a frame
    const j = keepFine.job;
    if (!j || keepUp.job && !first) break;
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.activeTexture(gl.TEXTURE0 + UNIT.sharp);
    gl.texSubImage3D(A2, 0, 0, j.s * FINE / 2, j.l, FINE, FINE / 2, 1, gl.RGBA, gl.UNSIGNED_BYTE, j.im[j.s]); j.im[j.s].close();
    if (++j.s > 1) { fineOf.set(j.k, { l: j.l, used: time, f: first ? 1 : 0 }); idx[cellOf(j.k) * 4 + 2] = j.l; idx[cellOf(j.k) * 4 + 3] = first ? 255 : 1; keepUp.dirty = true; fineComing.delete(j.k); keepFine.job = null; }
  }
  for (const [k, s] of fineOf) if (s.f < 1) { s.f = Math.min(1, s.f + dt * 4); idx[cellOf(k) * 4 + 3] = Math.max(1, Math.round(s.f * 255)); keepUp.dirty = true; }
  return seen_.every((k) => fineOf.has(k));
}
function keepUp(dt, first) {
  const fine = keepFine(dt, first);
  const seen_ = tilesNeeded(.2), want_ = tilesNeeded(phone ? 2.6 : 3.2);
  want_.forEach((k) => { const s = shelfOf.get(k); if (s) s.used = time; });
  // before the first look only what is in view is fetched, and the rest right after it
  for (const k of first ? seen_ : want_) if (!shelfOf.has(k) && !coming.has(k) && coming.size < (first ? 24 : 5)) bring(k);
  // one arrival to a frame, so that none of them is late for it
  if (!keepUp.job && ready.length) {
    const q = ready.findIndex((r) => seen_.includes(r[0])), [k, im, h] = ready.splice(Math.max(0, q), 1)[0];
    let l = spare.pop();
    if (l === undefined) { let old = null; for (const [t, s] of shelfOf) if (!want_.includes(t) && (!old || s.used < old[1].used)) old = [t, s]; if (old) { l = old[1].l; shelfOf.delete(old[0]); idx[cellOf(old[0]) * 4 + 1] = 0; keepUp.dirty = true; } }
    if (l === undefined) { coming.delete(k); for (const b of [...im, h]) b.close(); } else keepUp.job = { k, l, im, h, s: 0 };
  }
  for (let i = 0; keepUp.job && i < (first ? 3 : 1); i++) {
    const { k, l, im, h, s } = keepUp.job;
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    if (s < 2) {
      let m = im[s + 2];
      if (m.width !== 256) { sx.drawImage(im[s], 0, 0, 256, 256); m = small; }
      gl.activeTexture(gl.TEXTURE0 + UNIT.tiles);
      gl.texSubImage3D(A2, 0, 0, 0, l * 2 + s, 512, 512, 1, gl.RGBA, gl.UNSIGNED_BYTE, im[s]);
      gl.texSubImage3D(A2, 1, 0, 0, l * 2 + s, 256, 256, 1, gl.RGBA, gl.UNSIGNED_BYTE, m);
      keepUp.job.s++;
    } else {
      gl.activeTexture(gl.TEXTURE0 + UNIT.hgt); gl.texSubImage3D(A2, 0, 0, 0, l, 256, 256, 1, gl.RGBA, gl.UNSIGNED_BYTE, h);
      shelfOf.set(k, { l, used: time, f: first ? 1 : 0 }); idx[cellOf(k) * 4] = l; idx[cellOf(k) * 4 + 1] = first ? 255 : 1; keepUp.dirty = true; count.loaded++;
      for (const b of [...im, h]) b.close();
      coming.delete(k); keepUp.job = null;
    }
  }
  for (const [k, s] of shelfOf) if (s.f < 1) { s.f = Math.min(1, s.f + dt * 3); idx[cellOf(k) * 4 + 1] = Math.max(1, Math.round(s.f * 255)); keepUp.dirty = true; }
  if (keepUp.dirty) { keepUp.dirty = false; gl.activeTexture(gl.TEXTURE0 + UNIT.idx); gl.texSubImage2D(T2, 0, 0, 0, NC, NR, gl.RGBA_INTEGER, gl.UNSIGNED_BYTE, idx); }
  // the inside of the bakery is fetched when you come near it
  if (!first && !keepUp.room && Math.hypot(U(bake.x, bake.y) - cam.u, V(bake.x, bake.y) - cam.v) < 15) { keepUp.room = 1; bringRoom(); }
  return fine && seen_.every((k) => shelfOf.has(k));
}
async function bringRoom() {
  const [a, h] = await Promise.all([bitmap(`${HERE}/room/bakery.webp`), bitmap(`${HERE}/room/bakery-height.webp`)]), w = RM.pw, hh = RM.ph;
  const [d, e] = await Promise.all([createImageBitmap(a, 0, 0, w, hh, RAW), createImageBitmap(a, 0, hh, w, hh, RAW)]);
  shelf('inside', w, hh, 3);
  const put = [d, e, h];
  bringRoom.step = () => {
    const s = 3 - put.length, im = put.shift();
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.activeTexture(gl.TEXTURE0 + UNIT.inside); gl.texSubImage3D(A2, 0, 0, 0, s, w, hh, 1, gl.RGBA, gl.UNSIGNED_BYTE, im); im.close();
    if (!put.length) { bringRoom.step = null; roomReady = true; }
  };
}
async function picture(f, name, o = {}) {
  const im = await createImageBitmap(await fetched(f, true), { premultiplyAlpha: o.alpha ? 'premultiply' : 'none', colorSpaceConversion: 'none' });
  if (o.read) { const c = Object.assign(document.createElement('canvas'), { width: im.width, height: im.height }), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); hm = { w: c.width, h: c.height, d: x.getImageData(0, 0, c.width, c.height).data }; }
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!o.alpha);
  gl.activeTexture(gl.TEXTURE0 + UNIT[name]);
  if (o.layer !== undefined) { gl.texSubImage3D(A2, 0, 0, 0, o.layer, im.width, im.height, 1, gl.RGBA, gl.UNSIGNED_BYTE, im); im.close(); return; }
  gl.bindTexture(T2, gl.createTexture());
  gl.texImage2D(T2, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, im);
  soft(T2, o.plain ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR);
  if (!o.plain) { if (o.alpha) gl.texParameteri(T2, gl.TEXTURE_MAX_LEVEL, 2); gl.generateMipmap(T2); }
  im.close();
}

// ---------------------------------------------------------------- the size of the picture, held down if this machine cannot keep up
let sharp = Math.min(3, devicePixelRatio || 1);
function fit() { const w = Math.round(cv.clientWidth * sharp), h = Math.round(cv.clientHeight * sharp); if (w && (cv.width !== w || cv.height !== h)) { cv.width = w; cv.height = h; } }
// ---------------------------------------------------------------- how smooth it really is, over the last five seconds
const log = [];
let last = 0, shown = 0, bad = 0, started = 0;
// the view from above, or the one through the camera while it is raised
const paint = (dt) => (window.shoot?.up ? window.shoot.frame(dt) : draw());
function frame(t) {
  requestAnimationFrame(frame);
  const ms = t - last; last = t;
  if (window.shoot?.exposing) return; // the shutter is open: time moves with the picture
  if (ms > 400) { live(.016); keepUp(.016); paint(.016); return; }
  if (ms > 0) { const q = train.v > .5 ? (frame.rail ??= []) : null; if (q) { q.push(ms); if (q.length > 300) q.shift(); } log.push(ms); while (log.length > 620) log.shift(); }
  const dt = Math.min(.05, Math.max(.001, ms / 1000));
  live(dt); keepUp(dt); bringRoom.step?.(); paint(dt);
  if (t - shown > 700 && log.length > 40) {
    shown = t;
    const s = [...log].sort((a, b) => a - b), tick = s[s.length >> 1];
    let sum = 0, k = 0, late = 0, worst = 0;
    for (let i = log.length; i-- && sum < 5000;) { sum += log[i]; k++; if (log[i] > tick * 1.6) late++; worst = Math.max(worst, log[i]); }
    const fps = k / sum * 1000;
    $('#pace').textContent = `${Math.round(fps)} frames a second\n${late} late, longest ${Math.round(worst)} ms${frame.rail?.length > 60 ? `\ntrain moving: ${Math.round(1000 * frame.rail.length / frame.rail.reduce((a, b) => a + b, 0))}` : ''}`;
    // four slow readings in a row: draw a little less finely, rather than stutter
    bad = fps < 50 && t - started > 6000 && tick > 21 ? bad + 1 : 0;
    if (bad > 3 && sharp > 1) { bad = 0; sharp = Math.max(1, sharp - .5); fit(); count.slow++; }
  }
}
addEventListener('resize', fit);
new ResizeObserver(fit).observe(cv);
document.addEventListener('visibilitychange', () => { log.length = 0; if (ac) document.hidden ? ac.suspend() : ac.resume(); });
let FIRST = 7;
freeOnLeaving(gl); Curtain.share(0);
// whoever comes out of their own house stands before its door, at the hour it was inside
if (location.hash === '#home') { Object.assign(me, { x: STEP.x, y: STEP.y, a: FRONT.h.r - Math.PI / 2 }); clock = keptHour(); history.replaceState(null, '', './village.html'); }
fit();
(async () => {
  for (const p of folk) folkLive(p, .001);
  await landFloor(); for (const c of cows) block(c.x, c.y, .95);
  const s = nearest(me.x, me.y); if (!open(me.x, me.y)) { me.x = cx(s); me.y = cy(s); }
  cam.cut = 1; live(.001);
  // whoever is far away, and the train without its roofs, can come once the village stands before you
  const train_ = (f) => { const i = ['shut', 'shut-night', 'open', 'open-night', 'height'].indexOf(f); return picture(`${HERE}/train/${f}.webp`, 'cars', { alpha: i === 0 || i === 2, layer: i }); };
  const face = (i) => picture(`${HERE}/people/${DRAWN[i]}.webp`, 'people', { alpha: 1, layer: i }), all = DRAWN.map((_, i) => i), soon = all.filter((i) => !folk[i] || inView(U(folk[i].x, folk[i].y), V(folk[i].x, folk[i].y), 4));
  FIRST += soon.length;
  await Promise.all([
    picture(`${LINE}/ring/small.webp`, 'ov', { plain: 1 }), picture(`${LINE}/ring/small-height.webp`, 'ovH', { plain: 1, read: 1 }), picture(`${HERE}/things/things.webp`, 'things', { alpha: 1 }), picture(`${HERE}/things/props.webp`, 'props', { alpha: 1 }),
    ...['shut', 'shut-night', 'height'].map(train_), ...soon.map(face),
  ]);
  gl.activeTexture(gl.TEXTURE0 + UNIT.cars); gl.generateMipmap(A2);
  // until the bakery has come, a single grey dot stands in for it
  gl.activeTexture(gl.TEXTURE0 + UNIT.inside); if (!roomReady) shelf('inside', 1, 1, 3);
  for (let k = 0; k < 200 && !keepUp(.02, true); k++) await new Promise((r) => setTimeout(r, 30));
  fit(); draw(); Curtain.open();
  Traveler.on(dress); dress();
  if (awayFrom(.1)) Traveler.ready.then(() => say(`Welcome, ${Traveler.said}. Tap to walk. Tap a neighbor to talk. Tap the train to ride out into the land.`, 7));
  requestAnimationFrame((t) => { started = last = t; requestAnimationFrame(frame); });
  // the village is open by now, so a picture that fails here must not close the curtain again
  (async () => {
    for (const i of all) if (!soon.includes(i)) await face(i);
    await train_('open'); await train_('open-night');
    gl.activeTexture(gl.TEXTURE0 + UNIT.cars); gl.generateMipmap(A2); live.opened = true;
  })().catch(console.error);
})().catch((e) => { Curtain.trouble('The village did not load. Check your connection, and try once more.'); console.error(e); });
cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); location.reload(); });
// what the camera (camera.js) needs to know about the village
window.village = {
  DOORS, atDoor, gl, cv, UNIT, W, H, T, TX, SP, CP, psi, rx, ry, fx, fy, U, V, spot, me, folk, cows, sheep, hens, flies, bits, train, fire, PEOPLE, PLACES,
  floor, inHouse, words, say, play, wake, back, book, doing, seenAt, keys, light,
  // the camera knows the village and not yet the land along the line
  isHere: () => !me.ride && !me.hop && Math.abs(U(me.x, me.y)) < WORLD.cw * 6,
  get clock() { return clock; }, get dusk() { return dusk; }, get time() { return time; }, get talking() { return !!talk.who; },
};
window.scene = { halt, getOffAt: landing, packs, seen: tilesNeeded, LX, walkTrain, board, getOff, whistle, get lift() { return lift; }, step() { bringRoom.step?.(); }, me, cam, train, folk, cows, go, tap, meet, next, watch, back, talk, live, draw, keepUp, count, shelfOf, PLACES, open, inHouse, zoom, seek, now, get clock() { return clock; }, set clock(h) { folk.forEach((p) => { p.leap = 1; }); clock = h; }, get room() { return roomOpen; }, get ready() { return roomReady; } };
}
