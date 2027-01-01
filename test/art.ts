import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileOf, HERE, LIMIT, lay, readManifest, send, slips } from '../studio/store.ts';
import type { Folders, Pack } from '../studio/store.ts';
import { must } from './say.ts';
// The store of art: what is packed comes out the same, a damaged pack is refused by name, and nothing grows too large.
const packs = readManifest(HERE);
must('the art is within its limits', !slips(packs).length, slips(packs).join('; '));
const kept = fs.readdirSync(HERE.packs).sort().join(' ');
must('the store holds the packs in the list and no others', kept === packs.map(fileOf).sort().join(' '), kept);

const pack = (place: string, name: string, size: number): Pack => ({ place, name, hash: '0'.repeat(64), size, files: 1 });
const many = (n: number, size: number): Pack[] => Array.from({ length: n }, (_, k) => pack(`p${k}`, 'land', size));
must('a place at its limit is fine', !slips([pack('a', 'land', LIMIT.place)]).length);
must('a place over its limit is found', slips([pack('a', 'land', LIMIT.place), pack('a', 'people', 1)]).length === 1);
must('too much for the repository is found', slips(many(7, 44e6)).length === 1);
must('too much for the game is found', slips(many(19, 44e6)).some((s) => s.startsWith('the art of the game')));
must('a name that is there twice is found', slips([pack('a', 'land', 1), pack('a', 'land', 1)]).length === 1);
must('a name that is not a plain word is found', slips([pack('a', '../land', 1)]).length === 1);

const box = fs.mkdtempSync(path.join(os.tmpdir(), 'art-'));
const at: Folders = { manifest: `${box}/manifest.json`, packs: `${box}/packs`, laid: `${box}/laid` };
const put = (file: string, text: string | Uint8Array): void => {
  fs.mkdirSync(path.dirname(`${box}/${file}`), { recursive: true });
  fs.writeFileSync(`${box}/${file}`, text);
};
const said = (what: () => unknown): string => {
  try { what(); } catch (e) { return (e as Error).message; }
  return '';
};
put('tree/day.webp', new Uint8Array([0, 10, 255, 10]));
put('tree/leaves/one.bin', '');
put('tree/.DS_Store', 'x');
const first = send(`${box}/tree`, 'meadow', 'oak', at);
must('hidden files stay out of a pack', first.pack.files === 2, `${first.pack.files}`);
must('the same art makes the same pack', !send(`${box}/tree`, 'meadow', 'oak', at).isNew);
must('a pack is laid out whole', lay(at).written === 2);
must('what comes out is what went in', fs.readFileSync(`${at.laid}/meadow/oak/day.webp`).equals(Buffer.from([0, 10, 255, 10])));
must('a second time writes nothing', lay(at).written === 0);
put('laid/meadow/oak/day.webp', 'oops');
put('laid/meadow/elm/day.webp', 'old');
const mended = lay(at);
must('a changed file is mended and an old one goes', mended.written === 1 && mended.removed === 1, JSON.stringify(mended));
put('tree/day.webp', 'new');
const second = send(`${box}/tree`, 'meadow', 'oak', at);
must('new art takes the place of the old', fs.readdirSync(at.packs).join() === fileOf(second.pack));

const file = `${at.packs}/${fileOf(second.pack)}`;
const bytes = fs.readFileSync(file);
bytes[bytes.length - 1] ^= 1;
fs.writeFileSync(file, bytes);
must('one wrong byte is refused, with the name', /meadow\/oak is damaged/.test(said(() => lay(at))), said(() => lay(at)));
must('a refused pack changes nothing', fs.readFileSync(`${at.laid}/meadow/oak/day.webp`).length === 4);
fs.rmSync(file);
must('a pack that is missing is named', /meadow\/oak is missing/.test(said(() => lay(at))));
must('an empty folder is refused', /no files/.test(said(() => send(`${box}/none`, 'meadow', 'oak', at))));
fs.rmSync(box, { recursive: true });
