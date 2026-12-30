import { execSync } from 'node:child_process';
import { bad, count } from './say.ts';
// npm test: spelling and types first, then every rule that needs no browser.
for (const [what, how] of [['lint', 'npx eslint src legacy test'], ['types', 'npx tsc -p .']]) {
  try {
    execSync(how, { stdio: 'pipe' });
    console.log(`${what}: fine`);
  } catch (e) {
    console.log(String((e as { stdout: Buffer }).stdout));
    bad.push(`${what} found mistakes`);
  }
}
for (const part of ['map', 'shapes', 'animals', 'world', 'year', 'ride', 'stick', 'style', 'catalogue', 'project']) {
  const before = [count(), bad.length];
  await import(`./${part}.ts`);
  console.log(`${part}: ${count() - before[0]} checks${bad.length > before[1] ? `, ${bad.length - before[1]} wrong` : ''}`);
}
for (const b of bad) console.log(`  wrong: ${b}`);
console.log(bad.length ? `${bad.length} wrong` : 'All fine.');
process.exit(bad.length ? 1 : 0);
