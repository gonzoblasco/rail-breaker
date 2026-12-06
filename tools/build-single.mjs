// Fallback build: ONE self-contained HTML file (inline classic script, no external requests) that opens from file://.
//   node tools/build-single.mjs [--test]   ->  dist-single/rail-breaker.html   (--test: dist-single-test/, with window.__test hooks)
// How: vite builds the app as a single IIFE bundle (RB_SINGLE=1, see vite.config.ts); this script then replaces the
// <script type="module" src=...> tag with the bundle inlined at the END of <body> (a classic inline script runs
// before DOMContentLoaded would matter, so the DOM must already exist: that is why it goes last, like the old file).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const test = process.argv.includes('--test');
const out = path.join(root, test ? 'dist-single-test' : 'dist-single');
const args = ['vite', 'build', ...(test ? ['--mode', 'test'] : [])];
execFileSync('npx', args, { cwd: root, stdio: 'inherit', env: { ...process.env, RB_SINGLE: '1', RB_OUT: path.basename(out) } });

const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
const m = /<script type="module" crossorigin src="\.\/(assets\/[^"]+\.js)"><\/script>\s*/.exec(html);
if (!m) throw new Error('module script tag not found in vite output');
let js = fs.readFileSync(path.join(out, m[1]), 'utf8');
if (/\bimport\s*\(|\bimport\.meta\b|^\s*(import|export)\s/m.test(js)) throw new Error('bundle still contains ES module syntax; it would not run as a classic script');
js = js.replace(/<\/script/gi, '<\\/script');
const page = html.replace(m[0], '').replace('</body>', () => `<script>\n${js}</script>\n</body>`);
fs.rmSync(path.join(out, 'assets'), { recursive: true, force: true });
fs.rmSync(path.join(out, 'index.html'));
const file = path.join(out, 'rail-breaker.html');
fs.writeFileSync(file, page);
const ext = [...page.matchAll(/\b(?:src|href)="(?!#)[^"]+"/g)].map(x => x[0]);
console.log(`single file: ${path.relative(root, file)}  ${(page.length / 1024).toFixed(1)} KB  external references: ${ext.length ? ext.join(' ') : 'none'}`);
