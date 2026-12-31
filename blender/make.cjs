// npm run shapes -- boulder [--same]: runs blender/boulder.py in Blender and writes src/things/shapes/boulder.json.
// `--same` writes nothing, and says whether the script still gives the file we keep. Blender is a Python package
// here, fetched once into a folder of its own outside the project. Nothing else in the project needs it.
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const VERSION = '5.3.1'; // another one may give other bytes
const home = path.join(os.homedir(), '.cache', `blender-${VERSION}`);
const python = process.env.BLENDER_PYTHON || path.join(home, 'bin', 'python');
const run = (what, ...words) => execFileSync(what, words, { stdio: ['ignore', 'inherit', 'inherit'] });

const words = process.argv.slice(2);
const same = words.includes('--same');
const ids = words.filter((w) => !w.startsWith('--'));
if (!ids.length) throw Error('Say what to make: npm run shapes -- boulder');
if (!fs.existsSync(python)) {
  console.log('Fetching Blender, about 430 MB. This happens once.');
  run('python3', '-m', 'venv', home);
  run(python, '-m', 'pip', 'install', '--quiet', `bpy==${VERSION}`);
}
for (const id of ids) {
  const kept = path.join('src', 'things', 'shapes', `${id}.json`);
  const made = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'shapes-')), `${id}.json`);
  run(python, path.join('blender', `${id}.py`), made);
  const equal = fs.existsSync(kept) && fs.readFileSync(kept).equals(fs.readFileSync(made));
  if (!same) fs.copyFileSync(made, kept);
  console.log(`${id}: ${(fs.statSync(made).size / 1024).toFixed(0)} KB, ${equal ? 'the same as before' : 'different from before'}`);
  if (same && !equal) process.exitCode = 1;
}
