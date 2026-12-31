import * as THREE from 'three';
// Everything that is lit reads the light from here, so one hour of the day is the same
// for grass, water, houses and foxes. Only sky.ts and season changes write to it.
const u = <T>(value: T): { value: T } => ({ value });
const c = (hex: string): { value: THREE.Color } => u(new THREE.Color(hex));

export const light = {
  uSun: u(new THREE.Vector3(0.5, 0.7, 0.4)), uSunC: c('#fff'), uSky: c('#88a'), uGnd: c('#665'),
  uFog: c('#cde'), uFogD: u(0.0045), uTime: u(0), uWide: u(1), uThick: u(1),
  uLit: c('#fff'), uShade: c('#9bd'), uZen: c('#48c'), uHor: c('#cde'), uStar: u(0), uMist: u(0),
  uSunP: u(new THREE.Vector3(0, 1, 0)), uMoonP: u(new THREE.Vector3(0, 1, 0)), uMoon: u(0),
  uMiddle: u(new THREE.Vector3()), // where you are: shadows are drawn round it
  uGlow: c('#000'), uLamp: u(0), uAurora: u(0),
  uHomes: u(1), // how many of the homes have a lamp lit downstairs, 0 to 1: it falls on the ground round them
  uFeet: u(Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 0, 1))),
  // the year: each goes from 0 to 1
  uSpring: u(0), uAutumn: u(0), uSnow: u(0),
  // how many of the leaves have fallen, and how much of still water is frozen
  uFall: u(0), uIce: u(0),
  // the finest level leaves are drawn at, in the picture being drawn and in the wide picture of the shadows
  uFine: u(4), uShadeFine: u(4),
};
export type Light = typeof light;

type Chunk = 'shadowmap_pars_fragment' | 'lights_lambert_pars_fragment' | 'lights_fragment_begin' | 'shadowmask_pars_fragment';
const change = (chunk: Chunk, from: string, to: string): void => {
  const text = THREE.ShaderChunk[chunk];
  if (!text.includes(from)) throw new Error(`Three.js has changed: ${chunk}`);
  THREE.ShaderChunk[chunk] = text.replace(from, () => to);
};
// Shadows. Their picture is made of dots, and those must not show as teeth along an edge. So each spot asks the five
// by five dots round it, those further off for less, and takes the answer as it is: made clear again, an edge had
// ledges. Nine looks do, since each falls between four dots and the graphics chip mixes them (I. Castaño, 2013).
// Each look goes as deep as the surface itself does there, or a floor under a low sun would shade itself in stripes.
// No random grain, which stayed with the screen and crawled over the land as you moved.
// There are two pictures (sky.ts): a wide one, and a finer one of what is near you, which goes over into the first
// little by little. Shadows fade before the edge of the wide one, so none stops in view.
const look = (k: number): string => `shadeIn( directionalShadowMap[ ${k} ], directionalLightShadows[ ${k} ].shadowMapSize,
  vDirectionalShadowCoord[ ${k} ].xyz + vec3( 0.0, 0.0, directionalLightShadows[ ${k} ].shadowBias ), tilt${k} )`;
const tilt = (k: number): string => `vec2 tilt${k} = tiltOf( vDirectionalShadowCoord[ ${k} ].xyz );`;
THREE.ShaderChunk.shadowmap_pars_fragment += `
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
// how much deeper a surface lies across the picture; none where it is seen edge on, or asks from one spot only
vec2 tiltOf( vec3 at ) {
  vec3 x = dFdx( at ), y = dFdy( at );
  float all = x.x * y.y - x.y * y.x;
  if ( abs( all ) < 1e-13 ) return vec2( 0.0 );
  vec2 by = vec2( y.y * x.z - x.y * y.z, x.x * y.z - y.x * x.z ) / all;
  return clamp( by, -2.0, 2.0 );
}
float shadeIn( sampler2DShadow map, vec2 size, vec3 at, vec2 tilt ) {
  vec2 spot = at.xy * size + 0.5, corner = floor( spot ), part = spot - corner;
  vec3 wide = vec3( 4.0 - 3.0 * part.x, 7.0, 1.0 + 3.0 * part.x ), high = vec3( 4.0 - 3.0 * part.y, 7.0, 1.0 + 3.0 * part.y );
  vec3 u = vec3( ( 3.0 - 2.0 * part.x ) / wide.x - 2.0, ( 3.0 + part.x ) / 7.0, part.x / wide.z + 2.0 );
  vec3 v = vec3( ( 3.0 - 2.0 * part.y ) / high.x - 2.0, ( 3.0 + part.y ) / 7.0, part.y / high.z + 2.0 );
  at.z -= dot( abs( tilt ), 1.0 / size ); // each dot is as deep as its middle, so a slant is off by up to one of them
  float lit = 0.0;
  for ( int b = 0; b < 3; b ++ ) for ( int a = 0; a < 3; a ++ ) {
    vec2 to = ( corner - 0.5 + vec2( u[ a ], v[ b ] ) ) / size;
    lit += wide[ a ] * high[ b ] * texture( map, vec3( to, at.z + dot( to - at.xy, tilt ) ) );
  }
  return lit / 144.0;
}
float within( vec2 at, float edge ) { vec2 far = min( at, 1.0 - at ); return smoothstep( 0.0, edge, min( far.x, far.y ) ); }
/** from the wide picture alone */
float wideShade() {
  ${tilt(0)}
  return mix( 1.0, ${look(0)}, within( vDirectionalShadowCoord[ 0 ].xy, 0.16 ) );
}
float sunShade() {
  float close = 0.0, shade = 1.0;
  #if NUM_DIR_LIGHT_SHADOWS > 1
  close = within( vDirectionalShadowCoord[ 1 ].xy, 0.1 );
  ${tilt(1)}
  if ( close > 0.0 ) shade = ${look(1)};
  #endif
  ${tilt(0)}
  if ( close < 1.0 ) shade = mix( mix( 1.0, ${look(0)}, within( vDirectionalShadowCoord[ 0 ].xy, 0.16 ) ), shade, close );
  return shade;
}
#endif`;
// There is one sun, so only the first light is asked, and both pictures are read together.
for (const [chunk, many] of [['lights_fragment_begin', 'NUM_DIR_LIGHTS'], ['shadowmask_pars_fragment', 'NUM_DIR_LIGHT_SHADOWS']] as const) {
  change(chunk, `i < ${many};`, 'i < 1;');
  const asked = /getShadow\( directionalShadowMap.*\)(?= : 1\.0;)/.exec(THREE.ShaderChunk[chunk]);
  if (!asked) throw new Error(`Three.js has changed: ${chunk}`);
  change(chunk, asked[0], 'sunShade()');
}
// Drawn light: a clear edge between sunlit and shaded, then brighter the more it faces the sun.
const facing = 'dot( geometryNormal, directLight.direction )';
change('lights_lambert_pars_fragment', `saturate( ${facing} )`,
  `smoothstep( 0.0, 0.3, ${facing} ) * ( 0.56 + 0.44 * saturate( ${facing} ) )`);

type Compiled = Parameters<THREE.Material['onBeforeCompile']>[0];
type Side = 'vertexShader' | 'fragmentShader';
export type Change = readonly [side: Side, from: string, to: string];
/** Gives one of Three's materials marks of our own, and says so if Three has changed. */
export function adapt<M extends THREE.Material>(m: M, key: string, uniforms: Record<string, { value: unknown }>, changes: readonly Change[]): M {
  m.onBeforeCompile = (s: Compiled) => {
    Object.assign(s.uniforms, uniforms);
    for (const [side, from, to] of changes) {
      if (!s[side].includes(from)) throw new Error(`Three.js has changed: ${from}`);
      s[side] = s[side].replace(from, to);
    }
  };
  m.customProgramCacheKey = () => key;
  return m;
}
