import * as THREE from 'three';
const C = (h) => new THREE.Color(h), u = (value) => ({ value });
// Everything that is lit by hand reads the light from here.
export const light = { uSun: u(new THREE.Vector3(0.5, 0.7, 0.4)), uSunC: u(C('#fff')), uSky: u(C('#88a')), uGnd: u(C('#665')), uFog: u(C('#cde')), uFogD: u(0.0045), uTime: u(0), uWide: u(1), uThick: u(1), uLit: u(C('#fff')), uShade: u(C('#9bd')), uZen: u(C('#48c')), uHor: u(C('#cde')), uStar: u(0), uMist: u(0), uSunP: u(new THREE.Vector3(0, 1, 0)), uMoonP: u(new THREE.Vector3(0, 1, 0)), uMoon: u(0), uGlow: u(C('#000')), uLamp: u(0), uAurora: u(0), uFeet: u(Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 0, 1))) };
// Shadows: no random grain, which stayed with the screen and crawled over the land as you moved,
// and they fade out before the edge of the area they are drawn in, so none appears or stops in view.
{
  const k = 'shadowmap_pars_fragment', grain = 'interleavedGradientNoise( gl_FragCoord.xy ) * PI2', end = ') * 0.2;';
  const chunk = THREE.ShaderChunk[k];
  if (!chunk.includes(grain) || !chunk.includes(end)) throw new Error('shadow chunk changed');
  const fade = `${end}
    vec2 inside = min( shadowCoord.xy, 1.0 - shadowCoord.xy );
    shadow = mix( 1.0, shadow, smoothstep( 0.0, 0.16, min( inside.x, inside.y ) ) );`;
  THREE.ShaderChunk[k] = chunk.replace(grain, '0.6').replace(end, fade);
}
// Drawn light: a clear edge between sunlit and shaded, then brighter the more a surface faces the sun.
{ const k = 'lights_lambert_pars_fragment', a = 'saturate( dot( geometryNormal, directLight.direction ) )', q = 'dot( geometryNormal, directLight.direction )'; if (!THREE.ShaderChunk[k].includes(a)) throw new Error('light chunk changed'); THREE.ShaderChunk[k] = THREE.ShaderChunk[k].replace(a, `smoothstep( 0.0, 0.3, ${q} ) * ( 0.56 + 0.44 * saturate( ${q} ) )`); }
