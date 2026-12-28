// One blade of grass: where it stands, how it bends, and its colour from root to tip.
export const BLADE = `
  float R=distance(xz,cameraPosition.xz), want=min(3000.,8600.*pow(max(R,1.),-1.43))*uThick*
    (1.-smoothstep(48.,60.,R)), rank=aP.z*3000.;
  vec4 map=textureLod(tMap,landUv(xz),0.);
  float path=map.r*8.,rl=map.g*8.,hm=map.b*8.;
  float len=map.a*smoothstep(.2,.75,path+(aP.w-.5)*.35)*step(1.02,rl)*step(.03,hm)*mix(.45,1.,
    smoothstep(0.,1.1,hm));
  len*=1.-smoothstep(.1,.8,uSnow); // snow buries it, and what is buried does not wave
  float t=position.y, leaves=0.;
  vec3 P;
  if(rank>want||len<.06){
  P=vec3(0.,-999.,0.);
  vG=vec4(0.);
  vTint=vec3(0.);
  }
  else {
  float y0=ground(xz);
  vec2 cell=vec2(floor(xz.x/.4+hs(vec2(floor(xz.y/.4),3.))*.8),floor(xz.y/.4));
  float cl=hs(cell),c2=hs(cell+vec2(40.,-9.)),v=aP.w,far=smoothstep(4.,34.,R);
  float h=.6*(.19+.17*gn(xz*.34)*.95+.1*c2)*mix(.62,1.25,aQ.x*.6+v*.4)*mix(.5,1.,smoothstep(.4,2.4,R))*len*
    mix(1.,.85,far)*smoothstep(0.,.45,(want-rank)/want+.03);
  float an=cl*6.3+(aQ.y-.5)*1.5, lean=.15+.35*aQ.z+c2*.25, ph=aQ.w;
  vec2 dir=vec2(cos(an),sin(an));
  vec2 bd=dir*lean+WIND*(G*.62+.1+sin(uTime*2.3+ph)*.07*(.5+G));
  if(R<12.){
  vec3 ft=parted(xz);
  bd=bd*(1.-.7*ft.z)+ft.xy*(1.15+.35*v);
  h*=1.-.22*ft.z;
  }
  float bb=dot(bd,bd);
  vec2 to=(xz-cameraPosition.xz)/max(R,.01);
  vec3 rt=vec3(-to.y,0.,to.x)*smoothstep(.1,1.4,R);
  vec3 sd=normalize(rt+vec3(-dir.y,0.,dir.x)*.45);
  float w=mix(.0056,.034,far)*(.75+.5*aQ.x)*uWide*(1.-pow(t,2.2))*(.72+.5*t);
  P=vec3(xz.x-modelMatrix[3].x,y0-.02,xz.y-modelMatrix[3].z)+vec3(bd.x,0.,bd.y)*h*t*t+vec3(0.,h*t*
    (1.-.26*bb*t),0.)+sd*position.x*w;
  vG=vec4(position.x,t,G,ph);
  float lit=mix(.72,1.2,v)*mix(.88,1.08,cl);
  vec4 own=textureLod(tCol,landUv(xz),0.);
  leaves=(1.-own.a)*uAutumn;
  vTint=own.rgb*lit*vec3(1.+(v-.5)*.12,1.,1.)*mix(vec3(1.),vec3(1.5,1.,.62),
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
  c+=vec3(.12,.13,.05)*vG.z*smoothstep(.25,1.,t);
  diffuseColor.rgb=c;`;
