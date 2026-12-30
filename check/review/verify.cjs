const { execFileSync, spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { views, prompt, storyChecks } = require('./prompts.cjs');
const { evidence, template } = require('./report.cjs');

const revision = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
const root = 'visual-review';
fs.mkdirSync(root, { recursive: true });
const folder = fs.mkdtempSync(root + '/run-');
fs.writeFileSync(root + '/latest', folder);
const ids = new Set(['cow', 'land-meadow', ...(process.env.REVIEW_IDS || '').split(',').filter(Boolean)]);
const dirty = execFileSync('git', ['status', '--porcelain', '--untracked-files=normal']).length > 0;
const run = { revision, dirty, views: views(ids), checks: storyChecks(process.env.REVIEW_STORY), passed: false };
const env = { ...process.env, REVIEW_DIR: path.resolve(folder), REVIEW_IDS: [...ids].join(',') };
const podman = process.argv.includes('--podman');

function execute(program, ...args) {
  const result = spawnSync(program, args, { stdio: 'inherit', env });
  if (result.error) throw result.error;
  return result.status === 0;
}

const npm = (...args) => new Promise((done) => {
  spawn(process.execPath, [process.env.npm_execpath, ...args], { stdio: 'inherit', env }).on('error', () => done(false)).on('exit', (code) => done(code === 0));
});

async function verify() {
  if ((await Promise.all([npm('test'), npm('run', 'build', '--', '--logLevel', 'warn')])).includes(false)) process.exit(1);
  run.passed = execute(process.execPath, podman ? 'check/podman.cjs' : 'check/run.cjs');
  console.log('Visual review:', folder + '/prompt.md');
  fs.writeFileSync(folder + '/prompt.md', prompt(run, folder));
  run.evidence = evidence(folder, run.views);
  fs.writeFileSync(folder + '/run.json', JSON.stringify(run, null, 2));
  fs.writeFileSync(folder + '/report.json', JSON.stringify(template(run), null, 2));
  if (!run.passed) process.exitCode = 1;
  else console.log('Agent review pending. Inspect the images, fill in report.json and run npm run review.');
}
verify();
