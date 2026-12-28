const { spawn } = require('child_process');
// npm run check: plays the built site in a browser. `-- demo` or `-- catalogue` for one part.
const only = process.argv[2];
const jobs = [['demo', {}], ['catalogue', { PART: '1/2' }], ['catalogue', { PART: '2/2' }]].filter(([name]) => !only || name === only);
let bad = 0;
let left = jobs.length;
for (const [name, env] of jobs) {
  spawn(process.execPath, [`${__dirname}/${name}.cjs`], { stdio: 'inherit', env: { ...process.env, ...env } }).on('exit', (code) => {
    bad += code ? 1 : 0;
    if (!--left) process.exit(bad ? 1 : 0);
  });
}
