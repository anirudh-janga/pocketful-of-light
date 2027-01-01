import * as THREE from 'three';
import { KIND, ROOM_STEP, SHEET, YEAR } from './paint.ts';
import type { V3 } from '../lib/matrix.ts';
import { adapt, light } from './light.ts';
import type { Change } from './light.ts';
import { leafMiddles, leafSheet } from './leaves.ts';
import { FINE, GUST, PARTED } from './shaders/wind.ts';
// The two materials every new thing is drawn with: one for solid shapes, whose marks are
// chosen by what they are made of, and one for leaves. Both grow finer detail out of its
// root by how near you are, so nothing is ever swapped.
//
// aNow, for each one drawn: how much detail, and whether snow settles on it.
// aLit, for each home: how far the lamp in each of its rooms is turned up.
const GROW = `attribute vec4 grow; attribute vec2 aNow; uniform float uFall,uSnow;
  float grown(float level){ return level<1.5?1.:smoothstep(level-1.,level,aNow.x); }`;
const is = (kind: keyof typeof KIND): string => `abs(kind-${KIND[kind]}.)<.5`;
const STEM = `(${is('stem')}||${is('flower')})`;

const SOLID_PLACE = `vec3 transformed=mix(grow.xyz,position,grown(grow.w)*(${is('leafy')}?1.-smoothstep(.05,.5,uFall):1.)
    *(${is('boards')}&&kind>${KIND.boards}.2?1.-smoothstep(.6,.95,uSnow*aNow.y):1.)); // shingles are buried once the roof is white
  vLocal=position; vKind=kind; vSnowy=aNow.y;
  float room=floor((kind-floor(kind+.5))/${ROOM_STEP}+.5);
  vRoom=room<.5?-1.:dot(aLit,vec4(equal(vec4(room),vec4(1.,2.,3.,4.))));
  vec4 wp=vec4(transformed,1.), wn=vec4(normal,0.);
  #ifdef USE_INSTANCING
  wp=instanceMatrix*wp; wn=instanceMatrix*wn;
  #endif
  vWorld=(modelMatrix*wp).xyz; vWn=normalize((modelMatrix*wn).xyz); vLn=normal;
  if(${STEM}||${is('leafy')}){ float up=min(max(transformed.y,0.),.3); transformed.xz+=(gust(vWorld.xz)*.5+sin(uTime*2.1+vWorld.x*3.)*.08)*up*up*1.6;
    if(${is('flower')}){ // what grows from the ground leans out of your way from its own root, pressed down a little
    vec4 root=vec4(grow.xyz,1.);
    #ifdef USE_INSTANCING
    root=instanceMatrix*root;
    #endif
    root=modelMatrix*root; if(distance(root.xz,uFeet[0].xy)<3.){ vec3 o=parted(root.xz);
    #ifdef USE_INSTANCING
    o.xy=vec2(dot(o.xy,instanceMatrix[0].xz),dot(o.xy,instanceMatrix[2].xz))/dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz);
    #endif
    transformed.xz+=o.xy*up*.55; transformed.y-=o.z*up*.14; } } }`;

// marks are laid in the thing's own space, so they travel with it
const MARKS = `
  vec3 Nw=normalize(vWn), Ln=normalize(vLn), q3=vLocal; float kind=floor(vKind+.5), rough=0.;
  bool flat_=abs(Ln.y)>.9; vec3 T=flat_?vec3(1.,0.,0.):normalize(cross(vec3(0.,1.,0.),Ln));
  vec2 q=vec2(dot(q3,T),flat_?q3.z:q3.y); float px=length(fwidth(q)), seen=smoothstep(.09,.02,px); vec3 base=diffuseColor.rgb;
  if(${is('pied')}){ // patches with a soft wavy edge; the corners only say about how far inside they are
    vec2 g=q3.zy+q3.x*.7; float wave=(gn(g*13.)-.5)*1.1+(gn(g*34.+5.)-.5)*.35, in_=(vKind-kind)/.45+wave, w=max(fwidth(in_),.05);
    base=mix(vec3(.86,.79,.68),base,smoothstep(-w,w,in_)); }
  if(${is('stone')}){ // courses of cut stone, each block its own shade, damp below
    float row=floor(q.y/.17), wide=.29+.12*gh(vec2(row,3.)); vec2 g=vec2(q.x/wide+.5*mod(row,2.)+gh(vec2(row,9.))*.3,q.y/.17), id=floor(g),
      f=abs(fract(g)-.5)*vec2(wide,.17);
    float t=gh(id), joint=max(smoothstep(.012+px,.004,wide*.5-f.x),smoothstep(.012+px,.004,.085-f.y))*seen, patchy=gn(q*1.1)*.6+gn(q*3.8+7.)*.4;
    base*=.86+(t-.5)*.32*seen+(gn(q*22.)-.5)*.12*fine(q*22.)+(patchy-.5)*.3; base*=mix(vec3(1.),t>.6?vec3(1.05,.98,.9):vec3(.95,.99,1.04),seen);
    base=mix(base,base*vec3(.66,.78,.52),smoothstep(.7,-.1,q3.y+patchy*.6)*.6); base*=1.-joint*.42; }
  else if(${is('rock')}){ float n=gn(q*3.1)*.6+gn(q*9.+4.)*.4; base*=.8+.4*n; base*=1.+(gn(q*34.)-.5)*.2*fine(q*34.); }
  else if(${is('boards')}){ // grain along the board, and a seam now and then
    vec2 g=abs(Ln.z)>.7||flat_?q:q; float seam=smoothstep(.006+px,.0,abs(fract(g.y/.115)-.5)*-.115+.0575)*smoothstep(.05,.012,px);
      float id=gh(vec2(floor(g.y/.115),5.));
    base*=.92+.16*id*seen; base*=1.+(gn(g*vec2(5.,70.)+id*9.)-.5)*.26*fine(g*vec2(5.,70.)); base*=1.-seam*.3; }
  else if(${is('plaster')}){ float n=gn(q*2.2)*.6+gn(q*7.)*.4; base*=.93+.13*n; base*=1.+(gn(q*48.)-.5)*.07*fine(q*48.);
    base*=mix(vec3(.84,.82,.78),vec3(1.),smoothstep(.2,.6,q3.y+n*.2)); }
  else if(${is('shingle')}){ vec2 g=vec2(flat_?q3.x:dot(q3,T),length(vec2(q3.y,dot(q3.xz,Ln.xz/max(length(Ln.xz),.01)))));
    float row=floor(g.y/.115), c=g.x/.105+mod(row,2.)*.5; float t=gh(vec2(floor(c),row)), fy=fract(g.y/.115);
    float s2=smoothstep(.07,.018,px); base*=.9+.24*t*s2; base*=1.-.34*s2*max(smoothstep(.2,.0,fy),smoothstep(.12,.0,.5-abs(fract(c)-.5)));
      base*=.9+.2*gn(q*1.7); }
  else if(${is('fur')}||${is('pied')}){ vec2 g=vec2(atan(q3.x,q3.y-.1)*.12,q3.z); float n=gn(g*vec2(420.,90.)); base*=1.+(n-.5)*.24*fine(g*vec2(420.,90.));
    base*=.9+.16*smoothstep(-.6,.6,Ln.y); }
  else if(${STEM}){ base*=.82+.36*smoothstep(0.,.2,q3.y); }
  else if(${is('leafy')}){ base=mix(base*1.18,vec3(.42,.2,.05),uAutumn); }
  float snow=uSnow*vSnowy*smoothstep(.3,.62,Nw.y+(gn(vWorld.xz*2.3)-.5)*.3); if(${is('lamp')}||${is('glass')}||${is('flame')}) snow=0.;
  if(all(greaterThan(vLocal,uRoomLow))&&all(lessThan(vLocal,uRoomHigh))) snow=0.; // none falls indoors
  diffuseColor.rgb=mix(base,vec3(.95,.965,1.),snow);`;

const FINISH = `{ vec3 own=diffuseColor.rgb, V=normalize(vViewPosition), Vw=inverseTransformDirection(V,viewMatrix), N2=normalize(vWn);
  float day=1.-uMoon, h=max(vLocal.y,0.);
  vec2 to=normalize(uSun.xz+vec2(1e-3)); float side=dot(normalize(N2.xz+vec2(1e-4)),to)*(1.-abs(N2.y)); float nt=smoothstep(.4,1.9,uLamp);
  outgoingLight*=mix(.78,1.,smoothstep(-.05,.6,h));
  // light thrown up by the grass
  outgoingLight+=own*uSunC*vec3(.62,.72,.34)*.13*(.5-.5*N2.y)*exp(-h*.22)*mix(.35,1.,day);
  outgoingLight+=own*uSky*(.1+.1*N2.y+.05*side)+own*uSunC*.045*max(side,0.);
  float fr=pow(1.-max(dot(N2,Vw),0.),3.); vec3 r=reflect(-Vw,N2); float kind=floor(vKind+.5);
  if(${is('metal')}){ float lum=dot(own,vec3(.3,.59,.11)); vec3 lift=own+vec3(.028,.03,.038)*mix(1.,2.6,nt)*(1.-smoothstep(.0,.12,lum));
    outgoingLight+=lift*mix(vec3(.16),vec3(.3,.29,.33),nt)*(.55+.45*(N2.y*.5+.5)); outgoingLight+=uSky*fr*(.1+.16*(N2.y*.5+.5));
    float up=smoothstep(.62,.72,N2.y)*(1.-smoothstep(.9,.97,N2.y)); outgoingLight+=(lift*.5+.05)*uSky*up*.7;
      outgoingLight+=uSunC*.12*smoothstep(.9,.97,max(dot(r,uSun),0.)); }
  if(${is('glass')}){
    float on=vRoom<0.?smoothstep(.25,1.5,uLamp):vRoom*mix(.55,1.,smoothstep(.3,1.5,uLamp));
    vec3 sky=mix(uHor,uZen,pow(clamp(r.y,0.,1.),.55)); vec3 dark=own*(uSky*.22+uSunC*.03);
    outgoingLight=mix(dark,vec3(1.,.66,.3)*(.75+.4*gn(vLocal.xy*7.)),on); outgoingLight=mix(outgoingLight,sky,(.16+.6*fr)*mix(.8,.25,on)); }
  if(${is('lamp')}) outgoingLight=mix(own*(uSky*.5+uSunC*.2),own*vec3(1.6,1.25,.8),smoothstep(0.,1.,uLamp));
  if(${is('flame')}) outgoingLight=own*mix(vec3(1.12,.95,.62),vec3(1.6,1.25,.8),smoothstep(0.,1.,uLamp));
  vec3 low=step(uRoomLow,vLocal), high=step(vLocal,uRoomHigh); float inside=low.x*low.y*low.z*high.x*high.y*high.z;
  outgoingLight+=own*inside*mix(uSky*.24,vec3(1.,.72,.42)*(.42+.3*smoothstep(uRoomLow.y,uRoomHigh.y,vLocal.y)),smoothstep(.2,1.4,uLamp)); }
  #include <opaque_fragment>
  if(abs(vKind-${KIND.stem}.)<.5||abs(vKind-${KIND.leafy}.)<.5||abs(vKind-${KIND.flower}.)<.5) gl_FragColor.a=0.; // no pencil line on thin stems`;

const VARY = 'varying vec3 vLocal,vWorld,vWn,vLn; varying float vKind,vSnowy,vRoom;';
const solidChanges: readonly Change[] = [
  ['vertexShader', '#include <common>', `#include <common>\n${GUST}\n${PARTED}\n${GROW}\nattribute float kind; attribute vec4 aLit; ${VARY}`],
  ['vertexShader', '#include <begin_vertex>', SOLID_PLACE],
];
const shared = { uTime: light.uTime, uSnow: light.uSnow, uAutumn: light.uAutumn, uSpring: light.uSpring, uFall: light.uFall, uFeet: light.uFeet };

/** For solid shapes. `room` is a space inside it that has lamps of its own. */
export function solidMaterial(room?: readonly [V3, V3]): THREE.MeshLambertMaterial {
  const [low, high] = room ?? [[1, 1, 1], [0, 0, 0]];
  const uniforms = {
    ...shared, uSun: light.uSun, uSunC: light.uSunC, uSky: light.uSky, uMoon: light.uMoon, uLamp: light.uLamp, uHor: light.uHor,
    uZen: light.uZen, uRoomLow: { value: new THREE.Vector3(...low) }, uRoomHigh: { value: new THREE.Vector3(...high) },
  };
  // Shadows are thrown by the side towards the sun. Thrown by the far side, light leaked in where a thing meets the ground.
  return adapt(new THREE.MeshLambertMaterial({ vertexColors: true, shadowSide: THREE.FrontSide }), 'solid', uniforms, [
    ...solidChanges,
    ['fragmentShader', '#include <common>', `#include <common>\n${GUST}\n${FINE}\n${VARY}
      uniform vec3 uSun,uSunC,uSky,uHor,uZen,uRoomLow,uRoomHigh; uniform float uMoon,uLamp,uSnow,uAutumn;`],
    ['fragmentShader', '#include <color_fragment>', `#include <color_fragment>\n${MARKS}`],
    ['fragmentShader', '#include <opaque_fragment>', FINISH],
  ]);
}

// Leaves: cards that face you, or face the sun when their shadow is drawn.
/** `finest`: the finest level it may be drawn at. */
const leafHead = (finest: string): string => `#include <common>\n${GUST}
  uniform float uFine;
  attribute vec3 grow; attribute vec4 card; attribute vec2 aNow;
  uniform float uAutumn,uSpring,uSnow,uFall; varying vec2 vLeaf; varying vec3 vYear; varying float vUp;
  float fine(){ return min(aNow.x,${finest}); }
  bool of(float year){ return abs(grow.z-year)<.5; }
  float grown(float level){ return level<1.5?1.:smoothstep(level-1.,level,fine()); }`;
const LEAF_PLACE = `vec3 transformed=position; vLeaf=uv; vec4 wAt=vec4(position,1.); float big=1.;
  #ifdef USE_INSTANCING
  wAt=instanceMatrix*wAt; big=length(instanceMatrix[0].xyz);
  #endif
  wAt=modelMatrix*wAt; vUp=normal.y; vec3 faces=normal;
  #ifdef USE_INSTANCING
  faces=mat3(instanceMatrix)*faces;
  #endif
  faces=normalize(mat3(viewMatrix)*mat3(modelMatrix)*faces); vYear=vec3(grow.z,gh(position.xz*3.7+position.y),aNow.y);
  float there=1.;
  if(of(${YEAR.turning}.)) there=1.-smoothstep(vYear.y-.06,vYear.y+.02,uFall*1.1-.08); // each in its own time
  if(of(${YEAR.summer}.)) there=1.-smoothstep(.1,.7,uSnow);
  if(of(${YEAR.falling}.)){ // from where it hung down to the ground, over and over, swinging as it goes
    float t=fract(uTime*(.05+.03*vYear.y)+vYear.y*7.), way=t*(9.+vYear.y*5.)+vYear.y*40.;
    wAt.xyz+=vec3(sin(way)*.16+t*.7,-t*position.y*big,cos(way*.7)*.14+t*.35);
    there=smoothstep(.35,.85,uAutumn)*smoothstep(0.,.06,t)*smoothstep(1.,.95,t); }
  float size=big*grown(grow.x)*mix(grow.y,1.,smoothstep(1.,3.,fine()))*there;`;
const LEAF_FACE = `vec4 mvPosition=viewMatrix*wAt; { float g=gust(wAt.xz), a=(sin(uTime*(1.1+vYear.y)+wAt.x*1.7+wAt.y)*.05+g*.11)*card.z;
  if(of(${YEAR.falling}.)) a+=uTime*(1.+vYear.y)+vYear.y*6.;
  a+=card.w*faces.x*.8; // boughs lean out, away from the trunk
  vec2 e=mat2(cos(a),sin(a),-sin(a),cos(a))*card.xy;
  if(of(${YEAR.falling}.)) e.x*=.35+.65*abs(sin(uTime*2.+vYear.y*9.));
  if(viewMatrix[1][1]<0.) e.y=-e.y; // in the lake the view is upside down, but leaves still hang towards the ground
  mvPosition.x+=g*.03*card.z;
  // Each lies a little the way its crown faces, so two that cross do so along a line, and never change places all at once.
  // It is lit and shaded as a piece of the crown, too, so that neighbours agree where they meet.
  vec3 on=vec3(e*size,0.); if(!of(${YEAR.falling}.)) on.z=-dot(e,faces.xy)/max(faces.z,.6)*.7*size;
  mvPosition.xyz+=on; LEAF_LIT }
  gl_Position=projectionMatrix*mvPosition;`;
const ROUND = '.9'; // units: how round a piece of a crown is
const lit = `vNormal=normalize(faces+on/(${ROUND}*big)*card.w); leafSpot=wAt.xyz+on*mat3(viewMatrix);`;
const leafPlaces = (finest: string, picture: boolean): readonly Change[] => [
  ['vertexShader', '#include <common>', leafHead(finest)],
  ['vertexShader', '#include <begin_vertex>', LEAF_PLACE],
  ['vertexShader', '#include <project_vertex>', LEAF_FACE.replace('LEAF_LIT', picture ? lit : '')],
];
/** From afar the picture is read small, and thin leaves are washed out: less is asked of them there, so that a crown stays full. */
const LEAF_EDGE = `
  float leafEdge(){ vec2 a=dFdx(vLeaf)*vec2(${SHEET.join('.,')}.), b=dFdy(vLeaf)*vec2(${SHEET.join('.,')}.);
    return clamp(.5-.035*log2(max(max(dot(a,a),dot(b,b)),1.)),.2,.5); }`;
// A crown is made of flat cards, and shadows of cards on cards would flicker as the fine picture of the shadows comes and
// goes with you. So leaves read the wide one alone. Hedges and window boxes do the same.
if (!THREE.ShaderChunk.lights_fragment_begin.includes('sunShade()')) {
  throw new Error('light.ts no longer shades with sunShade()');
}
const leafShade = (): readonly Change[] => [
  ['vertexShader', 'void main() {', 'vec3 leafSpot;\nvoid main() {'],
  ['vertexShader', '#include <shadowmap_vertex>', '#ifdef USE_SHADOWMAP\nworldPosition=vec4(leafSpot,1.);\n#endif\n#include <shadowmap_vertex>'],
  ['fragmentShader', '#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('sunShade()', 'wideShade()')],
];
/**
 * Flat cards that lie at a slant cut through one another along straight lines, right across their leaves. So close by, each leaf
 * on a card is as far from you all over as its middle is: it lies whole over the next one, or whole under it.
 */
const LEAF_WHOLE = `vec4 mid=texture2D(tMiddle,vLeaf); gl_FragDepth=gl_FragCoord.z;
  { vec2 a=dFdx(vLeaf), b=dFdy(vLeaf), to=vec2(mid.r,1.-mid.g)-vLeaf; float d=a.x*b.y-a.y*b.x, far=vViewPosition.z;
    if(mid.a>.5&&abs(d)>1e-12){ // how far off the card is changes evenly across its picture
      far+=dot(vec2(dFdx(far),dFdy(far)),vec2(to.x*b.y-to.y*b.x,to.y*a.x-to.x*a.y)/d)*vWhole.x;
      gl_FragDepth=clamp((vWhole.z/far-vWhole.y)*.5+.5,0.,1.); } }`;
/** `close`: for trees large enough to tell their leaves apart. */
export function leafMaterial(close = false): THREE.MeshLambertMaterial {
  const whole: readonly Change[] = close ? [
    ['vertexShader', 'void main() {',
      'varying vec3 vWhole;\nvoid main() { vWhole=vec3(smoothstep(3.,3.3,aNow.x),projectionMatrix[2][2],projectionMatrix[3][2]);'],
    ['fragmentShader', 'void main() {', `uniform sampler2D tMiddle; varying vec3 vWhole;\nvoid main() {\n${LEAF_WHOLE}`],
  ] : [];
  return adapt(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), close ? 'leaf-close' : 'leaf',
    { ...shared, tMiddle: { value: leafMiddles() }, tLeaf: { value: leafSheet() }, uSunC: light.uSunC, uSun: light.uSun, uFine: light.uFine }, [
      ...leafPlaces('uFine', true),
      ...leafShade(),
      ...whole,
      ['fragmentShader', '#include <common>', `#include <common>
        uniform sampler2D tLeaf; uniform vec3 uSunC,uSun; uniform float uAutumn,uSpring,uSnow;
        varying vec2 vLeaf; varying vec3 vYear; varying float vUp;${LEAF_EDGE}`],
      ['fragmentShader', '#include <color_fragment>', `#include <color_fragment>
        vec4 leaf=texture2D(tLeaf,vLeaf); if(leaf.a<leafEdge()) discard; leaf.rgb/=leaf.a;
        float woody=1.-leaf.g/max(leaf.r,.01), falling=step(2.5,vYear.x)*step(vYear.x,3.5);
        float turning=step(.5,vYear.x)*step(vYear.x,1.5)+falling; vec3 c=diffuseColor.rgb;
        vec3 gold=mix(vec3(.75,.42,.07),vec3(.62,.16,.05),step(.6,vYear.y))*(.7+.6*vYear.y);
          c=mix(c,gold*mix(.7,1.15,vUp*.5+.5),turning*smoothstep(vYear.y*.6,vYear.y*.6+.4,uAutumn));
        c=mix(c,c*vec3(1.12,1.14,.8),uSpring*turning*.7);
        float snow=uSnow*vYear.z*smoothstep(.1,.75,vUp+(leaf.r-.8))*.85; c=mix(c,vec3(.93,.95,1.),snow);
          diffuseColor.rgb=mix(c*mix(.36+.76*leaf.r,.72+.36*leaf.r,snow),vec3(.17,.1,.06)*leaf.r,woody*(1.-snow));`],
      // both sides are lit alike: by which way the crown faces, not the card
      ['fragmentShader', '#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;'],
      ['fragmentShader', '#include <opaque_fragment>', `{ vec3 Vw=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
        outgoingLight+=diffuseColor.rgb*uSunC*vec3(.16,.15,.03)*pow(max(dot(-Vw,uSun),0.),2.); }
        #include <opaque_fragment>`],
    ]);
}

/** What their shadows are drawn with: the same shapes, grown by the same amount. */
export function solidShadow(): THREE.MeshDepthMaterial {
  return adapt(new THREE.MeshDepthMaterial(), 'solid-shadow', shared, solidChanges);
}
/** Leaves shade each other only from a little way off, or a crown would be dark all through. */
const LEAF_GAP = 0.16; // units
export function leafShadow(): THREE.MeshDepthMaterial {
  const m = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  return adapt(m, 'leaf-shadow', { ...shared, tLeaf: { value: leafSheet() }, uFine: light.uShadeFine }, [
    ...leafPlaces('(projectionMatrix[0][0]<.05?uFine:4.)', false), // less in the wide picture, all in the fine one (sky.ts)
    ['vertexShader', '#include <clipping_planes_vertex>',
      `gl_Position.z-=${LEAF_GAP}*projectionMatrix[2][2];\n#include <clipping_planes_vertex>`],
    ['fragmentShader', '#include <common>', '#include <common>\nuniform sampler2D tLeaf; varying vec2 vLeaf;' + LEAF_EDGE],
    ['fragmentShader', '#include <map_fragment>', 'if(texture2D(tLeaf,vLeaf).a<leafEdge()) discard;'],
  ]);
}
