import { defineConfig } from 'vite';
// Three pages: the demo world, the catalogue of everything in it, and the art style by itself.
export default defineConfig({
  base: './',
  worker: { format: 'es' },
  build: {
    outDir: 'dist', emptyOutDir: true, target: 'es2022', chunkSizeWarningLimit: 1500,
    rolldownOptions: {
      input: ['index.html', 'catalogue.html', 'style.html'],
      // the drawing library is most of the download and seldom changes, so whoever comes back keeps the one they have
      output: { codeSplitting: { groups: [{ name: 'three', test: /node_modules[\\/]three[\\/]/ }] } },
    },
  },
});
