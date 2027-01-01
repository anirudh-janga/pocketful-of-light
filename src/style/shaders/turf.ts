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
/** How many units of ground one side of the picture of a lawn covers (clippings.ts). */
const COVERS = 0.32;
/** The most clumps there can be to a square unit. Nine blades each: some 8000 blades to a square metre. */
export const TURF_MOST = 8000;
const [THICK, THINS] = [5200, 2] as const;
/** How many clumps to a square unit, so far off. The shader below says the same. What is further off is seen at a
 *  lower angle, where blades hide each other, so they can be fewer and the ground is no less covered. */
export const turfThick = (away: number): number => Math.min(TURF_MOST, THICK * Math.max(away, 0.1) ** -THINS);
/** Half as wide as a blade is: about 6 mm across at your feet, where a real one has 3 or 4, and never finer than the screen can show. */
export const TURF_WIDE = 0.0011;
const BLADE_WIDE = `${TURF_WIDE}*max(1.,away)`;

/** One corner of a clump. `aB` is its blade's own: where in the clump it stands, which way it leans, and how tall it is. */
export const turfBlade = (length: string, tint: string, fallen: string): string => `${length}
  float R=distance(xz,cameraPosition.xz), some=1.-smoothstep(.42,.85,kept);
  float want=min(${TURF_MOST}.,${THICK}.*pow(max(R,.1),-${THINS.toFixed(1)}))*(1.-smoothstep(${TURF_ENDS[0]}.,${TURF_ENDS[1]}.,R))*uThick*some*rooted,
    rank=aP.z*${TURF_MOST}.;
  bool cut=fract(aP.w*5.3+aB.w)<${MOWED};
  float t=cut?1.-position.y:position.y;
  vec3 P=vec3(0.,-999.,0.);
  vG=vec4(0.);
  vTint=vec3(0.);
  if(rank<want&&len>.04){
  float come=smoothstep(0.,.8,(want-rank)/want), v=fract(aP.w+aB.w*7.3), cl=gn(xz*3.)*.5+gn(xz*16.)*.5; // and it grows in small tufts
  float h=(cut?(.014+.06*len)*mix(.7,1.1,aB.w)*mix(.75,1.25,cl):(.014+.075*len)*mix(.7,1.25,aB.w)*mix(.85,1.15,cl))*mix(.8,1.,come);
  float turn=mix(aP.w*6.2832+aB.z,gn(xz*.9+vec2(7.,0.))*7.+aP.w*1.2+aB.w,smoothstep(.22,.45,kept)), // longer blades lie as their neighbours do
    away=distance(vec3(xz.x,ground(xz),xz.y),cameraPosition), w=${BLADE_WIDE}*(cut?1.:mix(1.,2.6,smoothstep(.22,.6,kept)))*come*uWide*mix(.8,1.2,v);
  w*=cut?t:1.-t;
  vec2 dir=vec2(cos(turn),sin(turn));
  vec2 bd=dir*(cut?mix(.2,.9,v):mix(.25,.9,v))+WIND*G*(.035+.012*sin(uTime*3.+xz.x*4.+xz.y*3.));
  if(R<4.){
  vec3 ft=parted(xz);
  bd+=ft.xy*.35;
  h*=1.-.3*ft.z;
  }
  vec2 to=(xz-cameraPosition.xz)/max(R,.01);
  vec3 sd=normalize(vec3(-to.y,0.,to.x)*smoothstep(.1,1.4,R)+vec3(-dir.y,0.,dir.x)*.6);
  P=vec3(xz.x-modelMatrix[3].x,ground(xz)-.006,xz.y-modelMatrix[3].z)+vec3(bd.x,1.-.2*dot(bd,bd),bd.y)*t*h+sd*position.x*w;
  vG=vec4(position.x,cut?.4+.5*t:mix(.4,.55,smoothstep(.22,.5,kept))+.42*t,G*.1,aP.w);
  if(cut) v=mix(.5,v,.85); // light blades over dark ones, as in the photographs
  ${tint}
  float leaves=(1.-own.a)*uAutumn;
  if(leaves>.01){${fallen}
  }
  }
  vTint=mix(vTint,vec3(.9,.92,.95),uSnow*.55);
  objectNormal=vec3(0.,1.,0.);`;

/** A lawn close by, drawn into the ground from the picture in clippings.ts. It is read twice, turned and sized
 *  differently, and which of the two shows wanders, so that nobody sees it come round again. */
export const CLIPPINGS = `
  float mowed=turf*${MOWED};
  vec2 way=vW.xz/${COVERS.toFixed(2)}, wx=dFdx(way), wy=dFdy(way); // how fast it changes has to be asked outside the if
  if(mowed>0.){
  mat2 a=mat2(.8,-.6,.6,.8), b=mat2(.3,.8,-.8,.3);
  float one=textureGrad(tLawn,a*way,a*wx,a*wy).r, two=textureGrad(tLawn,b*way+.37,b*wx,b*wy).r;
  float lies=smoothstep(-.12,.12,(gn(vW.xz*1.7)-.5)*3.+two-one); // where they meet, the lighter blade lies on top
  diffuseColor.rgb*=1.+mowed*(mix(one,two,lies)-.5)*1.7;
  }`;
