// One wind for the whole land: gusts that travel across it.
export const GUST = `
  uniform float uTime;
  float gh(vec2 p){
  return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);
  }
  float gn(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y);
  }
  const vec2 WIND=vec2(.92,.39);
  float gust(vec2 p){
  vec2 q=vec2(dot(p,WIND),dot(p,vec2(-WIND.y,WIND.x))*.42);
  float a=gn(q*.26-vec2(uTime*.62,0.)),b=gn(q*.75-vec2(uTime*1.05,3.));
  return smoothstep(.32,.82,a*.72+b*.28);
  }`;
// Two kinds of grass. SOD, short and soft, is where people go. Beyond it is meadow, long and
// overgrown. One goes over into the other little by little. Both grow in tufts, and the ground under them knows
// where each tuft stands.
export const SOD = `
  uniform vec3 uSod;
  float sodAt(vec4 map,vec2 p){ // 0 in the meadow, 1 on the sod, and all between; the way over wanders
    float e=(gn(p*.55+11.)-.5)*1.8;
    float lanes=max(smoothstep(4.8,1.6,map.r*8.+e),smoothstep(4.8,1.6,map.b*8.+e));
    return max(uSod.x*lanes,smoothstep(.5,-.5,(p.x-uSod.y+e*.6)/uSod.z)); }
  vec3 tuft(vec2 p,float size){ // the middle of the nearest tuft, and how far off it is
    vec2 g=floor(p/size-.5); vec3 best=vec3(p,9.);
    for(int i=0;i<4;i++){
      vec2 c=g+vec2(i%2,i/2), o=(c+.5+(vec2(gh(c),gh(c+7.3))-.5)*.8)*size;
      float d=distance(o,p); if(d<best.z) best=vec3(o,d); }
    return best; }
  const float SOD_TUFT=.045, MEADOW_TUFT=.2;`;
// Sod up close: countless tips, too small to tell apart. The ground and what stands on it are
// painted with the same ones, so that no single piece can be made out. Needs FINE.
export const TURF = `
  float turf(vec2 p){
    vec2 q=p+(vec2(gn(p*31.),gn(p*31.+9.))-.5)*.02; // so that no straight rows show
    return 1.+(gn(p*13.)-.5)*.14+(gn(q*62.)-.5)*.3*fine(p*62.)+(gn(q*vec2(170.,130.))-.5)*.42*fine(p*170.); }`;
// Grass and flowers lean out of the way of your feet. uFeet holds where you stand and
// your last few steps: x, z, how strongly, how wide.
export const PARTED = `
  uniform vec4 uFeet[6];
  vec3 parted(vec2 p){
  vec3 o=vec3(0.);
  for(int i=0;i<6;i++){
  vec4 f=uFeet[i];
  if(f.z<.01) continue;
  vec2 d=p-f.xy;
  float l=length(d),k=f.z*(1.-smoothstep(f.w*.25,f.w,l));
  o+=vec3(d/(l+.03)*k,k);
  }
  o.z=min(o.z,1.);
  float m=length(o.xy);
  o.xy*=min(1.,1./max(m,.001));
  return o;
  }`;
// How much of a pattern can be seen: 1 when its marks are larger than a dot of the
// screen, 0 when they are smaller. Without it, far patterns sparkle as you move.
export const FINE = 'float fine(vec2 v){ return smoothstep(1.1,.35,max(length(dFdx(v)),length(dFdy(v)))); }';
