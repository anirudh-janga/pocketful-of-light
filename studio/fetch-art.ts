import { lay } from './store.ts';
// npm run art: checks every pack and lays the art out in public/art/, where the site is built from. It runs before each build.
const { packs, written, removed } = lay();
console.log(`Art: ${packs} ${packs === 1 ? 'pack' : 'packs'} checked, ${written} files written, ${removed} taken away.`);
