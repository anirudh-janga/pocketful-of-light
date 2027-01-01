import { FINE, GUST } from './wind.ts';
// Still water, with its ripples, reflections and moonlight, and running water with foam.
export const WATER_VERTEX = `attribute vec4 flow; attribute float fade; varying float vE; varying vec3 vP; varying vec4 vF;
  void main(){ vP=(modelMatrix*vec4(position,1.)).xyz; vF=flow; vE=fade;
  gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`;
const HEAD = `${GUST} uniform vec3 uSun,uSunC,uSky,uFog,uDeep,uShal,uZen,uHor; uniform float uFogD;
  varying vec3 vP; varying vec4 vF;`;
/**
 * How far water throws what it mirrors out of place. A ripple that leans by an angle turns the light by twice as much,
 * however far off it is, so what is mirrored is drawn out into upright streaks. Three things change with distance:
 * - Seen flat, ripples hardly move it sideways: near water wobbles, far water only streaks.
 * - Ripples smaller than a dot cannot be drawn one by one. They blur the streak instead, and never sparkle.
 * - What stands right behind the water hardly moves, so a far shore keeps a clean foot.
 * Light never comes from under the water, so the lower end of a streak stops at the waterline.
 */
const MIRRORED = `
  const float LEAN=.036; // the steepest ripple leans by half of this, in radians: a lake on a still day
  vec3 mirrored(vec2 lean,float unseen,vec3 V,float D){
  vec2 h=-V.xz/max(length(V.xz),1e-4);
  vec2 o=(vP.xz-uLake.xy)/uLake.zw, d=h/uLake.zw;
  float A=dot(d,d), B=dot(o,d);
  float shore=max(0.,(sqrt(max(B*B-A*(dot(o,o)-1.),0.))-B)/A); // from here on to the far shore
  float reach=D*shore/(shore+D);
  // from an older picture, what stands at the far shore is looked up where it stood, and does not slide along with the water
  vec4 m=uMirM*vec4(vec3(vP.x,uY,vP.z)+uMirD*reach/D,1.)+uMirM*vec4(-h.y,0.,h.x,0.)*(2.*LEAN*lean.x*V.y*reach);
  vec4 up=uMirM*vec4(-h.x*V.y,length(V.xz),-h.y*V.y,0.)*reach;
  float blur=LEAN*.4*unseen, low=-.8*V.y, tall=float(textureSize(tMirror,0).y);
  float lod=max(0.,log2(max(1.,blur*.5*abs(up.y/m.w-up.w*m.y/(m.w*m.w))*tall))-.5);
  vec3 sum=vec3(0.);
  for(int i=-2;i<3;i++){
  vec4 q=m+up*max(low,2.*LEAN*lean.y+blur*.5*float(i));
  sum+=textureLod(tMirror,clamp(q.xy/q.w,vec2(.002),vec2(.998)),lod).rgb;
  }
  return sum*.2;
  }`;
/** By the shore: the bed seen through clear water, with its stones, and the thin broken line that the water leaves as it laps. */
const SHORE = `
  uniform vec3 uSand;
  vec3 bed(vec2 p,float dep){
  vec3 c=uSand*mix(.53,.71,gn(p*4.))*(1.+(gn(p*vec2(5.,17.))-.5)*.2*fine(p*17.));
  for(int k=0;k<2;k++){ // large stones lie among small ones
  float size=k==0?7.:3.1, look=fine(p*size)*smoothstep(.002,.03,dep);
  vec2 q=mat2(.8,.6,-.6,.8)*p*size+float(k)*17., i=floor(q), off=q-i-.5-(vec2(gh(i),gh(i+5.))-.5)*.36;
  float a=gh(i+3.)*3.1, tone=gh(i+9.), here=step(k==0?.3:.78,gh(i+2.));
  off=mat2(cos(a),sin(a),-sin(a),cos(a))*off*vec2(1.,1.45);
  float far=length(off)/mix(.26,.42,gh(i+7.));
  vec3 stone=mix(mix(vec3(.3,.31,.3),vec3(.42,.27,.19),step(.6,tone)),vec3(.25,.33,.27),step(.82,tone))*mix(.6,1.25,gh(i+4.));
  c=mix(c,c*.55,here*look*smoothstep(1.35,.9,far)); // the dark round its foot
  c=mix(c,stone*mix(1.15,.8,far),here*look*smoothstep(1.,.94,far));
  }
  return c;
  }
  float lapping(vec2 p,float dep){
  float dot1=fwidth(dep), small=fine(p*13.), turn=fract(uTime*.11+gn(p*.3)*2.);
  float bubbles=mix(.5,gn(p*13.+uTime*.1),small)*.6+mix(.5,gn(p*31.-uTime*.1),fine(p*31.))*.4;
  float lace=smoothstep(.47,.56,gn(p*3.2+uTime*.05)*.45+bubbles*.55);
  dep+=(gn(p*4.3)-.5)*.022+(bubbles-.5)*.016; // no wave comes in as a straight line
  float rest=.012+.007*sin(uTime*.7+gn(p*.4)*9.), comes=.1*(1.-turn);
  vec2 wide=vec2(.006,.007)*mix(.6,1.5,gn(p*2.+3.)), at=abs(dep-vec2(rest,comes))/(wide+dot1);
  vec2 line=smoothstep(vec2(1.),vec2(.7),at)*wide/(wide+dot1);
  return max(line.x*mix(.12,1.,lace),line.y*lace*sin(turn*3.14)*.6);
  }`;
const FINISH = 'c=mix(uFog,c,exp(-pow(D*uFogD,2.))); gl_FragColor=vec4(c,1.);';
export const lakeWater = (landGlsl: string): string => `${HEAD} ${landGlsl}
  ${FINE}
  uniform float uY,uMir,uMirY,uCalm,uMoon,uIce,uSurf;
  uniform vec3 uMoonP,uMirD;
  uniform sampler2D tMirror;
  uniform mat4 uMirM;
  uniform vec4 uLake;
  ${MIRRORED}
  ${SHORE}
  void main(){
  float dep=uY-ground(vP.xz);
  // ice begins along the shore, where the water is shallow, and grows out over the deep
  float frozen=smoothstep(0.,.3,uIce*5.4-.5-dep+(gn(vP.xz*.35)*.7+gn(vP.xz*1.7)*.3-.5)*.9), calm=uCalm*(1.-frozen);
  vec2 wa=vP.xz*vec2(.35,1.1), wb=vP.xz*vec2(.9,2.6);
  float w=.5+((gn(wa+uTime*.25*calm)-.5)*.6*fine(wa)+(gn(wb-uTime*.3*calm)-.5)*.4*fine(wb))*calm;
  vec3 V=cameraPosition-vP;
  float D=length(V);
  V/=D;
  vec3 c=mix(uShal,uDeep,smoothstep(.0,2.4,dep+(w-.5)*.5))*(uSunC*.2+uSky*.62);
  float clear=exp(-max(dep,0.)*4.2)*calm;
  if(clear>.03) c=mix(c,bed(vP.xz+(w-.5)*dep*.5,dep)*(uSunC*.3+uSky*.6),clear);
  vec3 n=normalize(vec3((w-.5)*.22,1.,(gn(vP.xz*.8+9.)-.5)*.3*calm));
  vec3 r=reflect(-V,n);
  float fr=pow(1.-max(V.y,0.),3.);
  if(uMir>.5&&abs(uY-uMirY)<.1){
  vec2 ra=vP.xz*vec2(1.5,2.3), rb=vP.xz*vec2(2.1,1.7)+5.;
  float fa=fine(ra), fb=fine(rb);
  float breeze=mix(.45,1.35,smoothstep(.3,.7,gn(vP.xz*.07+uTime*.02)))*calm; // it ruffles the lake in broad patches
  vec2 lean=vec2((gn(ra+uTime*.3)-.5)*fa,(gn(rb-uTime*.4)-.5)*fb*.7+(w-.5)*.5)*breeze;
  vec3 rf=mirrored(lean,(1.-fb*.8)*breeze,V,D);
  // you see into water at your feet, and hardly at all into water far off (Schlick's rule, a little stronger far off)
  float shine=mix(.5+fr*.95,.02+1.08*pow(1.-max(V.y,0.),4.),calm);
  c=mix(c,rf*vec3(.9,.97,1.),min(shine,mix(.92,.97,calm))*smoothstep(mix(-.05,0.,calm),mix(.1,.06,calm),dep));
  fr=0.;
  }
  c=mix(c,mix(uHor,uZen,pow(clamp(r.y,0.,1.),.55)),fr*.72);
  c*=.9+.2*w;
  c+=uSunC*pow(max(dot(r,uSun),0.),90.)*.8*step(.45,w);
  // the path the moon lays on the water, broken by the ripples
  if(uMoon>0.){
  vec2 mp=normalize(uMoonP.xz), to=vP.xz-cameraPosition.xz;
  float al=dot(to,mp), ac=abs(dot(to,vec2(-mp.y,mp.x))), wd=.5+al*.055, br=gn(vec2(dot(vP.xz,vec2(-mp.y,
    mp.x))*.9,dot(vP.xz,mp)*4.2)-uTime*vec2(.05,.3))*.65+gn(vP.xz*vec2(2.1,5.)+uTime*.2)*.35;
  float path=smoothstep(wd*1.9,0.,ac+(br-.5)*wd*1.2)*step(0.,al)*smoothstep(.46,.6,br)*uMoon*
    smoothstep(.0,.25,dep);
  c+=vec3(.62,.72,.95)*path*mix(1.5,.8,calm);
  c+=vec3(.05,.075,.15)*uMoon*(1.-calm)*(.6+.4*smoothstep(wd*7.,0.,ac));
  }
  float sh=dep<.2?lapping(vP.xz,dep)*calm:0.;
  if(uSurf>0.){
  // waves that run up the beach, break and draw back
  float fr2=gn(vP.xz*.16)*3.+gn(vP.xz*.7)*.7, ph=dep*2.7+uTime*.75+fr2, cr=pow(.5+.5*sin(ph),7.)*
    smoothstep(3.2,.5,dep), lace=smoothstep(.35,.62,gn(vP.xz*2.6+uTime*.2)*.6+cr*.55);
  sh=max(sh,cr*lace*uSurf*(uY<1.?1.:0.));
  c+=vec3(.05,.12,.1)*smoothstep(.35,.9,sin(ph+.7))*smoothstep(4.,.8,dep)*uSky;
  }
  c=mix(c,(uSunC*.36+uSky*.6)*1.02,sh*.85*(1.-frozen));
  if(frozen>0.){
  // a frozen lake: clear blue ice, white cracks, and snow blown across it
  vec2 q=vP.xz;
  float cr=min(abs(gn(q*.5+gn(q*.9)*1.4)-.5),abs(gn(q*1.3+9.)-.5)*1.6), sn=smoothstep(.5,.72,gn(q*.22+
    3.)*.65+gn(q*1.1)*.35+smoothstep(.5,.0,dep)*.4);
  vec3 ic=mix(vec3(.38,.62,.74),vec3(.62,.82,.88),gn(q*.35))*(uSunC*.22+uSky*.62);
  ic=mix(ic,c,.42);
  ic=mix(ic,vec3(.93,.97,1.)*(uSunC*.27+uSky*.62),smoothstep(.022,.0,cr)*.6*smoothstep(60.,12.,D));
  ic=mix(ic,vec3(.95,.97,1.)*(uSunC*.3+uSky*.62),max(sn,smoothstep(.45,.6,frozen)*smoothstep(1.,.75,frozen)*.7));
  c=mix(c,ic,smoothstep(.3,.5,frozen));
  }
  ${FINISH} }`;
export const RUNNING = `${HEAD} varying float vE; uniform float uIce,uSnow;
  void main(){
  float st=clamp(vF.z,0.,1.),sp=1.1+st*2.6;
  vec2 u=vec2(vF.x*vF.w,vF.y);
  float a=gn(vec2(u.x*2.2,u.y*mix(.8,.35,st)-uTime*sp)),b=gn(vec2(u.x*5.,u.y*mix(1.9,.7,st)-uTime*sp*
    1.5)),w=a*.6+b*.4;
  vec3 V=cameraPosition-vP;
  float D=length(V);
  V/=D;
  vec3 up=normalize(vec3((w-.5)*.4,1.,(b-.5)*.4));
  vec3 c=mix(uShal,uDeep,.45*(1.-abs(vF.x)))*(uSunC*.2+uSky*.62)*(.86+.3*w);
  vec3 r=reflect(-V,up);
  c=mix(c,mix(uHor,uZen,pow(clamp(r.y,0.,1.),.55)),pow(1.-max(V.y,0.),3.)*.55);
  c+=uSunC*pow(max(dot(r,uSun),0.),60.)*.5;
  float edge=smoothstep(.72,.95,abs(vF.x)+(b-.5)*.35), foam=max(edge*.8*step(.4,a),smoothstep(mix(.78,
    .3,st),mix(.84,.42,st),w)*mix(.7,1.,st));
  c=mix(c,(uSunC*.36+uSky*.62)*1.04,foam);
  // a stream runs on in the cold, between two shelves of snowy ice
  float bank=abs(vF.x)+(gn(vP.xz*2.2)-.5)*.5, shelf=smoothstep(.0,.06,bank-mix(1.,.5,uIce)+.12*uSnow)*step(.05,uSnow);
  c=mix(c,mix(vec3(.6,.8,.87),vec3(.95,.97,1.),smoothstep(.04,.2,bank-mix(1.,.5,uIce)+.12*uSnow))*(uSunC*.27+uSky*.62),shelf);
  ${FINISH} gl_FragColor.a=1.-smoothstep(0.,1.,vE+(w-.5)*.5*step(.01,vE)); }`;
