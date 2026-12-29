import { smooth } from '../../lib/numbers.ts';
// Grass: where a piece of it stands, how it bends, and its colour from root to tip. A piece is
// one blade, or a sheet with a whole tuft painted on it. Both bend and are coloured alike.
interface Piece {
  /** how many to a square unit, by R, how far off it is, and `rim`, how near the edge of a lane */
  want: string;
  /** how near a lane it may stand */
  from: number;
  /** sets its width w, and may turn its side sd and stretch its height h */
  shape: string;
}
const piece = ({ want, from, shape }: Piece): string => `
  vec2 ed=edges(xz);
  float beside=1.-smoothstep(1.2,2.6,ed.x), rim=1.-smoothstep(.38,.7,ed.x); // close to a lane; and the last before it
  float R=distance(xz,cameraPosition.xz), want=${want}*uThick, rank=aP.z*MOST;
  vec4 map=textureLod(tMap,landUv(xz),0.);
  float rl=map.g*8.,hm=map.b*8.;
  // none on lanes, rails and built floors, and shorter along a floor and round a home
  float len=map.a*step(${from.toFixed(3)},ed.x)*step(.035,ed.y)*mix(.4,1.,smoothstep(0.,.5,ed.y))*step(1.02,rl)*
    step(.03,hm)*mix(.45,1.,smoothstep(0.,1.1,hm));
  len*=1.-smoothstep(.1,.8,uSnow); // snow buries it, and what is buried does not wave
  float t=position.y, leaves=0.;
  vec3 P;
  if(rank>want||len<.06){
  P=vec3(0.,-999.,0.);
  vG=vec4(0.);
  vAt=vec2(0.);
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
  float h=.6*(.19+.17*gn(xz*.34)*.95+.1*c2)*mix(.62,1.25,aQ.x*.6+v*.4)*mix(.75,1.,smoothstep(.4,2.4,R))*len*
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
  if(R<12.){
  vec3 ft=parted(xz);
  bd=bd*(1.-.7*ft.z)+ft.xy*(low?.2:.6+.3*v);
  h*=1.-.22*ft.z;
  }
  float bb=dot(bd,bd);
  vec2 to=(xz-cameraPosition.xz)/max(R,.01);
  vec3 rt=vec3(-to.y,0.,to.x)*smoothstep(.1,1.4,R);
  vec3 sd=normalize(rt+vec3(-dir.y,0.,dir.x)*.45);
  float w;
  ${shape}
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

/** How many there are, in numbers and on the graphics chip. The two must say the same. */
export const thickBlades = (away: number, rim: number): number =>
  Math.min(4200, 8600 * Math.max(away, 1) ** -1.43) * (1 + 0.6 * rim * fade(1, 5, away))
  * (1 - 0.4 * smooth(1.5, 3, away) * fade(8, 14, away)); // fewer where there are tufts to do the work
export const thickTufts = (away: number, rim: number): number =>
  Math.min(1700, 2600 * Math.max(away, 1) ** -1.3) * (1 + 0.5 * rim * fade(3, 9, away)) * fade(7, 16, away);
/** The most there can be, right beside you at the edge of a lane. */
export const MOST = 6720;
const fade = (from: number, to: number, v: number): number => 1 - smooth(from, to, v);

export const BLADE = piece({
  want: `min(4200.,8600.*pow(max(R,1.),-1.43))*mix(1.+.6*rim,1.,smoothstep(1.,5.,R))*(1.-smoothstep(48.,60.,R))
    *(1.-.4*smoothstep(1.5,3.,R)*(1.-smoothstep(8.,14.,R)))`,
  from: 0.385,
  // narrow at the root, so that no cut end shows
  shape: `w=mix(.0056,.034,far)*(.75+.5*aQ.x)*uWide*(low?(1.-pow(t,5.))*mix(.88,1.,far):(1.-pow(t,3.))*(.8+.3*t))*
    mix(.4,1.,smoothstep(0.,.4,t));`,
});
/** Needs vAt, where on the picture of the tufts it is. A tuft is wide, so it stands back from the edge. */
export const TUFT = piece({
  want: 'min(1700.,2600.*pow(max(R,1.),-1.3))*(1.-smoothstep(7.,16.,R))*(1.+.5*beside*(1.-smoothstep(3.,9.,R)))',
  from: 0.47,
  shape: `w=(low?.07:.08)*(1.-.45*rim)*(.8+.4*aQ.x)*mix(1.,2.1,far);
  sd=normalize(mix(vec3(cos(ph),0.,sin(ph)),rt,.35*smoothstep(1.,6.,R)));
  h*=1.12;
  vAt=vec2((floor(v*(TUFTS-.01))+.02+.96*(position.x*.5+.5))/TUFTS,t);`,
});
export const BLADE_COLOUR = `
  float t=vG.y;
  vec3 c=vTint*mix(.42,1.12,smoothstep(0.,.85,t));
  c=mix(c,c*vec3(1.16,1.12,.92)+vec3(.02,.025,0.),smoothstep(.55,1.,t)*.8);
  c*=mix(.93,1.04,smoothstep(-.12,.12,vG.x));
  c+=vec3(.12,.13,.05)*vG.z*smoothstep(.25,1.,t);`;
