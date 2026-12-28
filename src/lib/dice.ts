// Random numbers that always come out the same for the same seed.
// Every part of a thing gets dice of its own, by name, so adding one part never moves another.
export interface Dice {
  /** 0 to 1 */
  next(): number;
  between(low: number, high: number): number;
  pick<T>(list: readonly T[]): T;
  chance(p: number): boolean;
  /** Fresh dice for one part. Asking does not use up a number here. */
  part(name: string | number): Dice;
  /** Throws other numbers until what it gives back is called; then goes on as if nothing had happened. */
  aside(name: string): () => void;
}

function stir(seed: number, name: string): number {
  let h = 2166136261 ^ seed;
  for (let i = 0; i < name.length; i++) h = Math.imul(h ^ name.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function dice(seed: number): Dice {
  let a = stir(seed, 'inkwell'); // the game's earlier name. Changing it would move every tree
  const next = (): number => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    between: (low, high) => low + next() * (high - low),
    pick: (list) => list[Math.floor(next() * list.length)],
    chance: (p) => next() < p,
    aside: (name) => {
      const before = a;
      a = stir(a, name);
      return () => { a = before; };
    },
    part: (name) => dice(stir(seed, String(name))),
  };
}
