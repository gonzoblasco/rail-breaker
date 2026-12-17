// Gate E (turn 14d): relative cost of an intro frame, main build vs fix build. Software rendering: RELATIVE numbers only.
// Method of perf2/14b: interleaved rounds (12 x 4 frames), median, 1-pixel readPixels sync. The REAL frame() is called with a repeated timestamp (dt=0: the intro stays at the same step, introTick and the camera code run every time).
//   node tools/intro-cost.mjs <main dist-test folder> <out.json>
import { chromium, LAUNCH, serve, target, DETERMINISTIC } from '../tests/lib.mjs';
import fs from 'node:fs'; import path from 'node:path';
const before = path.resolve(process.argv[2]), out = process.argv[3];
const VT = () => { window.__timers = []; window.setTimeout = (fn, ms) => { window.__timers.push({ at: (window.__ts || 0) + (ms || 0), fn }); return 1; }; };
const S1 = await serve(before), BR = await target('dist-test'); const R = {};
for (const [W, H] of [[800, 450], [1366, 768]]) {
  const mk = async url => { const b = await chromium.launch(LAUNCH), p = await b.newPage({ viewport: { width: W, height: H } }); await p.addInitScript(DETERMINISTIC); await p.addInitScript(VT); await p.goto(url); await p.waitForTimeout(500);
    await p.evaluate(() => { window.__ts = 1000; window.__cb(1000); for (let k = 0; k < 330; k++) { window.__ts += 1000 / 60; window.__cb(window.__ts); } }); return { b, p }; };
  const A = await mk(S1.url + 'index.html?seed=1'), B = await mk((process.env.NOISE ? S1.url : BR.url) + 'index.html?seed=1');
  const timeIt = (page, n) => page.evaluate(n => { const c = [...document.querySelectorAll('canvas')].find(c => c.getContext('webgl') || c.getContext('experimental-webgl')); const gl = c.getContext('webgl') || c.getContext('experimental-webgl'); const px = new Uint8Array(4); const t0 = performance.now(); for (let k = 0; k < n; k++) { window.__cb(window.__ts); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return (performance.now() - t0) / n; }, n);
  await timeIt(A.p, 4); await timeIt(B.p, 4); const a = [], b = [];
  for (let r = 0; r < +(process.env.ROUNDS||12); r++) { if (r % 2) { a.push(await timeIt(A.p, 4)); b.push(await timeIt(B.p, 4)); } else { b.push(await timeIt(B.p, 4)); a.push(await timeIt(A.p, 4)); } }
  const med = x => [...x].sort((p, q) => p - q)[x.length >> 1]; R[W + 'x' + H] = { before_ms: +med(a).toFixed(2), after_ms: +med(b).toFixed(2), ratio_after_over_before: +(med(b) / med(a)).toFixed(3), rounds: +(process.env.ROUNDS||12) };
  console.log(W + 'x' + H, JSON.stringify(R[W + 'x' + H])); await A.b.close(); await B.b.close();
}
S1.close(); BR.close(); fs.writeFileSync(out, JSON.stringify(R, null, 1));
