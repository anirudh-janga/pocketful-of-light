const { spawn } = require('child_process');
// npm run check: plays the built site in a browser. `-- village`, `-- garden`, `-- home`, `-- camera`, `-- day`, `-- still`, `-- round`, `-- draws`, `-- things` (the catalog), `-- demo`, `-- water`, `-- load`, `-- sound`, `-- train`, `-- catalogue` or `-- style` for one part.
// With --prove, `day`, `still`, `round` and `draws` put a fault in on purpose, and must find it.
const only = process.argv.slice(2).find((w) => !w.startsWith('-'));
const PROVABLE = ['day', 'still', 'round', 'draws'];
const prove = process.argv.includes('--prove');
const jobs = [['village', {}], ['garden', {}], ['home', {}], ['camera', {}], ['day', {}], ['still', {}], ...[1, 2].map((n) => ['round', { PART: `${n}/2` }]), ['draws', {}], ...[1, 2, 3].map((n) => ['things', { PART: `${n}/3` }]), ['demo', {}], ['water', {}], ['load', {}], ['sound', {}], ['train', {}], ['style', {}], ...[1, 2, 3, 4].map((n) => ['catalogue', { PART: `${n}/4` }])].filter(([name, env]) => (!only || name === only) && (!prove || PROVABLE.includes(name) && env.PART !== '2/2'));
// Each is a browser with a village in its memory: all at once they would be more than one machine holds.
const AT_ONCE = require('node:os').availableParallelism() + 3;
let bad = 0;
let left = jobs.length;
const begin = () => {
  const job = jobs.shift();
  if (!job) return;
  const [name, env] = job;
  spawn(process.execPath, [`${__dirname}/${name}.cjs`], { stdio: 'inherit', env: { ...process.env, ...env, ...(prove && { PROVE: '1' }) } }).on('exit', (code) => {
    bad += code === 0 ? 0 : 1;
    if (!--left) process.exit(bad ? 1 : 0);
    begin();
  });
};
for (let i = 0; i < AT_ONCE; i++) begin();
