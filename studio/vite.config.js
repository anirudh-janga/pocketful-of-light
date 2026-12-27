import { defineConfig } from 'vite';
export default defineConfig({ base: './', build: { outDir: '../dist-studio', emptyOutDir: true, assetsInlineLimit: 1e8, modulePreload: false } });
