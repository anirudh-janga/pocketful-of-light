// npm run next: prints the story to work on now, with everything it needs: what it asks for and the standards it must meet.
// `-- POL-1016` prints that one. `-- list` names what is open and ready.
const { plan } = require('../POL.json');

const stories = plan.waves.flatMap((w) => w.stories.map((s) => ({ ...s, wave: w })));
const CLOSED = ['done', 'wont_do'];
const closed = (s) => CLOSED.includes(s.status);
const byCode = new Map(stories.map((s) => [s.code, s]));
const waitsFor = (s) => s.after.filter((c) => !closed(byCode.get(c)));
const ready = (s) => !closed(s) && !s.assignee && s.status !== 'blocked' && !waitsFor(s).length;

const list = (title, lines) => (lines?.length ? ['', title, ...lines.map((l) => `- ${l}`)] : []);

function inFull(s) {
  return [
    `# ${s.code}: ${s.title}`,
    `Wave: ${s.wave.title}. ${s.wave.goal}`,
    `Status: ${s.status}${s.assignee ? `, being done by ${s.assignee}` : ''}`,
    ...(waitsFor(s).length ? [`Waits for: ${waitsFor(s).join(', ')}`] : []),
    '', `GOAL: ${s.goal}`, `VISION: ${s.vision}`, ...(s.study ? [`STUDY FIRST: ${s.study}`] : []),
    ...list('BUILD', s.build),
    ...list('WATCH OUT', s.watch_out),
    ...list('DONE WHEN', s.checks.map((c) => `${c.id} [${c.status}] ${c.text}`)),
    ...(s.summary ? ['', `SO FAR: ${s.summary}`] : []),
    ...s.standards.flatMap((k) => list(`STANDARD "${k}": ${plan.standards[k].title}. ${plan.standards[k].about}`, plan.standards[k].points)),
    ...(s.carries.length ? ['', `Carries ideas of ${s.carries.join(', ')}. Their briefs are in archive/valley-plan.json.`] : []),
  ].join('\n');
}

const asked = process.argv[2];
if (asked === 'list') {
  for (const s of stories.filter((x) => !closed(x) && (ready(x) || x.assignee))) {
    console.log(`${s.code}  ${s.title}${s.assignee ? `  (${s.assignee})` : ''}${s.status === 'in_progress' ? '  [begun]' : ''}`);
  }
} else {
  const s = asked ? byCode.get(asked) : stories.find((x) => ready(x) && x.status === 'in_progress') ?? stories.find(ready);
  if (!s) {
    console.error(asked ? `There is no ${asked} in POL.json. An older one is in archive/valley-plan.json.` : 'Nothing is ready to be taken.');
    process.exitCode = 1;
  } else console.log(inFull(s));
}
