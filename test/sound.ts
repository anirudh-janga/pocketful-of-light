import { firnmere } from '../src/map/firnmere.ts';
import { Land } from '../src/map/land.ts';
import { mix } from '../src/lib/numbers.ts';
import { mixOf } from '../src/sound/mix.ts';
import { lakeAt, side, voices, waterAt } from '../src/sound/water.ts';
import type { Water } from '../src/sound/water.ts';
import { between, must } from './say.ts';
// Running water, heard in the real valley: loud on the bank, gone in the meadow, and always from where it is.
const land = new Land(firnmere);
const all = voices(land.streams, firnmere.lake);
const EAR = 0.55;
const hear = (x: number, z: number): Water => waterAt(all, x, land.at(x, z) + EAR, z);

for (const { name, spots } of land.streams) {
  const k = Math.floor(spots.length * 0.4);
  const [a, b] = [spots[k], spots[k + 1]];
  const long = Math.hypot(b.x - a.x, b.z - a.z);
  const [dx, dz] = [-(b.z - a.z) / long, (b.x - a.x) / long]; // square to the stream
  const away = [a.half + 0.5, 5, 10, 20, 40].map((d) => waterAt(all, a.x + dx * d, a.y + EAR, a.z + dz * d));
  between(`${name} fills your ears on its bank`, away[0].loud, 0.4, 1);
  must(`${name} grows softer with every step away`, away.every((w, i) => !i || w.loud < away[i - 1].loud), away.map((w) => w.loud.toFixed(2)).join());
  between(`${name} can hardly be heard from 120 metres`, away[4].loud, 0, 0.06);
  const w = away[1];
  must(`${name} is heard from where it is`, -(w.x * dx + w.z * dz) > 0.3, `${w.x.toFixed(2)}, ${w.z.toFixed(2)}`);
}
// The kept distances stop at 8 units, so the whole valley used to hear a stream that was not there.
const [sx, sz] = firnmere.views.find((v) => v.id === 'arrive')!.at;
const station = mixOf({ hour: 13, stars: 0, toLake: firnmere.lake(sx, sz), stream: hear(sx, sz).loud, high: land.at(sx, sz) + EAR,
  time: 0, inside: false, winter: 0, ice: 0 });
between('there is no stream at the station, 150 metres from the nearest', station.stream, 0, 0.03);

// ---- nothing jumps as you walk or are carried through it, not even where one bend takes over from another
const STRIDE = 0.05; // units, 15 centimetres: a jump stays as large however short the step, and a swell does not
let [jump, turn] = [0, 0];
for (const { line } of land.lanes) {
  for (let i = 1; i < line.length; i++) {
    const [[ax, az], [bx, bz]] = [line[i - 1], line[i]];
    const steps = Math.ceil(Math.hypot(bx - ax, bz - az) / STRIDE);
    let before = hear(ax, az);
    for (let k = 1; k <= steps; k++) {
      const now = hear(mix(ax, bx, k / steps), mix(az, bz, k / steps));
      jump = Math.max(jump, Math.abs(now.loud - before.loud));
      turn = Math.max(turn, Math.hypot(now.x - before.x, now.z - before.z) * now.loud);
      before = now;
    }
  }
}
between('the most that running water swells in 15 centimetres along any lane', jump, 0, 0.03);
between('and the most that it moves about you', turn, 0, 0.05);

// ---- left is left
const north = [0, -1] as const; // looking north, east is on your right
const near = (a: number, b: number): boolean => Math.abs(a - b) < 1e-9;
const east = side({ x: 1, z: 0 }, north);
must('water in the east is on your right when you look north', near(east.right, 1) && near(east.behind, 0));
must('and on your left when you turn round', near(side({ x: 1, z: 0 }, [0, 1]).right, -1));
must('water in the south is behind you', near(side({ x: 0, z: 1 }, north).behind, 1) && near(side({ x: 0, z: 1 }, north).right, 0));
must('water all around you is on neither side', near(side({ x: 0, z: 0 }, north).right, 0));
const { x, z } = lakeAt(firnmere.lake, sx, sz);
must('the lake lies east of the station', x > 0.5 && Math.abs(z) < x, `${x.toFixed(2)}, ${z.toFixed(2)}`);
