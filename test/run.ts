import { exec } from 'node:child_process';
import { promisify } from 'node:util';
import { bad, count } from './say.ts';
// npm test: spelling and types first, then every rule that needs no browser.
// The two read the project side by side, while the rules are tried.
// One to a line, so that two people adding a part do not get in each other's way
const PARTS = [
  'map',
  'shapes',
  'shapes-kept',
  'floating',
  'floating-sketches',
  'animals',
  'swim',
  'hop',
  'reach',
  'boarding',
  'clock',
  'weather-house',
  'nest-box',
  'map-board',
  'lamp',
  'home-lights',
  'bench',
  'bell',
  'garden',
  'atlas',
  'journey',
  'world',
  'year',
  'sound',
  'wheels',
  'ride',
  'stick',
  'style',
  'catalogue',
  'things',
  'art',
  'traveler',
  'home-garden',
  'plan',
  'project',
];
const reading = [['lint', 'npx eslint src game studio legacy test'], ['types', 'npx tsc -p .']].map(async ([what, how]) => {
  const said = await promisify(exec)(how).then(() => '', (e: { stdout: string; message: string }) => e.stdout || e.message);
  return [what, said];
});
for (const part of PARTS) {
  const before = [count(), bad.length];
  await import(`./${part}.ts`);
  console.log(`${part}: ${count() - before[0]} checks${bad.length > before[1] ? `, ${bad.length - before[1]} wrong` : ''}`);
}
for (const [what, said] of await Promise.all(reading)) {
  console.log(said || `${what}: fine`);
  if (said) bad.push(`${what} found mistakes`);
}
for (const b of bad) console.log(`  wrong: ${b}`);
console.log(bad.length ? `${bad.length} wrong` : 'All fine.');
process.exit(bad.length ? 1 : 0);
