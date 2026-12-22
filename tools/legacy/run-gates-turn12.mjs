// HISTORICAL (turn 12): compares against the frozen turn-11 baseline (old random sequence, pre-intro-fix captures) and is EXPECTED TO FAIL on bots and pixels since turn 13; use `npm run test:gates` (tests/run-gates13.mjs).
// One command for every turn-12 gate. Writes evidence/turn12/GATES.txt. Usage: node tests/run-gates.mjs [--skip-pixels]
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '../..');
const ev = path.join(root, '.gates/legacy-turn12'); fs.mkdirSync(ev, { recursive: true });   // untracked: running it never dirties evidence/
const skipPixels = process.argv.includes('--skip-pixels');
const rows = [];
function run(name, cmd, args, { expectJsonEqual } = {}) {
  const t0 = Date.now();
  const r = spawnSync(cmd, args, { cwd: root, encoding: 'utf8', env: { ...process.env, OUT: ev }, maxBuffer: 1 << 28 });
  fs.writeFileSync(path.join(ev, 'log_' + name.replace(/[^a-z0-9]+/gi, '_') + '.txt'), (r.stdout || '') + (r.stderr || ''));
  let ok = r.status === 0;
  if (ok && expectJsonEqual) ok = fs.readFileSync(expectJsonEqual[0]).equals(fs.readFileSync(expectJsonEqual[1]));
  rows.push({ name, ok, secs: ((Date.now() - t0) / 1000).toFixed(0) }); console.log((ok ? 'PASS ' : 'FAIL ') + name + `  (${rows.at(-1).secs}s)`);
}
const REF = path.join(root, 'evidence/turn11/bots11_final.json');
run('typecheck (tsc, sim fully typed)', 'npx', ['tsc', '--noEmit', '-p', '.']);
run('no missing names/imports in legacy modules', 'node', ['tools/check-names.mjs']);
for (const [n, a] of [['build', ['vite', 'build']], ['build test', ['vite', 'build', '--mode', 'test']]]) run(n, 'npx', a);
run('build single-file', 'node', ['tools/build-single.mjs']); run('build single-file (test hooks)', 'node', ['tools/build-single.mjs', '--test']);
run('bots in Node == turn-11 JSON (byte-identical)', 'node', ['tests/bots-node.mjs', path.join(ev, 'bots_node.json')], { expectJsonEqual: [path.join(ev, 'bots_node.json'), REF] });
for (const t of ['dist-test', 'single-test']) run(`bots in browser (${t}) == turn-11 JSON`, 'node', ['tests/bots-browser.mjs', t, path.join(ev, `bots_browser_${t}.json`)], { expectJsonEqual: [path.join(ev, `bots_browser_${t}.json`), REF] });
for (const t of ['dist-test', 'single-test']) run(`flow 17/17 (${t})`, 'node', ['tests/flow.mjs', t, path.join(ev, 'flow_' + t)]);
if (!skipPixels) { run('pixels: intro vs turn-11 captures + frozen original-vs-new', 'node', ['tests/pixel-gate.mjs', 'intro']); run('pixels: scripted session original vs dist/single/dist-test', 'node', ['tests/pixel-gate.mjs', 'oldnew']); }
const failed = rows.filter(r => !r.ok);
fs.writeFileSync(path.join(ev, 'GATES.txt'), rows.map(r => (r.ok ? 'PASS ' : 'FAIL ') + r.name).join('\n') + `\n\n${rows.length - failed.length}/${rows.length} gates passed\n`);
console.log(`${rows.length - failed.length}/${rows.length} gates passed`); process.exit(failed.length ? 1 : 0);
