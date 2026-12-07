// Same bot battery as tests/bots-node.mjs, but in Chromium on a built page, with REAL DOM events as input
// (this is the path the turn 8-11 harness used). Gate: JSON byte-identical to evidence/turn11/bots11_final.json.
//   node tests/bots-browser.mjs <dist-test|single-test> [out.json] [--legacy]   (default: new random streams; --legacy: byte-identical to the turn-11 JSON)
import { chromium, LAUNCH, target } from './lib.mjs';
import fs from 'node:fs';
const A = process.argv.slice(2).filter(a => !a.startsWith('--')), LEGACY = process.argv.includes('--legacy');
const which = A[0] || 'dist-test', out = A[1] || 'bots-browser.json';
const T = await target(which);
const b = await chromium.launch(LAUNCH);
const p = await b.newPage({ viewport: { width: 960, height: 540 } });    // the viewport the bot harness always used
const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(T.url + (T.url.startsWith('http') ? 'index.html' : '')); await p.waitForTimeout(400);
await p.waitForFunction(() => window.__test, null, { timeout: 5000 });
if (LEGACY) await p.evaluate(() => window.__test.installSeededRandom());
const R = {}; const t0 = Date.now();
for (const L of [1, 3, 4, 5]) R[L] = await p.evaluate(L => window.__test.zoneBattery(L), L);
fs.writeFileSync(out, JSON.stringify(R));
for (const L of Object.keys(R)) { const r = R[L]; console.log('Z' + (+L + 1), 'casual', r.casual + '/' + r.N, JSON.stringify(r.lost), '| comp+1err', r.comp + '/' + r.pt, 'worst margin', r.worst, 'mean margin', r.meanMargin, '| clean min margin', r.cleanMin, 'score', r.cleanScore); }
console.log('page errors:', errs.length ? errs.join('|') : 'none', '| wrote', out, 'in', ((Date.now() - t0) / 1000).toFixed(1) + 's');
await b.close(); T.close();
