import { defineConfig } from 'vite';
import type { Plugin } from 'vite';
// The painted village, and the three pages of the old valley: its world, the catalogue of everything in it, and the art style by itself.

/**
 * The page and its makers (src/detail/maker.ts) need the same drawings of things. Left alone, Vite packs a worker
 * with copies of all it uses, and every thing would be fetched twice. This makes the maker one more way in to the
 * same build, so that both share the files. While developing nothing is packed, and Vite's own way is used.
 */
const sharedMakers = (): Plugin => {
  const own = "new URL('./maker.ts', import.meta.url)";
  return {
    name: 'shared-makers', apply: 'build', enforce: 'pre',
    transform(code, id) {
      if (!id.endsWith('/src/detail/store.ts')) return null;
      if (!code.includes(own)) this.error('store.ts no longer starts its makers in the way that vite.config.ts looks for');
      const file = this.emitFile({ type: 'chunk', id: 'src/detail/maker.ts', name: 'maker' });
      return code.replace(own, `import.meta.ROLLUP_FILE_URL_${file}`);
    },
  };
};

/** What is written for the graphics chip is text, so its comments would be sent to every player. They stay here instead. */
const bareShaders = (): Plugin => ({
  name: 'bare-shaders', apply: 'build', enforce: 'pre',
  transform: (code, id) => (id.includes('/src/style/') ? { code: code.replace(/(^|[ \t])\/\/[^\n`]*$/gm, '$1'), map: null } : null),
});

export default defineConfig({
  base: './',
  plugins: [sharedMakers(), bareShaders()],
  worker: { format: 'es' },
  build: {
    outDir: 'dist', emptyOutDir: true, target: 'es2022', chunkSizeWarningLimit: 1500,
    // a maker has no document to put a preload in, so only the pages name theirs
    modulePreload: { resolveDependencies: (_file, needs, { hostType }) => (hostType === 'html' ? needs : []) },
    rolldownOptions: {
      input: ['index.html', 'village.html', 'garden.html', 'home.html', 'catalogue.html', 'valley-catalogue.html', 'style.html'],
      // the drawing library is most of the download and seldom changes, so whoever comes back keeps the one they have
      output: { codeSplitting: { groups: [{ name: 'three', test: /node_modules[\\/]three[\\/]/ }] } },
    },
  },
});
