// Gate D contact sheet (turn 14d): intro frames before|after at the steps just before and at the three former camera jumps (203 = 3.38 s, 386 = 6.43 s, 552 = 9.20 s).
//   node tools/intro-sheet.mjs <main dist-test folder> <outPng>      (the fix build is dist-test; fixed simulated clock, ?seed=1)
import { chromium, LAUNCH, serve, target, DETERMINISTIC } from '../tests/lib.mjs';
import fs from 'node:fs'; import path from 'node:path';
const before = path.resolve(process.argv[2]), out = process.argv[3]; const W = 800, H = 450, STEPS = [202, 203, 385, 386, 551, 552, 732, 792, 812, 851];
// rows of 4 cells [build, step]: before pairs at the three former jumps, then the last 2 s (taper starts at step 732 = 12.2 s; 851 = last step, 14.18 s)
const ROWS = [[['A',202],['A',203],['B',202],['B',203]], [['A',385],['A',386],['B',385],['B',386]], [['A',551],['A',552],['B',551],['B',552]], [['A',732],['B',732],['A',792],['B',792]], [['A',812],['B',812],['A',851],['B',851]]];
const FREEZE = () => { addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '*,*::before,*::after{animation:none!important;transition:none!important}'; document.head.appendChild(s); }); };
const VT = () => { window.__timers = []; window.setTimeout = (fn, ms) => { window.__timers.push({ at: (window.__ts || 0) + (ms || 0), fn }); return 1; }; };
async function run(url) { const b = await chromium.launch(LAUNCH), p = await b.newPage({ viewport: { width: W, height: H } });
  await p.addInitScript(DETERMINISTIC); await p.addInitScript(VT); await p.addInitScript(FREEZE); await p.goto(url); await p.waitForTimeout(500);
  await p.evaluate(() => { window.__ts = 1000; window.__cb(1000); }); const shots = {};
  for (let k = 1; k <= 851; k++) { await p.evaluate(() => { window.__ts += 1000 / 60; window.__cb(window.__ts); const d = window.__timers.filter(q => q.at <= window.__ts); window.__timers = window.__timers.filter(q => q.at > window.__ts); d.forEach(q => q.fn()); }); if (STEPS.includes(k)) shots[k] = (await p.screenshot()).toString('base64'); }
  await b.close(); return shots; }
const S1 = await serve(before), BR = await target('dist-test');
const A = await run(S1.url + 'index.html?seed=1'), B = await run(BR.url + 'index.html?seed=1'); S1.close(); BR.close();
const b = await chromium.launch(LAUNCH), p = await b.newPage();
const png = await p.evaluate(async ([A, B, ROWS, W, H]) => { const load = s => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + s; });
  const sw = W / 2, sh = H / 2, c = document.createElement('canvas'); c.width = sw * 4 + 30; c.height = (sh + 34) * 5 + 30; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.font = '14px sans-serif'; g.fillStyle = '#000';
  const names = ['3.38 s: former jump at step 203', '6.43 s: former jump at step 386', '9.20 s: former jump at step 552', '12.2 s (taper start, step 732) and 13.2 s (step 792)', '13.5 s (step 812) and the LAST step 851 (14.18 s)'];
  for (let r = 0; r < ROWS.length; r++) for (let q = 0; q < 4; q++) { const [w, k] = ROWS[r][q]; const im = await load((w === 'A' ? A : B)[k]); const x = q * (sw + 10), y = r * (sh + 34) + 20; g.drawImage(im, x, y, sw, sh); g.fillText((w === 'A' ? 'BEFORE (main) ' : 'AFTER (14e) ') + 'step ' + k + (q === 0 ? '   [' + names[r] + ']' : ''), x + 2, y - 5); }
  return c.toDataURL('image/png').split(',')[1]; }, [A, B, ROWS, W, H]);
fs.writeFileSync(out, Buffer.from(png, 'base64')); await b.close(); console.log('wrote', out);
