const { execFileSync } = require('node:child_process');
const { readFileSync } = require('node:fs');
const { evidence, validate } = require('./report.cjs');

try {
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
  const folder = readFileSync('visual-review/latest', 'utf8').trim();
  const run = JSON.parse(readFileSync(folder + '/run.json', 'utf8'));
  const report = JSON.parse(readFileSync(folder + '/report.json', 'utf8'));
  if (git('status', '--porcelain', '--untracked-files=normal')) throw Error('Commit changes and verify again');
  validate(run, report, git('rev-parse', 'HEAD'), evidence(folder, run.views));
  console.log(report.reviewer, 'reviewed', run.views.length, 'views at', run.revision, folder + '/report.json');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
