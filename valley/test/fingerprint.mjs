// Prints one short code for every part of a place's layout. Two runs that print
// the same codes built exactly the same land, homes, trees and animals.
import './browserless.mjs';
import { createHash } from 'node:crypto';
const code = (o) => createHash('sha1').update(o instanceof Float32Array ? Buffer.from(o.buffer) : JSON.stringify(o)).digest('hex').slice(0, 12);
const at = (n) => import(`../src/${n}.js`), L = await at('land'), V = await at('village'), T = await at('tea'), W = await at('woods'), H = await at('haunts'), G = await at('lights'), B = await at('boats'), K = await at('track');
console.log(JSON.stringify({ height: code(L.H), rail: code(L.dRail), path: code(L.dPath), home: code(L.dHome), water: code(L.dWater), homes: code(V.HOMES), garden: code(V.GARDEN), fences: code(V.FENCES.map((f) => f.pts)), station: V.STATION, bushes: code(T.BUSHES), trees: code(W.all), haunts: code(H.HAUNTS), swarms: code(G.SWARMS), fleet: code(B.FLEET.map((f) => [f.kind, f.v, f.r, f.len])), jetty: code(B.JETTY), mouths: K.MOUTHS, loop: K.LOOP }, null, 1));
