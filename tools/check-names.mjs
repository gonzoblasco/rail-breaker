// The legacy renderer/UI modules carry `// @ts-nocheck` (step 0 moves them verbatim; they are typed in step 1), which would also hide a
// forgotten import. This check type-checks a COPY of src/ with those markers removed and fails on the error classes that mean
// "this name/import does not exist" (cannot find name, no exported member, cannot find module, assignment to an import, duplicate declaration).
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rb-names-'));
fs.cpSync(path.join(root, 'src'), path.join(tmp, 'src'), { recursive: true });
fs.copyFileSync(path.join(root, 'tsconfig.json'), path.join(tmp, 'tsconfig.json'));
fs.symlinkSync(path.join(root, 'node_modules'), path.join(tmp, 'node_modules'));
let stripped = 0;
for (const f of fs.readdirSync(path.join(tmp, 'src'), { recursive: true })) {
  const fp = path.join(tmp, 'src', f); if (!fp.endsWith('.ts')) continue;
  const t = fs.readFileSync(fp, 'utf8'); const u = t.replace(/^\/\/ @ts-nocheck.*\n/m, ''); if (u !== t) { fs.writeFileSync(fp, u); stripped++; }
}
const r = spawnSync('npx', ['tsc', '--noEmit', '-p', '.'], { cwd: tmp, encoding: 'utf8' });
const lines = (r.stdout + r.stderr).split('\n').filter(l => /error TS/.test(l));
const HARD = /TS(2304|2552|2305|2724|2307|2614|2300|2451|2632|2397|2339.*never)\b/;
const hard = lines.filter(l => HARD.test(l));
console.log(`checked ${stripped} nocheck modules without the marker: ${lines.length} type errors in total (annotation noise, expected), ${hard.length} "missing name / import" errors`);
hard.forEach(l => console.log('  ' + l));
fs.rmSync(tmp, { recursive: true, force: true });
process.exit(hard.length ? 1 : 0);
