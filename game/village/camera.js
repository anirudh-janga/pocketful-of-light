// The camera. It stands apart from the village (game.js), which only lends it its pictures through window.village.
// When it is raised you stand among the village's own models: houses, trees and ground made in Blender, with the light
// and shadow of day and of lamplight already painted on every corner. Pieces are fetched as you come near them.
import { DATA } from './data.js';
import './camera.css';

// Where the store lays the camera's art out (art/manifest.json): the land and the train, the houses, and the faces of the people
const SHELF = { solid: 'land', train: 'land', fine: 'houses', folk: 'faces' };
const artOf = (file) => `art/lantern-halt-${SHELF[file.split('/')[0]]}/${file}`;
{
const $ = (q) => document.querySelector(q), A = window.village, { gl, cv, W, H, T, TX, SP, CP, U, V, me } = A;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), mix = (a, b, t) => a + (b - a) * t, RAD = Math.PI / 180;
const away = (x, y) => x * A.fx + y * A.fy;                   // the village to (right, away, up) as the picture was painted

// ---------------------------------------------------------------- films: each changes the tone in its own way
// how each film answers light: how it mixes colors, its curve in red, green and blue (bend, contrast, deepest shadow, brightest white), its grain (strength, size) and how lamps bleed into it
const sat = (k, [a, b, c] = [1, 1, 1]) => { const l = [.26, .62, .12], m = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) m[i * 3 + j] = (l[i] * (1 - k) + (i === j ? k : 0)) * [a, b, c][j]; return m; };   // by columns
const FILMS = [
  { id: 'plain', name: 'Plain', look: 'linear-gradient(#8fc1e0,#7fa858)', mix: sat(1), bend: [1, 1, 1], snap: [0, 0, 0], low: [0, 0, 0], top: [1, 1, 1], grain: [0, 1.2], halo: 0 },
  { id: 'alpine', name: 'Alpine', look: 'linear-gradient(#2f8fe0,#3f9a2c)', note: 'A slide film. Deep skies, rich greens, fine grain', mix: sat(1.36, [1.01, .985, 1.03]), bend: [1.07, 1.05, .99], snap: [.38, .38, .34], low: [-.018, -.016, -.004], top: [1, 1, 1.01], grain: [.018, 1.1], halo: .05 },
  { id: 'honey', name: 'Honey', look: 'linear-gradient(#f2d79a,#c98b45)', note: 'A portrait film. Soft contrast, warm skin, creamy whites', mix: sat(.93, [1.04, 1, .93]), bend: [.89, .94, 1.0], snap: [.22, .20, .12], low: [.032, .027, .036], top: [1, .985, .925], grain: [.028, 1.5], halo: .12 },
  { id: 'station', name: 'Old station', look: 'linear-gradient(#9fb3a8,#6b6a55)', note: 'A holiday film left in a drawer. Green shadows, yellowed whites', mix: sat(.72, [1, 1, .96]), bend: [.99, .91, .97], snap: [.34, .30, .24], low: [.034, .062, .052], top: [.99, .97, .86], grain: [.05, 1.9], halo: .16 },
  { id: 'night', name: 'Night train', look: 'linear-gradient(#274a78,#f08a5a)', note: 'A cinema film for lamplight. Blue shadows, red glow round lamps', mix: sat(1.04, [.86, .99, 1.20]), bend: [1.02, .97, .89], snap: [.36, .34, .28], low: [.010, .020, .046], top: [1, .98, .96], grain: [.045, 1.7], halo: 1 },
  { id: 'ink', name: 'Ink', look: 'linear-gradient(#ddd,#333)', note: 'Black and white, pushed. Strong contrast, coarse grain', mix: [.34, .34, .34, .50, .50, .50, .16, .16, .16], bend: [1.03, 1.03, 1.04], snap: [.66, .66, .66], low: [.012, .012, .014], top: [.99, .98, .955], grain: [.085, 2.0], halo: .2 },
];

// ---------------------------------------------------------------- shaders
const HEAD = `#version 300 es
precision highp float;precision highp int;precision highp sampler2DArray;precision highp usampler2D;
uniform vec3 eye;uniform mat3 turn;uniform vec4 lens;uniform float dusk,time;uniform vec3 day,haze;
vec3 light(vec3 d,vec3 n){float gr=smoothstep(.02,.16,d.g-d.r)*smoothstep(.0,.1,d.g-d.b);n=mix(n,vec3(dot(n,vec3(.3,.55,.15)))*vec3(.92,1.02,.80),.38*gr)*(1.-.36*gr);float gg=max(n.g-max(n.r,n.b),0.);n-=vec3(.05,.60,.0)*gg;n*=1.-.9*gg;n*=mix(vec3(.80,.95,1.30),vec3(1.12,1.05,.95),smoothstep(.10,.50,n.r));float k=dusk*dusk*(3.-2.*dusk),m=dusk*(1.-dusk)*4.;
 vec3 e=mix(day,vec3(1),k);vec3 c=mix(d*e,n,k)+max(n-d,0.)*m*.35;return c*1.14*mix(vec3(1),vec3(1.10,.90,.92),m*.7);}
vec4 seen(vec3 p){vec3 q=(p-eye)*turn;return vec4(q.x*lens.x+q.z*lens.z,q.y*lens.y+q.z*lens.w,q.z*1.004-.4,q.z);}
float far(float z){return clamp(log2(max(z,.4)/.4)/8.,0.,1.);}
vec3 air(vec3 c,float z){return mix(c,haze,.5*(1.-exp(-max(z-9.,0.)/42.)));}
`;
const NOISE = `float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*41.3);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
float fb(vec2 p){return vn(p)*.5+vn(p*2.1+7.)*.27+vn(p*4.3+3.)*.15+vn(p*8.7)*.08;}`;

// the far country, seen once all the way round in Blender: color, and (in the second picture) low sun, distance, lamps
const SCAPE = `uniform sampler2D hills,hillsB;uniform vec3 top,sunny;
vec3 heaven(vec3 d){float e=d.z/max(length(d.xy),.001),nt=dusk*dusk*(3.-2.*dusk);vec3 c=mix(haze,top,smoothstep(-.02,.72,e));vec3 s=sunny;float g=max(dot(d,s),0.);c+=mix(vec3(1.,.90,.70),vec3(1.,.48,.22),clamp(dusk*3.,0.,1.))*(pow(g,6.)*.16+pow(g,60.)*.30)*(1.-nt);return c;}
vec4 range(vec3 d,float lod){float az=atan(d.x,d.y)/6.28318+.5,la=asin(clamp(d.z,-1.,1.))*57.2958;vec2 t=vec2(az,(38.-la)/40.);if(t.y<0.)return vec4(0);t.y=min(t.y,.992);
 vec4 h=textureLod(hills,t,lod);vec3 q=textureLod(hillsB,t,max(lod-1.,0.)).rgb;float nt=dusk*dusk*(3.-2.*dusk),m=dusk*(1.-dusk)*4.;
 vec3 c=h.rgb*mix(day,vec3(1),m*.5)*mix(vec3(1),vec3(.50,.50,.68),m*.8);c+=q.r*vec3(1.05,.46,.26)*m*.85;c=mix(c,h.rgb*vec3(.13,.19,.36)+q.r*vec3(.03,.05,.09),nt);
 c=mix(c,haze,q.g*mix(.62,.50,nt));c+=q.b*vec3(1.,.66,.28)*nt;return vec4(c,h.a);}
vec3 scape(vec3 d,float lod){vec3 c=heaven(d);vec4 h=range(d,lod);return mix(c,h.rgb,h.a);}
`;
const TURN = `uniform vec2 north;vec3 eyed(vec3 w){return vec3(w.x*north.x+w.y*north.y,w.y*north.x-w.x*north.y,w.z);}`;
// A door that stands open. The leaf turns about its hinge; what else lies in the doorway is left out, so that you see into the house.
// dP: hinge and the way the wall runs. dR: width, feet, top, and how deep the leaf goes. dS: the turn of the leaf, and 1 if it is open at all.
const DOOR_V = `uniform vec4 dP,dR;uniform vec3 dS;out vec4 dr;
vec2 ofWall(vec2 p){p-=dP.xy;return vec2(p.x*dP.z+p.y*dP.w,-p.x*dP.w+p.y*dP.z);}
vec3 swing(vec3 w,inout vec3 m){dr=vec4(0,0,9,0);if(dS.z<.5)return w;vec2 l=ofWall(w.xy);float u=(w.z-dR.y)/(dR.z-dR.y);dr=vec4(l.x/dR.x,u,l.y,0);
 if(l.x>-.012&&l.x<dR.x+.012&&u>-.015&&u<1.015&&l.y<dR.w&&l.y>-.16){dr.w=1.;l=vec2(l.x*dS.x-l.y*dS.y,l.x*dS.y+l.y*dS.x);w.xy=dP.xy+vec2(l.x*dP.z-l.y*dP.w,l.x*dP.w+l.y*dP.z);
  vec2 k=vec2(m.x*dP.z+m.y*dP.w,-m.x*dP.w+m.y*dP.z);k=vec2(k.x*dS.x-k.y*dS.y,k.x*dS.y+k.y*dS.x);m.xy=vec2(k.x*dP.z-k.y*dP.w,k.x*dP.w+k.y*dP.z);}return w;}`;
const DOOR_F = `in vec4 dr;uniform vec3 dS;
bool gone(){return dS.z>.5&&dr.w<.98&&dr.x>0.&&dr.x<1.&&dr.y>0.&&dr.y<1.&&dr.z>-.17&&dr.z<.62;}`;
// houses, fences, the train: color by day and by lamplight is carried by each corner
const SOLID_V = HEAD + TURN + DOOR_V + `
layout(location=0) in vec3 p;layout(location=1) in vec4 d;layout(location=2) in vec4 n;uniform vec3 org;uniform vec2 spin,yaw;out vec3 vd,vn_,at;out float z;flat out int kind;flat out vec3 along;out vec2 card;out vec3 own;uniform float roam;
void main(){int c_=int(n.a*255.+.5);card=vec2(c_==1||c_==2?1.:-1.,c_>1?1.:-1.);vec3 q=p/1024.;q=vec3(q.x*spin.x-q.z*spin.y,q.y,q.x*spin.y+q.z*spin.x);own=p/1024.+org*(1.-roam);q.xy=vec2(q.x*yaw.x-q.y*yaw.y,q.x*yaw.y+q.y*yaw.x);vd=d.rgb;vn_=n.rgb;kind=int(d.a*255.+.5);float a=(n.a*255.-1.)/254.*3.14159;along=n.a<.002?vec3(0,0,1):vec3(cos(a),sin(a),0);
 vec3 m_=vec3(1,0,0);at=swing(q+org,m_);gl_Position=seen(eyed(at));z=gl_Position.w;}`;
const SOLID_F = HEAD + NOISE + SCAPE + DOOR_F + `uniform vec4 dP,dR;uniform float peep;
in vec3 vd,vn_,at,own;in float z;in vec2 card;flat in int kind;flat in vec3 along;uniform sampler2DArray real;out vec4 o;
float sheet(vec3 e,vec3 f,float k,float l){vec2 t=vec2(dot(own,e),dot(own,f))*k;return textureGrad(real,vec3(t+.37*l,l),vec2(dot(dFdx(own),e),dot(dFdx(own),f))*k*.8,vec2(dot(dFdy(own),e),dot(dFdy(own),f))*k*.8).b*2.-1.;}
void main(){vec3 nn=normalize(cross(dFdx(at),dFdy(at)));if(gone())discard;
 if(peep>.5){vec2 e=eyeW().xy-dP.xy,w=at.xy-dP.xy;e=vec2(e.x*dP.z+e.y*dP.w,-e.x*dP.w+e.y*dP.z);w=vec2(w.x*dP.z+w.y*dP.w,-w.x*dP.w+w.y*dP.z);float k=(-.03-e.y)/(w.y-e.y),x=mix(e.x,w.x,k)/dR.x,y=(mix(eye.z,at.z,k)-dR.y)/(dR.z-dR.y);if(k<0.||k>1.||x<0.||x>1.||y<0.||y>1.)discard;}
 vec3 n0=normalize(cross(dFdx(own),dFdy(own))),a=abs(n0);vec2 q=a.z>.6?own.xy:a.x>a.y?own.yz:own.xz;vec3 d=vd,n=vn_;
 float near_=1.-smoothstep(7.,30.,z),m=.955+.07*vn(q*vec2(1.3,2.1));vec3 face_=a.z>.6?vec3(0,0,1):a.x>a.y?vec3(1,0,0):vec3(0,1,0),up=a.z>.6?vec3(1,0,0):vec3(0,0,1),side=cross(face_,up);
 if(kind==7||kind==8){ // a blossom or a leaf, cut out of its small card
  float r=length(card),w=atan(card.y,card.x),f=fwidth(r),h=h1(floor(along.xy*40.)),near1=1.-smoothstep(.10,.30,f);
  if(kind==7){float pet=abs(cos(w*2.5)),e=.52+.46*pow(pet,.45)-.10*smoothstep(.93,1.,pet);if(r>e)discard;
   float eye_=1.-smoothstep(.17,.17+f+.03,r),line=smoothstep(e-.13-f,e-.05,r),vein=(1.-smoothstep(.02,.09+f,abs(fract(w*2.5/3.14159+.5)-.5)*r))*smoothstep(.2,.4,r)*(1.-smoothstep(.5,.8,r));
   m*=(.86+.20*r)*(1.-.10*vein*near1);vec3 ey=vec3(1.05,.78,.30)*max(d.r,max(d.g,d.b));d=mix(d,ey,eye_*.9);d*=mix(vec3(1),vec3(.62,.42,.50),line*near1);}
  else{float y=card.y*.5+.5,x=abs(card.x),e=.95*pow(max(sin(3.1416*pow(y,.8)),0.),.8)*(1.-.10*abs(fract(y*6.)-.5));if(x>e)discard;
   float rib=1.-smoothstep(.03,.07+f,x),v=1.-smoothstep(.08,.2+f,abs(fract(y*5.-x*.8)-.5)*2.),line=smoothstep(e-.20-f,e-.06,x);m*=(card.x>0.?1.05:.92)*(1.+near1*(.20*rib+.10*v));d*=mix(vec3(1),vec3(.50,.52,.45),line*near1);}}
 else if(kind==9||kind==10){vec3 e=a.x>.72?vec3(0,0,1):along,c=a.x>.72?vec3(0,1,0):normalize(cross(face_,along));m*=1.+near_*(kind==9?1.15*sheet(e,c,2.6,9.):.9*sheet(e,c,1.5,10.));}
 else if(near_>.01){float g;
  if(kind==1){vec3 c=cross(n0,along);float l=length(c);g=l<.35?sheet(up,side,3.2,7.)*.8:sheet(along,c/l,1.45,0.)*1.25;} // boards: drawn grain along them, rings on their ends
  else if(kind==2)g=sheet(side,up,1.25,3.)*.9;
  else if(kind==6)g=sheet(side,up,.8,2.)*1.1;
  else if(kind==0){vec3 c=cross(n0,along);float l=length(c);g=l<.35?0.:sheet(along,c/l,1.3,1.)*.55;}
  else g=sheet(side,up,2.,8.)*.5;
  m*=1.+g*near_;}
 if(kind!=4)n*=mix(1.,.70,smoothstep(.55,1.,max(n.r,n.g)));
 // shade is not gray: as on the villagers' clothes it leans to violet, and its border is a little firmer
 float tone_=dot(d,vec3(.33));d*=mix(vec3(.93,.86,1.10),vec3(1.03,1.,.96),smoothstep(.05,.42,tone_));
 vec3 c=light(d,n)*m;
 if(kind==3||kind==4){vec3 v=normalize(eyeW()-at);nn*=sign(dot(nn,v)+1e-5);vec3 h=reflect(-v,nn);h+=(.5-vec3(vn(q*3.),vn(q*3.+9.),vn(q*2.7+5.)))*(kind==4?.05:.25);float fr=pow(1.-max(dot(nn,v),0.),4.);vec3 s=h.z>-.03?scape(eyed(normalize(h)),kind==4?2.:4.5):mix(vec3(.16,.22,.12)*day,vec3(.03,.05,.08),dusk);
  c=kind==4?mix(c,s,(.10+.75*fr)*(1.-.65*dusk)):c*(.72+.9*dot(s,vec3(.33)))+s*(.10+.5*fr);}
 o=vec4(air(c,z),far(z));}`.replace('void main(', TURN + 'vec3 eyeW(){return vec3(eye.x*north.x-eye.y*north.y,eye.x*north.y+eye.y*north.x,eye.z);}\nvoid main(');
// the train has pictures of its own, and polish: it mirrors the sky, the hills and the low sun
const TRAIN_V = HEAD + TURN + `
layout(location=0) in vec3 p;layout(location=1) in vec3 m;layout(location=2) in vec2 uv;uniform vec3 org;uniform vec4 spin;out vec3 vn_,at,own,om;out vec2 vuv;out float z;
vec3 go(vec3 q){q.xy*=spin.z;q.y*=spin.w;return vec3(q.x*spin.x-q.z*spin.y,q.y,q.x*spin.y+q.z*spin.x);}
void main(){at=eyed(go(p/4096.)+org);own=p/4096.;om=m/127.;vn_=eyed(go(m/127.));vuv=uv;gl_Position=seen(at);z=gl_Position.w;}`;
const TRAIN_F = HEAD + NOISE + SCAPE + `
in vec3 vn_,at,own,om;in vec2 vuv;in float z;uniform sampler2DArray real;uniform sampler2D skinD,skinN,skinS;uniform float glass;out vec4 o;
void main(){vec3 n=normalize(vn_),v=normalize(eye-at);if(dot(n,v)<0.)n=-n;float nv=max(dot(n,v),0.),fr=pow(1.-nv,5.);vec3 h=reflect(-v,n);float nt=dusk*dusk*(3.-2.*dusk);
 vec3 low=mix(vec3(.21,.25,.14)*day,vec3(.03,.045,.07),nt);
 if(glass>.5){vec3 s=mix(low,scape(normalize(vec3(h.xy,abs(h.z)+.001)),1.5),smoothstep(-.06,.06,h.z));float a=(.07+.8*fr)*(1.-.45*nt);o=vec4(s*a,a*.9);return;}
 vec3 d=texture(skinD,vuv,-.6).rgb,g=texture(skinN,vuv,-.6).rgb,q=texture(skinS,vuv).rgb;g*=mix(1.,.56,smoothstep(.45,.95,max(g.r,g.g)));float gr=0.,near_=1.-smoothstep(3.,16.,z);
 if(near_>.01){vec3 a=abs(om),k=own*5.,kx=dFdx(k),ky=dFdy(k);int w=a.y>a.x&&a.y>a.z?0:a.x>a.z?1:2;vec2 t=w==0?k.xz:w==1?k.yz:k.xy,e1=w==0?kx.xz:w==1?kx.yz:kx.xy,e2=w==0?ky.xz:w==1?ky.yz:ky.xy;float me_=q.g;vec3 r=textureGrad(real,vec3(t,8.),e1*.8,e2*.8).rgb,r2=textureGrad(real,vec3(t*.31+.37,8.),e1*.31,e2*.31).rgb;vec2 b=(r.rg-.5)*2.;gr=(r.b*2.-1.)*.55+(r2.b*2.-1.)*.45;
  vec3 x=dFdx(at),y=dFdy(at);vec3 yp=cross(y,n),xp=cross(n,x),T_=yp*e1.x+xp*e2.x,B_=yp*e1.y+xp*e2.y;float e=max(dot(T_,T_),dot(B_,B_));if(e>0.){e=inversesqrt(e);n=normalize(n+(T_*b.x+B_*b.y)*e*mix(.16,.10,me_)*near_);h=reflect(-v,n);fr=pow(1.-max(dot(n,v),0.),5.);}
  float m=1.+gr*mix(.20,.26,me_)*near_;d*=m;g*=m;q.r=clamp(q.r*(1.-gr*.45*near_),0.,1.);} // brushed paint and worn iron, seen from close by
 vec3 c=light(d,g);float sm=q.r*q.r,hi=max(d.r,max(d.g,d.b)),st=q.g*(1.-smoothstep(.12,.34,(hi-min(d.r,min(d.g,d.b)))/max(hi,.01)));c=mix(c,vec3(dot(c,vec3(.33))),st*.5*nt)*(1.-st*mix(.36,.66,nt));
 vec3 s=mix(low,scape(normalize(vec3(h.xy,abs(h.z)+.001)),mix(6.,1.2,q.r)),smoothstep(-.25*(1.2-q.r),.25*(1.2-q.r),h.z));float sh=smoothstep(.02,.30,dot(c,vec3(.33)));
 c+=s*mix(vec3(1),clamp(c*2.2+.15,0.,1.3),q.g)*(mix(.05,.42,q.g)*sm+.55*fr*sm)*(.35+.65*sh);
 c+=mix(vec3(1.,.93,.80),vec3(1.,.55,.28),clamp(dusk*3.,0.,1.))*(1.-nt)*pow(max(dot(h,sunny),0.),mix(12.,240.,q.r))*sm*sh*1.1;
 o=vec4(air(c,z),far(z));}`;
// fine houses: a picture of their own for day and for lamplight, and real wood, stone, clay and cloth when you stand close
const FINE_V = HEAD + TURN + DOOR_V + `
layout(location=0) in vec3 p;layout(location=1) in uint k;layout(location=2) in vec3 m;layout(location=3) in vec2 uv;layout(location=4) in vec2 g;uniform vec3 org;uniform vec2 roll;uniform vec3 face_;out vec3 vn_,at;out vec2 vuv,vg;out float z;flat out int kind;
void main(){vec3 m_=m/127.,q_=p/4096.;m_=vec3(m_.x,m_.y*roll.x-m_.z*roll.y,m_.y*roll.y+m_.z*roll.x);q_=vec3(q_.x,q_.y*roll.x-q_.z*roll.y,q_.y*roll.y+q_.z*roll.x);m_.xy=vec2(m_.x*face_.x-m_.y*face_.y,m_.x*face_.y+m_.y*face_.x);q_.xy=vec2(q_.x*face_.x-q_.y*face_.y,q_.x*face_.y+q_.y*face_.x);q_*=face_.z;at=eyed(swing(q_+org,m_));vn_=eyed(m_);vuv=uv;vg=g/2000.;kind=int(k);gl_Position=seen(at);z=gl_Position.w;}`;
const FINE_F = HEAD + NOISE + SCAPE + DOOR_F + `
in vec3 vn_,at;in vec2 vuv,vg;in float z;flat in int kind;uniform sampler2D skinD,skinN;uniform sampler2DArray real;uniform float glass;out vec4 o;
// for each material: how many tiles a metre, how deep, how mottled, how polished
const vec4 K[13]=vec4[13](vec4(1.5,.85,1.,.10),vec4(2.2,.30,.42,.34),vec4(1.,.55,.8,.0),vec4(1.7,.95,.9,.03),vec4(3.6,.42,.6,.05),vec4(1.6,1.,1.,.0),vec4(7.,.35,.6,.0),vec4(5.,.4,.7,.05),vec4(3.,.35,.5,.55),vec4(3.,.12,.2,1.),vec4(6.,.15,.3,.16),vec4(7.,.38,.55,.14),vec4(1.,0.,0.,0.));
const int LAY[13]=int[13](0,1,2,3,4,5,6,7,8,8,8,8,8);
void main(){vec3 n=normalize(vn_),v=normalize(eye-at);float nt=dusk*dusk*(3.-2.*dusk);if(gone())discard;if(dot(n,v)<0.)n=-n;
 vec3 low=mix(vec3(.21,.25,.14)*day,vec3(.03,.045,.07),nt);
 if(glass>.5){float wob=(vn(vg*9.)-.5)*.03;vec3 w=normalize(n+vec3(wob,0.,wob)),h=reflect(-v,w);float fr=pow(1.-max(dot(w,v),0.),5.);vec3 s=mix(low,scape(normalize(vec3(h.xy,abs(h.z)+.001)),1.5),smoothstep(-.06,.06,h.z));float a=(.09+.8*fr)*(1.-.45*nt);o=vec4(s*a,a*.9);return;}
 vec3 d=texture(skinD,vuv,-.7).rgb,g=texture(skinN,vuv,-.7).rgb;vec4 k=K[kind];vec3 f=n;float sh=1.,gr=0.;
 float near_=1.-smoothstep(5.,26.,z);
 if(near_>.01&&kind<12){vec2 t=vg*k.x;vec3 q=texture(real,vec3(t,float(LAY[kind])),-.4).rgb;vec2 b=(q.rg-.5)*2.;
  vec3 x=dFdx(at),y=dFdy(at);vec2 a=dFdx(vg),c=dFdy(vg);vec3 yp=cross(y,n),xp=cross(n,x),T_=yp*a.x+xp*c.x,B_=yp*a.y+xp*c.y;float e=max(dot(T_,T_),dot(B_,B_));
  if(e>0.){e=inversesqrt(e);f=normalize(n+(T_*b.x+B_*b.y)*e*k.y*2.*near_);}
  gr=(q.b*2.-1.);float m=1.+gr*k.z*near_;
  // the sun stands where it stood when the picture was painted; in the shade, light falls from the sky and the open side
  float sun=smoothstep(.22,.60,max(d.r,d.g))*(1.-nt);vec3 L=normalize(mix(normalize(vec3(v.xy*.7,.75)),vec3(-.866,.13,.48),sun));
  sh=clamp(1.+(dot(f,L)-dot(n,L))*mix(.9,1.25,sun),.45,1.7);d*=m;g*=m;
  if(kind==10){d*=.94+.12*vn(vg*190.);}
 }
 d*=mix(vec3(.93,.86,1.10),vec3(1.04,1.01,.97),smoothstep(.05,.42,dot(d,vec3(.33))))*1.12; g*=mix(1.,.62,smoothstep(.5,1.,max(g.r,g.g)));vec3 c=light(d,g)*sh;
 vec3 h=reflect(-v,f);float fr=pow(1.-max(dot(f,v),0.),5.),sm=k.w*(1.-.35*gr),lit=smoothstep(.02,.34,dot(c,vec3(.33)));
 if(sm>.01){vec3 s=mix(low,scape(normalize(vec3(h.xy,abs(h.z)+.001)),mix(6.,2.5,sm)),smoothstep(-.2,.2,h.z));c+=s*(.05+.6*fr)*sm*(.3+.7*lit);if(kind==9)c=mix(c,c*(.55+1.5*dot(s,vec3(.33))),.7);
  c+=mix(vec3(1.,.93,.80),vec3(1.,.55,.28),clamp(dusk*3.,0.,1.))*(1.-nt)*pow(max(dot(h,normalize(vec3(-.866,.13,.48))),0.),mix(10.,70.,sm))*sm*smoothstep(.30,.6,max(d.r,d.g))*.55;}
 o=vec4(air(c,z),far(z));}`;
const TREE_V = HEAD + TURN + `
layout(location=0) in vec3 p;layout(location=1) in vec4 d;layout(location=2) in vec4 n;layout(location=3) in vec4 put;out vec3 vd,vn_,own;out vec2 leaf;out float z;
void main(){vec3 q=p/1024.*abs(put.w);float h=fract(sin(dot(put.xy,vec2(12.9,78.2)))*437.5),w=q.z*q.z*.0035;
 q.xy+=w*vec2(sin(time*1.1+put.x*.7+q.z),cos(time*.9+put.y*.6+q.z*1.3))+.006*q.z*sin(time*2.7+q.xy*5.);
 vec3 t=mix(vec3(.90,.93,.96),vec3(1.10,1.07,.96),h);vd=d.rgb*t;vn_=n.rgb*t;leaf=vec2(d.a,n.a);own=p/1024.;gl_Position=seen(eyed(q+put.xyz));z=gl_Position.w;}`;
const BLADE_F = HEAD + `in vec3 vd,vn_;in float z;out vec4 o;void main(){if(z<1.2&&fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5)>smoothstep(.45,1.2,z))discard;o=vec4(air(light(vd,vn_),z),far(z));}`;
// near trees: a fir sprig with its needles, or a veined leaf, is cut out of each small card
const TREE_F = HEAD + NOISE + `in vec3 vd,vn_,own;in vec2 leaf;uniform float bark;in float z;out vec4 o;
void main(){if(z<1.2&&fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5)>smoothstep(.85,1.2,z))discard;float m=1.;
 if(leaf.x>.003){float pine=step(leaf.x,.5),y=leaf.y,x=(leaf.x*255.-mix(129.,1.,pine))/63.-1.,e=abs(x),f=fwidth(y);
  if(pine>.5){float len=min(1.,(1.-y)*2.0+.10)*min(1.,y*3.+.45),v=(y-e*.24)*11.+(x>0.?.5:0.),g=abs(fract(v)-.5)*2.,near_=1.-smoothstep(.022,.06,f),w=mix(.98,.34,e/max(len,.01));
   if(e>len||(e>.07&&g>mix(mix(1.,.62,e),w+.12,near_)))discard;m=mix(1.,(e<.07?.62:.80+.34*e)*(1.10-.22*g),near_)*(.90+.22*y);}
  else{float w=pow(max(sin(3.1416*pow(y,.72)),0.),.75)*.96,t=abs(fract(y*9.-e*1.6)-.5)*2.,near_=1.-smoothstep(.03,.08,f);w*=1.-.07*near_*t;if(y<.10)w=max(w,.05);
   if(e>w)discard;float rib=1.-smoothstep(.02,.06,e),vein=1.-smoothstep(.06,.20,abs(fract(y*5.5-e*.9)-.5)*2.);m=(x>0.?1.06:.92)*(1.+near_*(.22*rib+.12*vein*(1.-rib)))*(.92+.14*y);}}
 else if(bark>.5&&own.z>.02){float hi=max(vd.r,vd.g),birch=smoothstep(.20,.10,(hi-vd.b)/max(hi,.01)),near_=1.-smoothstep(4.,16.,z);vec2 t=vec2(atan(own.y-.02,own.x)*1.3,own.z); // bark
  float a=vn(vec2((own.x+own.y*1.7)*9.,own.z*26.)+7.),b=vn(vec2((own.x-own.y)*22.,own.z*70.)),c=vn(vec2((own.x*1.3+own.y)*46.,own.z*5.+t.x)),e=vn(vec2((own.x-own.y*1.2)*110.,own.z*13.));
  float white=1.-.72*smoothstep(.66,.80,a)*smoothstep(.25,.6,b)-.10*b,brown=(.62+.55*smoothstep(.25,.7,c))*(.86+.24*e);m=mix(1.,mix(brown,white,birch),.25+.75*near_);}
 o=vec4(air(light(vd*m,vn_*m),z),far(z));}`;
// trees grown branch by branch: each leaf is cut from a drawn one with its lobes and veins, the wood has real bark
const FLORA_V = HEAD + TURN + `
layout(location=0) in vec3 p;layout(location=1) in uint k;layout(location=2) in vec3 m;layout(location=3) in vec2 g;layout(location=4) in vec3 d;layout(location=5) in vec3 n;layout(location=6) in vec4 put;uniform vec4 show;out vec3 vd,vn_,vm,at;out vec2 uv,gone;out float z;flat out int kind;
void main(){vec3 q=p/4096.*put.w;float h=fract(sin(dot(put.xy,vec2(12.9,78.2)))*437.5),w=q.z*q.z*.0035;kind=int(k);uv=g/2000.;
 q.xy+=w*vec2(sin(time*1.1+put.x*.7+q.z),cos(time*.9+put.y*.6+q.z*1.3));if(kind<12){float f=uv.y*(kind<8?.010:.004);q+=f*vec3(sin(time*2.7+q.x*9.+q.z*4.),cos(time*2.3+q.y*8.),sin(time*3.1+q.x*7.+q.y*11.));}
 vec3 t=mix(vec3(.90,.93,.96),vec3(1.10,1.07,.96),h);vd=d*t;vn_=n*t;vm=eyed(m/127.);at=eyed(q+put.xyz);gl_Position=seen(at);z=gl_Position.w;
 float e=length(eyed(put.xyz).xy-eye.xy);gone=vec2(smoothstep(show.x-1.2,show.x,e),smoothstep(show.y-1.2,show.y,e));if(gone.x<=0.||gone.y>=1.)gl_Position=vec4(2.,2.,2.,1.);}`;
const FLORA_F = HEAD + NOISE + SCAPE + `
in vec3 vd,vn_,vm,at;in vec2 uv,gone;in float z;flat in int kind;uniform sampler2D leaves;uniform sampler2DArray real;uniform float pale;out vec4 o;
void main(){float h=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));if(z<1.1&&h>smoothstep(.80,1.1,z))discard;
 if(h>=gone.x||h<gone.y)discard;
 vec3 n=normalize(vm),v=normalize(eye-at),d=vd,g=vn_;float nt=dusk*dusk*(3.-2.*dusk),sh=1.;vec3 L=vec3(-.866,.13,.48),f=n;
 vec2 dx=dFdx(uv),dy=dFdy(uv);vec3 x=dFdx(at),y=dFdy(at);
 if(kind<12){vec2 c=clamp(uv,.003,.997);float l=clamp(.5*log2(max(dot(dx,dx),dot(dy,dy))*262144.)-.6,0.,4.);vec4 q=textureLod(leaves,(vec2(float(kind&3),float(kind>>2))+vec2(c.x,1.-c.y))/vec2(4.,3.),l);
  if(q.a*(1.+.20*l)<.5)discard;
  float under=dot(n,v)<0.?1.:0.;if(under>.5)n=-n;vec2 b=(q.gb-.5)*2.;vec3 yp=cross(y,n),xp=cross(n,x),T_=yp*dx.x+xp*dy.x,B_=yp*dx.y+xp*dy.y;float e=max(dot(T_,T_),dot(B_,B_));f=n;if(e>0.){e=inversesqrt(e);f=normalize(n+(T_*b.x+B_*b.y)*e*1.1);}
  float m=q.r/.72;d=pow(d,vec3(.84))*1.12*m;g*=m*1.1;if(kind>7){d*=vec3(1.,1.16,1.05);g*=vec3(1.,1.1,1.05);}if(under>.5){float a=dot(d,vec3(.3,.55,.15)),a2=dot(g,vec3(.3,.55,.15));d=mix(d,a*vec3(1.0,1.06,.86),.42)*1.04;g=mix(g,a2*vec3(1.,1.02,.9),.3);}
  float sun=smoothstep(.20,.55,d.g)*(1.-nt);sh=clamp(1.+(dot(f,L)-dot(n,L))*mix(.7,1.1,sun),.5,1.5);
  float through=pow(max(dot(-v,L),0.),3.)*sun;d*=1.+through*.9;d.b*=1.-.4*through; // the sun behind a leaf lights it up
 } else {vec2 t=uv;vec3 q=texture(real,vec3(t.y,t.x,5.),-.5).rgb;vec2 b=(q.rg-.5).yx*2.;float near_=1.-smoothstep(4.,22.,z);if(dot(n,v)<0.)n=-n;
  float m=1.+(q.b*2.-1.)*1.15*near_*(1.-.65*pale);if(pale>.5){float a=vn(vec2(t.x*3.,t.y*9.)+3.),s=smoothstep(.62,.74,vn(vec2(t.x*2.2+9.,t.y*26.)))*smoothstep(.35,.6,vn(vec2(t.x*5.,t.y*5.))),k=smoothstep(.70,.80,a*(1.2-.25*clamp(at.z*.5,0.,1.)));m*=mix(1.,.30,max(s*.8,k)*step(.25,max(d.r,g.r)));m*=.93+.14*vn(t*vec2(6.,60.));}
  d*=m;g*=m;vec3 yp=cross(y,n),xp=cross(n,x),T_=yp*dx.x+xp*dy.x,B_=yp*dx.y+xp*dy.y;float e=max(dot(T_,T_),dot(B_,B_));f=n;if(e>0.){e=inversesqrt(e);f=normalize(n+(T_*b.x+B_*b.y)*e*1.7*near_*(1.-.6*pale));}
  float sun=smoothstep(.18,.5,d.r)*(1.-nt);sh=clamp(1.+(dot(f,normalize(mix(vec3(v.xy*.7,.75),L,sun)))-dot(n,normalize(mix(vec3(v.xy*.7,.75),L,sun))))*1.2,.45,1.6);}
 vec3 c=light(d,g)*sh;
 if(kind<12){vec3 h_=reflect(-v,f);float fr=pow(1.-max(dot(f,v),0.),5.),lit=smoothstep(.03,.4,dot(c,vec3(.33)));c+=mix(heaven(normalize(vec3(h_.xy,abs(h_.z)+.05))),vec3(.10,.14,.08),smoothstep(.1,-.1,h_.z))*(.035+.35*fr)*lit*(kind<8?1.:.30);
  c+=mix(vec3(1.,.95,.84),vec3(1.,.55,.28),clamp(dusk*3.,0.,1.))*(1.-nt)*pow(max(dot(h_,L),0.),22.)*(kind<8?.30:.07)*lit;}
 o=vec4(air(c,z),far(z));}`;
const LAND = `uniform sampler2D land,whole;vec3 lay(vec2 w){return textureLod(land,w/104.+.5,0.).rgb;}`;
const SOIL_V = HEAD + TURN + LAND + `
layout(location=0) in vec2 p;uniform vec3 tile;out vec2 w;out vec3 at;out float z;
void main(){w=tile.xy+p*tile.z;float h=lay(w).r*255./36.-1.;if(abs(h)<.03)h=0.;at=vec3(w,max(h,-.17));gl_Position=seen(eyed(at));z=gl_Position.w;}`;
const SOIL_F = HEAD + TURN + LAND + NOISE + SCAPE + `
in vec2 w;in vec3 at;in float z;uniform sampler2D near_;uniform vec4 has;uniform sampler2DArray real;out vec4 o;
// little stones and crumbs drawn on a path: x is their tone, y the ink round them
vec2 grit(vec2 p,float some,float f){vec2 i=floor(p),q=vec2(0);for(int k=0;k<4;k++){vec2 c=i+vec2(k&1,k>>1)-step(fract(p),vec2(.5));float h=h1(c*.731+3.1),g=h1(c*1.37+8.2),b=h1(c*.577+21.);if(h>some)continue;
 vec2 e=p-c-vec2(.3)-vec2(g,b)*.4;float a=g*6.3,l=length(vec2(e.x*cos(a)+e.y*sin(a),(e.y*cos(a)-e.x*sin(a))*(1.25+.7*b))),R=.10+.24*b*b+.012*sin(atan(e.y,e.x)*3.+g*9.);if(l<R+f){q.x=mix(.84,1.22,g)*mix(1.12,.80,smoothstep(-R,R,e.y*.7-e.x*.5));q.y=smoothstep(R-.035-f,R-.01,l)*(1.-smoothstep(R,R+f,l));if(l>R)q.x=0.;}}return q;}
uniform sampler2D shot,river;uniform vec2 px;
vec2 slope(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f),v=6.*f*(1.-f);float a=h1(i),b=h1(i+vec2(1,0)),c=h1(i+vec2(0,1)),d=h1(i+1.);return v*vec2(mix(b-a,d-c,u.y),mix(c-a,d-b,u.x));} // which way a patch of water leans
float deep(float a){return .4*exp2(a*8.);}
vec3 spot(vec3 p){vec4 q=seen(p);return vec3(q.xy/q.w*.5+.5,q.w);}
vec2 rough(vec2 p,float n){return slope(p*1.7+time*vec2(.21,.13))*.55+slope(p*vec2(4.3,3.7)-time*vec2(.34,-.27))*.30*n+slope(p*11.+time*vec2(.8,.5))*.13*n*n;}
// what lies above the water is found again in the picture so far: walk along the mirrored ray until it goes behind something
vec4 mirror(vec3 e,vec3 d){float t=.10,o=0.;vec3 q;for(int i=0;i<24;i++){q=spot(e+d*t);if(q.x<0.||q.x>1.||q.y<0.||q.y>1.||q.z<.4)return vec4(0);float far_=deep(textureLod(shot,q.xy,0.).a),b=q.z-far_;
  if(b>.03&&b<.35+t*.30&&far_<95.){float lo=o,hi=t;for(int j=0;j<4;j++){float m=(lo+hi)*.5;q=spot(e+d*m);if(q.z>deep(textureLod(shot,q.xy,0.).a)+.01)hi=m;else lo=m;}q=spot(e+d*hi);vec2 k=min(q.xy,1.-q.xy);return vec4(textureLod(shot,q.xy,0.).rgb,smoothstep(0.,.07,min(k.x,k.y)));}o=t;t=t*1.27+.02;}return vec4(0);}
vec3 water(vec3 c,vec2 w,vec3 e,vec3 v,float z,float sd,vec4 rv,float k){
 vec2 to=(rv.gb*2.-1.);float sp=rv.a,n=1./(1.+z*.11),lum=clamp(dot(c,vec3(.25,.45,.30))/.46,.10,1.25),nt=dusk*dusk*(3.-2.*dusk);
 float h0=fract(time*.45),h1_=fract(h0+.5),m=abs(h0*2.-1.);vec2 f0=w-to*h0*1.7*sp,f1=w-to*h1_*1.7*sp+3.7;              // the brook carries its ripples along
 vec2 g=rough(w,n)*(1.-sp*.7)*.10;if(sp>.02){vec2 x=vec2(to.y,-to.x);mat2 R=mat2(x.x,to.x,x.y,to.y);vec2 s0=R*f0*vec2(3.2,1.25),s1=R*f1*vec2(3.2,1.25);vec2 q=mix(slope(s0)+slope(s0*2.7)*.5,slope(s1)+slope(s1*2.7)*.5,m);g+=sp*n*.20*(x*q.x+to*q.y*.6);}
 float shore=exp(-max(sd,0.)*7.)*sin(sd*34.+time*2.2+k*5.)*.05*(1.-sp);g+=shore*vec2(.7,.7);
 vec3 N=normalize(eyed(vec3(-g,1.))),R=reflect(v,N);R.z=abs(R.z)+.01;R=normalize(R);float cs=clamp(-dot(v,N),0.,1.),F=.05+.95*pow(1.-cs,4.);
 // below: what stands in the water, or the bed with its pebbles, seen bent and through more and more water
 vec2 uv=gl_FragCoord.xy*px,bent=uv+(N.xy*mat2(turn[0].xy,turn[1].xy))*.09/max(z,1.)*clamp(sd*4.,.1,1.);vec4 u=textureLod(shot,bent,0.);float uz=deep(u.a);if(uz<z){u=textureLod(shot,uv,0.);uz=deep(u.a);}
 float path=(uz-z)*1.0,bed=min(.03+sd*.42,1.5),way=bed/max(-v.z,.22);vec2 b=w+v.xy*0.;{vec3 q=v*way;b+=vec2(q.x*north.x-q.y*north.y,q.x*north.y+q.y*north.x)*.55;}b+=g*bed*1.5;
 float f=length(fwidth(w))*.7;vec2 p1=grit(b*3.1+7.,.62,f*3.1),p2=grit(b*8.3+2.,.66,f*8.3);float bb=vn(b*2.3);vec3 sand=mix(vec3(.62,.53,.38),vec3(.46,.42,.33),bb);sand*=p2.x>.01?p2.x*.95:1.;sand=mix(sand,sand*.5,p2.y*.5);if(p1.x>.01)sand=mix(vec3(.56,.54,.50),vec3(.48,.40,.34),h1(floor(b*3.1+7.)))*p1.x;sand=mix(sand,vec3(.16,.14,.14),p1.y*.8);
 float ca=abs(vn(b*5.+time*vec2(.35,.2))-vn(b*5.3-time*vec2(.25,.3)+9.));sand*=1.+(1.-nt)*.75*smoothstep(.09,.0,ca)*exp(-bed*1.6);sand*=mix(vec3(1.05,1.,.92),vec3(.30,.38,.62),nt)*lum;float d=way;
 if(path<d*1.02&&uz<95.){sand=u.rgb*.92;d=max(path,0.);}
 vec3 deepc=mix(mix(vec3(.06,.25,.33),vec3(.11,.19,.28),dusk*(1.-dusk)*4.),vec3(.02,.05,.11),nt)*(.45+.55*lum),thin=exp(-vec3(1.25,.52,.42)*d);vec3 below=sand*thin+deepc*(1.-thin);
 // above: the far country, or what stands at the bank
 vec3 sky_=scape(R,1.5);vec4 near1=mirror(e+vec3(0,0,.01),R);vec3 over=mix(sky_,near1.rgb,near1.a);
 vec3 o=mix(below,over,clamp(F,0.,.96));
 // the sun on the ripples, and foam where the water meets a bank or a stone
 float s=max(dot(R,sunny),0.);o+=(1.-nt)*mix(vec3(1.,.95,.82),vec3(1.,.56,.28),clamp(dusk*3.,0.,1.))*(smoothstep(.985,.997,s)*.9+pow(s,40.)*.12);
 float stone=uz<95.?max(path,0.)*max(-v.z,.12)*2.2:9.,edge=min(sd*mix(1.,.8,sp),stone),q=mix(vn(f0*9.),vn(f1*9.),m)*.6+vn(w*23.+time*.5)*.4,line=smoothstep(.045+.10*sp,.0,abs(edge-.035-.03*sin(time*1.3+k*9.))-.035*q)*smoothstep(.30,.62,q+.18*sp)*(stone<sd?.25+.6*sp:1.);
 if(sp>.02){vec2 x=vec2(to.y,-to.x);float a=mix(vn(vec2(dot(f0,x)*7.,dot(f0,to)*1.5)),vn(vec2(dot(f1,x)*7.,dot(f1,to)*1.5)),m),b_=mix(vn(f0*17.),vn(f1*17.),m);line=max(line,sp*smoothstep(.66,.80,a)*smoothstep(.35,.6,b_)*.75);}
 return mix(o,mix(vec3(.96,.98,.97),vec3(.30,.38,.55),nt)*(.35+.65*min(lum*1.1,1.))*mix(vec3(1),vec3(1.05,.88,.82),dusk*(1.-dusk)*4.),clamp(line,0.,1.)*.85*(1.-smoothstep(14.,40.,z)));}
void main(){vec2 a=vec2(w.x/104.+.5,.5-w.y/104.);vec2 h=vec2(a.x,clamp(a.y,.001,.999)*.5);vec3 d=texture(whole,h).rgb,n=texture(whole,h+vec2(0,.5)).rgb;
 if(has.w>0.){vec2 t=vec2((w.x-has.x)/has.z,1.-(w.y-has.y)/has.z);t=clamp(t,.001,.999);vec2 gx=dFdx(w)/has.z*vec2(1,-.5),gy=dFdy(w)/has.z*vec2(1,-.5);d=mix(d,textureGrad(near_,t*vec2(1,.5),gx,gy).rgb,has.w);n=mix(n,textureGrad(near_,t*vec2(1,.5)+vec2(0,.5),gx,gy).rgb,has.w);}
 vec3 e=eyed(at);float out_=smoothstep(0.,2.5,max(abs(e.x)-32.5,max(e.y-41.5,-39.-e.y)));d=mix(d,vec3(.20,.33,.16),out_);n=mix(n,vec3(.05,.09,.10),out_);
 vec4 rv=textureLod(river,w/104.+.5,0.);float sd=(rv.r-.5)*4.,wet=smoothstep(-.015,.02,sd)*(1.-out_);float k=vn(w*5.)*.5+vn(w*19.)*.3+vn(w*61.)*.2;d*=mix(.86+.28*k,1.,wet);n*=mix(.86+.28*k,1.,wet);
 float bare=smoothstep(.0,.07,d.r-d.g)*(1.-wet)*(1.-smoothstep(5.,17.,z));if(bare>.01){vec2 gx=dFdx(w),gy=dFdy(w);float f=max(length(gx),length(gy));
  float t=textureGrad(real,vec3(w*.55,4.),gx*.5,gy*.5).b*2.-1.,u=textureGrad(real,vec3(w.yx*.23+.3,3.),gx*.2,gy*.2).b*2.-1.;float m=1.+(t*1.1+u*.5)*bare;
  vec2 a1=grit(w*4.3,.26,f*4.3),a2=grit(w*12.+5.,.34,f*12.);float n2=1.-smoothstep(2.,7.,z);m*=mix(1.,a1.x,step(.01,a1.x)*bare)*mix(1.,a2.x,step(.01,a2.x)*bare*n2);float line=max(a1.y*.75,a2.y*.6*n2)*bare;d*=m*mix(vec3(1),vec3(.45,.33,.33),line);n*=m*mix(1.,.45,line);}
 vec3 c=light(d,n),r=e-eye;float l=length(r);
 if(sd>-.5&&wet<.99)c*=mix(vec3(1),vec3(.58,.55,.56),smoothstep(-.34,-.03,sd+(k-.5)*.2)*(1.-wet)*(1.-out_)); // the bank is dark where it drinks
 if(wet>.01)c=mix(c,water(c,w,e,r/l,z,sd,rv,k),wet);
 o=vec4(air(c,z),far(z));}`;
// blades of grass stand only around your feet, always in the same places, in the color of the ground they grow from
const ROW = 200;
const GRASS_V = HEAD + TURN + LAND + NOISE + `
layout(location=0) in vec2 p;uniform vec2 mid;uniform float S,ring;uniform int row;out vec3 vd,vn_;out float z;
void main(){vec2 c=vec2(float(gl_InstanceID%row),float(gl_InstanceID/row))-float(row/2)+floor(mid/S);float R=float(row)*.5*S;vec2 m=mod(c,4096.);float a=h1(m*.137+1.3),b=h1(m*.071+9.1),e=h1(m*.093+4.7);
 vec2 w=(c+vec2(a,b)*1.3)*S;vec3 l=lay(w);float hg=l.g*255./420.,far_=length(w-mid);float fade=1.-smoothstep(R*.62,R*.96,far_);fade*=ring>0.?smoothstep(ring*.58,ring*.92,far_):1.;float h=hg*(.7+.75*e)*fade*(1.12+.012*far_);
 if(hg<.03||h<.01){gl_Position=vec4(2,2,2,1);z=1.;vd=vn_=vec3(0);return;}
 float t=p.y,ang=a*6.283,bend=(.25+.5*b)*h;vec2 lean=vec2(cos(ang),sin(ang))*bend+h*.22*vec2(sin(time*1.3+w.x*1.1+w.y*.6),cos(time*1.1+w.y*.9))*.6;
 vec2 side=normalize(vec2(-(w.y-mid.y),w.x-mid.x)+1e-4)*(.0052+.0048*e)*(ring>0.?.9:S/.085*.5+.5)*(1.+far_*.20);
 vec3 q=vec3(w+side*p.x*(1.-t*t)*mix(.42,1.,smoothstep(0.,.35,t))+lean*t*t,l.r*255./36.-1.+h*t);if(l.r*255./36.-1.<.03)q.z=h*t;
 vec2 g=vec2(w.x/104.+.5,(.5-w.y/104.)*.5);vec3 d=textureLod(whole,g,0.).rgb,n=textureLod(whole,g+vec2(0,.5),0.).rgb;
 vec3 tint=mix(vec3(.90,1.0,.82),vec3(1.20,1.10,.80),b*b);float by=(1.-smoothstep(2.5,8.,far_))*(1.-smoothstep(.09,.24,hg));tint=mix(tint,vec3(1),by*(1.-smoothstep(0.,.45,t)));float s=mix(mix(.56,.96,by),mix(1.26,1.14,smoothstep(.15,.35,hg)),t);vd=d*tint*s+vec3(.05,.06,.0)*t*b;vn_=n*tint*s;gl_Position=seen(eyed(q));z=gl_Position.w;}`;
// water that falls: a sheet leaves the lip of the trough, curves under its own weight and tears into strands; from the buckets it only drips
const FALL_V = HEAD + `uniform vec4 lip,drop;out vec2 f;out float z,T;
void main(){int i=gl_VertexID;float t=float(i/2)/16.,s=float(i&1)*2.-1.;T=t*sqrt(drop.y/4.9);f=vec2(s,t);vec3 p=vec3(lip.x+s*lip.w*.5*(1.-.10*t),lip.y+drop.x*T,lip.z-4.9*T*T);gl_Position=seen(p);z=gl_Position.w;}`;
const FALL_F = HEAD + NOISE + `uniform vec4 lip,drop;in vec2 f;in float z,T;out vec4 o;
void main(){float x=f.x*lip.w*.5,u=time-T,e=1.-smoothstep(.72,1.,abs(f.x)+.16*(vn(vec2(u*9.,lip.x+f.x))-.5));
 // what left the lip together stays together while it falls, so the pattern is bound to the moment of leaving
 float a=fb(vec2(x*34.+drop.w,u*5.)),b=vn(vec2(x*85.+drop.w*3.,u*11.)),t=f.y,c;vec3 d;
 if(drop.z<.5){float tear=smoothstep(.25,1.,t);c=mix(.42+.5*a,smoothstep(.30,.62,a*.7+b*.4),tear)*e;d=mix(vec3(.50,.70,.74),vec3(.97,.99,1.),smoothstep(.42,.72,a*.6+b*.45+t*.22));}
 else{float w=smoothstep(.70,.86,vn(vec2(x*46.+drop.w,floor(u*1.3)))),g=fract(u*3.1+h1(vec2(floor(x*46.),drop.w)));c=w*smoothstep(.0,.15,g)*smoothstep(1.,.35,g)*e*.75;d=vec3(.90,.96,1.);}
 c*=smoothstep(0.,.05,t+.03);vec3 l=light(d,d*vec3(.20,.27,.44));o=vec4(air(l,z),1.)*clamp(c,0.,.94);}`;
function falls(set, clip) {
  const h = HOMES_.J?.wheel; if (!h || !isFine('wheel') || !clip(U(h.at[0], h.at[1]), away(h.at[0], h.at[1]), 1.2, 2.4) || h.d * C.fov / 46 > 26) return;
  const p = set(P.fall), [x, y, z] = h.at; gl.bindVertexArray(full);
  for (const [dy, dz, w, v, H, kind, seed] of [[.05, 1.425, .54, -.95, .33, 0, 1], [.04, 1.40, .50, -.80, .28, 0, 5], [-1.10, .05, .44, -.12, 1.15, 1, 2], [-1.02, -.35, .44, -.10, .80, 1, 7], [-.78, -.72, .44, -.06, .42, 1, 11]]) {
    gl.uniform4f(p.un('lip'), x, y + dy, z + dz, w); gl.uniform4f(p.un('drop'), v, H, kind, seed); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 34);
  }
}
const CARD_V = HEAD + `
in vec3 p;in vec2 uv;in vec4 a,b;uniform sampler2D ov,whole;uniform vec2 size,geo,north;uniform float room;out vec2 vuv;out vec4 k,w;out vec3 lamp;out float z,sun;
void main(){vec2 x=vec2(p.x*north.x-p.y*north.y,p.x*north.y+p.y*north.x)/104.+.5;vec3 s=textureLod(whole,vec2(x.x,clamp(1.-x.y,.001,.999)*.5),1.).rgb;sun=smoothstep(.14,.44,dot(s,vec3(.3,.6,.1)));vuv=uv;k=a;w=b;lamp=textureLod(ov,vec2(b.x/size.x+.5,(1.5-b.y/size.y)*.5),2.5).rgb;lamp=mix(lamp,dot(lamp,vec3(.34,.5,.16))*vec3(1.22,.98,.66),.8);if(room>.5){sun=.8;lamp=vec3(.60,.46,.32);}lamp=lamp/(1.+lamp*.75);gl_Position=seen(p);z=gl_Position.w;gl_Position.z-=a.z*.4/max(z,.5)*gl_Position.w*.02+a.z*.02;}`;
const CARD_F = HEAD + `
in vec2 vuv;in vec4 k,w;in vec3 lamp;in float z,sun;uniform sampler2D things,props,train,trainN,face;uniform sampler2DArray people;uniform float soft;out vec4 o;
void main(){int q=int(k.x+.5);float r=length(vuv);
 if(q==20){o=vec4(0,0,0,.42*k.y*smoothstep(1.,.2,r)*(1.-.7*dusk));return;}
 if(q==21){float f=max(0.,1.-r);o=vec4(vec3(1.,.72,.36)*f*f*k.y,0);return;}
 if(q==22){vec2 s=vuv*1.25;s.y-=.15;float a=atan(s.x,s.y)/3.14159,l=length(s),e=abs(a),d=(13.*e-22.*e*e+10.*e*e*e)/(6.-5.*e);o=vec4(vec3(.95,.36,.42),1)*smoothstep(.06,-.06,l-d)*k.y;return;}
 vec4 c;vec3 n;
 if(q==2){c=texture(train,vuv);n=texture(trainN,vuv).rgb*c.a;if(c.a<.9&&max(c.r,max(c.g,c.b))<.12)discard;}
 else{c=q==8?texture(face,vuv,-.6):q==7?texture(people,vec3(vuv,k.w)):q==9?texture(props,vuv):texture(things,vuv);if(q==1||q==9)c=mix(c,q==9?texture(props,w.zw):texture(things,w.zw),0.);
  if(q==1&&c.a<.97&&max(c.r,max(c.g,c.b))<.10)c*=0.;
  n=q==9&&k.w>.5?texture(props,w.zw).rgb:c.rgb*(vec3(.16,.22,.40)+lamp*1.35);}
 if(q==23){n=c.rgb*(vec3(.50,.52,.62)+lamp*.6);o=vec4(light(c.rgb,n),c.a)*k.y;return;}
 if(soft<.5&&c.a*k.y<.5||c.a<.02)discard;
 c.rgb*=mix(vec3(.66,.72,.86),vec3(1.06,1.02,.96),sun);
 c.rgb=light(c.rgb,n);if(q==8){float m=max(c.r,max(c.g,c.b));c.rgb*=mix(vec3(1.),vec3(1.,.965,1.02),1.-dusk);if(m>.78)c.rgb*=(.78+.21*(1.-exp(-(m-.78)/.21)))/m;}vec3 u=air(c.rgb/max(c.a,.01),z);o=soft<.5?vec4(u,far(z)):vec4(u,1)*c.a*k.y;}`;
const FULL_V = `#version 300 es
in vec2 p;out vec2 q;void main(){q=p;gl_Position=vec4(p,1.,1);}`;
// sky, clouds and far mountains, painted as you look
const SKY_F = HEAD + NOISE + SCAPE + `
in vec2 q;out vec4 o;
float puff(vec2 p){float b=vn(p*.55+3.)*.6+.4*vn(p*.23);float f=fb(p*1.9+fb(p*3.7)*.5);return smoothstep(.56,.98,b*.62+f*.62);}
void main(){vec3 d=normalize(turn*vec3(q.x/lens.x,q.y/lens.y,1.));float az=atan(d.x,d.y),e=d.z/length(d.xy),nt=dusk*dusk*(3.-2.*dusk),m=dusk*(1.-dusk)*4.;
 vec3 c=heaven(d);
 float s=h1(floor(vec2(az,e)*210.));vec2 sp=fract(vec2(az,e)*210.)-.5;c+=nt*step(.9965,s)*smoothstep(.34,.0,length(sp))*(.5+.5*sin(time*2.+s*900.))*vec3(.9,.92,1.);
 vec2 mo=vec2(az-.38,e-.72);float md=length(mo);c=mix(c,vec3(1.,.95,.80),nt*smoothstep(.045,.040,md));c+=nt*vec3(.22,.24,.30)*exp(-md*7.);
 if(d.z>.015){vec2 p=d.xy/(d.z+.16)*1.25+vec2(time*.0035,0.);float a=puff(p);if(a>.002){float b=puff(p+normalize(sunny.xy)*.16),l=clamp(.62+(a-b)*1.5-.28*a,0.,1.);vec3 lit=mix(vec3(1.04,1.0,.95)*mix(vec3(1),day,.6),vec3(1.1,.62,.44),m),dim=mix(mix(haze,top,.45)*1.02,vec3(.50,.38,.52),m);vec3 k=mix(mix(dim,lit,l),mix(vec3(.10,.13,.24),vec3(.26,.31,.46),l),nt);c=mix(c,k,a*.94*smoothstep(.02,.16,d.z));}
  float w=fb(vec2(p.x*.5+p.y*.3,p.y*2.6)*1.3+9.);c=mix(c,mix(vec3(1),haze,.3),.24*smoothstep(.5,.8,w)*smoothstep(.1,.5,d.z)*(1.-nt)*(1.-a));}
 float g=dot(d,sunny);c=mix(c,vec3(1.,.97,.86),(1.-nt)*smoothstep(.99962,.99978,g));
 vec2 x=vec2(dFdx(az),dFdy(az));x-=6.28318*round(x/6.28318);float lod=max(0.,log2(max(length(x)*1303.8,.01))-.35);vec4 h=range(d,lod);c=mix(c,h.rgb,h.a);
 if(e<-.02)c=mix(c,mix(vec3(.24,.40,.20)*day,vec3(.04,.07,.10),nt),smoothstep(-.02,-.12,e)*.6);
 o=vec4(c,1);}`;
// the darkroom: what is sharp, and what the film does
// The lens: how large the spot of an unsharp point gets follows from focal length, opening and distances, as on a camera with a 24 by 32 mm frame.
const LENS = `#version 300 es
precision highp float;in vec2 q;uniform sampler2D shot;uniform vec2 px;uniform float focus,seed,blur,dusk,halo,open;uniform int many;uniform vec4 box;out vec4 o;` + NOISE + `
float deep(float a){return .4*exp2(a*8.);}
float coc(float z){return min(open*max(abs(1./focus-1./z)-.012/focus,0.),blur);}
vec3 through(vec2 t,out vec3 bloom){vec4 s=textureLod(shot,t,0.);float z=deep(s.a),r=coc(z);vec3 c=s.rgb;float w=1.;
 if(many>0){float a0=(h1(gl_FragCoord.xy)+seed*7.)*6.28*.22,N=float(many),R=min(blur,open/min(focus,1.6)*.9+1.),lod=clamp(log2(R*1.5/sqrt(N)),0.,4.);
  // each dot gathers light from a disc; bright points keep their weight, so that lamps open into soft round lights
  for(int i=1;i<=many;i++){float k=float(i),a=k*2.39996+a0,l=sqrt((k-.3)/N);vec2 d=vec2(cos(a),sin(a))*l;float ez=deep(textureLod(shot,t+d*R*px,0.).a),er=coc(ez);float u=smoothstep(l*R-1.2,l*R+1.2,ez<z-.3?er:min(er,r));if(u<=0.)continue;
   vec3 e=textureLod(shot,t+d*R*px,min(lod,log2(max(er,1.)*.5))).rgb;u*=1.+2.6*smoothstep(.72,1.,max(e.r,max(e.g,e.b)))*smoothstep(3.,12.,er);c+=e*u;w+=u;}}
 c/=w;bloom=vec3(0);for(int i=3;i<7;i++)bloom+=max(textureLod(shot,t,float(i)+halo).rgb-mix(.78,.72,dusk),0.);return c+bloom*mix(vec3(.08,.07,.05),vec3(.085,.062,.036),dusk);}`;
const FILM = `uniform float gain,iso,shade,scale,bleed;uniform mat3 mixing;uniform vec3 bend,snap,low,top;uniform vec2 grain;
// red light that went through the film, came back from its base and lit it again: only round what is truly bright
float ring(vec2 t,float lin){if(bleed<.01)return 0.;vec2 a=vec2(1.,px.y/px.x);float s=0.,w=0.;for(int i=0;i<30;i++){float k=sqrt((float(i)+.5)/30.),e=float(i)*2.39996;vec3 c=textureLod(shot,t+vec2(cos(e),sin(e))*a*k*.034,max(2.6+log2(1./px.x/1440.),0.)).rgb;float l=dot(c,vec3(.3,.59,.11));l=lin>.5?pow(max(l,0.),.4545):l;float g=exp(-k*2.6);s+=smoothstep(.80,.98,l)*g;w+=g;}return s/w;}
float fuzz(vec2 p){return vn(p)+vn(p*1.9+31.7)*.7-.85;}
vec3 print_(vec3 c,vec3 bloom,float ring_){vec2 b=(q-box.xy)/box.zw;
 vec3 x=pow(clamp(c,0.,1.),vec3(2.2));x=gain*x/(1.-.93*x*(1.-gain));x*=1.-shade*smoothstep(.25,2.2,dot(b,b));
 x+=pow(max(bloom*bleed,0.),vec3(1.3))*vec3(1.,.20,.07)*min(gain,2.)*.12+bleed*ring_*vec3(.95,.115,.03)*(1.-.7*clamp(dot(x,vec3(.33)),0.,1.));x=max(mixing*x,0.);vec3 y=pow(clamp(x,0.,1.4),vec3(1./2.2));
 y=pow(y,bend);vec3 k=clamp(y,0.,1.);y=mix(y,k*k*(3.-2.*k),snap);y=low+y*(top-low);float L=clamp(dot(y,vec3(.3,.59,.11)),0.,1.),m=.35+1.5*L*(1.-L)*1.6;
 vec2 p=gl_FragCoord.xy/max(grain.y*scale,1.)+seed*vec2(917.,531.);float g=fuzz(p);vec3 tint=vec3(fuzz(p+11.3),fuzz(p+47.1),fuzz(p+83.9));y+=(mix(vec3(g),tint,grain.x>.07||grain.x<=0.?0.:.45)*grain.x+mix(vec3(fuzz(p*1.1+5.)),tint,.35)*iso)*m*1.15;
 return clamp(y,0.,1.);}`;
const FILM_F = LENS + FILM + `void main(){vec3 b,c=through(q*.5+.5,b);o=vec4(print_(c,b,ring(q*.5+.5,0.)),1);}`;
// a picture is the sum of many moments, added up as light; the film is developed afterward
const ADD_F = LENS + `uniform float share;void main(){vec3 b,c=through(q*.5+.5,b);o=vec4(pow(clamp(c,0.,1.),vec3(2.2))*share,share);}`;
const PRINT_F = `#version 300 es
precision highp float;in vec2 q;uniform sampler2D shot;uniform vec2 px;uniform float seed,dusk,halo;uniform vec4 box;out vec4 o;` + NOISE + FILM + `void main(){vec2 t=q*.5+.5;vec3 c=pow(max(textureLod(shot,t,0.).rgb,0.),vec3(1./2.2)),b=vec3(0);for(int i=3;i<7;i++)b+=max(pow(max(textureLod(shot,t,float(i)+halo).rgb,0.),vec3(1./2.2))-mix(.78,.72,dusk),0.);o=vec4(print_(c,b,ring(t,1.)),1);}`;
// The villagers are drawn with a dark line round every shape, so everything else is too. One over the distance is flat on a flat
// wall however it slants, so wherever it bends there is an edge of a thing: the outline, a corner, a gap between two boards.
const INK_F = `#version 300 es
precision highp float;in vec2 q;uniform highp sampler2D deepness;uniform vec2 px;uniform float fat,angle,dusk;out vec4 o;` + NOISE + `
float w(vec2 t){return (2.004-2.*texture(deepness,t).r)*2.5;}
void main(){vec2 t=q*.5+.5;float c=w(t);if(c<.018)discard;float z=1./c;
 // the hand presses harder here and there
 float hand=vn(gl_FragCoord.xy/fat*.021)*.6+vn(gl_FragCoord.xy/fat*.083)*.4,r=fat*mix(.62,1.25,hand)*mix(1.25,.72,smoothstep(1.5,16.,z));vec2 d=px*r;
 float a=w(t+vec2(d.x,0)),b=w(t-vec2(d.x,0)),e=w(t+vec2(0,d.y)),f=w(t-vec2(0,d.y)),g=w(t+d*.707),h=w(t-d*.707),k=w(t+vec2(d.x,-d.y)*.707),l=w(t+vec2(-d.x,d.y)*.707),u=1./(c*angle*r);
 vec4 v=(2.*c-vec4(a+b,e+f,g+h,k+l))*u;float bend=max(max(v.x,v.y),max(v.z,v.w)),dent=-min(min(v.x,v.y),min(v.z,v.w));
 float rim=smoothstep(14.,34.,bend)*mix(1.,.35,smoothstep(12.,55.,z)),crease=max(smoothstep(.75,1.5,bend)*.62,smoothstep(.9,1.8,dent)*.5*(1.-smoothstep(10.,30.,dent)))*(1.-smoothstep(4.,15.,z));
 float s=max(rim*.86,crease)*mix(.72,1.,hand);if(s<.01)discard;o=vec4(mix(vec3(1),mix(vec3(.34,.22,.24),vec3(.30,.24,.34),dusk),s),1);}`;
function program(v, f, names) {
  const g = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(q)); gl.attachShader(g, q); }
  names.forEach((k, i) => gl.bindAttribLocation(g, i, k));
  gl.linkProgram(g);
  if (!gl.getProgramParameter(g, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(g));
  const at = {}, un = (k) => (at[k] ??= gl.getUniformLocation(g, k));
  gl.useProgram(g);
  for (const k of ['tiles', 'hgt', 'idx', 'ov', 'ovH', 'things', 'train', 'trainN', 'trainH', 'people', 'props']) if (un(k)) gl.uniform1i(un(k), A.UNIT[k]);
  gl.uniform2f(un('size'), W, H); gl.uniform2f(un('geo'), SP, CP); gl.uniform2f(un('north'), A.rx, A.ry); gl.uniform1i(un('near_'), 13); gl.uniform1i(un('face'), 11); gl.uniform1i(un('hills'), 16); gl.uniform1i(un('hillsB'), 17); gl.uniform1i(un('skinD'), 18); gl.uniform1i(un('skinN'), 19); gl.uniform1i(un('skinS'), 20); gl.uniform1i(un('real'), 21); gl.uniform1i(un('leaves'), 22); gl.uniform1i(un('deepness'), 23); gl.uniform1i(un('whole'), 14); gl.uniform1i(un('shot'), 12); gl.uniform1i(un('river'), 24); gl.uniform1i(un('land'), 15);
  return { g, un };
}
let canAdd = false, P = null, cards, full, soil, blade;
const QN = 13, data = new Float32Array(QN * 6 * 600);
function setUp() {
  P = { solid: program(SOLID_V, SOLID_F, []), train: program(TRAIN_V, TRAIN_F, []), fine: program(FINE_V, FINE_F, []), fall: program(FALL_V, FALL_F, []), tree: program(TREE_V, TREE_F, []), flora: program(FLORA_V, FLORA_F, []), soil: program(SOIL_V, SOIL_F, []), grass: program(GRASS_V, BLADE_F, []), card: program(CARD_V, CARD_F, ['p', 'uv', 'a', 'b']), ink: program(FULL_V, INK_F, ['p']), sky: program(FULL_V, SKY_F, ['p']), film: program(FULL_V, FILM_F, ['p']), add: program(FULL_V, ADD_F, ['p']), print: program(FULL_V, PRINT_F, ['p']) };
  canAdd = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
  const mesh = (step) => {
    const n = step, v = new Float32Array((n + 1) ** 2 * 2), x = new Uint16Array(n * n * 6);
    for (let j = 0, k = 0; j <= n; j++) for (let i = 0; i <= n; i++) { v[k++] = i / n; v[k++] = j / n; }
    for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; for (const q of [a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1]) x[k++] = q; }
    const o = gl.createVertexArray(); gl.bindVertexArray(o);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, x, gl.STATIC_DRAW);
    return [o, x.length];
  };
  soil = mesh(26);
  blade = gl.createVertexArray(); gl.bindVertexArray(blade); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, 0, 1, 0, -1, .55, 1, .55, 0, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  cards = { o: gl.createVertexArray(), b: gl.createBuffer() }; gl.bindVertexArray(cards.o); gl.bindBuffer(gl.ARRAY_BUFFER, cards.b); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
  [[3, 0], [2, 3], [4, 5], [4, 9]].forEach(([c, f], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, c, gl.FLOAT, false, QN * 4, f * 4); });
  full = gl.createVertexArray(); gl.bindVertexArray(full); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
}
// how often a picture can be halved, nine times at most
const steps = (w, h) => Math.min(9, 1 + Math.floor(Math.log2(Math.max(w, h))));
// a sheet to draw on, smoothed at its edges; its fourth channel holds how far away each dot is
function sheetOf(w, h) {
  const s = { w, h, many: gl.createFramebuffer(), one: gl.createFramebuffer(), c: gl.createRenderbuffer(), d: gl.createRenderbuffer(), t: gl.createTexture() }, n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
  gl.bindRenderbuffer(gl.RENDERBUFFER, s.c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.RGBA8, w, h);
  gl.bindRenderbuffer(gl.RENDERBUFFER, s.d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, w, h);
  gl.bindFramebuffer(gl.FRAMEBUFFER, s.many); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, s.c); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, s.d);
  gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_2D, s.t); gl.texStorage2D(gl.TEXTURE_2D, steps(w, h), gl.RGBA8, w, h);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, s.one); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, s.t, 0);
  s.deep = gl.createFramebuffer(); s.z = gl.createTexture(); gl.activeTexture(gl.TEXTURE23); gl.bindTexture(gl.TEXTURE_2D, s.z); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, w, h);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, s.deep); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, s.z, 0);
  return s;
}
const letGo = (s) => { if (!s) return; gl.deleteFramebuffer(s.many); gl.deleteFramebuffer(s.one); gl.deleteRenderbuffer(s.c); gl.deleteRenderbuffer(s.d); gl.deleteTexture(s.t); gl.deleteFramebuffer(s.deep); gl.deleteTexture(s.z); };

// ---------------------------------------------------------------- how you hold it
// Opening, time and film speed are those of a real camera. What you leave on Auto is set for the light and for what you point at.
const STOPS = [1.4, 2, 2.8, 4, 5.6, 8, 11, 16], TIMES = [1 / 4000, 1 / 2000, 1 / 1000, 1 / 500, 1 / 250, 1 / 125, 1 / 60, 1 / 30, 1 / 15, 1 / 8, 1 / 4, 1 / 2, 1, 2, 4], SPEEDS = [50, 100, 200, 400, 800, 1600, 3200, 6400], LIGHTS = [-3, -2, -1, -.5, 0, .5, 1, 2, 3], MM = [24, 35, 50, 85, 135];
const E = { N: null, t: null, iso: null, comp: 0 }, X = { N: 4, t: 1 / 250, iso: 100, nd: 0, gain: 1, off: 0 };   // what you chose, and what the camera works with
const near2 = (l, v) => l.reduce((a, b) => (Math.abs(Math.log2(b / v)) < Math.abs(Math.log2(a / v)) ? b : a));
// how bright the place is, on the photographer's scale: 14 in sun, 5 or 6 by lamplight
const brightness = () => { const k = A.dusk * A.dusk * (3 - 2 * A.dusk); return within() ? mix(9, 6.5, k) : mix(14.3, 5.6, k); };
function expose(still) {
  const ev = brightness(), mm = mmOf(), d = C.wantFocus, k = AF.sub?.kind, slow = 1 / Math.max(60, mm);
  let N = E.N ?? (k === 'person' ? (d < 1.5 ? 2.8 : d < 9 ? 1.4 : 2.8) : k === 'train' ? (d < 5 ? 2.8 : 5.6) : k && k !== 'spot' ? 2 : d < 2 ? 2.8 : d < 6 ? 2 : d < 12 ? 4 : 8), t = E.t, iso = E.iso, nd = 0;
  const S = iso ?? 100, want = (n, q) => n * n / 2 ** ev * 100 / q;                            // the time that gives a right exposure
  if (t === null) {
    t = want(N, S); if (E.N === null) { while (t > slow && N > 1.45) { N = STOPS[STOPS.indexOf(N) - 1]; t = want(N, S); } while (t < 1 / 4000 && N < 16) { N = STOPS[STOPS.indexOf(N) + 1]; t = want(N, S); } }
    if (iso === null) { iso = 100; while (t > slow && iso < 6400) { iso *= 2; t = want(N, iso); } while (t < 1 / 4000 && iso > 50) { iso /= 2; t = want(N, iso); } }
    t = clamp(t, 1 / 4000, E.N === null && E.iso === null ? 1 / 8 : 4); const r = near2(TIMES, t); if (Math.abs(Math.log2(r / t)) < .55) t = r;
  } else {
    // a time you hold: the opening and the film follow, and a gray glass goes before the lens when there is still too much light
    if (E.N === null) N = near2(STOPS, clamp(Math.sqrt(t * 2 ** ev * S / 100), 1.4, 16)); if (iso === null) iso = near2(SPEEDS, clamp(want(N, 100) / t * 100, 50, 6400));
    const over = Math.log2(t / want(N, iso)); if (over > .6 && (E.N === null || E.iso === null)) nd = Math.round(over);
  }
  iso ??= 100; const miss = Math.log2(t / want(N, iso)) - nd, off = Math.abs(miss) < .55 ? 0 : miss;      // thirds of a stop are no one's business
  X.N = N; X.t = t; X.iso = iso; X.nd = nd; X.off = off + E.comp; X.gain = 2 ** clamp(X.off, -7, 7); X.soft = still || !X.soft ? N : Math.exp(mix(Math.log(X.soft), Math.log(N), .18));
}
const C = { fine: 1, x: 0, y: 0, u: 0, g: 0, z: 1.2, yaw: 0, pitch: -4 * RAD, fov: 52, hold: 1.2, want: 1.2, wantFov: 52, focus: 8, wantFocus: 8, film: 0, wide: false, vy: 0, vp: 0 };
const box = { x: 0, y: 0, w: 1, h: 1 };                       // the frame on the screen, in page dots
let view = null, sheetNow = null, mem = [];
const heightOf = (k) => .32 + 7.6 * (k / 100) ** 1.65;       // kneeling, standing, and up to the eaves
const mmOf = (fov = C.wantFov) => (C.wide ? 12 : 16) / Math.tan(fov * RAD / 2), fovFor = (mm) => 2 * Math.atan((C.wide ? 12 : 16) / mm) / RAD;
const lensOf = () => 1 / Math.tan(C.fov * RAD / 2);
function basis() {
  const cy = Math.cos(C.yaw), sy = Math.sin(C.yaw), cp = Math.cos(C.pitch), sp = Math.sin(C.pitch);
  return [cy, -sy, 0, -sy * sp, -cy * sp, cp, sy * cp, cy * cp, sp];   // right, up, forward
}
const inFrame = (p) => {                                       // a place, as the eye sees it, to the frame: -1 to 1 in both ways
  const b = view, r = [p[0] - C.u, p[1] - C.g, p[2] - C.z], d = (i) => r[0] * b[i] + r[1] * b[i + 1] + r[2] * b[i + 2], z = d(6);
  return [d(0) / z * lensOf() * box.h / box.w, d(3) / z * lensOf(), z];
};
// how far away the thing is that the last picture shows at this place of its sheet (0 to 1 from the lower left)
const one = new Uint8Array(4);
function depthAt(s, x, y) { gl.bindFramebuffer(gl.FRAMEBUFFER, s.one); gl.readPixels(clamp(Math.round(x * s.w), 0, s.w - 1), clamp(Math.round(y * s.h), 0, s.h - 1), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return .4 * 2 ** (one[3] / 255 * 8); }

// ---------------------------------------------------------------- the village's own models, fetched as you come near
const MODEL = { list: null, parts: new Map(), trees: new Map(), cars: new Map(), soil: new Map(), busy: 0, ready: [] };
// many small files travel together in packs: 'pack:from:length'
const PACK = new Map();
async function part(f, dir) {
  const [name, from, len] = f.split(':'), get = async (u) => { const r = await fetch(artOf(u)); if (!r.ok) throw Error(u); return r.arrayBuffer(); };
  if (!len) return get(dir + f);
  if (!PACK.has(name)) { const q = get(name); PACK.set(name, q); q.catch(() => PACK.delete(name)); }
  return (await PACK.get(name)).slice(+from, +from + +len);
}
const open_ = (b) => new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
const bytes = async (f) => open_(await part(f, 'solid/'));
// the files hold differences from one corner to the next, which makes them small
function unpack(raw, nv, ni) {
  const b = new Uint8Array(raw), v = new ArrayBuffer(nv * 16), s = new Int16Array(v), c = new Uint8Array(v), x = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  for (let k = 0; k < 3; k++) { const o = k * nv * 2; let a = 0; for (let i = 0; i < nv; i++) { a = (a + (b[o + i] | b[o + nv + i] << 8)) << 16 >> 16; s[i * 8 + k] = a; } }
  for (let m = 0; m < 2; m++) for (let k = 0; k < 3; k++) { const o = nv * 6 + (m * 3 + k) * nv; let a = 0; for (let i = 0; i < nv; i++) c[i * 16 + 8 + m * 4 + k] = a = (a + b[o + i]) & 255; }
  for (let k = 0; k < 2; k++) { const o = nv * (12 + k); let a = 0; for (let i = 0; i < nv; i++) c[i * 16 + 11 + k * 4] = a = (a + b[o + i]) & 255; }
  const o = nv * 14; let a = 0;
  for (let i = 0; i < ni; i++) x[i] = a = (a + (b[o + i] | b[o + ni + i] << 8 | b[o + 2 * ni + i] << 16 | b[o + 3 * ni + i] << 24)) | 0;
  return [v, x];
}
function solidOf(raw, nv, ni, many) {
  const [v, x] = unpack(raw, nv, ni), o = gl.createVertexArray();
  gl.bindVertexArray(o); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.SHORT, false, 16, 0);
  for (const k of [1, 2]) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 4, gl.UNSIGNED_BYTE, true, 16, 4 + k * 4); }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, x, gl.STATIC_DRAW);
  let put = null;
  if (many) { put = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, put); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(3, 1); }
  gl.bindVertexArray(null);
  return { o, ni, put, type: nv > 65535 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT };
}
function pictureOf(im, unit, mip) {
  const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, im); im.close?.();
  for (const [k, v] of [[gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  if (mip) gl.generateMipmap(gl.TEXTURE_2D);
  return t;
}
const pic = async (f) => createImageBitmap(await (await fetch(artOf('solid/' + f))).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
const job = (into, key, get, make) => { if (into.has(key) || MODEL.busy > 5) return false; into.set(key, null); MODEL.busy++; get().then((d) => { MODEL.ready.push(() => into.set(key, make(d))); }).catch((e) => { console.error(e); setTimeout(() => into.delete(key), 3000); }).finally(() => { MODEL.busy--; }); return true; };
async function begin() {
  if (begin.on) return; begin.on = 1;
  try {
    MODEL.list = await (await fetch(artOf('solid/index.json'))).json();
    const [a, b, h, hb] = await Promise.all(['land', 'whole', 'hills', 'hillsB'].map((k) => pic(`${k}.webp`))); MODEL.ready.push(() => { pictureOf(h, 16, true); pictureOf(hb, 17, true); });
    MODEL.ready.push(() => { riverOf(a); MODEL.land = pictureOf(a, 15); MODEL.whole = pictureOf(b, 14, true); });
    // a wood all around the village, so that it does not end like a table
    const rnd = (() => { let q = 7; return () => (q = (q * 16807) % 2147483647) / 2147483647; })(), kinds = ['pA', 'pA', 'pB', 'pB', 'oak', 'birch'], ring = [];
    for (let i = 0; i < 2600 && ring.length < 760; i++) { const u = rnd() * 96 - 48, g = rnd() * 112 - 55, e = Math.max(Math.abs(u) - 32.5, g - 41, -38.5 - g); if (e < 0 || e > 14) continue; const [x, y] = A.spot(u, g); if (Math.abs(y - T) < 2 && x > 0) continue; ring.push([kinds[Math.floor(rnd() * 6)], x, y, 0, rnd() * 6.28, .8 + rnd() * .5]); }
    MODEL.stand = [...MODEL.list.stand, ...ring].map(([k, x, y, z, a, s]) => ({ k, x, y, z, s, t: Math.round(a / (Math.PI * 2 / 3)) % 3, u: U(x, y), g: away(x, y) })).filter((q) => Math.hypot(q.u + 21.11, q.g + 4.76) > .2);   // one fir grows where Juna feeds the hens
  } catch (e) { begin.on = 0; console.error(e); }
}
// a grown tree: one shape, with the light of its three turns
function floraOf(raw, nv, ni) {
  const b = new Uint8Array(raw); let at = 0; const s16 = () => { const o = new Int16Array(nv); let a = 0; for (let i = 0; i < nv; i++) o[i] = a = (a + (b[at + i] | b[at + nv + i] << 8)) << 16 >> 16; at += nv * 2; return o; }, u8 = () => { const o = new Uint8Array(nv); let a = 0; for (let i = 0; i < nv; i++) o[i] = a = (a + b[at + i]) & 255; at += nv; return o; };
  const P = [s16(), s16(), s16()], K = u8(), N = [u8(), u8(), u8()].map((a) => new Int8Array(a.buffer)), G = [s16(), s16()], C = []; for (let i = 0; i < 18; i++) C.push(u8());
  const x = new Uint32Array(ni); let a = 0; for (let i = 0; i < ni; i++) x[i] = a = (a + (b[at + i] | b[at + ni + i] << 8 | b[at + 2 * ni + i] << 16 | b[at + 3 * ni + i] << 24)) | 0;
  const ib = gl.createBuffer(), put = gl.createBuffer(), out = [];
  for (let t = 0; t < 3; t++) {
    const v = new ArrayBuffer(nv * 24), S = new Int16Array(v), B = new Uint8Array(v), I8 = new Int8Array(v), c = Math.cos(t * Math.PI * 2 / 3), s = Math.sin(t * Math.PI * 2 / 3);
    for (let i = 0; i < nv; i++) { const j = i * 12, k = i * 24; S[j] = P[0][i] * c - P[1][i] * s; S[j + 1] = P[0][i] * s + P[1][i] * c; S[j + 2] = P[2][i]; B[k + 6] = K[i]; I8[k + 8] = N[0][i] * c - N[1][i] * s; I8[k + 9] = N[0][i] * s + N[1][i] * c; I8[k + 10] = N[2][i]; S[j + 6] = G[0][i]; S[j + 7] = G[1][i]; for (let q = 0; q < 3; q++) { B[k + 16 + q] = C[t * 6 + q][i]; B[k + 20 + q] = C[t * 6 + 3 + q][i]; } }
    const o = gl.createVertexArray(); gl.bindVertexArray(o); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.SHORT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribIPointer(1, 1, gl.UNSIGNED_BYTE, 24, 6); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.BYTE, false, 24, 8); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 2, gl.SHORT, false, 24, 12);
    for (const q of [4, 5]) { gl.enableVertexAttribArray(q); gl.vertexAttribPointer(q, 3, gl.UNSIGNED_BYTE, true, 24, q * 4); }
    gl.bindBuffer(gl.ARRAY_BUFFER, put); gl.enableVertexAttribArray(6); gl.vertexAttribPointer(6, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(6, 1);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); if (!t) gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, x, gl.STATIC_DRAW); gl.bindVertexArray(null); out.push({ o, ni, put, type: gl.UNSIGNED_INT, fine: true });
  }
  return out;
}
// how far each spot of water is from its bank, and which way it runs: the brook comes down into the lake
function riverOf(im) {
  const n = im.width, c = new OffscreenCanvas(n, n).getContext('2d', { willReadFrequently: true }); c.drawImage(im, 0, 0); const px = c.getImageData(0, 0, n, n).data, N = n * n, M = new Uint8Array(N); for (let i = 0; i < N; i++) M[i] = px[i * 4 + 2] < 124 ? 1 : 0;
  // distance to the nearest spot of the other kind, in four sweeps of neighbors
  const reach = (k) => { const X = new Int16Array(N).fill(9999), Y = new Int16Array(N).fill(9999), at = (x, y, i, dx, dy) => { const a = x + dx, b = y + dy; if (a < 0 || b < 0 || a >= n || b >= n) return; const j = b * n + a, u = X[j] + dx, v = Y[j] + dy; if (X[j] < 9999 && (X[i] === 9999 || u * u + v * v < X[i] * X[i] + Y[i] * Y[i])) { X[i] = u; Y[i] = v; } }; for (let i = 0; i < N; i++) if (M[i] === k) X[i] = Y[i] = 0;
    for (const s of [1, -1]) for (let y = s > 0 ? 0 : n - 1; y >= 0 && y < n; y += s) { for (let x = 0; x < n; x++) { const i = y * n + x; at(x, y, i, 0, -s); at(x, y, i, -1, 0); at(x, y, i, -1, -s); at(x, y, i, 1, -s); } for (let x = n - 1; x >= 0; x--) at(x, y, y * n + x, 1, 0); } return Float32Array.from(X, (x, i) => Math.min(99, Math.hypot(x, Y[i]))); };
  const inn = reach(0), out = reach(1), soft = (A, r) => { let a = A, b = new Float32Array(N); for (let k = 0; k < 4; k++) { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let s = 0, c_ = 0; for (let d = -r; d <= r; d++) { const u = k & 1 ? x : x + d, v = k & 1 ? y + d : y; if (u >= 0 && v >= 0 && u < n && v < n) { s += a[v * n + u]; c_++; } } b[y * n + x] = s / c_; } a = b; b = new Float32Array(N); } return a; };
  const sd = soft(Float32Array.from(inn, (v, i) => Math.max(-8, Math.min(8, M[i] ? v - .5 : .5 - out[i]))), 1);
  // the way to the lake, along the water
  const go = new Float32Array(N).fill(-1); let now = []; for (let i = 0; i < N; i++) if (M[i] && inn[i] > 12) { go[i] = 0; now.push(i); } for (let k = 1; now.length; k++) { const next = []; for (const i of now) for (const d of [1, -1, n, -n, n + 1, n - 1, 1 - n, -1 - n]) { const j = i + d; if (j >= 0 && j < N && M[j] && go[j] < 0) { go[j] = go[i] + (Math.abs(d) === 1 || Math.abs(d) === n ? 1 : 1.414); next.push(j); } } now = next; }
  const U = new Float32Array(N), V = new Float32Array(N), S = new Float32Array(N); for (let i = n; i < N - n; i++) if (M[i] && go[i] > 0) { let u = 0, v = 0; for (const [d, x, y] of [[1, 1, 0], [-1, -1, 0], [n, 0, 1], [-n, 0, -1], [n + 1, .7, .7], [n - 1, -.7, .7], [1 - n, .7, -.7], [-1 - n, -.7, -.7]]) if (go[i + d] >= 0) { const q = go[i] - go[i + d]; u += q * x; v += q * y; } U[i] = u; V[i] = v; S[i] = Math.min(1, Math.max(0, (go[i] - 20) / 22)); }
  const u = soft(U, 3), v = soft(V, 3), q = soft(S, 2), o = new Uint8Array(N * 4); for (let i = 0; i < N; i++) { const l = Math.hypot(u[i], v[i]) || 1; o[i * 4] = Math.max(0, Math.min(255, (sd[i] * (104 / n) / 4 + .5) * 255)); o[i * 4 + 1] = (u[i] / l * .5 + .5) * 255; o[i * 4 + 2] = (v[i] / l * .5 + .5) * 255; o[i * 4 + 3] = Math.min(1, q[i] * 1.8) * 255; }
  MODEL.river = gl.createTexture(); gl.activeTexture(gl.TEXTURE24); gl.bindTexture(gl.TEXTURE_2D, MODEL.river); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, o);
  for (const [k, w] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, w);
  // spots along the water, to know whether any of it is in the picture
  MODEL.wet = []; for (let y = 8; y < n; y += 16) for (let x = 8; x < n; x += 16) { let has = 0; for (let j = -8; j < 8 && !has; j += 2) for (let i = -8; i < 8; i += 2) if (M[(y + j) * n + x + i]) { has = 1; break; } if (has) MODEL.wet.push([(x / n - .5) * 104, (y / n - .5) * 104]); }
}
// what should be at hand, the nearest first; true once everything close by has come
function near() {
  const L = MODEL.list;
  const t0 = performance.now(); do MODEL.ready.shift()?.(); while (!window.shoot.up && MODEL.ready.length && performance.now() - t0 < 5);
  if (!L || !MODEL.stand) { begin(); return false; }
  let all = bringFolk(); all = bringTrain() && all && !!MODEL.whole; all = bringFine() && all; const far = (x, y) => Math.hypot(x - C.x, y - C.y);
  const want = [];
  for (const q of L.parts) { const d = far(q[1], q[2]); want.push([d, MODEL.parts, q[0], () => bytes(q[0]), (r) => solidOf(r, q[3], q[4])]); }
  for (const q of L.ground) { const x = -52 + (+q[0] + .5) * 13, y = -52 + (+q[1] + .5) * 13, d = Math.max(Math.abs(x - C.x), Math.abs(y - C.y)); if (d < 15) want.push([d - 6.5, MODEL.soil, q, () => pic(`g${q}.webp`), (im) => ({ t: pictureOf(im, 13, true), f: 0 })]); }
  if (L.flora) { if (!MODEL.leaves) { all = false; job(MODEL.trees, 'leaves', () => pic('leaves.webp'), (im) => (MODEL.leaves = pictureOf(im, 22, true))); } for (const k in L.flora) L.flora[k].forEach((q, l) => { if (!MODEL.trees.get(`${k}0_${l}`)) all = false; want.push([l === 2 ? 1 : l === 1 ? 2 : 9, MODEL.trees, `${k}0_${l}`, () => bytes(q[0]), (r) => { const t = floraOf(r, q[1], q[2]); MODEL.trees.set(`${k}1_${l}`, t[1]); MODEL.trees.set(`${k}2_${l}`, t[2]); return t[0]; }]); }); }
  for (const k in L.trees) if (!L.flora?.[k.slice(0, -1)]) L.trees[k].forEach((q, l) => want.push([l === 2 ? 1 : l === 1 ? 2 : 9, MODEL.trees, `${k}_${l}`, () => bytes(q[0]), (r) => solidOf(r, q[1], q[2], true)]));
  for (const k in L.homes) { const h = L.homes[k]; want.push([far(h[1], h[2]), MODEL.parts, h[0], () => bytes(h[0]), (r) => solidOf(r, h[3], h[4])]); }
  for (const k in L.cars) want.push([5, MODEL.cars, k, () => bytes(L.cars[k][0]), (r) => solidOf(r, L.cars[k][1], L.cars[k][2])]);
  want.sort((a, b) => a[0] - b[0]);
  let left = 0; for (const [d, m, key, get, make] of want) if (!m.get(key)) { left++; if (d < 16) all = false; if (MODEL.busy < 6) job(m, key, get, make); }
  near.part = 1 - left / want.length; near.whole = !left && all;
  // ground seen closely is let go again once you are far from it
  if (MODEL.soil.size > 10) for (const [q, v] of MODEL.soil) if (v && Math.max(Math.abs(-45.5 + +q[0] * 13 - C.x), Math.abs(-45.5 + +q[1] * 13 - C.y)) > 28) { gl.deleteTexture(v.t); MODEL.soil.delete(q); }
  return all;
}
// ---------------------------------------------------------------- fine houses: every log, hinge and loaf; fetched when you are within sight of them
const HOMES_ = { J: null, m: new Map(), skin: new Map(), real: new Map(), turn: new Map() }, SIGHT = 34;
const skinsOf = (im, big) => Object.assign(im.map((i, n) => pictureOf(big ? i : halved(i), 18 + n, true)), { big });
function halved(im) { const c = new OffscreenCanvas(im.width / 2, im.height / 2), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height); im.close(); return c; }
const pictures = (k) => Promise.all(['day', 'night'].map(async (q) => createImageBitmap(new Blob([await part(HOMES_.J[k][q] || `${k}.${q}.webp`, 'fine/')], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })));
function bringFine() {
  const J = HOMES_.J; if (!J) { if (!HOMES_.ask) { HOMES_.ask = 1; fetch(artOf('fine/index.json')).then((r) => r.json()).then((j) => { HOMES_.J = j; }).catch(() => { HOMES_.J = {}; }); } return false; }
  let all = true; if (!Object.keys(J).length) return true;
  // a house built twice (like: the other one) shares its model and its pictures, turned to where it stands
  for (const k in J) { const h = J[k]; h.d = Math.hypot(h.at[0] - C.x, h.at[1] - C.y); if (!h.like) h.near = h.d; }
  for (const k in J) if (J[k].like) { const s = J[J[k].like]; s.near = Math.min(s.near, J[k].d); }
  for (const k in J) {
    const h = J[k], d = h.near; if (h.like) continue;
    if (d < SIGHT) { if (!HOMES_.m.get(k)) { all = false; job(HOMES_.m, k, async () => open_(await part(h.f || `${k}.bin`, 'fine/')), (raw) => ({ body: homeOf(raw, 0, ...h.body), glass: homeOf(raw, h.body[0] * 18 + h.body[1] * 4, ...h.glass), far: h.far && homeOf(raw, (h.body[0] + h.glass[0]) * 18 + (h.body[1] + h.glass[1]) * 4, ...h.far) })); } 
      // the full picture only for a house you stand before; one a quarter the size serves until then, and a phone's memory with it
      const s = HOMES_.skin.get(k), big = d < (s?.big ? 19 : 14);
      if (!s) { all = false; job(HOMES_.skin, k, () => pictures(k), (im) => skinsOf(im, big)); }
      else if (s.big !== big) { if (big) all = false; if (!HOMES_.turn.has(k)) job(HOMES_.turn, k, () => pictures(k), (im) => { HOMES_.skin.get(k)?.forEach((t) => gl.deleteTexture(t)); HOMES_.skin.set(k, skinsOf(im, big)); setTimeout(() => HOMES_.turn.delete(k)); return 1; }); } }
    else if (d > SIGHT + 12 && HOMES_.skin.get(k)) { HOMES_.skin.get(k).forEach((t) => gl.deleteTexture(t)); HOMES_.skin.delete(k); }
  }
  if (!HOMES_.real.get(1)) { all = false; job(HOMES_.real, 1, async () => createImageBitmap(await (await fetch(artOf('fine/skin.jpg'))).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), (im) => {
    const t = gl.createTexture(), n = im.width, l = im.height / n; gl.activeTexture(gl.TEXTURE21); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 10, gl.RGBA8, n, n, l); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    const c = new OffscreenCanvas(n, n), x = c.getContext('2d', { willReadFrequently: true }); for (let i = 0; i < l; i++) { x.drawImage(im, 0, -i * n); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, n, n, 1, gl.RGBA, gl.UNSIGNED_BYTE, x.getImageData(0, 0, n, n)); } im.close();
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const a = gl.getExtension('EXT_texture_filter_anisotropic'); if (a) gl.texParameterf(gl.TEXTURE_2D_ARRAY, a.TEXTURE_MAX_ANISOTROPY_EXT, 4); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); return t;
  }); }
  return all;
}
function homeOf(raw, at, nv, ni) {
  const b = new Uint8Array(raw, at), v = new ArrayBuffer(nv * 20), s = new Int16Array(v), c = new Int8Array(v), x = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  const wide = (o, k) => { let a = 0; for (let i = 0; i < nv; i++) s[i * 10 + k] = a = (a + (b[o + i] | b[o + nv + i] << 8)) << 16 >> 16; }, thin = (o, k) => { let a = 0; for (let i = 0; i < nv; i++) c[i * 20 + k] = a = (a + b[o + i]) << 24 >> 24; };
  for (let k = 0; k < 3; k++) wide(nv * 2 * k, k); thin(nv * 6, 6); for (let k = 0; k < 3; k++) thin(nv * (7 + k), 8 + k); for (let k = 0; k < 4; k++) wide(nv * (10 + 2 * k), 6 + k);
  const o = nv * 18; let a = 0; for (let i = 0; i < ni; i++) x[i] = a = (a + (b[o + i] | b[o + ni + i] << 8 | b[o + 2 * ni + i] << 16 | b[o + 3 * ni + i] << 24)) | 0;
  const q = gl.createVertexArray(); gl.bindVertexArray(q); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
  for (let i = 0; i < 5; i++) gl.enableVertexAttribArray(i); gl.vertexAttribPointer(0, 3, gl.SHORT, false, 20, 0); gl.vertexAttribIPointer(1, 1, gl.UNSIGNED_BYTE, 20, 6); gl.vertexAttribPointer(2, 3, gl.BYTE, false, 20, 8); gl.vertexAttribPointer(3, 2, gl.UNSIGNED_SHORT, true, 20, 12); gl.vertexAttribPointer(4, 2, gl.SHORT, false, 20, 16);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, x, gl.STATIC_DRAW); gl.bindVertexArray(null);
  return { o: q, ni, type: nv > 65535 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT };
}
// the door that stands in this part of the village, if it is open; a fine house has a slimmer leaf than the plain one
function doorFor(p, x, y, r, slim) {
  let d = null, b = r; for (const q of A.DOORS) { const l = Math.hypot(q.h.x - x, q.h.y - y); if (q.open > .004 && l < b) { b = l; d = q; } }
  if (!d) { gl.uniform3f(p.un('dS'), 1, 0, 0); return null; }
  const b_ = slim && d === A.DOORS[0], w = b_ ? .604 : d.w, z0 = b_ ? .157 : d.z0, z1 = b_ ? 1.382 : d.z1, h = A.atDoor(d, -w / 2, 0);
  gl.uniform4f(p.un('dP'), h.x, h.y, Math.cos(d.h.r), Math.sin(d.h.r)); gl.uniform4f(p.un('dR'), w * d.s, z0 * d.s, z1 * d.s, (slim ? .085 : -.042) * d.s); gl.uniform3f(p.un('dS'), Math.cos(d.a), Math.sin(d.a), 1);
  return d;
}
// a glimpse of a hallway behind a door nobody has furnished yet: warm boards, darker toward the back
function hallOf(d) {
  if (d.hall) return d.hall;
  const w = d.w * d.s, o = A.atDoor(d, -d.w / 2, 0), c = Math.cos(d.h.r), s = Math.sin(d.h.r), v = [], x = [], z0 = d.z0 * d.s, z1 = d.z1 * d.s + .12, D = 1.5, L = -.55, R = w + .55;
  const face = (P, k) => { const b = v.length; for (const [a, e, z] of P) { const f = 1 - .62 * e / D, t = k * f; v.push([o.x + a * c - e * s - d.h.x, o.y + a * s + e * c - d.h.y, z, 118 * t, 78 * t, 50 * t, 236 * t, 150 * t, 74 * t]); } x.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  face([[L, 0, z0], [R, 0, z0], [R, D, z0], [L, D, z0]], .95); face([[L, 0, z1], [R, 0, z1], [R, D, z1], [L, D, z1]], .5); face([[L, 0, z0], [L, D, z0], [L, D, z1], [L, 0, z1]], .78); face([[R, 0, z0], [R, D, z0], [R, D, z1], [R, 0, z1]], .9); face([[L, D, z0], [R, D, z0], [R, D, z1], [L, D, z1]], 1.25);
  // a coat rail, and a picture on the far wall
  face([[w * .1, D - .02, z0 + .78], [w * .9, D - .02, z0 + .78], [w * .9, D - .02, z0 + .84], [w * .1, D - .02, z0 + .84]], .7); face([[w * .22, D - .04, z0 + .30], [w * .44, D - .04, z0 + .30], [w * .40, D - .04, z0 + .78], [w * .27, D - .04, z0 + .78]], .95); face([[w * .56, D - .04, z0 + .42], [w * .74, D - .04, z0 + .42], [w * .71, D - .04, z0 + .78], [w * .60, D - .04, z0 + .78]], 1.7);
  const b = new ArrayBuffer(v.length * 16), i = new Int16Array(b), u = new Uint8Array(b); v.forEach((q, n) => { for (let k = 0; k < 3; k++) i[n * 8 + k] = q[k] * 1024; for (let k = 0; k < 3; k++) { u[n * 16 + 8 + k] = Math.min(255, q[3 + k]); u[n * 16 + 12 + k] = Math.min(255, q[6 + k]); } u[n * 16 + 11] = 1; });
  const a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, b, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.SHORT, false, 16, 0); for (const k of [1, 2]) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 4, gl.UNSIGNED_BYTE, true, 16, 4 + k * 4); }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(x), gl.STATIC_DRAW); gl.bindVertexArray(null);
  return d.hall = { o: a, ni: x.length };
}
const isFine = (k, s = HOMES_.J?.[k]?.like || k) => !window.shoot.plain && HOMES_.m.get(s) && HOMES_.skin.get(s) && HOMES_.real.get(1) && HOMES_.J[k].d < SIGHT + 10 && !(k === 'bakery' && within());
function drawFine(set, clip, glass) {
  let p = null;
  for (const k in HOMES_.J || {}) {
    const h = HOMES_.J[k]; if (!isFine(k) || !clip(U(h.at[0], h.at[1]), away(h.at[0], h.at[1]), 2, k === 'station' ? 6.6 : 4.6)) continue;
    if (!p) { p = set(P.fine); gl.uniform1f(p.un('glass'), glass ? 1 : 0); }
    if (!glass) HOMES_.skin.get(h.like || k).forEach((t, i) => { gl.activeTexture(gl.TEXTURE18 + i); gl.bindTexture(gl.TEXTURE_2D, t); });
    const q = HOMES_.m.get(h.like || k), m = glass ? q.glass : q.far && h.d * C.fov / 46 > (HOMES_.still ? 24 : 15) ? q.far : q.body; gl.uniform3f(p.un('org'), ...h.at); const a_ = k === 'wheel' ? A.time * .458 : 0; gl.uniform2f(p.un('roll'), Math.cos(a_), Math.sin(a_)); gl.uniform3f(p.un('face_'), ...(h.face || [1, 0, 1])); doorFor(p, h.at[0], h.at[1], k === 'wheel' ? 0 : 1, true); gl.bindVertexArray(m.o); gl.drawElements(gl.TRIANGLES, m.ni, m.type, 0);
  }
}
// ---------------------------------------------------------------- the train: engine, carriages, wheels and rods
const TRAIN = { J: null, m: new Map(), skin: new Map(), old: {} };
function bringTrain() {
  const J = TRAIN.J, t = A.train; if (!J) { if (!TRAIN.ask) { TRAIN.ask = 1; fetch(artOf('train/train.json')).then((r) => r.json()).then((j) => { TRAIN.J = j; }).catch(() => {}); } return true; }
  let all = true; const zoom = C.wantFov < 35 ? 1.8 : 1;
  const model = (k) => job(TRAIN.m, k, async () => open_(await part(J.models[k].f || `${k}.bin`, 'train/')), (raw) => { let at = 0; const out = {}; for (const [name, nv, ni] of J.models[k].p || J.models[k]) { out[name] = carOf(raw, at, nv, ni); at += nv * 13 + ni * 4; } return out; });
  // a carriage far away makes do with a quarter of its picture, and gives the rest back
  const skin = (k, large = true) => job(TRAIN.skin, k, () => Promise.all(['day', 'night', 'shine'].map(async (q) => createImageBitmap(await (await fetch(artOf(`train/${k}.${q}.webp`))).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...(J.cars[k] && (!large || q === 'shine') && { resizeWidth: q === 'shine' && !large ? 512 : 1024, resizeHeight: q === 'shine' && !large ? 512 : 1024, resizeQuality: 'high' }) }))), (im) => Object.assign(im.map((i, n) => pictureOf(i, 18 + n, true)), { large }));
  for (const [k, c] of Object.entries(J.cars)) if (J.models[k]) { const d = t.state === 'away' ? 50 : Math.min(59, Math.hypot(t.x + c.at - C.x, T - C.y) / zoom); c.d = d; { for (const q of [`${k}.far`, k]) if (!TRAIN.m.get(q)) { model(q); all = false; } const h = TRAIN.skin.get(k); if (!h) { skin(k, d < 15); all = false; } else if (TRAIN.old[k]) { TRAIN.old[k].forEach((t) => gl.deleteTexture(t)); delete TRAIN.old[k]; } else if (h.large ? d > 21 : d < 15) { TRAIN.old[k] = h; TRAIN.skin.delete(k); skin(k, !h.large); if (d < 15) all = false; } } }
  for (const k of ['driver', 'small', 'rod', 'mainrod', 'crosshead']) { if (!TRAIN.m.get(k)) { model(k); all = false; } if (!TRAIN.skin.get(k)) { skin(k); all = false; } }
  return all;
}
function carOf(raw, at, nv, ni) {
  const b = new Uint8Array(raw, at), v = new ArrayBuffer(nv * 16), s = new Int16Array(v), u = new Uint16Array(v), c = new Int8Array(v), x = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  for (let k = 0; k < 3; k++) { const o = k * nv * 2; let a = 0; for (let i = 0; i < nv; i++) s[i * 8 + k] = a = (a + (b[o + i] | b[o + nv + i] << 8)) << 16 >> 16; }
  for (let k = 0; k < 3; k++) { const o = nv * (6 + k); let a = 0; for (let i = 0; i < nv; i++) c[i * 16 + 8 + k] = a = (a + b[o + i]) << 24 >> 24; }
  for (let k = 0; k < 2; k++) { const o = nv * (9 + k * 2); let a = 0; for (let i = 0; i < nv; i++) u[i * 8 + 6 + k] = a = (a + (b[o + i] | b[o + nv + i] << 8)) & 65535; }
  const o = nv * 13; let a = 0; for (let i = 0; i < ni; i++) x[i] = a = (a + (b[o + i] | b[o + ni + i] << 8 | b[o + 2 * ni + i] << 16 | b[o + 3 * ni + i] << 24)) | 0;
  const q = gl.createVertexArray(); gl.bindVertexArray(q); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.SHORT, false, 16, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.BYTE, false, 16, 8); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.UNSIGNED_SHORT, true, 16, 12);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, x, gl.STATIC_DRAW); gl.bindVertexArray(null);
  return { o: q, ni, type: nv > 65535 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT };
}
function drawTrain(set, clip, glass) {
  const J = TRAIN.J, t = A.train; if (!J || t.state === 'away') return false;
  const p = set(P.train); gl.uniform1f(p.un('glass'), glass ? 1 : 0); let skin = null, any = false;
  const put = (k, name, part, x, y, z, a = 0, turn = 1, mirror = 1) => {
    const m = TRAIN.m.get(name)?.[part], s = TRAIN.skin.get(k) || TRAIN.old[k]; if (!m || !s) return false;
    if (skin !== s && !glass) { skin = s; s.forEach((q, i) => { gl.activeTexture(gl.TEXTURE18 + i); gl.bindTexture(gl.TEXTURE_2D, q); }); }
    gl.uniform3f(p.un('org'), x, y, z); gl.uniform4f(p.un('spin'), Math.cos(a), Math.sin(a), turn, mirror); gl.bindVertexArray(m.o); gl.drawElements(gl.TRIANGLES, m.ni, m.type, 0); return true;
  };
  for (const [k, c] of Object.entries(J.cars)) {
    const x = t.x + c.at; if (!J.models[k] || x < TX - 4 || !clip(U(x, T), away(x, T), 1.2, 3.8)) continue;
    const near_ = c.d < 15 && TRAIN.m.get(k), name = near_ ? k : `${k}.far`;
    if (glass) { put(k, name, 'glass', x, T, 0); continue; }
    any = put(k, name, 'body', x, T, 0) || any; put(k, name, 'inside', x, T, 0);
    const a = -t.turn / .33, far = near_ ? '' : '.far';
    for (const w of c.wheels) { const side = w.y > 0, f = (w.model === 'driver' ? a : -t.turn / w.r) + (side ? -Math.PI / 2 : 0); put(w.model, w.model + far, 'body', x + w.x, T + w.y, w.z, f, side ? -1 : 1); }
    if (c.rods) for (const q of [1, -1]) {
      const b = q > 0 ? a : a + Math.PI / 2, px = .16 + .158 * Math.cos(b), pz = .53 + .158 * Math.sin(b);
      put('rod', `rod${far}`, 'body', x + px, T - q * .52, pz, 0, 1, q); put('mainrod', `mainrod${far}`, 'body', x + px, T - q * .572, pz, Math.asin((.56 - pz) / .98), 1, q); put('crosshead', `crosshead${far}`, 'body', x + px + Math.sqrt(.98 ** 2 - (pz - .56) ** 2), T - q * .625, .56, 0, 1, q);
    }
  }
  return any;
}
// stand where no branch hangs before your face
const within = () => !me.ride && A.inHouse(me.x, me.y);   // in the bakery, with its people and its lamps
function footing() {
  let x = me.x, y = me.y;
  for (const t of MODEL.stand || []) { const d = Math.hypot(t.x - x, t.y - y), r = { pA: 1.15, pB: 1.0, bush: .75 }[t.k] * t.s || 0; if (r && d < r && d > .01) { x = t.x + (x - t.x) / d * r; y = t.y + (y - t.y) / d * r; } }
  return [x, y];
}

// ---------------------------------------------------------------- cards: everything that stands upright
let n = 0;
const ORDER = [0, 1, 2, 0, 2, 3];
function quad(c, k, al, bias, layer, u, v, du = 0, dv = 0) {
  if (n > data.length - QN * 6) return;
  for (const i of ORDER) { const q = c[i]; data.set([q[0], q[1], q[2], q[3], q[4], k, al, bias, layer, u, v, q[3] + du, q[4] + dv], n); n += QN; }
}
// a picture painted from above is stood up to face you, and given back the height that the slant took
function card(d, size, u, g, z, k, { s = 1, al = 1, layer = 0, bias = 1, flat = 0 } = {}) {
  const [a, b, w, h, du, dv, p] = d, [SW, SH] = size, cy = flat ? 1 : Math.cos(C.yaw), sy = flat ? 0 : -Math.sin(C.yaw), x0 = du * s, x1 = (du + w / p) * s, t = z + dv * s / CP, e = z + (dv - h / p) * s / CP;
  const c = (x, y, uu, vv) => [u + x * cy, g + x * sy, y, uu / SW, vv / SH];
  quad([c(x0, t, a, b), c(x1, t, a + w, b), c(x1, e, a + w, b + h), c(x0, e, a, b + h)], k, al, bias, layer, u, g * SP + z * CP);
}
// the villagers, as they are drawn for the camera: nobody far away needs the large picture
const FOLK = new Map(), faces = [], POSE = { 8: 'idle', 9: 'work', 10: 'work2', 11: 'sit', 12: 'talk', 13: 'idle' }; for (let i = 0; i < 8; i++) POSE[i] = `walk${i}`;
// seen from close by, each view is a picture of its own, with patches for the moods of the face
const FINE = new Map();
function manner(p) {
  const t = A.time + p.id.length * 1.7 + p.id.charCodeAt(0), blink = t % 4.3 < .13 ? 'blink' : null, still = p.f === 8 || p.f === 12 || p.f === 13;
  if (p.smile > 0) { const s = A.time - p.since; return { pose: p.f === 11 ? 'sit' : !still ? null : s < .45 ? 'idle' : p.waves ? 'talk' : 'sig', face: s < .6 ? 'surprised' : blink || (p.waves ? 'laugh' : 'smile') }; }
  return { pose: p.f === 11 ? 'sit' : still ? POSE[p.f] : null, face: blink || (p.f === 12 && t % 3 < 1.2 ? 'smile' : null) };
}
function fineOf(p, q, pose, turn) {
  const d = Math.hypot(p.x - C.x, p.y - C.y) * C.fov / 52;
  if (!pose || d > 5.5 || !q.fine) return null;
  const at = (a) => ((a % 8) + 8) % 8, half = at(Math.round(turn * 2) / 2); let k = half > 4.9 && half < 7.1 ? half : at(Math.round(turn));
  if (p.fineK !== undefined && Math.abs(at(turn - p.fineK + 4) - 4) < .34 && (p.fineK === k || p.fineK > 4.9 && p.fineK < 7.1)) k = p.fineK; p.fineK = k;
  const want = (o) => {
    const v = q.fine[`${k}_${o}`]; if (!v) return null;
    const key = v.file; let f = FINE.get(key);
    if (!f) { if (MODEL.busy > 5) return null; FINE.set(key, f = { v, t: null }); MODEL.busy++; part(key, 'folk/').then((b) => createImageBitmap(new Blob([b], { type: 'image/webp' }), { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' })).then((im) => MODEL.ready.push(() => { f.t = pictureOf(im, 11, true); gl.bindTexture(gl.TEXTURE_2D, null); })).catch((e) => { console.error(e); setTimeout(() => FINE.delete(key), 4000); }).finally(() => { MODEL.busy--; }); }
    f.used = performance.now(); return f.t ? f : null;
  };
  if (FINE.size > 5) { const old = [...FINE].filter(([, f]) => f.t).sort((a, b) => a[1].used - b[1].used)[0]; if (old && performance.now() - old[1].used > 1500) { gl.deleteTexture(old[1].t); FINE.delete(old[0]); } }
  const f = want(pose); if (pose === 'idle' && d < 4) want('sig');            // at hand before they notice you
  return f || (pose === 'sig' ? want('idle') : null);
}
function stood(d, [SW, SH], u, g, z, k, b, bias = 1) {
  const [a, c, w, h, left, top, p] = d, cy = Math.cos(b), sy = -Math.sin(b), x0 = left, x1 = left + w / p, t = z + top, e = z + top - h / p, q = (x, y, uu, vv) => [u + x * cy, g + x * sy, y, uu / SW, vv / SH];
  quad([q(x0, t, a, c), q(x1, t, a + w, c), q(x1, e, a + w, c + h), q(x0, e, a, c + h)], k, 1, bias, 0, u, g * SP + z * CP);
}
// the name on the board by the crossing, painted on both of its sides
let boardT = null;
function board() {
  const P = A.psi, c = Math.cos(.25), e = Math.sin(.25), x0 = 3.9 * Math.cos(P) - 1.9 * Math.sin(P), y0 = 3.9 * Math.sin(P) + 1.9 * Math.cos(P);
  if (Math.hypot(x0 - C.x, y0 - C.y) > 30) return;
  if (!boardT) {
    const v = document.createElement('canvas'), k = v.getContext('2d'); v.width = 1380; v.height = 300;
    k.textAlign = 'center'; k.textBaseline = 'middle'; k.font = '700 196px Georgia, "Times New Roman", serif'; k.fillStyle = '#4a2f22'; k.fillText('Lantern Halt', 690, 156, 1130);
    for (const x of [62, 1318]) { k.beginPath(); k.moveTo(x, 118); k.lineTo(x + 26, 152); k.lineTo(x, 186); k.lineTo(x - 26, 152); k.fill(); }
    const px = k.getImageData(0, 0, v.width, v.height); for (let i = 0; i < px.data.length; i += 4) for (let j = 0; j < 3; j++) px.data[i + j] = px.data[i + j] * px.data[i + 3] / 255;
    boardT = pictureOf(Object.assign(px, { close() {} }), 11, true);
  }
  const from = n;
  { // only the side you see
    const s = (C.x - x0) * e - (C.y - y0) * c > 0 ? 1 : -1;
    const q = (l, z, uu, vv) => { const x = x0 + l * s * c + .083 * s * e, y = y0 + l * s * e - .083 * s * c; return [U(x, y), away(x, y), z, uu, vv]; };
    quad([q(-.69, 1.13, 0, 0), q(.69, 1.13, 1, 0), q(.69, .83, 1, 1), q(-.69, .83, 0, 1)], 8, 1, .5, 0, U(x0, y0), away(x0, y0) * SP + CP);
  }
  faces.push([boardT, from, n]);
}
function bringFolk() {
  const by = A.folk.map((p) => [p.hidden ? 99 : Math.hypot(p.x - C.x, p.y - C.y) / (C.wantFov < 35 ? 2 : 1), p]).sort((a, b) => a[0] - b[0]);
  let all = true;
  by.forEach(([d, p], i) => {
    let q = FOLK.get(p.id); if (!q) FOLK.set(p.id, q = {});
    const get = (key, scale) => {
      if (q[key] || q['b' + key]) return; q['b' + key] = 1;
      if (!q.asked) { q.asked = 1; fetch(artOf(`folk/${p.id}-fine.json`)).then((r) => r.json()).then((j) => { q.fine = j.views; }).catch(() => {}); }
      (async () => {
        q.J ??= await (await fetch(artOf(`folk/${p.id}.json`))).json(); q.B ??= await (await fetch(artOf(`folk/${p.id}.webp`))).blob();
        const o = { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' }; if (scale < 1) Object.assign(o, { resizeWidth: q.J.size[0] * scale, resizeHeight: q.J.size[1] * scale, resizeQuality: 'high' });
        const im = await createImageBitmap(q.B, o); MODEL.ready.push(() => { q[key] = pictureOf(im, 11, true); q['b' + key] = 0; gl.bindTexture(gl.TEXTURE_2D, null); });
      })().catch((e) => { console.error(e); setTimeout(() => { q['b' + key] = 0; }, 4000); });
    };
    get('small', .45);
    if (d < 7 && i < 1) { get('large', 1); if (!q.large) all = false; } else if (q.large && d > 9) { gl.deleteTexture(q.large); q.large = null; }
    if (d < 20 && !q.small) all = false;
  });
  return all;
}
const disc = (u, g, z, r, k, al, bias = 0) => { const cy = Math.cos(C.yaw) * r, sy = -Math.sin(C.yaw) * r; quad([[u - cy, g - sy, z + r, -1, 1], [u + cy, g + sy, z + r, 1, 1], [u + cy, g + sy, z - r, 1, -1], [u - cy, g - sy, z - r, -1, -1]], k, al, bias, 0, u, g * SP + z * CP); };
const shade = (u, g, z, r, al) => quad([[u - r * .8, g + r * .6, z + .03, -1, 1], [u + r * 1.5, g + r * .6, z + .03, 1, 1], [u + r * 1.5, g - r * .6, z + .03, 1, -1], [u - r * .8, g - r * .6, z + .03, -1, -1]], 20, al, .6, 0, u, g * SP);
const way16 = (a) => { const q = (a - A.psi + C.yaw) / (Math.PI / 8); return ((Math.round(q) % 16) + 16) % 16; };
const herd = [];
// a fir or bush that stands between you and the neighbor you raised the camera to is held aside until you lower it
const parted = (q) => {
  if (q.k[0] !== 'p' && q.k !== 'bush') return false;
  const [u, g, z, u0, g0, z0] = C.framed, du = u - u0, dg = g - g0, t = ((q.u - u0) * du + (q.g - g0) * dg) / (du * du + dg * dg);
  if (t < -.1 || t > .97) return false;
  const off = Math.hypot(u0 + du * t - q.u, g0 + dg * t - q.g), h = (mix(z0, z, t) - q.z) / q.s;
  return off < q.s * (q.k === 'bush' ? (h < 1.2 ? .75 : 0) : 1.75 - .26 * h);
};
function gather() {
  const nt = A.dusk * A.dusk * (3 - 2 * A.dusk), th = (k, x, y, z, o = {}) => DATA.things[k] && card(DATA.things[k], DATA.thingsSize, U(x, y), away(x, y), z, 1, o);
  // shadows first
  n = 0;
  const shown = (p) => !p.hidden && p.al > .25 && (!A.inHouse(p.x, p.y) || within() || A.DOORS[0].open > .05);
  for (const p of A.folk) if (shown(p)) shade(U(p.x, p.y), away(p.x, p.y), p.z, .34, 1);
  for (const c of A.cows) shade(U(c.x, c.y) + .2, away(c.x, c.y), 0, 1.0, 1);
  for (const c of A.sheep) shade(U(c.x, c.y), away(c.x, c.y), 0, .55, 1);
  for (const c of A.hens) shade(U(c.x, c.y), away(c.x, c.y), 0, .2, 1);
  const n0 = n;
  faces.length = 0;
  for (const p of A.folk) if (shown(p)) {
    const u = U(p.x, p.y), g = away(p.x, p.y), q = FOLK.get(p.id), b = Math.atan2(u - C.u, g - C.g), from = n;
    if (!q?.small && !q?.large) { const k = way16(p.a), d = DATA.people[p.id][`${p.f === 11 ? k & ~1 : k}_${p.f}`]; if (d) card(d, DATA.peopleSize, u, g, p.z, 7, { layer: A.PEOPLE.indexOf(p.id) }); continue; }
    // drawn at eye level, in eight directions, turned by where you see them from
    const turn = (p.a - A.psi + b) / (Math.PI / 4); let k = ((Math.round(turn) % 8) + 8) % 8;
    if (p.seenK !== undefined && Math.abs(((turn - p.seenK) % 8 + 12) % 8 - 4) < .62) k = p.seenK; p.seenK = k;
    const m = manner(p), f = fineOf(p, q, m.pose, turn);
    if (f) { stood(f.v.body, f.v.size, u, g, p.z, 8, b); faces.push([f.t, from, n]); if (f.v.moods[m.face]) { const at = n; stood(f.v.moods[m.face], f.v.size, u, g, p.z, 8, b, 1.25); faces.push([f.t, at, n]); } continue; }
    stood(q.J.frames[`${k}_${m.pose === 'sig' ? 'idle' : POSE[p.f]}`] || q.J.frames[`${k}_idle`], q.J.size, u, g, p.z, 8, b); faces.push([q.large || q.small, from, n]);
  }
  board();
  const nf = n;
  // cows, sheep, hens and ducks are models too: they breathe, look up, peck and turn
  herd.length = 0;
  A.cows.forEach((c, i) => herd.push([c.joy > 0 ? 'cow2' : Math.sin(c.t * .31 + i * 2) > .2 ? 'cow1' : 'cow0', c.x, c.y, 0, A.psi + [-.25, .5][i], 1 + .006 * Math.sin(c.t * 1.7)]));
  A.sheep.forEach((c, i) => herd.push([`sheep${c.f > .5 ? 1 : 0}`, c.x, c.y, 0, A.psi + [.1, -.7, .9][i], 1 + .008 * Math.sin(c.t * 2.1)]));
  A.hens.forEach((c, i) => herd.push([`hen${i % 2}${c.to ? 0 : +(Math.sin(c.t * 5) > .2)}`, c.x, c.y, 0, c.a, 1]));
  for (const [j, [u, g, r]] of [[7.6, -27.2, 1.5], [23.2, -26.2, 1.2]].entries()) for (const [s, l] of [[1, 0], [.62, -.9], [.62, -1.5], [.62, -2.1]]) {
    const q0 = A.seenAt(u, g), q = A.time * (.17 + j * .03) + l * .78 / r;
    herd.push(['duck', q0.x + Math.cos(q) * r * 1.2, q0.y + Math.sin(q) * r, -.16 - .05 * (1 - s), Math.atan2(Math.cos(q) * r, -Math.sin(q) * r * 1.2), s * 1.25]);
  }
  const t = A.train;
  const n1 = n;
  // light and smoke last, the farthest first
  const late = [];
  for (const q of A.bits) if (q.t > 0 && q.k !== 10) { const s = q.k === 3 && Math.abs(q.y - T) < .02 ? .5 : 0; late.push([U(q.x + s, q.y), away(q.x + s, q.y), q, s * .35]); }   // the finer engine has its chimney further on
  late.sort((a, b) => Math.hypot(b[0] - C.u, b[1] - C.g) - Math.hypot(a[0] - C.u, a[1] - C.g));
  for (const [u, g, q, up] of late) { const k = q.t / q.l; if (q.k === 3) card(DATA.things.puff, DATA.thingsSize, u, g, q.z + up, 23, { s: q.s * (.45 + k * 1.25), al: .62 * Math.min(1, k * 6) * (1 - k) * (1 - .35 * nt) }); else disc(u, g, q.z, q.s * Math.min(1, k * 6), 22, Math.min(1, (1 - k) * 2.5), 1); }
  if (nt > .02) for (const f of A.flies) { const q = Math.max(0, Math.sin(A.time * 1.3 + f.p * 3)) * nt; if (q > .02) { const x = f.x + Math.sin(A.time * .31 + f.p) * 1.1, y = f.y + Math.cos(A.time * .27 + f.q) * 1.1; disc(U(x, y), away(x, y), .5 + .35 * Math.sin(A.time * .6 + f.q), .09, 21, q * 1.3); } }
  const fu = U(...A.fire), fg = away(...A.fire); disc(fu, fg, .4, 1.5, 21, .14 + .45 * nt, 2);
  const an = A.folk[1]; if (shown(an) && nt > .1) disc(U(an.x, an.y) + .2, away(an.x, an.y), .5, .7, 21, .6 * nt, 1);
  if (t.x > TX && t.state !== 'away' && nt > .1) disc(U(t.x + 2.15, T), away(t.x + 2.15, T), 2.05, .8, 21, .9 * nt, 1);
  return [n0, n1, n, nf];
}

// ---------------------------------------------------------------- one picture of the relief
const day3 = [.60, .79, .95], dayTop = [.28, .56, .86], setLow = [1.0, .70, .50], setTop = [.45, .48, .74], nightLow = [.16, .22, .40], nightTop = [.05, .08, .20];
function render(s, lx, ly) {
  const d = A.dusk, nt = d * d * (3 - 2 * d), low = clamp(1.6 * (1 - A.light[2]) * (1 - d) * 3 + 4 * d * (1 - d), 0, 1), tone = (a, b, c) => a.map((v, i) => mix(mix(v, b[i], low), c[i], nt));
  const haze = tone(day3, setLow, nightLow), top = tone(dayTop, setTop, nightTop), [n0, n1, n2, nf] = gather();
  const el = .63 - .60 * clamp(d * 2.2, 0, 1), sunny = [-.9898 * Math.cos(el), .1426 * Math.cos(el), Math.sin(el)];
  const set = (p) => { gl.useProgram(p.g); gl.uniform3f(p.un('eye'), C.u, C.g, C.z); gl.uniformMatrix3fv(p.un('turn'), false, view); gl.uniform4f(p.un('lens'), lx, ly, ...(view.jog || [0, 0])); gl.uniform1f(p.un('dusk'), d); gl.uniform1f(p.un('time'), A.time % 3600); gl.uniform3fv(p.un('day'), A.light); gl.uniform3fv(p.un('haze'), haze); gl.uniform3fv(p.un('top'), top); gl.uniform3fv(p.un('sunny'), sunny); return p; };
  gl.bindFramebuffer(gl.FRAMEBUFFER, s.many); gl.viewport(0, 0, s.w, s.h);
  gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.colorMask(true, true, true, true); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  const turn = view, clip = (u, g, z, rad) => { const a = u - C.u, b = g - C.g, c = z - C.z, f = a * turn[6] + b * turn[7] + c * turn[8]; if (f < -rad) return false; const x = Math.abs(a * turn[0] + b * turn[1] + c * turn[2]), y = Math.abs(a * turn[3] + b * turn[4] + c * turn[5]); return x * lx < f + rad * Math.hypot(1, lx) && y * ly < f + rad * Math.hypot(1, ly); };
  let p = set(P.solid); gl.uniform1f(p.un('roam'), 0); gl.uniform2f(p.un('spin'), 1, 0); gl.uniform2f(p.un('yaw'), 1, 0);
  const L = MODEL.list, fine = (C.wantFov < 35 ? 2 : 1) * (s.still ? 2.6 : C.fine);
  if (L) for (const [f, x, y, , ni, big, mid, tall] of L.parts.map((q) => [...q, Math.hypot(q[1] - C.x, q[2] - C.y)]).sort((a, b) => a[8] - b[8])) {
    const q = MODEL.parts.get(f), d = Math.hypot(x - C.x, y - C.y); if (!q || !clip(U(x, y), away(x, y), tall / 2, 5.8 + tall / 2)) continue;
    gl.uniform3f(p.un('org'), x, y, 0); doorFor(p, x, y, 7.5); gl.bindVertexArray(q.o); gl.drawElements(gl.TRIANGLES, d < (s.still ? 24 : 13) * fine ? ni : d < (s.still ? 44 : 28) * fine ? mid : big, q.type, 0);
  }
  if (L) for (const k in L.homes) {
    const h = L.homes[k], q = MODEL.parts.get(h[0]), room = k === 'room', fine_ = isFine(room ? 'bakery' : k); if (!q || (fine_ && !(room && A.DOORS[0].open > .004)) || !clip(U(h[1], h[2]), away(h[1], h[2]), 2, k === 'station' ? 6.6 : 4.6)) continue;
    gl.uniform3f(p.un('org'), h[1], h[2], 0); doorFor(p, h[1], h[2], 2, fine_); gl.uniform1f(p.un('peep'), fine_ ? 1 : 0); gl.bindVertexArray(q.o); gl.drawElements(gl.TRIANGLES, q.ni, q.type, 0);
  }
  gl.uniform1f(p.un('peep'), 1);
  for (const d of A.DOORS.slice(1)) if (d.open > .004 && clip(U(d.h.x, d.h.y), away(d.h.x, d.h.y), 1, 3)) { doorFor(p, d.h.x, d.h.y, .1); gl.uniform3f(p.un('dS'), 1, 0, 0); const q = hallOf(d); gl.uniform3f(p.un('org'), d.h.x, d.h.y, 0); gl.bindVertexArray(q.o); gl.drawElements(gl.TRIANGLES, q.ni, gl.UNSIGNED_SHORT, 0); }
  gl.uniform1f(p.un('peep'), 0); gl.uniform3f(p.un('dS'), 1, 0, 0);
  for (const [k, x, y, z, a, k1] of herd) {
    const far = Math.hypot(x - C.x, y - C.y), q = far > 7 * fine && MODEL.cars.get(k + 's') || MODEL.cars.get(k); if (!q || !clip(U(x, y), away(x, y), .7, 1.6) || far > 55) continue;
    gl.uniform3f(p.un('org'), x, y, z); gl.uniform1f(p.un('roam'), 1); gl.uniform2f(p.un('yaw'), Math.cos(a) * k1, Math.sin(a) * k1); gl.bindVertexArray(q.o); gl.drawElements(gl.TRIANGLES, q.ni, q.type, 0);
  }
  const t = A.train;
  HOMES_.still = s.still; drawFine(set, clip, false); const fineTrain = drawTrain(set, clip, false); p = set(P.solid); gl.uniform1f(p.un('roam'), 0); gl.uniform2f(p.un('spin'), 1, 0); gl.uniform2f(p.un('yaw'), 1, 0);
  if (t.state !== 'away' && !fineTrain) {
    const put = (k, x, y, z, a = 0) => { const q = MODEL.cars.get(k); if (!q || x < TX - 9) return; gl.uniform3f(p.un('org'), x, y, z); gl.uniform2f(p.un('spin'), Math.cos(a), Math.sin(a)); gl.bindVertexArray(q.o); gl.drawElements(gl.TRIANGLES, q.ni, q.type, 0); };
    put('loco', t.x, T, .12); put('coach', t.x - 3.4, T, .12); put('wagon', t.x - 6.4, T, .12);
    for (const s of [-.5, .5]) { for (const o of [-.95, -.1, .7]) put('wheel', t.x + o, T + s, .53, t.turn / .33); for (const o of [1.32, -4.7, -4.1, -2.7, -2.1, -7.45, -6.85, -5.95, -5.35]) put('wheelS', t.x + o, T + s, .4, t.turn / .2); }
  }
  ink(s, ly);
  if (MODEL.stand && MODEL.whole) {
    p = set(P.tree); const heap = new Map(), STEP = [-9, (s.still ? 9.5 : 5.5) * fine, (s.still ? 28 : 15) * fine, 99];
    for (const q of MODEL.stand) { const d = Math.hypot(q.u - C.u, q.g - C.g); if (d > 62 || C.framed && parted(q) || (q.k[0] === 'p' ? d < 1.65 * q.s : q.k === 'bush' && d < .7 * q.s) || !clip(q.u, q.g, q.z + 1.8 * q.s, 2.6 * q.s)) continue; const base = `${q.k}${q.t}`; if (MODEL.list.flora?.[q.k]) { for (let l = 0; l < 3; l++) if (d > STEP[l] - 1.5 && d < STEP[l + 1] + .3 && MODEL.trees.get(`${base}_${l}`)) { const k = `${base}_${l}`; if (!heap.has(k)) heap.set(k, []); heap.get(k).push(q.x, q.y, q.z, q.s); } continue; } let l = d < (s.still ? 9.5 : 7.5) * fine ? 0 : d < (s.still ? 27 : 20) * fine ? 1 : 2; while (l < 3 && !MODEL.trees.get(`${base}_${l}`)) l++; if (l > 2) continue; const k = `${base}_${l}`; if (!heap.has(k)) heap.set(k, []); heap.get(k).push(q.x, q.y, q.z, q.s); }
    if (MODEL.leaves) { const f = set(P.flora); let on = 0; for (const [k, v] of heap) { const q = MODEL.trees.get(k); if (!q.fine) continue; if (!on) { on = 1; gl.disable(gl.CULL_FACE); } const l = +k.at(-1); gl.uniform4f(f.un('show'), STEP[l], STEP[l + 1], 0, 0); gl.uniform1f(f.un('pale'), k.startsWith('birch') ? 1 : 0); gl.bindVertexArray(q.o); gl.bindBuffer(gl.ARRAY_BUFFER, q.put); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.DYNAMIC_DRAW); gl.drawElementsInstanced(gl.TRIANGLES, q.ni, q.type, 0, v.length / 4); } p = set(P.tree); }
    for (const [k, v] of heap) { const q = MODEL.trees.get(k); if (q.fine) continue; gl.uniform1f(p.un('bark'), /^(r|bush)/.test(k) ? 0 : 1); gl.bindVertexArray(q.o); gl.bindBuffer(gl.ARRAY_BUFFER, q.put); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.DYNAMIC_DRAW); gl.drawElementsInstanced(gl.TRIANGLES, q.ni, q.type, 0, v.length / 4); }
    gl.activeTexture(gl.TEXTURE14); gl.bindTexture(gl.TEXTURE_2D, MODEL.whole); gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_2D, MODEL.land);
    p = set(P.grass); gl.uniform2f(p.un('mid'), C.x, C.y); gl.bindVertexArray(blade); for (const [row, S, ring] of s.still ? [[230, .034, 0], [340, .058, 0], [300, .15, 9.9], [330, .30, 22.5]] : [[ROW, .08, 0], [190, .25, 8]]) { gl.uniform1i(p.un('row'), row); gl.uniform1f(p.un('S'), S); gl.uniform1f(p.un('ring'), ring); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 5, row * row); }
    if (MODEL.wet?.some(([x, y]) => clip(U(x, y), away(x, y), 0, 3.2))) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, s.many); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, s.one); gl.blitFramebuffer(0, 0, s.w, s.h, 0, 0, s.w, s.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, s.many); } // what the water will mirror
    gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_2D, s.t); gl.activeTexture(gl.TEXTURE24); gl.bindTexture(gl.TEXTURE_2D, MODEL.river);
    p = set(P.soil); gl.uniform2f(p.un('px'), 1 / s.w, 1 / s.h); gl.bindVertexArray(soil[0]); gl.activeTexture(gl.TEXTURE13);
    for (let j = -1; j < 9; j++) for (let i = -1; i < 9; i++) { const x = -52 + i * 13, y = -52 + j * 13; if (!clip(U(x + 6.5, y + 6.5), away(x + 6.5, y + 6.5), 0, 9.6)) continue; const q = MODEL.soil.get(`${i}${j}`); if (q) { q.f = Math.min(1, q.f + .08); gl.bindTexture(gl.TEXTURE_2D, q.t); } gl.uniform4f(p.un('has'), x, y, 13, q ? q.f : 0); gl.uniform3f(p.un('tile'), x, y, 13); gl.drawElements(gl.TRIANGLES, soil[1], gl.UNSIGNED_SHORT, 0); }
  }
  gl.bindVertexArray(cards.o); gl.bindBuffer(gl.ARRAY_BUFFER, cards.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data.subarray(0, n2));
  p = set(P.card); gl.uniform1f(p.un('soft'), 0); gl.uniform1f(p.un('room'), within() ? 1 : 0);
  const people = () => { if (!faces.length) return; gl.activeTexture(gl.TEXTURE11); for (const [t, a, b] of faces) { gl.bindTexture(gl.TEXTURE_2D, t); gl.drawArrays(gl.TRIANGLES, a / QN, (b - a) / QN); } gl.bindTexture(gl.TEXTURE_2D, null); };
  people();
  gl.drawArrays(gl.TRIANGLES, nf / QN, (n1 - nf) / QN);
  set(P.sky); gl.bindVertexArray(full); gl.drawArrays(gl.TRIANGLES, 0, 3);
  // soft edges, shadows, smoke and lights: these leave the distances alone
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.colorMask(true, true, true, false); drawTrain(set, clip, true); drawFine(set, clip, true); falls(set, clip);
  gl.useProgram(P.card.g); gl.bindVertexArray(cards.o); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.colorMask(true, true, true, false); gl.uniform1f(P.card.un('soft'), 1);
  gl.drawArrays(gl.TRIANGLES, 0, n0 / QN); people(); gl.drawArrays(gl.TRIANGLES, nf / QN, (n2 - nf) / QN);
  gl.depthMask(true); gl.colorMask(true, true, true, true); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, s.many); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, s.one); gl.blitFramebuffer(0, 0, s.w, s.h, 0, 0, s.w, s.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
}
// lines round what is built; grass, leaves and people come later and lie over them
function ink(s, ly) {
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, s.many); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, s.deep); gl.blitFramebuffer(0, 0, s.w, s.h, 0, 0, s.w, s.h, gl.DEPTH_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, s.many);
  const p = P.ink; gl.useProgram(p.g); gl.activeTexture(gl.TEXTURE23); gl.bindTexture(gl.TEXTURE_2D, s.z); gl.uniform2f(p.un('px'), 1 / s.w, 1 / s.h); gl.uniform1f(p.un('fat'), Math.max(1, Math.min(s.w, s.h) / 620)); gl.uniform1f(p.un('angle'), 2 / (ly * s.h)); gl.uniform1f(p.un('dusk'), A.dusk);
  gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.SRC_COLOR); gl.colorMask(true, true, true, false); sheetful(); gl.colorMask(true, true, true, true); gl.disable(gl.BLEND); gl.depthMask(true); gl.enable(gl.DEPTH_TEST);
}
// through the lens: k is how many dots of this sheet one dot of a finished picture takes
function optics(p, s, k, many, seed) {
  const f = mmOf(C.fov) / 1000, d = Math.max(C.focus, f * 3); gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_2D, s.t); gl.generateMipmap(gl.TEXTURE_2D); const open = .5 * f * f / X.soft * d / (d - f) * 60000 * k;
  gl.uniform1i(p.un('shot'), 12); gl.uniform1f(p.un('dusk'), A.dusk * A.dusk * (3 - 2 * A.dusk)); gl.uniform1f(p.un('halo'), Math.log2(s.h / 1920)); gl.uniform2f(p.un('px'), 1 / s.w, 1 / s.h); gl.uniform1f(p.un('focus'), d); gl.uniform1f(p.un('blur'), 92 * k); gl.uniform1f(p.un('open'), open); gl.uniform1i(p.un('many'), open * Math.max(1 / d, 1 / .9 - 1 / d) < 1.2 ? 0 : many); gl.uniform1f(p.un('seed'), seed);
}
function chemistry(p, film, frame, k) {
  const q = FILMS[film]; gl.uniform4f(p.un('box'), ...frame); gl.uniform1f(p.un('gain'), X.gain); gl.uniform1f(p.un('iso'), X.iso > 50 ? .0062 * Math.sqrt(X.iso / 100) : 0); gl.uniform1f(p.un('shade'), .10 + .42 / X.soft); gl.uniform1f(p.un('scale'), k); gl.uniform1f(p.un('bleed'), q.halo);
  gl.uniformMatrix3fv(p.un('mixing'), false, q.mix); for (const u of ['bend', 'snap', 'low', 'top']) gl.uniform3fv(p.un(u), q[u]); gl.uniform2fv(p.un('grain'), q.grain);
}
const sheetful = () => { gl.bindVertexArray(full); gl.drawArrays(gl.TRIANGLES, 0, 3); };
function develop(s, to, film, frame, k) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, to); gl.viewport(0, 0, s.w, s.h); const p = P.film; gl.useProgram(p.g);
  optics(p, s, k, s.still ? 150 : 28, Math.floor(A.time * 12) % 97 / 97); chemistry(p, film, frame, k); sheetful();
}
// a sheet that can hold sums of light
function pool(w, h) {
  const s = { w, h, one: gl.createFramebuffer(), t: gl.createTexture() }; gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_2D, s.t); gl.texStorage2D(gl.TEXTURE_2D, steps(w, h), gl.RGBA16F, w, h);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, s.one); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, s.t, 0); s.ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; if (s.ok) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } return s;
}
// hand the graphics chip back just as the village left it
function giveBack() { gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, villageBuffer); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); }
let villageBuffer = gl.getParameter(gl.ARRAY_BUFFER_BINDING);

// the lens finds its subject by itself: a neighbor if one is in the frame, otherwise whatever stands in the middle
function notice(p, wave) {
  p.waves = wave; p.smile = 7; p.talk = 1; p.hold = 7; p.since = wave ? A.time - 1 : A.time; p.shy = A.time + 22;
  if (p.act !== 'sit') p.turnTo = Math.atan2(C.y - p.y, C.x - p.x);
}
const pace = { at: 0, sum: 0, n: 0, k: 1, calm: 0 };
// ---------------------------------------------------------------- what is in focus
// Faces first, then an animal or the train, then whatever fills the middle. A tap holds on to what you tapped, and follows it.
// A small picture of how far everything is (24 by 32 dots of the whole screen) is read a few frames late, so nothing waits for it.
const GX = 24, GY = 32, peek = { b: null, sync: null, n: 0, f: null, z: null };
function lookAhead() {
  if (peek.sync) {
    const st = gl.clientWaitSync(peek.sync, 0, 0); if (st === gl.TIMEOUT_EXPIRED) return; gl.deleteSync(peek.sync); peek.sync = null;
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, peek.b); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, peek.px); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); peek.z = read(peek.px); peek.view = peek.was; return;
  }
  if (++peek.n % 2) return;
  if (!peek.b) { peek.b = gl.createBuffer(); peek.px = new Uint8Array(4 * GX * GY); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, peek.b); gl.bufferData(gl.PIXEL_PACK_BUFFER, 4 * GX * GY, gl.STREAM_READ); }
  shrink(sheetNow); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, peek.b); gl.readPixels(0, 0, GX, GY, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  peek.was = [box.x / cv.clientWidth, 1 - (box.y + box.h) / cv.clientHeight, box.w / cv.clientWidth, box.h / cv.clientHeight]; peek.sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
}
function shrink(s) {
  if (!peek.f) { peek.f = gl.createFramebuffer(); const q = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, q); gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, GX, GY); gl.bindFramebuffer(gl.FRAMEBUFFER, peek.f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, q); }
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, s.one); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, peek.f); gl.blitFramebuffer(0, 0, s.w, s.h, 0, 0, GX, GY, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, peek.f);
}
const read = (px) => { const z = new Float32Array(GX * GY); for (let i = 0; i < z.length; i++) z[i] = .4 * 2 ** (px[i * 4 + 3] / 255 * 8); return z; };
function depths(s) { shrink(s); const px = new Uint8Array(4 * GX * GY); gl.readPixels(0, 0, GX, GY, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return [read(px), [0, 0, 1, 1]]; }
// the nearest distance in a small patch around a place of the frame (-1 to 1)
const around = (z, v, x, y, rx = .07, ry = .05) => { let b = 99; for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) { const a = (((i + .5) / GX - v[0]) / v[2]) * 2 - 1, c = (((j + .5) / GY - v[1]) / v[3]) * 2 - 1; if (Math.abs(a - x) < Math.max(rx, 1.1 / GX / v[2]) && Math.abs(c - y) < Math.max(ry, 1.1 / GY / v[3])) b = Math.min(b, z[j * GX + i]); } return b; };
// what fills the middle: the nearest thing that covers a good part of it; blades of grass and a post at the edge do not count
function middle(z, v) {
  const a = []; for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) { const x = (((i + .5) / GX - v[0]) / v[2]) * 2 - 1, y = (((j + .5) / GY - v[1]) / v[3]) * 2 - 1, d = (x / .34) ** 2 + ((y - .02) / .24) ** 2; if (d < 1) a.push([z[j * GX + i], 1.25 - d * .8]); }
  a.sort((m, n) => m[0] - n[0]); const all = a.reduce((m, q) => m + q[1], 0); if (!all) return 0;
  for (let i = 0; i < a.length; i++) { let w = 0, k = i; while (k < a.length && a[k][0] < a[i][0] * 1.22) w += a[k++][1]; if (w > all * .30) { let h = 0; for (let m = i; m < k; m++) { h += a[m][1]; if (h > w * .45) return a[m][0]; } } }
  return a[a.length >> 1][0];
}
const faceOf = (p) => (p.z || 0) + (FACE[p.id] || .9) * (p.act === 'sit' ? .72 : 1);
// where a subject is now, as the frame sees it: across, up, how far
function whereIs(q) {
  if (q.kind === 'person') return q.ref.hidden ? null : inFrame([U(q.ref.x, q.ref.y), away(q.ref.x, q.ref.y), faceOf(q.ref)]);
  if (q.kind === 'animal') return inFrame([U(q.ref.x, q.ref.y), away(q.ref.x, q.ref.y), q.tall]);
  if (q.kind === 'train') return A.train.state === 'away' ? null : inFrame([U(A.train.x + q.dx, q.y), away(A.train.x + q.dx, q.y), q.z]);
  return inFrame(q.at);
}
const beasts = () => [[A.cows, .95, 1.2], [A.sheep, .5, .7], [A.hens, .22, .35]].flatMap(([L, tall, r]) => L.map((ref) => ({ kind: 'animal', ref, tall, r })));
// what stands at a place seen from here: the train moves, and an animal walks, so the focus holds on to them and not to the spot
function thingAt(a, b, d) {
  const l = 1 / lensOf(), x = a * l * box.w / box.h * d, y = b * l * d, e = [C.u, C.g, C.z].map((v, i) => v + view[i] * x + view[3 + i] * y + view[6 + i] * d), [wx, wy] = A.spot(e[0], e[1]), t = A.train;
  if (t.state !== 'away' && Math.abs(wy - T) < 1.05 && e[2] > .2 && wx < t.x + 3 && wx > t.x - 18) return { kind: 'train', dx: wx - t.x, y: wy, z: e[2] };
  const q = beasts().find((q) => Math.hypot(q.ref.x - wx, q.ref.y - wy) < q.r && e[2] < q.tall * 2); if (q) return q;
  return { kind: 'spot', at: e };
}
function subject(z = peek.z, v = peek.view) {
  let best = null; const keep = AF.sub?.kind === 'person' ? AF.sub.ref : null;
  for (const p of A.folk) {
    if (p.hidden || A.inHouse(p.x, p.y) !== within() || (p.al ?? 1) < .5) continue;
    const [x, y, d] = inFrame([U(p.x, p.y), away(p.x, p.y), faceOf(p)]), size = .42 * lensOf() / d;       // how much of the frame's half height the face fills
    if (d < .6 || size < .036 || Math.abs(x) > (p === keep ? .97 : .86) || Math.abs(y) > (p === keep ? 1.05 : .92)) continue;
    if (z && around(z, v, x, y, .03, .025) < d * .84 - .25) { if (p !== keep || (AF.hid += 1) > 24) continue; } else if (p === keep) AF.hid = 0;
    const q = Math.hypot(x, y * .7) - Math.min(size, .4) * 2.2 - (p === keep ? .35 : 0);
    if (!best || q < best[0]) best = [q, p, d, x];
  }
  return best;
}
const AF = { sub: null, hid: 0, lock: false, gone: 0, want: 0, n: 0, mark: 0 };
function aim(dt) {
  const mark = $('#focus'); let sub = null, d = 0, fast = 0;
  if (AF.lock) {
    const w = whereIs(AF.sub), out = !w || w[2] < .35 || Math.abs(w[0]) > 1.12 || Math.abs(w[1]) > 1.12; AF.gone = out ? AF.gone + dt : 0;
    if (AF.gone > 1.1) { AF.lock = false; AF.sub = null; } else { sub = AF.sub; d = out ? C.wantFocus : w[2]; fast = 1; }
  }
  if (!AF.lock) {
    const who = subject();
    if (who) { if (AF.sub?.ref !== who[1]) AF.mark = 1.2; sub = { kind: 'person', ref: who[1] }; d = who[2]; fast = AF.sub?.ref === who[1] ? 1 : 0; AF.n = 0; }
    else if (peek.z) {
      const m = middle(peek.z, peek.view), q = m ? thingAt(0, .02, m) : null, old = AF.sub && AF.sub.kind !== 'person' && AF.sub.kind !== 'spot' ? whereIs(AF.sub) : null;
      // hold on to an animal or the train while it fills the middle; change only for something clearly nearer or farther, seen twice
      if (old && Math.abs(old[0]) < .45 && Math.abs(old[1]) < .5 && old[2] > .4 && (q?.kind === AF.sub.kind || Math.abs(1 / old[2] - 1 / m) * old[2] < .2)) { sub = AF.sub.kind === 'train' && q.kind === 'train' ? q : AF.sub; d = sub === q ? m : old[2]; fast = 1; }
      else if (m) { const now_ = AF.want || C.wantFocus, off = Math.abs(1 / m - 1 / now_) * now_; if (off > .10 || !AF.want) { AF.n += dt; if (AF.n > .09 || !AF.want) { AF.want = m; AF.n = 0; if (off > .3) AF.mark = .9; } } else { AF.n = 0; AF.want = 1 / mix(1 / now_, 1 / m, Math.min(1, dt * 3)); } sub = q && q.kind !== 'spot' ? q : { kind: 'spot', at: null }; d = AF.want; }
    }
  }
  if (sub) AF.sub = sub; if (sub?.kind !== 'spot' || AF.lock) AF.want = 0;
  if (d) C.wantFocus = clamp(d, .7, 60);
  // a lens turns evenly in one over the distance: quick to arrive, and it never swings past; what walks or rolls is followed without a lag
  const a = 1 / C.focus, b = 1 / C.wantFocus, k = fast && Math.abs(a - b) < .05 * b + .004 ? 1 : 1 - Math.exp(-dt * 11); C.focus = 1 / mix(a, b, k);
  // the mark: round on what you tapped for as long as it holds, a small square on a face
  AF.mark = Math.max(0, AF.mark - dt); const w = AF.lock || sub?.kind === 'person' ? whereIs(sub || AF.sub) : [0, .02, 1], on = w && (AF.lock || sub?.kind === 'person' || AF.mark > 0);
  mark.className = (on ? 'on ' : '') + (AF.lock ? 'lock' : sub?.kind === 'person' ? 'face' : 'mid');
  if (on) { mark.style.transform = `translate(${((w[0] + 1) / 2 * box.w).toFixed(1)}px,${((1 - w[1]) / 2 * box.h).toFixed(1)}px)`; const n = sub?.kind === 'person' ? clamp(.62 * lensOf() / w[2] * box.h / 2, 30, 150) : 58; mark.style.setProperty('--n', `${n.toFixed(0)}px`); }
  return AF.sub?.kind === 'person' && !(AF.gone > 0) ? [0, AF.sub.ref, C.wantFocus, whereIs(AF.sub)?.[0] ?? 9] : null;
}
function frame(dt) {
  if (me.ride) { C.x = me.x; C.y = me.y; C.u = U(me.x, me.y); C.g = away(me.x, me.y); }
  const k = 1 - Math.exp(-dt * 9), base = me.ride ? .6 : A.floor(C.x, C.y), z0 = C.hold; if (me.ride) C.want = clamp(C.want, .5, 1.5);
  C.hold = mix(C.hold, C.want, k); C.z = base + C.hold;
  // going up or down keeps what you were looking at in the frame
  const fa = clamp(C.focus, 4, 14); C.pitch -= Math.atan((C.hold - 1.2) / fa) - Math.atan((z0 - 1.2) / fa);
  C.fov = mix(C.fov, C.wantFov, k);
  if (!held.size) { C.yaw += C.vy; C.pitch += C.vp; const f = Math.exp(-dt * 7); C.vy *= f; C.vp *= f; }
  if (frame.t !== $('#pace').textContent) { frame.t = $('#pace').textContent; $('#fpace').textContent = frame.t.split('\n')[0]; }
  const s = .9 * dt * C.fov / 52; C.yaw += s * (A.keys.has('arrowright') - A.keys.has('arrowleft')); C.pitch += s * (A.keys.has('arrowup') - A.keys.has('arrowdown'));
  C.pitch = clamp(C.pitch, -62 * RAD, 40 * RAD);
  const all = near(); if (all !== frame.all) { frame.all = all; $('#frame').classList.toggle('waiting', !all); }
  view = basis();
  // if the phone cannot keep up, the finder is drawn a little coarser; the picture itself never is
  const now = performance.now(), took = now - (pace.at || now); pace.at = now;
  if (all && took > 4 && took < 200) { pace.sum += took; if (++pace.n >= 40) { const a = pace.sum / pace.n; pace.sum = pace.n = 0; if (a > 19.5 && pace.k > .5) { pace.k = Math.max(.5, pace.k * .84); pace.calm = 0; } else if (a < 17.4 && pace.k < 1 && ++pace.calm > 12 && !pace.tried) { pace.k = Math.min(1, pace.k * 1.12); pace.tried = 1; } } }
  const sw = Math.round(cv.width * pace.k), sh = Math.round(cv.height * pace.k);
  if (!sheetNow || sheetNow.w !== sw || sheetNow.h !== sh) { letGo(sheetNow); sheetNow = sheetOf(sw, sh); }
  // the lens looks through the frame, whose middle is not the middle of the screen
  const cw = cv.clientWidth, ch = cv.clientHeight, f = lensOf();
  view.mid = [(box.x + box.w / 2) / cw * 2 - 1, 1 - (box.y + box.h / 2) / ch * 2];
  const dy = view.mid[1];                                      // tilt the whole picture so that the frame's middle is straight ahead
  const keep = C.pitch; C.pitch -= Math.atan(dy * ch / box.h / f); view = basis();
  render(sheetNow, f * box.h / cw, f * box.h / ch);
  expose(); develop(sheetNow, null, C.film, [0, dy, box.w / cw, box.h / ch], box.h / (C.wide ? 1440 : 1920) * cv.width * pace.k / cw);
  C.pitch = keep; view = basis();
  lookAhead(); const who = aim(dt);
  // stay with a neighbor for a moment and they notice you
  const p0 = who?.[1]; if (p0 && p0 === frame.p && who[2] < 5 && Math.abs(who[3]) < .4 && !p0.way && !(p0.smile > 0) && !(A.time < p0.shy)) { if ((frame.seen += dt) > 1.1) { notice(p0, false); frame.seen = 0; } } else frame.seen = 0;
  frame.p = p0;
  giveBack();
  for (const p of A.folk) if (p.smile > 0 && (p.smile -= dt) <= 0) { p.talk = 0; p.waves = false; }
  if ((frame.d = (frame.d || 0) + 1) % 6 === 0) dialled();
  const w = A.words(A.clock); if (w !== frame.w) $('#fhour').textContent = frame.w = w;
}

// ---------------------------------------------------------------- taking the picture
const SPOTS = [['the square', -.2, -3.4], ['the bakery', -9.3, 1], ['the inn', -16, 1], ['the station', 4, 9], ['the crossing', 5.6, 4.5], ['the footbridge', 8.5, -7.6], ['the stone bridge', 13, 13], ['the mill', 4, -15], ['the lake', 12, -27], ['the boathouse', .5, -28], ['the pier', 5, -29], ['the farm', -25, -7], ['the pasture', -25, -16], ['the sheep pen', -10.5, -17], ['the bee house', 20.5, -18], ['the lavender', 26, 4], ['the campfire', -7.3, -23.6], ['the chapel', -3.2, 2], ['the greenhouse', -11, -12.5], ['the tunnel', -22, 15]];
function whoIsIn(s) {
  const o = [], see = (x, y, z, far) => { const q = inFrame([U(x, y), away(x, y), z]); return q[2] > .5 && q[2] < far && Math.abs(q[0]) < .94 && Math.abs(q[1]) < .94 && depthAt(s, q[0] / 2 + .5, q[1] / 2 + .5) > q[2] - .9 - q[2] * .04; };
  for (const p of A.folk) if (!p.hidden && A.inHouse(p.x, p.y) === within() && see(p.x, p.y, p.z + .9, 24)) o.push({ kind: 'person', id: p.id, name: p.name.split(' ')[0], doing: p.way ? 'Out for a walk' : A.doing(p), waving: !!p.waves, smiling: p.smile > 0 });
  const t = A.train; if (t.state !== 'away' && [0, -3.4].some((d) => t.x + d > TX && see(t.x + d, T, 1.7, 40))) o.push({ kind: 'train', name: 'the train', moving: t.v > .5 });
  if (A.cows.some((c) => see(c.x, c.y, .9, 22))) o.push({ kind: 'cow', name: 'the cows' });
  if (A.sheep.some((c) => see(c.x, c.y, .5, 18))) o.push({ kind: 'sheep', name: 'the sheep' });
  if (A.hens.some((c) => see(c.x, c.y, .2, 12))) o.push({ kind: 'hen', name: 'the hens' });
  return o;
}
function placeIn() {
  let best = 'the village', bs = 1e9;
  for (const [name, u, g] of SPOTS) { const q = inFrame([u, g, .8]); if (q[2] < 1 || q[2] > 26 || Math.abs(q[0]) > 1) continue; const s = q[2] * (1 + Math.abs(q[0])); if (s < bs) { bs = s; best = name; } }
  return me.ride ? 'the train' : best;
}
function titleOf(p) {
  const a = p.who.filter((q) => q.kind === 'person'), rest = p.who.filter((q) => q.kind !== 'person').map((q) => q.name), and = (l) => (l.length < 2 ? l[0] : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`);
  const t = a.length === 1 && !rest.length ? `${a[0].name}, ${a[0].doing.replace(/^./, (c) => c.toLowerCase())}` : a.length + rest.length ? and([...a.map((q) => q.name), ...rest]) : p.place;
  return t.replace(/^./, (c) => c.toUpperCase());
}
let busy = false;
async function take() {
  if (busy) return;
  busy = true;
  const b = $('#blink'); b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); A.play('knock', .5, 3.4); setTimeout(() => A.play('knock', .35, 2.9), 90);
  try {
    const K = 1 / (window.shoot.draft || 1), w = (C.wide ? 1920 : 1440) * K, h = (C.wide ? 1440 : 1920) * K, f = lensOf();
    for (let i = 0; i < 24; i++) { const all = near(); gather(); if (all && !MODEL.ready.length && ![...FINE.values()].some((q) => !q.t)) break; await new Promise((ok) => setTimeout(ok, 50)); }   // what is close should be at its best
    const s = sheetOf(w, h), out = sheetOf(w, h); s.still = true;
    view = basis(); render(s, f * h / w, f);
    { const [z, v] = depths(s), w = AF.lock && AF.gone === 0 ? whereIs(AF.sub) : null, q = w ? null : subject(z, v); C.focus = clamp(w ? w[2] : q ? q[2] : middle(z, v) || C.focus, .7, 60); }
    expose(true);
    // Short times freeze the world: four looks, each a part of a dot aside, smooth every leaf. Longer ones let it move on while light gathers.
    const shots = [], films = [...new Set([C.film, 0])], n = !canAdd ? 1 : X.t < 1 / 50 ? 4 : Math.min(44, Math.ceil(24 + X.t * 6)), sum = n > 1 ? pool(w, h) : null;
    if (sum?.ok) {
      window.shoot.exposing = n > 4; if (window.shoot.exposing) $('#finder').classList.add('exposing');
      for (let i = 0; i < n; i++) {
        view = basis(); view.jog = [((i * .618 + .25) % 1 - .5) * 1.1 / w * 2, ((i * .382 + .6) % 1 - .5) * 1.1 / h * 2]; if (i || n > 1) { gather(); render(s, f * h / w, f); }
        const p = P.add; gl.bindFramebuffer(gl.FRAMEBUFFER, sum.one); gl.viewport(0, 0, w, h); gl.useProgram(p.g); optics(p, s, K, n > 4 ? 30 : 56, (i * .618) % 1); gl.uniform1f(p.un('share'), 1 / n); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); sheetful(); gl.disable(gl.BLEND);
        if (n > 4) { window.scene.live(X.t / n); if (i % 2) { giveBack(); await new Promise((ok) => setTimeout(ok)); } }
      }
      gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_2D, sum.t); gl.generateMipmap(gl.TEXTURE_2D);
    }
    for (const film of films) {
      if (sum?.ok) { const p = P.print; gl.bindFramebuffer(gl.FRAMEBUFFER, out.one); gl.viewport(0, 0, w, h); gl.useProgram(p.g); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_2D, sum.t); gl.uniform1i(p.un('shot'), 12); gl.uniform1f(p.un('dusk'), A.dusk * A.dusk * (3 - 2 * A.dusk)); gl.uniform2f(p.un('px'), 1 / w, 1 / h); gl.uniform1f(p.un('halo'), Math.log2(K)); gl.uniform1f(p.un('seed'), Math.random()); chemistry(p, film, [0, 0, 1, 1], K); sheetful(); }
      else develop(s, out.one, film, [0, 0, 1, 1], K);
      const px = new Uint8ClampedArray(w * h * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, out.one); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); shots.push(px);
    }
    if (sum) { gl.deleteFramebuffer(sum.one); gl.deleteTexture(sum.t); } window.shoot.exposing = false; $('#finder').classList.remove('exposing'); view = basis();
    const who = whoIsIn(s); letGo(s); letGo(out); giveBack();
    const jpeg = (px) => new Promise((ok, no) => {
      const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = c.getContext('2d'), i = new ImageData(w, h);
      for (let y = 0; y < h; y++) i.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
      x.putImageData(i, 0, 0); c.toBlob((q) => (q ? q.arrayBuffer().then(ok, no) : no(Error('no picture'))), 'image/jpeg', .9);
    });
    // what a villager, a mission or a photo shop may later want to know about a picture is kept with it
    const p = { id: Date.now(), w, h, film: FILMS[C.film].id, hour: A.clock, place: within() ? 'the bakery' : placeIn(), who, from: [C.x, C.y], height: C.hold, yaw: C.yaw, pitch: C.pitch, zoom: 52 / C.fov, lens: Math.round(mmOf(C.fov)), stop: X.N, time: X.t, speed: X.iso, light: E.comp, glass: X.nd };
    p.print = await jpeg(shots[0]); p.negative = shots[1] ? await jpeg(shots[1]) : null;
    p.title = titleOf(p);
    await store(p); album.unshift(p); thumb();
    const c = $('#caption'); c.textContent = p.title; clearTimeout(take.t); take.t = setTimeout(() => { c.textContent = ''; }, 2600);
  } catch (e) { console.error(e); window.shoot.exposing = false; $('#finder').classList.remove('exposing'); giveBack(); A.say('That picture did not come out. Try once more.'); }
  busy = false;
}

// ---------------------------------------------------------------- the album, kept in this browser
let album = [], db = null, at = 0, downloads = null;
const urls = new Map(), urlOf = (p) => { if (!urls.has(p.id)) urls.set(p.id, URL.createObjectURL(new Blob([p.print], { type: 'image/jpeg' }))); return urls.get(p.id); };
const ask = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const opened = (async () => {
  try { const r = indexedDB.open('lantern-halt-album', 1); r.onupgradeneeded = () => r.result.createObjectStore('pictures', { keyPath: 'id' }); db = await ask(r); album = [...(await ask(db.transaction('pictures').objectStore('pictures').getAll())).reverse(), ...album]; } catch { db = null; }
  thumb();
})();
async function store(p) {
  await opened;
  try { if (!db) throw 0; await ask(db.transaction('pictures', 'readwrite').objectStore('pictures').put(p)); } catch { if (!store.told) { store.told = 1; A.say('Pictures stay only until you close this page here.', 5); } }
}
function thumb() { const i = $('#album img'); i.hidden = !album.length; if (album.length) i.src = urlOf(album[0]); }
function openAlbum() {
  $('#prints').hidden = false; $('#print').hidden = true; $('#noprints').hidden = !!album.length;
  $('#sheet').replaceChildren(...album.map((p, k) => { const b = document.createElement('button'), i = document.createElement('img'), s = document.createElement('span'); i.src = urlOf(p); i.alt = ''; i.loading = 'lazy'; s.textContent = p.title; b.append(i, s); b.addEventListener('click', () => show(k)); return b; }));
}
function show(k) {
  at = clamp(k, 0, album.length - 1); const p = album[at];
  if (!p) return openAlbum();
  $('#print').hidden = false; $('#print img').src = urlOf(p); $('#print img').alt = p.title; $('#print b').textContent = p.title;
  $('#print small').textContent = `${A.words(p.hour)}, ${p.place}. ${FILMS.find((f) => f.id === p.film)?.name || 'Plain'} film${p.lens ? `. ${p.lens} mm, f/${p.stop}, ${timeName(p.time)}, ISO ${p.speed}` : ''}`;
  $('#newer').disabled = at === 0; $('#older').disabled = at === album.length - 1; $('#bin').textContent = 'Throw away'; show.sure = 0;
}
$('#album').addEventListener('click', openAlbum);
$('#closeprints').addEventListener('click', () => { $('#prints').hidden = true; });
$('#done').addEventListener('click', openAlbum);
$('#older').addEventListener('click', () => show(at + 1));
$('#newer').addEventListener('click', () => show(at - 1));
$('#bin').addEventListener('click', async () => {
  if (!show.sure) { show.sure = 1; $('#bin').textContent = 'Really throw away?'; return; }
  const [p] = album.splice(at, 1); URL.revokeObjectURL(urls.get(p.id)); urls.delete(p.id);
  try { await ask(db.transaction('pictures', 'readwrite').objectStore('pictures').delete(p.id)); } catch { /* it was never stored */ }
  thumb(); if (album.length) { openAlbum(); show(at); } else openAlbum();
});
$('#keep').addEventListener('click', async () => { try { const p = album[at]; await downloads.save({ filename: `lantern-halt-${p.id}.jpg`, data: new Blob([p.print], { type: 'image/jpeg' }) }); } catch { /* they changed their mind */ } });
window.claude?.use?.('downloads').then((d) => { downloads = d; $('#keep').hidden = !d; }).catch(() => {});

// ---------------------------------------------------------------- raising and lowering it
function layout() {
  const w = innerWidth, h = innerHeight, r = C.wide ? 4 / 3 : 3 / 4, top = $('.top').getBoundingClientRect().bottom + 8, low = h - $('.low').getBoundingClientRect().top + 12, aw = w - 16, ah = h - top - low;
  box.h = Math.min(ah, aw / r); box.w = box.h * r; box.x = (w - box.w) / 2; box.y = top + (ah - box.h) / 2;
  Object.assign($('#frame').style, { left: `${box.x}px`, top: `${box.y}px`, width: `${box.w}px`, height: `${box.h}px` });
  const q = $('#rise'), k = q.getBoundingClientRect(); q.style.left = `${Math.min(w - k.width - 8, box.x + box.w - k.width - (w > box.w + 140 ? -70 : 8))}px`; q.style.top = `${top + (ah - k.height) / 2}px`;
}
const held = new Map();
let moved = 0, pinch = 0;
const FACE = { marta: .86, anselm: .96, juna: .78, teodor: .92, pia: .9 };
const button = $('#raise'), label = $('#raise span');
function raise() {
  A.wake();
  if (A.talking || me.hop) return;
  if (!A.isHere()) return A.say('The camera wakes at Lantern Halt, for now. Come back to the village to raise it.');
  if (!P) setUp();
  if (window.shoot.up) return;
  if (raise.wait) { raise.wait = 0; button.classList.remove('loading'); label.textContent = 'Camera'; return; }   // a second tap calls it off
  if (!prepared()) { raise.wait = performance.now(); button.classList.add('loading'); return; }
  open();
}
// everything the camera could see from here is on the graphics chip, and has been drawn once out of sight
function prepared() {
  C.x = me.x; C.y = me.y; near();
  const ok = near.whole && !MODEL.ready.length; raise.part = Math.min(.99, near.part || 0);
  if (ok && !raise.warm) { raise.warm = 1; const s = sheetOf(96, 128); [C.u, C.g, C.z] = [U(C.x, C.y), away(C.x, C.y), 1.2]; for (let k = 0; k < 6; k++) { C.yaw = k * Math.PI / 3; view = basis(); render(s, 1.6, 2); } expose(); s.one && develop(s, s.many, 0, [0, 0, 1, 1], .1); letGo(s); gl.finish(); }
  giveBack(); return ok;
}
function open() {
  if (!P) setUp();
  raise.wait = 0; button.classList.remove('loading'); label.textContent = 'Camera'; C.fine = .55 + .45 * pace.k;
  me.way = []; me.then = null; A.back(); A.book(false);
  [C.x, C.y] = me.ride ? [me.x, me.y] : footing(); C.u = U(C.x, C.y); C.g = away(C.x, C.y); C.vy = C.vp = 0;
  C.fov = C.wantFov = fovFor(35); C.hold = C.want = heightOf(+$('#height').value); C.focus = C.wantFocus = 8; AF.sub = null; AF.lock = false; AF.want = 0; peek.z = null; C.z = A.floor(C.x, C.y) + C.hold; lensName();
  // look toward somebody, if somebody is there to look at
  const who = A.folk.filter((p) => !p.hidden && A.inHouse(p.x, p.y) === within()).map((p) => [Math.atan2(U(p.x, p.y) - C.u, away(p.x, p.y) - C.g), Math.hypot(U(p.x, p.y) - C.u, away(p.x, p.y) - C.g), p]).filter((q) => q[1] > 1.2 && q[1] < 7).sort((a, b) => a[1] - b[1])[0];
  const hearth = A.PLACES.table; C.yaw = who ? who[0] : within() ? Math.atan2(U(hearth.x, hearth.y) - C.u, away(hearth.x, hearth.y) - C.g) : Math.PI / 2 - (me.a - A.psi); C.pitch = -2 * RAD; C.framed = null;
  if (who) {
    // a portrait to begin with: their face sits a little above the middle, and close enough to matter
    const [, d, p] = who, face = (p.z || 0) + (FACE[p.id] || .9); C.focus = C.wantFocus = d; C.framed = [U(p.x, p.y), away(p.x, p.y), face, C.u, C.g, C.z];
    C.fov = C.wantFov = clamp(2 * Math.atan(.95 / d) / RAD, 24, 52); lensName();
    C.pitch = Math.atan((face - C.z) / d) - .20 * C.fov * RAD;
  }
  window.shoot.up = true; document.body.classList.add('shooting'); $('#finder').hidden = false; layout(); $('#iris').classList.remove('on'); void $('#iris').offsetWidth; $('#iris').classList.add('on');
  if (!raise.told) { raise.told = 1; A.say('Drag to look around. Tap something to keep it sharp, tap it again to let go. Stay with a neighbor, or tap one, and they pose.', 6); }
}
function lower() { window.shoot.up = false; for (const p of A.folk) if (p.smile) { p.smile = 0; p.waves = false; p.talk = 0; } document.body.classList.remove('shooting'); $('#finder').hidden = true; letGo(sheetNow); sheetNow = null; }
$('#raise').addEventListener('click', raise);
$('#lower').addEventListener('click', lower);
$('#shutter').addEventListener('click', take);
$('#turn').addEventListener('click', () => { const m = mmOf(); C.wide = !C.wide; C.fov = C.wantFov = fovFor(m); $('#turn').textContent = C.wide ? 'Tall' : 'Wide'; layout(); });
$('#height').addEventListener('input', (e) => { C.want = heightOf(+e.target.value); });
const lensName = () => { const m = mmOf(), q = near2(MM, m); $('#lens b').textContent = Math.abs(q / m - 1) < .035 ? q : Math.round(m); };
$('#lens').addEventListener('click', () => { const m = mmOf(), q = MM.find((v) => v > m * 1.04) || MM[0]; C.wantFov = fovFor(q); lensName(); });
// ---- the dials: a row of names with what each stands at; tap one and its choices appear above
const timeName = (t) => (t >= 1 ? `${t} s` : `1/${Math.round(1 / t)}`), signed = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toString().replace('0.5', '½').replace(/^(\d)\.5$/, '$1½');
const DIALS = {
  film: { name: 'Film' },
  N: { name: 'Aperture', list: STOPS, word: (v) => `f/${v}`, now: () => `f/${X.N}`, says: { 1.4: 'Only your subject is sharp', 16: 'Sharp from near to far' } },
  t: { name: 'Shutter', list: TIMES, word: timeName, now: () => timeName(X.t), says: { [1 / 4000]: 'Everything stands still', 1: 'Water turns to silk, and whoever moves leaves a trace', 4: 'Four seconds of light in one picture' } },
  iso: { name: 'ISO', list: SPEEDS, word: String, now: () => `${X.iso}`, says: { 6400: 'For dark places, with coarse grain' } },
  comp: { name: 'Light', list: LIGHTS, word: (v) => (v ? signed(v) : 'Right'), now: () => (Math.abs(X.off) < .3 ? '±0' : signed(Math.round(clamp(X.off, -9, 9)) || X.off)) },
};
let dial = 'film';
const strip = $('#films'), tabs = $('#dials');
function chips() {
  const d = DIALS[dial]; strip.setAttribute('aria-label', d.name);
  const one = (label, on, act, look) => { const b = document.createElement('button'); if (look) { const i = document.createElement('i'); i.style.background = look; b.append(i); } b.append(label); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', on); b.addEventListener('click', () => { [...strip.children].forEach((c) => c.setAttribute('aria-checked', c === b)); b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); act(); dialled(true); }); return b; };
  strip.replaceChildren(...(dial === 'film' ? FILMS.map((f, k) => one(f.name, k === C.film, () => { C.film = k; if (f.note) A.say(f.note, 2.4); }, f.look))
    : [...(dial === 'comp' ? [] : [one('Auto', E[dial] === null, () => { E[dial] = null; })]), ...d.list.map((v) => one(d.word(v), E[dial] === v, () => { E[dial] = v; if (d.says?.[v]) A.say(d.says[v], 2.4); }))]));
  const on = strip.querySelector('[aria-checked=true]'); if (on) strip.scrollLeft = on.offsetLeft - (strip.clientWidth - on.offsetWidth) / 2;
}
function dialled(now) {
  if (now) expose(); for (const b of tabs.children) { const k = b.dataset.k, t = k === 'film' ? FILMS[C.film].name : DIALS[k].now(), held_ = k === 'film' ? C.film > 0 : k === 'comp' ? E.comp !== 0 : E[k] !== null, off = k === 'comp' && Math.abs(X.off - E.comp) > .9; if (b.was !== t + held_ + off + dial) { b.was = t + held_ + off + dial; b.lastChild.textContent = t; b.classList.toggle('held', held_); b.classList.toggle('off', off); b.setAttribute('aria-pressed', k === dial); } }
  const g = X.nd > 0 ? 'Gray glass on' : ''; if ($('#glass').textContent !== g) $('#glass').textContent = g;
}
tabs.replaceChildren(...Object.entries(DIALS).map(([k, d]) => { const b = document.createElement('button'), a = document.createElement('small'), v = document.createElement('b'); a.textContent = d.name; b.append(a, v); b.dataset.k = k; b.addEventListener('click', () => { dial = k; chips(); dialled(); }); return b; }));
chips();
addEventListener('resize', () => window.shoot.up && layout());
setTimeout(function quiet() {
  if (!window.shoot.up && A.isHere() && $('#load').classList.contains('off')) {
    if (!P) setUp();
    const ok = prepared();
    if (raise.wait) { label.textContent = `Getting ready ${Math.round(raise.part * 100)}%`; if (raise.part !== raise.was) { raise.was = raise.part; raise.wait = performance.now(); } if (ok || performance.now() - raise.wait > 20000) { if (!A.talking && !me.hop) open(); } }
  }
  setTimeout(quiet, window.shoot.up ? 1000 : near.whole ? 400 : raise.wait ? 16 : 40);
}, 300);
// while the camera is up, the village's own touches rest
const own = (type, f) => cv.addEventListener(type, (e) => { if (!window.shoot.up) return; e.stopImmediatePropagation(); f(e); }, { capture: true, passive: false });
const per = () => C.fov * RAD / box.h;
own('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); held.set(e.pointerId, [e.clientX, e.clientY]); moved = held.size > 1 ? 99 : 0; pinch = 0; C.vy = C.vp = 0; });
own('pointermove', (e) => {
  const p = held.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p[0], dy = e.clientY - p[1];
  if (held.size === 1) { moved += Math.hypot(dx, dy); if (moved < 7) return; C.vy = -dx * per(); C.vp = dy * per(); C.yaw += C.vy; C.pitch += C.vp; }
  p[0] = e.clientX; p[1] = e.clientY;
  if (held.size === 2) { const [a, b] = [...held.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) { C.wantFov = C.fov = clamp(C.fov * pinch / d, fovFor(135), fovFor(24)); lensName(); } pinch = d; }
});
const lift = (e) => { if (held.delete(e.pointerId) && e.type === 'pointerup' && moved < 7 && !held.size) touch(e.clientX, e.clientY); };
own('pointerup', lift); own('pointercancel', lift);
own('wheel', (e) => { e.preventDefault(); C.wantFov = clamp(C.wantFov * Math.exp(e.deltaY * .0016), fovFor(135), fovFor(24)); lensName(); });
function touch(px, py) {
  const a = (px - box.x) / box.w * 2 - 1, b = 1 - (py - box.y) / box.h * 2;
  if (Math.abs(a) > 1 || Math.abs(b) > 1) return;
  view = basis();
  const l = 1 / lensOf(), dx = a * l * box.w / box.h, dy = b * l, r = [0, 1, 2].map((i) => view[i] * dx + view[3 + i] * dy + view[6 + i]), q = Math.hypot(...r);
  let d = depthAt(sheetNow, px / innerWidth, 1 - py / innerHeight);
  const p = A.folk.filter((p) => !p.hidden && A.inHouse(p.x, p.y) === within()).map((p) => [p, inFrame([U(p.x, p.y), away(p.x, p.y), p.z + .65]), inFrame([U(p.x, p.y), away(p.x, p.y), p.z + 1.4])]).filter(([, c, t]) => c[2] > .5 && Math.abs(c[0] - a) * box.w < Math.max(44, Math.abs(t[1] - c[1]) * box.h * .6) && Math.abs(c[1] - b) < Math.max(.09, Math.abs(t[1] - c[1]) * 1.2)).sort((x, y) => x[1][2] - y[1][2])[0];
  if (p) { d = p[1][2]; notice(p[0], p[0].smile > 0 && !p[0].waves); }
  const held_ = AF.lock && whereIs(AF.sub); if (held_ && Math.hypot((held_[0] - a) * box.w, (held_[1] - b) * box.h) < 62) { AF.lock = false; AF.sub = null; AF.want = 0; return; }   // tap the mark again to let go
  AF.sub = p ? { kind: 'person', ref: p[0] } : thingAt(a, b, d); AF.lock = true; AF.gone = 0; C.wantFocus = clamp(whereIs(AF.sub)?.[2] ?? d, .7, 60);
}
addEventListener('keydown', (e) => {
  if (!$('#print').hidden) { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); if (e.key === 'Escape') openAlbum(); return; }
  if (e.key === 'Escape') { if (!$('#prints').hidden) $('#prints').hidden = true; else if (window.shoot.up) lower(); return; }
  if (e.key.toLowerCase() === 'c' && !e.metaKey && !e.ctrlKey) window.shoot.up ? lower() : raise();
  if (window.shoot.up && (e.key === ' ' || e.key === 'Enter') && e.target.tagName !== 'BUTTON') { e.preventDefault(); e.stopImmediatePropagation(); take(); }
}, true);
window.shoot = { up: false, open, MODEL, near, frame, raise, lower, take, gather, C, AF, whereIs, inFrame, get view() { return view; }, touch, E, X, expose, mmOf, fovFor, pace, exposing: false, get album() { return album; } };
}
