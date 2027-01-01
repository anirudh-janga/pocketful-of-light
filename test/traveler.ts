import { LONGEST, LOOKS, read, tidy, write } from '../game/people/travelers.ts';
import { must } from './say.ts';
// Who you chose to be comes back as you left it, and a name is always fit to be shown.
for (const { id, name } of LOOKS) {
  must(`${id} is called ${name} until you give a name`, tidy('  ', id) === name);
  const c = { who: id, name: 'Zoë 🌼' };
  must(`${id} is remembered with the name`, JSON.stringify(read(write(c))) === JSON.stringify(c));
}
const { id, name } = LOOKS[0];
must('spaces are put in order', tidy('  Mary \n  Ann ', id) === 'Mary Ann');
must('a long name is cut, and never in the middle of a sign', tidy('🌼'.repeat(40), id) === '🌼'.repeat(LONGEST));
for (const odd of [null, '', 'no', '[]', '7', '{"who":"nobody","name":"A"}']) must(`${odd} counts as nobody chosen`, read(odd) === null);
must('a name that went missing is lent again', read(`{"version":1,"who":"${id}"}`)?.name === name);
