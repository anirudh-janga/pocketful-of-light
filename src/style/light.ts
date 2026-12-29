import * as THREE from 'three';
// Everything that is lit reads the light from here, so one hour of the day is the same
// for grass, water, houses and foxes. Only sky.ts and season changes write to it.
const u = <T>(value: T): { value: T } => ({ value });
const c = (hex: string): { value: THREE.Color } => u(new THREE.Color(hex));

/** A line so far west that no land lies beyond it. */
export const NO_SOD = -1e4;

export const light = {
  uSun: u(new THREE.Vector3(0.5, 0.7, 0.4)), uSunC: c('#fff'), uSky: c('#88a'), uGnd: c('#665'),
  uFog: c('#cde'), uFogD: u(0.0045), uTime: u(0), uWide: u(1), uThick: u(1),
  uLit: c('#fff'), uShade: c('#9bd'), uZen: c('#48c'), uHor: c('#cde'), uStar: u(0), uMist: u(0),
  uSunP: u(new THREE.Vector3(0, 1, 0)), uMoonP: u(new THREE.Vector3(0, 1, 0)), uMoon: u(0),
  uGlow: c('#000'), uLamp: u(0), uAurora: u(0),
  uFeet: u(Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 0, 1))),
  // where sod lies: beside lanes and homes (0 or 1); and west of a line along z, at x, going over
  // into meadow across so many units. The open world has none yet: only the catalogue lays it.
  uSod: u(new THREE.Vector3(0, NO_SOD, 1)),
  // the year: each goes from 0 to 1
  uSpring: u(0), uAutumn: u(0), uSnow: u(0),
  // how many of the leaves have fallen, and how much of still water is frozen
  uFall: u(0), uIce: u(0),
};
export type Light = typeof light;

const change = (chunk: 'shadowmap_pars_fragment' | 'lights_lambert_pars_fragment', from: string, to: string): void => {
  const text = THREE.ShaderChunk[chunk];
  if (!text.includes(from)) throw new Error(`Three.js has changed: ${chunk}`);
  THREE.ShaderChunk[chunk] = text.replace(from, () => to);
};
// Shadows. Their picture is made of dots, and those must not show as teeth along an edge. So
// each spot looks at many of them round it, and the soft edge that gives is drawn clear again.
// No random grain, which stayed with the screen and crawled over the land as you moved.
// Shadows fade before the edge of the area they are drawn in, so none stops in view.
const LOOKS = 12;
const WIDE = '2.0'; // dots
const five = /shadow = \(\s*texture\( shadowMap, vec3\( shadowCoord\.xy \+ vogel[\s\S]*?\) \* 0\.2;/.exec(THREE.ShaderChunk.shadowmap_pars_fragment);
if (!five) throw new Error('Three.js has changed: its soft shadows');
change('shadowmap_pars_fragment', five[0], `shadow = 0.0;
  for ( int i = 0; i < ${LOOKS}; i ++ ) {
    shadow += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( i, ${LOOKS}, phi ) * radius * ${WIDE}, shadowCoord.z ) );
  }
  shadow = smoothstep( 0.2, 0.8, shadow / ${LOOKS}.0 );
  vec2 inside = min( shadowCoord.xy, 1.0 - shadowCoord.xy );
  shadow = mix( 1.0, shadow, smoothstep( 0.0, 0.16, min( inside.x, inside.y ) ) );`);
change('shadowmap_pars_fragment', 'interleavedGradientNoise( gl_FragCoord.xy ) * PI2', '0.6');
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
