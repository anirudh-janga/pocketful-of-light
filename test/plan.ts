import { readFileSync } from 'node:fs';
import { must } from './say.ts';
// Is the plan in POL.json sound? Several agents write in it, so a slip is found here and not by the next reader.
interface Check { id: string; text: string; status: string; evidence: string }
interface Story {
  code: string; title: string; status: string; goal: string; vision: string; build: string[]; checks: Check[];
  standards: string[]; after: string[]; carries: string[]; decision?: { date: string; why: string };
}
interface Wave { title: string; stories: Story[]; finished?: string }
interface Plan { waves: Wave[]; standards: Record<string, unknown>; decisions: { what: string; why: string }[] }
interface Old { code: string; status: string; decision?: { why: string; now: string[] } }
const read = (file: string): unknown => JSON.parse(readFileSync(file, 'utf8'));
const { plan } = read('POL.json') as { plan: Plan };
const before = (read('archive/valley-plan.json') as { plan: { waves: { stories: Old[] }[] } }).plan.waves.flatMap((w) => w.stories);

const DAY = /^\d{4}-\d\d-\d\d$/;
const closed = (s: { status: string }): boolean => ['done', 'wont_do'].includes(s.status);
const twice = <T>(list: readonly T[]): T[] => list.filter((v, k) => list.indexOf(v) !== k);

/** Stories that wait for each other in a circle, so that none could ever begin. */
function circles(stories: readonly Story[]): string[] {
  const free = new Set<string>();
  for (let more = true; more;) {
    const next = stories.filter((s) => !free.has(s.code) && s.after.every((c) => free.has(c)));
    next.forEach((s) => free.add(s.code));
    more = next.length > 0;
  }
  return stories.filter((s) => !free.has(s.code)).map((s) => s.code);
}

/** What is wrong with these waves, in words. */
export function slips(waves: readonly Wave[], standards: readonly string[], old: readonly string[]): string[] {
  const stories = waves.flatMap((w) => w.stories);
  const codes = new Set(stories.map((s) => s.code));
  const lost = stories.flatMap((s) => s.after.filter((c) => !codes.has(c)).map((c) => `${s.code} waits for ${c}, which is gone`));
  return [
    ...twice(stories.map((s) => s.code)).map((c) => `${c} is there twice`),
    ...twice(stories.flatMap((s) => s.checks.map((c) => c.id))).map((c) => `check ${c} is there twice`),
    ...stories.filter((s) => !['todo', 'in_progress', 'blocked'].includes(s.status) && !closed(s)).map((s) => `${s.code} is ${s.status}`),
    ...stories.filter((s) => s.status === 'wont_do' && !(s.decision?.why && DAY.test(s.decision.date))).map((s) => `${s.code} does not say why`),
    ...stories.filter((s) => !(s.title && s.goal && s.vision && s.build.length && s.checks.length))
      .map((s) => `${s.code} lacks a title, goal, vision, steps or checks`),
    ...stories.flatMap((s) => s.standards.filter((k) => !standards.includes(k)).map((k) => `${s.code} names the standard ${k}, which is not there`)),
    ...stories.flatMap((s) => s.carries.filter((c) => !old.includes(c)).map((c) => `${s.code} carries ${c}, which never was`)),
    ...lost,
    ...(lost.length ? [] : circles(stories).slice(0, 1).map((c) => `${c} waits for itself in a circle`)),
    ...stories.flatMap((s) => s.checks.filter((c) => c.status === 'passed' && !c.evidence).map((c) => `check ${c.id} has no evidence`)),
    ...waves.filter((w) => w.stories.every(closed) !== DAY.test(w.finished ?? ''))
      .map((w) => (w.finished ? `${w.title} is not finished` : `${w.title} is finished and does not say when`)),
  ];
}

const found = slips(plan.waves, Object.keys(plan.standards), before.map((s) => s.code));
must('the plan is sound', !found.length, found.slice(0, 9).join('; '));
must('every decision says why', plan.decisions.every((d) => d.what && d.why));

// ---- the plan of the 3D valley is kept whole: nothing in it is open, and each idea that goes on can be followed
const codes = new Set(plan.waves.flatMap((w) => w.stories.map((s) => s.code)));
must('the old plan is kept whole', before.length === 883, `${before.length}`);
must('no old story is open', before.every((s) => closed(s) || s.status === 'cancelled'));
const astray = before.filter((s) => s.decision?.now?.some((c) => !codes.has(c))).map((s) => s.code);
must('old stories lead to stories that are there', !astray.length, astray.slice(0, 9).join('; '));

const check = (more: Partial<Check> = {}): Check => ({ id: '1', text: 'x', status: 'pending', evidence: '', ...more });
const story = (code: string, status: string, more: Partial<Story> = {}): Story => (
  { code, title: 'x', status, goal: 'x', vision: 'x', build: ['x'], checks: [check({ id: code })], standards: [], after: [], carries: [], ...more });
const wave = (stories: Story[], more: Partial<Wave> = {}): Wave => ({ title: 'One', stories, ...more });
const bad: Wave[] = [
  wave([story('A', 'done')]), wave([story('A', 'todo')], { finished: '2027-01-01' }), wave([story('A', 'todo'), story('B', 'wont_do')]),
  wave([story('A', 'todo'), story('A', 'todo', { checks: [check({ id: 'B' })] })]), wave([story('A', 'todo', { vision: '' })]),
  wave([story('A', 'todo', { after: ['B'] })]), wave([story('A', 'todo', { after: ['B'] }), story('B', 'todo', { after: ['A'] })]),
  wave([story('A', 'todo', { standards: ['none'] })]), wave([story('A', 'todo', { carries: ['POL-0'] })]),
  wave([story('A', 'todo', { checks: [check({ status: 'passed' })] })]),
];
const missed = bad.map((w, k) => [k, slips([w], [], []).length]).filter(([, n]) => n !== 1);
must('a slip in the plan is found', !missed.length, JSON.stringify(missed));
