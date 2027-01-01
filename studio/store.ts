import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
// The store of finished art: pictures, models and sounds that the studio makes and the game shows.
// A pack is one folder of art in one file, named after what is in it, so a pack never changes: new art is a new pack.
// art/manifest.json says which packs the game uses now.

export interface Pack {
  /** Where in the world it belongs, such as lantern-halt. Each place has a limit of its own. */
  place: string;
  name: string;
  /** sha256 of the whole pack. */
  hash: string;
  size: number;
  files: number;
}
export interface Folders { manifest: string; packs: string; laid: string }

/** In the repository: the list, the packs, and where the packs are laid out for the site. */
export const HERE: Folders = { manifest: 'art/manifest.json', packs: 'art/packs', laid: 'public/art' };

const MB = 1_000_000;
/** In bytes. The packs are in the repository for now, and it has to stay under 1 GB with its history. */
export const LIMIT = { pack: 95 * MB, place: 45 * MB, repository: 300 * MB, game: 800 * MB };

const WORD = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const title = (p: Pack): string => `${p.place}/${p.name}`;
export const fileOf = (p: Pack): string => `${p.place}-${p.name}-${p.hash.slice(0, 16)}.pack`;
const hashOf = (bytes: Uint8Array): string => createHash('sha256').update(bytes).digest('hex');

export const readManifest = (at: Folders): Pack[] => (JSON.parse(fs.readFileSync(at.manifest, 'utf8')) as { packs: Pack[] }).packs;

/** What is wrong with these packs, in words. */
export function slips(packs: readonly Pack[]): string[] {
  const sum = (list: readonly Pack[]): number => list.reduce((n, p) => n + p.size, 0);
  const over = (what: string, size: number, limit: number): string[] => (
    size > limit ? [`${what} is ${(size / MB).toFixed(1)} MB, and ${limit / MB} MB is the most`] : []);
  const names = packs.map(title);
  return [
    ...packs.filter((p) => !WORD.test(p.place) || !WORD.test(p.name)).map((p) => `${title(p)} is not in small letters, numbers and hyphens`),
    ...names.filter((n, k) => names.indexOf(n) !== k).map((n) => `${n} is there twice`),
    ...packs.flatMap((p) => over(title(p), p.size, LIMIT.pack)),
    ...[...new Set(packs.map((p) => p.place))].flatMap((place) => over(place, sum(packs.filter((p) => p.place === place)), LIMIT.place)),
    ...over('the art in the repository', sum(packs), LIMIT.repository),
    ...over('the art of the game', sum(packs), LIMIT.game),
  ];
}

const under = (dir: string): string[] => (fs.existsSync(dir)
  ? fs.readdirSync(dir, { recursive: true, withFileTypes: true }).filter((f) => f.isFile())
    .map((f) => path.relative(dir, path.join(f.parentPath, f.name)).split(path.sep).join('/')).sort()
  : []);

/** A line that names each file and its size, and then the files one after the other. The same files always make the same pack. */
function wrap(folder: string): { bytes: Buffer; files: number } {
  const names = under(folder).filter((f) => !f.split('/').some((part) => part.startsWith('.')));
  const all = names.map((f) => fs.readFileSync(path.join(folder, f)));
  const list = JSON.stringify(names.map((f, k) => [f, all[k].length]));
  return { bytes: Buffer.concat([Buffer.from(`${list}\n`), ...all]), files: names.length };
}

function unwrap(bytes: Buffer): [string, Buffer][] {
  let at = bytes.indexOf('\n') + 1;
  return (JSON.parse(bytes.toString('utf8', 0, at)) as [string, number][]).map(([file, size]) => {
    if (path.isAbsolute(file) || file.split('/').includes('..')) throw new Error(`${file} leads out of its folder`);
    at += size;
    return [file, bytes.subarray(at - size, at)];
  });
}

/** Packs a folder and puts it in the list, in the place of the pack that had its name. Refuses what is too large before anything is written. */
export function send(folder: string, place: string, name: string, at: Folders = HERE): { pack: Pack; isNew: boolean } {
  const { bytes, files } = wrap(folder);
  if (!files) throw new Error(`${folder} has no files`);
  const pack: Pack = { place, name, hash: hashOf(bytes), size: bytes.length, files };
  const before = fs.existsSync(at.manifest) ? readManifest(at) : [];
  const packs = [...before.filter((p) => title(p) !== title(pack)), pack].sort((a, b) => (title(a) < title(b) ? -1 : 1));
  const wrong = slips(packs);
  if (wrong.length) throw new Error(wrong.join('; '));
  const isNew = !fs.existsSync(path.join(at.packs, fileOf(pack)));
  fs.mkdirSync(at.packs, { recursive: true });
  if (isNew) fs.writeFileSync(path.join(at.packs, fileOf(pack)), bytes);
  fs.writeFileSync(at.manifest, `${JSON.stringify({ packs }, null, 2)}\n`);
  // the history of git keeps the one before, for whoever goes back to an older version
  for (const p of before) if (!packs.some((q) => fileOf(q) === fileOf(p))) fs.rmSync(path.join(at.packs, fileOf(p)), { force: true });
  return { pack, isNew };
}

/** The bytes of a pack, or an error that names it when they are not what the list says. */
function open(pack: Pack, at: Folders): Buffer {
  const file = path.join(at.packs, fileOf(pack));
  if (!fs.existsSync(file)) throw new Error(`The pack ${title(pack)} is missing: ${file}`);
  const bytes = fs.readFileSync(file);
  if (hashOf(bytes) !== pack.hash) throw new Error(`The pack ${title(pack)} is damaged: ${file} is not what the list says`);
  return bytes;
}

/** Lays every pack out for the site, as <place>/<name>/. Writes only what is not there yet, and takes away what no pack holds. */
export function lay(at: Folders = HERE): { packs: number; written: number; removed: number } {
  const packs = readManifest(at);
  // all are read and checked before the first file changes
  const wanted = new Map<string, Buffer>(packs.flatMap((p) => unwrap(open(p, at)).map(([f, bytes]) => [`${title(p)}/${f}`, bytes] as [string, Buffer])));
  const there = under(at.laid);
  const old = there.filter((f) => !wanted.has(f));
  for (const f of old) fs.rmSync(path.join(at.laid, f));
  let written = 0;
  for (const [f, bytes] of wanted) {
    const to = path.join(at.laid, f);
    if (there.includes(f) && fs.readFileSync(to).equals(bytes)) continue;
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.writeFileSync(to, bytes);
    written++;
  }
  return { packs: packs.length, written, removed: old.length };
}
