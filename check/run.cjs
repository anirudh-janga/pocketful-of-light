const { spawn } = require('child_process');
// npm run check: plays the built site in a browser. `-- demo`, `-- catalogue` or `-- style` for one part.
const only = process.argv[2];
const jobs = [['demo', {}], ['style', {}], ['catalogue', { PART: '1/2' }], ['catalogue', { PART: '2/2' }]].filter(([name]) => !only || name === only);
let bad = 0;
let left = jobs.length;
for (const [name, env] of jobs) {
  spawn(process.execPath, [`${__dirname}/${name}.cjs`], { stdio: 'inherit', env: { ...process.env, ...env } }).on('exit', (code) => {
    bad += code === 0 ? 0 : 1;
    if (!--left) process.exit(bad ? 1 : 0);
  });
}
