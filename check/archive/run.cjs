// Records how the meadow looks, and what it costs, in any version of the game:
//   npm run archive -- COMMIT OUT          every picture, in Linux, one size and quality after another
//   ONLY=daylight/eye npm run archive -- COMMIT OUT
// The version is taken from git and built with its own packages, so old ones can be drawn again.
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const route = require('./route.json');

const [asked, to] = process.argv.slice(2);
if (!asked || !to) throw new Error('say which commit, and a folder for the pictures');
const commit = execFileSync('git', ['rev-parse', '--short=7', asked], { encoding: 'utf8' }).trim();
const out = path.resolve(to);
const input = fs.mkdtempSync(path.join(os.tmpdir(), 'pocketful-archive-'));
try {
  execFileSync('git', ['archive', '--format=tar', '-o', path.join(input, 'game.tar'), commit]);
  fs.cpSync(__dirname, path.join(input, 'archive'), { recursive: true });
  fs.mkdirSync(out, { recursive: true });
  const { playwright } = JSON.parse(execFileSync('git', ['show', `${commit}:package.json`], { encoding: 'utf8' })).devDependencies;
  const shots = route.sizes.flatMap((s) => Object.keys(route.qualities).map((q) => `node /input/archive/shoot.cjs /out ${commit} ${s.join('x')} ${q}`));
  const command = ['mkdir /work', 'cd /work', 'tar -xf /input/game.tar', 'npm ci --no-audit --no-fund', 'npx vite build', ...shots].join(' && ');
  const done = spawnSync('podman', [
    'run', '--rm', '--init', '--shm-size=2g', '-v', `${input}:/input:ro`, '-v', `${out}:/out`, '-e', `ONLY=${process.env.ONLY ?? ''}`,
    `mcr.microsoft.com/playwright:v${playwright}-noble`, 'bash', '-ec', command,
  ], { stdio: 'inherit' });
  process.exitCode = done.status ?? 1;
} finally {
  fs.rmSync(input, { recursive: true, force: true });
}
