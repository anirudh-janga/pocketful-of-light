import * as THREE from 'three';
import { light } from './light.js';
// Materials shared by the train models.
export const windowMat = new THREE.MeshLambertMaterial({ color: '#7fa6b8', emissive: '#ffb04a', emissiveIntensity: 0 });
export const lampMat = new THREE.MeshBasicMaterial({ color: '#efe6c8' });
const cache = new Map();
export function toon(color, o = {}) {
  const key = color + JSON.stringify(o);
  if (!cache.has(key)) cache.set(key, new THREE.MeshLambertMaterial({ color, ...o }));
  return cache.get(key);
}

// Paint and brass for the trains. The shaded side keeps its colour, edges catch
// the sky, and rounded shapes carry a clear highlight, by sun or by moon.
const paints = new Map();
export function paintwork(color, o = {}) {
  const key = color + JSON.stringify(o); if (paints.has(key)) return paints.get(key); const m = new THREE.MeshLambertMaterial({ color, ...o }); paints.set(key, m);
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uSun: light.uSun, uSunC: light.uSunC, uSky: light.uSky, uLamp: light.uLamp });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vIn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvIn=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vIn; uniform vec3 uSun,uSunC,uSky; uniform float uLamp;').replace('#include <opaque_fragment>', `
      { vec3 V=normalize(vViewPosition), Nw=inverseTransformDirection(normal,viewMatrix), Vw=inverseTransformDirection(V,viewMatrix), base=diffuseColor.rgb; float nt=smoothstep(.4,1.9,uLamp), top=Nw.y*.5+.5;
      float lum=dot(base,vec3(.3,.59,.11)), brass=smoothstep(.12,.3,base.r-base.b)*smoothstep(.1,.25,base.g-base.b); vec3 lift=base+vec3(.028,.03,.038)*mix(1.,2.6,nt)*(1.-smoothstep(.0,.12,lum)); // even black paint has some body
      outgoingLight+=lift*mix(vec3(.27,.27,.29),vec3(.34,.32,.36),nt)*(.55+.45*top);
      float rim=pow(1.-max(dot(Nw,Vw),0.),3.); outgoingLight+=uSky*rim*(.1+.16*top)*mix(1.,1.5,nt);
      float up=smoothstep(.62,.72,Nw.y)*(1.-smoothstep(.9,.97,Nw.y)); outgoingLight+=(lift*.5+.05)*uSky*up*.7; // a band of sky along anything round
      float sp=max(dot(reflect(-Vw,Nw),uSun),0.); outgoingLight+=mix(uSunC*.1*smoothstep(.9,.96,sp),vec3(.07,.08,.12)*smoothstep(.7,1.,sp),nt)*(1.+brass*2.2);
      outgoingLight+=base*brass*vec3(.5,.36,.14)*(.35+.65*smoothstep(.1,.7,Nw.y))*mix(1.,.8,nt); outgoingLight*=mix(mix(.84,1.12,nt),1.,smoothstep(.1,.62,vIn.y)); }
      #include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'paintwork'; return m;
}
// Windows with a room behind them. The far wall, seats, rack and lamps are
// worked out from where you stand, so they slide past as the train does.
export const roomMat = new THREE.ShaderMaterial({ uniforms: { ...light }, vertexColors: true,
  vertexShader: `attribute float kind; varying float vK; varying vec3 vP,vN,vE,vW,vC; varying vec2 vU; void main(){ vP=position; vN=normal; vU=uv; vC=color; vK=kind; vE=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `varying float vK; varying vec3 vP,vN,vE,vW,vC; varying vec2 vU; uniform vec3 uSky,uSunC,uFog,uHor,uZen,uSun; uniform float uLamp,uFogD;
    float box(vec2 p,vec2 c,vec2 h){ vec2 d=abs(p-c)-h; return step(max(d.x,d.y),0.); }
    void main(){ float on=smoothstep(.25,1.5,uLamp); vec3 d=normalize(vP-vE), wall=vec3(.62,.4,.22), warm=vec3(1.,.72,.4), c; vec3 seat=vC;
      vec3 amb=mix((uSky*.2+uSunC*.035),vec3(0.),on); bool dine=vK>.5&&vK<1.5, bench=vK>1.5&&vK<2.5, bunk=vK>2.5&&vK<3.5, cab=vK>3.5;
      if(cab) c=vec3(.62,.42,.26)*amb*1.3+vec3(1.,.55,.22)*on*(.2+.5*exp(-dot((vU-vec2(.5,.1))*vec2(1.4,1.1),(vU-vec2(.5,.1))*vec2(1.4,1.1))*3.));
      else if(abs(vN.z)>.5){ float s=sign(vN.z), tz=(-s*.4-vP.z)/d.z, ty=d.y>0.?(1.66-vP.y)/d.y:(.62-vP.y)/d.y; float t=min(tz,ty); vec3 q=vP+d*t; float bay=.62, u=fract(q.x/bay)-.5, id=floor(q.x/bay);
        if(tz<ty){ c=wall*(.75+.25*step(.04,abs(fract(q.y*7.)-.5))); c=mix(c,vec3(.12,.17,.3)*mix(3.2,.6,on),box(vec2(u,q.y),vec2(0.,1.3),vec2(.2,.17))); c=mix(c,vec3(.93,.86,.7)*.8,box(vec2(abs(u),q.y),vec2(.215,1.3),vec2(.035,.19))); }
        else c=d.y>0.?vec3(.8,.72,.58):vec3(.3,.16,.1);
        // seat backs, nearer than the far wall
        float ts=(-s*.12-vP.z)/d.z; if(ts<t){ vec3 p=vP+d*ts; float su=fract(p.x/bay)-.5; float b=box(vec2(abs(su),p.y),vec2(.34,.98),vec2(.1,.3)); c=mix(c,seat*(.72+.4*smoothstep(.75,1.28,p.y))*(.85+.15*step(.5,fract(p.y*18.))),b); if(!bench)c=mix(c,vec3(.95,.9,.78),box(vec2(abs(su),p.y),vec2(.34,1.22),vec2(.07,.045))); else c=mix(c,vec3(.72,.48,.26)*(.7+.3*step(.25,fract(p.y*16.))),b);
          if(bunk){ c=mix(c,vec3(.4,.24,.15),box(vec2(su,p.y),vec2(0.,1.33),vec2(.5,.02))); c=mix(c,vec3(.93,.92,.88),box(vec2(su,p.y),vec2(.05,1.385),vec2(.36,.035))); c=mix(c,seat,box(vec2(su,p.y),vec2(-.1,1.385),vec2(.2,.038))); c=mix(c,vec3(.93,.92,.88),box(vec2(su,p.y),vec2(.05,.99),vec2(.4,.06))); c=mix(c,seat,box(vec2(su,p.y),vec2(-.1,.99),vec2(.24,.063))); }
          if(dine){ c=mix(c,vec3(.96,.94,.9),box(vec2(su,p.y),vec2(0.,.96),vec2(.2,.05))); c=mix(c,vec3(.95,.45,.4),smoothstep(.028,.02,length(vec2(su+.13,p.y-1.05)))); }
          c=mix(c,vec3(.45,.26,.14),box(vec2(su,p.y),vec2(0.,.99),vec2(.14,.012))); float sh=(bench||bunk?0.:1.)*box(vec2(su,p.y),vec2(0.,1.1),vec2(.05+.02*(1.13-p.y)*8.,.035)); c=mix(c,vec3(1.,.62,.3)*mix(.8,1.5,on),sh); c=mix(c,vec3(.7,.55,.2),box(vec2(su,p.y),vec2(0.,1.03),vec2(.008,.04))); c+=warm*on*.5*exp(-dot((vec2(su,p.y)-vec2(0.,1.1))*vec2(1.,1.2),(vec2(su,p.y)-vec2(0.,1.1))*vec2(1.,1.2))*42.); }
        float tr=(s*.05-vP.z)/d.z; if(tr<t){ vec3 p=vP+d*tr; float k=fract(sin(floor(p.x/.31)*91.7)*43.); c=mix(c,vec3(.55,.4,.2),step(abs(p.y-1.5),.008)); c=mix(c,k<.33?vec3(.5,.22,.14):k<.66?vec3(.2,.3,.36):vec3(.62,.48,.28),step(dine||bunk?2.:.4,k)*box(vec2(fract(p.x/.31)-.5,p.y),vec2(0.,1.55),vec2(.34,.045))); }
        c*=amb*1.5+warm*on*(.36+.34*smoothstep(1.66,.8,q.y)*0.+.3*exp(-u*u*9.));
        // curtains tied back at the sides
        float cx=abs(vU.x-.5), cw=bunk?mix(.02,.3,fract(sin(floor(q.x*.8)*17.)*9.)):bench?1.:mix(.36,.44,smoothstep(.95,.35,vU.y)*smoothstep(-.1,.35,vU.y)); float cur=step(cw,cx); c=mix(c,mix(seat,vec3(.95,.88,.74),.35)*(.7+.3*sin(vU.x*95.))*(amb*1.6+warm*on*.42),cur);
      } else c=vec3(.5,.4,.3)*(amb*1.4)+warm*on*vec3(.55,.5,.42)*(.55+.45*vU.y);
      vec3 V=normalize(cameraPosition-vW), Nw=normalize(cross(dFdx(vW),dFdy(vW))); if(dot(Nw,V)<0.)Nw=-Nw; vec3 r=reflect(-V,Nw); float fr=.1+.6*pow(1.-max(dot(Nw,V),0.),3.); vec3 sky=mix(uHor,uZen,pow(clamp(r.y,0.,1.),.55)); float streak=smoothstep(.03,.0,abs(fract((vU.x+vU.y*.35)*1.1+.1)-.5)-.1); c=mix(c,sky,(fr+streak*.1)*mix(.5,.3,on));
      float ed=max(abs(vU.x-.5),abs(vU.y-.5)); c*=mix(1.,.45,smoothstep(.465,.485,ed)); float D=length(cameraPosition-vW); c=mix(uFog,c,exp(-pow(D*uFogD,2.))); gl_FragColor=vec4(c,1.); }` });
