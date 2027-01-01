import { CLIPPINGS, MOWED } from './turf.ts';
// Marks on the ground, dot by dot. Close by: earth, pebbles, lanes, ballast, tufts, flowers.
export const NEAR_MARKS = `
  vec2 wp=vec2(vW.x+vW.z*.35,vW.y*1.3+vW.z*.8);
  float pa=smoothstep(.42,.58,gn(wp*.9)+(gn(wp*4.)-.5)*.5*fine(wp*4.)),pb=smoothstep(.52,.62,gn(wp*2.3+
    7.)+(gn(wp*9.)-.5)*.35*fine(wp*9.));
  diffuseColor.rgb*=mix(.95,1.04,pa)*mix(1.,.95,pb);
  float gr=smoothstep(.0,.06,diffuseColor.g-diffuseColor.r*.98);
  vec4 map=texture2D(tMap,landUv(vW.xz));
  float kept=texture2D(tKept,landUv(vW.xz)).r;
  diffuseColor.rgb+=vec3(.07,.075,.025)*gust(vW.xz)*gr*(1.-uSnow)*mix(.2,1.,smoothstep(.35,.85,kept)); // short grass hardly moves
  float e=(gn(vW.xz*3.)-.5)*.3, lane=edges(vW.xz).x;
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.6,.46,.29)*mix(.86,1.08,gn(vW.xz*7.)),smoothstep(.4,.375,lane+(gn(vW.xz*22.)-.5)*.03));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.45,.38)*mix(.8,1.12,mix(.5,smoothstep(.35,.65,gn(vW.xz*
    26.)),fine(vW.xz*26.))),smoothstep(1.0,.86,map.g*8.+e*.6));
  // what the eye makes of a meadow from far off: tufts, darker hollows, and specks of flowers
  float DD=distance(cameraPosition,vW), fd=smoothstep(14.,55.,DD), pth=smoothstep(.4,.7,map.r*8.)*
    smoothstep(.9,1.2,map.g*8.), f1=smoothstep(110.,45.,DD), f2=smoothstep(330.,140.,DD);
  vec2 X=vW.xz+vec2(vW.y*.35,vW.y*.2);
  float tf=(smoothstep(.38,.62,gn(X*vec2(4.2,6.)))-.5)*.3*f1*fine(X*6.)+(smoothstep(.4,.6,gn(X*1.7)*.7+
    mix(.5,gn(X*4.6),fine(X*4.6))*.3)-.5)*.26*f2*fine(X*1.7)+(smoothstep(.35,.65,gn(X*.42)*.65+gn(X*
    1.1)*.35)-.5)*.3;
  diffuseColor.rgb*=1.+gr*pth*tf*mix(.3,1.,fd);
  // close by the ground is seen between the blades: in their shade, and darkest between the tufts
  float below=gr*smoothstep(.38,.41,lane)*(1.-smoothstep(2.,9.,DD))*smoothstep(.1,.5,map.a)*(1.-smoothstep(.1,.8,uSnow))*(1.-${MOWED});
  float hollow=mix(.5,.72,smoothstep(1.5,5.,distance(vW.xz,cameraPosition.xz))); // right at your feet a gap is deep shade
  if(below>0.) diffuseColor.rgb*=mix(1.,hollow+.1*(1.-smoothstep(0.,.16,tuft(vW.xz,MEADOW_TUFT).z)),below);
  // short grass does not hide the ground, so the ground itself is drawn as grass: fine blades, lying every way
  float turf=gr*smoothstep(.75,.35,kept)*smoothstep(.03,.1,map.a)*smoothstep(.38,.41,lane)*smoothstep(1.,1.3,map.g*8.)*(1.-smoothstep(9.,22.,DD))*(1.-uSnow);
  if(turf>0.){
  vec2 one=vec2(vW.x*.8+vW.z*.6,vW.z*.8-vW.x*.6)*vec2(42.,150.), two=vec2(vW.x*.6-vW.z*.8,vW.z*.6+vW.x*.8)*vec2(42.,150.);
  float nap=mix(gn(one),gn(two),smoothstep(.42,.58,gn(vW.xz*7.+4.)))-.5;
  diffuseColor.rgb*=1.+turf*(nap*mix(.24,.5,smoothstep(.6,1.8,DD))*mix(1.,smoothstep(3.,6.,DD),${MOWED})*fine(one)+(gn(vW.xz*9.)-.5)*.14);
  }
  ${CLIPPINGS}
  vec2 fc=floor(X*1.9),fp=fract(X*1.9)-.5-(vec2(gh(fc+3.),gh(fc+8.))-.5)*.5;
  float pn=gn(X*.11+20.),kind=floor(gn(X*.07+51.)*5.99);
  vec3 fl=kind<2.?vec3(.95,.93,.86):kind<3.?vec3(.95,.72,.1):kind<4.?vec3(.8,.09,.06):vec3(.16,.26,.8);
  // yellow ones from spring on, the others in summer, and none once it is cold
  float open=clamp(1.-uAutumn-uSnow-uSpring*(kind>1.5&&kind<2.5?0.:1.),0.,1.);
  diffuseColor.rgb=mix(diffuseColor.rgb,fl,open*gr*pth*smoothstep(.74,.88,abs(normalize(cross(dFdx(vW),
    dFdy(vW))).y))*smoothstep(48.,64.,DD)*smoothstep(190.,110.,DD)*smoothstep(28.,20.,vW.y)*mix(.42*
    smoothstep(.42,.7,pn)*.2,step(1.-.42*smoothstep(.42,.7,pn),gh(fc))*smoothstep(.3,.2,length(fp)),
    fine(X*3.8))*.85);
  // sand and earth: ripples, pebbles, and a wet dark edge by the lake
  float sd=(1.-gr)*smoothstep(1.05,1.25,diffuseColor.r/max(diffuseColor.b,.001))*step(diffuseColor.r,
    diffuseColor.g*2.2);
  diffuseColor.rgb*=1.+sd*((gn(X*vec2(3.,11.))-.5)*.16+(gn(X*23.)-.5)*.2*fine(X*23.)*smoothstep(40.,12.,
    DD));
  vec2 pc=floor(X*6.);
  float pr=length(fract(X*6.)-.5-(vec2(gh(pc),gh(pc+5.))-.5)*.4);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.39,.36)*mix(.7,1.25,gh(pc+9.)),sd*step(.86,gh(pc+2.))*
    smoothstep(.27,.2,pr)*smoothstep(46.,18.,DD)*.8);
  diffuseColor.rgb*=mix(1.,.74,sd*smoothstep(.17,.06,vW.y)*smoothstep(-.4,-.1,vW.y));
  diffuseColor.rgb*=1.+vec3(1.9,1.05,.35)*uLamp*uHomes*pow(smoothstep(3.4,0.,map.b*8.),2.);
  // the year: grass goes gold in autumn, and snow lies on whatever is flat
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.42,.98,.66),uAutumn*gr*.75);
  // and fallen leaves lie under the trees they came from
  float under=(1.-texture2D(tCol,landUv(vW.xz)).a)*uAutumn*pth;
  float told=fine(X*9.);
  if(under>.01){ // only where some have come down: an iPhone seems to have drawn a few on summer lawns
  vec2 lc=floor(X*9.);
  float one=step(gh(lc)+.001,under*.6)*smoothstep(.5,.3,length(fract(X*9.)-.5));
  diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.72,.4,.07),vec3(.6,.17,.05),step(.6,gh(lc+3.))),mix(under*.3,one,told));
  }
  float dull=dot(diffuseColor.rgb,vec3(.3,.55,.15));
  diffuseColor.rgb=mix(diffuseColor.rgb,dull*vec3(1.12,.98,.74),uSnow*gr*.85);
  float level=abs(normalize(cross(dFdx(vW),dFdy(vW))).y);
  float lies=uSnow*smoothstep(.5,.68,level+(gn(vW.xz*.9)-.5)*.16)*smoothstep(-.05,.12,vW.y);
  lies*=mix(1.,.45,smoothstep(1.2,.7,map.g*8.));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.95,.99)*(.95+.07*gn(vW.xz*.8))*(1.+(gn(vW.xz*vec2(1.1,3.4)+gn(vW.xz*.5)*2.)-
    .5)*.075*fine(vW.xz*3.4)*smoothstep(60.,15.,DD)),lies);`;
/** Far off: pasture, woods, rock, snow and glacier, crisp however far you zoom. */
export const FAR_MARKS = `
  vec3 no=normalize(vNo);
  vec2 w=vW.xz;
  float n1=gn(w*.045)*.5+gn(w*.13+3.)*.3+gn(w*.41+vW.y*.05)*.2, n2=gn(vec2(w.x*.35+w.y*.2,vW.y*.09))*.6+
    gn(vec2(w.x*.9-w.y*.6,vW.y*.22))*.4, st=no.y+(n2-.5)*.34;
  vec3 past=mix(vec3(.21,.38,.12),vec3(.33,.47,.16),smoothstep(.42,.56,n1));
  past=mix(past,vec3(.07,.2,.1),smoothstep(.5,.54,gn(w*.09+9.)*.6+gn(w*.5)*.4)*smoothstep(46.,24.,vW.y));
  vec3 rock=mix(vec3(.2,.215,.29),vec3(.36,.35,.39),smoothstep(.4,.62,n2));
  rock=mix(rock,vec3(.46,.42,.4),smoothstep(.62,.7,n2)*.7);
  float ly=vW.y+(gn(w*.09)-.5)*16., cr=gn(vec2(w.x*.8+w.y*.5,vW.y*.16))*.5+gn(vec2(w.x*2.1-w.y*1.3,vW.y*
    .5))*.5;
  rock*=mix(.72,1.12,smoothstep(.36,.58,cr))*mix(.86,1.06,smoothstep(.3,.6,gn(vec2(ly*.55,n1*4.))));
  float wd=mix(.5,gn(w*.62),fine(w*.62))*.6+mix(.5,gn(w*1.9),fine(w*1.9))*.4;
  past*=mix(.8,1.12,smoothstep(.38,.6,wd));
  vec3 c=mix(past,rock,max(smoothstep(.7,.6,st),smoothstep(34.,46.,vW.y+0.+(n1-.5)*26.)));
  float sn=smoothstep(46.,54.,vW.y+6.+(n1-.5)*34.)*smoothstep(.5,.55,st+smoothstep(60.,130.,vW.y)*.2);
  float cz=gn(vec2(w.x*.3+w.y*.22,vW.y*.07+w.y*.1))*.6+gn(vec2(w.x*.9-w.y*.5,vW.y*.2))*.4;
  vec3 snow=mix(vec3(.97,.965,.95),vec3(.72,.8,.92),smoothstep(.5,.62,cz)*.55);
  snow=mix(snow,vec3(.6,.66,.78),smoothstep(.66,.7,cr)*.35);
  sn=max(sn,uSnow*smoothstep(.42,.6,st));
  c=mix(c,c*vec3(1.5,.92,.6),uAutumn*.55*smoothstep(40.,16.,vW.y));
  c=mix(c,snow,sn);
  // the glacier: snow above, and blue where it is cracked across
  float gl=smoothstep(.1,.5,vIce);
  float split=smoothstep(.56,.68,gn(vec2(w.x*.12,w.y*.5+gn(w*.16)*3.)));
  vec3 frozen=mix(vec3(.9,.94,.96),vec3(.42,.68,.8),split*.75);
  diffuseColor.rgb=mix(c,frozen,gl*(1.-uSnow*.5));`;
