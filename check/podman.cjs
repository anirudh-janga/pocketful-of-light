// Check the same build in both browsers. Only the style pictures need x64 on an ARM Mac.
const { spawn } = require('node:child_process');
const { mkdtempSync, cpSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { playwright } = require('../package.json').devDependencies;

const input = mkdtempSync(join(tmpdir(), 'pocketful-'));
const arm = process.arch === 'arm64';

function check(architecture, command) {
  const args = [
    'run', '--rm', '--init', '--platform', 'linux/' + architecture, '--shm-size=2g',
    '-v', input + ':/input:ro', '-e', 'SAY=1',
    ...(process.env.REVIEW_DIR ? [
      '-v', process.env.REVIEW_DIR + ':/review', '-e', 'REVIEW_DIR=/review', '-e', 'REVIEW_IDS',
    ] : []),
    '-e', 'EMULATED_CHROMIUM=' + (arm && architecture === 'amd64' ? '1' : '0'),
    'mcr.microsoft.com/playwright:v' + playwright + '-noble',
    'bash', '-ec', 'cp -R /input /work && cd /work && npm ci --no-audit && ' + command,
  ];
  return new Promise((resolve) => {
    const job = spawn('podman', args, { stdio: ['ignore', 'inherit', 'inherit'] });
    job.on('error', (error) => console.error(error.message));
    job.on('close', (code) => resolve(code === 0));
  });
}

async function verify() {
  try {
    for (const name of ['package.json', 'package-lock.json', 'check', 'dist', 'test/catalogue-inventory.json']) {
      cpSync(name, join(input, name), { recursive: true, filter: (path) => path !== 'check/style/now' });
    }
    const results = await Promise.all([
      check(arm ? 'arm64' : 'amd64', 'DESKTOP_CHROMIUM=1 xvfb-run -a npm run check -- demo'),
      check(arm ? 'arm64' : 'amd64', 'npm run check -- catalogue'),
      check('amd64', 'npm run check -- style'),
    ]);
    if (results.includes(false)) process.exitCode = 1;
  } finally {
    rmSync(input, { recursive: true, force: true });
  }
}
verify();
