import { defineConfig } from 'vite';
// Two pages: the demo world, and the catalogue of everything in it.
export default defineConfig({
  base: './',
  worker: { format: 'es' },
  build: { outDir: 'dist', emptyOutDir: true, target: 'es2022', chunkSizeWarningLimit: 1500, rollupOptions: { input: ['index.html', 'catalogue.html'] } },
});
