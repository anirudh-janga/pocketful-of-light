const { test } = require('node:test');
const assert = require('node:assert/strict');
const { template, validate, evidence } = require('./report.cjs');
const { views, prompt, storyChecks } = require('./prompts.cjs');

const run = { revision: 'abc', passed: true, evidence: 'before', views: [{ image: 'scene.png' }] };
const report = template(run);
report.reviewer = 'test';
const verify = () => validate(run, report, 'abc', 'before');

test('each picture needs an observation and a passing verdict', () => {
  const row = report.findings['scene.png'];
  assert.throws(verify, /scene.png/);
  row.verdict = 'pass';
  assert.throws(verify, /scene.png/);
  row.observation = 'The foreground grass is distinct against the wall.';
  assert.doesNotThrow(verify);
  row.verdict = 'fail';
  assert.throws(verify, /scene.png/);
  delete report.findings['scene.png'];
  assert.throws(verify, /scene.png/);
});

test('a stale review or failed run cannot pass', () => {
  assert.throws(() => validate(run, report, 'other', 'before'), /revision/);
  assert.throws(() => validate(run, report, 'abc', 'after'), /Pictures/);
  assert.throws(() => validate({ ...run, passed: false }, report, 'abc', 'before'), /failed/);
  assert.throws(() => validate({ ...run, dirty: true }, report, 'abc', 'before'), /uncommitted/);
});

test('the prompt names actual views, style references and story checks', () => {
  const scenes = views(['cow'], ['check/style/summer-day.png', 'src/style/sky.ts']);
  assert.deepEqual(scenes.filter((s) => s.reference).map((s) => s.image), ['style-summer-day.png']);
  assert.equal(views(['cow']).length, 23); // three of the valley, four of the village, eight of the garden, five of the catalog, two of the room, and the cow
  const text = prompt({ ...run, views: scenes, checks: storyChecks('POL-1016') }, 'sample');
  for (const scene of scenes) {
    assert(text.includes(scene.image));
    if (scene.reference) assert(text.includes(scene.reference));
  }
  assert.match(text, /POL-1016/);
  assert.match(text, /POL-1016\.1 /);
  assert.match(text, /\(asset\) /);
  assert.throws(() => views(['unknown-entry']), /Unknown/);
  assert.throws(() => storyChecks('POL-790'), /No active story/);
});

test('the evidence covers the files on disk', () => {
  const digest = (image) => evidence('check/style', [{ image }]);
  assert.notEqual(digest('summer-day.png'), digest('winter-day.png'));
  assert.throws(() => digest('missing.png'), /ENOENT/);
});
