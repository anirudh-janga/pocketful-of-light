import { TREAD } from './tread.ts';
// What the graphics chip is told. Everything is painted beforehand; here it is laid out, lit by the hour, and the water added.

/** Day and lamplight, mixed by the hour exactly as in the village. */
export const LIGHT = `
uniform float dusk;uniform vec3 day;
vec3 light(vec3 d,vec3 n){n*=mix(vec3(.62,.76,1.10),vec3(1.12,1.05,.95),smoothstep(.10,.50,n.r));float k=dusk*dusk*(3.-2.*dusk),m=dusk*(1.-dusk)*4.;
 vec3 e=mix(day,vec3(1),k);vec3 c=mix(d*e,n,k)+max(n-d,0.)*m*.35;return c*1.14*mix(vec3(1),vec3(1.10,.90,.92),m*.7);}
const vec3 NIGHT=vec3(.16,.22,.40);
`;

/** The whole view, for the ground. */
export const GROUND_V = `#version 300 es
in vec2 p;uniform vec4 cam;out vec2 pos,at;
void main(){at=p*.5+.5;pos=p/cam.zw+cam.xy;gl_Position=vec4(p,0,1);}`;

export const GROUND_F = `#version 300 es
precision highp float;precision highp int;
in vec2 pos,at;out vec4 o;
uniform sampler2D map,lawn,soil,path,bed,shade,mirror;
uniform vec4 area;uniform vec4 lamps[16];uniform vec4 rings[8];uniform float time;uniform vec4 geo; // geo: right x, right y, slant, rise
${LIGHT}${TREAD}
vec2 spot(vec2 p){float g=p.y/geo.z;return vec2(p.x*geo.x-g*geo.y,p.x*geo.y+g*geo.x);}
vec3 ways(vec2 s){return texture(map,(s-area.xy)/area.zw).rgb;}
float hash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float soft(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float cloud(vec2 p){return soft(p)*.55+soft(p*2.1+7.)*.3+soft(p*4.3+3.)*.15;}
// two layers of one picture, shifted against each other, so that the eye finds no repeat
vec3 cover(sampler2D s,vec2 size,vec2 p){vec2 t=vec2(p.x,-p.y)/size;vec2 dx=dFdx(t),dy=dFdy(t);
 float k=smoothstep(.42,.58,cloud(p*.23+11.));return mix(textureGrad(s,t,dx,dy).rgb,textureGrad(s,t+vec2(.37,.61),dx,dy).rgb,k);}
float caustic(vec2 p){vec2 q=p;float c=0.;for(int i=0;i<3;i++){q+=vec2(sin(q.y*1.7+time*.42+float(i)),cos(q.x*1.5-time*.36+float(i)*2.))*.42;c+=abs(sin(q.x*2.1+q.y*1.3));}return pow(1.-c/3.,3.);}
void main(){
 vec2 s=spot(pos);vec3 w=ways(s);
 vec2 push=pushed(s);vec2 aside=vec2(dot(push,geo.xy),dot(push,vec2(-geo.y,geo.x))*geo.z);
 vec3 grass=cover(lawn,vec2(12.8,6.4),pos-aside*.055)*(1.-.22*length(push));
 float mood=cloud(s*.16),fine=cloud(s*.9+4.);
 grass*=mix(vec3(.88,.93,.90),vec3(1.10,1.07,.96),mood)*(.94+.12*fine);
 // blades hang over every edge, so an edge is as ragged as the grass beside it
 float blade=(grass.g-.34)*.34,px=fwidth(pos.x)*1.2;
 vec3 c=grass;
 if(w.g<.3){vec3 e=cover(soil,vec2(6.4,3.2),pos)*(.90+.24*fine);float k=smoothstep(px,-px,w.g+blade*.9-.02);c=mix(c*mix(1.,.70,smoothstep(.16,.0,w.g+blade)),e*mix(.62,1.,smoothstep(.0,-.10,w.g+blade)),k);}
 if(w.r<.3){vec3 e=cover(path,vec2(6.4,3.2),pos)*(.90+.2*mood);float k=smoothstep(px,-px,w.r+blade*.8);c=mix(c*mix(1.,.80,smoothstep(.12,.0,w.r+blade)),e*mix(.70,1.,smoothstep(.0,-.09,w.r+blade)),k);}
 // the lawn is a little damp, then bare and trodden, before the water begins
 float shore=w.b+blade*.7;
 vec3 lampsum=vec3(0);
 for(int i=0;i<16;i++){if(lamps[i].w<=0.)break;vec2 d=(s-lamps[i].xy)/lamps[i].z;float f=max(0.,1.-dot(d,d));lampsum+=vec3(1.,.66,.32)*f*f*lamps[i].w;}
 float dark=texture(shade,at).r;
 if(shore<.34){
  vec3 wet=cover(bed,vec2(6.4,3.2),pos)*.86;
  float k=smoothstep(.10+px,.10-px,shore+.05*fine);c=mix(c*mix(1.,.84,smoothstep(.34,.1,shore)),wet,k);
 }
 vec3 shown=light(mix(c,c*vec3(.46,.49,.66),dark*(1.-.7*dusk)),c*(NIGHT*1.55+lampsum));
 if(w.b<.02){
  // the water lies a hand below the lawn: past the edge one sees the bank first, and then the water
  const float low=.085;vec2 q=vec2(pos.x,pos.y+low*geo.w);vec2 sw=spot(q);float in_=-ways(sw).b;
  float deep=1.-exp(-max(in_-.05,0.)*.85);
  vec2 bend=vec2(0);float glint=0.;
  for(int i=0;i<8;i++){vec4 r=rings[i];if(r.w<=0.)continue;vec2 d=sw-r.xy;float l=length(d),x=(l-r.z)/.10,f=exp(-x*x)*r.w;bend+=d/max(l,.01)*f*sin(x*3.)*.05;glint+=f*max(0.,sin(x*3.+1.))*.5;}
  vec2 still=vec2(sin(sw.y*3.1+time*.5+sin(sw.x*1.9)),cos(sw.x*2.7-time*.43))*.006;
  // pebbles lie deeper the farther in they are, and the water bends them upward
  vec3 ground=cover(bed,vec2(6.4,3.2),q+vec2(0,deep*geo.w*.75)+still*2.+bend);
  float sun=caustic(sw*1.5+bend*6.)*(1.-deep)*(1.-dark)*(1.-dusk);
  ground=ground*.96+sun*vec3(.42,.40,.26);
  vec3 through=exp(-deep*vec3(4.2,1.75,1.55));
  vec3 body=mix(vec3(.13,.40,.38),vec3(.045,.235,.27),deep);
  vec3 wd=ground*through+body*(1.-through);
  wd=mix(wd,wd*vec3(.52,.58,.72),dark*.75);
  // the sky, and whatever stands at the far shore, upside down
  vec4 m=texture(mirror,at+(still*1.4+bend*1.6)*vec2(1.,1.)*cam_scale());
  vec3 sky=mix(vec3(.50,.72,.84),vec3(.90,.94,.90),cloud(sw*.22+time*.008));
  float seen_=m.a*.55;float much=seen_+(1.-seen_)*mix(.10,.30,smoothstep(0.,.9,deep));
  vec3 up=mix(sky,m.rgb/max(m.a,.01)*vec3(.80,.90,.88),m.a*.92);
  vec3 dayc=mix(wd,up,much);
  vec3 nsky=vec3(.085,.125,.235);
  vec3 nightc=mix(wd*(NIGHT*.8+lampsum*.55),mix(nsky,m.rgb/max(m.a,.01)*(NIGHT*.55+lampsum*.6),m.a*.9),much+.16);
  vec3 wc=light(dayc,nightc)+glint*mix(vec3(.5,.52,.48),vec3(.10,.13,.20),dusk);
  // a thin bright line where the water touches the bank
  float rim=smoothstep(.05,.02,abs(in_-.03-.012*sin(time*.8+sw.x*4.+sw.y*3.)));
  wc+=rim*mix(vec3(.20,.21,.18),vec3(.03,.04,.06),dusk);
  vec3 bank=light(vec3(.29,.23,.15)*(.55+.5*fine)*mix(1.,.6,dark),vec3(.29,.23,.15)*(NIGHT+lampsum)*.6);
  wc=mix(bank,wc,smoothstep(-px,px,in_));
  shown=mix(shown,wc,smoothstep(.0+px,.0-px,w.b));
 }
 o=vec4(shown,1);
}`.replace('void main(){', 'uniform vec4 cam;vec2 cam_scale(){return cam.zw*.5;}\nvoid main(){');

/** A picture that stands somewhere, its shadow on the ground, or its likeness in the water. */
export const SPRITE_V = `#version 300 es
in vec2 p;in vec4 a,b,c,d;in vec4 e;in vec3 f;
uniform vec4 cam;uniform int mode;out vec2 uv,nv;${TREAD}out vec3 lamp;flat out vec4 how;
void main(){vec2 foot=a.xy;vec2 q=b.xy+vec2(p.x,p.y)*b.zw; // from the foot, in the picture's units
 // what has a stalk leans away from whoever passes; its foot stays where it is
 if(a.z<9e4){vec2 w=pushed(a.zw);q+=vec2(w.x*.866+w.y*.5,(w.y*.866-w.x*.5)*.643)*max(q.y,0.)*.42;}
 how=d;lamp=f;vec2 t=vec2(p.x,1.-p.y);uv=c.xy+t*c.zw;nv=e.xy+t*c.zw;
 if(mode==1&&d.w<.5){float z=max(q.y,0.);q=vec2(q.x*.96+z*1.55,min(q.y,0.)-z*.16);}
 if(mode==2)q.y=-q.y-.17;
 gl_Position=vec4((foot+q-cam.xy)*cam.zw,0,1);}`;

export const SPRITE_F = `#version 300 es
precision highp float;precision highp int;precision highp sampler2DArray;
in vec2 uv,nv;in vec3 lamp;flat in vec4 how;out vec4 o; // how: layer, layer of the night picture or -1, how solid, whether it is a shadow picture
uniform sampler2DArray art;uniform int mode;
${LIGHT}
void main(){
 vec4 c=texture(art,vec3(uv,how.x));
 if(mode==1){float s=how.w>.5?smoothstep(.05,.75,c.a):c.a;o=vec4(s*how.z);return;}
 if(mode==2){o=c*how.z;return;}
 vec3 n=how.y>=0.?texture(art,vec3(nv,how.y)).rgb:c.rgb*(NIGHT+lamp*1.35);
 o=vec4(light(c.rgb,n),c.a)*how.z;
}`;
