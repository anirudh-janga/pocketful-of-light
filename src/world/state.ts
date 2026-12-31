// What is happening now, and the little of it that is worth keeping.
export type Season = 0 | 1 | 2 | 3;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'] as const;

export interface You {
  x: number;
  z: number;
  /** which way you look, and how far up or down */
  turn: number;
  pitch: number;
  /** on foot, or in the train */
  aboard: boolean;
}
export interface WorldState {
  /** seconds since the world began: trains and wind go by it */
  time: number;
  hour: number;
  /** how many days have gone by. The weather goes by it */
  day: number;
  season: Season;
  /** does the day go by, or is the light held? */
  flowing: boolean;
  /** is the valley heard? */
  sound: boolean;
  /** the name of the stop you are riding to, if you chose one on the map */
  bound: string | null;
  you: You;
}

export const DAY = 24 * 60 * 60; // seconds in a day: as long as a real one
export const fresh = (x: number, z: number, turn: number): WorldState => ({
  time: 0, hour: 9.2, day: 0, season: 1, flowing: true, sound: true, bound: null, you: { x, z, turn, pitch: 0, aboard: false },
});

/** Goes on to another hour. An earlier one is tomorrow's. */
export function turnTo(state: WorldState, hour: number): void {
  if (hour < state.hour) state.day++;
  state.hour = hour;
}

const VERSION = 1;
interface Keeper { getItem(key: string): string | null; setItem(key: string, value: string): void }
const KEY = 'inkwell-world'; // from the game's earlier name. A new one would lose where everybody was

export function save(state: WorldState, keeper: Keeper): boolean {
  try {
    keeper.setItem(KEY, JSON.stringify({ version: VERSION, state }));
    return true;
  } catch {
    return false; // private windows may refuse; the game goes on
  }
}

/** The kept state laid over a fresh one, or the fresh one if nothing useful was kept. */
export function restore(first: WorldState, keeper: Keeper): WorldState {
  try {
    const kept = JSON.parse(keeper.getItem(KEY) ?? 'null') as { version: number; state: WorldState } | null;
    if (kept?.version !== VERSION) return first;
    const { you, ...rest } = kept.state;
    const all = { ...first, ...rest, you: { ...first.you, ...you } };
    const good = [all.time, all.hour, all.day, all.season, ...[all.you.x, all.you.z, all.you.turn, all.you.pitch]].every(Number.isFinite);
    return good ? all : first;
  } catch {
    return first;
  }
}
