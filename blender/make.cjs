// npm run shapes -- boulder [--same]: runs blender/boulder.py in Blender and writes src/things/shapes/boulder.json.
// `--same` writes nothing, and says whether the script still gives the file we keep. Nothing else in the
// project needs Blender.
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { python } = require('./home.cjs');

const run = (...words) => execFileSync(python(), words, { stdio: ['ignore', 'inherit', 'inherit'] });

const words = process.argv.slice(2);
const same = words.includes('--same');
const ids = words.filter((w) => !w.startsWith('--'));
if (!ids.length) throw Error('Say what to make: npm run shapes -- boulder');
for (const id of ids) {
  const kept = path.join('src', 'things', 'shapes', `${id}.json`);
  const made = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'shapes-')), `${id}.json`);
  run(path.join('blender', `${id}.py`), made);
  const equal = fs.existsSync(kept) && fs.readFileSync(kept).equals(fs.readFileSync(made));
  if (!same) fs.copyFileSync(made, kept);
  console.log(`${id}: ${(fs.statSync(made).size / 1024).toFixed(0)} KB, ${equal ? 'the same as before' : 'different from before'}`);
  if (same && !equal) process.exitCode = 1;
}
