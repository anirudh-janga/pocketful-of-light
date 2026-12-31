import fs from 'node:fs';
import type { Carving } from '../src/core/carved.ts';
import { must } from './say.ts';
// The shapes that Blender made: small, whole, and each with the script that makes it again.
const folder = 'src/things/shapes/';
const drawn = fs.readdirSync('src/things').filter((f) => f.endsWith('.ts'));
for (const f of drawn) {
  must(`${f} fetches shapes only when they are needed`, !/^import .*\.\/shapes\//m.test(fs.readFileSync(`src/things/${f}`, 'utf8')));
}
const MOST = 60; // KB, for all levels and variants of one thing
for (const file of fs.readdirSync(folder)) {
  const text = fs.readFileSync(folder + file, 'utf8');
  const { madeBy, step, variants } = JSON.parse(text) as Carving;
  must(`${file} has its script`, fs.existsSync(madeBy), madeBy);
  must(`${file} is at most ${MOST} KB`, text.length <= MOST * 1024, `${(text.length / 1024).toFixed(0)} KB`);
  const parts = variants.flatMap((v) => v.parts);
  must(`${file} is whole`, step > 0 && parts.length > 0 && parts.every(({ points, normals, faces }) =>
    points.length === normals.length && faces.length % 3 === 0 && faces.every((k) => k >= 0 && k * 3 < points.length)));
}
