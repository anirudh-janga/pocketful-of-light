import { fileOf, send } from './store.ts';
// npm run art:send -- FOLDER PLACE NAME: packs a folder of finished art. The game finds it under art/PLACE/NAME/.
const [folder, place, name] = process.argv.slice(2);
if (!name) throw new Error('Say which folder, which place and which name: npm run art:send -- /tmp/people lantern-halt people');
const { pack, isNew } = send(folder, place, name);
console.log(`${fileOf(pack)}: ${pack.files} files, ${(pack.size / 1e6).toFixed(1)} MB, ${isNew ? 'new' : 'already in the store'}.`);
