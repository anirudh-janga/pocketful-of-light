// The last steps of the picture, dot by dot: soft shade in corners, mist, and pencil lines.
export const NOISE = `
  float h21(vec2 p){
  vec3 q=fract(vec3(p.xyx)*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
  }
  float ns(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);
  }
  float fb(vec2 p){
  return ns(p)*.5+ns(p*2.1+7.)*.27+ns(p*4.3+3.)*.15+ns(p*8.7)*.08;
  }
  float lum(vec3 c){
  return dot(c,vec3(.299,.587,.114));
  }
  vec3 sat(vec3 c,float s){
  return mix(vec3(lum(c)),c,s);
  }`;
/** how much of the sky each spot can see */
export const SHADE = `
  uniform vec2 uTan,uOff;
  uniform float uR;
  float zed(vec2 u){
  float z=texture2D(tDepth,u).r;
  return uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x));
  }
  vec3 at(vec2 u){
  float d=zed(u);
  return vec3(((u*2.-1.)*uTan+uOff)*d,-d);
  }
  void main(){
  float d0=zed(vUv);
  if(d0>90.){
  gl_FragColor=vec4(1.,d0,0.,1.);
  return;
  }
  vec3 p=at(vUv);
  vec2 e=uPx*2.;
  vec3 rx=at(vUv+vec2(e.x,0.))-p, lx=p-at(vUv-vec2(e.x,0.)), uy=at(vUv+vec2(0.,e.y))-p,
    dy=p-at(vUv-vec2(0.,e.y));
  vec3 n=normalize(cross(abs(rx.z)<abs(lx.z)?rx:lx,abs(uy.z)<abs(dy.z)?uy:dy));
  float R=mix(.55*uR,1.5,smoothstep(4.,30.,d0)), a=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),
    vec2(.06711056,.00583715))))*6.283, o=0.;
  vec2 s=R/(d0*uTan)*.5;
  for(int i=0;i<10;i++){
  a+=2.39996;
  float f=(float(i)+.6)/10.;
  vec3 v=at(vUv+vec2(cos(a),sin(a))*s*f)-p;
  float l=length(v);
  o+=max(dot(v/max(l,1e-4),n)-.12,0.)*smoothstep(R*1.6,R*.4,l);
  }
  gl_FragColor=vec4(mix(clamp(1.-o*.21,0.,1.),1.,smoothstep(55.,90.,d0)),d0,0.,1.);
  }`;
/** smooths that out, but not across an edge */
export const EVEN = `
  void main(){
  vec2 c=texture2D(tInk,vUv).rg;
  float s=0.,w=0.;
  for(int j=-2;j<2;j++)for(int i=-2;i<2;i++){
  vec2 q=texture2D(tInk,vUv+(vec2(float(i),float(j))+.5)*uPx*2.).rg;
  float k=1./(1.+abs(q.g-c.g)*24./(1.+c.g*.12));
  s+=q.r*k;
  w+=k;
  }
  gl_FragColor=vec4(s/w,c.g,0.,1.);
  }`;
/** cloud shadows, mist, and how light and dark are balanced */
export const BASE = `
  uniform mat4 uInv;
  uniform vec3 uEye,uMistC;
  uniform float uMist,uTime,uAO,uClouds;
  uniform sampler2D tAO;
  void main(){
  vec3 c=texture2D(tSrc,vUv).rgb;
  float veil=0.;
  if(uAO>.01){
  float ao=mix(1.,texture2D(tAO,vUv).r,uAO);
  c*=mix(vec3(.3,.31,.42),vec3(1.),ao);
  }
  // shadows of clouds, drifting over the land
  float zz=texture2D(tDepth,vUv).r;
  if(uDay>.01&&zz<.99999){
  vec4 w=uInv*vec4(vUv*2.-1.,zz*2.-1.,1.);
  vec2 g=w.xz/w.w;
  float cl=ns(g*.021+vec2(uTime*.011,uTime*.004))*.62+ns(g*.055+vec2(uTime*.017,0.)+4.)*.38;
  c*=mix(vec3(1.),vec3(.72,.77,.86),smoothstep(.52,.64,cl)*uDay*uClouds*.8);
  }
  if(uMist>.005){
  vec4 w=uInv*vec4(vUv*2.-1.,texture2D(tDepth,vUv).r*2.-1.,1.);
  vec3 p=w.xyz/w.w-uEye;
  float L=length(p);
  p/=L;
  L=min(L,420.);
  float k=.34, a=k*p.y, y=max(uEye.y,0.);
  float m=.03*exp(-k*y)*(abs(a)<1e-4?L:(1.-exp(-a*L))/a);
  vec2 q=(uEye+p*min(L,60.)).xz;
  m*=.45+1.1*fb(q*.07+vec2(uTime*.03,0.));
  veil=(1.-exp(-m*uMist))*.86;
  c=mix(c,uMistC,veil);
  }
  c*=uExp;
  c=max(c,0.);
  c+=uDay*.035*c/(c+.05);
  c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);
  c=pow(clamp(c,0.,1.),vec3(1./2.2));
  float z=texture2D(tDepth,vUv).r;
  float d=uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x));
  d=mix(d,uNF.y,smoothstep(.12,.6,veil));
  gl_FragColor=vec4(c,clamp(log2(1.+d)/10.,0.,1.));
  }`;
/** pencil lines where one thing stands before another, and a little glow */
export const PENCIL = `
  // Whether two colours are one and the same in sun and in shade: shade takes most from red and least from blue.
  float shadow(vec3 a,vec3 b){
  vec3 v=log((a+.02)/(b+.02));
  v*=v.r>0.?-1.:1.; // from sun to shade every colour falls, so none may rise here
  float blue=v.b-v.r;
  return smoothstep(.04,.12,blue)*smoothstep(.7,.55,blue)*smoothstep(-1.,-.8,v.r)*smoothstep(.16,.1,abs(v.g-(v.r+v.b)*.5))*step(v.b,0.);
  }
  void main(){
  vec4 b=texture2D(tBase,vUv);
  vec3 c=b.rgb;
  float d0=b.a;
  vec2 q=uPx*max(1.,.0011/uPx.y);
  vec2 X=vec2(q.x,0.),Y=vec2(0.,q.y);
  vec4 l=texture2D(tBase,vUv-X),r=texture2D(tBase,vUv+X),u=texture2D(tBase,vUv+Y),d=texture2D(tBase,vUv-Y);
  // pencil: on the edge of a thing that stands before another, lighter with distance. Never on what is
  // behind, where it would look like a dark glow round the thing
  float across=l.a+r.a-2.*d0, along=u.a+d.a-2.*d0;
  float ahead=max(across,0.)+max(along,0.), behind=max(-across,0.)+max(-along,0.);
  float ln=smoothstep(.0035,.014,ahead);
  // And where one colour of paint meets another. On the land (marked by a little over 1) not where a shadow ends. Only there:
  // window bars before their panes, and shutters on a wall, differ by just what shade does.
  float own=texture2D(tSrc,vUv).a, land=smoothstep(1.01,1.04,own);
  float paint=length(l.rgb-r.rgb)*(1.-land*shadow(l.rgb,r.rgb))+length(u.rgb-d.rgb)*(1.-land*shadow(u.rgb,d.rgb));
  ln=max(ln,smoothstep(.16,.42,paint)*.55*smoothstep(.62,.3,d0));
  ln*=1.-smoothstep(.0035,.01,behind-ahead);
  // Grass and stems have none. A dot on an edge is part one thing and part another, so this is asked of the two
  // dots further in, away from where it drops off, slantwise too. If it drops off there as well, it is only a blade.
  vec2 fall=vec2(l.a-r.a,d.a-u.a);
  vec2 in_=floor(fall/max(max(abs(fall.x),abs(fall.y)),.002)+.5)*q;
  float gap=max(abs(texture2D(tBase,vUv+in_).a-d0),abs(texture2D(tBase,vUv+in_*2.).a-d0)*.5);
  float solid=min(texture2D(tSrc,vUv+in_).a,texture2D(tSrc,vUv+in_*2.).a);
  float most=mix(.0035,max(ahead,.008)*.4,smoothstep(.9,1.,own)); // stricter beside grass
  ln*=smoothstep(.8,1.,solid)*smoothstep(.2,.5,own)*(1.-smoothstep(most*.6,most*1.4,gap));
  ln*=mix(.22,1.,smoothstep(.86,.34,d0))*(.72+.28*ns(vUv/uPx*.11));
  if(d0>.995)ln=0.;
  c=mix(c,c*vec3(.4,.3,.27)+vec3(.05,.025,.02),ln*.74);
  vec3 gl=vec3(0.);
  for(int k=3;k<7;k++)gl+=max(textureLod(tBase,vUv,float(k)).rgb-.7,0.);
  c+=gl*mix(.05,.2,uDark)*(1.-c*.7);
  c=mix(c,c*c*(3.-2.*c),.14+.04*uDay);
  c+=mix(vec3(.012,.008,.02),vec3(.012,.008,-.008),smoothstep(.2,.8,lum(c)));
  gl_FragColor=vec4(clamp(c,0.,1.),ln); // how strong the line is goes along, for check/lines.cjs to read
  }`;
/** Onto the screen. Where edges were not smoothed while drawing, each is softened along the way it runs. */
export const COPY = `
  uniform float uSmooth;
  void main(){
  vec3 m=texture2D(tInk,vUv).rgb;
  if(uSmooth>.5){
  vec3 A=texture2D(tInk,vUv+uPx*vec2(-.75,.75)).rgb, B=texture2D(tInk,vUv+uPx*vec2(.75,.75)).rgb,
    C=texture2D(tInk,vUv+uPx*vec2(-.75,-.75)).rgb, D=texture2D(tInk,vUv+uPx*vec2(.75,-.75)).rgb;
  float a=lum(A), b=lum(B), c=lum(C), d=lum(D), l=lum(m);
  float low=min(l,min(min(a,b),min(c,d))), high=max(l,max(max(a,b),max(c,d)));
  if(min(min(a,b),min(c,d))-l>max(.05,(high-l)*.8)) m=(A+B+C+D-m*.25)/3.75; // a dark dot alone: the edge of a shingle, thinner than a dot
  else if(high-low>max(.04,high*.1)){
  vec2 along=vec2(a+b-c-d,a+c-b-d); // across the slope of light and dark
  along=clamp(along/(min(abs(along.x),abs(along.y))+max((a+b+c+d)*.03,.008)),-6.,6.)*uPx;
  vec3 two=.5*(texture2D(tInk,vUv-along/6.).rgb+texture2D(tInk,vUv+along/6.).rgb);
  vec3 four=two*.5+.25*(texture2D(tInk,vUv-along*.5).rgb+texture2D(tInk,vUv+along*.5).rgb);
  float k=lum(four);
  m=k<low||k>high?two:four;
  }
  }
  gl_FragColor=vec4(m,1.);
  }`;
