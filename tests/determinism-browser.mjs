// Gate B (browser): same replays as tests/determinism.mjs, in Chromium on a built page.
//   node tests/determinism-browser.mjs <dist-test|single-test> [recordings.json]
// idle = simulation only; busy = the REAL frame() (WebGL scene + 2D overlay + particles) for every step, audio initialised, and 2 x 3 x N extra draws per frame.
// Checks: idle==idle, idle==busy on every frame, and the global Math.random is never called. The digest of the idle hashes is printed so two builds (dist-test, single-test) can be compared.
// browser_vs_node is INFORMATIONAL, not a gate: Chromium's V8 and Node's V8 round some Math.sin/cos/atan2 results 1 ulp apart (e.g. obstacle rotation `ry`
// -2.770247791777728 vs -2.7702477917777277 in buildLevel, before any frame runs), so bit-exact equality across engines is not a property of this code.
import { chromium, LAUNCH, target } from './lib.mjs';
import fs from 'node:fs';
import crypto from 'node:crypto';
const which = process.argv[2] || 'dist-test', file = process.argv[3] || 'evidence/turn13/recordings.json';
const R = JSON.parse(fs.readFileSync(file, 'utf8'));
const T = await target(which);
const b = await chromium.launch(LAUNCH);
const p = await b.newPage({ viewport: { width: 960, height: 540 } });     // same 960x540 / dpr 1 the Node default assumes, so view matrices match the Node ones
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto(T.url + (T.url.startsWith('http') ? 'index.html' : '')); await p.waitForTimeout(500);
await p.waitForFunction(() => window.__test, null, { timeout: 5000 });
const firstDiff = (a, c) => { const n = Math.max(a.length, c.length); for (let i = 0; i < n; i++) if (a[i] !== c[i]) return i + 1; return -1; };
let bad = 0;
for (const r of R) {
  const res = await p.evaluate(async ({ rec }) => {
    const t = window.__test; t.setLegacyRng(false);
    const idle1 = t.replayBrowser(rec, 'idle', 0), idle2 = t.replayBrowser(rec, 'idle', 0), busy = t.replayBrowser(rec, 'busy', 3000);
    return { idle1, idle2, busy };
  }, { rec: r.rec });
  const row = { name: r.name, frames: r.rec.frames.length, realFramesRendered: res.busy.realFrames, busyFxDraws: res.busy.fxDraws, busyAudioDraws: res.busy.audioDraws,
    idle_vs_idle: firstDiff(res.idle1.hashes, res.idle2.hashes), idle_vs_busy: firstDiff(res.idle1.hashes, res.busy.hashes), browser_vs_node_informational: firstDiff(res.idle1.hashes, r.hashes), digest: crypto.createHash('md5').update(res.idle1.hashes.join()).digest('hex').slice(0, 12),
    mathRandomCalls: res.idle1.mathRandomCalls + res.idle2.mathRandomCalls + res.busy.mathRandomCalls };
  const ok = row.idle_vs_idle === -1 && row.idle_vs_busy === -1 && row.mathRandomCalls === 0 && row.realFramesRendered === row.frames;
  if (!ok) bad++;
  console.log((ok ? 'PASS ' : 'FAIL ') + r.name.padEnd(22), JSON.stringify(row));
}
console.log('page errors:', errs.length ? errs.join('|') : 'none');
console.log(bad === 0 && !errs.length ? `GATE B (browser ${which}): PASS` : `GATE B (browser ${which}): FAIL`);
await b.close(); T.close(); process.exit(bad === 0 && !errs.length ? 0 : 1);
