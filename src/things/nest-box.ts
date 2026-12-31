import type { Pose, Thing } from '../core/thing.ts';
import { Shaper } from '../core/shape.ts';
import type { Level, Paint, Shape } from '../core/shape.ts';
import { apply, stand, STILL } from '../lib/matrix.ts';
import { clamp, mix, smooth, TAU } from '../lib/numbers.ts';
// The nest box: it hangs on the front of the station house, and a blue tit lives in it. While the
// valley is heard the bird sits on its perch and sings. Ask it to hush, and it slips inside to
// sleep, and all is quiet until you wake it.
const SMALL = 0.1; // it is drawn ten times as large as it is
const DEEP = 1; // how far the front of the box is from the wall, before it is made small
const HOLE = 1.0; // how high the middle of the hole is
const PERCH = 0.56;
const BLUE: Paint = { color: '#4f86c0' };
const YELLOW: Paint = { color: '#f2cf55' };
const WHITE: Paint = { color: '#fbf8ee' };
const INK: Paint = { color: '#2a2a33' };
const CREAM: Paint = { color: '#f6ecd4' };

const small = (seed: number, level: Level, draw: (s: Shaper) => void): Shape => {
  const s = new Shaper(seed, level);
  s.frame(stand(0, 0, 0, 0, SMALL), () => draw(s));
  return s.done();
};

function box(s: Shaper): void {
  const [wood, tiles]: Paint[] = [{ color: '#7fae9f', kind: 'boards' }, { color: '#a8573f', kind: 'shingle' }];
  s.box([0, 0.78, 0.52], [1.3, 1.56, 0.96], wood);
  s.box([0, 0, 0.55], [1.44, 0.08, 1.1], CREAM);
  s.frame(stand(0, 1.68, 0.6, 0, 1, 0.24), () => s.box([0, 0, 0], [1.66, 0.1, 1.5], tiles)); // it leans, for the rain
  s.tube([0, HOLE, DEEP], [0, HOLE, DEEP + 0.012], 0.3, 0.3, { color: '#33261f' }, 20);
  s.level(2, () => {
    for (let k = 0; k < 20; k++) { // a ring round the hole, which keeps the woodpecker out
      const at = (t: number): [number, number, number] => [Math.sin(t) * 0.33, HOLE + Math.cos(t) * 0.33, DEEP + 0.01];
      s.tube(at((k / 20) * TAU), at(((k + 1) / 20) * TAU), 0.045, 0.045, CREAM, 6);
    }
    s.tube([0, PERCH - 0.04, DEEP - 0.02], [0, PERCH - 0.04, DEEP + 0.62], 0.04, 0.036, { color: '#8a6243', kind: 'boards' }, 8);
    s.box([0, 0.78, 0.02], [0.3, 2.1, 0.06], { color: '#8a6243', kind: 'boards' });
  });
  s.level(3, () => { // painted by hand: a sprig on each side of the hole
    for (const m of [-1, 1]) {
      s.tube([m * 0.47, 0.3, DEEP + 0.004], [m * 0.5, 1.02, DEEP + 0.004], 0.012, 0.01, { color: '#3f6b4d' }, 5);
      for (const [y, side] of [[0.45, 1], [0.6, -1], [0.75, 1], [0.9, -1]]) {
        s.frame(stand(m * 0.485 + side * 0.055, y, DEEP + 0.004, 0, 1, 0, -side * 0.7), () =>
          s.ball([0, 0, 0], [0.028, 0.06, 0.008], { color: '#3f6b4d' }, 7, 5));
      }
      s.ball([m * 0.5, 1.08, DEEP + 0.004], [0.05, 0.05, 0.014], { color: '#c8473f' }, 9, 6);
    }
  });
}

/** From here on, the middle of the bird's body is at 0, and it looks along z. */
function body(s: Shaper): void {
  s.ball([0, 0, 0], [0.235, 0.24, 0.29], YELLOW, 12, 8);
  s.ball([0, 0.07, -0.07], [0.215, 0.19, 0.27], { color: '#8aa56a' }, 12, 8);
  s.frame(stand(0, 0.03, -0.27, 0, 1, 0.3), () => s.box([0, 0, -0.13], [0.11, 0.035, 0.34], BLUE));
  s.level(2, () => {
    for (const m of [-1, 1]) {
      s.frame(stand(m * 0.2, 0.04, -0.06, m * 0.12, 1, 0.25), () => {
        s.ball([0, 0, 0], [0.05, 0.12, 0.22], BLUE, 9, 6);
        s.ball([m * 0.014, 0.02, 0.05], [0.045, 0.028, 0.1], WHITE, 7, 5);
      });
      s.tube([m * 0.08, -0.2, 0.04], [m * 0.08, -0.29, 0.06], 0.014, 0.014, { color: '#5b6675' }, 5);
      s.ball([m * 0.08, -0.29, 0.09], [0.035, 0.016, 0.06], { color: '#5b6675' }, 6, 4);
    }
  });
}

/** Its neck is at 0. A blue cap, white cheeks, and a dark line through the eye. */
function head(s: Shaper, asleep = false): void {
  s.ball([0, 0.1, 0.03], [0.205, 0.195, 0.195], WHITE, 12, 9);
  s.ball([0, 0.185, 0.005], [0.18, 0.135, 0.175], BLUE, 12, 8);
  s.level(2, () => {
    for (const m of [-1, 1]) {
      if (asleep) s.tube([m * 0.06, 0.1, 0.222], [m * 0.13, 0.105, 0.193], 0.011, 0.011, INK, 5); // closed, and turned down
      else {
        s.ball([m * 0.095, 0.115, 0.2], [0.034, 0.042, 0.026], INK, 9, 7);
        s.level(3, () => s.ball([m * 0.088, 0.13, 0.224], [0.01, 0.011, 0.006], WHITE, 6, 4));
      }
      s.frame(stand(m * 0.165, 0.105, 0.115, m * 1.0), () => s.box([0, 0, 0], [0.09, 0.028, 0.03], INK));
    }
    s.ball([0, -0.065, 0.1], [0.07, 0.035, 0.07], { color: '#3c5c86' }, 8, 6);
  });
  s.tube([0, 0.055, 0.215], [0, 0.048, 0.29], 0.034, 0, INK, 7);
}
const jaw = (s: Shaper): void => s.level(2, () => s.tube([0, 0, 0], [0, -0.012, 0.08], 0.028, 0, { color: '#4a4048' }, 6));

export interface Bird { heard: boolean; /** 0 asleep inside, 1 on its perch */ out: number; /** 0 looking out, and half a turn when it goes in */ turn: number }
/** It turns round before it goes in, and comes out head first. */
export function flit(state: Bird | null, heard: boolean, dt: number): Bird {
  if (!state) return { heard, out: heard ? 1 : 0, turn: 0 };
  const home = !heard && state.out > 0 ? Math.PI : 0; // which way it wants to look
  const turn = state.turn + clamp(home - state.turn, -dt * 9, dt * 9);
  const ready = heard || turn > 2.4;
  return { heard, out: clamp(state.out + (ready ? (heard ? dt : -dt) / 0.9 : 0), 0, 1), turn };
}

/** Its song, by the clock: a few quick notes, a breath, and a look round. How wide its beak is, and how far its head is up and turned. */
export function song(time: number): { beak: number; up: number; look: number } {
  const beat = (time % 5.3) / 5.3;
  const singing = smooth(0.05, 0.12, beat) * smooth(0.52, 0.45, beat);
  return { beak: singing * Math.max(0, Math.sin(time * 17)), up: singing, look: (1 - singing) * Math.sin(time * 1.3) * Math.sin(time * 0.37) };
}

const GONE = stand(0, 0, 0, 0, 0);
export const nestBox: Thing<Bird | null> = {
  id: 'nest-box', name: 'Nest box', group: 'Railway', size: { high: 0.57 },
  acts: [['', 'Sing'], ['hush', 'Sleep']],
  recipe: (_look, seed, level) => ({
    box: small(seed, level, box), body: small(seed, level, body), head: small(seed, level, head),
    jaw: small(seed, level, jaw), sleeper: small(seed, level, (s) => head(s, true)),
  }),
  start: () => null,
  step: (state, { sound, act }, dt) => flit(state, act ? act !== 'hush' : sound, dt),
  pose(state, { time, sound }): Pose {
    const { out, turn, heard } = state ?? flit(null, sound, 0);
    const go = smooth(0.25, 1, out);
    const place = [0, mix(HOLE - 0.06, PERCH + 0.29, go) + Math.sin(go * Math.PI) * 0.14, mix(DEEP - 0.42, DEEP + 0.36, go)] as const;
    const sung = heard && out === 1 ? song(time) : { beak: 0, up: 0, look: 0 };
    const bird = stand(place[0] * SMALL, place[1] * SMALL, place[2] * SMALL, turn, 1, -sung.up * 0.12);
    const neck = apply(bird, [0, 0.018, 0.014]);
    const face = stand(...neck, turn + sung.look * 0.9, 1, -sung.up * 0.38);
    const peek = smooth(0.25, 0, out); // it looks out of the hole once it is in, and nods off
    const rest = [0, (HOLE - 0.15) * SMALL, (DEEP - mix(0.35, 0.1, peek) + Math.sin(time * 1.7) * 0.012) * SMALL] as const;
    return {
      box: [STILL], body: [out > 0.2 ? bird : GONE], head: [out > 0.2 ? face : GONE],
      jaw: [out > 0.2 ? stand(...apply(face, [0, 0.0035, 0.0215]), turn + sung.look * 0.9, 1, sung.beak * 0.6 - sung.up * 0.38) : GONE],
      sleeper: [peek > 0 ? stand(...rest, 0, 1, 0.22) : GONE],
    };
  },
  use: {
    text: (state) => (state ? (state.heard ? 'Hush the valley' : 'Let the valley sing') : null),
    act: (state) => state, wish: 'sound', near: 1.7, middle: [0, 0.09, 0.08], round: 0.14, over: 0.12,
  },
  joins: {
    town(site) { // on the front of the station house, over a bench, where no post of the canopy hides it
      const house = site.placed.find((p) => p.thing === 'station');
      if (!house) return;
      const [x, y, z] = apply(house.at, [-0.67, 0.66, 1.15]);
      site.put({ x, y, z, turn: Math.atan2(house.at[8], house.at[10]), seed: 1 });
    },
  },
};
