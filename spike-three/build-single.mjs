// One-file build of the spike page, same recipe as tools/build-single.mjs (inline classic script at the end of <body>).
//   node spike-three/build-single.mjs [--no-three]   ->  dist-spike-single/spike-three.html
import { execFileSync } from 'node:child_process';
import fs from 'node:fs'; import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..'), out = path.join(root, 'dist-spike-single');
execFileSync('npx', ['vite', 'build', '-c', 'spike-three/vite.config.ts'], { cwd: root, stdio: 'inherit', env: { ...process.env, RB_SINGLE: '1', RB_OUT: 'dist-spike-single' } });
const html = fs.readFileSync(path.join(out, 'spike-three.html'), 'utf8');
const m = /<script type="module" crossorigin src="\.\/(assets\/[^"]+\.js)"><\/script>\s*/.exec(html); if (!m) throw new Error('script tag not found');
let js = fs.readFileSync(path.join(out, m[1]), 'utf8').replace(/<\/script/gi, '<\\/script');
const page = html.replace(m[0], '').replace('</body>', () => `<script>\n${js}</script>\n</body>`);
fs.rmSync(path.join(out, 'assets'), { recursive: true, force: true }); fs.rmSync(path.join(out, 'spike-three.html'));
fs.writeFileSync(path.join(out, 'spike-three.html'), page);
console.log(`spike single file: ${(page.length / 1024).toFixed(1)} KB`);
