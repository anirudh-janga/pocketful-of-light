import { KIND, YEAR } from '../src/style/paint.ts';
import { fallen } from '../src/style/year.ts';
import { things } from '../src/things/index.ts';
import { hare, hop } from '../src/things/hare.ts';
import { STILL, apply } from '../src/lib/matrix.ts';
import { mixOf } from '../src/sound/mix.ts';
import { yearOf } from '../src/sound/year.ts';
import { fresh, turnTo } from '../src/world/state.ts';
import { iceOn, towards, warmth } from '../src/world/weather.ts';
import { between, must } from './say.ts';
import { FLOWERS, JANUARY } from './standards.ts';
// The year goes round as it does outside: leaves fall, snow buries, cattle go in, ice comes and goes.
const all = things();
const amount = (id: string, look: number, season: number, ice = 0): number => all.get(id).about?.(look, { season, ice }) ?? 1;

// ---- trees that shed are bare in winter, and those that do not are green
for (const id of ['maple', 'birch', 'larch', 'spruce']) {
  const { solid, leaves } = all.get(id).recipe(0, 1, 4).tree;
  const years = new Set(Array.from({ length: leaves!.upTo[3] }, (_, k) => leaves!.grow[k * 3 + 2]));
  must(`${id} ${id === 'spruce' ? 'keeps its needles' : 'sheds every leaf'}`, !years.has(id === 'spruce' ? YEAR.turning : YEAR.evergreen));
  // whatever is green in a tree that sheds must go with the leaves
  let stays = 0;
  for (let k = 0; k < solid!.upTo[3]; k++) {
    const [r, g, b] = solid!.color.slice(k * 3, k * 3 + 3);
    if (g > r * 1.1 && g > b * 1.1 && solid!.kind[k] !== KIND.leafy) stays++;
  }
  if (id !== 'spruce') must(`nothing green is left in a bare ${id}`, stays === 0, `${stays} corners`);
}
must('no leaves are down in summer, and all in winter', fallen(1) === 0 && fallen(3) === 1);
between('the share of leaves down in the middle of autumn', fallen(2), 0.25, 0.6);
let jump = 0;
for (let s = 0; s < 4; s += 0.01) jump = Math.max(jump, Math.abs(fallen(s + 0.01) - fallen(s)));
between('leaves come down little by little', jump, 0, 0.02);

// ---- who is about, and when
const blooms = all.get('flowers').looks!.map((_, k) => k);
must('no wild flower is out in winter', blooms.every((k) => amount('flowers', k, 3) === 0));
must('all of them are out in summer', blooms.every((k) => amount('flowers', k, 1) === 1));
must('some, not all, are out in spring', new Set(blooms.map((k) => amount('flowers', k, 0))).size === 2);
for (const [id, { tallest, on = 0, months: [first, last] }] of Object.entries(FLOWERS)) {
  between(`${id} stands as high as we may draw it, for its real height`, (all.get(id).size.high! - on) / tallest, 0.5, 2.01); // on: the stone it grows on
  const out = [0, 1, 2, 3].filter((season) => amount(id, 1, season) === 1); // spring is March to May, and so on round
  must(`${id} flowers in its own months`, out.length > 0 && out.every((s) => s * 3 + 3 <= last && s * 3 + 5 >= first), out.join());
}
must('cattle are out from spring to autumn', [0, 1, 2].every((s) => amount('cow', 0, s) === 1));
must('and in the warm all winter', amount('cow', 0, 3) === 0);
must('the white hare is out only in winter', [0, 1, 2, 3].every((s) => amount('hare', 0, s) === (s === 3 ? 1 : 0)));
must('ducks leave a frozen lake', amount('duck', 0, 3, 1) === 0 && amount('duck', 0, 3, 0) === 1);
for (const t of all.all()) {
  for (let s = 0; t.about && s < 4; s += 0.01) {
    const by = Math.abs(t.about(0, { season: (s + 0.01) % 4, ice: 0 }) - t.about(0, { season: s, ice: 0 }));
    if (by > 0.06) must(`${t.id} does not come or go all at once, at ${s.toFixed(2)}`, false, `${by}`);
  }
}

// ---- how cold it is
let [sum, frozen, open, quick] = [0, 0, 0, 0];
const DAYS = 2000;
for (let d = 0; d < DAYS; d += 0.1) {
  const ice = iceOn(3, d);
  sum += warmth(3, d) * 0.1;
  if (ice > 0.95) frozen += 0.1;
  if (ice < 0.05) open += 0.1;
  quick = Math.max(quick, Math.abs(iceOn(3, d + 0.1) - ice));
}
between('a winter day is as cold as in Davos, in degrees', sum / DAYS, JANUARY.mean - 1.5, JANUARY.mean + 1.5);
between('the share of winter with the lake frozen over', frozen / DAYS, 0.2, 0.7);
between('and with none of it frozen', open / DAYS, 0.03, 0.3);
between('ice comes and goes slowly: the most in a tenth of a day', quick, 0, 0.12);
must('the lake never freezes in another season', [0, 1, 2].every((s) => iceOn(s as 0 | 1 | 2, 7.3) === 0));
must('the first winter you see has ice', iceOn(3, 0.4) > 0.6, `${iceOn(3, 0.4)}`);
must('ice stops where it should', towards(0.2, 0.3, 1) === 0.3 && towards(0.3, 0.3, 0) === 0.3 && towards(0, 1, 0.25) === 0.25);
const s = fresh(0, 0, 0);
turnTo(s, 22);
turnTo(s, 5);
must('after night comes the next day', s.day === 1);

// ---- what you hear
const heard = { hour: 23, stars: 1, toLake: 0, stream: 0, high: 3, time: 0, inside: false, year: yearOf(3, -5, 1) };
must('frogs sleep through the winter', mixOf(heard).night === 0 && mixOf({ ...heard, year: yearOf(0, 10, 0) }).night > 0.3);
must('no dawn chorus in winter', mixOf({ ...heard, hour: 6.5, stars: 0 }).dawn === 0);

// ---- the hare leaves the ground, and comes down again
const ups = Array.from({ length: 100 }, (_, k) => hop(k * 0.006, 1).up);
// its feet are joined on, and those it stands on are on the ground, whatever it does
const senses = { time: 0, hour: 11, season: 1, visitor: null, act: '', ground: () => 0, dry: () => true, free: () => true,
  lake: () => -9, others: [], rail: () => ({ x: 0, y: 0, z: 0, turn: 0, climb: 0, gone: 0, speed: 0 }) };
const state = hare.start!(7, STILL, 0);
let [loose, high] = [0, 0];
const gap = (a: readonly number[], b: readonly number[]): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
for (const [seated, alert, down] of [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 0]]) {
  for (const going of [0, 0.5, 1]) {
    for (let gone = 0; gone < 0.3; gone += 0.01) {
      const p = hare.pose!({ ...state, seated: seated * (1 - going), alert, down, going, gone }, senses);
      for (const m of [0, 1]) {
        const knee = apply(p.shank[m], [0, 0, 0]);
        loose = Math.max(loose, gap(apply(p.shank[m], [0, -0.034, 0]), apply(p.foot[m], [0, 0, 0])),
          gap(knee, apply(p.haunch[m], [0, 0, 0])) - 0.034, gap(apply(p.upper[m], [0, -0.036, 0]), apply(p.lower[m], [0, 0, 0])));
        if (hop(gone, going).up > 0) continue;
        high = Math.max(high, apply(p.lower[m], [0, -0.036, 0])[1] - 0.0045, apply(p.shank[m], [0, -0.034, 0])[1] - 0.0115);
      }
    }
  }
}
between('how far a foot of the hare comes loose, in units', loose, 0, 0.002);
between('and how far one it stands on is off the ground', high, -0.001, 0.003);
must('a hare hops', Math.max(...ups) > 0.03 && Math.min(...ups) < 1e-6 && hop(0.2, 0).up === 0);
