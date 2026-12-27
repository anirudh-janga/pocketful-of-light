import { defineConfig } from 'vite';
export default defineConfig({ base: './', build: { outDir: '../dist/valley', emptyOutDir: true, target: 'es2020', chunkSizeWarningLimit: 2000 } });
