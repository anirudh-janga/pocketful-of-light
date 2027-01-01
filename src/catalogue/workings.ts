import type { Registry } from '../core/registry.ts';
import { showThing, rowOf } from './crowded.ts';
import type { Act, Entry, Made } from './entry.ts';
import { piece, ride } from './lands.ts';
import { ODDITIES } from './oddities.ts';
import { whites } from './skies.ts';
// The engine at work: one entry for every oddity we know of, showing the very code that
// keeps it from happening. If one comes back, this is where to see it.

/** 1 up to 4 and back again, with a rest at both ends. */
const thereAndBack = (t: number, seconds = 14): number => {
  const s = (t % seconds) / seconds;
  const up = s < 0.5 ? s * 2 : 2 - s * 2;
  return 1 + 3 * Math.min(1, Math.max(0, up * 1.2 - 0.1));
};
const LEVELS: readonly Act[] = [['', 'Coarse to fine and back'], ['1', 'Roughest'], ['2', 'Rough'], ['3', 'Fine'], ['4', 'Finest']];

/** One thing, held still while its detail comes and goes. */
function sweeping(made: Made, how: (t: number) => number): Made {
  let act = '';
  return {
    ...made, act: (id) => { act = id; },
    update: (t, dt) => {
      made.update?.(t, dt);
      made.detail?.(act ? Number(act) : how(t));
    },
  };
}
const EXAMPLES = ['farmhouse', 'spruce', 'maple', 'coach', 'cow'] as const;

type Shown = Omit<Entry, 'id' | 'name' | 'group' | 'about'>;
export function workings(things: Registry): Entry[] {
  const names = EXAMPLES.map((id) => things.get(id).name);
  const shown = (id: string, look = 0): Made => showThing(things.get(id), look);
  const PASS: readonly Act[] = [['pass', 'Walk past'], ['', 'Look round by yourself']];
  const all: Record<string, Shown> = {
    swap: { looks: names, acts: LEVELS, make: (k) => sweeping(shown(EXAMPLES[k]), (t) => thereAndBack(t)) },
    dice: { looks: ['Spruce', 'Farmhouse'], acts: LEVELS.slice(1), make: (k) => sweeping(shown(k ? 'farmhouse' : 'spruce'), () => 1) },
    late: { looks: names, make: (k) => sweeping(shown(EXAMPLES[k]), (t) => 1 + 3 * Math.min(1, (t % 4) / 2.2)) },
    grass: { ground: false, sky: true, acts: PASS, make: () => piece(-66, 8, 3, 0.8, (t) => [-72 + ((t * 0.9) % 14), 8]) },
    paving: { from: [0.6, 0.6], make: () => shown('platform') },
    bare: {
      ground: false, sky: true, acts: PASS,
      make: () => {
        const made = piece(-68.4, 14, 3, 0.8);
        return driven(made, (t) => { // along the edge of a lane, looking down
          const z = 15 - thereAndBack(t, 24) * 2;
          const y = made.floor?.(-68.2, z) ?? 0;
          return { at: [-68.2, y + 0.6, z], to: [-68.7, y, z - 0.8] };
        });
      },
    },
    blades: {
      ground: false, sky: true, acts: PASS,
      make: () => {
        const made = piece(-66, 8, 3, 0.8);
        return driven(made, (t) => { // up and down a little way, looking at the ground
          const x = -66 + Math.sin(t * 0.3) * 0.8;
          const y = made.floor?.(x, 8) ?? 0;
          return { at: [x, y + 0.55, 8.3], to: [x, y, 7.9] };
        });
      },
    },
    sprouting: { ground: false, sky: true, acts: PASS, make: () => piece(-66, 8, 3, 0.8, (t) => [-72 + ((t * 0.6) % 14), 8.4]) },
    crossing: {
      ground: false, sky: true, acts: [['pass', 'Stand and look down'], ['', 'Look round by yourself']],
      make: () => {
        const made = piece(-66, 8, 3, 0.8);
        const y = made.floor?.(-66, 8) ?? 0;
        return driven(made, () => ({ at: [-66, y + 0.55, 8.6], to: [-66, y, 7.9] }));
      },
    },
    flowers: {
      ground: false, acts: [['pass', 'Come near and go away'], ['', 'Look round by yourself']],
      make: () => driven({ ...rowOf(things.get('flowers'), 9, 0.5), size: [3, 0.4, 5], middle: [0.8, 0.2, -4], told: [0, 0, 0] },
        (t) => ({ at: [0.6, 0.5, 5 - thereAndBack(t, 16) * 2], to: [0.9, 0.1, -5] })),
    },
    shadows: {
      from: [0, 0.9], ground: false, acts: PASS, hour: 9,
      make: () => driven({ object: whites(), size: [3, 1.4, 3], told: [0, 0, 0] },
        (t) => ({ at: [Math.sin(t * 0.4) * 1.5, 1.6, 2.4], to: [Math.sin(t * 0.4) * 1.5, 0, 0] })),
    },
    hearts: {
      looks: ['Mountain maple', 'Birch', 'Larch'], from: [0.6, 0.1],
      make: (k) => ({ ...shown((['maple', 'birch', 'larch'] as const)[k]), light: (t) => ({ season: 1 + (thereAndBack(t, 18) - 1) * (2 / 3) }) }),
    },
    pegs: { ground: false, sky: true, from: [0, 0.9], make: () => piece(-59.6, -9, 1.6, 0.4) },
    boxes: {
      looks: ['On the platform', 'Under a window'], from: [0.8, 0.5],
      make: (k) => (k ? shown('station') : showThing(things.get('platform'), 0, 2)),
    },
    patches: { looks: ['One cow', 'Another'], from: [1.4, 0.15], make: (k) => showThing(things.get('cow'), 1, 7 + k) },
    sundial: {
      from: [0, 0.9], ground: false,
      make: () => ({ object: whites(), size: [3, 1.4, 3], told: [0, 0, 0], light: (t) => ({ hour: 14 + ((t / 30) % 3) }) }),
    },
    loose: {
      from: [-0.5, 0.45], ground: false,
      make: () => ({ object: whites(), size: [3, 1.4, 3], told: [0, 0, 0], light: () => ({ hour: 15.5 }) }),
    },
    halo: { // each stands before the next, so that a glow would have something to fall on
      looks: ['Farmhouses', 'Mountain maples'], ground: false,
      make: (k) => {
        const row = k ? rowOf(things.get('maple'), 5, 1.6) : rowOf(things.get('farmhouse'), 4, 3);
        return { ...row, size: k ? [4, 3, 4] : [7, 3, 7], middle: k ? [0.8, 1.2, -2] : [1, 1, -4], told: [0, 0, 0] };
      },
    },
    thin: {
      looks: ['Hare', 'Street lamp'], hour: 15, from: [0.6, 0.6],
      make: (k) => ({ ...rowOf(things.get(k ? 'lamp' : 'hare'), 1, 1), size: k ? [1.6, 1.5, 1.6] : [0.4, 0.3, 0.4], told: [0, 0, 0] }),
    },
    curtain: {
      ground: false,
      make: () => {
        const row = rowOf(things.get('farmhouse'), 9, 3); // nine shapes: more than one frame takes in
        let asked = false;
        row.object.visible = false; // the curtain
        const ready = async (): Promise<void> => {
          await row.ready?.();
          row.object.visible = true;
        };
        const view: Made['view'] = (c) => {
          row.view?.(c);
          if (!asked) void ready();
          asked = true;
        };
        return { ...row, view, ready, size: [9, 3, 9], middle: [4, 1, -12], told: [0, 0, 0] };
      },
    },
    grain: {
      acts: [['pass', 'Come near and go away'], ['', 'Look round by yourself']],
      make: () => driven(shown('farmhouse'), (t) => ({ at: [3, 3, 4 + (4 - thereAndBack(t, 18)) * 14], to: [0, 1.4, 0] })),
    },
    flash: {
      looks: ['Mountain maple', 'Spruce'], acts: PASS,
      make: (k) => driven(shown(k ? 'spruce' : 'maple'), (t) => ({ at: [Math.sin(t * 0.3) * 6, 1.4, 5], to: [Math.sin(t * 0.3) * 4, 2.2, 0] })),
    },
    cuts: {
      looks: ['Mountain maple', 'Birch'], acts: PASS,
      make: (k) => driven(shown(k ? 'birch' : 'maple'), (t) => ({ at: [Math.sin(t * 0.3) * 2, 2, 3], to: [Math.sin(t * 0.3) * 0.6, 2.4, 0] })),
    },
    feet: { looks: ['Cow', 'Fox'], from: [1.57, 0.08], make: (k) => walking(shown(k ? 'fox' : 'cow')) },
    flat: { hour: 17.5, from: [0.9, 0.12], make: () => shown('bridge') },
    lamps: { hour: 22, from: [0.5, 0.1], make: () => shown('farmhouse') },
    ride: { ground: false, sky: true, acts: [['pass', 'Ride round the line'], ['', 'Look round by yourself']], make: ride },
    bridge: { looks: things.get('bridge').looks, from: [0.4, 0.8], make: (k) => shown('bridge', k) },
    hanging: { looks: ['Engine', 'Carriage'], from: [2.4, 0.3], make: (k) => shown(k ? 'coach' : 'engine') },
    water: { ground: false, sky: true, from: [0.3, 0.7], make: () => piece(0, 0, 130, 10) },
    foam: { // as you see it standing there
      ground: false, sky: true, acts: [['pass', 'Stand by the water'], ['', 'Look round by yourself']],
      make: () => driven(piece(22, 24, 6, 1), (t) => ({ at: [22 + Math.sin(t * 0.1), 0.65, 25.5], to: [21.4 + Math.sin(t * 0.1), 0, 23.6] })),
    },
    brook: {
      looks: ['Down a slope', 'On the level'], ground: false, sky: true, from: [0.5, 0.35],
      make: (k) => (k ? piece(13, 36, 10, 2) : piece(132, -53, 9, 9)),
    },
    mirror: { // from the water at your feet to the far shore
      ground: false, sky: true, acts: [['pass', 'Look from near to far'], ['', 'Look round by yourself']],
      make: () => driven(piece(6, 0, 60, 4), (t) => {
        const far = 3 + 11 * thereAndBack(t + 9, 18);
        return { at: [22, 2, 22], to: [22 - far * 0.55, 0, 22 - far * 0.835] };
      }),
    },
    judder: { // along the shore, about as fast as the train
      ground: false, sky: true, acts: [['pass', 'Ride along the shore'], ['', 'Look round by yourself']],
      make: () => driven(piece(6, 0, 60, 4), (t) => {
        const x = 17 + 2.5 * thereAndBack(t, 7);
        return { at: [x, 1.6, 24], to: [x - 5.5, 0.9, 15.65] };
      }),
    },
  };
  return ODDITIES.map((o) => ({
    ...all[o.id], id: `odd-${o.id}`, name: o.name, group: 'Oddities, and what stops them',
    about: `${o.seen} Why: ${o.why} Now: ${o.cure}`,
  }));
}

function driven(made: Made, way: NonNullable<Made['drive']>): Made {
  let act = '';
  return { ...made, act: (id) => { act = id; }, drive: (t) => (act === 'pass' ? way(t) : null) };
}
function walking(made: Made): Made {
  made.act?.('walk');
  return { ...made, act: undefined };
}
