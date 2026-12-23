// Shared helpers for the browser tests (Playwright is the global one already on this machine; it is NOT a project dependency).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
export const { chromium } = require(process.env.PLAYWRIGHT_PATH || '/opt/node22/lib/node_modules/playwright');
export const ROOT = path.resolve(import.meta.dirname, '..');
export const LAUNCH = { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json' };

/** static file server for a build folder; returns {url, close()} */
export function serve(dir) {
  const srv = http.createServer((req, res) => {
    let f = path.join(dir, decodeURIComponent(req.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html';
    if (!f.startsWith(dir) || !fs.existsSync(f)) { res.statusCode = 404; res.end('not found'); return; }
    res.setHeader('content-type', MIME[path.extname(f)] || 'application/octet-stream'); res.end(fs.readFileSync(f));
  });
  return new Promise(r => srv.listen(0, '127.0.0.1', () => r({ url: `http://127.0.0.1:${srv.address().port}/`, close: () => srv.close() })));
}

/** where a "target" lives: 'dist-test' (http), 'single-test' (file://), or 'reference' (the frozen single-file original, file://) */
export async function target(name) {
  if (name === 'reference-intro') return { url: 'file://' + path.join(ROOT, 'reference/rail-breaker.intro-merged.html'), close() {} };   // the APPROVED intro (tag intro-merged, see reference/SOURCE.md): reference for the intro_* frames
  if (name === 'reference') return { url: 'file://' + path.join(ROOT, 'reference/rail-breaker.single-file.html'), close() {} };
  if (name === 'single-test') return { url: 'file://' + path.join(ROOT, 'dist-single-test/rail-breaker.html'), close() {} };
  if (name.startsWith('single:')) return { url: 'file://' + path.join(ROOT, 'dist-single', name.slice(7)), close() {} };   // e.g. 'single:rail-breaker-main.html'
  if (name === 'single') return { url: 'file://' + (process.env.RB_SINGLE_FILE || path.join(ROOT, 'dist-single/rail-breaker.html')), close() {} };   // RB_SINGLE_FILE: set by tests/run-gates13.mjs
  if (name === 'dist-test') return serve(path.join(ROOT, 'dist-test'));
  if (name === 'dist') return serve(path.join(ROOT, 'dist'));
  throw new Error('unknown target ' + name);
}

/** the deterministic setup of evidence/turn11/intro_cap.js: manual rAF + fixed LCG for Math.random */
export const DETERMINISTIC = () => {
  window.__cb = null; window.requestAnimationFrame = cb => { window.__cb = cb; return 1; };
  Math.random = (() => { let s = 12345; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })();
};
