// Spike build only (never used by the default build): the game page + a three.js renderer next to the current one.
//   RB_SINGLE=1 selects the one-file IIFE form, like the default single-file build.
import { defineConfig } from 'vite';
const single = process.env.RB_SINGLE === '1';
export default defineConfig({
  root: process.cwd(),
  base: './',
  build: {
    outDir: process.env.RB_OUT || 'dist-spike-three', emptyOutDir: true, modulePreload: false, chunkSizeWarningLimit: 4000,
    rollupOptions: { input: 'spike-three.html', ...(single ? { output: { format: 'iife', inlineDynamicImports: true } } : {}) },
  },
});
