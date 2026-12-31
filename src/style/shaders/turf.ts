// Short grass, as on a lawn: many small clumps of blades, packed close, that hardly move. A stem a
// third as long is far stiffer, so a gust that bends the meadow over only makes these tremble.
/** Between these, in units from you, it hands over to the blades of the meadow, which are too few close by. */
export const TURF_ENDS = [8, 12] as const;
/** Grass kept as short as this is lawn, and none of the meadow stands in it close by. */
export const LAWN = 0.36;
/** So near you, blades are bent; further off they are straight. */
export const TURF_BENT = 1.2;
/** The most clumps there can be to a square unit. */
export const TURF_MOST = 1100;
/** How many clumps to a square unit, so far off. The shader below must say the same. */
export const turfThick = (away: number): number => Math.min(TURF_MOST, 2000 * Math.max(away, 0.1) ** -1.5);

/** One corner of a clump. `aB` is its blade's own: where in the clump it stands, which way it leans, and how tall it is. */
export const turfBlade = (length: string, tint: string, fallen: string): string => `${length}
  float R=distance(xz,cameraPosition.xz), some=1.-smoothstep(.42,.85,kept);
  float want=min(${TURF_MOST}.,2000.*pow(max(R,.1),-1.5))*(1.-smoothstep(${TURF_ENDS[0]}.,${TURF_ENDS[1]}.,R))*uThick*some, rank=aP.z*${TURF_MOST}.;
  float t=position.y;
  vec3 P=vec3(0.,-999.,0.);
  vG=vec4(0.);
  vTint=vec3(0.);
  if(rank<want&&len>.04){
  float come=smoothstep(0.,.8,(want-rank)/want), v=fract(aP.w+aB.w*7.3), cl=gn(xz*3.);
  float h=(.02+.075*len)*mix(.7,1.25,aB.w)*mix(.85,1.15,cl)*mix(.8,1.,come);
  float turn=aP.w*6.2832+aB.z, w=mix(.0046,.018,smoothstep(1.,11.,R))*come*uWide*mix(.8,1.2,v);
  float straight=smoothstep(.5,${TURF_BENT},R), along=mix(t,1.,straight); // straight before it is drawn with fewer corners
  w*=1.-pow(t,mix(2.5,1.,straight));
  vec2 dir=vec2(cos(turn),sin(turn));
  vec2 bd=dir*mix(.25,.8,v)+WIND*G*(.035+.012*sin(uTime*3.+xz.x*4.+xz.y*3.));
  if(R<4.){
  vec3 ft=parted(xz);
  bd+=ft.xy*.35;
  h*=1.-.3*ft.z;
  }
  vec2 to=(xz-cameraPosition.xz)/max(R,.01);
  vec3 sd=normalize(vec3(-to.y,0.,to.x)*smoothstep(.1,1.4,R)+vec3(-dir.y,0.,dir.x)*.6);
  P=vec3(xz.x-modelMatrix[3].x,ground(xz)-.006,xz.y-modelMatrix[3].z)+vec3(bd.x*along,1.-.2*dot(bd,bd)*along,bd.y*along)*t*h+sd*position.x*w;
  vG=vec4(position.x,.42+.4*t,G*.1,aP.w);
  ${tint}
  float leaves=(1.-own.a)*uAutumn;
  if(leaves>0.){${fallen}
  }
  }
  vTint=mix(vTint,vec3(.9,.92,.95),uSnow*.55);
  objectNormal=vec3(0.,1.,0.);`;
