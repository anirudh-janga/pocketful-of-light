import fs from 'node:fs';
import { shaped } from '../src/core/thing.ts';
import { things } from '../src/things/index.ts';
import { daylight, sunAt, tableHour, TILT } from '../src/style/hours.ts';
import { CLOSE, WIDE, shadesNear } from '../src/style/sky.ts';
import { light } from '../src/style/light.ts';
import { steady } from '../src/style/steady.ts';
import { lawnDots } from '../src/style/clippings.ts';
import { cross, dot, unit } from '../src/lib/matrix.ts';
import type { V3 } from '../src/lib/matrix.ts';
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
const PURE = ['paint', 'palette', 'hours', 'steady'];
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
    for (const shape of Object.values(await shaped(t, look, 1, 4))) {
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

// ---- shadows glide: the dots they are drawn with keep to their spots on the ground
for (const { reach, dots } of [WIDE, CLOSE]) {
  const SIZE = (2 * reach) / dots;
  const far = Math.min(10, reach); // units from you, or to the rim of the picture
  const axes = (hour: number): [side: V3, up: V3, sun: V3] => {
    const sun = sunAt(hour, TILT[1]);
    const side = unit(cross([0, 1, 0], sun));
    return [side, cross(sun, side), sun];
  };
  const FRAME = 24 / 720 / 60; // hours: a day of twelve minutes, far quicker than ours, so that a slip would show
  const you: V3 = [120, 4, -90]; // far from the middle of the valley
  let middle: V3 = you;
  let slip = 0;
  for (let k = 0, hour = 14; k < 1200; k++, hour += FRAME) {
    const spot: V3 = [you[0] + far * 0.8, 3, you[2] + far * 0.6]; // on the ground
    const lies = (at: number): number => {
      const [side, up, sun] = axes(at);
      middle = steady(middle, you, side, up, sun, SIZE);
      return dot([spot[0] - middle[0], spot[1] - middle[1], spot[2] - middle[2]], side) / SIZE;
    };
    const moved = lies(hour + FRAME) - lies(hour);
    slip = Math.max(slip, Math.abs(moved - Math.round(moved)));
  }
  between(`how far shadows ${reach} units wide slip on the ground in a frame while the sun moves, in dots`, slip, 0, 0.08);
  {
    const [side, up, sun] = axes(15);
    let worst = 0;
    let last = steady(you, you, side, up, sun, SIZE);
    for (let k = 0; k < 300; k++) {
      const next = steady(last, [you[0] + k * 0.013, you[1], you[2] + k * 0.02], side, up, sun, SIZE);
      for (const way of [side, up]) {
        const went = dot([next[0] - last[0], next[1] - last[1], next[2] - last[2]], way) / SIZE;
        worst = Math.max(worst, Math.abs(went - Math.round(went)));
      }
      last = next;
    }
    between('and they move with you by whole dots', worst, 0, 1e-6);
  }
}
between('how far behind a thing its shadow begins, in metres', WIDE.gap * 2 * 3, 0.03, 0.1);
between('and close to you', CLOSE.gap * 2 * 3, 0.005, 0.03);
// ---- the fine picture leaves out what cannot shade the ground near you, and nothing else
light.uSun.value.set(1, 1, 0).normalize();
light.uMiddle.value.set(100, 2, 50);
must('a thing beside you is in the fine picture', shadesNear(103, 2, 50, 1));
must('so is a tall tree far off towards the sun, whose shadow falls by you', shadesNear(130, 32, 50, 1));
must('one as far off to the side is not', !shadesNear(100, 2, 80, 1));

// ---- a mown lawn: its blades lie every way, and from far off it is no lighter or darker than the land under it
{
  const dots = lawnDots();
  const side = Math.sqrt(dots.length);
  between('how light a lawn is, taken together', dots.reduce((sum, v) => sum + v, 0) / dots.length, 0.49, 0.51);
  const change = (by: number): number => dots.reduce((sum, v, i) => sum + (v - dots[(i + by) % dots.length]) ** 2, 0) / dots.length;
  between('blades lie as much one way as the other', change(1) / change(side), 0.85, 1.18);
  between('and slantwise', change(side + 1) / change(side - 1), 0.85, 1.18);
  // no rows: beyond the width of a blade, no spot is like the spot a fixed way off
  const spread = dots.reduce((sum, v) => sum + (v - 0.5) ** 2, 0) / dots.length;
  const alike = [32, 40, 48, 64, 80, 100, 128].flatMap((k) => [change(k), change(k * side)]).map((c) => 1 - c / (2 * spread));
  must('nothing in it comes back at even steps', Math.max(...alike.map(Math.abs)) < 0.12, alike.map((a) => a.toFixed(2)).join());
}
