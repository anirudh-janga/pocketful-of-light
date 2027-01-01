const { spawn } = require('child_process');
// npm run check: plays the built site in a browser. `-- village`, `-- garden`, `-- home`, `-- camera`, `-- things` (the catalog), `-- demo`, `-- water`, `-- load`, `-- sound`, `-- train`, `-- catalogue` or `-- style` for one part.
const only = process.argv[2];
const jobs = [['village', {}], ['garden', {}], ['home', {}], ['camera', {}], ...[1, 2, 3].map((n) => ['things', { PART: `${n}/3` }]), ['demo', {}], ['water', {}], ['load', {}], ['sound', {}], ['train', {}], ['style', {}], ...[1, 2, 3, 4].map((n) => ['catalogue', { PART: `${n}/4` }])].filter(([name]) => !only || name === only);
let bad = 0;
let left = jobs.length;
for (const [name, env] of jobs) {
  spawn(process.execPath, [`${__dirname}/${name}.cjs`], { stdio: 'inherit', env: { ...process.env, ...env } }).on('exit', (code) => {
    bad += code === 0 ? 0 : 1;
    if (!--left) process.exit(bad ? 1 : 0);
  });
}
