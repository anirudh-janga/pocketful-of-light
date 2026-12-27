import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
const page = (n) => fileURLToPath(new URL(n, import.meta.url));
// index.html is the frame that stays; ride.html is the game, one place at a time
export default defineConfig({ base: './', build: { outDir: '../dist', emptyOutDir: true, target: 'es2020', chunkSizeWarningLimit: 2000, rollupOptions: { input: { index: page('index.html'), ride: page('ride.html'), catalogue: page('catalogue.html') } } } });
