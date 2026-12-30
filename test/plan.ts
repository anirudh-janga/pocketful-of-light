import { readFileSync } from 'node:fs';
import { must } from './say.ts';
// Is the plan in POL.json sound? Several agents write in it, so a slip is found here and not by the next reader.
interface Check { id: number; status: string; evidence: string }
interface Story { code: string; status: string; checks: Check[]; absorbs?: string[]; decision?: { date: string; why: string } }
interface Wave { title: string; stories: Story[]; finished?: string; record?: boolean }
const { plan } = JSON.parse(readFileSync('POL.json', 'utf8')) as { plan: { waves: Wave[]; decisions: { what: string; why: string }[] } };

const DAY = /^\d{4}-\d\d-\d\d$/;
const closed = (s: Story): boolean => ['done', 'wont_do', 'cancelled'].includes(s.status);
const twice = <T>(list: readonly T[]): T[] => list.filter((v, k) => list.indexOf(v) !== k);
/** What is wrong with these waves, in words. */
export function slips(waves: readonly Wave[]): string[] {
  const stories = waves.flatMap((w) => w.stories);
  const codes = new Set(stories.map((s) => s.code));
  return [
    ...twice(stories.map((s) => s.code)).map((c) => `${c} is there twice`),
    ...twice(stories.flatMap((s) => s.checks.map((c) => c.id))).map((c) => `check ${c} is there twice`),
    ...stories.filter((s) => !['todo', 'in_progress', 'blocked'].includes(s.status) && !closed(s)).map((s) => `${s.code} is ${s.status}`),
    ...stories.filter((s) => s.status === 'wont_do' && !(s.decision?.why && DAY.test(s.decision.date))).map((s) => `${s.code} does not say why`),
    ...stories.flatMap((s) => (s.absorbs ?? []).filter((c) => !codes.has(c)).map((c) => `${s.code} absorbs ${c}, which is gone`)),
    ...stories.flatMap((s) => s.checks.filter((c) => c.status === 'passed' && !c.evidence).map((c) => `check ${c.id} of ${s.code} has no evidence`)),
    ...waves.filter((w) => !w.record && w.stories.every(closed) !== DAY.test(w.finished ?? ''))
      .map((w) => (w.finished ? `${w.title} is not finished` : `${w.title} is finished and does not say when`)),
  ];
}

const found = slips(plan.waves);
must('the plan is sound', !found.length, found.slice(0, 9).join('; '));
must('every decision says why', plan.decisions.every((d) => d.what && d.why));

const story = (code: string, status: string, more: Partial<Story> = {}): Story => ({ code, status, checks: [], ...more });
const wave = (stories: Story[], more: Partial<Wave> = {}): Wave => ({ title: 'One', stories, ...more });
must('a slip in the plan is found', [
  [wave([story('A', 'todo'), story('A', 'todo')])], [wave([story('A', 'done')])], [wave([story('A', 'todo')], { finished: '2027-01-01' })],
  [wave([story('A', 'todo'), story('B', 'wont_do')])], [wave([story('A', 'todo', { absorbs: ['B'] })])],
  [wave([story('A', 'todo', { checks: [{ id: 1, status: 'passed', evidence: '' }] })])],
].every((w) => slips(w).length === 1));
