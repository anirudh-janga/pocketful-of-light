// The smallest thing that will do for a test: say what must be true, and count.
export const bad: string[] = [];
let many = 0;
export function must(what: string, ok: boolean, more = ''): void {
  many++;
  if (!ok) bad.push(more ? `${what} (${more})` : what);
}
export const between = (what: string, v: number, low: number, high: number): void =>
  must(what, v >= low && v <= high, `${+v.toFixed(3)}, should be ${low} to ${high}`);
export const count = (): number => many;
