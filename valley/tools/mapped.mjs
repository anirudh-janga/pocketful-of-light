// Draws Edelbrook for the pixel map from its real land, and saves it, so the
// map looks the same from every place. Run after changing Edelbrook:
//   node valley/tools/mapped.mjs
import '../test/browserless.mjs';
import { writeFileSync } from 'node:fs';
const { hAt, field, dWater, X0, Z0, W, D } = await import('../src/land.js'), { railAt, inTunnel, LOOP } = await import('../src/track.js'), { HOMES } = await import('../src/village.js'), { noise, clamp } = await import('../src/util.js');
const K = 0.29, rx = 128 * K, ry = 108 * K, rows = [];
for (let y = -ry; y <= ry; y++) { let r = ''; for (let x = -rx; x <= rx; x++) { if (Math.hypot(x / rx, y / ry) > 0.98 + noise(x / 4, y / 4) * 0.1) { r += ' '; continue; } const wx = x / K, wz = y / K, h = hAt(wx, wz), s = h - hAt(clamp(wx - 5, X0, X0 + W), clamp(wz - 5, Z0, Z0 + D)); r += field(dWater, wx, wz) < 0.4 ? (h < -1.6 ? 's' : 'o') : h > 34 ? 't' : h > 24 ? 'r' : s > 1.5 ? 'p' : s < -1.6 ? 'w' : h > 13 ? 'l' : 'g'; } rows.push(r); }
const rails = []; for (let s = 0; s < LOOP; s += 2) { const p = railAt(s, {}); if (!inTunnel(s)) rails.push([Math.round(p.x * K), Math.round(p.z * K), Math.round(s / 2) % 4 ? 0 : 1]); }
const homes = HOMES.filter((h) => h.type !== 'hut').map((h) => [Math.round(h.x * K), Math.round(h.z * K), h.type === 'station' ? 'red' : h.type === 'teahouse' ? 'teal' : 'roof']);
writeFileSync(new URL('../src/isles/edelbrook/mapped.js', import.meta.url), `// Made by valley/tools/mapped.mjs. Do not edit by hand.\nexport const left = ${-rx}, top = ${-ry}, tiles = ${JSON.stringify(rows)};\nexport const rails = ${JSON.stringify(rails)};\nexport const homes = ${JSON.stringify(homes)};\n`);
