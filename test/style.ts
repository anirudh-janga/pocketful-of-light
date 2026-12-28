import fs from 'node:fs';
import { things } from '../src/things/index.ts';
import { daylight, tableHour, TILT } from '../src/style/hours.ts';
import { between, must } from './say.ts';
// The art style, as far as it can be judged without a picture: it stands alone, nobody else
// draws in a style of their own, and colours keep to its rules. check/style.cjs looks at pictures.
const files = (dir: string): string[] => fs.readdirSync(dir, { withFileTypes: true })
  .flatMap((f) => (f.isDirectory() ? files(`${dir}/${f.name}`) : [`${dir}/${f.name}`])).filter((f) => f.endsWith('.ts'));
const imports = (f: string): string[] => [...fs.readFileSync(f, 'utf8').matchAll(/from '([^']+)'/g)].map((m) => m[1]);

// ---- it can be lifted out: copy src/style and src/lib, and add Three.js
for (const f of files('src/style')) {
  for (const from of imports(f)) must(`${f} needs only three, lib and itself, not ${from}`, from === 'three' || /^\.\/|^(\.\.\/)+lib\//.test(from));
}
for (const f of files('src/lib')) for (const from of imports(f)) must(`${f} needs nothing outside lib, not ${from}`, from.startsWith('./'));
const PURE = ['paint', 'palette', 'hours'];
for (const f of PURE) must(`style/${f}.ts is numbers only`, !imports(`src/style/${f}.ts`).includes('three'));
for (const f of files('src')) {
  const [, folder] = f.split('/');
  if (folder === 'style') continue;
  for (const from of imports(f).filter((q) => q.includes('/style/'))) {
    const part = from.replace(/.*style\/|\.ts$/g, '');
    must(`${f} comes in by the front door, not ${from}`, part === 'index' || PURE.includes(part));
  }
  // ---- and nobody else draws in a style of their own
  const text = fs.readFileSync(f, 'utf8').replace(/new THREE\.ShadowMaterial/g, ''); // the catalogue's empty floor
  if (f !== 'src/catalogue/skies.ts') must(`${f} uses the style's materials`, !/new THREE\.\w+Material|gl_FragColor|onBeforeCompile|ShaderChunk/.test(text));
}

// ---- colours: never black, never harsh, so that pencil lines and shadows still show
for (const t of things().all()) {
  let [dark, harsh] = [1, 0];
  for (let look = 0; look < (t.looks?.length ?? 1); look++) {
    for (const shape of Object.values(t.recipe(look, 1, 4))) {
      for (const part of [shape.solid, shape.leaves]) {
        for (let i = 0; part && i < part.color.length; i += 3) {
          const c = [0, 1, 2].map((k) => part.color[i + k] ** (1 / 2.2));
          const [low, high] = [Math.min(...c), Math.max(...c)];
          dark = Math.min(dark, high);
          harsh = Math.max(harsh, high - low);
        }
      }
    }
  }
  between(`${t.id}: its darkest colour is not black`, dark, 0.12, 1);
  between(`${t.id}: its strongest colour is not harsh`, harsh, 0, 0.85);
}

// ---- light: shade is blue and never grey, night is blue and never black, and lamps know when it is dark
for (const tilt of TILT) {
  for (let hour = 0; hour < 24; hour += 0.5) {
    const d = daylight(hour, tilt);
    const when = `at ${hour} with the sun tilted ${tilt}`;
    must(`light from the sky is bluer than it is red ${when}`, d.sky[2] > d.sky[0]);
    must(`cloud shade is bluer than its lit side ${when}`, d.shade[2] / d.shade[0] > d.lit[2] / d.lit[0]);
    must(`the sky overhead is blue and not black ${when}`, d.zen[2] > d.zen[0] * 1.5 && d.zen[2] > 0.05);
    const h = tableHour(hour, tilt);
    if (h > 8 && h < 17) must(`lamps are out ${when}`, d.lamp < 0.3);
    if (h < 5 || h > 20) must(`lamps are lit ${when}`, d.lamp > 1.5);
  }
}
