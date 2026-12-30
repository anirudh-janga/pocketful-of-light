const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

function evidence(folder, views) {
  const hash = createHash('sha256');
  for (const { image, reference } of views) {
    for (const file of [join(folder, image), reference].filter(Boolean)) {
      const data = readFileSync(file);
      if (data.length < 24 || data.toString('hex', 0, 8) !== '89504e470d0a1a0a') {
        throw Error('Missing or invalid PNG: ' + file);
      }
      hash.update(file).update(data);
    }
  }
  return hash.digest('hex');
}

function template(run) {
  const findings = {};
  for (const view of run.views) findings[view.image] = { verdict: 'pending', observation: '' };
  return { revision: run.revision, evidence: run.evidence, reviewer: '', findings };
}

function validate(run, report, revision, digest) {
  if (run.dirty) throw Error('Verification ran with uncommitted changes. Commit and verify again.');
  if (!run.passed) throw Error('Automated verification failed. Fix it and verify again.');
  if (run.revision !== revision || report.revision !== revision) throw Error('Wrong revision');
  if (run.evidence !== digest || report.evidence !== digest) throw Error('Pictures changed');
  const written = (s) => typeof s === 'string' && s.trim().length > 0;
  if (!written(report.reviewer)) throw Error('Name the reviewing agent');
  if (!run.views.length) throw Error('No pictures to review');
  const incomplete = run.views.filter(({ image }) => {
    const result = report.findings?.[image];
    return result?.verdict !== 'pass' || !written(result.observation);
  });
  if (incomplete.length) throw Error('Review needed: ' + incomplete.map((v) => v.image).join(', '));
}

module.exports = { evidence, template, validate };
