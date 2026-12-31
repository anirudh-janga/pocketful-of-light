import type { Pose, Thing } from '../core/thing.ts';
import { Shaper } from '../core/shape.ts';
import type { Paint, Shape } from '../core/shape.ts';
import { STILL, stand } from '../lib/matrix.ts';
import { TAU } from '../lib/numbers.ts';
import { along } from '../map/railway.ts';
import { SEASONS } from '../world/state.ts';
import { TOYS } from './toys.ts';
// The weather house: a chalet no bigger than a beehive, on a post. The real ones send out a woman
// for sunshine and a man for rain. Ours has a small wooden animal for each season, on a round
// stage that turns like a revolving door, and sending out the next one is how you change the season.
const FLOOR = 0.42; // how high the house stands on its post, in units
const SMALL = 0.125; // it is drawn as large as a real chalet, and made this much smaller
const STAGE = 0.94; // how far the stage reaches from its middle, and so the least the door has to let by
const FRONT = 0.74;
const WOOD: Paint = { color: '#9a6844', kind: 'boards' };
const DARK: Paint = { color: '#6d4731', kind: 'boards' };
const CREAM: Paint = { color: '#f6ecd4' };
const RED: Paint = { color: '#c8473f' };
/** What is painted behind each animal: blossom, a summer sky, turning leaves, an icy blue. */
const BEHIND = ['#e9b3bf', '#8fc3dc', '#dc9a4b', '#b9cfe2'] as const;

/** Drawn a chalet's size, with its floor at 0 and the middle of the stage over the post. */
function house(seed: number, level: 1 | 2 | 3 | 4): Shape {
  const s = new Shaper(seed, level);
  s.box([0, FLOOR / 2 - 0.04, 0], [0.05, FLOOR + 0.05, 0.05], DARK);
  s.level(2, () => {
    for (const k of [0, 1, 2, 3]) { // four braces under the floor
      s.frame(stand(0, 0, 0, (k / 4) * TAU), () => s.tube([0, FLOOR - 0.13, 0.02], [0, FLOOR - 0.02, 0.1], 0.011, 0.011, DARK, 6));
    }
  });
  s.frame(stand(0, FLOOR, 0, 0, SMALL), () => {
    s.box([0, -0.08, -0.12], [2.7, 0.16, 2.2], DARK);
    walls(s);
    s.frame(stand(0, 0, -0.17), () => gable(s));
    s.level(2, () => trimmings(s));
  });
  return s.done();
}

function walls(s: Shaper): void {
  for (const m of [-1, 1]) {
    s.box([m * 0.96, 0.62, FRONT - 0.03], [0.5, 1.24, 0.06], WOOD);
    s.box([m * 1.17, 0.62, -0.17], [0.08, 1.24, 1.8], WOOD);
  }
  s.box([0, 0.62, -1.04], [2.4, 1.24, 0.06], WOOD);
  for (const z of [FRONT - 0.03, -1.04]) {
    s.slab([[-1.21, 1.18], [1.21, 1.18], [1.21, 1.3], [0, 2.14], [-1.21, 1.3]], z - 0.03, z + 0.03, WOOD);
  }
}

/** The roof, in two boards with rows of shingles on them, over both ends of the house. */
function gable(s: Shaper): void {
  const [lean, long] = [Math.atan2(0.84, 1.21), 1.86];
  for (const m of [-1, 1]) {
    s.frame(stand(0, 2.18, 0, 0, 1, 0, -m * lean), () => {
      s.box([m * (long / 2), 0, 0.06], [long, 0.08, 2.66], { color: '#a8573f', kind: 'shingle' });
      s.level(3, () => {
        const roll = s.dice(`shingles${m}`);
        for (let row = 0; row < 6; row++) {
          for (let k = 0; k < 9; k++) {
            const at = -1.12 + (k + (row % 2) * 0.5) * 0.28;
            const tone = ['#a8573f', '#b4644a', '#9a4c38'][Math.floor(roll.next() * 3)];
            s.frame(stand(m * (long - 0.16 - row * 0.3), 0.055 + roll.next() * 0.015, at, 0, 1, 0, m * 0.07), () =>
              s.box([0, 0, 0], [0.34, 0.03, 0.26], { color: tone }));
          }
        }
      });
      s.level(2, () => {
        for (const z of [1.4, -1.28]) s.box([m * (long / 2), -0.03, z], [long, 0.17, 0.05], CREAM);
      });
    });
  }
  s.tube([0, 2.24, -1.28], [0, 2.24, 1.4], 0.07, 0.07, { color: '#8c4635' }, 8);
}

function trimmings(s: Shaper): void {
  for (const m of [-1, 1]) {
    s.box([m * 0.74, 0.6, FRONT + 0.03], [0.07, 1.2, 0.06], CREAM);
    s.level(3, () => { // a pot of geraniums on each side of the door
      s.tube([m * 1.06, 0, 0.88], [m * 1.06, 0.16, 0.88], 0.08, 0.11, { color: '#c77b52' }, 10);
      s.ball([m * 1.06, 0.24, 0.88], [0.14, 0.11, 0.12], { color: '#5e8f4a' }, 9, 6, 0.12);
      for (const [x, y] of [[-0.07, 0.3], [0.06, 0.32], [0, 0.24]]) s.ball([m * 1.06 + x, y, 0.95], [0.05, 0.045, 0.05], RED, 7, 5);
    });
  }
  s.box([0, 1.2, FRONT + 0.03], [2.42, 0.08, 0.06], CREAM);
  heart(s, 1.58, FRONT);
}
/** A heart under the ridge, as cut into chalets everywhere in the Alps. */
function heart(s: Shaper, y: number, z: number): void {
  const half = Array.from({ length: 13 }, (_, k): [number, number] => {
    const a = (k / 12) * Math.PI;
    return [Math.sin(a) ** 3 * 0.2, y + (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * 0.0125];
  });
  const other = half.slice(1, -1).map(([x, up]): [number, number] => [-x, up]);
  s.slab([...half.reverse(), ...other], z, z + 0.035, RED); // from its point, up one side and down the other
}

/** The stage: a disc in four quarters, and on each the animal of one season. */
function stage(seed: number, level: 1 | 2 | 3 | 4): Shape {
  const s = new Shaper(seed, level);
  s.frame(stand(0, FLOOR, 0, 0, SMALL), () => {
    s.tube([0, -0.012, 0], [0, 0.06, 0], STAGE, STAGE, { color: '#c89a68', kind: 'boards' }, 28);
    TOYS.forEach((toy, season) => {
      s.frame(stand(0, 0, 0, (season / 4) * TAU), () => {
        for (const m of [-1, 1]) { // the two screens it stands between, each painted for its own side
          s.frame(stand(0, 0, 0, (m * TAU) / 8), () => s.box([-m * 0.012, 0.6, STAGE / 2], [0.024, 1.08, STAGE], { color: BEHIND[season] }));
        }
        s.level(2, () => s.frame(stand(0, 0.06, 0.56), () => toy(s)));
      });
    });
  });
  return s.done();
}

export interface Turned { season: number; turn: number; speed: number }
/** Turns the stage to the season by the shorter way. It is on a spring, so it rocks a little as it stops. */
export function turnStage(state: Turned | null, season: number, dt: number): Turned {
  if (!state) return { season, turn: season, speed: 0 };
  const way = ((((season - state.turn) % 4) + 6) % 4) - 2;
  const speed = state.speed + (way * 12 - state.speed * 4) * dt;
  return { season, turn: state.turn + speed * dt, speed };
}

export const weatherHouse: Thing<Turned | null> = {
  id: 'weather-house', name: 'Weather house', group: 'Railway', solid: 0.12, size: { high: 2.1 },
  acts: [['', 'Show the season'], ['turn', 'Turn through the year']],
  recipe: (_look, seed, level) => ({ house: house(seed, level), stage: stage(seed, level) }),
  room: [[-0.1505, FLOOR, -0.12], [0.1505, FLOOR + 0.145, 0.125]], // a lamp under the beam shows who is out at night
  start: () => null,
  step: (state, { season, time, act }, dt) => turnStage(state, act === 'turn' ? Math.floor(time / 2.5) % 4 : season, dt),
  pose: (state, { season }): Pose => ({
    house: [STILL], stage: [stand(0, 0, 0, (-(state?.turn ?? season) / 4) * TAU)],
  }),
  use: {
    text: (state) => (state ? `Bring in ${SEASONS[(state.season + 1) % 4].toLowerCase()}` : null),
    act: (state) => state, wish: 'season', near: 1.7, middle: [0, 0.54, 0], round: 0.24, over: 0.26,
  },
  joins: {
    railway(site) { // at the other end of the station house from the clock
      const r = site.land.railway;
      const p = along(r, (r.station / r.x.length) * r.length - 3.75);
      const [x, z] = [p.x + Math.cos(p.turn) * 2.08, p.z - Math.sin(p.turn) * 2.08];
      site.take(x, z, 0.25);
      site.put({ x, z, y: p.y - 0.06, turn: p.turn - Math.PI * 0.6, seed: 1 });
    },
  },
};
