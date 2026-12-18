// ONE self-contained HTML file (inline classic script, no external requests) that opens from file://.
//   npm run build:single -- [--tag <name>] [--force]        ->  dist-single/rail-breaker-<tag>.html
//   npm run build:single-test                               ->  dist-single-test/rail-breaker.html  (window.__test hooks; scratch artifact for tests, overwritten each time)
// Turn 17 rules for dist-single/ (it holds builds the user keeps and compares):
//   - this script NEVER empties or deletes anything there: vite builds into a private scratch folder (.build-single-tmp, removed at the end)
//     and only the one output file is written;
//   - <tag> = --tag argument, else the git tag at HEAD, else the short commit; "-dirty" is appended if the working tree has uncommitted changes
//     (so a file name never claims a commit it was not built from);
//   - if that file already exists: same sha256 = nothing to do; different sha256 = REFUSED (exit 1) unless --force is given.
// How the file is made: vite builds the app as a single IIFE bundle (RB_SINGLE=1, see vite.config.ts); the <script type="module" src=...> tag is
// replaced with the bundle inlined at the END of <body> (a classic inline script, so the DOM must already exist).
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const argv = process.argv.slice(2);
const test = argv.includes('--test'), force = argv.includes('--force');
const ti = argv.indexOf('--tag'); const tagArg = ti >= 0 ? argv[ti + 1] : (argv.find(a => a.startsWith('--tag=')) || '').slice(6) || undefined;
if (ti >= 0 && (!tagArg || tagArg.startsWith('--'))) throw new Error('--tag needs a value');
const git = (...a) => { try { return execFileSync('git', a, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; } };

const tmp = path.join(root, '.build-single-tmp');
fs.rmSync(tmp, { recursive: true, force: true });
let page;
try {
  const args = ['vite', 'build', ...(test ? ['--mode', 'test'] : [])];
  execFileSync('npx', args, { cwd: root, stdio: 'inherit', env: { ...process.env, RB_SINGLE: '1', RB_OUT: path.basename(tmp) } });
  const html = fs.readFileSync(path.join(tmp, 'index.html'), 'utf8');
  const m = /<script type="module" crossorigin src="\.\/(assets\/[^"]+\.js)"><\/script>\s*/.exec(html);
  if (!m) throw new Error('module script tag not found in vite output');
  let js = fs.readFileSync(path.join(tmp, m[1]), 'utf8');
  if (/\bimport\s*\(|\bimport\.meta\b|^\s*(import|export)\s/m.test(js)) throw new Error('bundle still contains ES module syntax; it would not run as a classic script');
  js = js.replace(/<\/script/gi, '<\\/script');
  page = html.replace(m[0], '').replace('</body>', () => `<script>\n${js}</script>\n</body>`);
} finally { fs.rmSync(tmp, { recursive: true, force: true }); }

const out = path.join(root, test ? 'dist-single-test' : 'dist-single');
fs.mkdirSync(out, { recursive: true });
let name = 'rail-breaker.html';
if (!test) {
  let tag = tagArg || git('describe', '--tags', '--exact-match', 'HEAD') || git('rev-parse', '--short', 'HEAD') || 'untagged';
  if (!tagArg && git('status', '--porcelain', '--untracked-files=no')) tag += '-dirty';
  tag = tag.replace(/[^A-Za-z0-9._-]/g, '_');
  name = `rail-breaker-${tag}.html`;
}
const file = path.join(out, name);
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const ext = [...page.matchAll(/\b(?:src|href)="(?!#)[^"]+"/g)].map(x => x[0]);
const info = `${path.relative(root, file)}  ${page.length} B  sha256 ${sha(page)}  external references: ${ext.length ? ext.join(' ') : 'none'}`;
if (!test && fs.existsSync(file)) {
  const old = sha(fs.readFileSync(file));
  if (old === sha(page)) { console.log(`single file: already exists, identical, nothing written: ${info}`); process.exit(0); }
  if (!force) { console.error(`REFUSED: ${path.relative(root, file)} exists with a different sha256 (${old}); the new build is ${sha(page)}. Nothing written. Use --tag <other name>, or --force to overwrite.`); process.exit(1); }
  console.log('--force: overwriting (old sha256 ' + old + ')');
}
fs.writeFileSync(file, page);
console.log('single file: ' + info);
