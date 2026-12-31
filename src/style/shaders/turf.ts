// Short grass, as on a lawn: many small clumps of blades, packed close, that hardly move. A stem a
// third as long is far stiffer, so a gust that bends the meadow over only makes these tremble.
// A mower leaves flat ends, not points. So a blade of a lawn is a triangle that stands on its point: its
// cut end is the widest of it, all ends are about level, and together they look like a soft brush. What
// animals graze keeps its tips, and its own height: the same triangle, the other way up.
/** Between these, in units from you, it hands over to the blades of the meadow, which are too few close by. */
export const TURF_ENDS = [8, 12] as const;
/** Grass kept as short as this is lawn, and none of the meadow stands in it close by. */
export const LAWN = 0.36;
/** Grass kept shorter than this was mown, and is clipped: what animals graze is left longer (world/site.ts). */
export const CLIPPED = 0.22;
export const MOWED = `smoothstep(${CLIPPED},${CLIPPED - 0.04},kept)`;
/** How many of the clumps a lawn needs, of 1: its pile hides the ground already. */
export const SPARSE = 0.65;
/** So near you, blades are bent; further off they are straight. */
export const TURF_BENT = 1.2;
/** The pile drawn into the ground: how many blades to a unit, side by side, and how deep it is. */
const [CROWD, DEEP] = [105, 0.036];
/** The most clumps there can be to a square unit. */
export const TURF_MOST = 1100;
/** How many clumps to a square unit, so far off. The shader below must say the same. */
export const turfThick = (away: number): number => Math.min(TURF_MOST, 2000 * Math.max(away, 0.1) ** -1.5);

/** One corner of a clump. `aB` is its blade's own: where in the clump it stands, which way it leans, and how tall it is. */
export const turfBlade = (length: string, tint: string, fallen: string): string => `${length}
  float R=distance(xz,cameraPosition.xz), some=1.-smoothstep(.42,.85,kept);
  float want=min(${TURF_MOST}.,2000.*pow(max(R,.1),-1.5))*(1.-smoothstep(${TURF_ENDS[0]}.,${TURF_ENDS[1]}.,R))*uThick*some*rooted*
    mix(1.,${SPARSE},${MOWED}), rank=aP.z*${TURF_MOST}.;
  bool cut=fract(aP.w*5.3+aB.w)<${MOWED};
  float t=cut?1.-position.y:position.y;
  vec3 P=vec3(0.,-999.,0.);
  vG=vec4(0.);
  vTint=vec3(0.);
  if(rank<want&&len>.04){
  float come=smoothstep(0.,.8,(want-rank)/want), v=fract(aP.w+aB.w*7.3), cl=gn(xz*3.);
  float h=(cut?(.016+.06*len)*mix(.84,1.1,aB.w)*mix(.9,1.1,cl):(.02+.075*len)*mix(.7,1.25,aB.w)*mix(.85,1.15,cl))*mix(.8,1.,come);
  float turn=aP.w*6.2832+aB.z, w=mix(cut?.0032:.0046,cut?.02:.018,smoothstep(1.,11.,R))*come*(cut?mix(1.,uWide,.6*smoothstep(1.,6.,R)):uWide)*mix(.8,1.2,v);
  float straight=smoothstep(.5,${TURF_BENT},R), along=cut?1.:mix(t,1.,straight); // straight before it is drawn with fewer corners
  w*=cut?t:1.-pow(t,mix(2.5,1.,straight));
  vec2 dir=vec2(cos(turn),sin(turn));
  vec2 bd=dir*(cut?mix(.15,.6,v):mix(.25,.8,v))+WIND*G*(.035+.012*sin(uTime*3.+xz.x*4.+xz.y*3.));
  if(R<4.){
  vec3 ft=parted(xz);
  bd+=ft.xy*.35;
  h*=1.-.3*ft.z;
  }
  vec2 to=(xz-cameraPosition.xz)/max(R,.01);
  vec3 sd=normalize(vec3(-to.y,0.,to.x)*smoothstep(.1,1.4,R)+vec3(-dir.y,0.,dir.x)*.6);
  P=vec3(xz.x-modelMatrix[3].x,ground(xz)-.006,xz.y-modelMatrix[3].z)+vec3(bd.x*along,1.-.2*dot(bd,bd)*along,bd.y*along)*t*h+sd*position.x*w;
  vG=vec4(position.x,cut?.45+.27*t:.42+.4*t,G*.1,aP.w);
  if(cut) v=mix(.5,v,.4); // a lawn is all of one kind
  ${tint}
  float leaves=(1.-own.a)*uAutumn;
  if(leaves>.01){${fallen}
  }
  }
  vTint=mix(vTint,vec3(.9,.92,.95),uSnow*.55);
  objectNormal=vec3(0.,1.,0.);`;

/** The pile of a lawn, drawn into the ground: thousands of cropped blades that cost no triangles. It looks down between
 *  them from the top, a layer at a time, until it meets one. The higher up that is, the more light it has. */
export const PILE = `
  float close=turf*${MOWED}*(1.-smoothstep(.3,.75,fwidth(vW.x*${CROWD}.)+fwidth(vW.z*${CROWD}.)));
  if(close>0.){
  vec3 up=cameraPosition-vW;
  vec2 slope=up.xz/max(up.y,.05);
  slope*=min(1.,1.5/max(length(slope),.01));
  vec2 lie=vec2(vW.x*.8+vW.z*.6,vW.z*.8-vW.x*.6)+vec2(gn(vW.xz*5.),gn(vW.zx*5.+9.))*.045; // or they would stand in rows
  slope=vec2(slope.x*.8+slope.y*.6,slope.y*.8-slope.x*.6);
  float soft=.72+.4*gn(vW.xz*11.), met=0., tone=.5;
  for(int k=0;k<8;k++){
    float high=1.-float(k)/8.;
    vec2 q=(lie+slope*high*${DEEP})*${CROWD}., cell=floor(q);
    float own=gh(cell), other=gh(cell+31.);
    vec2 off=fract(q)-.5-(vec2(own,other)-.5)*(.35+.4*high); // each leans a little, its own way
    off*=vec2(1.25-.5*own,.75+.5*own);
    if(high<soft*(.7+.42*other)&&dot(off,off)<.17){ met=high; tone=own; break; }
  }
  diffuseColor.rgb*=mix(1.,mix(.72,1.62,met)*mix(.88,1.1,tone),close);
  }`;
