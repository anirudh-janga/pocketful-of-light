// Where Blender lives: a Python package, fetched once into a folder of its own outside the project. Nothing the
// player gets needs it.
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const VERSION = '5.3.1'; // another one may give other bytes
/** The Python that has Blender in it. */
exports.python = () => {
  if (process.env.BLENDER_PYTHON) return process.env.BLENDER_PYTHON;
  const home = path.join(os.homedir(), '.cache', `blender-${VERSION}`);
  const python = path.join(home, 'bin', 'python');
  if (fs.existsSync(python)) return python;
  console.log('Fetching Blender, about 430 MB. This happens once.');
  const run = (what, ...words) => execFileSync(what, words, { stdio: ['ignore', 'inherit', 'inherit'] });
  run('python3', '-m', 'venv', home);
  run(python, '-m', 'pip', 'install', '--quiet', `bpy==${VERSION}`);
  return python;
};
