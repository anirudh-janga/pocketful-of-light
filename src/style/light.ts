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
// Shadows. Their picture is made of dots, and those must not show as teeth along an edge. So
// each spot looks at many of them round it, and the soft edge that gives is drawn clear again.
// No random grain, which stayed with the screen and crawled over the land as you moved.
// There are two pictures (sky.ts): a wide one, and a finer one of what is near you, which goes over into the first
// little by little. Shadows fade before the edge of the wide one, so none stops in view.
const LOOKS = 12;
const FEWER = 6;
const WIDE = '2.0'; // dots
const five = /shadow = \(\s*texture\( shadowMap, vec3\( shadowCoord\.xy \+ vogel[\s\S]*?\) \* 0\.2;/.exec(THREE.ShaderChunk.shadowmap_pars_fragment);
if (!five) throw new Error('Three.js has changed: its soft shadows');
change('shadowmap_pars_fragment', five[0], `shadow = 0.0;
  for ( int i = 0; i < LOOKS; i ++ ) {
    shadow += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( i, LOOKS, phi ) * radius * ${WIDE}, shadowCoord.z ) );
  }
  shadow = smoothstep( 0.2, 0.8, shadow / float( LOOKS ) );`);
THREE.ShaderChunk.shadowmap_pars_fragment = `#define LOOKS ${LOOKS}\n${THREE.ShaderChunk.shadowmap_pars_fragment}`;
/** For a phone. Only before the first picture: the materials are made with it. */
export const lookLess = (): void => {
  THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace(`#define LOOKS ${LOOKS}`, `#define LOOKS ${FEWER}`);
};
change('shadowmap_pars_fragment', 'interleavedGradientNoise( gl_FragCoord.xy ) * PI2', '0.6');
const SOFT = '0.4';
const look = (k: number, soft: string): string => `getShadow( directionalShadowMap[ ${k} ], directionalLightShadows[ ${k} ].shadowMapSize,
  1.0, directionalLightShadows[ ${k} ].shadowBias, ${soft}, vDirectionalShadowCoord[ ${k} ] )`;
THREE.ShaderChunk.shadowmap_pars_fragment += `
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
float within( vec2 at, float edge ) { vec2 far = min( at, 1.0 - at ); return smoothstep( 0.0, edge, min( far.x, far.y ) ); }
float sunShade() {
  float close = 0.0, shade = 1.0;
  #if NUM_DIR_LIGHT_SHADOWS > 1
  close = within( vDirectionalShadowCoord[ 1 ].xy, 0.1 );
  if ( close > 0.0 ) shade = ${look(1, SOFT)};
  #endif
  if ( close < 1.0 ) shade = mix( mix( 1.0, ${look(0, '1.0')}, within( vDirectionalShadowCoord[ 0 ].xy, 0.16 ) ), shade, close );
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
