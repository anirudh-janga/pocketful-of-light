import { defineConfig } from 'vite';

// The older pixel game. It is built into dist/pixel; the valley is the front page.
export default defineConfig({
  base: './',
  build: {
    outDir: 'dist/pixel',
    emptyOutDir: true,
    target: 'es2020',
    chunkSizeWarningLimit: 2000,
  },
  server: { host: true },
});
