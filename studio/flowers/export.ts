import { mkdirSync, writeFileSync } from 'node:fs';
import { Color } from 'three';
import { V, createRng, lerp } from './draw/frame.ts';
import { PlantMesh, WIDE } from './draw/mesh.ts';
import { STUDIES } from './recipes/index.ts';
import { SPECIES } from './species/all.ts';
import type { FlowerSpecies } from './species/all.ts';

// node studio/flowers/export.ts FOLDER [ids, or all] [fine] [variants]
// Draws each flower from its recipe and writes it down for Blender: corners (3), what is known of each (WIDE), triangles.
const STEM = new Color('#4f8a3a');
const LEAF = new Color('#5f9a42');
const WHITE = new Color('#ffffff');
const PARALLEL = new Set(
  (
    'daffodil bluebell snowdrop lilyofthevalley waterflag solomons-seal snakes-head autumn-crocus tulip crocus hyacinth iris muscari allium ' +
    'crown-imperial foxtail-lily madonna-lily persian-lily squill lily daylily grass hosta japanese-iris spider-lily toad-lily cymbidium ' +
    'tiger-lily hakone-grass moth-orchid vanda siam-tulip gladiolus red-hot-poker agapanthus clivia aloe freesia crocosmia nerine ' +
    'flame-lily ladys-slipper yucca tuberose tiger-flower guaria-morada alstroemeria amaryllis bromeliad copihue kangaroo-paw cooktown-orchid'
  ).split(' '),
);

/** One flower, grown from its recipe: the same numbers always give the same plant. */
export function grow(sp: FlowerSpecies, variant: number, fine: number) {
  const rng = createRng(1000 + SPECIES.indexOf(sp) * 97 + variant * 13);
  const m = new PlantMesh();
  m.parallel = PARALLEL.has(sp.id);
  m.leafy = sp.form.kind === 'foliage';
  const h = lerp(sp.height[0], sp.height[1], rng());
  const [stem, leaf] = m.leafy ? [WHITE, WHITE] : [STEM, LEAF];
  const H = { LEAF: leaf, STEM: stem, isFar: () => false, fine };
  const head = STUDIES[sp.id]({ m, rng, far: false, q: 1, fine, h, stem, leaf, H, autumn: false, up: (t) => V(0, h * t, 0) });
  return { m, head };
}

const [folder, which = 'all', fine = '1', variants = '1'] = process.argv.slice(2);
if (folder) {
  mkdirSync(folder, { recursive: true });
  const ids = which === 'all' ? SPECIES.map((s) => s.id) : which.split(',');
  for (const id of ids) {
    const sp = SPECIES.find((s) => s.id === id);
    if (!sp) throw new Error(`There is no flower called ${id}`);
    for (let v = 0; v < Number(variants); v++) {
      const { m, head } = grow(sp, v, Number(fine));
      const n = m.pos.length / 3;
      const buf = Buffer.concat([
        Buffer.from(new Uint32Array([n, m.tris.length, WIDE]).buffer),
        Buffer.from(new Float32Array(m.pos).buffer),
        Buffer.from(new Float32Array(m.info).buffer),
        Buffer.from(new Uint32Array(m.tris).buffer),
      ]);
      writeFileSync(`${folder}/${id}-${v}.plant`, buf);
      const broken = m.pos.some((x) => !Number.isFinite(x));
      console.log(`${id}-${v}: ${Math.round(m.triangles / 1000)}k triangles, ${head.toFixed(2)} high${broken ? ', BROKEN' : ''}`);
    }
  }
  writeFileSync(`${folder}/species.json`, JSON.stringify(SPECIES));
}
