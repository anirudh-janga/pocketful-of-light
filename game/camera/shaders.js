// What the graphics chip is told: how each kind of thing is lit, painted and outlined, and what the lens and the film do with it.
// The texts only; the camera (game/village/camera.js) and the catalog hand them over.
export const HEAD = `#version 300 es
precision highp float;precision highp int;precision highp sampler2DArray;precision highp usampler2D;
uniform vec3 eye;uniform mat3 turn;uniform vec4 lens;uniform float dusk,time;uniform vec3 day,haze;
vec3 light(vec3 d,vec3 n){float gr=smoothstep(.02,.16,d.g-d.r)*smoothstep(.0,.1,d.g-d.b);n=mix(n,vec3(dot(n,vec3(.3,.55,.15)))*vec3(.92,1.02,.80),.38*gr)*(1.-.36*gr);float gg=max(n.g-max(n.r,n.b),0.);n-=vec3(.05,.60,.0)*gg;n*=1.-.9*gg;n*=mix(vec3(.80,.95,1.30),vec3(1.12,1.05,.95),smoothstep(.10,.50,n.r));float k=dusk*dusk*(3.-2.*dusk),m=dusk*(1.-dusk)*4.;
 vec3 e=mix(day,vec3(1),k);vec3 c=mix(d*e,n,k)+max(n-d,0.)*m*.35;return c*1.14*mix(vec3(1),vec3(1.10,.90,.92),m*.7);}
vec4 seen(vec3 p){vec3 q=(p-eye)*turn;return vec4(q.x*lens.x+q.z*lens.z,q.y*lens.y+q.z*lens.w,q.z*1.004-.4,q.z);}
float far(float z){return clamp(log2(max(z,.4)/.4)/8.,0.,1.);}
vec3 air(vec3 c,float z){return mix(c,haze,.5*(1.-exp(-max(z-9.,0.)/42.)));}
`;
export const NOISE = `float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*41.3);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
float fb(vec2 p){return vn(p)*.5+vn(p*2.1+7.)*.27+vn(p*4.3+3.)*.15+vn(p*8.7)*.08;}`;

// the far country, seen once all the way round in Blender: color, and (in the second picture) low sun, distance, lamps
export const SCAPE = `uniform sampler2D hills,hillsB;uniform vec3 top,sunny;
vec3 heaven(vec3 d){float e=d.z/max(length(d.xy),.001),nt=dusk*dusk*(3.-2.*dusk);vec3 c=mix(haze,top,smoothstep(-.02,.72,e));vec3 s=sunny;float g=max(dot(d,s),0.);c+=mix(vec3(1.,.90,.70),vec3(1.,.48,.22),clamp(dusk*3.,0.,1.))*(pow(g,6.)*.16+pow(g,60.)*.30)*(1.-nt);return c;}
vec4 range(vec3 d,float lod){float az=atan(d.x,d.y)/6.28318+.5,la=asin(clamp(d.z,-1.,1.))*57.2958;vec2 t=vec2(az,(38.-la)/40.);if(t.y<0.)return vec4(0);t.y=min(t.y,.992);
 vec4 h=textureLod(hills,t,lod);vec3 q=textureLod(hillsB,t,max(lod-1.,0.)).rgb;float nt=dusk*dusk*(3.-2.*dusk),m=dusk*(1.-dusk)*4.;
 vec3 c=h.rgb*mix(day,vec3(1),m*.5)*mix(vec3(1),vec3(.50,.50,.68),m*.8);c+=q.r*vec3(1.05,.46,.26)*m*.85;c=mix(c,h.rgb*vec3(.13,.19,.36)+q.r*vec3(.03,.05,.09),nt);
 c=mix(c,haze,q.g*mix(.62,.50,nt));c+=q.b*vec3(1.,.66,.28)*nt;return vec4(c,h.a);}
vec3 scape(vec3 d,float lod){vec3 c=heaven(d);vec4 h=range(d,lod);return mix(c,h.rgb,h.a);}
`;
export const TURN = `uniform vec2 north;vec3 eyed(vec3 w){return vec3(w.x*north.x+w.y*north.y,w.y*north.x-w.x*north.y,w.z);}`;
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
export const SOLID_V = HEAD + TURN + DOOR_V + `
layout(location=0) in vec3 p;layout(location=1) in vec4 d;layout(location=2) in vec4 n;uniform vec3 org;uniform vec2 spin,yaw;out vec3 vd,vn_,at;out float z;flat out int kind;flat out vec3 along;out vec2 card;out vec3 own;uniform float roam;
void main(){int c_=int(n.a*255.+.5);card=vec2(c_==1||c_==2?1.:-1.,c_>1?1.:-1.);vec3 q=p/1024.;q=vec3(q.x*spin.x-q.z*spin.y,q.y,q.x*spin.y+q.z*spin.x);own=p/1024.+org*(1.-roam);q.xy=vec2(q.x*yaw.x-q.y*yaw.y,q.x*yaw.y+q.y*yaw.x);vd=d.rgb;vn_=n.rgb;kind=int(d.a*255.+.5);float a=(n.a*255.-1.)/254.*3.14159;along=n.a<.002?vec3(0,0,1):vec3(cos(a),sin(a),0);
 vec3 m_=vec3(1,0,0);at=swing(q+org,m_);gl_Position=seen(eyed(at));z=gl_Position.w;}`;
export const SOLID_F = HEAD + NOISE + SCAPE + DOOR_F + `uniform vec4 dP,dR;uniform float peep;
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
export const TRAIN_V = HEAD + TURN + `
layout(location=0) in vec3 p;layout(location=1) in vec3 m;layout(location=2) in vec2 uv;uniform vec3 org;uniform vec4 spin;out vec3 vn_,at,own,om;out vec2 vuv;out float z;
vec3 go(vec3 q){q.xy*=spin.z;q.y*=spin.w;return vec3(q.x*spin.x-q.z*spin.y,q.y,q.x*spin.y+q.z*spin.x);}
void main(){at=eyed(go(p/4096.)+org);own=p/4096.;om=m/127.;vn_=eyed(go(m/127.));vuv=uv;gl_Position=seen(at);z=gl_Position.w;}`;
export const TRAIN_F = HEAD + NOISE + SCAPE + `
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
export const FINE_V = HEAD + TURN + DOOR_V + `
layout(location=0) in vec3 p;layout(location=1) in uint k;layout(location=2) in vec3 m;layout(location=3) in vec2 uv;layout(location=4) in vec2 g;uniform vec3 org;uniform vec2 roll;uniform vec3 face_;out vec3 vn_,at;out vec2 vuv,vg;out float z;flat out int kind;
void main(){vec3 m_=m/127.,q_=p/4096.;m_=vec3(m_.x,m_.y*roll.x-m_.z*roll.y,m_.y*roll.y+m_.z*roll.x);q_=vec3(q_.x,q_.y*roll.x-q_.z*roll.y,q_.y*roll.y+q_.z*roll.x);m_.xy=vec2(m_.x*face_.x-m_.y*face_.y,m_.x*face_.y+m_.y*face_.x);q_.xy=vec2(q_.x*face_.x-q_.y*face_.y,q_.x*face_.y+q_.y*face_.x);q_*=face_.z;at=eyed(swing(q_+org,m_));vn_=eyed(m_);vuv=uv;vg=g/2000.;kind=int(k);gl_Position=seen(at);z=gl_Position.w;}`;
export const FINE_F = HEAD + NOISE + SCAPE + DOOR_F + `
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
export const TREE_V = HEAD + TURN + `
layout(location=0) in vec3 p;layout(location=1) in vec4 d;layout(location=2) in vec4 n;layout(location=3) in vec4 put;out vec3 vd,vn_,own;out vec2 leaf;out float z;
void main(){vec3 q=p/1024.*abs(put.w);float h=fract(sin(dot(put.xy,vec2(12.9,78.2)))*437.5),w=q.z*q.z*.0035;
 q.xy+=w*vec2(sin(time*1.1+put.x*.7+q.z),cos(time*.9+put.y*.6+q.z*1.3))+.006*q.z*sin(time*2.7+q.xy*5.);
 vec3 t=mix(vec3(.90,.93,.96),vec3(1.10,1.07,.96),h);vd=d.rgb*t;vn_=n.rgb*t;leaf=vec2(d.a,n.a);own=p/1024.;gl_Position=seen(eyed(q+put.xyz));z=gl_Position.w;}`;
export const BLADE_F = HEAD + `in vec3 vd,vn_;in float z;out vec4 o;void main(){if(z<1.2&&fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5)>smoothstep(.45,1.2,z))discard;o=vec4(air(light(vd,vn_),z),far(z));}`;
// near trees: a fir sprig with its needles, or a veined leaf, is cut out of each small card
export const TREE_F = HEAD + NOISE + `in vec3 vd,vn_,own;in vec2 leaf;uniform float bark;in float z;out vec4 o;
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
export const FLORA_V = HEAD + TURN + `
layout(location=0) in vec3 p;layout(location=1) in uint k;layout(location=2) in vec3 m;layout(location=3) in vec2 g;layout(location=4) in vec3 d;layout(location=5) in vec3 n;layout(location=6) in vec4 put;uniform vec4 show;out vec3 vd,vn_,vm,at;out vec2 uv,gone;out float z;flat out int kind;
void main(){vec3 q=p/4096.*put.w;float h=fract(sin(dot(put.xy,vec2(12.9,78.2)))*437.5),w=q.z*q.z*.0035;kind=int(k);uv=g/2000.;
 q.xy+=w*vec2(sin(time*1.1+put.x*.7+q.z),cos(time*.9+put.y*.6+q.z*1.3));if(kind<12){float f=uv.y*(kind<8?.010:.004);q+=f*vec3(sin(time*2.7+q.x*9.+q.z*4.),cos(time*2.3+q.y*8.),sin(time*3.1+q.x*7.+q.y*11.));}
 vec3 t=mix(vec3(.90,.93,.96),vec3(1.10,1.07,.96),h);vd=d*t;vn_=n*t;vm=eyed(m/127.);at=eyed(q+put.xyz);gl_Position=seen(at);z=gl_Position.w;
 float e=length(eyed(put.xyz).xy-eye.xy);gone=vec2(smoothstep(show.x-1.2,show.x,e),smoothstep(show.y-1.2,show.y,e));if(gone.x<=0.||gone.y>=1.)gl_Position=vec4(2.,2.,2.,1.);}`;
export const FLORA_F = HEAD + NOISE + SCAPE + `
in vec3 vd,vn_,vm,at;in vec2 uv,gone;in float z;flat in int kind;uniform sampler2D leaves;uniform sampler2DArray real;uniform float pale;out vec4 o;
void main(){float h=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));if(z<1.1&&h>(kind<12?smoothstep(.80,1.1,z):smoothstep(.30,.42,z)))discard;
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
export const SOIL_V = HEAD + TURN + LAND + `
layout(location=0) in vec2 p;uniform vec3 tile;out vec2 w;out vec3 at;out float z;
void main(){w=tile.xy+p*tile.z;float h=lay(w).r*255./36.-1.;if(abs(h)<.03)h=0.;at=vec3(w,max(h,-.17));gl_Position=seen(eyed(at));z=gl_Position.w;}`;
export const SOIL_F = HEAD + TURN + LAND + NOISE + SCAPE + `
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
export const ROW = 200;
export const GRASS_V = HEAD + TURN + LAND + NOISE + `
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
export const FALL_V = HEAD + TURN + `uniform vec4 lip,drop;out vec2 f;out float z,T;
void main(){int i=gl_VertexID;float t=float(i/2)/16.,s=float(i&1)*2.-1.;T=t*sqrt(drop.y/4.9);f=vec2(s,t);vec3 p=vec3(lip.x+s*lip.w*.5*(1.-.10*t),lip.y+drop.x*T,lip.z-4.9*T*T);gl_Position=seen(eyed(p));z=gl_Position.w;}`;
export const FALL_F = HEAD + NOISE + `uniform vec4 lip,drop;in vec2 f;in float z,T;out vec4 o;
void main(){float x=f.x*lip.w*.5,u=time-T,e=1.-smoothstep(.72,1.,abs(f.x)+.16*(vn(vec2(u*9.,lip.x+f.x))-.5));
 // what left the lip together stays together while it falls, so the pattern is bound to the moment of leaving
 float a=fb(vec2(x*34.+drop.w,u*5.)),b=vn(vec2(x*85.+drop.w*3.,u*11.)),t=f.y,c;vec3 d;
 if(drop.z<.5){float tear=smoothstep(.25,1.,t);c=mix(.42+.5*a,smoothstep(.30,.62,a*.7+b*.4),tear)*e;d=mix(vec3(.50,.70,.74),vec3(.97,.99,1.),smoothstep(.42,.72,a*.6+b*.45+t*.22));}
 else{float w=smoothstep(.70,.86,vn(vec2(x*46.+drop.w,floor(u*1.3)))),g=fract(u*3.1+h1(vec2(floor(x*46.),drop.w)));c=w*smoothstep(.0,.15,g)*smoothstep(1.,.35,g)*e*.75;d=vec3(.90,.96,1.);}
 c*=smoothstep(0.,.05,t+.03);vec3 l=light(d,d*vec3(.20,.27,.44));o=vec4(air(l,z),1.)*clamp(c,0.,.94);}`;
export const CARD_V = HEAD + `
in vec3 p;in vec2 uv;in vec4 a,b;uniform sampler2D ov,whole;uniform vec2 size,geo,north;uniform float room;out vec2 vuv;out vec4 k,w;out vec3 lamp;out float z,sun,side;flat out vec2 warm;
// The ground knows where the lamps are: its picture by night is warm round them, and blue or green elsewhere.
float lampAt(vec2 e){vec2 x=vec2(e.x*north.x-e.y*north.y,e.x*north.y+e.y*north.x)/104.+.5;vec3 n=textureLod(whole,vec2(x.x,clamp(1.-x.y,.01,.99)*.5+.5),3.).rgb;return max(n.r-.75*n.b,0.)*2.7;}
void main(){side=0.;warm=vec2(0);if(a.x>7.5&&a.x<8.5){vec2 h=normalize(turn[0].xy);side=dot(p.xy-b.xy,h);warm=vec2(lampAt(b.xy-h*.9),lampAt(b.xy+h*.9));}
 vec2 x=vec2(p.x*north.x-p.y*north.y,p.x*north.y+p.y*north.x)/104.+.5;vec3 s=textureLod(whole,vec2(x.x,clamp(1.-x.y,.001,.999)*.5),1.).rgb;sun=smoothstep(.14,.44,dot(s,vec3(.3,.6,.1)));vuv=uv;k=a;w=b;lamp=textureLod(ov,vec2(b.x/size.x+.5,(1.5-b.y/size.y)*.5),2.5).rgb;lamp=mix(lamp,dot(lamp,vec3(.34,.5,.16))*vec3(1.22,.98,.66),.8);if(room>.5){sun=.8;lamp=vec3(.60,.46,.32);warm=vec2(.62,.50);}lamp=lamp/(1.+lamp*.75);gl_Position=seen(p);z=gl_Position.w;gl_Position.z-=a.z*.4/max(z,.5)*gl_Position.w*.02+a.z*.02;}`;
export const CARD_F = HEAD + `
in vec2 vuv;in vec4 k,w;in vec3 lamp;in float z,sun,side;flat in vec2 warm;uniform sampler2D things,props,train,trainN,face;uniform sampler2DArray people;uniform float soft;out vec4 o;
// Somebody drawn flat, by night: a soft wash from the side where the lamp is, and an edge of light along it. In a selfie (k.w) the lantern in your hand helps.
vec3 lit(float a){float l=mix(warm.x,warm.y,clamp(side/.5+.5,0.,1.)),far_=warm.y-warm.x,t=dFdx(side),e=sign(far_)*(abs(t)>1e-6?dFdx(vuv.x)/t:0.)*.013;
 float rim=(a-min(a,texture(face,vuv+vec2(e,0.),-.6).a))*smoothstep(.04,.35,abs(far_));
 l=l*.95+k.w*.34;return vec3(.31,.33,.45)+vec3(1.12,.84,.54)*(l/(1.+.55*l)+rim*.9);}
void main(){int q=int(k.x+.5);float r=length(vuv);
 if(q==20){o=vec4(0,0,0,.42*k.y*smoothstep(1.,.2,r)*(1.-.7*dusk));return;}
 if(q==21){float f=max(0.,1.-r);o=vec4(vec3(1.,.72,.36)*f*f*k.y,0);return;}
 if(q==22){vec2 s=vuv*1.25;s.y-=.15;float a=atan(s.x,s.y)/3.14159,l=length(s),e=abs(a),d=(13.*e-22.*e*e+10.*e*e*e)/(6.-5.*e);o=vec4(vec3(.95,.36,.42),1)*smoothstep(.06,-.06,l-d)*k.y;return;}
 vec4 c;vec3 n;
 if(q==2){c=texture(train,vuv);n=texture(trainN,vuv).rgb*c.a;if(c.a<.9&&max(c.r,max(c.g,c.b))<.12)discard;}
 else{c=q==8?texture(face,vuv,-.6):q==7?texture(people,vec3(vuv,k.w)):q==9?texture(props,vuv):texture(things,vuv);if(q==1||q==9)c=mix(c,q==9?texture(props,w.zw):texture(things,w.zw),0.);
  if(q==1&&c.a<.97&&max(c.r,max(c.g,c.b))<.10)c*=0.;
  n=q==9&&k.w>.5?texture(props,w.zw).rgb:c.rgb*(vec3(.16,.22,.40)+lamp*1.35);
  if(q==8)n=c.rgb*lit(c.a);}
 if(q==23){n=c.rgb*(vec3(.50,.52,.62)+lamp*.6);o=vec4(light(c.rgb,n),c.a)*k.y;return;}
 if(soft<.5&&c.a*k.y<.5||c.a<.02)discard;
 c.rgb*=mix(vec3(.66,.72,.86),vec3(1.06,1.02,.96),sun);
 c.rgb=light(c.rgb,n);if(q==8){float m=max(c.r,max(c.g,c.b));c.rgb*=mix(vec3(1.),vec3(1.,.965,1.02),1.-dusk);if(m>.78)c.rgb*=(.78+.21*(1.-exp(-(m-.78)/.21)))/m;}vec3 u=air(c.rgb/max(c.a,.01),z);o=soft<.5?vec4(u,far(z)):vec4(u,1)*c.a*k.y;}`;
export const FULL_V = `#version 300 es
in vec2 p;out vec2 q;void main(){q=p;gl_Position=vec4(p,1.,1);}`;
// sky, clouds and far mountains, painted as you look
export const SKY_F = HEAD + NOISE + SCAPE + `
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
export const FILM_F = LENS + FILM + `void main(){vec3 b,c=through(q*.5+.5,b);o=vec4(print_(c,b,ring(q*.5+.5,0.)),1);}`;
// a picture is the sum of many moments, added up as light; the film is developed afterward
export const ADD_F = LENS + `uniform float share;void main(){vec3 b,c=through(q*.5+.5,b);o=vec4(pow(clamp(c,0.,1.),vec3(2.2))*share,share);}`;
export const PRINT_F = `#version 300 es
precision highp float;in vec2 q;uniform sampler2D shot;uniform vec2 px;uniform float seed,dusk,halo;uniform vec4 box;out vec4 o;` + NOISE + FILM + `void main(){vec2 t=q*.5+.5;vec3 c=pow(max(textureLod(shot,t,0.).rgb,0.),vec3(1./2.2)),b=vec3(0);for(int i=3;i<7;i++)b+=max(pow(max(textureLod(shot,t,float(i)+halo).rgb,0.),vec3(1./2.2))-mix(.78,.72,dusk),0.);o=vec4(print_(c,b,ring(t,1.)),1);}`;
// The villagers are drawn with a dark line round every shape, so everything else is too. One over the distance is flat on a flat
// wall however it slants, so wherever it bends there is an edge of a thing: the outline, a corner, a gap between two boards.
export const INK_F = `#version 300 es
precision highp float;in vec2 q;uniform highp sampler2D deepness;uniform vec2 px;uniform float fat,angle,dusk;out vec4 o;` + NOISE + `
float w(vec2 t){return (2.004-2.*texture(deepness,t).r)*2.5;}
void main(){vec2 t=q*.5+.5;float c=w(t);if(c<.018)discard;float z=1./c;
 // the hand presses harder here and there
 float hand=vn(gl_FragCoord.xy/fat*.021)*.6+vn(gl_FragCoord.xy/fat*.083)*.4,r=fat*mix(.62,1.25,hand)*mix(1.25,.72,smoothstep(1.5,16.,z));vec2 d=px*r;
 float a=w(t+vec2(d.x,0)),b=w(t-vec2(d.x,0)),e=w(t+vec2(0,d.y)),f=w(t-vec2(0,d.y)),g=w(t+d*.707),h=w(t-d*.707),k=w(t+vec2(d.x,-d.y)*.707),l=w(t+vec2(-d.x,d.y)*.707),u=1./(c*angle*r);
 vec4 v=(2.*c-vec4(a+b,e+f,g+h,k+l))*u;float bend=max(max(v.x,v.y),max(v.z,v.w)),dent=-min(min(v.x,v.y),min(v.z,v.w));
 float rim=smoothstep(14.,34.,bend)*mix(1.,.35,smoothstep(12.,55.,z)),crease=max(smoothstep(.75,1.5,bend)*.62,smoothstep(.9,1.8,dent)*.5*(1.-smoothstep(10.,30.,dent)))*(1.-smoothstep(4.,15.,z));
 float s=max(rim*.86,crease)*mix(.72,1.,hand);if(s<.01)discard;o=vec4(mix(vec3(1),mix(vec3(.34,.22,.24),vec3(.30,.24,.34),dusk),s),1);}`;
