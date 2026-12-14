// Gate D contact sheet (turn 14d): intro frames before|after at the steps just before and at the three former camera jumps (203 = 3.38 s, 386 = 6.43 s, 552 = 9.20 s).
//   node tools/intro-sheet.mjs <main dist-test folder> <outPng>      (the fix build is dist-test; fixed simulated clock, ?seed=1)
import { chromium, LAUNCH, serve, target, DETERMINISTIC } from '../tests/lib.mjs';
import fs from 'node:fs'; import path from 'node:path';
const before = path.resolve(process.argv[2]), out = process.argv[3]; const W = 800, H = 450, STEPS = [202, 203, 385, 386, 551, 552];
const FREEZE = () => { addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '*,*::before,*::after{animation:none!important;transition:none!important}'; document.head.appendChild(s); }); };
const VT = () => { window.__timers = []; window.setTimeout = (fn, ms) => { window.__timers.push({ at: (window.__ts || 0) + (ms || 0), fn }); return 1; }; };
async function run(url) { const b = await chromium.launch(LAUNCH), p = await b.newPage({ viewport: { width: W, height: H } });
  await p.addInitScript(DETERMINISTIC); await p.addInitScript(VT); await p.addInitScript(FREEZE); await p.goto(url); await p.waitForTimeout(500);
  await p.evaluate(() => { window.__ts = 1000; window.__cb(1000); }); const shots = {};
  for (let k = 1; k <= 552; k++) { await p.evaluate(() => { window.__ts += 1000 / 60; window.__cb(window.__ts); const d = window.__timers.filter(q => q.at <= window.__ts); window.__timers = window.__timers.filter(q => q.at > window.__ts); d.forEach(q => q.fn()); }); if (STEPS.includes(k)) shots[k] = (await p.screenshot()).toString('base64'); }
  await b.close(); return shots; }
const S1 = await serve(before), BR = await target('dist-test');
const A = await run(S1.url + 'index.html?seed=1'), B = await run(BR.url + 'index.html?seed=1'); S1.close(); BR.close();
const b = await chromium.launch(LAUNCH), p = await b.newPage();
const png = await p.evaluate(async ([A, B, STEPS, W, H]) => { const load = s => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + s; });
  const sw = W / 2, sh = H / 2, c = document.createElement('canvas'); c.width = sw * 4 + 30; c.height = (sh + 24) * 3 + 30; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.font = '14px sans-serif'; g.fillStyle = '#000';
  const names = ['3.38 s (step 203)', '6.43 s (step 386)', '9.20 s (step 552)'];
  for (let r = 0; r < 3; r++) { const ks = [STEPS[r * 2], STEPS[r * 2 + 1]]; const cols = [[A, ks[0], 'BEFORE step ' + ks[0]], [A, ks[1], 'BEFORE step ' + ks[1] + ' (jump)'], [B, ks[0], 'AFTER step ' + ks[0]], [B, ks[1], 'AFTER step ' + ks[1]]];
    for (let q = 0; q < 4; q++) { const [src, k, lab] = cols[q]; const im = await load(src[k]); const x = q * (sw + 10), y = r * (sh + 34) + 20; g.drawImage(im, x, y, sw, sh); g.fillText(lab + (q === 0 ? '   [' + names[r] + ']' : ''), x + 2, y - 5); } }
  return c.toDataURL('image/png').split(',')[1]; }, [A, B, STEPS, W, H]);
fs.writeFileSync(out, Buffer.from(png, 'base64')); await b.close(); console.log('wrote', out);
