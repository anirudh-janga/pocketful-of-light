import { smooth } from '../../lib/numbers.ts';
// One blade of grass: where it stands, how it bends, and its colour from root to tip. Its
// numbers tell how near the edge of a lane it is: `rim`, the last before it, hang out over it.
/** How many to a square unit, so far off, in numbers and on the graphics chip. The two must say the same. */
export const thick = (away: number, rim: number): number =>
  Math.min(3700, 6800 * Math.max(away, 1) ** -1.43) * (1 + 0.3 * rim * (1 - smooth(1, 5, away)));
/** The most there can be, right beside you at the edge of a lane. */
export const MOST = 4810;

export const BLADE = `
  vec2 ed=edges(xz);
  float beside=1.-smoothstep(1.2,2.6,ed.x), rim=1.-smoothstep(.38,.7,ed.x); // close to a lane; and the last before it
  float R=distance(xz,cameraPosition.xz), want=min(3700.,6800.*pow(max(R,1.),-1.43))*
    mix(1.+.3*rim,1.,smoothstep(1.,5.,R))*(1.-smoothstep(48.,60.,R))*uThick, rank=aP.z*MOST;
  vec4 map=textureLod(tMap,landUv(xz),0.);
  float rl=map.g*8.,hm=map.b*8.;
  // none on lanes, rails and built floors, and shorter along a floor and round a home
  float len=map.a*step(0.385,ed.x)*step(.035,ed.y)*mix(.4,1.,smoothstep(0.,.5,ed.y))*step(1.02,rl)*
    step(.03,hm)*mix(.45,1.,smoothstep(0.,1.1,hm));
  len*=1.-smoothstep(.1,.8,uSnow); // snow buries it, and what is buried does not wave
  float t=position.y, leaves=0.;
  vec3 P;
  if(rank>want||len<.06){
  P=vec3(0.,-999.,0.);
  vG=vec4(0.);
  vTint=vec3(0.);
  }
  else {
  // short grass fills the ground between the tufts of the meadow
  bool low=aQ.z>.55&&R<14.;
  vec3 tu=tuft(xz,low?.11:MEADOW_TUFT);
  vec2 out_=(xz-tu.xy)/max(tu.z,.002);
  float mid=1.-smoothstep(0.,low?.09:.16,tu.z);
  xz=mix(xz,tu.xy,low?.1:mix(.3,.14,beside)); // blades of a tuft stand close together, and lean out from its middle
  float y0=ground(xz);
  vec2 cell=vec2(floor(xz.x/.4+hs(vec2(floor(xz.y/.4),3.))*.8),floor(xz.y/.4));
  float cl=hs(cell),c2=hs(cell+vec2(40.,-9.)),v=aP.w,far=smoothstep(4.,34.,R);
  float h=.6*(.19+.17*gn(xz*.34)*.95+.1*c2)*mix(.62,1.25,aQ.x*.6+v*.4)*mix(.9,1.,smoothstep(.4,2.4,R))*len*
    mix(1.,.85,far)*smoothstep(0.,.45,(want-rank)/want+.03);
  if(low) h=(.062+.022*mid+.022*v)*mix(.55,1.,smoothstep(.05,.7,len))*smoothstep(0.,.3,(want-rank)/want+.05);
  float an=cl*6.3+(aQ.y-.5)*1.5, lean=low?.3+.75*aQ.y:.15+.35*aQ.z+c2*.25, ph=aQ.w;
  vec2 dir=vec2(cos(an),sin(an));
  dir=low?normalize(dir*.7+out_):normalize(dir+out_*.8);
  if(rim>.05){ // the last ones before a lane hang out over it
    vec2 off=vec2(edges(xz+vec2(.12,0.)).x,edges(xz+vec2(0.,.12)).x)-ed.x;
    dir=normalize(dir*.75-off/max(length(off),.01)*rim*1.5);
    lean+=.4*rim;
  }
  vec2 bd=dir*lean+WIND*(G*.62+.1+sin(uTime*2.3+ph)*.07*(.5+G))*(low?.35:1.);
  // narrow at the root, so that no cut end shows
  float w=mix(.0064,.038,far)*(.75+.5*aQ.x)*uWide*(low?(1.-pow(t,5.))*mix(.88,1.,far):(1.-pow(t,3.))*(.8+.3*t))*
    mix(.4,1.,smoothstep(0.,.4,t));
  if(R<12.){
  vec3 ft=parted(xz);
  bd=bd*(1.-.7*ft.z)+ft.xy*(low?.2:.6+.3*v);
  h*=1.-.22*ft.z;
  bd+=dir*(.5+.8*aQ.y)*(1.-smoothstep(.2,1.1,R)); // right below you they would be seen end on, and hide nothing
  w*=1.+.5*(1.-smoothstep(.2,.9,R));
  }
  float bb=dot(bd,bd);
  vec2 to=(xz-cameraPosition.xz)/max(R,.01);
  vec3 rt=vec3(-to.y,0.,to.x)*smoothstep(.1,1.4,R);
  vec3 sd=normalize(rt+vec3(-dir.y,0.,dir.x)*.45);
  P=vec3(xz.x-modelMatrix[3].x,y0-.02,xz.y-modelMatrix[3].z)+vec3(bd.x,0.,bd.y)*h*t*t+vec3(0.,h*t*
    (1.-.26*bb*t),0.)+sd*position.x*w;
  vG=vec4(position.x,low?.36+.34*t+.08*mid:mix(.24+.76*t,.42+.42*t,.4*smoothstep(3.,.8,R)),low?G*.4:G,ph);
  vec4 own=textureLod(tCol,landUv(xz),0.);
  leaves=(1.-own.a)*uAutumn;
  vTint=own.rgb*mix(.72,1.2,v)*mix(.88,1.08,cl)*vec3(1.+(v-.5)*.12,1.,1.)*mix(vec3(1.),vec3(1.5,1.,.62),
    uAutumn*.8*(.6+.6*v))*(1.+vec3(1.9,1.05,.35)*uLamp*pow(smoothstep(3.4,0.,hm),2.));
  }
  if(len>=.06&&leaves>0.){ // fallen leaves, caught in the grass under the trees they came from
  vec2 lc=floor(xz/.055);
  float pick=hs(lc+3.);
  if(hs(lc)<leaves*.5) vTint=mix(vTint,mix(vec3(.72,.4,.07),vec3(.6,.17,.05),step(.6,pick))*(.75+.6*pick),smoothstep(.3,.62,t));
  }
  vTint=mix(vTint,vec3(.9,.92,.95),uSnow*.55);
  objectNormal=vec3(0.,1.,0.);`;

export const BLADE_COLOUR = `
  float t=vG.y;
  vec3 c=vTint*mix(.42,1.12,smoothstep(0.,.85,t));
  c=mix(c,c*vec3(1.16,1.12,.92)+vec3(.02,.025,0.),smoothstep(.55,1.,t)*.8);
  c*=mix(.93,1.04,smoothstep(-.12,.12,vG.x));
  c+=vec3(.12,.13,.05)*vG.z*smoothstep(.25,1.,t);`;
