// The sky: colour, sun, moon, stars, the Milky Way and northern lights.
export const DOME_VERTEX = `varying vec3 vP;
  void main(){ vP=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
export const DOME = `
  uniform vec3 uZen,uHor,uSunP,uMoonP,uSunC,uGlow;
  uniform float uStar,uMoon,uTime,uAurora;
  varying vec3 vP;
  float a1(vec2 p){
  return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);
  }
  float an(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(a1(i),a1(i+vec2(1,0)),f.x),mix(a1(i+vec2(0,1)),a1(i+vec2(1,1)),f.x),f.y);
  }
  float h3(vec3 p){
  return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);
  }
  void main(){
  vec3 d=normalize(vP);
  float up=clamp(d.y,0.,1.);
  vec3 c=mix(uHor,uZen,pow(up,.55));
  float s=max(dot(d,uSunP),0.), side=pow(max(dot(normalize(d.xz+1e-4),normalize(uSunP.xz)),0.),2.);
  c=mix(c,uGlow*1.15,clamp(exp(-up*4.2)*side*.85,0.,1.)*clamp(dot(uGlow,vec3(1.)),0.,1.));
  c+=uGlow*pow(s,14.)*.7+uSunC*(pow(s,8.)*.07+smoothstep(.9986,.9992,s)*.8)*(1.-uMoon)*smoothstep(-.12,
    .02,uSunP.y);
  vec3 g=floor(d*110.);
  float r=h3(g);
  c+=uStar*step(.9915,r)*smoothstep(.45,.1,length(fract(d*110.)-.5))*(.7+.5*sin(uTime*2.+r*900.))*
    vec3(1.,.95,.8)*smoothstep(0.,.2,d.y);
  vec3 g2=floor(d*210.);
  float r2=h3(g2+3.), band=exp(-pow(dot(d,normalize(vec3(.35,.45,.82)))*3.2,2.));
  c+=uStar*(band*.045*vec3(.8,.85,1.)+step(.985-band*.02,r2)*smoothstep(.45,.1,length(fract(d*
    210.)-.5))*.35);
  if(uAurora>.01&&d.y>.04){
  // northern lights: hanging curtains, green below and rose above
  vec3 au=vec3(0.);
  for(int i=0;i<14;i++){
  float h=1.+float(i)*.085, f=float(i)/13.;
  vec2 p=d.xz/(d.y+.1)*h;
  float w=(an(p*.6+uTime*.012)-.5)*2.6+(an(p*1.7-uTime*.02)-.5)*.7, x=(p.y*.55+p.x*.3+w)*.42,
    fold=exp(-pow(fract(x)-.5,2.)*260.)*(.35+an(p*.35+3.)*1.1), ray=.4+.9*an(vec2(p.x*9.-p.y*5.,uTime*
    .1));
  au+=mix(vec3(.1,1.,.52),vec3(.66,.24,.9),smoothstep(.25,1.,f))*fold*ray*pow(1.-f,1.4)*.3;
  }
  c+=au*uAurora*smoothstep(.04,.22,d.y)*smoothstep(1.05,.7,d.y)*.95;
  }
  float m=dot(d,uMoonP);
  if(m>.99){
  vec3 a=normalize(cross(uMoonP,vec3(0.,1.,0.))),b=cross(a,uMoonP);
  vec2 q=vec2(dot(d,a),dot(d,b))/.034;
  float disc=smoothstep(1.,.93,length(q)), cr=smoothstep(.34,.3,length(q-vec2(.3,.25)))+smoothstep(.22,
    .18,length(q+vec2(.35,.1)))+smoothstep(.16,.12,length(q-vec2(-.1,-.5)));
  c=mix(c,vec3(1.1,1.06,.92)*(1.-cr*.13),disc*uMoon);
  }
  c+=vec3(.5,.55,.75)*pow(max(m,0.),180.)*.3*uMoon;
  gl_FragColor=vec4(c,1.);
  }`;
