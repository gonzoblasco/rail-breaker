// One command for every turn-13 gate (A..D, defined in GATES_TURN13.md). OFFICIAL RUNNER (`npm run test:gates`). Writes its logs, JSON and PNGs to the untracked .gates/turn13/ (override: GATES_OUT), so running it never dirties tracked files.  Usage: node tests/run-gates13.mjs [--skip-slow]
// (--skip-slow leaves out the browser determinism replays and the pixel sessions, which take ~40 minutes with the software rasteriser.)
// The turn-12 runner (tools/legacy/run-gates-turn12.mjs) is historical: its bot/pixel gates assume the old random sequence and are expected to fail.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..'), ev = path.resolve(process.env.GATES_OUT || path.join(root, '.gates/turn13')); fs.mkdirSync(ev, { recursive: true });
const SINGLE = path.join(root, 'dist-single/rail-breaker-gates.html');   // the runner's own single-file build (forced overwrite of THIS file only; other dist-single files are never touched)
const BASELINE = path.join(root, 'evidence/turn13/bots_new_node.json');   // the committed bots baseline: never written by the runner
const slow = !process.argv.includes('--skip-slow'); const rows = [];
function run(name, cmd, args, eq) {
  const t0 = Date.now(); const r = spawnSync(cmd, args, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28, env: { ...process.env, RB_SINGLE_FILE: SINGLE } });
  fs.writeFileSync(path.join(ev, 'log_' + name.replace(/[^a-z0-9]+/gi, '_').slice(0, 60) + '.txt'), (r.stdout || '') + (r.stderr || ''));
  let ok = r.status === 0; if (ok && eq) ok = fs.readFileSync(eq[0]).equals(fs.readFileSync(eq[1]));
  rows.push({ name, ok }); console.log((ok ? 'PASS ' : 'FAIL ') + name + `  (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
}
const REF = path.join(root, 'evidence/turn11/bots11_final.json'), j = n => path.join(ev, n);
run('typecheck', 'npx', ['tsc', '--noEmit', '-p', '.']); run('no missing names/imports in legacy modules', 'node', ['tools/check-names.mjs']);
run('build', 'npx', ['vite', 'build']); run('build test', 'npx', ['vite', 'build', '--mode', 'test']); run('build single-file', 'node', ['tools/build-single.mjs', '--tag', 'gates', '--force']); run('build single-file (test hooks)', 'node', ['tools/build-single.mjs', '--test']);
// Gate A (legacy switch on)
run('A1 legacy bots in Node == turn-11 JSON', 'node', ['tests/bots-node.mjs', j('bots_legacy_node.json'), '--legacy'], [j('bots_legacy_node.json'), REF]);
for (const t of ['dist-test', 'single-test']) run(`A2 legacy bots in browser (${t}) == turn-11 JSON`, 'node', ['tests/bots-browser.mjs', t, j(`bots_legacy_${t}.json`), '--legacy'], [j(`bots_legacy_${t}.json`), REF]);
for (const t of ['dist-test', 'single-test']) run(`A3 legacy flow 17/17 (${t})`, 'node', ['tests/flow.mjs', t, j('flow_legacy_' + t)]);
if (slow) run('A4 legacy switch: 35 frames (intro vs approved intro, rest vs frozen original)', 'node', ['tests/pixel-rng.mjs', '800x450', j('x'), '--legacy']);
if (slow) run('A4 negative control: intro vs frozen original must FAIL on all intro frames', 'node', ['tests/pixel-rng.mjs', '800x450', j('x_control'), '--legacy', '--control']);   // turn 18c, gate B
// Gate B
run('B determinism in Node (idle vs busy, per-frame hash, leak, negative control)', 'node', ['tests/determinism.mjs', ev]);
if (slow) for (const t of ['dist-test', 'single-test']) run(`B determinism in browser (${t}, real frames)`, 'node', ['tests/determinism-browser.mjs', t, j('recordings.json')]);
// Gate C (new streams = new baseline)
run('C bots in Node == committed baseline evidence/turn13/bots_new_node.json (byte-identical)', 'node', ['tests/bots-node.mjs', j('bots_new_node.json')], [j('bots_new_node.json'), BASELINE]); run('C bands (Node)', 'node', ['tests/check-bands.mjs', j('bots_new_node.json')]);
for (const t of ['dist-test', 'single-test']) { run(`C bots in browser (${t}), new baseline == Node`, 'node', ['tests/bots-browser.mjs', t, j(`bots_new_${t}.json`)], [j(`bots_new_${t}.json`), j('bots_new_node.json')]); run(`C bands (${t})`, 'node', ['tests/check-bands.mjs', j(`bots_new_${t}.json`)]); }
// Gate D
for (const t of ['dist-test', 'single-test']) run(`D flow 17/17, new streams (${t})`, 'node', ['tests/flow.mjs', t, j('flow_new_' + t), '--new-rng']);
for (const t of ['dist', 'single']) run(`D smoke, normal build (${t})`, 'node', ['tests/smoke.mjs', t]);
if (slow) for (const r of ['800x450', '1366x768']) run(`D contact sheets + pinned-random experiment (${r})`, 'node', ['tests/pixel-rng.mjs', r, j('pixels_' + r)]);
if (slow) run('D negative control (800x450): intro vs frozen original must FAIL on all intro frames', 'node', ['tests/pixel-rng.mjs', '800x450', j('pixels_control'), '--control']);   // turn 18c, gate B
const failed = rows.filter(r => !r.ok);
fs.writeFileSync(j('GATES13.txt'), rows.map(r => (r.ok ? 'PASS ' : 'FAIL ') + r.name).join('\n') + `\n\n${rows.length - failed.length}/${rows.length} gates passed${slow ? '' : ' (slow gates skipped)'}\n`);
console.log(`${rows.length - failed.length}/${rows.length} gates passed`); process.exit(failed.length ? 1 : 0);
