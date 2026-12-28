import { defineConfig } from 'vite';
// Three pages: the demo world, the catalogue of everything in it, and the art style by itself.
export default defineConfig({
  base: './',
  worker: { format: 'es' },
  build: { outDir: 'dist', emptyOutDir: true, target: 'es2022', chunkSizeWarningLimit: 1500, rollupOptions: { input: ['index.html', 'catalogue.html', 'style.html'] } },
});
