import { defineConfig } from 'vite';

// Three ways to build (see package.json scripts):
//   vite build                       -> dist/         normal multi-file build (needs http, modules do not load from file://)
//   vite build --mode test           -> dist-test/    same + window.__test hooks used by tests/ (not in dist/)
//   RB_SINGLE=1 vite build [--mode test] + tools/inline.mjs
//                                    -> ONE self-contained index.html with a classic inline script (opens from file://)
const single = process.env.RB_SINGLE === '1';

export default defineConfig(({ mode }) => ({
  base: './',
  build: {
    outDir: process.env.RB_OUT || (mode === 'test' ? 'dist-test' : 'dist'),
    emptyOutDir: true,
    modulePreload: false,
    chunkSizeWarningLimit: 2000,
    rollupOptions: single ? { output: { format: 'iife', inlineDynamicImports: true } } : {},
  },
  server: { host: '127.0.0.1' },
}));
